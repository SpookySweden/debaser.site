/**
 * CYCLICAL OMEGA's dive (SPEC-starfield-3.md, push 2a; Luke, 2026-12-06: "cyclical omega is supposed to be a new itteration of
 * starfieldplus, i want it to retain the planets and stars and the controls we have there too"), run with no browser on the
 * engine the page and its thread run (`app/lib/backdrops/cyclical/dive.ts`, `omegaEngine`).
 *
 * Held here:
 *   1. inside the galaxy it IS STARFIELDPLUS: STARFIELDPLUS's own pinned pictures (Temp/check-starfieldplus.cjs, DRIFT and the
 *      RUSH, held with the far stages off as that check holds them) come out of the wrapper dot for dot, drawn with OMEGA's own
 *      merged settings; and from the moment a dive lands, every picture, reading and hover answer through the wrapper is a
 *      plain STARFIELDPLUS's own through a script of FIND, FOLLOW, the wheel (into the air: DESCENT), the keys, a press and ESC;
 *   2. the dive: only at the cosmos's deepest zoom, only over a dot of the web; it lands at the far end of the PULL-BACK round
 *      one of the HOME galaxy's suns; rolling out from there, or ESC from the open sky, climbs back out onto the same dot;
 *   3. the hand-over: 1.2 s of the site's own dots, never a cut (each frame moves the mix by a step of the dither, both pictures
 *      in the middle), and each of its frames, both skies drawn and mixed, inside 12 ms at 1366 x 768 (the time is the
 *      machine's as much as the code's: it is run alone);
 *   4. STARFIELDPLUS is left as it is: none of its switches (AIR, WEATHER, GROUND, LAYERS, SKY, STAGES, TERRAIN, CLOSE, LENS,
 *      SPRING) is touched, and its atlas is never read or written: the galaxy is made with OMEGA's own store (STARFIELD's R1),
 *      even when the store answers later (the browser's storage does) and STARFIELDPLUS writes from inside that answer;
 *   5. the knobs: every STARFIELDPLUS knob and key is in OMEGA's window under one GRID (CYCLICAL's), CYCLE first;
 *   6. the thread runs the wrapper (a dive happens there as on the page, picture for picture);
 *   7. a galaxy of its own per dot (push 2b): named by where the dot started (the same galaxy at every DETAIL, so on every
 *      machine; a pinned seed), new each cycle, two dots of two patches two galaxies; the dot the universe's middle starts in
 *      holds the HOME galaxy, STARFIELDPLUS's own universe; a galaxy dived into again comes from the keep, not made again.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/backdrop.worker.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts --outDir Temp/cyclical-dive-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');

// CYCLICAL_DIVE_OUT: only for the plants (Temp/cyclical/mutate-dive.cjs), never set by `npm run checks`.
const OUT = path.join(process.env.CYCLICAL_DIVE_OUT || path.join(__dirname, 'cyclical-dive-out'), 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const OA = require(path.join(OUT, 'cyclical/omega-atlas.js'));
const G = require(path.join(OUT, 'cyclical/galaxies.js'));
const R = require(path.join(OUT, 'cyclical/rails.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const A = require(path.join(OUT, 'starfieldplus/atlas.js'));
const { STARFIELD_PLUS_DEF, STARFIELD_PLUS_OLD_DEFAULTS: SD } = require(path.join(OUT, 'starfieldplus/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const GATES = {
  AIR: require(path.join(OUT, 'starfieldplus/air.js')).AIR,
  WEATHER: require(path.join(OUT, 'starfieldplus/climate.js')).WEATHER,
  GROUND: require(path.join(OUT, 'starfieldplus/ground.js')).GROUND,
  LAYERS: require(path.join(OUT, 'starfieldplus/layers.js')).LAYERS,
  SKY: require(path.join(OUT, 'starfieldplus/sky.js')).SKY,
  STAGES: require(path.join(OUT, 'starfieldplus/stages.js')).STAGES,
  TERRAIN: require(path.join(OUT, 'starfieldplus/terrain/index.js')).TERRAIN,
  CLOSE: require(path.join(OUT, 'starfieldplus/closeup.js')).CLOSE,
  LENS: require(path.join(OUT, 'starfieldplus/lensing.js')).LENS,
  SPRING: require(path.join(OUT, 'starfieldplus/zoomfx.js')).SPRING,
};
const gatesNow = () => JSON.stringify(GATES);
// Patch 10, 7 of universe 0's cycle 24 (section 7): the galaxy there on every machine.
const PINNED_SEED = 2441969781;
const SHIPPED = gatesNow();

let passed = 0;
const ok = (condition, message) => {
  assert.ok(condition, message);
  passed += 1;
};
const hash = (px) => crypto.createHash('sha1').update(Buffer.from(px.buffer, px.byteOffset, px.byteLength)).digest('hex').slice(0, 16);
const seeded = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const realRandom = Math.random;
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const engine = O.omegaEngine;
const SFP = ST.starfieldplusEngine;
S.AUTO.on = false;

// The cosmos at one moment of its cycle, the web well formed (a little after the middle of DARK MATTER's stretch).
const LENGTH = 60 * 60_000;
const REAL = C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
S.CYCLICAL_CLOCK.now = () => REAL;
const omegaValues = (changes = {}) => K.parseValues(CYCLICAL_DEF, { twinkle: 0, ...changes });

// What the far stages switch off for STARFIELDPLUS's older pinned pictures, as Temp/check-starfieldplus.cjs holds them (that
// check's own way, put back at once; the wrapper itself never touches them: 4).
const stagesOff = (draw) => {
  const names = ['STAGES', 'LAYERS', 'AIR', 'WEATHER', 'SKY', 'GROUND'];
  for (const n of names) GATES[n].on = false;
  try {
    return draw();
  } finally {
    for (const n of names) GATES[n].on = true;
  }
};

/** A fresh OMEGA already inside the HOME galaxy, with nothing done there yet: the galaxy as STARFIELDPLUS makes its own. */
function inGalaxy(env, values) {
  const state = engine.init(env, values);
  state.galaxy = ST.newStars(env.w, env.h, { atlas: OA.OMEGA_ATLAS.of('home') });
  state.rung = 'galaxy';
  return state;
}

/* ------------------------------------------------------------------ 5. the knobs */
{
  const keys = (def) => def.knobs.map((k) => k.key);
  const ours = keys(CYCLICAL_DEF);
  for (const key of keys(STARFIELD_PLUS_DEF)) ok(ours.includes(key), `STARFIELDPLUS's ${key} is in OMEGA's window`);
  ok(ours.filter((k) => k === 'cell').length === 1, 'one GRID');
  ok(CYCLICAL_DEF.knobs.find((k) => k.key === 'cell').max === 6, "and it is CYCLICAL's (2 to 6 px)");
  ok(CYCLICAL_DEF.tabs[0].id === 'cycle' && new Set(CYCLICAL_DEF.tabs.map((t) => t.id)).size === CYCLICAL_DEF.tabs.length, 'CYCLE first, no tab twice');
  for (const tab of STARFIELD_PLUS_DEF.tabs) ok(CYCLICAL_DEF.tabs.some((t) => t.id === tab.id), `STARFIELDPLUS's ${tab.label} tab is there`);
  for (const action of STARFIELD_PLUS_DEF.actions) ok(CYCLICAL_DEF.actions.some((a) => a.id === action.id), `STARFIELDPLUS's ${action.label} key is there`);
  ok(CYCLICAL_DEF.actions.some((a) => a.id === 'sandbox'), 'and [ SANDBOX ]');
  const v = K.parseValues(CYCLICAL_DEF, {});
  const sfp = K.parseValues(STARFIELD_PLUS_DEF, {});
  for (const key of keys(STARFIELD_PLUS_DEF)) if (key !== 'cell') assert.deepEqual(v[key], sfp[key], `OMEGA's ${key} comes as STARFIELDPLUS's does`);
  ok(v.cell === 3 && v.minutes === K.parseValues(CYCLICAL_DEF, {}).minutes, "CYCLICAL's own come as they did (GRID 3)");
  ok(CYCLICAL_DEF.looks[0].id === 'cycle', 'the CYCLE look first');
  // SKY SOUND (R1205-18): OMEGA's own knob (STARFIELDPLUS is frozen without it), silent as it comes and under PARTY; every
  // galaxy's state has the feature, so the meters carry its readings only while the knob is up.
  const sound = CYCLICAL_DEF.knobs.find((k) => k.key === 'skysound');
  ok(sound !== undefined && sound.tab === 'look' && sound.max === 100 && sound.party[0] === 0 && sound.party[1] === 0, 'SKY SOUND is in LOOK, PARTY never turns it up');
  ok(v.skysound === 0, 'and it comes silent');
  const env0 = { w: 200, h: 120, pointer: null, solids: [], random: Math.random, ground: 0 };
  const home = O.galaxyOf(G.HOME_SEED, env0);
  const other = O.galaxyOf(G.patchSeed(5, 99, 1, 1), env0);
  ok(home.features.skySound === true && other.features.skySound === true, 'every galaxy OMEGA dives into has SKY SOUND, home and not');
  ok(ST.newStars(200, 120).features.skySound === false, "and STARFIELDPLUS's own sky has not");
  G.leaveGalaxy(G.patchSeed(5, 99, 1, 1));
}

/* ------------------------------------------------------------------ 1a. STARFIELDPLUS's pinned pictures, through the wrapper */
{
  const W = 320;
  const H = 180;
  const print = (changes, frames) => {
    const env = { w: W, h: H, pointer: null, solids: [{ x0: 100, y0: 20, x1: 220, y1: 160 }], random: () => 0.5 };
    const v = omegaValues({ ...SD, dustlight: 0, ...changes });
    const state = inGalaxy(env, v);
    for (let n = 0; n < frames; n += 1) engine.step(state, v, env);
    const px = new Uint32Array(W * H);
    engine.render(state, v, px, palette, env);
    return hash(px);
  };
  // Temp/check-starfieldplus.cjs: 'DRIFT is untouched, even at FLY-BYS 100' and OLD_RUSH[0] (FLY-BYS 0, the rush as before).
  ok(stagesOff(() => print({ holes: 0, flybys: 100 }, 900)) === '6354b1c3fba9d89a', "STARFIELDPLUS's pinned DRIFT, dot for dot through OMEGA");
  ok(stagesOff(() => print({ mode: 'rush', flybys: 0 }, 1200)) === '0e22e9d141376621', "STARFIELDPLUS's pinned RUSH, dot for dot through OMEGA");
  ok(gatesNow() === SHIPPED, 'the switches back as shipped');
}

/* ------------------------------------------------------------------ 2. the dive and the climb */
const w = 228;
const h = 128;
const envOf = (more = {}) => ({ w, h, pointer: null, solids: [], random: Math.random, ground: 0, ...more });
const centre = { x: Math.floor(w / 2), y: Math.floor(h / 2), down: false };
/** A dot of the web, not swallowed: the first past a fifth of the list (any would do). */
function aDot(cosmos) {
  const n = cosmos.cycle.matter.n;
  for (let i = Math.floor(n / 5); i < n; i += 1) if (cosmos.rails.matterIn[i] !== 1) return i;
  return -1;
}
/** A dot of the web, not swallowed, that started in the HOME patch (it holds the HOME galaxy). */
function homeDot(cosmos) {
  for (let i = 0; i < cosmos.cycle.matter.n; i += 1)
    if (cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, i) === G.HOME_SEED) return i;
  return -1;
}
const settled = (state, values, env, most = 200) => {
  for (let n = 0; n < most && (state.rung === 'in' || state.rung === 'out'); n += 1) engine.step(state, values, env);
};
{
  const v = omegaValues({});
  const env = envOf({ pointer: centre });
  const state = engine.init(env, v);
  engine.step(state, v, env);
  // Not deep enough: the wheel zooms the cosmos as before.
  engine.action(state, 'wheel-in', v, env);
  ok(state.rung === 'cosmos' && state.galaxy === null, 'at the cosmos home view the wheel zooms, it does not dive');
  // At the deepest zoom, over a dot.
  const dot = aDot(state.cosmos);
  ok(dot >= 0, 'a dot of the web to dive into');
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  const under = S.dotUnder(state.cosmos, centre.x, centre.y, env, O.DIVE.reach);
  ok(under >= 0, `a dot under the pointer at the deepest zoom (${under})`);
  // Over the void: no dive.
  const voidEnv = envOf({ pointer: centre });
  const empty = engine.init(voidEnv, v);
  S.centreOnDot(empty.cosmos, dot, S.ZOOM.most);
  empty.cosmos.rails.matterIn.fill(1);
  engine.action(empty, 'wheel-in', v, voidEnv);
  ok(empty.rung === 'cosmos', 'over the void the wheel does not dive');
  engine.action(empty, 'zoom-in', v, voidEnv);
  ok(empty.rung === 'cosmos', 'nor the + key, with no dot left on the screen');
  // Between dots (none within the wheel's reach of the middle, some on the screen): the wheel there zooms, the + key (nothing
  // to aim with) dives into the dot nearest the middle.
  {
    const keyEnv = envOf({ pointer: centre });
    let between = null;
    for (let k = 1; k < 400 && between === null; k += 1) {
      const probe = engine.init(keyEnv, v);
      engine.step(probe, v, keyEnv);
      const c = probe.cosmos;
      const cam = { x: c.rails.matterX[dot] + (k % 20) * 0.0004, y: c.rails.matterY[dot] + Math.floor(k / 20) * 0.0004, z: S.ZOOM.most };
      c.root.cam = { ...cam };
      c.root.camTo = { ...cam };
      if (S.dotUnder(c, centre.x, centre.y, keyEnv, O.DIVE.reach) < 0 && S.dotUnder(c, centre.x, centre.y, keyEnv, Math.min(w, h) / 2) >= 0) between = probe;
    }
    ok(between !== null, 'a place between dots at the deepest zoom');
    const nearest = S.dotUnder(between.cosmos, centre.x, centre.y, keyEnv, Math.min(w, h) / 2);
    engine.action(between, 'wheel-in', v, keyEnv);
    ok(between.rung === 'cosmos', 'between dots the wheel does not dive');
    engine.action(between, 'zoom-in', v, keyEnv);
    ok(between.rung === 'in' && between.dot === nearest, `between dots the + key dives into the dot nearest the middle (${between.dot}, ${nearest})`);
  }

  engine.action(state, 'wheel-in', v, env);
  ok(state.rung === 'in' && state.galaxy !== null && state.dot === under, 'over a dot at the deepest zoom the wheel dives into it');
  const visit = state.galaxy.visit;
  ok(visit !== null && visit.planet < 0 && Math.abs(visit.zoom - ST.zoomMost(state.galaxy, visit, v)) < 1e-9, 'it lands round a sun, at the far end of the PULL-BACK');
  ok(state.galaxy.systems.length > 0 && state.galaxy.systems[visit.system].name.length > 0, `in the dot's galaxy (at ${state.galaxy.systems[visit.system].name})`);
  settled(state, v, env);
  ok(state.rung === 'galaxy' && O.atFarEnd(state, v), 'the hand-over ends inside, still at the far end');
  // Rolling out from the far end climbs back onto the same dot.
  engine.action(state, 'wheel-out', v, env);
  ok(state.rung === 'out', 'rolling out past the far end climbs back out');
  settled(state, v, env);
  ok(state.rung === 'cosmos' && state.galaxy === null, 'and the hand-over ends on the web');
  const cam = state.cosmos.root.cam;
  ok(cam.z === S.ZOOM.most && Math.abs(cam.x - state.cosmos.rails.matterX[dot]) < 1 && Math.abs(cam.y - state.cosmos.rails.matterY[dot]) < 1, 'the camera round the dot dived into, at the deepest zoom');
  ok(S.dotUnder(state.cosmos, centre.x, centre.y, env, O.DIVE.reach) === under, 'the same dot under the pointer as before the dive');
  // A dive taken by rolling in fast with motion off and the pointer a little off the middle: the wheel moves where the camera
  // is going (it gets there step by step, and with motion off no steps run), and it zooms where the pointer is. The climb
  // brings the web back at rest where it was aimed, the dot dived into still under the pointer, not still easing.
  {
    const still = { ...env, still: true, pointer: { x: centre.x + 4, y: centre.y } };
    const fast = engine.init(still, v);
    engine.step(fast, v, still);
    S.centreOnDot(fast.cosmos, dot, fast.cosmos.root.camTo.z);
    for (let n = 0; n < 80 && fast.rung === 'cosmos'; n += 1) engine.action(fast, 'wheel-in', v, still);
    ok(fast.rung === 'galaxy' && fast.cosmos.root.cam.z < S.ZOOM.most * 0.9, `rolled in fast, motion off: inside at once, the web's zoom left mid-ease (at ${fast.cosmos.root.cam.z.toFixed(2)})`);
    const dived = fast.dot;
    ok(O.atFarEnd(fast, v), 'and at the far end');
    engine.action(fast, 'wheel-out', v, still);
    ok(fast.rung === 'cosmos', 'motion off: out at once');
    const { cam: at, camTo: aim } = fast.cosmos.root;
    ok(at.x === aim.x && at.y === aim.y && at.z === aim.z && at.z === S.ZOOM.most, `the web comes back at rest where it was aimed, at the deepest zoom (at ${at.z.toFixed(2)})`);
    ok(S.dotUnder(fast.cosmos, still.pointer.x, still.pointer.y, still, O.DIVE.reach) === dived, 'the dot dived into still under the pointer');
  }

  // ESC from the open sky climbs too; ESC inside a visit is STARFIELDPLUS's own (it leaves the visit first).
  engine.action(state, 'wheel-in', v, env);
  settled(state, v, env);
  engine.action(state, 'wide', v, env);
  ok(state.rung === 'galaxy' && state.galaxy.visit === null, "ESC at a sun is STARFIELDPLUS's: back out to its open sky");
  engine.action(state, 'wide', v, env);
  ok(state.rung === 'out', 'ESC in the open sky climbs back out to the web');
  settled(state, v, env);

  // Motion off: the hand-over is made at once, both ways.
  const still = envOf({ pointer: centre, still: true });
  const calm = engine.init(still, v);
  S.centreOnDot(calm.cosmos, dot, S.ZOOM.most);
  engine.action(calm, 'wheel-in', v, still);
  ok(calm.rung === 'galaxy', 'motion off: in at once');
  engine.action(calm, 'wheel-out', v, still);
  ok(calm.rung === 'cosmos', 'motion off: out at once');
  ok(gatesNow() === SHIPPED, 'no switch of STARFIELDPLUS touched by a dive or a climb');
}

/* ------------------------------------------------------------------ 7. a galaxy of its own per dot */
{
  const v = omegaValues({});
  const env = envOf({ pointer: centre });
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const cosmos = state.cosmos;
  const matter = cosmos.cycle.matter;
  const { u, n } = cosmos;
  const seedOf = (i) => G.galaxySeed(u, n, matter, i);
  // Named by where the dot started: the same galaxy at every DETAIL. LOW's dot (r, c) starts inside patch (c, r) (its jitter
  // stays inside its own cell), so each of these HIGH dots has a LOW dot that started in its patch.
  const low = R.makeCycle(u, n, { detail: 'low' }).matter;
  ok(cosmos.detail === 'high' && matter.n > low.n, `the web at HIGH (${matter.n} dots) and at LOW (${low.n})`);
  let same = 0;
  for (let i = 0; i < matter.n; i += 37) {
    const [c, r] = G.patchOf(matter.qx[i], matter.qy[i]);
    const j = r * G.PATCHES[0] + c;
    assert.deepEqual(G.patchOf(low.qx[j], low.qy[j]), [c, r], `LOW's dot ${j} started in patch ${c}, ${r}`);
    assert.equal(G.galaxySeed(u, n, low, j), seedOf(i), `HIGH's dot ${i} and LOW's dot ${j} hold one galaxy`);
    same += 1;
  }
  ok(same > 100, `the same dot holds the same galaxy at HIGH and at LOW (${same} dots)`);
  // On every machine: the seed is a pure hash, pinned.
  ok(G.patchSeed(0, 24, 10, 7) === PINNED_SEED, `patch 10, 7 of cycle 24 holds galaxy ${G.patchSeed(0, 24, 10, 7)} on every machine`);
  ok(G.patchSeed(0, 25, 10, 7) !== G.patchSeed(0, 24, 10, 7), 'and the next cycle holds a new one there');
  const seeds = new Set();
  for (let i = 0; i < matter.n; i += 1) seeds.add(seedOf(i));
  ok(seeds.size > 4000, `the web's dots hold ${seeds.size} galaxies (${G.PATCHES[0] * G.PATCHES[1]} patches)`);
  // Home.
  const homeAt = homeDot(cosmos);
  ok(homeAt >= 0 && G.HOME_SEED === 1998, `a dot of the web holds the HOME galaxy (dot ${homeAt})`);
  O.dive(state, homeAt, v, env);
  const universe = ST.newStars(env.w, env.h).systems;
  ok(state.seed === 1998 && state.galaxy.systems === universe, "the HOME galaxy is STARFIELDPLUS's own universe (its 320 systems, made once for the page)");
  settled(state, v, env);
  engine.action(state, 'wheel-out', v, env);
  settled(state, v, env);
  // Two dots of two patches: two galaxies; the same dot again: the same galaxy, from the keep.
  const a = aDot(cosmos);
  let b = -1;
  for (let i = a + 1; i < matter.n && b < 0; i += 1) if (cosmos.rails.matterIn[i] !== 1 && seedOf(i) !== seedOf(a) && seedOf(i) !== G.HOME_SEED) b = i;
  ok(a >= 0 && b >= 0 && seedOf(a) !== G.HOME_SEED, `two dots of two patches (${a}, ${b})`);
  const visit = (dot) => {
    O.dive(state, dot, v, env);
    settled(state, v, env);
    const out = { seed: state.seed, systems: state.galaxy.systems, holes: state.galaxy.holesBorn, made: G.MADE.count };
    engine.action(state, 'wheel-out', v, env);
    settled(state, v, env);
    return out;
  };
  const made0 = G.MADE.count;
  const first = visit(a);
  const other = visit(b);
  const again = visit(a);
  const sameAs = (x, y) => JSON.stringify(x.slice(0, 8)) === JSON.stringify(y.slice(0, 8));
  ok(first.seed === seedOf(a) && first.systems !== universe && !sameAs(first.systems, universe), `dot ${a} holds a galaxy of its own (seed ${first.seed}), not the HOME galaxy`);
  ok(other.seed !== first.seed && !sameAs(other.systems, first.systems), `dot ${b} another (seed ${other.seed})`);
  ok(first.systems.length === 320 && sameAs(first.systems, ST.newStars(env.w, env.h, { systems: require(path.join(OUT, 'starfieldplus/universe.js')).makeUniverse(first.seed) }).systems), "and it is STARFIELDPLUS's universe maker's, at that seed");
  {
    const UV = require(path.join(OUT, 'starfieldplus/universe.js'));
    const own = UV.makeHoles(first.systems, first.seed + 7);
    ok(Array.isArray(first.holes) && JSON.stringify(first.holes) === JSON.stringify(own), "its black holes STARFIELDPLUS's maker's, from the galaxy's own seed (seed + 7, as THE universe's are 1998 + 7)");
    const near = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < 1;
    ok(other.holes.filter((h, i) => near(h, first.holes[i])).length < other.holes.length / 2, 'two galaxies, their black holes in different places');
  }
  ok(again.seed === first.seed && again.systems === first.systems, 'the same dot again: the same galaxy');
  ok(again.made === other.made && other.made - made0 <= 2, `and kept: diving back made nothing (${G.MADE.count - made0} made for three dives)`);
  ok(gatesNow() === SHIPPED, 'no switch of STARFIELDPLUS touched');
}

/* ------------------------------------------------------------------ 1b. inside, it is STARFIELDPLUS, step for step */
{
  const v = omegaValues({});
  const env = envOf({ pointer: centre });
  // Two dives made alike (the same seeded randomness): one played on through the wrapper, the other's galaxy, taken out of
  // it, played as a plain STARFIELDPLUS (its state cannot be copied: it holds the terrain's own random).
  const inside = () => {
    Math.random = seeded(5);
    try {
      const st = engine.init(env, v);
      S.centreOnDot(st.cosmos, aDot(st.cosmos), S.ZOOM.most);
      engine.action(st, 'wheel-in', v, env);
      settled(st, v, env);
      return st;
    } finally {
      Math.random = realRandom;
    }
  };
  const state = inside();
  ok(state.rung === 'galaxy', 'inside');
  const plain = inside().galaxy;
  // The script both play: [what, ...] - steps then a picture, actions, presses, the pointer.
  const script = [
    ['step', 30], ['action', 'nearest'], ['step', 400], ['pressBody'], ['step', 200], ['action', 'follow'], ['step', 300],
    ['pointer', { x: 60, y: 40, down: false }], ['step', 40], ['probe', 60, 40],
    ['action', 'wheel-in'], ['action', 'wheel-in'], ['action', 'wheel-in'], ['step', 200],
    ['action', 'left'], ['action', 'zoom-in'], ['step', 60], ['press', 100, 70, false], ['step', 30],
    ['action', 'wide'], ['step', 120], ['action', 'next'], ['step', 300], ['action', 'wide'], ['step', 120],
  ];
  const play = (step, render, act, press, probe, meters, galaxy) => {
    Math.random = seeded(11);
    try {
      const e = envOf({ pointer: centre });
      const px = new Uint32Array(w * h);
      const out = [];
      for (const [what, a, b, c] of script) {
        if (what === 'step') {
          for (let n = 0; n < a; n += 1) step(e);
          px.fill(0);
          render(px, e);
          out.push(`${hash(px)} ${JSON.stringify(meters(e))}`);
        } else if (what === 'action') act(a, e);
        else if (what === 'press') press(a, b, c, e);
        else if (what === 'pointer') e.pointer = a;
        else if (what === 'pressBody') {
          // A planet drawn in the last picture (its own, in each play), pressed: a press on a body flies to it.
          let at = null;
          for (let y = 0; y < h && at === null; y += 1)
            for (let x = 0; x < w && at === null; x += 1) {
              const body = ST.bodyUnder(galaxy(), x, y);
              if (body !== null && body[1] >= 0) at = { x, y, body };
            }
          if (at !== null) press(at.x, at.y, false, e);
          out.push(`pressed ${JSON.stringify(at)}`);
        }
        else if (what === 'probe') out.push(`probe ${probe(a, b, e)}`);
      }
      return out;
    } finally {
      Math.random = realRandom;
    }
  };
  const words = (st, x, y) => O.probeGalaxy(st, x, y);
  const through = play(
    (e) => engine.step(state, v, e),
    (px, e) => engine.render(state, v, px, palette, e),
    (a, e) => engine.action(state, a, v, e),
    (x, y, m, e) => engine.press(state, x, y, v, e, m),
    (x, y, e) => engine.probe(state, x, y, v, e),
    (e) => engine.meters(state, v, e),
    () => state.galaxy,
  );
  const own = play(
    (e) => SFP.step(plain, v, e),
    (px, e) => SFP.render(plain, v, px, palette, e),
    (a, e) => SFP.action(plain, a, v, e),
    (x, y, m, e) => SFP.press(plain, x, y, v, e, m),
    (x, y) => words(plain, x, y),
    (e) => SFP.meters(plain, v, e),
    () => plain,
  );
  ok(state.rung === 'galaxy', 'still inside after the script (ESC at a visit, not past the open sky)');
  assert.deepEqual(through, own, 'every picture, reading and hover answer through OMEGA is a plain STARFIELDPLUS\'s own');
  passed += 1;
  ok(through.some((line) => line.startsWith('pressed {')), 'a planet was found and pressed');
  ok(new Set(through).size > 4, `the script moved the sky (${new Set(through).size} different frames)`);
  // The hover label: over a sun drawn in the last picture, its name, SUN and its planets; over a planet, its numeral and moons.
  const px = new Uint32Array(w * h);
  const e = envOf({ pointer: centre });
  engine.render(state, v, px, palette, e);
  const said = new Set();
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const words = engine.probe(state, x, y, v, e);
    if (words !== null) said.add(words.replace(/^.*? · (SUN|PLANET) · .*$/, '$1'));
    const body = ST.bodyUnder(state.galaxy, x, y);
    if (body !== null) {
      const [k, p] = body;
      const name = state.galaxy.systems[k].name;
      if (p < 0) assert.match(words, new RegExp(`^${name} · SUN · \\d+ PLANETS?$`));
      else assert.match(words, new RegExp(`^${name} [IVX]+ · PLANET · \\d+ MOONS?( · RINGED)?$`));
    }
  }
  ok(said.size >= 1, `the hover label names what is drawn under it (${[...said].join(', ')})`);
}

/* ------------------------------------------------------------------ 3. the hand-over */
{
  const v = omegaValues({});
  const W = Math.round(1366 / 3);
  const H = Math.round(768 / 3);
  const at = { x: Math.floor(W / 2), y: Math.floor(H / 2), down: false };
  const env = { w: W, h: H, pointer: at, solids: [], random: Math.random, ground: 0 };
  const state = engine.init(env, v);
  S.centreOnDot(state.cosmos, aDot(state.cosmos), S.ZOOM.most);
  const px = new Uint32Array(W * H);
  for (let n = 0; n < 6; n += 1) {
    engine.step(state, v, env);
    engine.render(state, v, px, palette, env);
  }
  engine.action(state, 'wheel-in', v, env);
  ok(state.rung === 'in', 'diving');
  const times = [];
  const galaxyCells = [];
  const cosmosPx = new Uint32Array(W * H);
  const galaxyPx = new Uint32Array(W * H);
  // Each frame's randomness, replayed for the two skies drawn apart (both draw their twinkle and sparkle from it).
  let frame = 0;
  const luck = () => {
    env.random = seeded(1000 + frame);
    Math.random = seeded(5000 + frame);
  };
  while (state.rung === 'in') {
    frame += 1;
    const t0 = performance.now();
    engine.step(state, v, env);
    px.fill(0);
    luck();
    engine.render(state, v, px, palette, env);
    times.push(performance.now() - t0);
    if (state.rung !== 'in') break;
    // Each cell is one sky's or the other's: count the galaxy's, where the two differ.
    cosmosPx.fill(0);
    galaxyPx.fill(0);
    luck();
    S.cyclicalEngine.render(state.cosmos, v, cosmosPx, palette, env);
    SFP.render(state.galaxy, v, galaxyPx, palette, env);
    env.random = realRandom;
    Math.random = realRandom;
    let differ = 0;
    let galaxy = 0;
    let neither = 0;
    for (let i = 0; i < px.length; i += 1) {
      if (cosmosPx[i] === galaxyPx[i]) continue;
      differ += 1;
      if (px[i] === galaxyPx[i]) galaxy += 1;
      else if (px[i] !== cosmosPx[i]) neither += 1;
    }
    // STARFIELDPLUS's drawing keeps a little of what it drew (a shooting star's trail, the far stars it can pick), so a sky drawn
    // a second time on its own may differ in a cell or two from the first: one in a thousand of the cells that differ, at most.
    ok(neither <= Math.ceil(differ / 1000), `every cell of the hand-over is one sky or the other (${neither} of ${differ} neither)`);
    galaxyCells.push(differ === 0 ? 0 : galaxy / differ);
  }
  ok(times.length >= O.DIVE.steps - 1, `the hand-over runs ${times.length} frames (${(times.length / 60).toFixed(2)} s at 60), not a cut`);
  const mid = galaxyCells[Math.floor(galaxyCells.length / 2)];
  ok(mid > 0.3 && mid < 0.7, `half way, about half of each (${(mid * 100).toFixed(0)}% the galaxy)`);
  let jump = 0;
  for (let n = 1; n < galaxyCells.length; n += 1) jump = Math.max(jump, galaxyCells[n] - galaxyCells[n - 1]);
  ok(jump <= 0.12, `no frame moves the mix by more than a step of the dither (${(jump * 100).toFixed(1)}% at most)`);
  // Both skies move under the dither, so the share wobbles by a cell or two between its steps: never back by half a percent.
  ok(galaxyCells.every((s, n) => n === 0 || s >= galaxyCells[n - 1] - 0.005), 'the galaxy only ever grows in');
  const sorted = [...times].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  console.log(`  hand-over at ${W} x ${H} cells: median ${sorted[Math.floor(sorted.length / 2)].toFixed(2)} ms, 95th ${p95.toFixed(2)} ms, worst ${sorted.at(-1).toFixed(2)} ms`);
  ok(p95 < 12, `the hand-over's frames inside 12 ms (95th ${p95.toFixed(2)} ms)`);
}

/* ------------------------------------------------------------------ 4. STARFIELDPLUS's atlas left alone */
{
  const theirs = { loads: 0, saves: [], load(done) { this.loads += 1; done([]); }, save(list, over) { this.saves.push([list.length, over === true]); } };
  const later = [];
  const mine = { loads: 0, saves: [], load(done) { this.loads += 1; later.push(() => done([2, 5])); }, save(list, over) { this.saves.push([list.length, over === true]); } };
  const wasTheirs = A.atlasStore.current;
  const wasMine = OA.OMEGA_ATLAS.of;
  const keys = [];
  A.atlasStore.current = theirs;
  OA.OMEGA_ATLAS.of = (key) => {
    keys.push(key);
    return mine;
  };
  try {
    const v = omegaValues({});
    const env = envOf({ pointer: centre });
    const state = engine.init(env, v);
    S.centreOnDot(state.cosmos, aDot(state.cosmos), S.ZOOM.most);
    engine.action(state, 'wheel-in', v, env);
    ok(mine.loads === 1 && theirs.loads === 0, "the galaxy's atlas is asked of OMEGA's store, never STARFIELDPLUS's");
    ok(keys.length === 1 && keys[0] === `g${state.seed}`, `under the galaxy's own key (${keys.join(', ')})`);
    ok(A.atlasStore.current === theirs, "STARFIELDPLUS's store left where it was");
    settled(state, v, env);
    engine.action(state, 'next', v, env);
    for (let n = 0; n < 900 && state.galaxy.visit !== null && state.galaxy.visit.arrive < 1; n += 1) engine.step(state, v, env);
    for (let n = 0; n < 900; n += 1) engine.step(state, v, env);
    // The store answers now, outside any call into STARFIELDPLUS; STARFIELDPLUS writes from inside the answer.
    for (const answer of later.splice(0)) answer();
    ok(mine.saves.length >= 1, `the systems visited are kept in OMEGA's store (${mine.saves.length} writes)`);
    ok(state.galaxy.atlas[2] === 1 && state.galaxy.atlas[5] === 1, "and OMEGA's kept atlas marks the galaxy");
    engine.action(state, 'forget', v, env);
    ok(mine.saves.some(([, over]) => over), "FORGET ATLAS wipes OMEGA's, in place");
    ok(theirs.loads === 0 && theirs.saves.length === 0, "STARFIELDPLUS's own atlas never read nor written");
    ok(A.atlasStore.current === theirs, 'and its store in place after it all');
    // The HOME galaxy's too: OMEGA's store, under `home` (STARFIELDPLUS's own universe, never STARFIELDPLUS's own atlas).
    const home = engine.init(env, v);
    O.dive(home, homeDot(home.cosmos), v, env);
    ok(home.seed === G.HOME_SEED && keys.at(-1) === 'home' && mine.loads === 2, `the HOME galaxy's atlas is OMEGA's too, under home (${keys.at(-1)})`);
    ok(theirs.loads === 0 && theirs.saves.length === 0, "and STARFIELDPLUS's still never read nor written");
  } finally {
    A.atlasStore.current = wasTheirs;
    OA.OMEGA_ATLAS.of = wasMine;
  }
}

/* ------------------------------------------------------------------ 6. the thread runs the wrapper */
{
  const replies = [];
  global.self = { postMessage: (message) => replies.push(message) };
  require(path.join(OUT, 'backdrop.worker.js'));
  const thread = (message) => global.self.onmessage({ data: message });
  // The hover label waits for each answer before it asks again: a question put before the thread has a picture is still answered.
  thread({ type: 'probe', x: 10, y: 10, id: 7 });
  ok(replies.length === 1 && replies[0].type === 'probed' && replies[0].id === 7 && replies[0].text === null, 'a hover question before the first picture is answered "nothing", not left hanging');
  replies.length = 0;
  const v = omegaValues({});
  const script = [['step', 2], ...Array.from({ length: 16 }, () => ['action', 'wheel-in']), ['step', 30], ['action', 'wheel-in'], ['step', 90]];
  // On the page.
  Math.random = seeded(5);
  S.CYCLICAL_CLOCK.now = () => REAL;
  const env = envOf({ pointer: centre });
  const state = engine.init(env, v);
  const px = new Uint32Array(w * h);
  const page = [];
  for (const [what, a] of script) {
    if (what === 'action') engine.action(state, a, v, env);
    else {
      for (let n = 0; n < a; n += 1) engine.step(state, v, env);
      px.fill(0);
      engine.render(state, v, px, palette, env);
      page.push(hash(new Uint8ClampedArray(px.buffer)));
    }
  }
  Math.random = realRandom;
  ok(state.rung === 'galaxy', 'on the page, the wheel at the deepest zoom over the middle dived');
  // On the thread.
  Math.random = seeded(5);
  const pictures = [];
  const canvas = {
    width: 300,
    height: 150,
    getContext: () => ({ createImageData: (cw, ch) => ({ data: new Uint8ClampedArray(cw * ch * 4), width: cw, height: ch }), putImageData: (image) => pictures.push(image.data) }),
  };
  thread({ type: 'init', engine: 'cyclical', canvas, w, h, values: v, solids: [], palette, ground: 0 });
  const there = [];
  for (const [what, a] of script) {
    if (what === 'action') thread({ type: 'action', name: a });
    else {
      thread({ type: 'step', steps: a, pointer: centre, meters: false, loud: null });
      there.push(pictures.length);
    }
  }
  Math.random = realRandom;
  ok(!replies.some((r) => r.type === 'failed'), `the thread takes CYCLICAL OMEGA (${replies.find((r) => r.type === 'failed')?.message ?? ''})`);
  // The thread paints the theme's ground into empty cells; ground 0 leaves them: the picture is the page's, byte for byte.
  const threadHashes = there.map((n) => hash(pictures[n - 1]));
  ok(threadHashes.at(-1) === page.at(-1), 'and dives there as on the page, picture for picture');
}

ok(gatesNow() === SHIPPED, 'every STARFIELDPLUS switch as shipped at the end');
console.log(`check-cyclical-dive: ok (${passed} held)`);
