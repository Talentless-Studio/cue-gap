import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { compare, parse, stamp } from './engine.mjs';

const bytes = readFileSync('cue.wasm');
const compiled = new WebAssembly.Module(bytes);
assert.deepEqual(WebAssembly.Module.imports(compiled), []);
const {exports: api} = new WebAssembly.Instance(compiled);
const python = process.env.PYTHON || 'python3';
execFileSync(python, ['-B', '-m', 'unittest', 'test_cue_gap'], {cwd: '..', stdio: 'inherit'});
const vectors = JSON.parse(execFileSync(python, ['-B', '-c', `
from cue_gap import gaps
import json, random
rng = random.Random(1234)
def track():
    return [sorted(rng.sample(range(50000), 2)) for _ in range(rng.randrange(16))]
def vectors():
    for _ in range(3000):
        a, b, t = track(), track(), rng.choice([1, 499, 500, 501, 1200, 10000])
        yield [a, b, t, list(gaps(a, b, t))]
print(json.dumps(list(vectors())))
`], {cwd: '..', maxBuffer: 8*1024*1024}));
for (const [a, b, t, expected] of vectors) assert.deepEqual(compare(api,a,b,t), expected);
const sample = name => parse(readFileSync('../'+name+'.srt','utf8'));
assert.deepEqual(compare(api,sample('source'),sample('draft'),500), [[4000,5200]]);
assert.deepEqual(compare(api,sample('source'),sample('fixed'),500), []);
assert.deepEqual(compare(api,[[0,1500]],[[499,1000]],500), [[1000,1500]]);
assert.deepEqual(compare(api,[[0,1500]],[[499,1000]],499), [[0,499],[1000,1500]]);
assert.deepEqual(compare(api,[[0,5],[9,11]],[[1,10]],1), [[0,1],[10,11]]);
assert.deepEqual(compare(api,[[0,4_000_000_000]],[],1), [[0,4_000_000_000]]);
const many = Array.from({length: 25000},(_,i)=>[i*1000,i*1000+900]);
assert.deepEqual(compare(api,many,[],500),many);
assert.deepEqual(compare(api,many,many,500),[]);
assert.throws(()=>compare(api,[],[],0));
assert.equal(stamp(3600001),'01:00:00,001');
const row='\ufeff1\r\n00:59:59,999 --> 01:00:00,000\r\nҚазақша';
assert.deepEqual(parse(row),[[3599999,3600000]]);
for(const bad of ['',row.replace('59:59','60:59'),row+'\r\n'+row,row.replace('00:59:59','01:00:00')]) {
  assert.throws(()=>parse(bad));
}
console.log(vectors.length, 'Python comparisons passed;', bytes.length, 'Wasm bytes, no imports.');

// Regression case for typed-array bridges: lengths in elements, offsets in bytes.
// Each region has a guard on either side. The final gap reaches the end.
const storage = new Float64Array([99, 0, 1500, 99, 499, 1000, 99, 0, 0, 0, 0, 99]);
const ptr = api.blood_alloc(storage.byteLength, 16);
assert.ok(ptr > 0);
try {
  const view = new Float64Array(api.memory.buffer, ptr, storage.length);
  view.set(storage);
  const a = view.subarray(1, 3), b = view.subarray(4, 6), out = view.subarray(7, 11);
  const used = api.gaps(a.byteOffset, a.length, b.byteOffset, b.length, 500, out.byteOffset, out.length);
  assert.equal(used, 2);
  assert.deepEqual([...out.slice(0, used)], [1000, 1500]);
  assert.deepEqual([view[0], view[3], view[6], view[11]], [99, 99, 99, 99]);
  console.log('Float64Array offsets and guards passed.');
} finally {
  api.blood_free(ptr, storage.byteLength);
}
