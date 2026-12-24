/*
 * Today's map, the whole of it (the key W), from the site's own engine: for the pictures beside.
 *   node Temp/WHOLE/today.cjs <out folder> [--n 456] [--hours 5,15,27,40,47] [--w 432] [--h 216] [--zoom 0]     zoom over 0: the map itself, at --at cx:cy
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { engine, random, png } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const out = process.argv[2], n = Number(opt('n', 456)), w = Number(opt('w', 432)), h = Number(opt('h', 216)), zoom = Number(opt('zoom', 0));
fs.mkdirSync(out, { recursive: true });
// `--gentle`: how far a place has moved goes by a fifth of the growth (when it lights and what takes it: untouched), so the map stands on the fabric's threads.
const gentle = (file, source) => (process.argv.includes('--gentle') && /cyclical.rails\.ts$/.test(file) ? source.replace(/\bgrowthAt\(/g, 'movesAt(').replace(/webAt\(goo, i, 1\)/g, 'webAt(goo, i, 0.2)') + `\nfunction movesAt(t: number): number { return 0.2 * (${Number(opt('early', 0.4))} + ${1 - Number(opt('early', 0.4))} * growthAt(t)); }\n` : source);
const e = engine(gentle), ground = e.E.pixel(3, 7, 5);
for (const m of opt('hours', '5,15,27,40,47').split(',').map(Number)) {
  const values = e.values({ minutes: 60 });
  e.clock.now = e.moment(n, m / 60, 60);
  const env = { w, h, pointer: null, solids: [], random: random(7), ground, still: false };
  const engineOf = e.V.surveyEngine, st = engineOf.init(env, values), px = new Uint32Array(w * h);
  const step = (k) => { for (let i = 0; i < k; i += 1) { e.clock.now += 1000 / 60; engineOf.step(st, values, env); } };
  step(3);
  if (zoom > 0) { const [cx, cy] = opt('at', '0.5:0.25').split(':').map(Number); Object.assign(st.cosmos.root.cam, { x: cx, y: cy, z: zoom }); step(5); } else { engineOf.action(st, 'survey', values, env); step(240); }
  // (Its slices of a picture settle over a few.)
  for (let k = 0; k < 30; k += 1) { step(1); px.fill(0); engineOf.render(st, values, px, e.palette, env); }
  const name = `${process.argv.includes('--gentle') ? 'gentle' : 'today'}-n${n}-m${String(m).padStart(2, '0')}${zoom > 0 ? `-z${zoom}` : ''}`;
  fs.writeFileSync(path.join(out, `${name}.cells`), Buffer.from(px.buffer));
  png(path.join(out, `${name}.png`), px, w, h, 4, ground);
  console.log(name);
}
