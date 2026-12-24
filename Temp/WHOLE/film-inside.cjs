/* The film's last stretch, from the site's own engine as it is: the galaxy one fell to, nearer and nearer: node Temp/WHOLE/film-inside.cjs <out folder> [--patch 4261] */
'use strict';
const path = require('node:path');
const { engine, random, png } = require('../THE-VIEW/load.cjs');
const { FILM } = require('./film.cjs');
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const out = process.argv[2], patch = Number(opt('patch', FILM.patch)), { w, h, fps } = FILM, e = engine(process.argv.includes('--today') ? null : require('./gentle.cjs')()), ground = e.E.pixel(3, 7, 5), values = e.values({ minutes: 60 });
e.clock.now = e.moment(456, FILM.minute / 60, 60);
const env = { w, h, pointer: null, solids: [], random: random(7), ground, still: false }, en = e.O.omegaEngine, st = en.init(env, values), px = new Uint32Array(w * h), R = e.lib('cyclical/rails.ts');
let owed = 0; const step = (k) => { for (let i = 0; i < k; i += 1) { e.clock.now += 1000 / 60; en.step(st, values, env); } };
step(3); const m = st.cosmos.cycle.matter; let dot = -1; for (let i = 0; i < m.n && dot < 0; i += 1) if (R.patchAt(m.qx[i], m.qy[i]) === patch) dot = i;
e.S.centreOnDot(st.cosmos, dot, e.S.ZOOM.most); en.action(st, 'wheel-in', values, env);
for (let k = 0; k < 400 && st.rung !== 'galaxy'; k += 1) step(1);
step(30); for (let k = 0; k < 12; k += 1) { step(1); px.fill(0); en.render(st, values, px, e.palette, env); }
// A roll (1.25 times) as often as the fall before it comes 1.25 times nearer.
const roll = Math.log(1.25) / (Math.log(FILM.from / FILM.to) / (FILM.fall - 1 - FILM.still)), last = FILM.last - 48; let next = 0;
for (let k = FILM.fall - 12; k < FILM.last; k += 1) {
  if (k >= FILM.fall && k < last && k - FILM.fall >= next) { en.action(st, 'wheel-in', values, env); next += roll; }
  owed += 60 / fps; step(Math.floor(owed)); owed -= Math.floor(owed);
  px.fill(0); en.render(st, values, px, e.palette, env);
  png(path.join(out, `g-${String(k).padStart(4, '0')}.png`), px, w, h, 1, ground);
}
console.log('done', st.rung, 'a roll every', roll.toFixed(1), 'pictures');
