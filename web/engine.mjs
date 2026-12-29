export function parse(text) {
  const blocks = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim().split(/\n(?:[ \t]*\n)+/);
  const stamp = '([0-9]{2,}):([0-5][0-9]):([0-5][0-9]),([0-9]{3})';
  const timing = new RegExp('^' + stamp + '[ \\t]+-->[ \\t]+' + stamp + '$');
  const ms = (h, m, s, f) => ((Number(h) * 60 + Number(m)) * 60 + Number(s)) * 1000 + Number(f);
  return blocks.map((block, index) => {
    const [number, time, ...dialogue] = block.split('\n');
    const match = timing.exec(time?.trim() ?? '');
    if (!/^\p{Decimal_Number}+$/u.test(number) || !match || !dialogue.length ||
        dialogue.some(line => line.includes('-->'))) {
      throw Error('Expected a numbered SRT cue with text at block ' + (index + 1));
    }
    const a = ms(...match.slice(1, 5));
    const b = ms(...match.slice(5));
    if (!Number.isSafeInteger(b) || b <= a) throw Error('Invalid duration at block ' + (index + 1));
    return [a, b];
  });
}

export function compare(api, reference, translation, minimum) {
  if (!Number.isSafeInteger(minimum) || minimum < 1) throw Error('Enter a positive whole number of milliseconds.');
  const sorted = rows => Float64Array.from(rows.slice().sort((a,b) => a[0]-b[0] || a[1]-b[1]).flat());
  const a = sorted(reference), b = sorted(translation);
  const n = a.length + b.length;
  if (!n) return [];
  const size = n * 16;
  const ptr = api.blood_alloc(size, 16);
  if (ptr <= 0) throw Error('Unable to allocate the timeline.');
  try {
    const data = new Float64Array(api.memory.buffer, ptr, 2*n);
    data.set(a);
    data.set(b, a.length);
    const count = api.gaps(ptr, a.length, ptr + a.byteLength, b.length, minimum, ptr + 8*n, n);
    if (count < 0 || count > n || count % 2) throw Error('Invalid result size.');
    const result = new Float64Array(api.memory.buffer, ptr + 8*n, count);
    const pairs = [];
    for (let i = 0; i < count; i += 2) pairs.push([result[i], result[i+1]]);
    return pairs;
  } finally {
    api.blood_free(ptr, size);
  }
}

export function stamp(ms) {
  const pad = (n, k = 2) => String(n).padStart(k, '0');
  return pad(Math.floor(ms/3600000)) + ':' + pad(Math.floor(ms/60000)%60) + ':' +
         pad(Math.floor(ms/1000)%60) + ',' + pad(ms%1000, 3);
}
