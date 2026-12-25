/**
 * WHAT A DEAD SUN'S SHELLS COST: an older tree beside this one, picture by picture in turns in one process, moving (the camera goes round).
 * node Temp/SUNS-LIVES/ends-time.cjs --was <folder of the older tree> --place 0..4 [--pictures 480] [--size 384x216]
 *   0 a ring close by   1 a blast close by   2 a ring as a spark   3 a blast as a spark   4 a galaxy from outside, at the hour the most of its suns have something round them
 * It prints a line TIME a tree: the middle picture and one in twenty, in ms; and how many shells were drawn.
 */
'use strict';
const path = require('node:path'), { load } = require('../SPARKLE/kit.cjs');
const arg = (name, or) => { const k = process.argv.indexOf(`--${name}`); return k < 0 ? or : process.argv[k + 1]; };
const place = Number(arg('place', 0)), pictures = Number(arg('pictures', 480)), [w, h] = arg('size', '384x216').split('x').map(Number), was = arg('was', null);
const [name, zoom, cast, on] = [['a ring close by', 1.25, 'ring', 14], ['a blast close by', 2.8, 'blast', 1], ['a ring as a spark', 60, 'ring', 14], ['a blast as a spark', 120, 'blast', 1], ['a galaxy from outside, many of them', 1500, 'ring', -1]][place];
const { dot, sun } = require(`./cast/cast-${cast}.json`), CYCLE = 10, N = 2520;
function stand(root, label) {
  const K = load(root === null ? undefined : path.resolve(root), label), { S, C, D, palette, ground } = K, St = K.at('starfieldplus/sim'), NOW = K.at('starfieldplus/sun-now'), EN = K.at('starfieldplus/draw-ends');
  let moment = C.CYCLE_EPOCH + (N + 0.5) * CYCLE * 60_000, seed = 7;
  S.CYCLICAL_CLOCK.now = () => moment;
  NOW.SUNS_LIVE.on = true;
  const values = { ...K.at('cyclical/looks').OMEGA_DEFAULT, minutes: CYCLE, detail: 'high', cell: 4, pointer: 'ignore', moments: 0, spin: 0, drift: 0, flybys: 0 };
  const env = { w, h, pointer: null, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground, still: false };
  const state = D.omegaEngine.init(env, values), go = (k) => { for (let j = 0; j < k; j += 1) D.omegaEngine.step(state, values, env); };
  go(1); D.dive(state, dot, values, env);
  for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) go(1);
  for (let k = 0; k < 400 && NOW.livedBy(state.galaxy) === null; k += 1) go(1);
  const g = state.galaxy, s = g.systems[sun], { book } = NOW.livedBy(g), one = NOW.newSunNow();
  let step = book.dies[sun] + on;
  if (on < 0) { let most = -1; for (let at = 200; at < 1150; at += 5) { let n = 0; for (let k = 0; k < g.systems.length; k += 1) if (NOW.sunNow(book, k, at / 1200, one).puffs > 0) n += 1; if (n > most) [most, step] = [n, at - 10]; } console.log(`${label}: at step ${step} ${most} suns have something round them`); }
  moment = C.CYCLE_EPOCH + (N + step / 1200) * CYCLE * 60_000;
  St.goTo(g, sun, D.galaxyValues(state, values), -1);
  const hold = (turn) => { if (g.visit !== null) Object.assign(g.visit, { zoom, shown: zoom, yaw: Math.atan2(-s.x, -s.z) + 0.5 + turn, pitch: -0.42 }); };
  for (let k = 0; k < 300 && (k < 10 || g.visit === null || g.visit.arrive < 1); k += 1) { hold(0); go(4); }
  const px = new Uint32Array(w * h), took = [];
  let shells = 0;
  return { label, took, drawn: () => shells / Math.max(1, took.length), picture(n, counts) { moment += 1000 / 30; hold(n * 0.004); go(1); px.fill(0); const t0 = process.hrtime.bigint(); D.omegaEngine.render(state, values, px, palette, env); const ms = Number(process.hrtime.bigint() - t0) / 1e6; if (counts) { took.push(ms); shells += EN.endsDrawn.shells; } } };
}
const trees = [...(was === null ? [] : [stand(was, 'was')]), stand(null, 'now')];
// (A step is half a second, fifteen pictures: warmed in four of them, timed in thirty-two, and a shell is there for about forty.)
for (let n = 0; n < 60; n += 1) for (const t of trees) t.picture(n, false);
for (let n = 60; n < 60 + pictures; n += 1) for (const t of n % 2 ? trees : [...trees].reverse()) t.picture(n, true);
for (const { label, took, drawn } of trees) { took.sort((a, b) => a - b); console.log(`TIME ${name} ${w}x${h} | ${label} | the middle ${took[took.length >> 1].toFixed(2)} ms, one in twenty over ${took[Math.floor(took.length * 0.95)].toFixed(2)} | ${drawn().toFixed(1)} shells drawn a picture`); }
process.exit(0);
