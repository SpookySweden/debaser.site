/*
 * THE ONE CENTRE switched off, against main: every picture the same to the last cell; and what a picture costs with it on, against off, by turns on one machine.
 *   node Temp/ending/centre-same.cjs same [--main <sha>] [--part 1/3]      (fetches that commit's own files beside this tree)
 *   node Temp/ending/centre-same.cjs on                                     (switched on: the same as off from 51:00 to the end of the opening, and to 1 cell in 500 up to the turn: what is chosen long before by when a galaxy will go is another)
 *   node Temp/ending/centre-same.cjs cost [--w 600 --h 323] [--pictures 240] (middle and one in twenty, the machine's own stopwatch)
 */
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'), what = process.argv[2];
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const load = (dir) => require(path.join(dir, 'Temp/THE-VIEW/load.cjs'));
function mains() {
  const git = (...list) => execFileSync('git', list, { cwd: ROOT, maxBuffer: 1 << 28 });
  let sha = opt('main', '');
  if (sha === '') { git('fetch', '--quiet', '--depth', '1', 'origin', 'main'); sha = git('rev-parse', 'FETCH_HEAD').toString().trim(); } else git('fetch', '--quiet', '--depth', '1', 'origin', sha);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'main-'));
  execFileSync('tar', ['-x', '-C', dir], { input: git('archive', sha, 'app/lib', 'app/theme', 'Temp/THE-VIEW', 'assets'), maxBuffer: 1 << 28 });
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'junction');
  console.log(`main is ${sha.slice(0, 9)}`);
  return dir;
}
/** A sky at a moment; `on`: null where the tree has no such switch. */
function sky(kit, { w, h, n, m, view, on, watch = null }) {
  const e = kit.engine(null, { watch });
  if (on !== null) e.lib('cyclical/ending-switch.ts').ONE_CENTRE.on = on;
  const ground = e.lib('theme.ts').themeGround('signal', true), env = { w, h, pointer: null, solids: [], random: kit.random(7), ground }, values = e.values({ minutes: 10 }), V = e.V.surveyEngine;
  e.clock.now = e.moment(n, m / 60, 10);
  const state = V.init(env, values), px = new Uint32Array(w * h);
  if (view === 'whole') V.action(state, 'survey', values, { ...env, still: true });
  else if (view !== 'rest') { const { root } = state.cosmos; root.cam = { x: 0.37, y: 0.21, z: view, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true; }
  return { px, step(ms) { e.clock.now += ms; V.step(state, values, env); px.fill(0); V.render(state, values, px, e.palette, env); return px; } };
}
if (what === 'cost') {
  const [w, h, pictures] = [Number(opt('w', 600)), Number(opt('h', 323)), Number(opt('pictures', 240))], kit = load(ROOT);
  const at = (list, q) => [...list].sort((a, b) => a - b)[Math.floor(list.length * q)].toFixed(1);
  console.log(`${w} x ${h}, ${os.cpus()[0].model.trim()}; middle / one in twenty, ms`);
  for (const view of ['rest', 'whole']) for (const m of opt('at', '38,42,45,47,49').split(',').map(Number)) {
    // (Each its own engine, a picture of the one and a picture of the other, so that a busy machine is as busy for both.)
    const pair = [false, true].map((on) => sky(load(ROOT), { w, h, n: 4093, m, view, on, watch: 'real' })), took = [[], []];
    for (let k = 0; k < pictures + 60; k += 1) for (const q of k % 2 ? [0, 1] : [1, 0]) { const t = performance.now(); pair[q].step(1000 / 60); if (k >= 60) took[q].push(performance.now() - t); }
    // (And each alone: two engines by turns are slower both, for the computer holds only so much at hand.)
    const alone = [false, true].map((on) => { const one = sky(load(ROOT), { w, h, n: 4093, m, view, on, watch: 'real' }), list = []; for (let k = 0; k < pictures + 60; k += 1) { const t = performance.now(); one.step(1000 / 60); if (k >= 60) list.push(performance.now() - t); } return `${at(list, 0.5)} / ${at(list, 0.95)}`; });
    console.log(`${view.padEnd(5)} ${m}:00  alone: today ${alone[0]}   one centre ${alone[1]}`);
    console.log(`${view.padEnd(5)} ${m}:00  today ${at(took[0], 0.5)} / ${at(took[0], 0.95)}   one centre ${at(took[1], 0.5)} / ${at(took[1], 0.95)}`);
  }
} else {
  const two = what === 'same' ? [load(mains()), load(ROOT)] : [load(ROOT), load(ROOT)], list = [];
  const minutes = what === 'same' ? [2, 4.7, 20, 35.9, 36.5, 42, 46, 49.5, 52, 57, 59.5] : [20, 33, 35, 35.8, 51.02, 53, 56, 58, 59.5, 60.5, 63, 64.8];
  for (const n of [4093, 4094]) for (const view of ['rest', 'whole', 5]) for (const m of minutes) list.push({ w: 384, h: 216, n, m, view });
  const [part, parts] = opt('part', '1/1').split('/').map(Number);
  let [red, pictures, lit] = [0, 0, 0];
  for (const [k, one] of list.entries()) {
    if (k % parts !== part - 1) continue;
    const pair = two.map((kit, q) => sky(kit, { ...one, on: what === 'same' ? (q === 0 ? null : false) : q === 1 }));
    let off = 0;
    for (let s = 0; s < 5; s += 1) { const [a, b] = pair.map((p) => p.step(1000 / 60)); for (let i = 0; i < a.length; i += 1) { if (a[i] !== b[i]) off += 1; if (a[i] !== 0) lit += 1; } pictures += 1; }
    const may = what === 'on' && one.m < 36 ? (5 * one.w * one.h) / 500 : 0;
    if (off > 0 && off <= may) console.log(`  (universe ${one.n}, ${one.view}, minute ${one.m}: ${off} cells in 5 pictures)`);
    if (off > may) { red += 1; console.log(`  DIFFERS universe ${one.n}, ${one.view}, minute ${one.m}: ${off} cells in 5 pictures`); }
  }
  console.log(`${red ? 'RED' : 'GREEN'} ${what}: ${pictures} pictures, ${lit} lit cells, ${red} skies differ`);
  process.exit(red || pictures === 0 || lit === 0 ? 1 : 0);
}
