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
 *   5. POINT B ON: a frame at minute 54 is the same, pixel for pixel, with the spread on and off; and at minute 3.
 * Run: node Temp/check-cyclical-spread.cjs  (compiles itself)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const LIB = process.env.SPREAD_LIB || path.join(ROOT, 'app', 'lib');
const OUT_DIR = path.join(ROOT, 'Temp', 'cyclical-spread-out' + (process.env.SPREAD_LIB ? '-plant' : ''));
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

// 1. The number.
{
  const k = Y.spreadAt;
  for (const f of [0, 0.03, 0.0799, 0.85, 0.9, 0.97, 0.999]) assert.equal(k(f), 1, `spreadAt(${f}) is 1, today's`);
  assert.equal(k(0.6), 3, 'THE TURN: three times as far apart');
  for (const f of [0.1, 0.3, 0.5, 0.7, 0.8]) {
    assert.ok(Math.abs(k(f) - Y.widthAt(f)) <= 0.5 / 512 + 1e-12, `spreadAt(${f}) is widthAt's to a 1/512`);
    assert.equal(Math.round(k(f) * 512), k(f) * 512, `spreadAt(${f}) in steps of 1/512`);
  }
  // A frame of an 8-minute cycle at 30 a second is 1/14400 of it: no step bigger than one 1/512 anywhere.
  let worst = 0;
  for (let f = 0.07; f < 0.86; f += 1 / 14400) worst = Math.max(worst, Math.abs(k(f + 1 / 14400) - k(f)));
  assert.ok(worst <= 1 / 512 + 1e-12, `no jump from one frame to the next (worst ${worst})`);
  Y.SPREAD.on = false;
  for (const f of [0.1, 0.6, 0.8]) assert.equal(k(f), 1, `SPREAD.on false: 1 at ${f}`);
  Y.SPREAD.on = true;
  console.log('1. the number: 1 outside OUT AND BACK, 3 at THE TURN, smooth frame to frame, off is 1');
}

const LENGTH = 60 * 60_000;
const values = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
const open = (share) => {
  const real = C.CYCLE_EPOCH + 24 * LENGTH + Math.round(share * LENGTH);
  S.CYCLICAL_CLOCK.now = () => real;
  const env = { w: 228, h: 128, pointer: null, solids: [], random: () => 0.5, ground: 0 };
  const state = O.omegaEngine.init(env, values);
  O.omegaEngine.step(state, values, env);
  return { state, env, cosmos: state.cosmos };
};
const withSpread = (on, fn) => {
  Y.SPREAD.on = on;
  try {
    return fn();
  } finally {
    Y.SPREAD.on = true;
  }
};

// 2. The places, and the sizes.
for (const share of [0.6, 20 / 60]) {
  const { env, cosmos } = open(share);
  const k = Y.spreadAt(cosmos.rails.f);
  assert.ok(k > 1.5, `minute ${share * 60}: spread (${k})`);
  const cam = { x: cosmos.root.cam.x, y: cosmos.root.cam.y, z: 4 };
  let n = 0;
  for (let i = 0; i < cosmos.rails.matterX.length; i += 7) {
    const on = S.dotAt(cosmos, i, env, cam);
    const off = withSpread(false, () => S.dotAt(cosmos, i, env, cam));
    assert.ok(Math.abs(on.x - env.w / 2 - k * (off.x - env.w / 2)) < 1e-6 && Math.abs(on.y - env.h / 2 - k * (off.y - env.h / 2)) < 1e-6, `dot ${i} drawn k times as far from the middle`);
    n += 1;
  }
  const i = 3;
  assert.deepEqual(S.webOvalOf(cosmos, i, 4), withSpread(false, () => S.webOvalOf(cosmos, i, 4)), 'an oval keeps its size');
  console.log(`2. minute ${Math.round(share * 60)}: ${n} galaxies drawn ${k}x as far apart, ovals the same size`);
}

// 3. The hover reads the place zoom as the drawing does: the pointer at today's place, stretched k times from the middle, finds
// the same galaxy as today's pointer there.
for (const zoom of [1.5, 6]) {
  // (1.5: the flat web; 6: the deep one, placed through the lift.)
  const { env, cosmos } = open(0.6);
  cosmos.root.cam = { ...cosmos.root.cam, z: zoom };
  cosmos.root.camTo = { ...cosmos.root.cam };
  const k = Y.spreadAt(cosmos.rails.f);
  let tried = 0;
  let same = 0;
  for (let px = 20; px < env.w - 20; px += 9)
    for (let py = 12; py < env.h - 12; py += 9) {
      const off = withSpread(false, () => S.dotUnder(cosmos, px, py, env, 3));
      if (off < 0) continue;
      const qx = env.w / 2 + (px - env.w / 2) * k;
      const qy = env.h / 2 + (py - env.h / 2) * k;
      if (qx < 0 || qy < 0 || qx >= env.w || qy >= env.h) continue;
      tried += 1;
      if (S.dotUnder(cosmos, qx, qy, env, 3 * k) === off) same += 1;
    }
  assert.ok(tried >= 5 && same === tried, `the hover finds the same galaxy at its spread place (${same} of ${tried})`);
  console.log(`3. the hover at zoom ${zoom}: ${same} of ${tried} galaxies found at their place spread ${k}x`);
}

// 4. The floor.
{
  const { state, env, cosmos } = open(0.6);
  for (let n = 0; n < 40; n += 1) S.cyclicalEngine.action(cosmos, 'wheel-out', values, env);
  assert.ok(Math.abs(cosmos.root.camTo.z - 1 / 3) < 1e-9, `rolled out, the camera stops at 1/3 (${cosmos.root.camTo.z})`);
  const v = S.viewAt(env.w, env.h, cosmos.root.camTo, Y.spreadAt(cosmos.rails.f));
  assert.equal(v.free, false, 'and that is the whole universe, at home');
  cosmos.root.cam = { ...cosmos.root.camTo };
  const later = C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.75 * LENGTH);
  S.CYCLICAL_CLOCK.now = () => later;
  O.omegaEngine.step(state, values, env);
  const k = Y.spreadAt(cosmos.rails.f);
  assert.ok(k < 3 && cosmos.root.cam.z >= 1 / k - 1e-12 && cosmos.root.camTo.z >= 1 / k - 1e-12, `BACK: raised to stay whole (k ${k}, z ${cosmos.root.cam.z})`);
  console.log(`4. the floor: 1/3 at minute 36, the whole at home; ${cosmos.root.cam.z.toFixed(3)} by minute 45 (k ${k})`);
}

// 5. Outside OUT AND BACK, today's picture.
{
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  for (const share of [54 / 60, 3 / 60]) {
    const frame = (on) =>
      withSpread(on, () => {
        const { state, env } = open(share);
        const pixels = new Uint32Array(env.w * env.h);
        O.omegaEngine.render(state, values, pixels, palette, env);
        return pixels;
      });
    const a = frame(true);
    const b = frame(false);
    let diff = 0;
    for (let n = 0; n < a.length; n += 1) if (a[n] !== b[n]) diff += 1;
    assert.equal(diff, 0, `minute ${share * 60}: the same frame, spread on or off`);
  }
  console.log('5. minutes 54 and 3: pixel for pixel today\'s');
}
console.log('SPREAD: all claims held');
