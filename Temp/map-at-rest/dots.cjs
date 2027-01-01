/*
 * THE WHOLE MAP AT COARSER DOTS, the black holes on and the web's helper thread at work: at which size do 19 pictures in 20 stand under 18.5 ms, at rest and turning?
 *   node Temp/map-at-rest/dots.cjs <universe> <minute> [--grids 600x323,480x259,400x216,360x194,300x162] [--back] [--no-holes]
 * Each size is a process of its own (nothing of one is in another's memory), paced as a page paces it. --back: the sizes the other way round (a computer that grows warm must not favour one).
 * Three stretches: the warm-up (900 pictures: the page practises its near views in them; on the laptop that lasts to about picture 790), at rest (388, four of the threads' rhythms), turning (388).
 * `TIMES` lines: the ms of every picture, in the order they were drawn.
 * 600 x 323 is today's. Of a window 2400 wide with DOT SIZE 4, 480 is 5 and 400 is 6; of one 1800 screen dots wide, 600 is 3, 360 is 5 and 300 is 6 (450 x 243, 4, lies between).
 */
'use strict';
process.env.WATCH ??= 'real';
const { spawnSync } = require('node:child_process');
const os = require('node:os');
const args = process.argv.slice(2);
const opt = (n, or) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : or);
const [N, M] = args.slice(0, 2).map(Number);
const HOLES = !args.includes('--no-holes');
const at = (v, u) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(u * v.length))];
/** How far it turns: a twentieth of the map's width a second. */
const TURN = 0.05 / 60;
const PARTS = [['warm-up', 900], ['at rest', 388], ['turning', 388]];

async function one(grid) {
  const L = require('../THE-VIEW/load.cjs');
  const [w, h] = grid.split('x').map(Number);
  const own = L.engine();
  own.lib('cyclical/one-hole.ts').ONE_HOLE.on = HOLES;
  const env = { w, h, pointer: null, solids: [], random: L.random(7), ground: own.lib('theme.ts').themeGround('signal', true) };
  const values = own.values({ minutes: 10 }), px = new Uint32Array(w * h), { V, clock, moment, palette } = own;
  clock.now = moment(N, (M - 0.2) / 60, 10);
  const state = V.surveyEngine.init(env, values), help = require('./thread.cjs').start(own.lib);
  const look = (x) => { const { root } = state.cosmos; root.cam = { x: x - Math.floor(x), y: 0.25, z: 1 / own.spreadAt(M / 60), lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true; };
  look(0.5);
  let next = performance.now(), q = 0, x = 0.5;
  for (const [part, count] of PARTS) {
    const rows = [], sets = help.seen.length;
    for (let k = 0; k < count; k += 1, q += 1) {
      next = Math.max(next + 1000 / 60, performance.now());
      while (performance.now() < next) { if (next - performance.now() > 3) await new Promise((go) => setTimeout(go, 1)); else await new Promise((go) => setImmediate(go)); }
      clock.now = moment(N, (M + q / 600) / 60, 10);
      if (part === 'turning') look((x += TURN));
      const from = performance.now();
      V.surveyEngine.step(state, values, env);
      px.fill(0);
      V.surveyEngine.render(state, values, px, palette, env);
      rows.push(performance.now() - from);
    }
    const mine = help.seen.slice(sets).filter((s) => !s.first), late = mine.filter((s) => s.over > (s.spent * 1000) / 60).length;
    console.log(`DOTS ${N}:${M} ${grid.padEnd(8)} ${part.padEnd(8)} ${rows.length} pictures: middle ${at(rows, 0.5).toFixed(2)}, 19 in 20 under ${at(rows, 0.95).toFixed(2)}, 99 in 100 ${at(rows, 0.99).toFixed(2)}, longest ${Math.max(...rows).toFixed(1)}; over 18.5 ${rows.filter((v) => v > 18.5).length}; sets of threads ${mine.length}, late ${late}`);
    console.log(`TIMES ${N}:${M} ${grid} ${part.replace(' ', '-')} ${rows.map((v) => v.toFixed(1)).join(' ')}`);
  }
  process.exit(0);
}
if (args.includes('--one')) one(opt('one')).catch((e) => { console.error(e); process.exit(1); });
else {
  const grids = opt('grids', '600x323,480x259,400x216,360x194,300x162').split(',');
  if (args.includes('--back')) grids.reverse();
  console.log(`DOTS ${N}:${M} on ${os.cpus()[0].model}, node ${process.version}, the black holes ${HOLES ? 'ON' : 'off'}, in this order: ${grids.join(', ')}`);
  let bad = 0;
  for (const grid of grids) bad += Number(spawnSync(process.execPath, [__filename, String(N), String(M), '--one', grid, ...(HOLES ? [] : ['--no-holes'])], { stdio: 'inherit' }).status !== 0);
  process.exit(bad > 0 ? 1 : 0);
}
