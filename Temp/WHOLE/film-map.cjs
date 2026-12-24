/*
 * The site's own map for the film, at the film's own views (`views.json`): node Temp/WHOLE/film-map.cjs <folder with views.json> [--today] [--only 168,300]
 * Without --today its galaxies stand where step 1 puts them. The two ways of working out a place differ by a few cells near by: the goal's own patch is laid on itself.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { engine, random, png } = require('../THE-VIEW/load.cjs');
const { FILM } = require('./film.cjs');
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const dir = process.argv[2], today = process.argv.includes('--today'), V = JSON.parse(fs.readFileSync(path.join(dir, 'views.json'), 'utf8')), { w, h, fps } = FILM, e = engine(today ? null : require('./gentle.cjs')()), ground = e.E.pixel(3, 7, 5), values = e.values({ minutes: 60 }), R = e.lib('cyclical/rails.ts');
e.clock.now = e.moment(456, FILM.minute / 60, 60);
const env = { w, h, pointer: null, solids: [], random: random(7), ground, still: false }, en = e.O.omegaEngine, st = en.init(env, values), px = new Uint32Array(w * h), near = (d, s) => d - s * Math.round(d / s), fold = (v, s) => v - s * Math.floor(v / s);
const step = (k) => { for (let i = 0; i < k; i += 1) { e.clock.now += 1000 / 60; en.step(st, values, env); } };
step(3); const c = st.cosmos, m = c.cycle.matter; let dot = -1; for (let i = 0; i < m.n && dot < 0; i += 1) if (R.patchAt(m.qx[i], m.qy[i]) === V.patch) dot = i;
const dx = near(c.rails.matterX[dot] - V.goal.x, 1), dy = near(c.rails.matterY[dot] - V.goal.y, 0.5), unit = e.S.viewAt(w, h, { x: 0.5, y: 0.25, z: 1 }, e.S.spreadOf(c)).s;
console.log(`the map's galaxy stands ${(100 * Math.hypot(dx, dy)).toFixed(2)} hundredths of the width from the goal`);
const LAST = V.views.findIndex((v) => v.span < 0.018) + FILM.still, only = opt('only', ''), wanted = only ? new Set(only.split(',').map(Number)) : null; let owed = 0;
for (let k = FILM.out; k < LAST; k += 1) {
  const v = V.views[Math.max(0, k - FILM.still)], far = Math.min(1, Math.log(v.span / 0.889 + 1e-9) / Math.log(0.3)), z = w / v.span / unit;
  // (At the whole width it is the map exactly as it opens; coming nearer, its goal comes to lie on the weave's.)
  const at = { x: fold(v.cx + dx * Math.max(0, far), 1), y: fold(v.cy + dy * Math.max(0, far), 0.5), z }, hold = () => { Object.assign(c.root.cam, at); Object.assign(c.root.camTo, at); c.root.glide = null; c.root.lag = 0; };
  owed += 60 / fps; const n = Math.floor(owed); owed -= n;
  const draws = wanted === null ? 1 : [...wanted].some((q) => q >= k && q - k < 24) ? 1 : 0;
  for (let i = 0; i < n; i += 1) { if (k >= FILM.still) hold(); step(1); } if (k >= FILM.still) hold();
  if (!draws) continue;
  px.fill(0); en.render(st, values, px, e.palette, env);
  if (wanted === null || wanted.has(k)) png(path.join(dir, `${today ? 't' : 'm'}-${String(k).padStart(4, '0')}.png`), px, w, h, 1, ground);
}
console.log('done');
