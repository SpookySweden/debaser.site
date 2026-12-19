/**
 * GL6b THE PICTURE SPREADS (GALAXY-LIFE 6.2, Luke's Q5 "(a) You see it spread"; 12-18 "Yes, bring it forward"). The real
 * engine, compiled fresh:
 *   1. THE NUMBER (`spreadAt`): 1 before SPREAD_TO and from POINT B on, 3 at THE TURN, `widthAt` in steps of 1/512 between, 1
 *      everywhere with `SPREAD.on` false; no step between two frames bigger than one 1/512 (no jump at THE TURN);
 *   2. THE PLACES: at the same camera zoom, every galaxy is drawn k times as far from the middle of the screen as with the spread
 *      off (`dotAt`), at minute 36 (k 3) and minute 20; and its oval's size is the same (`webOvalOf` from the size zoom);
 *   3. THE HOVER: at minute 36, zoomed in to the smudges, the pointer at a galaxy's place spread k times from the middle finds the
 *      galaxy today's pointer finds (`dotUnder` reads the place zoom, as the drawing does);
 *   4. THE FLOOR: rolled all the way out at minute 36 the camera stops at 1/3 and is the whole universe at home (`viewAt` not
 *      free); later, as BACK draws it in, the camera is raised to stay at the whole (never nearer out than 1/k);
 *   5. POINT B ON: a frame at minute 54 is the same, pixel for pixel, with the spread on and off; and at minute 3;
 *   6. A CLICK'S GLIDE at minute 18: the galaxy at the pointer is picked and glided to the middle;
 *   7. THE DIVE at minute 8: rolled in on a galaxy off the middle, it stays under the pointer and the dive goes into it;
 *   8. ITS SKY: dived into from the middle, at the hand-over the sky's galaxies on screen are where the web drew them, within a cell;
 *   9. THE FAR LIGHT HOLDS STILL: forty neighbouring steps of the spread, the camera still, move the dark matter's light only
 *      by the spread's own sub-cell move (under 30% of its cells a step, 45% at worst; the double floor was 65% and 83%).
 *  10. THE GOO KEEPING ITS GRAIN (GRAIN, off as shipped): on, the threads are laid on today's grid at any spread and,
 *      drawn k apart, scattered in their cells, not a lattice.
 *  11. CARRIED, NOT LAID AFRESH (GL6c): on to k 3 past where the threads' grid is an eighth off, no step moves most of them (the next goes in over the old).
 *  12. HELD WHILE IT STRETCHES (12-19, the dive meter's FOLLOW): rolled on a galaxy far off the middle at minute 18 and the
 *      pointer kept there, two minutes of the spread growing keep that galaxy under the pointer (space stretches about it).
 *   (The older zoom, aim and dive checks run with the spread off: these are theirs with it on.)
 * Run: node Temp/check-cyclical-spread.cjs  (compiles itself)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..', '..');
const LIB = process.env.SPREAD_LIB || path.join(ROOT, 'app', 'lib');
const OUT_DIR = path.join(ROOT, 'Temp', 'cyclical-drift-out' + (process.env.SPREAD_LIB ? '-plant' : ''));
fs.rmSync(OUT_DIR, { recursive: true, force: true });
const files = ['cyclical/dive.ts', 'cyclical/def.ts', 'engine.ts', 'knobs.ts'].map((f) => path.join(LIB, 'backdrops', f));
const made = spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), ...files, '--outDir', OUT_DIR, '--rootDir', LIB, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { encoding: 'utf8' });
assert.ok(fs.existsSync(path.join(OUT_DIR, 'backdrops', 'cyclical', 'sim.js')), `the compile made nothing: ${(made.stdout || '') + (made.stderr || '')}`.slice(0, 900));
const OUT = path.join(OUT_DIR, 'backdrops');
const O = require(OUT + '/cyclical/dive.js');
const S = require(OUT + '/cyclical/sim.js');
const C = require(OUT + '/cyclical/cycle.js');
const Y = require(OUT + '/cyclical/cosmology.js');
const K = require(OUT + '/knobs.js');
const E = require(OUT + '/engine.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
S.AUTO.on = false;


const RL = require(OUT + '/cyclical/rails.js');
const LEN = 60 * 60_000;
for (const on of [true, false]) for (const [name, stepMs, steps] of [['two minutes', 2000, 60], ['twenty seconds', 1000 / 60, 1200]]) for (const want of [5000, 5822, 6389]) for (const zoom of [4, 35]) {
  Y.SPREAD.on = on;
  const [w, h] = [320, 180];
  let T = C.CYCLE_EPOCH + 24 * LEN + Math.round((18 / 60) * LEN);
  S.CYCLICAL_CLOCK.now = () => T;
  const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
  const P = { x: 48, y: 36 };
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
  const e = O.omegaEngine;
  const s = e.init(env, v);
  e.step(s, v, env);
  const c = s.cosmos;
  let dot = want;
  while (c.rails.matterIn[dot] === 1) dot += 1;
  const cam = S.camForDot(c, dot, zoom, P.x, P.y, env);
  c.root.cam = { ...cam };
  c.root.camTo = { ...cam };
  env.pointer = { x: P.x, y: P.y, down: false };
  e.action(s, 'wheel-in', v, env);
  for (let n = 0; n < 60; n += 1) { T += 1000 / 60; e.step(s, v, env); }
  const read = () => ({ p: S.dotAt(c, dot, env), x: c.rails.matterX[dot], y: c.rails.matterY[dot], cam: { ...c.root.cam }, s: Math.max(env.w / RL.W, env.h / RL.H) * S.dotZoom(c, dot) * Y.spreadAt(c.rails.f), k: Y.spreadAt(c.rails.f) });
  const first = read();
  let was = first;
  const sum = { own: [0, 0], all: [0, 0] };
  for (let n = 0; n < steps && s.rung === 'cosmos'; n += 1) {
    T += stepMs;
    e.step(s, v, env);
    const now = read();
    const wrap = (d, size) => d - size * Math.round(d / size);
    sum.own[0] += wrap(now.x - was.x, RL.W) * now.s;
    sum.own[1] += wrap(now.y - was.y, RL.H) * now.s;
    was = now;
  }
  const off = Math.hypot(was.p.x - first.p.x, was.p.y - first.p.y);
  console.log('DRIFT spread ' + (on ? 'on ' : 'off') + ' ' + name + ' dot ' + dot + ' aim ' + (c.root.aim ? c.root.aim.dot : null) + ': moved ' + off.toFixed(2) + ' cells; its own motion alone ' + Math.hypot(...sum.own).toFixed(2) + '; k ' + first.k.toFixed(3) + ' to ' + was.k.toFixed(3) + ', zoom ' + first.cam.z.toFixed(2) + ', rung ' + s.rung);
}
