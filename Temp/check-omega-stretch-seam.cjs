// check-omega-stretch-seam (SCALE-STRETCH card 3, G0 THE SEAM, 2026-12-13): every planet drawn, and the planet the camera
// follows, are placed by stretch.ts `seen`. With every ratio 1 (as shipped) nothing moves (the pinned-picture checks,
// check-starfieldplus-*, hold that dot for dot); here the STARS ratio is turned up to 3 in the check alone (a whole system
// drawn a third the size in the same galaxy: every orbit a third as far from its sun), so a centre that skips `seen` shows:
// it stays where it was. (Not SUN: past 2 sun radii SUN widens an orbit by SUN and divides it by SUN, so it stays put.)
// G1 THE STAR GULF (2026-12-18, SCALE-STRETCH 17.2: "frame, not shrink") changed what STARS means on the screen: a system is
// drawn at today's size and the rest of the galaxy STARS times as far, so claim 1 now holds the frame (x1.00), and its plant is
// G0's shrink coming back; claim 2's plant is the camera's target shrunk by G0's law while the drawing is framed.
//
// Claims:
//   1. SYSTEM (G1, frame not shrink): looking at a system whole, every planet drawn more than 2 cells from its sun is drawn
//      as far from it at STARS 3 as at STARS 1 (x1.00, within 2%): the system at today's size.
//   2. FOLLOWED: flown to a planet with STARS 3, the camera follows it where it is drawn: it sits on the visit's spot (`aim`),
//      within 3 cells, as it does at STARS 1.
//   3. AS SHIPPED: RATIOS is STARS 211 (G1 (SCALE-STRETCH 17.1: a system drawn STARS 211 times smaller, 24 rolls more) on, 2026-12-18), SUN and MOONS at
//      their true width, 52 and 18 (section 24, 2026-12-19: what grows as you zoom is each system's gear, held by check-omega-stretch-law).
// Plants (Temp/stretch-seam-plant.cjs): the frame dropped, G0's shrink in the drawing (claim 1 fails); the camera's target
// shrunk by G0's law while the drawing is framed (claim 2 fails).
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const REPO = process.cwd();
const OUT_DIR = process.env.SEAM_OUT || path.join(REPO, 'Temp', 'stretch-seam-out');
const lib = process.env.SEAM_LIB || path.join(REPO, 'app', 'lib');
fs.rmSync(OUT_DIR, { recursive: true, force: true });
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'),
  ...['starfieldplus/sim.ts', 'starfieldplus/def.ts', 'starfieldplus/stretch.ts', 'knobs.ts', 'engine.ts'].map((f) => path.join(lib, 'backdrops', f)),
  '--outDir', OUT_DIR, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict', '--jsx', 'react-jsx'], { stdio: 'inherit' });
const at = (f) => require(path.join(OUT_DIR, 'backdrops', f));
const ST = at('starfieldplus/sim.js');
const S = at('starfieldplus/stretch.js');
const D = at('starfieldplus/def.js');
const K = at('knobs.js');
const E = at('engine.js');

const [W, H] = [640, 360];
const V = K.parseValues(D.STARFIELD_PLUS_DEF, {});
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(60 + ((n * 97) % 180), 60 + ((n * 57) % 180), 60 + ((n * 151) % 180))]));
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const engine = ST.starfieldplusEngine;
const pixels = new Uint32Array(W * H);
const fails = [];
const ok = (yes, what) => {
  if (!yes) fails.push(what);
  console.log(`  ${yes ? 'ok  ' : 'FAIL'} ${what}`);
};

// (SCALE-STRETCH 17.1: SUN widens a system's orbits and MOONS a world's moons, on since 2026-12-19.)
// (Moved, section 24: the width on is the true one, 52 and 18, no longer 4; the gear that grows to it as you zoom is the law's to hold.)
ok(S.RATIOS.STARS === 211 && S.SUN_WIDTH === S.SUN_TRUE && S.SUN_TRUE === 52 && S.MOONS_WIDTH === S.MOONS_TRUE && S.MOONS_TRUE === 18 && S.RATIOS.SUN === S.SUN_WIDTH && S.RATIOS.MOONS === S.MOONS_WIDTH, `3. as shipped STARS 211 (G1 on), SUN and MOONS at their true width on, 52 and 18 (${JSON.stringify(S.RATIOS)})`);

const arrive = (state) => {
  for (let n = 0; n < 1200 && state.visit.arrive < 1; n += 1) engine.step(state, V, env, 1 / 60);
  for (let n = 0; n < 90; n += 1) engine.step(state, V, env, 1 / 60);
  engine.render(state, V, pixels, palette, env);
};
// A system with three planets or more, looked at whole.
const probe = ST.newStars(W, H, { atlas: null });
let k = 0;
while (k < probe.systems.length && probe.systems[k].planets.length < 3) k += 1;

// 1. SYSTEM.
const sunPlace = (stars) => {
  S.RATIOS.STARS = stars;
  const state = ST.newStars(W, H, { atlas: null });
  ST.goTo(state, k, V);
  arrive(state);
  const sx = state.lastX[k];
  const sy = state.lastY[k];
  const gaps = [];
  for (let p = 0; p < state.systems[k].planets.length; p += 1) gaps.push(Number.isNaN(state.pickX[p]) ? NaN : Math.hypot(state.pickX[p] - sx, state.pickY[p] - sy));
  S.RATIOS.STARS = 1;
  return { gaps, system: state.systems[k], state };
};
const one = sunPlace(1);
const three = sunPlace(3);
let counted = 0;
for (let p = 0; p < one.gaps.length; p += 1) {
  if (!(one.gaps[p] > 2) || Number.isNaN(three.gaps[p])) continue;
  counted += 1;
  const grew = three.gaps[p] / one.gaps[p];
  ok(Math.abs(grew - 1) < 0.02, `1. system ${k} planet ${p}: drawn ${one.gaps[p].toFixed(1)} cells from its sun at STARS 1, ${three.gaps[p].toFixed(1)} at STARS 3 (x${grew.toFixed(2)}, today's size)`);
}
ok(counted >= 2, `1. enough planets to judge (${counted})`);

// 2. FOLLOWED.
const followed = (stars) => {
  S.RATIOS.STARS = stars;
  const state = ST.newStars(W, H, { atlas: null });
  const p = state.systems[k].planets.length - 1;
  ST.goTo(state, k, V, p);
  arrive(state);
  const off = Math.hypot(state.pickX[p] - state.aim.x, state.pickY[p] - state.aim.y);
  S.RATIOS.STARS = 1;
  return { p, off };
};
for (const stars of [1, 3]) {
  const f = followed(stars);
  ok(f.off < 3, `2. at STARS ${stars}, the planet followed (${k}, ${f.p}) sits ${f.off.toFixed(1)} cells from the visit's spot`);
}

assert.equal(fails.length, 0, `${fails.length} failed: ${fails.join(' | ')}`);
console.log('check-omega-stretch-seam: every planet drawn and followed goes through seen');
