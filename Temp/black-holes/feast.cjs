// How well the holes of the live map feed: of every hole that shows, how many galaxies fell in lately, how heavy it is, and how hot that makes it (`feastOf`). node Temp/black-holes/feast.cjs <from> <to>
'use strict';
const { page } = require('./kit.cjs');
const [from, to] = process.argv.slice(2).map(Number);
const line = '  return Math.min(1, FEEDS.most * v * Math.sqrt(v));\n';
const spy = (file, s) => { if (!/one-hole-map\.ts$/.test(file)) return s; if (s.split(line).length !== 2) throw new Error('no place for the spy'); return s.replace(line, () => `  (globalThis as any).FED?.push({ id: body.id, sum, mass, feast: Math.min(1, FEEDS.most * v * Math.sqrt(v)) });\n${line}`); };
const all = [];
for (let N = from; N < to; N += 1) {
  const p = page(true, N, 17.99, spy);
  for (const M of [18, 21, 24, 27, 30, 33, 36, 39, 42, 45]) {
    globalThis.FED = [];
    p.go(M, null);
    const seen = new Map();
    for (const one of globalThis.FED) seen.set(one.id, { ...one, M, N });
    all.push(...seen.values());
  }
}
const say = (list, f, d = 2) => { const v = list.map(f).sort((a, b) => a - b); return [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1].map((u) => v[Math.min(v.length - 1, Math.floor(u * v.length))]?.toFixed(d)).join(' '); };
for (const M of [18, 21, 24, 27, 30, 33, 36, 39, 42, 45]) { const l = all.filter((o) => o.M === M); console.log(`FED ${M}:00 ${l.length} holes; lately ${say(l, (o) => o.sum, 1)}; weight ${say(l, (o) => o.mass, 1)}; for its weight ${say(l, (o) => o.sum / o.mass)}; feast ${say(l, (o) => o.feast)}`); }
