/*
 * The site's own map, as it is, at any width, about one place: node Temp/WHOLE/mapat.cjs <out folder> --patch 7682 --minute 27 --spans 0.889,0.4,0.2 [--today] [--w 384 --h 216]
 * (Without --today the galaxies stand where step 1 puts them.) `span`: how much of the universe's width the picture is.
 */
'use strict';
const fs = require('node:fs');
const { engine, random, png } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const out = process.argv[2], n = Number(opt('n', 456)), w = Number(opt('w', 384)), h = Number(opt('h', 216)), patch = Number(opt('patch', 7682)), today = process.argv.includes('--today'), e = engine(today ? null : require('./gentle.cjs')()), ground = e.E.pixel(3, 7, 5);
fs.mkdirSync(out, { recursive: true });
const values = e.values({ minutes: 60 }), R = e.lib('cyclical/rails.ts'); e.clock.now = e.moment(n, Number(opt('minute', 27)) / 60, 60);
const env = { w, h, pointer: null, solids: [], random: random(7), ground, still: false }, en = e.O.omegaEngine, says = [];
for (const span of opt('spans', '0.889').split(',').map(Number)) {
  const st = en.init(env, values), px = new Uint32Array(w * h), step = (k) => { for (let i = 0; i < k; i += 1) { e.clock.now += 1000 / 60; en.step(st, values, env); } };
  step(3); const c = st.cosmos, m = c.cycle.matter; let dot = -1; for (let i = 0; i < m.n && dot < 0; i += 1) if (R.patchAt(m.qx[i], m.qy[i]) === patch) dot = i;
  const goal = { x: c.rails.matterX[dot], y: c.rails.matterY[dot] }, stays = Number(opt('off', 0)) * Math.min(1, span / 0.889), at = { x: goal.x + (0.5 - goal.x) * stays, y: goal.y + (0.25 - goal.y) * stays };
  const unit = e.S.viewAt(w, h, { x: 0.5, y: 0.25, z: 1 }, e.S.spreadOf(c)).s, z = w / span / unit;
  const hold = () => { Object.assign(c.root.cam, { ...at, z }); Object.assign(c.root.camTo, { ...at, z }); c.root.glide = null; c.root.lag = 0; };
  for (let k = 0; k < 60; k += 1) { hold(); step(1); if (k > 30) { hold(); px.fill(0); en.render(st, values, px, e.palette, env); } }
  const s = e.S.viewAt(w, h, c.root.cam, e.S.spreadOf(c)).s, name = `${today ? 'today' : 'gentle'}-${String(span).replace('.', '_')}`;
  fs.writeFileSync(`${out}/${name}.cells`, Buffer.from(px.buffer)); png(`${out}/${name}.png`, px, w, h, 4, ground);
  says.push(`${name}: the camera's zoom ${z.toFixed(2)}, ${(w / s).toFixed(4)} of the width, rung ${st.rung}; the goal at ${goal.x.toFixed(4)}, ${goal.y.toFixed(4)}`); 
}
fs.writeFileSync(`${out}/goal.json`, JSON.stringify(says)); console.log(says.join('\n'));
