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
 *      pointer kept there, it stays under the pointer for two minutes (it moves on its thread, drawn k times longer); an
 *      arrow key, a drag or the pointer moved off lets go of it.
 *   (The older zoom, aim and dive checks run with the spread off: these are theirs with it on.)
 * Run: node Temp/check-cyclical-spread.cjs  (compiles itself)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..', '..');
const LIB = process.env.SPREAD_LIB || path.join(ROOT, 'app', 'lib');
const OUT_DIR = path.join(ROOT, 'Temp', 'cyclical-time-out' + (process.env.SPREAD_LIB ? '-plant' : ''));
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


const LEN = 60 * 60_000;
const [w, h] = [640, 360];
const pct = (list, q) => [...list].sort((a, b) => a - b)[Math.floor(q * (list.length - 1))];
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
for (const zoom of [4, 35]) {
  let T = C.CYCLE_EPOCH + 24 * LEN + Math.round(0.3 * LEN);
  S.CYCLICAL_CLOCK.now = () => T;
  const v = K.parseValues(CYCLICAL_DEF, {});
  const P = { x: 96, y: 72 };
  const env = { w, h, pointer: { ...P, down: false }, solids: [], random: () => 0.5, ground: 0 };
  const e = O.omegaEngine;
  const s = e.init(env, v);
  const px = new Uint32Array(w * h);
  e.step(s, v, env);
  const root = s.cosmos.root;
  const times = { followed: [], not: [] };
  let wrong = 0;
  for (let block = 0; block < 20; block += 1) {
    const on = block % 2 === 0;
    const cam = S.camForDot(s.cosmos, 6389, zoom, P.x, P.y, env);
    root.cam = { ...cam };
    root.camTo = { ...cam };
    root.aim = on ? { dot: 6389, px: P.x, py: P.y, at: T, dx: 0, dy: 0 } : null;
    for (let n = 0; n < 70; n += 1) {
      T += 1000 / 60;
      const t0 = performance.now();
      e.step(s, v, env);
      e.render(s, v, px, palette, env);
      const ms = performance.now() - t0;
      if (n >= 10) times[on ? 'followed' : 'not'].push(ms);
      if ((root.aim !== null && root.aim.follow === true) !== on) wrong += 1;
    }
  }
  console.log('TIME zoom ' + zoom + ': followed median ' + pct(times.followed, 0.5).toFixed(2) + ' ms, 95th ' + pct(times.followed, 0.95).toFixed(2) + '; not followed median ' + pct(times.not, 0.5).toFixed(2) + ', 95th ' + pct(times.not, 0.95).toFixed(2) + ' (' + times.not.length + ' frames each; ' + wrong + ' frames in the wrong state; rung ' + s.rung + ')');
}
