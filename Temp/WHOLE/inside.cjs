/*
 * The last stops, drawn by the site's own engine as it is: one galaxy of the map from far, whole, and among its suns.
 *   node Temp/WHOLE/inside.cjs <out folder> --patch 4450 [--n 456] [--minute 27] [--w 384] [--h 216]
 */
'use strict';
const fs = require('node:fs');
const { engine, random, png } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const out = process.argv[2], n = Number(opt('n', 456)), w = Number(opt('w', 384)), h = Number(opt('h', 216)), patch = Number(opt('patch', 4450)), e = engine(process.argv.includes('--today') ? null : require('./gentle.cjs')()), ground = e.E.pixel(3, 7, 5);
fs.mkdirSync(out, { recursive: true });
const values = e.values({ minutes: 60 }); e.clock.now = e.moment(n, Number(opt('minute', 27)) / 60, 60);
const env = { w, h, pointer: null, solids: [], random: random(7), ground, still: false }, en = e.O.omegaEngine, st = en.init(env, values), px = new Uint32Array(w * h), R = e.lib('cyclical/rails.ts');
const step = (k) => { for (let i = 0; i < k; i += 1) { e.clock.now += 1000 / 60; en.step(st, values, env); } };
const shot = (name) => { for (let k = 0; k < 12; k += 1) { step(1); px.fill(0); en.render(st, values, px, e.palette, env); } fs.writeFileSync(`${out}/${name}.cells`, Buffer.from(px.buffer)); png(`${out}/${name}.png`, px, w, h, 4, ground); console.log(name, st.rung); };
step(3);
const m = st.cosmos.cycle.matter; let dot = -1; for (let i = 0; i < m.n && dot < 0; i += 1) if (R.patchAt(m.qx[i], m.qy[i]) === patch) dot = i;
e.S.centreOnDot(st.cosmos, dot, e.S.ZOOM.most);
en.action(st, 'wheel-in', values, env);
for (let k = 0; k < 400 && st.rung !== 'galaxy'; k += 1) step(1);
step(30); shot('in-00');
for (let k = 1; k <= Number(opt('rolls', 28)); k += 1) { en.action(st, 'wheel-in', values, env); step(40); if (k % 3 === 0) shot(`in-${String(k).padStart(2, '0')}`); }
