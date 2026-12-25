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
 *      pointer kept there, it stays under the pointer for two minutes, the spread on and off (it moves on its thread, drawn k times
 *      longer); the others drift on; the pointer moved off or gone, a drag, an arrow or rolling all the way out lets go, with no jump.
 *   (The older zoom, aim and dive checks run with the spread off: these are theirs with it on.)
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
const { inMeeting } = require(OUT + '/cyclical/pair-map.js');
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
    // (Two that are meeting are drawn by their pass, true to size, not by their own places: `pair-map.ts`.)
    if (inMeeting(cosmos, i)) continue;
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
  // (Close together: the middle of the map can be a hollow.)
  for (let px = 20; px < env.w - 20; px += 4)
    for (let py = 12; py < env.h - 12; py += 4) {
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

// 5. Outside OUT AND BACK, today's picture. (Since THE HOT SOUP, 2026-12-23, a page that opens at 3:00 gets that picture ready over its first ones, some sixty of them,
// and then stands: so what is held alike is the picture each comes to, one that has not changed for sixty in a row, and that each does come to one.)
{
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  for (const share of [54 / 60, 3 / 60]) {
    const frame = (on) =>
      withSpread(on, () => {
        const { state, env } = open(share);
        const { perf } = S.CYCLICAL_CLOCK;
        let ms = 1e6;
        S.CYCLICAL_CLOCK.perf = () => ms;
        let pixels = new Uint32Array(env.w * env.h);
        let stood = 0;
        let n = 0;
        for (; stood < 60 && n < 900; n += 1) {
          const next = new Uint32Array(env.w * env.h);
          ms += 1000 / 60;
          O.omegaEngine.step(state, values, env);
          O.omegaEngine.render(state, values, next, palette, env);
          stood = n > 0 && next.every((c, k) => c === pixels[k]) ? stood + 1 : 0;
          pixels = next;
        }
        S.CYCLICAL_CLOCK.perf = perf;
        assert.equal(stood, 60, `minute ${share * 60}: the page comes to a picture and stays at it (after ${n})`);
        return pixels;
      });
    const a = frame(true);
    const b = frame(false);
    let diff = 0;
    for (let n = 0; n < a.length; n += 1) if (a[n] !== b[n]) diff += 1;
    assert.equal(diff, 0, `minute ${share * 60}: the same frame, spread on or off`);
  }
  console.log('5. minutes 54 and 3: pixel for pixel today\'s, each once its page stands');
}
// 6. A CLICK'S GLIDE at minute 18 (k about 2.2): a galaxy drawn at the pointer (camForDot reads the place zoom, so it is
// there), a quick click there picks it (goDotAt) and the map glides it to the middle, at least GO's zoom close; it is within k
// cells of the middle after (its own motion on its thread is drawn k times longer too).
{
  const LEN = 60 * 60_000;
  let T = C.CYCLE_EPOCH + 24 * LEN + Math.round(0.3 * LEN);
  S.CYCLICAL_CLOCK.now = () => T;
  const GO = require(OUT + '/cyclical/click-go.js');
  const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0, pointer: 'hole' });
  const [w, h] = [228, 128];
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
  const AT = { x: Math.round(w * 0.3), y: Math.round(h * 0.35) };
  const run = (state, n, p) => {
    for (let q = 0; q < n; q += 1) {
      env.pointer = p;
      O.omegaEngine.step(state, v, env);
      T += 1000 / 60;
    }
  };
  const state = O.omegaEngine.init(env, v);
  O.omegaEngine.step(state, v, env);
  const cosmos = state.cosmos;
  const k = Y.spreadAt(cosmos.rails.f);
  let I = -1;
  for (let i = 0; i < cosmos.cycle.matter.n && I < 0; i += 1) {
    if (cosmos.rails.matterIn[i] === 1) continue;
    const cam = S.camForDot(cosmos, i, 6, AT.x, AT.y, env);
    cosmos.root.cam = { ...cam };
    cosmos.root.camTo = { ...cam };
    if (S.goDotAt(cosmos, AT.x, AT.y, env) === i) I = i;
  }
  assert.ok(I >= 0 && k > 2, `a galaxy to click at minute 18 (${I}, k ${k})`);
  const cam = S.camForDot(cosmos, I, 6, AT.x, AT.y, env);
  cosmos.root.cam = { ...cam };
  cosmos.root.camTo = { ...cam };
  cosmos.root.aim = null;
  const at = S.dotAt(cosmos, I, env);
  assert.ok(Math.hypot(at.x - AT.x, at.y - AT.y) <= 1, `camForDot puts it at the pointer, spread (${at.x.toFixed(1)}, ${at.y.toFixed(1)})`);
  env.pointer = { x: AT.x, y: AT.y, down: true };
  O.omegaEngine.press(state, AT.x, AT.y, v, env, false);
  run(state, 6, { x: AT.x, y: AT.y, down: true });
  run(state, 2, { x: AT.x, y: AT.y, down: false });
  run(state, 150, { x: AT.x, y: AT.y, down: false });
  const end = S.dotAt(cosmos, I, env);
  const off = Math.hypot(end.x - w / 2, end.y - h / 2);
  assert.ok(cosmos.root.pokes.length === 0 && off <= k && cosmos.root.cam.z >= GO.GO.zoom * 0.99, `a quick click glides it to the middle (${off.toFixed(2)} cells off, zoom ${cosmos.root.cam.z.toFixed(1)}, ${cosmos.root.pokes.length} holes dropped)`);
  console.log(`6. a click's glide at minute 18 (k ${k}): galaxy ${I} from the pointer to ${off.toFixed(2)} cells off the middle, zoom ${cosmos.root.cam.z.toFixed(1)}`);
}

// 7 and 8. THE DIVE AND ITS SKY at minute 8 (k about 1.3). 7: the wheel rolled in on a galaxy off the middle, under the pointer,
// keeps it there and dives into it (zoomAbout and the aim read the place zoom). 8: dived into from the middle (as
// check-cyclical-websky does: the sky is laid from the web seen straight on), every galaxy of the sky that is ahead and on the
// screen at the hand-over is where the web drew it, within a cell and a quarter times k (websky's scale and skyNow's web carry the spread).
{
  const LEN = 60 * 60_000;
  const [W2, H2] = [320, 180];
  const v = K.parseValues(CYCLICAL_DEF, {});
  const dive = (P) => {
    let T = C.CYCLE_EPOCH + 24 * LEN + Math.round((8 / 60) * LEN);
    S.CYCLICAL_CLOCK.now = () => T;
    const env = { w: W2, h: H2, pointer: null, solids: [], random: () => 0.5, ground: 0 };
    const e = O.omegaEngine;
    const s = e.init(env, v);
    const px = new Uint32Array(W2 * H2);
    const run = () => {
      T += 1000 / 60;
      e.step(s, v, env);
      e.render(s, v, px, {}, env);
    };
    run();
    const k = Y.spreadAt(s.cosmos.rails.f);
    let dot = -1;
    for (let i = 5000; i < s.cosmos.cycle.matter.n && dot < 0; i += 1) if (s.cosmos.rails.matterIn[i] !== 1) dot = i;
    const cam = S.camForDot(s.cosmos, dot, 4, P.x, P.y, env);
    s.cosmos.root.cam = { ...cam };
    s.cosmos.root.camTo = { ...cam };
    env.pointer = { x: P.x, y: P.y, down: false };
    let worst = 0;
    for (let n = 0; n < 90 && s.rung !== 'galaxy'; n += 1) {
      e.action(s, 'wheel-in', v, env);
      for (let j = 0; j < 7 && s.rung !== 'galaxy'; j += 1) {
        run();
        if (s.rung !== 'galaxy' && s.cosmos.root.cam.z < 30) {
          const p = S.dotAt(s.cosmos, dot, env);
          worst = Math.max(worst, Math.hypot(p.x - P.x, p.y - P.y));
        }
      }
    }
    return { s, env, k, dot, worst, webCam: { ...s.cosmos.root.cam } };
  };
  {
    const { s, k, dot, worst } = dive({ x: Math.round(W2 * 0.4), y: Math.round(H2 * 0.42) });
    assert.ok(k > 1.2 && s.rung === 'galaxy' && s.dot === dot, `rolled in on galaxy ${dot} off the middle, the dive goes into it (${s.rung}, ${s.dot}, k ${k})`);
    assert.ok(worst <= 3, `and on the way in it stays under the pointer (at most ${worst.toFixed(2)} cells off it)`);
    console.log(`7. the dive at minute 8 (k ${k}): into galaxy ${dot} off the middle, at most ${worst.toFixed(2)} cells off the pointer on the way`);
  }
  {
    const { s, env, dot, webCam, k } = dive({ x: W2 / 2, y: H2 / 2 });
    assert.ok(s.rung === 'galaxy' && s.dot === dot, `dived into galaxy ${dot} from the middle (${s.rung}, ${s.dot})`);
    const c = s.galaxy.camera;
    const gaps = [];
    for (const g of s.sky ?? []) {
      const depth = g.x * c.fx + g.y * c.fy + g.z * c.fz;
      if (depth < 0.2) continue;
      const web = S.dotAt(s.cosmos, g.dot, env, webCam);
      if (web.x < 0 || web.x >= W2 || web.y < 0 || web.y >= H2) continue;
      const sx = W2 / 2 + ((g.x * c.rx + g.y * c.ry + g.z * c.rz) / depth) * c.focal;
      const sy = H2 / 2 - ((g.x * c.ux + g.y * c.uy + g.z * c.uz) / depth) * c.focal;
      gaps.push(Math.hypot(sx - web.x, sy - web.y));
    }
    gaps.sort((a, b) => a - b);
    // (Within a cell drawn k times as far: with the spread off they are 0.7 to 1.2 cells off at minute 8, a small offset of the
    // hand-over's own that the spread draws k times as long, 1.0 to 1.6 at k 1.32. The sky without the spread is r (k - 1) / k off.)
    assert.ok(gaps.length >= 3 && gaps[gaps.length - 1] <= 1.25 * k, `the sky from inside is where the web drew it: ${gaps.length} on screen, the worst ${gaps.length ? gaps[gaps.length - 1].toFixed(2) : '-'} cells (at most ${(1.25 * k).toFixed(2)})`);
    console.log(`8. its sky: ${gaps.length} galaxies on screen where the web drew them, median ${gaps[gaps.length >> 1].toFixed(2)}, worst ${gaps[gaps.length - 1].toFixed(2)} cells`);
  }
}

// 9. THE FAR LIGHT HOLDS STILL: the camera still at minute 24 (k about 2.65), forty neighbouring steps of the spread (a 512th
// each, about two seconds apart) redraw the dark matter's light (`drawUnseen`: its far light and laid threads) with only the
// spread's own move: under a quarter of a cell, so a speck crosses into the next cell now and then (about a sixth of them a step),
// never most of it at once. (Not "no cell at all": a move of a fraction of a cell still crosses cell edges. Two floors, the
// screen's offset and each speck's place apart, slid whole bands a cell at once: 65% a step, 83% at worst.)
{
  const D = require(OUT + '/cyclical/darkmatter.js');
  const real = D.drawUnseen;
  let cap = null;
  D.drawUnseen = (pixels, ...rest) => {
    cap = { before: Uint32Array.from(pixels), rest };
    real(pixels, ...rest);
  };
  const sparks = D.HOW.sparks;
  D.HOW.sparks = 0;
  try {
    const [w, h] = [640, 360];
    const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
    const v = { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
    const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0, still: false };
    let now = C.CYCLE_EPOCH + (158 + 0.4) * 3_600_000;
    S.CYCLICAL_CLOCK.now = () => now;
    const state = S.cyclicalEngine.init(env, v);
    Object.assign(state.root.cam, { x: 0.42, y: 0.24, z: 1 });
    Object.assign(state.root.camTo, { x: 0.42, y: 0.24, z: 1 });
    const px = new Uint32Array(w * h);
    for (let n = 0; n < 3; n += 1) {
      S.CYCLICAL_CLOCK.now = () => now;
      S.cyclicalEngine.step(state, v, env);
      px.fill(0);
      S.cyclicalEngine.render(state, v, px, palette, env);
      now += 100;
    }
    assert.ok(cap !== null, 'the dark matter drew');
    const v0 = cap.rest[2];
    assert.ok(v0.k > 2.5, `minute 24 is spread (${v0.k})`);
    const drawn = (k) => {
      const [pw, ph, , ...more] = cap.rest;
      const out = Uint32Array.from(cap.before);
      real(out, pw, ph, { ...S.viewAt(w, h, { x: v0.cx, y: v0.cy, z: 1 }, k), seen: 1, tick: v0.tick }, ...more);
      const lit = new Set();
      for (let i = 0; i < w * h; i += 1) if (out[i] !== cap.before[i]) lit.add(i);
      return lit;
    };
    const shares = [];
    let prev = drawn(v0.k);
    for (let n = 1; n <= 40; n += 1) {
      const next = drawn(v0.k + n / 512);
      let moved = 0;
      for (const i of prev) if (!next.has(i)) moved += 1;
      for (const i of next) if (!prev.has(i)) moved += 1;
      shares.push(moved / Math.max(1, prev.size));
      prev = next;
    }
    const mean = shares.reduce((a, b) => a + b, 0) / shares.length;
    const most = Math.max(...shares);
    assert.ok(prev.size > 1000 && mean < 0.3 && most < 0.45, `the far light holds still as the spread steps: ${(mean * 100).toFixed(1)}% of its cells a step, ${(most * 100).toFixed(1)}% at worst (${prev.size} cells)`);
    console.log(`9. the far light, 40 steps of the spread with the camera still: ${(mean * 100).toFixed(1)}% of its ${prev.size} cells a step, ${(most * 100).toFixed(1)}% at worst`);
    // 11. GL6c: on past where the threads' grid is an eighth off the screen's (k from 2.73 to 3, a 512th a step): carried to
    // the new grid, not laid afresh, so the step that moves them is like the others (a fresh lay re-dealt the web: most of it at once).
    const across = [];
    let first = v0.k + 40 / 512;
    for (let n = 1; first + n / 512 <= 3; n += 1) {
      const next = drawn(first + n / 512);
      let moved = 0;
      for (const i of prev) if (!next.has(i)) moved += 1;
      for (const i of next) if (!prev.has(i)) moved += 1;
      across.push(moved / Math.max(1, prev.size));
      prev = next;
    }
    // (0.6, not 0.5, since SAME FOR ALL: the grid goes by steps that are everybody's, up to an eighth finer or coarser than this view's own; laid afresh it is over 1.)
    const worst = Math.max(...across);
    assert.ok(across.length > 100 && worst < 0.6, `past an eighth the threads go in over the old, never laid afresh at once: ${(worst * 100).toFixed(1)}% of the cells at the worst of ${across.length} steps`);
    // (and, the review's gap: the clock moving on within the one moment the field is made for (a 400th of the cycle), the next set is
    // laid on the new grid and goes in, never the old drawn stretched past an eighth until the moment turns.)
    const view3 = { ...S.viewAt(w, h, { x: v0.cx, y: v0.cy, z: 1 }, 3), seen: 1, tick: v0.tick };
    const [gridAt3] = D.threadGrid(view3);
    const [, , , cycle0, rails0, ...after] = cap.rest;
    // (Sixty pictures: a clear web has more light along its threads to pair, and thirty are not always enough.)
    // (past a turn of the threads (a 500th) from the frame drawn, and short of the moment's end)
    const [lo, hi] = [rails0.f + 1 / 500 + 1e-6, (Math.floor(rails0.f * 400) + 1) / 400];
    assert.ok(hi - lo > 2e-4, `the moment has room past a turn (${rails0.f})`);
    for (let n = 0; n < 60; n += 1) real(Uint32Array.from(cap.before), w, h, view3, cycle0, { ...rails0, f: lo + ((hi - lo) * n) / 61 }, ...after);
    assert.ok(D.DREW.grid === D.DREW.keeps && Math.abs(D.DREW.keeps / gridAt3 - 1) < 0.125, `within one moment the threads go in on the grid kept, an eighth of the screen's at most (${D.DREW.grid} shown, ${D.DREW.keeps} kept, the screen's ${gridAt3})`);
    console.log(`11. on to k 3 (${across.length} steps, the threads' grid an eighth off on the way): ${(worst * 100).toFixed(1)}% at worst; shown on grid ${D.DREW.grid} for ${gridAt3}`);
  } finally {
    D.drawUnseen = real;
    D.HOW.sparks = sparks;
  }
}

// 10. THE GOO KEEPING ITS GRAIN (darkmatter.ts `GRAIN`, Luke's other look; off as shipped, D11 keeps the swirls). On, the
// threads are laid on today's grid whatever the spread (so never laid anew as it steps), and drawn k apart at minute 36 (k 3)
// they are scattered in their cells, not a lattice on every third column: no third of the columns, nor of the rows, holds
// more than 45% of the lit cells (a third each when scattered; a lattice puts nearly all on one).
{
  const D = require(OUT + '/cyclical/darkmatter.js');
  assert.equal(D.GRAIN.on, false, 'GRAIN is off as shipped (D11: the swirls)');
  const [w, h] = [640, 360];
  const cam = { x: 0.42, y: 0.24, z: 1 };
  const grown = D.threadGrid(S.viewAt(w, h, cam, 3));
  assert.ok(grown[0] > D.threadGrid(S.viewAt(w, h, cam, 1))[0] * 2.5, 'GRAIN off: the threads are laid at the spread\'s size (the swirls)');
  const real = D.drawUnseen;
  let cap = null;
  D.drawUnseen = (pixels, ...rest) => {
    cap = { before: Uint32Array.from(pixels), rest };
    real(pixels, ...rest);
  };
  const [sparks, count] = [D.HOW.sparks, D.HOW.count];
  D.HOW.sparks = 0;
  D.GRAIN.on = true;
  try {
    const today = D.threadGrid(S.viewAt(w, h, cam, 1));
    for (const k of [1.5, 2.65, 2.65 + 1 / 512, 3]) assert.deepEqual(D.threadGrid(S.viewAt(w, h, cam, k)), today, `GRAIN: the threads' grid at k ${k} is today's (${D.threadGrid(S.viewAt(w, h, cam, k))} against ${today})`);
    const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
    const v = { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
    const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0, still: false };
    const now = C.CYCLE_EPOCH + (158 + 0.6) * 3_600_000;
    S.CYCLICAL_CLOCK.now = () => now;
    const state = S.cyclicalEngine.init(env, v);
    Object.assign(state.root.cam, cam);
    Object.assign(state.root.camTo, cam);
    const px = new Uint32Array(w * h);
    for (let n = 0; n < 3; n += 1) {
      S.cyclicalEngine.step(state, v, env);
      px.fill(0);
      S.cyclicalEngine.render(state, v, px, palette, env);
    }
    assert.ok(cap !== null && cap.rest[2].k === 3, `minute 36 is spread 3 (${cap && cap.rest[2].k})`);
    // The threads alone: the far light's specks are scattered anyway.
    D.HOW.count = 0;
    const out = Uint32Array.from(cap.before);
    real(out, ...cap.rest);
    const cols = [0, 0, 0];
    const rows = [0, 0, 0];
    let lit = 0;
    for (let i = 0; i < w * h; i += 1) {
      if (out[i] === cap.before[i]) continue;
      cols[(i % w) % 3] += 1;
      rows[Math.floor(i / w) % 3] += 1;
      lit += 1;
    }
    const most = Math.max(...cols, ...rows) / Math.max(1, lit);
    assert.ok(lit > 300 && most < 0.45, `GRAIN at k 3: the threads scattered, not a lattice (${(most * 100).toFixed(1)}% on one third of the columns or rows, ${lit} cells)`);
    console.log(`10. GRAIN: the threads on today's grid at every spread; at k 3 scattered (${(most * 100).toFixed(1)}% at most on a third of the columns or rows, ${lit} cells)`);
  } finally {
    D.drawUnseen = real;
    D.HOW.sparks = sparks;
    D.HOW.count = count;
    D.GRAIN.on = false;
  }
}

// 12. HELD WHILE IT STRETCHES: at minute 18, a galaxy put under a pointer far off the middle, rolled on once (the aim) and the
// pointer kept there. (3) The clock goes on two minutes, two seconds a step, and it stays within a cell and a half of the pointer,
// with the spread on and off. (Unfollowed, its own motion took it 33 cells off: the dive meter's FOLLOW.) (2) Only the camera
// follows: every galaxy is where it is in a universe nobody follows, and the others on the screen drift past. (1) Let go of, by
// the pointer moved off or gone, a drag, an arrow or rolled all the way out, the view goes on from where it is: no jump; and the
// galaxy slides on its own again.
for (const on of [true, false])
  withSpread(on, () => {
    const LEN = 60 * 60_000;
    const [w, h] = [320, 180];
    const FROM = C.CYCLE_EPOCH + 24 * LEN + Math.round((18 / 60) * LEN);
    const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
    const P = { x: Math.round(w * 0.15), y: Math.round(h * 0.2) };
    const R = require(OUT + '/cyclical/rails.js');
    const e = O.omegaEngine;
    // Rolled on galaxy `dot`, then two minutes with the pointer still.
    const scene = (aimed) => {
      const u = { T: FROM };
      S.CYCLICAL_CLOCK.now = () => u.T;
      u.env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
      u.s = e.init(u.env, v);
      u.step = (ms) => {
        u.T += ms;
        e.step(u.s, v, u.env);
      };
      u.step(0);
      const cosmos = (u.cosmos = u.s.cosmos);
      u.dot = 5000;
      // (One whose own rail takes it well across the screen in the two minutes: on the map that gathers gently most only creep along their threads.)
      const later = R.stateAt(cosmos.cycle, cosmos.rails.f + 2 / 60);
      const goes = (i) => { const near = (d, span) => d - span * Math.round(d / span); return Math.hypot(near(later.matterX[i] - cosmos.rails.matterX[i], R.W), near(later.matterY[i] - cosmos.rails.matterY[i], R.H)) * 4 * w; };
      while (cosmos.rails.matterIn[u.dot] === 1 || later.matterIn[u.dot] === 1 || goes(u.dot) < 7) u.dot += 1;
      const cam = S.camForDot(cosmos, u.dot, 4, P.x, P.y, u.env);
      cosmos.root.cam = { ...cam };
      cosmos.root.camTo = { ...cam };
      u.env.pointer = { x: P.x, y: P.y, down: false };
      e.action(u.s, 'wheel-in', v, u.env);
      for (let n = 0; n < 60; n += 1) u.step(1000 / 60);
      if (!aimed) cosmos.root.aim = null;
      u.at = (i) => S.dotAt(cosmos, i, u.env);
      const shown = [];
      for (let i = 0; i < cosmos.cycle.matter.n; i += 1) {
        const p = u.at(i);
        if (i !== u.dot && cosmos.rails.matterIn[i] !== 1 && p.x >= 0 && p.x < w && p.y >= 0 && p.y < h) shown.push([i, p]);
      }
      const k0 = Y.spreadAt(cosmos.rails.f);
      u.worst = 0;
      for (let n = 0; n < 60; n += 1) {
        u.step(2000);
        const p = u.at(u.dot);
        u.worst = Math.max(u.worst, Math.hypot(p.x - P.x, p.y - P.y));
      }
      u.k = [k0, Y.spreadAt(cosmos.rails.f)];
      u.drift = shown.map(([i, p]) => Math.hypot(u.at(i).x - p.x, u.at(i).y - p.y)).sort((a, b) => a - b);
      return u;
    };
    const tag = on ? 'spread on' : 'spread off';
    const held = scene(true);
    assert.ok(held.s.rung === 'cosmos' && held.cosmos.root.aim?.dot === held.dot && (!on || held.k[1] / held.k[0] > 1.03), `${tag}: two minutes on the web, rolled on galaxy ${held.dot} (${held.s.rung}, ${held.cosmos.root.aim?.dot}, k ${held.k})`);
    assert.ok(held.worst <= 1.5, `THREE, ${tag}: the galaxy rolled on stays under the pointer (at most ${held.worst.toFixed(2)} cells off)`);
    // (2) The same two minutes followed by nobody.
    const free = scene(false);
    assert.ok(free.worst > 5, `${tag}: followed by nobody it slides (${free.worst.toFixed(2)} cells)`);
    let apart = 0;
    for (let i = 0; i < free.cosmos.cycle.matter.n; i += 1) if (held.cosmos.rails.matterX[i] !== free.cosmos.rails.matterX[i] || held.cosmos.rails.matterY[i] !== free.cosmos.rails.matterY[i]) apart += 1;
    const mid = held.drift[held.drift.length >> 1];
    assert.ok(apart === 0 && held.drift.length >= 5 && mid > 2, `TWO, ${tag}: only the one galaxy is followed, the others keep their own motion (${apart} of them elsewhere than unfollowed; ${held.drift.length} on the screen drift ${mid?.toFixed(2)} cells at the median)`);
    // (1) Let go of. The view's own move, in cells, of the place under the pointer from one frame to the next.
    const releases = {
      'the pointer moved off': { go: (u) => (u.env.pointer = { x: P.x + 12, y: P.y, down: false }), net: 0 },
      'the pointer gone': { go: (u) => (u.env.pointer = null), net: 0 },
      'a drag': {
        go: (u) => {
          S.pressCyclical(u.cosmos, P.x, P.y, v, u.env);
          u.env.pointer = { x: P.x, y: P.y, down: true };
          u.step(1000 / 60);
          u.env.pointer = { x: P.x + 8, y: P.y, down: true };
        },
        net: 8,
      },
      'an arrow': { go: (u) => e.action(u.s, 'right', v, u.env), net: w * 0.1 },
    };
    const slid = [];
    for (const [what, { go, net }] of Object.entries(releases)) {
      const u = scene(true);
      const { root } = u.cosmos;
      const cells = (a, b) => {
        const s = Math.max(w / R.W, h / R.H) * S.dotZoom(u.cosmos, u.dot) * Y.spreadAt(u.cosmos.rails.f);
        const wrap = (d, size) => d - size * Math.round(d / size);
        return Math.hypot(wrap(b.x - a.x, R.W), wrap(b.y - a.y, R.H)) * s;
      };
      const first = { ...root.cam };
      let was = first;
      let most = 0;
      go(u);
      for (let n = 0; n < 90; n += 1) {
        u.step(1000 / 60);
        most = Math.max(most, cells(was, root.cam));
        was = { ...root.cam };
      }
      const moved = cells(first, was);
      assert.ok(most <= net + 0.05 && Math.abs(moved - net) <= 0.5, `ONE, ${tag}: ${what} lets go without a jump (the view moved ${moved.toFixed(2)} cells for ${net} asked, ${most.toFixed(2)} at most in a frame)`);
      const a = u.at(u.dot);
      for (let n = 0; n < 30; n += 1) u.step(2000);
      const b = u.at(u.dot);
      const far = Math.hypot(b.x - a.x, b.y - a.y);
      assert.ok(far > 2, `${tag}: ${what} lets go of it (it slid ${far.toFixed(2)} cells in a minute)`);
      slid.push(far.toFixed(1));
    }
    {
      // Rolled all the way out: home, each frame nearer it than the last once let go, and it stays there.
      const u = scene(true);
      const { root } = u.cosmos;
      const home = () => Math.hypot(root.cam.x - S.HOME_CAM.x, root.cam.y - S.HOME_CAM.y);
      let back = 0;
      let last = null;
      for (let n = 0; n < 400; n += 1) {
        if (n % 4 === 0 && n < 120) e.action(u.s, 'wheel-out', v, u.env);
        u.step(1000 / 60);
        const now = home();
        if (last !== null && root.aim?.follow !== true) back = Math.max(back, now - last);
        last = root.aim?.follow === true ? null : now;
      }
      const there = { ...root.cam };
      for (let n = 0; n < 30; n += 1) u.step(2000);
      assert.ok(home() < 1e-9 && there.x === root.cam.x && there.y === root.cam.y && back < 1e-9, `ONE, ${tag}: rolled all the way out it goes home without a jump back, and stays (${home()} off, ${back} back)`);
    }
    // And with a galaxy that home itself draws under the pointer (pointed at from there, rolled in on, then sent home): nothing
    // says it is elsewhere, so a follow kept on would take the view off home with it.
    for (const way of ['rolled all the way out', 'ESC']) {
      const u = { T: FROM };
      S.CYCLICAL_CLOCK.now = () => u.T;
      u.env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
      u.s = e.init(u.env, v);
      const step = (ms) => {
        u.T += ms;
        e.step(u.s, v, u.env);
      };
      step(0);
      const cosmos = u.s.cosmos;
      const { root } = cosmos;
      // (ESC's home is the resting view, zoom 1; all the way out is the whole spread universe, zoom 1/k.)
      const z = way === 'ESC' ? 1 : 1 / Y.spreadAt(cosmos.rails.f);
      root.cam = { ...S.HOME_CAM, z };
      root.camTo = { ...root.cam };
      let at = null;
      for (let i = 5000; i < cosmos.cycle.matter.n && at === null; i += 1) {
        if (cosmos.rails.matterIn[i] === 1) continue;
        const p = S.dotAt(cosmos, i, u.env);
        if (p.x > w * 0.2 && p.x < w * 0.4 && p.y > h * 0.3 && p.y < h * 0.7) at = p;
      }
      assert.ok(at !== null, `${tag}, ${way}: a galaxy to point at from home`);
      u.env.pointer = { x: at.x, y: at.y, down: false };
      for (let n = 0; n < 32; n += 1) {
        if (n % 4 === 0) e.action(u.s, 'wheel-in', v, u.env);
        step(1000 / 60);
      }
      assert.ok(root.aim !== null && root.aim.dot >= 0 && root.aim.follow === true, `${tag}, ${way}: rolled in, the galaxy is followed`);
      if (way === 'ESC') e.action(u.s, 'wide', v, u.env);
      for (let n = 0; n < 300; n += 1) {
        if (way !== 'ESC' && n % 4 === 0 && n < 80) e.action(u.s, 'wheel-out', v, u.env);
        step(1000 / 60);
      }
      for (let n = 0; n < 60; n += 1) step(2000);
      const off = Math.hypot(root.cam.x - S.HOME_CAM.x, root.cam.y - S.HOME_CAM.y);
      assert.ok(off < 1e-9, `HOME, ${tag}: ${way} with the galaxy under the pointer there too, the view stays home (${off} off after two minutes)`);
    }
    console.log(`12. ${tag}: galaxy ${held.dot} at most ${held.worst.toFixed(2)} cells off a still pointer in two minutes (${free.worst.toFixed(2)} unfollowed); ${held.drift.length} others drift ${mid.toFixed(2)} at the median; let go of without a jump, it slides ${slid.join(', ')} cells in a minute`);
  });

console.log('SPREAD: all claims held');
