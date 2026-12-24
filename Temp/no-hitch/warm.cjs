#!/usr/bin/env node
/*
 * NO HITCH: the warm-up (`dive.ts` `warming`), piece by piece, in ms.   node Temp/no-hitch/warm.cjs [root] [--prof]
 * With --prof the pieces over 6 ms are named by function.
 */
const inspector = require('node:inspector');
const { side } = require('./kit.cjs');
const root = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.';
const me = side(root, { plants: [['cyclical/dive.ts', 'let warm: Generator<void, void, void> | null = null;', 'let warm: Generator<void, void, void> | null = null;\n(globalThis as any).WARMING = (v: any, e: any, c: any) => warming(v, e, c);']] });
for (let k = 0; k < 60; k += 1) me.picture();
const G = me.L('cyclical/structure.ts');
G.homeBuilt(me.L('cyclical/places.ts').HOME_HEART);
const s = new inspector.Session(); s.connect();
const prof = process.argv.includes('--prof');
if (prof) { s.post('Profiler.enable'); s.post('Profiler.setSamplingInterval', { interval: 100 }); s.post('Profiler.start'); }
const us = () => Number(process.hrtime.bigint() / 1000n);
const list = [];
const run = WARMING(me.v, me.env, me.cosmos);
for (let n = 0; ; n += 1) { const from = us(); const r = run.next(); list.push({ n, from, to: us() }); if (r.done) break; me.picture(); }
const ms = (p) => (p.to - p.from) / 1000;
console.log(`${list.length} pieces, ${list.reduce((a, p) => a + ms(p), 0).toFixed(0)} ms; longest ${[...list].sort((a, b) => ms(b) - ms(a)).slice(0, 14).map((p) => `${ms(p).toFixed(1)} (${p.n})`).join(', ')}`);
if (prof) s.post('Profiler.stop', (e, { profile }) => {
  const nodes = new Map(profile.nodes.map((n) => [n.id, n])); const up = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  let at = profile.startTime; const times = profile.timeDeltas.map((d) => (at += d));
  for (const p of list) { if (ms(p) < 6) continue; const by = new Map();
    for (let i = 0; i < times.length - 1; i += 1) { if (times[i] < p.from || times[i] >= p.to) continue; const seen = new Set();
      for (let id = profile.samples[i]; id !== undefined; id = up.get(id)) { const c = nodes.get(id).callFrame; const key = `${c.functionName || '()'} ${c.url.split('/').pop()}:${c.lineNumber + 1}`; if (!seen.has(key)) by.set(key, (by.get(key) ?? 0) + (times[i + 1] - times[i]) / 1000); seen.add(key); } }
    console.log(`\npiece ${p.n}: ${ms(p).toFixed(1)}`); console.log('  ' + [...by].sort((a, b) => b[1] - a[1]).slice(3, 34).filter(([, v]) => v > 1.5).map(([k, v]) => `${v.toFixed(1)} ${k}`).join(' | ')); } });
