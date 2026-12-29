import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

for (const args of [['--version'], ['check'], ['test'], ['build', '--release',
    '--target', 'wasm32-unknown-unknown', '--emit', 'cdylib', '-o', 'cue.wasm']]) {
  execFileSync('blood', args, {stdio: 'inherit'});
}
const text = name => readFileSync(name, 'utf8');
const wasm = readFileSync('cue.wasm').toString('base64');
const samples = ['source', 'draft', 'fixed'].map(x => text('../' + x + '.srt'));
const html = text('template.html')
  .replace('/* ENGINE */', () => text('engine.mjs').replace(/^export /gm, ''))
  .replace('/* WASM */', () => JSON.stringify(wasm))
  .replace('/* SAMPLES */', () => JSON.stringify(samples).replaceAll('<', '\\u003c'));
const notice = text('../LICENSE') + '\nBlood runtime\n' + text('BLOOD-LICENSE');
writeFileSync('cue-gap.html', html + '\n<!--\n' + notice + '\n-->\n');
