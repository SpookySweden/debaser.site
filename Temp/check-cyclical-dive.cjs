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
 *   2. the dive: only at the cosmos's deepest zoom, only over a dot of the web; one number (`depthOf`) runs on from the web's
 *      zoom into the galaxy and back; rolling out past the far end, or ESC from the open sky, is the web again on the same dot;
 *   3. the switch: one frame. The web alone until the galaxy is made (three frames), then the galaxy drawn where its dot was,
 *      the galaxies round it where the web had them, and none of the web's haze; each of its frames inside 12 ms at 1366 x 768
 *      (the time is the machine's as much as the code's: it is run alone);
 *   4. STARFIELDPLUS is left as it is: none of its switches (AIR, WEATHER, GROUND, LAYERS, SKY, STAGES, TERRAIN, CLOSE, LENS,
 *      SPRING) is touched, and its atlas is never read or written: the galaxy is made with OMEGA's own store (STARFIELD's R1),
 *      even when the store answers later (the browser's storage does) and STARFIELDPLUS writes from inside that answer;
 *   5. the knobs: every STARFIELDPLUS knob and key is in OMEGA's window under one GRID (CYCLICAL's), CYCLE first;
 *   6. the thread runs the wrapper (a dive happens there as on the page, picture for picture);
 *   7. a galaxy of its own per dot (push 2b): named by where the dot started (the same galaxy at every DETAIL, so on every
 *      machine; a pinned seed), new each cycle, two dots of two patches two galaxies; the dot the universe's middle starts in
 *      holds the HOME galaxy, STARFIELDPLUS's own universe; a galaxy dived into again comes from the keep, not made again;
 *   8. push 3: the dot's own stage decides the galaxy's knobs and age; the readout names the scale; HOME goes like any other (Luke, 2026-12-22);
 *   9. the web is never laid over the inside of a galaxy, whatever its dot's stage (push 3b's stage veil did that: Luke,
 *      2026-12-11, "the universe overlay glitches and appears at times it should not");
 *  10. D9 (a), the prefetch: the pointer resting on a dot at the deepest zoom makes its galaxy ahead (once), the dive then
 *      makes nothing; far out, with no pointer, or for the HOME dot, nothing is made ahead;
 *      And over frames: a galaxy is made a small piece at a time, the same one as made in one go, HOME too; no frame of a dive
 *      is left to make one;
 *  11. push 4, LIVE GRAVITY: an OMEGA galaxy holds up to LIVE_MOST (100) live bodies (STARFIELDPLUS's own MOST_FREE), LIVE counts
 *      them; the rewind ring is new at each dive and ticks inside the galaxy; [ < ] puts a crash back, then the galaxy as made.
 *  12. push 4, AIM: a held body's dotted line is its flight if let go now, point for point (no other planets about; they are
 *      left out of the copy); none when nothing is held, a slow planet goes on an orbit, BACKWARDS, a stopped clock or RUSH.
 *  13. push 5, EDIT: a press on a body opens its card; a row set takes its system off its rails into the live sandbox (the sun as
 *      heavy as the card says, its planets still going round); a planet made a hole is one; RESET; an added body's own card.
 *      BODY EDITOR F1, F4 and B6's feedback (13 and 13b): a system off its rails is visited on, its sun or world where the visit
 *      looks (600 steps); before B6 the camera was held on the planet the visit was on through a mass edit (the
 *      same to a hair, still on the screen), falling back to the sun when that planet merges; FOLLOW offered off the rails and
 *      moving the camera onto the card's body; the card reading mass back from the sky (a sun that swallowed or grew).
 *      BODY EDITOR B1 (13c): RINGS, AIR and SIZE on a gas world and a sun's SURFACE and SIZE keep the system WHOLE and visited
 *      with no free body added, the sky's own numbers read back (drawn twice as big at once), RESET puts every made value back.
 *      BODY EDITOR B2 (13d): a planet's DISTANCE and its sun's MASS keep the system WHOLE and visited, the sky's rails the
 *      card's (every planet where it was, on rails made for the new mass), RESET puts every rail and the mass back exactly. (So
 *      13 and 13b now take the system by what still sets loose: a sun made a dwarf, a planet's SPEED past escape.)
 *  14. push 6, SCALE: a galaxy's room for live bodies grows while the frames of a full galaxy are quick, to what they can
 *      carry, and comes back down (taking no body away) when they are not; never under LIVE_MOST; kept across dives.
 *  15. push 7, saved scenes: a galaxy saved and loaded on a sky made afresh is the same, bit for bit, and goes on the same;
 *      the web alone, the HOME galaxy, an edited system's held camera; junk never crashes it.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/backdrop.worker.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts --outDir Temp/cyclical-dive-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
// (Nor on GitHub's computers, 2 January 2027: shared, and slower than any of ours. They took 13 to 15 ms with the site of 27 December too. Judged on the gaming PC, alone: heavy-step.)
const ON_SERVER = process.env.FLEET === '1' || require('node:os').hostname().toUpperCase() === 'SERVER'; // no speed verdict on SERVER (2026-12-22)

// CYCLICAL_DIVE_OUT: only for the plants (Temp/cyclical/mutate-dive.cjs), never set by `npm run checks`.
const OUT = path.join(process.env.CYCLICAL_DIVE_OUT || path.join(__dirname, 'cyclical-dive-out'), 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const OA = require(path.join(OUT, 'cyclical/omega-atlas.js'));
const G = require(path.join(OUT, 'cyclical/galaxies.js'));
const R_ROAD = require(path.join(OUT, 'cyclical/road.js'));
const R = require(path.join(OUT, 'cyclical/rails.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
// GL6b (2026-12-18): the spread (galaxies drawn up to 3x further apart, minute 4:48 to POINT B) is check-cyclical-spread's; this check's
// zoom, aim and picture claims are at today's distances, so the spread is off here.
require(path.join(OUT, 'cyclical/cosmology.js')).SPREAD.on = false;
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const A = require(path.join(OUT, 'starfieldplus/atlas.js'));
const { STARFIELD_PLUS_DEF, STARFIELD_PLUS_OLD_DEFAULTS: SD } = require(path.join(OUT, 'starfieldplus/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
// (The hole sheds its detail by the real clock when a machine is slow: two plays on a busy one would differ.)
require(path.join(OUT, 'starfieldplus/grand.js')).CARE.on = false;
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
  BURN: require(path.join(OUT, 'starfieldplus/closeup.js')).BURN,
  MOONS: require(path.join(OUT, 'starfieldplus/sim.js')).MOONS,
  BLOOM: require(path.join(OUT, 'starfieldplus/bloom.js')).BLOOM,
  // (SCALE STRETCH L1: OMEGA's small worlds as BEACONs and moons as a MOON HALO, off for STARFIELDPLUS's pinned pictures.)
  BEACONS: require(path.join(OUT, 'starfieldplus/beacons.js')).BEACONS,
};
const gatesNow = () => JSON.stringify(GATES);
const ST_STRUCT = require(path.join(OUT, 'cyclical/structure.js'));
const PL = require(path.join(OUT, 'cyclical/places.js'));
const LAY = require(path.join(OUT, 'cyclical/layout.js'));
const RO = require(path.join(OUT, 'cyclical/readout.js'));
// OMEGA-STRUCTURE part 8: HOME gets islands and a heart by default. The older sections (1 to 6, 8 to 15) hold the HOME galaxy as
// STARFIELDPLUS's own, dot for dot: that is the proof kept behind the switch, so they run with HOME_ISLANDS off; section 7 turns it on.
ST_STRUCT.HOME_ISLANDS.on = false;
// (SUNS LIVE AND DIE: which suns there are is their own lives' to say then, not the phase layer's; what is asked here is the dive, and that layer. The lives: check-omega-suns-live.)
require(path.join(OUT, 'starfieldplus/sun-now.js')).SUNS_LIVE.on = false;
// FATED CRASHES (F1-F4) move a galaxy's moons and worlds on the cycle's own clock: these sections hold the skies as made, so
// fate is off here; check-omega-fated.cjs and check-omega-fated-live.cjs hold it.
require(path.join(OUT, 'cyclical/fated.js')).FATED.on = false;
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
const GX = require(path.join(OUT, 'starfieldplus/galaxy.js'));
// The galaxy's own picture with its sky as OMEGA draws it (DIVE part 4: the web's galaxies; check-cyclical-websky holds them).
// (`v`, `env`: what the picture is drawn with: which of them are alight goes by the hour, and their inks by the page.)
const withSky = (state, v, env, draw) => {
  GX.farSky.list = O.ovalsNow(state, v, palette, env.ground ?? 0);
  try {
    draw();
  } finally {
    GX.farSky.list = null;
  }
};
S.AUTO.on = false;

// The cosmos at one moment of its cycle, the web well formed (a little after the middle of DARK MATTER's stretch).
const LENGTH = 60 * 60_000;
const REAL = C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
S.CYCLICAL_CLOCK.now = () => REAL;
// (CROWD's dots are its own check's: check-cyclical-crowd-hookup.cjs. Here the galaxies are as they are without them.)
// (COLOURS in MIX, the free colours both have: OMEGA comes in TRUE, seen through a layer (`seeing/`), which the plain engine
// these pictures are held to has none of. The layers are held by check-omega-seeing.cjs.)
const omegaValues = (changes = {}) => K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0, colours: 'mix', ...changes });

// What the far stages switch off for STARFIELDPLUS's older pinned pictures, as Temp/check-starfieldplus.cjs holds them (that
// check's own way, put back at once; the wrapper itself never touches them: 4).
const stagesOff = (draw) => {
  const names = ['STAGES', 'LAYERS', 'AIR', 'WEATHER', 'SKY', 'GROUND', 'BURN', 'MOONS', 'BLOOM', 'BEACONS'];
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
  // (LIVING SKY: a knob the place now sets leaves OMEGA's window as its part lands; NEBULAE with part 2.)
  const { BY_PLACE } = require(path.join(OUT, 'cyclical/def.js'));
  ok(BY_PLACE.includes('nebulae') && !ours.includes('nebulae'), "NEBULAE is not in OMEGA's window: the place says (LIVING SKY part 2)");
  // (TRUE BODIES, 2026-12-19: with the orbits drawn wider (RATIOS.SUN not 1) OMEGA draws bodies at their true size, so SIZE would do nothing: "SIZE has gone from OMEGA: bodies are
  // drawn at their true size, so it would do nothing". It is in OMEGA's window exactly while SUN is 1, and plain STARFIELDPLUS keeps it either way.)
  const { RATIOS } = require(path.join(OUT, 'starfieldplus/stretch.js'));
  for (const key of keys(STARFIELD_PLUS_DEF)) {
    if (key === 'size') ok(ours.includes('size') === (RATIOS.SUN === 1), `STARFIELDPLUS's size is in OMEGA's window exactly while SUN is 1 (SUN ${RATIOS.SUN}, in the window: ${ours.includes('size')})`);
    else if (!BY_PLACE.includes(key)) ok(ours.includes(key), `STARFIELDPLUS's ${key} is in OMEGA's window`);
  }
  ok(keys(STARFIELD_PLUS_DEF).includes('size'), 'plain STARFIELDPLUS keeps SIZE whatever OMEGA draws');
  ok(ours.filter((k) => k === 'cell').length === 1, 'one GRID');
  ok(CYCLICAL_DEF.knobs.find((k) => k.key === 'cell').max === 6, "and it is CYCLICAL's (2 to 6 px)");
  ok(CYCLICAL_DEF.tabs[0].id === 'cycle' && new Set(CYCLICAL_DEF.tabs.map((t) => t.id)).size === CYCLICAL_DEF.tabs.length, 'CYCLE first, no tab twice');
  for (const tab of STARFIELD_PLUS_DEF.tabs) ok(CYCLICAL_DEF.tabs.some((t) => t.id === tab.id), `STARFIELDPLUS's ${tab.label} tab is there`);
  for (const action of STARFIELD_PLUS_DEF.actions) ok(CYCLICAL_DEF.actions.some((a) => a.id === action.id), `STARFIELDPLUS's ${action.label} key is there`);
  ok(CYCLICAL_DEF.actions.some((a) => a.id === 'sandbox'), 'and [ SANDBOX ]');
  const v = K.parseValues(CYCLICAL_DEF, {});
  const sfp = K.parseValues(STARFIELD_PLUS_DEF, {});
  for (const key of keys(STARFIELD_PLUS_DEF)) if (key !== 'cell' && key !== 'nebulae' && key !== 'colours') assert.deepEqual(v[key], sfp[key], `OMEGA's ${key} comes as STARFIELDPLUS's does`);
  // (NEBULAE is OMEGA's own, 60 where STARFIELDPLUS's is 0: OMEGA GRAND part 3, Luke 2026-12-11 "the nebulae needs to feel fuller" (def.ts).)
  ok(v.nebulae === 60 && sfp.nebulae === 0, "NEBULAE comes at OMEGA's own 60, STARFIELDPLUS's at 0");
  // (COLOURS: OMEGA comes in TRUE, seen as a camera would, Luke, 2026-12-22: "Yes, natural first (Recommended)"; STARFIELDPLUS as it came.)
  ok(v.colours === 'true' && sfp.colours === 'rainbow', `OMEGA comes in TRUE, STARFIELDPLUS in RAINBOW (${v.colours}, ${sfp.colours})`);
  // Updated on purpose 2026-12-11 (OMEGA SETTINGS; Luke: DOT SIZE comes at 4 for someone with nothing saved): GRID 4, as it came was 3.
  ok(v.cell === 4 && v.minutes === K.parseValues(CYCLICAL_DEF, {}).minutes, "CYCLICAL's own come as they do (GRID 4)");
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
  ok(home.features.terrain === true && other.features.terrain === true, "every galaxy OMEGA dives into has TERRAIN's grounds, home and not");
  ok(ST.newStars(200, 120).features.terrain === false, "and STARFIELDPLUS's own sky has not");
  G.leaveGalaxy(G.patchSeed(5, 99, 1, 1));
}

/* ------------------------------------------------------------------ 1a. STARFIELDPLUS's pinned pictures, through the wrapper */
{
  const W = 320;
  const H = 180;
  const print = (changes, frames) => {
    const env = { w: W, h: H, pointer: null, solids: [{ x0: 100, y0: 20, x1: 220, y1: 160 }], random: () => 0.5 };
    // (STARFIELDPLUS's NEBULAE laid straight on: OMEGA's window has no NEBULAE since LIVING SKY part 2, so a reader's is never
    // read in and OMEGA's own 60 would stand; this galaxy has no portrait, so its old nine draw by that number.)
    const v = { ...omegaValues({ ...SD, dustlight: 0, ...changes }), nebulae: SD.nebulae, size: SD.size }; // (TRUE BODIES: SIZE has left OMEGA's window while the true sun is on, so STARFIELDPLUS's own value is laid on, as NEBULAE's)
    const state = inGalaxy(env, v);
    // (ONE WORLD CLOCK: a galaxy begins at the shared hour; what this looks at was chosen at hour nought, so it is put there.)
    engine.step(state, v, env);
    { const { galaxy } = state; const from = state.line.orbit - 1 / 60; galaxy.t -= from; galaxy.simT -= from; galaxy.heldT += from; galaxy.heldClock += from; }
    for (let n = 1; n < frames; n += 1) engine.step(state, v, env);
    const px = new Uint32Array(W * H);
    engine.render(state, v, px, palette, env);
    return hash(px);
  };
  // Temp/check-starfieldplus.cjs: 'DRIFT is untouched, even at FLY-BYS 100' and OLD_RUSH[0] (FLY-BYS 0, the rush as before).
  // (G1, 2026-12-18: read with the star gulf off, which is what they pin. The gulf's law (starfieldplus/sim.ts drawStars): "Gear
  // off: one camera, gearG 1, dot for dot"; geared, each system is drawn STARS times as far apart, so the picture is meant to change.)
  const GEAR = require(path.join(OUT, 'starfieldplus/stretch.js'));
  const geared = GEAR.RATIOS.STARS !== 1;
  // (TRUE BODIES, 2026-12-19: and with the true sun and moons off, which OMEGA draws on: the same old picture, dot for dot, is what these pin.)
  const widened = GEAR.RATIOS.SUN !== 1;
  const moonsOut = GEAR.RATIOS.MOONS !== 1;
  // (And with OMEGA's rule that light only adds off, 2026-12-22: a star over a star keeps the brighter there; here the last one drawn is on top.)
  const { PAGE } = require(path.join(OUT, 'starfieldplus/on-page.js'));
  const gearOff = (draw) => {
    PAGE.rule = false;
    GEAR.gearStars(false);
    GEAR.trueSun(false);
    GEAR.trueMoons(false);
    try {
      return draw();
    } finally {
      PAGE.rule = true;
      GEAR.gearStars(geared);
      GEAR.trueSun(widened);
      GEAR.trueMoons(moonsOut);
    }
  };
  ok(gearOff(() => stagesOff(() => print({ holes: 0, flybys: 100 }, 900))) === '6354b1c3fba9d89a', "STARFIELDPLUS's pinned DRIFT, dot for dot through OMEGA");
  ok(gearOff(() => stagesOff(() => print({ mode: 'rush', flybys: 0 }, 1200))) === '0e22e9d141376621', "STARFIELDPLUS's pinned RUSH, dot for dot through OMEGA");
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
// On its way in or out of a galaxy still (out: rolled past its far end, the picture not there yet).
const leaving = (state, values) => {
  const visit = state.rung === 'galaxy' ? state.galaxy.visit : null;
  return visit !== null && visit.planet < 0 && visit.zoom > ST.zoomMost(state.galaxy, visit, O.galaxyValues(state, values)) * 1.0001;
};
const settled = (state, values, env, most = 900) => {
  for (let n = 0; n < most && (state.rung === 'in' || (state.due ?? null) !== null || leaving(state, values)); n += 1) engine.step(state, values, env);
};
// Rolled out until the web (from a planet, a system or the far end).
const rolledOut = (state, values, env, most = 80) => {
  for (let n = 0; n < most && state.rung !== 'cosmos'; n += 1) {
    engine.action(state, 'wheel-out', values, env);
    for (let k = 0; k < 6; k += 1) engine.step(state, values, env);
  }
  settled(state, values, env);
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
      // (The web lies deep, so something is always near by: here there is the one alone.)
      c.rails.matterIn.fill(1);
      c.rails.matterIn[dot] = 0;
      S.centreOnDot(c, dot, S.ZOOM.most);
      c.root.cam.x += (k % 20) * 0.0004;
      c.root.cam.y += Math.floor(k / 20) * 0.0004;
      c.root.camTo = { ...c.root.cam };
      if (S.dotUnder(c, centre.x, centre.y, keyEnv, O.DIVE.reach, true) < 0 && S.dotUnder(c, centre.x, centre.y, keyEnv, Math.min(w, h) / 2) >= 0) between = probe;
    }
    ok(between !== null, 'a place between dots at the deepest zoom');
    const nearest = S.dotUnder(between.cosmos, centre.x, centre.y, keyEnv, Math.min(w, h) / 2);
    engine.action(between, 'wheel-in', v, keyEnv);
    ok(between.rung === 'cosmos', 'between dots the wheel does not dive');
    ok(between.hint?.dot === nearest, 'it shows the way to the nearest galaxy instead');
    const [plainPx, hintPx] = [new Uint32Array(w * h), new Uint32Array(w * h)];
    const hint = between.hint;
    engine.render(between, v, hintPx, palette, keyEnv);
    between.hint = null;
    engine.render(between, v, plainPx, palette, keyEnv);
    let dots = 0;
    for (let n = 0; n < hintPx.length; n += 1) if (hintPx[n] !== plainPx[n]) dots += 1;
    ok(dots >= 3 && dots <= O.HINT.cells / 2 + 1, `in a line of ${dots} dots`);
    between.hint = { ...hint, at: hint.at - O.HINT.ms - 1 };
    engine.render(between, v, hintPx, palette, keyEnv);
    ok(between.hint === null, 'for a second');
    engine.action(between, 'zoom-in', v, keyEnv);
    // (NO HITCH: a galaxy not made yet is made over the next few pictures, never in the one of the press.)
    for (let n = 0; n < 200 && between.rung === 'cosmos'; n += 1) engine.step(between, v, keyEnv);
    ok(between.rung === 'in' && between.dot === nearest, `between dots the + key dives into the dot nearest the middle (${between.dot}, ${nearest})`);
  }
  // The + key alone from zoom 1, as a visitor presses it (the camera's height the web's, lift 0, not the galaxy's): it reads its zoom
  // from the galaxy its dive takes, so it dives within a few presses of the deepest zoom over the deepest galaxy, the highest and
  // one between (coordinator-1211, 2026-12-12: read from the web's height it reached 48 over a deep galaxy still at 9 of its own,
  // fell back there, and took 27 presses; with the arrows between presses it sank under every galaxy and never dived).
  {
    const keyEnv = envOf();
    const probe = engine.init(keyEnv, v);
    engine.step(probe, v, keyEnv);
    const { lift } = require(path.join(OUT, 'cyclical/lift.js')).liftsOf(probe.cosmos.cycle);
    let [low, high] = [-1, -1];
    for (let i = 0; i < lift.length; i += 1) {
      if (probe.cosmos.rails.matterIn[i] === 1) continue;
      if (low < 0 || lift[i] < lift[low]) low = i;
      if (high < 0 || lift[i] > lift[high]) high = i;
    }
    const most = Math.ceil(Math.log(S.ZOOM.most) / Math.log(S.ZOOM.step)) + 3;
    for (const [name, at] of [['the deepest', low], ['the highest', high], ['one between', dot]]) {
      const run = engine.init(keyEnv, v);
      engine.step(run, v, keyEnv);
      const { matterX, matterY } = run.cosmos.rails;
      run.cosmos.root.cam = { x: matterX[at], y: matterY[at], z: 1, lift: 0 };
      run.cosmos.root.camTo = { ...run.cosmos.root.cam };
      let presses = 0;
      for (; presses < 60 && run.rung === 'cosmos'; ) {
        engine.action(run, 'zoom-in', v, keyEnv);
        presses += 1;
        // (Each come to rest before the next: how many it takes is asked, not how quickly they are made. Ten a second, till EVEN WHEEL: it is as near a tenth of a second later, and one more was pressed meanwhile.)
        for (let s = 0; s < 40; s += 1) engine.step(run, v, keyEnv);
      }
      ok(run.rung !== 'cosmos' && presses <= most, `the + key alone from zoom 1 over ${name} galaxy (lift ${lift[at].toFixed(3)}): dived in ${presses} presses (at most ${most})`);
    }
  }

  engine.action(state, 'wheel-in', v, env);
  ok(state.rung === 'in' && state.galaxy !== null && state.dot === under, 'over a dot at the deepest zoom the wheel dives into it');
  const visit = state.galaxy.visit;
  ok(visit !== null && visit.planet < 0 && visit.zoom === visit.shown, 'it lands out where the whole galaxy is seen');
  ok(state.galaxy.systems.length > 0 && state.galaxy.systems[visit.system].name.length > 0, `in the dot's galaxy (at ${state.galaxy.systems[visit.system].name})`);
  settled(state, v, env);
  ok(state.rung === 'galaxy' && O.depthOf(state, v) > S.ZOOM.most && O.depthOf(state, v) < S.ZOOM.most * S.ZOOM.step * 1.02, `the hand-over ends inside, just past the web's deepest zoom (${O.depthOf(state, v).toFixed(1)})`);
  // Rolling out past the far end is the web again, on the same dot.
  const inside = O.depthOf(state, v);
  engine.action(state, 'wheel-out', v, env);
  for (let n = 0; n < 60; n += 1) engine.step(state, v, env);
  ok(state.rung === 'galaxy' && O.depthOf(state, v) < inside && O.atFarEnd(state, v), `a roll out: the far end (${O.depthOf(state, v).toFixed(1)})`);
  engine.action(state, 'wheel-out', v, env);
  ok(state.rung === 'galaxy', 'the next: not a cut');
  settled(state, v, env);
  ok(state.rung === 'cosmos' && state.galaxy === null, 'it ends on the web');
  for (let n = 0; n < 60; n += 1) engine.step(state, v, env);
  const cam = state.cosmos.root.cam;
  ok(Math.abs(cam.z - S.ZOOM.most / S.ZOOM.step) < 0.5, `the web a roll out from its deepest zoom (${cam.z.toFixed(1)})`);
  ok(S.dotUnder(state.cosmos, centre.x, centre.y, env, O.DIVE.reach) === under, 'the same dot under the pointer as before the dive');
  // A dive taken by rolling in fast with motion off and the pointer a little off the middle: the wheel moves where the camera
  // is going (it gets there step by step, and with motion off no steps run), and it zooms where the pointer is. The climb
  // brings the web back at rest where it was aimed, the dot dived into still under the pointer, not still easing.
  {
    // OMEGA PLACES 7c, THE AIM: the pointer is a cell and a half off the galaxy (at 48 that would land the galaxy 60 cells off its
    // aim); the wheel keeps the galaxy's true place under the pointer through the whole roll, every notch from zoom 1 to the dive.
    const still = { ...env, still: true, pointer: { x: centre.x + 1, y: centre.y + 1 } };
    const fast = engine.init(still, v);
    engine.step(fast, v, still);
    let aimed = dot;
    for (let k = 0; k < 600; k += 1) {
      const cand = (dot + k) % fast.cosmos.cycle.matter.n;
      if (fast.cosmos.rails.matterIn[cand] === 1) continue;
      S.centreOnDot(fast.cosmos, cand, 1);
      if (S.dotUnder(fast.cosmos, still.pointer.x, still.pointer.y, still, 2) === cand) {
        aimed = cand;
        break;
      }
    }
    ok(S.dotUnder(fast.cosmos, still.pointer.x, still.pointer.y, still, 2) === aimed, 'the pointer is within two cells of a galaxy, and it is the nearest');
    let notches = 0;
    for (let n = 0; n < 80 && fast.rung === 'cosmos'; n += 1) {
      engine.action(fast, 'wheel-in', v, still);
      notches += 1;
    }
    ok(fast.rung === 'galaxy' && fast.dot === aimed, `rolled in ${notches} notches off the galaxy's cell: it dived into that very galaxy (${fast.dot}, aimed at ${aimed})`);
    ok(fast.rung === 'galaxy' && fast.cosmos.root.cam.z === S.ZOOM.most, `rolled in fast, motion off: inside at once, the web all the way in (at ${fast.cosmos.root.cam.z})`);
    const dived = fast.dot;
    ok(O.atFarEnd(fast, v), 'and at the far end');
    engine.action(fast, 'wheel-out', v, still);
    ok(fast.rung === 'cosmos', 'motion off: out at once');
    const { cam: at, camTo: aim } = fast.cosmos.root;
    ok(at.x === aim.x && at.y === aim.y && at.z === aim.z && at.z === S.ZOOM.most, `the web comes back at rest where it was aimed, at the deepest zoom (at ${at.z.toFixed(2)})`);
    ok(S.dotUnder(fast.cosmos, still.pointer.x, still.pointer.y, still, O.DIVE.reach) === dived, 'the dot dived into still under the pointer');
  }
  // 7c, THE AIM, as a visitor rolls: real wheel notches, the camera easing between them (a few steps a notch), the pointer a cell
  // and a half off a galaxy. Without the aim the zoom about the pointer's cell leaves the galaxy 60 cells away at the deepest zoom
  // and the dive reaches for some other one (or none).
  for (const [dx, dy] of [[1, 1], [-1, 1], [0, -1.5]]) {
    const live = { ...env, pointer: { x: centre.x + dx, y: centre.y + dy, down: false } };
    const roll = engine.init(live, v);
    engine.step(roll, v, live);
    let aimed = -1;
    for (let k = 0; k < 600 && aimed < 0; k += 1) {
      const cand = (dot + k) % roll.cosmos.cycle.matter.n;
      if (roll.cosmos.rails.matterIn[cand] === 1) continue;
      S.centreOnDot(roll.cosmos, cand, 1);
      if (S.dotUnder(roll.cosmos, live.pointer.x, live.pointer.y, live, 2) === cand) aimed = cand;
    }
    ok(aimed >= 0, `a galaxy within two cells of the pointer at (${dx}, ${dy}) to start from`);
    let notches = 0;
    for (let n = 0; n < 60 && roll.rung === 'cosmos'; n += 1) {
      engine.action(roll, 'wheel-in', v, live);
      notches += 1;
      for (let s = 0; s < 6; s += 1) engine.step(roll, v, live);
    }
    ok(roll.rung !== 'cosmos' && roll.dot === aimed, `rolled in ${notches} notches from zoom 1 with the pointer off the galaxy by (${dx}, ${dy}): it dived into that galaxy (${roll.dot}, aimed at ${aimed})`);
  }

  // V6 (GALAXY-VIEW.md): a dive taken off the middle of the screen comes back with its dot in the middle of the galaxy, then
  // where it was rolled into; a dot that is another galaxy's by then leaves the web where the dive left it aimed.
  {
    const fromMiddle = (cosmos, i) => {
      const [idx, sx, sy] = [new Int32Array(64), new Float32Array(64), new Float32Array(64)];
      const n = S.dotsNear(cosmos, w / 2, h / 2, env, 60, idx, sx, sy);
      for (let k = 0; k < n; k += 1) if (idx[k] === i) return Math.hypot(sx[k] - w / 2, sy[k] - h / 2);
      return Infinity;
    };
    const off = { ...env, pointer: { x: centre.x + 31, y: centre.y - 17 } };
    const aside = engine.init(off, v);
    engine.step(aside, v, off);
    S.centreOnDot(aside.cosmos, dot, S.ZOOM.most);
    const per = S.viewAt(w, h, aside.cosmos.root.cam).s;
    for (const cam of [aside.cosmos.root.cam, aside.cosmos.root.camTo]) {
      cam.x -= 31 / per;
      cam.y += 17 / per;
    }
    const own = S.dotUnder(aside.cosmos, off.pointer.x, off.pointer.y, off, O.DIVE.reach);
    ok(own >= 0 && fromMiddle(aside.cosmos, own) > 25, `a dot off the middle, under the pointer (${fromMiddle(aside.cosmos, own).toFixed(1)} cells)`);
    engine.action(aside, 'wheel-in', v, off);
    ok(aside.rung === 'in' && aside.dot === own, 'dived into');
    settled(aside, v, off);
    for (let n = 0; n < 120; n += 1) engine.step(aside, v, off);
    const cell = R_ROAD.middleCell(aside.galaxy);
    const was = S.dotAt(aside.cosmos, own, off);
    ok(Math.hypot(cell.x - was.x, cell.y - was.y) <= 2, `its galaxy where the dot was, out at the side (${cell.x.toFixed(1)}, ${cell.y.toFixed(1)}; the dot ${was.x.toFixed(1)}, ${was.y.toFixed(1)})`);
    rolledOut(aside, v, off);
    const back = S.dotAt(aside.cosmos, own, off);
    ok(aside.rung === 'cosmos' && Math.hypot(back.x - was.x, back.y - was.y) <= 2, `and the dot where its galaxy was, back on the web (${back.x.toFixed(1)}, ${back.y.toFixed(1)})`);
    // Another galaxy's by now.
    // (Its galaxy is made in bites of real milliseconds: a computer with other work takes more steps over it, and rolls fall on a web that waits. So it is rolled till it is in, and told how long that took if it never is.)
    let rolled = 0;
    for (; rolled < 4000 && aside.rung === 'cosmos'; rolled += 1) {
      if (rolled < 40 || rolled % 20 === 0) engine.action(aside, 'zoom-in', v, env);
      engine.step(aside, v, env);
    }
    settled(aside, v, env, 4000);
    ok(aside.rung === 'galaxy', `in again (after ${rolled} steps: ${aside.rung}${(aside.due ?? null) !== null ? ', its galaxy still to be made' : ''})`);
    const aim = { ...aside.cosmos.root.camTo, x: aside.cosmos.root.camTo.x + 5 / per };
    aside.cosmos.root.camTo = { ...aim };
    aside.seed += 1;
    for (let n = 0; n < 900 && aside.rung === 'galaxy'; n += 1) {
      if (n % 6 === 0) engine.action(aside, 'wheel-out', v, env);
      engine.step(aside, v, env);
    }
    ok(aside.rung === 'cosmos' && Math.abs(aside.cosmos.root.cam.x - aim.x) < 1e-9, "a dot that is another galaxy's by now: the web where the dive left it aimed");
  }

  // ESC from the open sky climbs too; ESC inside a visit is STARFIELDPLUS's own (it leaves the visit first).
  for (let n = 0; n < 12 && state.rung === 'cosmos'; n += 1) {
    engine.action(state, 'wheel-in', v, env);
    engine.step(state, v, env);
  }
  settled(state, v, env);
  engine.action(state, 'wide', v, env);
  ok(state.rung === 'galaxy' && state.galaxy.visit === null, "ESC at a sun is STARFIELDPLUS's: back out to its open sky");
  // (Out to the far end first, never the web over the open sky.)
  engine.action(state, 'wide', v, env);
  let flown = 0;
  for (; flown < 600 && state.rung === 'galaxy'; flown += 1) engine.step(state, v, env);
  ok(state.rung === 'cosmos' && flown > 30, `ESC in the open sky flies out to the far end and on out to the web (${(flown / 60).toFixed(1)} s)`);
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
  // Named by where the dot started, on HIGH's matter lattice (190 x 95 = 18,050 galaxies): the same galaxy at every DETAIL.
  // HIGH's dot (r, c) starts inside patch (c, r) (its jitter stays inside its own cell); a LOW or MEDIUM dot falls in exactly
  // one HIGH patch and holds that patch's galaxy.
  ok(cosmos.detail === 'high' && matter.n === G.PATCHES[0] * G.PATCHES[1], `the web at HIGH (${matter.n} dots, one a patch)`);
  for (let i = 0; i < matter.n; i += 1) {
    const [c, r] = G.patchOf(matter.qx[i], matter.qy[i]);
    assert.equal(r * G.PATCHES[0] + c, i, `HIGH's dot ${i} started in its own patch`);
  }
  let same = 0;
  for (const detail of ['low', 'medium']) {
    const lesser = R.makeCycle(u, n, { detail }).matter;
    ok(lesser.n < matter.n, `the web at ${detail.toUpperCase()} has ${lesser.n} dots`);
    for (let j = 0; j < lesser.n; j += 1) {
      const [c, r] = G.patchOf(lesser.qx[j], lesser.qy[j]);
      assert.equal(G.galaxySeed(u, n, lesser, j), seedOf(r * G.PATCHES[0] + c), `${detail} dot ${j} and HIGH's dot of its patch hold one galaxy`);
      same += 1;
    }
  }
  ok(same > 5000, `a LOW or MEDIUM dot holds its HIGH patch's galaxy (${same} dots, every one)`);
  // Home's dot (`homeDotOf`: the map's HOME mark, the HOME reading, a dive home) holds HOME at every DETAIL in every cycle: at HIGH
  // the middle two columns tie and the plain nearest went one patch west, an ordinary galaxy laid unlit (STARFIELD, 2026-12-13).
  for (const detail of ['high', 'medium', 'low']) {
    for (const cyc of [n, n + 1, n + 7]) {
      const cycle = R.makeCycle(u, cyc, { detail });
      const home = S.homeDotOf(cycle);
      assert.equal(G.galaxySeed(u, cyc, cycle.matter, home), G.HOME_SEED, `home's dot holds HOME at ${detail.toUpperCase()}, cycle ${cyc} (dot ${home})`);
    }
  }
  ok(true, "home's dot holds HOME at HIGH, MEDIUM and LOW, in three cycles");
  // On every machine: the seed is a pure hash, pinned.
  ok(G.patchSeed(0, 24, 10, 7) === PINNED_SEED, `patch 10, 7 of cycle 24 holds galaxy ${G.patchSeed(0, 24, 10, 7)} on every machine`);
  ok(G.patchSeed(0, 25, 10, 7) !== G.patchSeed(0, 24, 10, 7), 'and the next cycle holds a new one there');
  const seeds = new Set();
  for (let i = 0; i < matter.n; i += 1) seeds.add(seedOf(i));
  let homePatches = 0;
  for (let c = 0; c < G.PATCHES[0]; c += 1) for (let r = 0; r < G.PATCHES[1]; r += 1) if (G.isHomePatch(c, r)) homePatches += 1;
  ok(homePatches >= 1 && seeds.size === G.PATCHES[0] * G.PATCHES[1] - homePatches + 1, `the web's dots hold ${seeds.size} galaxies: ${G.PATCHES[0] * G.PATCHES[1]} patches, ${homePatches} of them HOME's (one galaxy)`);
  // Home. HOME_ISLANDS off (the older sections' way): STARFIELDPLUS's own universe, made once for the page.
  const homeAt = homeDot(cosmos);
  ok(homeAt >= 0 && G.HOME_SEED === 1998, `a dot of the web holds the HOME galaxy (dot ${homeAt})`);
  O.dive(state, homeAt, v, env);
  const universe = ST.newStars(env.w, env.h).systems;
  ok(state.seed === 1998 && state.galaxy.systems === universe, "HOME_ISLANDS off: the HOME galaxy is STARFIELDPLUS's own universe (its 320 systems, made once for the page)");
  ok(state.galaxy.span === 1 && ST_STRUCT.STRUCTURE_OF.get(state.galaxy) === undefined, 'and has no span and no heart');
  settled(state, v, env);
  rolledOut(state, v, env);
  // HOME_ISLANDS on: THE universe's own 320 systems, copied in order (names, suns, planets), only where each sits changes.
  ST_STRUCT.HOME_ISLANDS.on = true;
  state.stand = null;
  O.dive(state, homeAt, v, env);
  settled(state, v, env);
  {
    const g = state.galaxy;
    const st = ST_STRUCT.STRUCTURE_OF.get(g);
    ok(g.systems.length === 320 && g.systems !== universe, 'HOME_ISLANDS on: 320 systems, copies');
    ok(g.systems.every((s, i) => s.name === universe[i].name && s.mass === universe[i].mass && s.radius === universe[i].radius && s.planets === g.systems[i].planets && JSON.stringify(s.planets) === JSON.stringify(universe[i].planets)), "every name, sun and planet THE universe's own, in the same order");
    ok(g.systems.some((s, i) => s.x !== universe[i].x), 'only where each sits changed');
    {
      // SCALE STRETCH V1 (2026-12-13): HOME is never dealt, so it still passes the maker claim the dealt galaxies were re-pinned
      // from, word for word (the coordinator, 2026-12-13).
      const own = require(path.join(OUT, 'starfieldplus/universe.js')).makeUniverse(1998);
      ok(g.systems.every((s, i) => s.name === own[i].name && JSON.stringify(s.planets) === JSON.stringify(own[i].planets)) && g.systems.every((s) => s.companions === undefined && s.tight === undefined), "and they are STARFIELDPLUS's universe maker's at that seed, in order (HOME: not dealt)");
    }
    let least = Infinity;
    for (let i = 0; i < 320; i += 1) for (let j = i + 1; j < 320; j += 1) least = Math.min(least, Math.hypot(g.systems[i].x - g.systems[j].x, g.systems[i].y - g.systems[j].y, g.systems[i].z - g.systems[j].z));
    // (140 (layout.ts MIN_APART), not 220: GRAND part 1, Luke 2026-12-11 "currently it feels too orderly and spaced out": systems lie nearer, in clusters and along the arms.)
    ok(g.span === 8 && least >= LAY.MIN_APART - 1e-6 && LAY.MIN_APART === 140, `span 8, and no two systems nearer than ${LAY.MIN_APART} (${least.toFixed(0)})`);
    ok(st !== undefined && st.kind === 'spiral' && st.heart.r === 10 && st.heart.suns === 4_000_000, 'a spiral with a 4-million-sun heart of radius 10');
    ok(g.holesBorn[0].giant === true && g.holesBorn[0].r === 10 && g.holesBorn[0].x === 0 && g.holesBorn.length === 12, 'its heart first among its holes, marked giant');
    ok(OA.OMEGA_ATLAS.of('home') !== undefined && G.isHomePatch(95, 47) === true || G.isHomePatch(94, 47) || G.isHomePatch(94, 46) || G.isHomePatch(95, 46), 'home is a patch or two of the HIGH lattice');
  }
  rolledOut(state, v, env);
  // Two dots of two patches: two galaxies; the same dot again: the same galaxy, from the keep.
  const a = aDot(cosmos);
  let b = -1;
  for (let i = a + 1; i < matter.n && b < 0; i += 1) if (cosmos.rails.matterIn[i] !== 1 && seedOf(i) !== seedOf(a) && seedOf(i) !== G.HOME_SEED) b = i;
  ok(a >= 0 && b >= 0 && seedOf(a) !== G.HOME_SEED, `two dots of two patches (${a}, ${b})`);
  const visit = (dot) => {
    O.dive(state, dot, v, env);
    settled(state, v, env);
    const out = { seed: state.seed, systems: state.galaxy.systems, holes: state.galaxy.holesBorn, made: G.MADE.count, structure: ST_STRUCT.STRUCTURE_OF.get(state.galaxy), span: state.galaxy.span };
    rolledOut(state, v, env);
    return out;
  };
  const made0 = G.MADE.count;
  const first = visit(a);
  const other = visit(b);
  const again = visit(a);
  const sameAs = (x, y) => JSON.stringify(x.slice(0, 8)) === JSON.stringify(y.slice(0, 8));
  ok(first.seed === seedOf(a) && first.systems !== universe && !sameAs(first.systems, universe), `dot ${a} holds a galaxy of its own (seed ${first.seed}), not the HOME galaxy`);
  ok(other.seed !== first.seed && !sameAs(other.systems, first.systems), `dot ${b} another (seed ${other.seed})`);
  const UV = require(path.join(OUT, 'starfieldplus/universe.js'));
  // LIVING SKY part 9: a galaxy's systems are one rank order; the first 96 / 224 / 320 are exactly as they were (the SKY dial's 50 shows those), and
  // a dwarf and a spiral have more dealt last, for RICH (skydial.RICH_SUNS).
  const wanted = { dwarf: 144, spiral: 320, giant: 320 };
  ok(first.systems.length === wanted[first.structure.kind], `a ${first.structure.kind} has ${wanted[first.structure.kind]} systems (${first.systems.length})`);
  ok(first.span === 8 && other.span === 8, 'a galaxy of its own is eight times the width of THE universe (span 8)');
  {
    // Its systems are STARFIELDPLUS's universe maker's at that seed, the first so many, in order: only where each sits is new.
    const own = UV.makeUniverse(first.seed);
    // Re-pinned for SCALE STRETCH V1 (2026-12-13): a galaxy of its own is dealt its variety after its layout (variety.ts:
    // pairs, tight ladders round cold suns, moons by size), so its worlds are no longer all the maker's. Its names and suns
    // still are, in order; the odd places keep their worlds exactly; and a sun born alone and not tight keeps its worlds'
    // rounds (only their moons are dealt).
    const ODD = [0, 3, 7, 14, 29];
    const sameRounds = (s, o) => s.planets.length === o.planets.length && s.planets.every((p, j) => p.a === o.planets[j].a && p.e === o.planets[j].e && p.radius === o.planets[j].radius);
    // GALAXY MEANING M3 hook-up (2026-12-13): the sorts re-make most suns (dim ones change their numbers; a re-made one keeps only some
    // of its worlds, each numbered by its place as made, `made`), and a swapped one sits at another place (`from`): so each system is
    // the maker's system at its `from` (else its own place): its name, its numbers unless dim, and its kept worlds' sizes (the sorts re-space their orbits).
    ok(first.systems.every((s, i) => {
      const o = own[s.from ?? i];
      return s.name === o.name && (s.sort === 'dim' || (s.mass === o.mass && s.radius === o.radius && s.heat === o.heat))
        && (s.made === undefined ? (s.companions !== undefined || s.tight === true || sameRounds(s, o)) : s.planets.every((p) => p.made === undefined || (o.planets[p.made] !== undefined && o.planets[p.made].radius === p.radius)));
    }), "and they are STARFIELDPLUS's universe maker's at that seed, sorted (names; suns unless dim; kept worlds by their place as made, sizes as made, orbits re-spaced)");
    ok(first.systems.some((s) => s.companions !== undefined) && first.systems.some((s) => s.tight === true), 'and the deal has been there: a pair and a tight system among them');
    const near = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < 1;
    ok(other.holes.filter((h, i) => near(h, first.holes[i])).length < other.holes.length / 2, 'two galaxies, their black holes in different places');
  }
  ok(again.seed === first.seed && again.systems === first.systems, 'the same dot again: the same galaxy');
  ok(again.made === other.made && other.made - made0 <= 2, `and kept: diving back made nothing (${G.MADE.count - made0} made for three dives)`);
  // The kinds: a dot of each place holds its kind (a void a dwarf with no heart, a thread a spiral, a knot a giant), a knot's seat is a
  // giant whose heart is the cosmos hole's own figure.
  {
    const places = PL.placesOf(cosmos.cycle);
    const find = (kind, seat) => {
      for (let i = 0; i < matter.n; i += 1) {
        if (cosmos.rails.matterIn[i] === 1 || seedOf(i) === G.HOME_SEED) continue;
        const at = PL.patchIndexOf(matter.qx[i], matter.qy[i]);
        if (PL.KIND_IDS[places.kind[at]] === kind && (places.seat[at] >= 0) === seat) return i;
      }
      return -1;
    };
    const got = {};
    for (const [name, kind, seat] of [['dwarf', 'dwarf', false], ['spiral', 'spiral', false], ['giant', 'giant', false], ['seat', 'giant', true]]) {
      const dot = find(kind, seat);
      ok(dot >= 0, `a dot of a ${name} patch`);
      const out = visit(dot);
      got[name] = out;
      ok(out.structure.kind === kind && out.systems.length === wanted[kind], `${name}: a ${kind} with ${wanted[kind]} systems`);
      const giantHoles = out.holes.filter((h) => h.giant === true);
      if (kind === 'dwarf') ok(giantHoles.length === 0 && out.structure.heart === null && out.holes.length === 12, 'a dwarf has no giant hole and no heart');
      else ok(giantHoles.length === 1 && out.holes[0].giant === true && out.holes[0].r === out.structure.heart.r, `${name}: one heart, first among its holes, its radius ${out.structure.heart.r.toFixed(1)}`);
    }
    ok(got.dwarf.seed !== got.giant.seed && got.dwarf.structure.kind !== got.giant.structure.kind, 'two dots of two places give two kinds');
    ok(got.spiral.structure.heart.r >= 6 && got.spiral.structure.heart.r <= 14 && got.giant.structure.heart.r >= 16 && got.giant.structure.heart.r <= 36, "a spiral's heart 6 to 14, a giant's 16 to 36");
    ok(got.seat.structure.heart.r >= 36 && got.seat.structure.heart.r <= 60 && got.seat.structure.heart.suns >= 3e8, `a seat's heart 36 to 60 (${got.seat.structure.heart.r.toFixed(1)}), its words the cosmos hole's own (${(got.seat.structure.heart.suns / 1e9).toFixed(1)} billion suns)`);
    ok(G.MADE.count - made0 <= 8, 'galaxies are made once each');
  }
  ok(gatesNow() === SHIPPED, 'no switch of STARFIELDPLUS touched');
  ST_STRUCT.HOME_ISLANDS.on = false;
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
  ok(Array.isArray(state.sky) && state.sky.length > 0, '(DIVE part 4: the web is its sky)');
  // (Its sky is the web's galaxies, not STARFIELDPLUS's painted nine: compared without it. check-cyclical-websky holds the sky.)
  state.sky = null;
  const plain = inside().galaxy;
  // The script both play: [what, ...] - steps then a picture, actions, presses, the pointer.
  const script = [
    ['step', 30], ['action', 'nearest'], ['step', 600], ['pressBody'], ['step', 200], ['action', 'follow'], ['step', 300],
    ['pointer', { x: 60, y: 40, down: false }], ['step', 40], ['probe', 60, 40],
    ['action', 'wheel-in'], ['action', 'wheel-in'], ['action', 'wheel-in'], ['step', 200],
    ['action', 'left'], ['action', 'zoom-in'], ['step', 60], ['press', 100, 70, false], ['step', 30],
    ['action', 'wide'], ['step', 120], ['action', 'next'], ['step', 300], ['action', 'wide'], ['step', 120],
  ];
  // The machine's own timer, pinned in each play (as the dive meter's, 5b7d80ef): TERRAIN bakes a world's tiles and rivers a
  // timed share a frame, so on a busy machine the two plays came close to a planet with different tiles baked (KELOS-31 at the
  // wheel's air, 2026-12-11). Each reading is a fixed tick later than the one before, so both do the same work.
  const realNow = performance.now;
  const play = (step, render, act, press, probe, meters, galaxy) => {
    Math.random = seeded(11);
    let perfAt = 0;
    Object.defineProperty(performance, 'now', { value: () => (perfAt += 0.25), configurable: true, writable: true });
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
      Object.defineProperty(performance, 'now', { value: realNow, configurable: true, writable: true });
    }
  };
  const words = (st, x, y) => O.probeGalaxy(st, x, y);
  // (The galaxies round it, seen from just outside, are section 3's: left out of these pictures.)
  const { from } = O.AROUND;
  O.AROUND.from = 2;
  // (NIGHT SKY: OMEGA tells its galaxy the universe's hour as it draws it, for how dark the sky is: the plain one is told the same.)
  const { farSky } = require(path.join(OUT, 'starfieldplus/galaxy.js'));
  // (And what its map has alight at that hour, `nightmap.ts`: the same.)
  let hour;
  Object.defineProperty(farSky, 'hour', { configurable: true, enumerable: true, get: () => hour, set: (now) => { if (now !== undefined) hour = now; } });
  const map = {};
  for (const told of ['near', 'share']) Object.defineProperty(farSky, told, { configurable: true, enumerable: true, get: () => map[told], set: (now) => { if (now !== undefined) map[told] = now; } });
  // (EVEN WHEEL: OMEGA tells the wheel's law each step and each roll, for the web and its galaxies alike; the plain one is told the same. Each from a hand at rest.)
  const WHEEL = require(path.join(OUT, 'even-wheel.js'));
  WHEEL.wheelAnew();
  const through = play(
    (e) => engine.step(state, v, e),
    (px, e) => engine.render(state, v, px, palette, e),
    (a, e) => engine.action(state, a, v, e),
    (x, y, m, e) => engine.press(state, x, y, v, e, m),
    (x, y, e) => engine.probe(state, x, y, v, e),
    // OMEGA's own quiet readings (push 3: the scale, the time rate, for its readout) left aside: section 8 holds them.
    (e) => engine.meters(state, v, e).filter((r) => r.quiet !== true),
    () => state.galaxy,
  );
  // The plain one runs on the knobs the dot's galaxy runs on (push 3: its phase laid over the reader's own; the clock stands
  // still here, so they stay as they are).
  const lv = { ...O.galaxyValues(state, v) };
  WHEEL.wheelAnew();
  const own = play(
    (e) => { WHEEL.wheelStep(); SFP.step(plain, lv, e); },
    (px, e) => SFP.render(plain, lv, px, palette, e),
    (a, e) => { WHEEL.wheelHeard(a); SFP.action(plain, a, lv, e); },
    (x, y, m, e) => SFP.press(plain, x, y, lv, e, m),
    (x, y) => words(plain, x, y),
    (e) => SFP.meters(plain, lv, e),
    () => plain,
  );
  ok(hour > 0 && hour < 1, `the galaxy was told the hour (${hour})`);
  ok(Array.isArray(map.near) && map.share > 0 && map.share <= 1, `and what the map has alight (${map.near?.length}, ${map.share})`);
  for (const told of ['hour', 'near', 'share']) Object.defineProperty(farSky, told, { value: undefined, configurable: true, enumerable: true, writable: true });
  O.AROUND.from = from;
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
  // (Into one not drawn on the web yet: a dive's first frames are all its own.)
  state.stand = null;
  engine.action(state, 'wheel-in', v, env);
  ok(state.rung === 'in' && O.standShare(state) === 0, 'diving');
  let before = null;
  let comes = 0;
  const clock = state.galaxy.clock;
  const times = [];
  const cosmosPx = new Uint32Array(W * H);
  // Each frame's randomness, replayed for the web drawn apart (it draws its twinkle and sparkle from it).
  let frame = 0;
  const luck = () => {
    env.random = seeded(1000 + frame);
    Math.random = seeded(5000 + frame);
  };
  const dotCell = { x: 0, y: 0 };
  for (; frame < 90; ) {
    frame += 1;
    const t0 = performance.now();
    engine.step(state, v, env);
    px.fill(0);
    luck();
    engine.render(state, v, px, palette, env);
    times.push(performance.now() - t0);
    if (state.rung === 'in') {
      cosmosPx.fill(0);
      luck();
      const share = O.standShare(state);
      state.cosmos.standIn = share > 0 ? { dot: state.dot, left: 1 - share } : null;
      S.cyclicalEngine.render(state.cosmos, v, cosmosPx, palette, env);
      state.cosmos.standIn = null;
      env.random = realRandom;
      Math.random = realRandom;
      if (state.fade > O.DIVE.unseen) {
        // Then the galaxy comes in from its own sky, on the web, its oval going as it comes.
        const own = new Uint32Array(W * H);
        withSky(state, v, env, () => SFP.render(state.galaxy, O.galaxyValues(state, v), own, palette, env));
        let [strange, its] = [0, 0];
        for (let i = 0; i < px.length; i += 1) {
          if (px[i] === cosmosPx[i]) continue;
          if (own[i] !== 0) its += 1;
          else strange += 1;
        }
        ok(strange <= px.length / 2000, `frame ${state.fade} of a dive: the web, and cells of the galaxy (${its}; ${strange} of neither)`);
        ok(share > comes && (share >= 1 || its > 0), `more of them each frame (${share.toFixed(2)})`);
        comes = share;
        before = px.slice();
        Object.assign(dotCell, S.dotAt(state.cosmos, state.dot, env));
        continue;
      }
      // The web alone meanwhile, a dive's costs one to a frame (made, its first step, its weather under the picture of the
      // frame before).
      const painted = state.fade === O.DIVE.unseen;
      ok(hash(px) === hash(painted ? before : cosmosPx), `frame ${state.fade} of a dive: the web alone${painted ? ', as it was the frame before' : ''}`);
      ok((state.galaxy.clock === clock) === (state.fade === 1), `and the galaxy ${state.fade === 1 ? 'not stepped yet' : 'stepped'}`);
      // (The goo is drawn a band of rows a frame: the one the dive left out, so the two stay in step.)
      if (painted) S.cyclicalEngine.render(state.cosmos, v, new Uint32Array(W * H), palette, env);
      before = px.slice();
      Object.assign(dotCell, S.dotAt(state.cosmos, state.dot, env));
      continue;
    }
    env.random = realRandom;
    Math.random = realRandom;
    if (before === null) continue;
    // THE SWITCH, one frame: the galaxy where its dot was, the galaxies round it where they were, none of the web's haze.
    const cell = R_ROAD.middleCell(state.galaxy);
    ok(Math.hypot(cell.x - dotCell.x, cell.y - dotCell.y) <= 2, `the galaxy where its dot was (${cell.x.toFixed(1)}, ${cell.y.toFixed(1)}; ${dotCell.x.toFixed(1)}, ${dotCell.y.toFixed(1)})`);
    const alone = new Uint32Array(W * H);
    withSky(state, v, env, () => SFP.render(state.galaxy, O.galaxyValues(state, v), alone, palette, env));
    const others = new Uint32Array(W * H);
    S.renderNeighbours(state.cosmos, others, palette, env, S.camForDot(state.cosmos, state.dot, O.depthOf(state, v), cell.x, cell.y, env), state.dot);
    ok(comes > 0.75, `the galaxy drawn from its own sky by then (${comes.toFixed(2)})`);
    let [shown, wanted, odd] = [0, 0, 0];
    for (let i = 0; i < px.length; i += 1) {
      if (others[i] !== 0 && alone[i] === 0) {
        wanted += 1;
        if (px[i] === others[i]) shown += 1;
      } else if (px[i] !== 0 && alone[i] === 0) odd += 1;
    }
    ok(wanted > 100 && shown >= wanted * 0.99, `the galaxies round it as the web draws them (${shown} of ${wanted} cells)`);
    ok(odd <= px.length / 1000, `and nothing else of the web's (${odd} cells)`);
    before = null;
  }
  ok(state.rung === 'galaxy' && before === null, 'the dive ends inside');
  const sorted = [...times].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  console.log(`  hand-over at ${W} x ${H} cells: median ${sorted[Math.floor(sorted.length / 2)].toFixed(2)} ms, 95th ${p95.toFixed(2)} ms, worst ${sorted.at(-1).toFixed(2)} ms`);
  // CYCLICAL_SPEED=off (a run beside other work, when the claims are wanted and not the speed): said, not held.
  if (process.env.CYCLICAL_SPEED === 'off' || process.env.CYCLICAL_SPEED === 'arrived' || ON_SERVER) console.log(`  SPEED NOT HELD (${ON_SERVER ? 'never measured on SERVER or on shared computers' : `CYCLICAL_SPEED=${process.env.CYCLICAL_SPEED}`})`);
  else ok(p95 < 12, `the hand-over's frames inside 12 ms (95th ${p95.toFixed(2)} ms)`);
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
  const script = [['step', 2], ...Array.from({ length: 16 + Math.ceil(Math.log(S.ZOOM.most / 16) / Math.log(1.25)) }, () => ['action', 'wheel-in']), ['step', 30], ['action', 'wheel-in'], ['step', 90]];
  // On the page, twice: the first makes the galaxy (as fast as the machine has time to), so it is in the keep both times after.
  const onPage = () => {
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
    return { state, page };
  };
  onPage();
  const { state, page } = onPage();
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
  // (`wheel`: told as the page tells it, `CanvasBackdrop.tsx`; untold, the thread keeps the old way of the wheel.)
  const wheel = require(path.join(OUT, 'even-wheel.js')).EVEN_WHEEL.on;
  thread({ type: 'init', engine: 'cyclical', canvas, w, h, values: v, solids: [], palette, ground: 0, wheel });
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
  // The window resized: the same galaxy, not the universe from the start (the thread is given its new size by another init).
  const meters = () => {
    replies.length = 0;
    thread({ type: 'step', steps: 1, pointer: centre, meters: true, loud: null });
    return replies.find((r) => r.type === 'drawn').meters.find((m) => m.id === 'scale').value;
  };
  const inside = meters();
  thread({ type: 'init', engine: 'cyclical', w: w + 60, h: h - 20, values: v, solids: [], palette, ground: 0, wheel });
  ok(inside > 0 && meters() === inside && !replies.some((r) => r.type === 'failed'), `a resized window keeps you where you were (${inside})`);
  ok(pictures.at(-1).length === (w + 60) * (h - 20) * 4, 'at its new size');
}

/* ------------------------------------------------------------------ 8. push 3: the dot's own stage decides what is there */
{
  const F = require(path.join(OUT, 'cyclical/fate.js'));
  const P = require(path.join(OUT, 'cyclical/phase-layer.js'));
  const RD = require(path.join(OUT, 'cyclical/readout.js'));
  const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
  const at = (f) => {
    S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * LENGTH + Math.round(f * LENGTH);
  };
  const v = omegaValues({});
  const env = envOf({ pointer: centre });
  at(0.3);
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const cosmos = state.cosmos;
  const matter = cosmos.cycle.matter;
  const own = (i) => G.galaxySeed(cosmos.u, cosmos.n, matter, i) !== G.HOME_SEED;
  // Dots of every stage, at moments through the cycle (none of them home).
  const MOMENTS = [0.3, 0.45, 0.55, 0.62, 0.7, 0.78, 0.84];
  const found = new Map();
  for (const f of MOMENTS) {
    at(f);
    for (let i = 0; i < matter.n; i += 7) {
      if (!own(i)) continue;
      const stage = O.dotPlace(cosmos, i, v).stage;
      if (!found.has(stage)) found.set(stage, { dot: i, f });
    }
  }
  // The label under the pointer and the corner's say one word for a galaxy's stage (STARFIELD flew into a BURNING one that was
  // YOUNG inside, and galaxies not lit yet were called SPENT): every galaxy on the web, through the cycle, HOME too (it had
  // no stage on either until 2026-12-22: "It goes like any other"). The last lit one is said RED GLOW: none goes out by itself.
  {
    const { STAGES } = require(path.join(OUT, 'cyclical/fate.js'));
    const pointed = (i) => S.galaxyLine(cosmos, i).split(' · ').find((word) => STAGES.includes(word.toLowerCase()) || /LIT|SPENT|BURNING|RED GLOW/.test(word)) ?? null;
    const words = new Set();
    const wrong = [];
    let homes = 0;
    for (const f of [0.2, 0.26, 0.3, 0.4, 0.55, 0.7]) {
      at(f);
      S.cyclicalEngine.step(cosmos, v, env);
      for (let i = 0; i < matter.n; i += 1) {
        if (cosmos.rails.matterIn[i] === 1) continue;
        const stage = STAGES.indexOf(O.dotPlace(cosmos, i, v).stage);
        if (!own(i)) homes += 1;
        const corner = RD.galaxyLines([{ id: 'galaxy-stage', value: stage }]).galaxy.split(' · ')[1];
        const pointer = pointed(i);
        words.add(pointer);
        if (pointer !== corner) wrong.push(`dot ${i} at ${f}: the pointer says ${pointer}, the corner ${corner}`);
      }
    }
    ok(wrong.length === 0, `the pointer's word for a galaxy is the corner's, all through the cycle (${wrong.length} wrong${wrong.length > 0 ? `: ${wrong[0]}` : ''})`);
    ok(homes > 0 && ['UNLIT', 'YOUNG', 'BURNING', 'FADING', 'RED GLOW'].every((word) => words.has(word)) && !words.has('SPENT'), `and every stage was seen, and HOME (${[...words].join(', ')}; ${homes})`);
  }
  ok(found.size >= 5, `dots of ${found.size} stages through the cycle (${[...found.keys()].join(', ')})`);
  const lay = (stage, age) => P.phaseLayer({ stage, age: O.steppedAge(age), home: false, pointB: false }, v);
  const looks = new Map();
  for (const [stage, { dot, f }] of found) {
    at(f);
    S.cyclicalEngine.step(cosmos, v, env);
    const pointer = S.galaxyLine(cosmos, dot);
    O.dive(state, dot, v, env);
    settled(state, v, env);
    // (OUT BEFORE THE END: one its hole has taken is not gone into; its look is check-cyclical-phase's.)
    if (stage === 'swallowed') {
      ok(state.rung === 'cosmos', `dot ${dot} at ${f}: taken, there is no way in`);
      continue;
    }
    // (One not lit yet says when it lights, since 2026-12-23, `opening-inside.ts`: the pointer's UNLIT.)
    const said = RD.galaxyLines(engine.meters(state, v, env)).galaxy;
    const inside = /^NO GALAXY HERE YET · ONE LIGHTS AT [\d:]+$/.test(said) ? 'UNLIT' : said.split(' · ')[1];
    if (cosmos.rails.matterIn[dot] !== 1) ok(pointer.split(' · ').includes(inside), `dived into: the corner says ${inside}, as the pointer did (${pointer})`);
    const place = O.dotPlace(cosmos, dot, v);
    const want = lay(place.stage, place.age);
    const got = O.galaxyValues(state, v);
    ok(state.phase.place.stage === stage, `dot ${dot} at ${f} of the cycle: its galaxy is ${stage}, as its own rails say`);
    // SKY (LIVING SKY part 9): the suns shown are the phase's count, up to the galaxy's own (the dial at 50 shows its core, as it always did).
    const core = require(path.join(OUT, 'starfieldplus/skydial.js')).coreOf(state.galaxy.systems);
    ok(got.holes === want.values.holes && got.systems === Math.min(want.values.systems, core) && got.glow === want.values.glow,`and runs on the phase layer's knobs for ${stage} (holes ${got.holes}, systems ${got.systems}, glow ${got.glow}; wanted ${want.values.holes}, ${want.values.systems}, ${want.values.glow})`);
    ok(state.galaxy.age === want.age, `and R3 aged it ${want.age === undefined ? 'not at all' : want.age.toFixed(2)}`);
    // (STARFIELD's C8, 2026-12-12: unlit keeps the galaxy's own SYSTEMS, drawn starless as a dim clump where each sun will be.)
    if (stage === 'unlit') ok(got.starless === true && got.systems === Math.min(want.values.systems, core) && got.holes === 0 && got.glow === 0 && state.galaxy.age === undefined, `an unlit dot: a dark galaxy, no stars yet (starless, systems ${got.systems} its own)`);
    looks.set(stage, { ...got, systems: want.values.systems }); // the phase's own count: what is shown is that, up to a galaxy's own suns (different kinds), checked just above
    rolledOut(state, v, env);
  }
  // Young is the brightest of the lit: the most suns and glow, the fewest holes; every later stage further along.
  const young = looks.get('young');
  const later = ['burning', 'fading', 'spent', 'swallowed'].filter((s) => looks.has(s));
  ok(young !== undefined && later.length >= 2, `a young galaxy and ${later.length} later ones to set beside it`);
  ok(later.every((s) => looks.get(s).systems <= young.systems && looks.get(s).glow <= young.glow && looks.get(s).holes >= young.holes), `young the brightest (${young.systems} suns, holes ${young.holes}); ${later.map((s) => `${s} ${looks.get(s).systems}/${looks.get(s).holes}`).join(', ')}`);
  // Its own stage, not the shared phase: at one moment, two dots of two stages hold two looks.
  {
    at(0.62);
    const seen = new Map();
    for (let i = 0; i < matter.n && seen.size < 2; i += 3) {
      if (!own(i)) continue;
      const stage = O.dotPlace(cosmos, i, v).stage;
      if ((stage === 'young' || stage === 'fading' || stage === 'spent') && !seen.has(stage)) seen.set(stage, i);
    }
    ok(seen.size === 2, `at one moment, dots of two stages (${[...seen.keys()].join(', ')})`);
    const looks = [...seen.values()].map((dot) => {
      O.dive(state, dot, v, env);
      settled(state, v, env);
      const out = { ...O.galaxyValues(state, v), age: state.galaxy.age };
      rolledOut(state, v, env);
      return out;
    });
    ok(looks[0].holes !== looks[1].holes || looks[0].systems !== looks[1].systems || looks[0].age !== looks[1].age, "and two looks: each galaxy its own dot's stage, not the shared phase's");
  }
  // A dot's life, inside its galaxy: read again as the cycle moves on; black holes never fewer or smaller, suns never more,
  // dwarfs never fewer, the age never back.
  {
    let dot = -1;
    let from = -1;
    for (const f of [0.45, 0.55, 0.62]) {
      at(f);
      for (let i = 0; i < matter.n && dot < 0; i += 1) if (own(i) && O.dotPlace(cosmos, i, v).stage === 'young' && cosmos.cycle.swallow[i] > f + 0.31 && cosmos.cycle.swallow[i] < Infinity) dot = i;
      if (dot >= 0) {
        from = f;
        break;
      }
    }
    ok(dot >= 0, `a young dot that a black hole takes later (dot ${dot}, at ${from})`);
    at(from);
    O.dive(state, dot, v, env);
    settled(state, v, env);
    const g = state.galaxy;
    const dwarfs = () => {
      let n = 0;
      for (let k = 0; k < g.systems.length; k += 1) n += g.sb.how[k] === PW.DWARF ? 1 : 0;
      return n;
    };
    const holeSize = () => g.holes.reduce((sum, hole) => sum + hole.r, 0);
    // A galaxy has one age, the universe's own moment, inside as on the web (THE LONG RED GLOW, 2026-12-22: "the inside of galaxies need to
    // age and experience"; until then its age inside went at the planets' clock, a day a second, and stood still).
    const { RED_AGE } = require(path.join(OUT, 'cyclical/phase-layer.js'));
    const young = { stage: state.phase.place.stage, age: g.age };
    for (const hours of [0.03, 0.06]) {
      at(from + hours);
      for (let n = 0; n < O.PHASE_EVERY; n += 1) engine.step(state, v, env);
      const web = O.dotPlace(cosmos, dot, v);
      ok(state.phase.place.stage === web.stage && state.phase.place.age === web.age, `${hours} of the cycle on, still inside, it is as old as its dot on the web (${web.stage} ${web.age.toFixed(2)}; ${state.phase.place.stage} ${state.phase.place.age.toFixed(2)})`);
      if (web.stage !== 'swallowed') ok(Math.abs(g.age - web.age * RED_AGE) <= O.AGE_STEP + 1e-9, `and its suns with it (${g.age.toFixed(3)})`);
    }
    ok(g.age > young.age + 0.1, `it grew older while somebody stayed in it (${young.age.toFixed(2)} to ${g.age.toFixed(2)})`);
    // And the label's three bars are the cosmos's, which runs on.
    const bar = (id) => engine.meters(state, v, env).find((r) => r.id === id);
    const was = { entropy: bar('entropy')?.value };
    for (const id of ['entropy', 'potential', 'friction']) ok(bar(id)?.quiet === true && bar(id).value === S.cyclicalEngine.meters(cosmos, v, env).find((r) => r.id === id).value, `inside a galaxy, ${id.toUpperCase()} is the cosmos's (${bar(id)?.value})`);
    at(from + 0.3);
    for (let n = 0; n < O.PHASE_EVERY; n += 1) engine.step(state, v, env);
    ok(bar('entropy').value !== was.entropy, `and goes on (${was.entropy} to ${bar('entropy').value})`);
    // Near a planet's ground, where the planets' time runs slow, the galaxy's age does not: it is the universe's.
    Object.defineProperty(g, 'ease', { configurable: true, enumerable: true, get: () => 0.25, set() {} });
    at(from + 0.1);
    for (let n = 0; n < O.PHASE_EVERY; n += 1) engine.step(state, v, env);
    Object.defineProperty(g, 'ease', { configurable: true, enumerable: true, writable: true, value: 1 });
    ok(state.phase.place.age === O.dotPlace(cosmos, dot, v).age, 'near a planet\'s ground its suns are as old as its dot on the web all the same');
    // Sent on by yourself (SANDBOX), it goes as far as you send it, and then the clock shown is the cosmos's.
    ok(engine.meters(state, v, env).some((r) => r.id === 'galaxy-rate'), "the clock shown is the galaxy's own");
    at(from);
    cosmos.root.sandbox.clock = { ...cosmos.root.sandbox.clock, own: true, anchorReal: S.CYCLICAL_CLOCK.now(), anchorSim: S.CYCLICAL_CLOCK.now(), speed: 60, paused: false, watch: null, glide: null };
    ok(!engine.meters(state, v, env).some((r) => r.id === 'galaxy-rate'), "sped up in SANDBOX: the clock shown is the cosmos's");
    const life = [];
    // (Up to its hole taking it: then you are put out, OUT BEFORE THE END, check-omega-way-out.)
    for (let f = from; f < cosmos.cycle.swallow[dot] - 0.001; f += 0.02) {
      at(from + (f - from) / 60);
      for (let n = 0; n < O.PHASE_EVERY; n += 1) engine.step(state, v, env);
      const laid = O.galaxyValues(state, v);
      life.push({ f, stage: state.phase.place.stage, age: g.age ?? 0, holes: laid.holes, systems: laid.systems, glow: laid.glow, dwarfs: dwarfs(), size: holeSize() });
    }
    const stages = [...new Set(life.map((l) => l.stage))];
    ok(stages.length >= 3, `its galaxy lives ${stages.join(' > ')} as you speed time up, read again inside it`);
    const never = (key, way) => life.every((l, n) => n === 0 || (way > 0 ? l[key] >= life[n - 1][key] : l[key] <= life[n - 1][key]));
    ok(never('holes', 1), 'BLACK HOLES never fewer as it ages');
    ok(never('size', 1), 'and its holes never smaller (R3 grows them)');
    ok(never('systems', -1) && never('glow', -1), 'suns and glow never more');
    ok(never('dwarfs', 1) && life.at(-1).dwarfs > life[0].dwarfs, `dwarfs never fewer (${life[0].dwarfs} to ${life.at(-1).dwarfs})`);
    ok(life.at(-1).holes > life[0].holes && life.at(-1).glow < life[0].glow, 'and at the end more holes, less glow than when it was young');
    cosmos.root.sandbox.clock = { ...cosmos.root.sandbox.clock, own: false };
    rolledOut(state, v, env);
  }
  // D7: never frozen inside a galaxy, to the last of the hour anybody is in one (until 2026-12-22 POINT B too: OUT BEFORE THE END).
  {
    at(0.8);
    let dot = -1;
    for (let i = 0; i < matter.n && dot < 0; i += 1) {
      const stage = own(i) ? O.dotPlace(cosmos, i, v).stage : '';
      if ((stage === 'spent' || stage === 'fading') && cosmos.cycle.swallow[i] > 0.83) dot = i;
    }
    ok(dot >= 0, `an old dot near the end (dot ${dot})`);
    O.dive(state, dot, v, env);
    settled(state, v, env);
    const t0 = ST.simTime(state.galaxy);
    for (let n = 0; n < 120; n += 1) engine.step(state, v, env);
    ok(ST.simTime(state.galaxy) - t0 > 1.5, `near the end the orbits still run inside a galaxy (${(ST.simTime(state.galaxy) - t0).toFixed(2)} s of its time in 2 s)`);
    // Card 1, THE SPEED SELECTOR (LIFE-LAYER.md §14.5): on your own clock at 1 HOUR/S the bodies go at TIME 1 (named 1 HOUR/S
    // until card 2), and RUNNING is the world time they actually advance a second, measured: ASKED when nothing caps it, less
    // when TIME's top step does (1 DAY/S asked) or the sky manages fewer frames a second. (The clock itself: check-cyclical-pace.)
    {
      const SB = require(path.join(OUT, 'cyclical/sandbox.js'));
      const px = new Uint32Array(w * h);
      const was = S.CYCLICAL_CLOCK.now;
      let real = was();
      S.CYCLICAL_CLOCK.now = () => real;
      const keep = cosmos.root.sandbox.clock;
      const reading = (id) => engine.meters(state, v, env).find((r) => r.id === id);
      const running = (pace, fps) => {
        cosmos.root.sandbox.clock = SB.setPace(SB.openSlow(SB.SHARED, real, 60), real, pace, 60);
        for (let n = 0; n < 4 * fps; n += 1) {
          real += 1000 / fps;
          engine.step(state, v, env);
          engine.render(state, v, px, palette, env);
        }
        return reading('pace-running')?.value ?? NaN;
      };
      const hour = running(SB.HOUR_S, 60);
      ok(Math.abs(hour / SB.HOUR_S - 1) < 0.02, `card 1: at 1 HOUR/S RUNNING is ${SB.paceWords(hour)}, as asked: nothing caps it`);
      ok(Math.abs(reading('galaxy-rate').value / SB.HOUR_S - 1) < 1e-9, "and the readout's galaxy clock runs at the same pace");
      const day = running(SB.DAY_S, 60);
      ok(Math.abs(day / (O.TIME_MOST * SB.HOUR_S) - 1) < 0.02, `asked 1 DAY/S, RUNNING is ${SB.paceWords(day)}: TIME's top step caps it, and the bar says so`);
      const half = running(SB.HOUR_S, 30);
      // (ONE WORLD CLOCK, 2026-12-22: a slow machine's worlds keep up with everybody's; until then they went at half pace here.)
      ok(Math.abs(half / SB.HOUR_S - 1) < 0.02, `at half the frames a second the worlds keep up: RUNNING is ${SB.paceWords(half)}`);
      // REAL TIME and 1 MINUTE/S: the orbits go at the pace, the spin with them; twinkle and the drift keep their own.
      {
        const galaxy = state.galaxy;
        running(SB.HOUR_S, 60);
        const span = () => ({ orbit: ST.simTime(galaxy), spin: galaxy.clock - galaxy.heldClock, own: galaxy.t + galaxy.heldT, frames: galaxy.clock });
        const over = (pace) => {
          cosmos.root.sandbox.clock = SB.setPace(SB.openSlow(SB.SHARED, real, 60), real, pace, 60);
          // (ONE WORLD CLOCK: a clock opened anew begins at the shared moment, and the worlds go there in its first step: measured from then on.)
          real += 1000 / 60;
          engine.step(state, v, env);
          const a = span();
          for (let n = 0; n < 600; n += 1) {
            real += 1000 / 60;
            engine.step(state, v, env);
          }
          const b = span();
          return { orbit: b.orbit - a.orbit, spin: b.spin - a.spin, own: b.own - a.own, frames: b.frames - a.frames };
        };
        const hourly = over(SB.HOUR_S);
        const slow = over(SB.REAL_PACE);
        const minute = over(SB.MINUTE_S);
        ok(hourly.orbit > 1 && Math.abs(slow.orbit / (hourly.orbit / 3600) - 1) < 0.02, `at REAL TIME the orbits go a 3600th as far as at 1 HOUR/S (${slow.orbit.toExponential(3)} s of the sky's time in 10 s, against ${hourly.orbit.toFixed(2)})`);
        ok(Math.abs(minute.orbit / (hourly.orbit / 60) - 1) < 0.02, 'at 1 MINUTE/S a 60th');
        ok(Math.abs(slow.spin / (hourly.spin / 3600) - 1) < 0.02, `planets spin at the pace too (${slow.spin.toExponential(3)} against ${hourly.spin.toFixed(2)})`);
        ok(Math.abs(slow.own / hourly.own - 1) < 0.02 && Math.abs(slow.frames / hourly.frames - 1) < 1e-9, 'twinkle, gas and the drift, fire and rain keep their own pace');
        const real1 = running(SB.REAL_PACE, 60);
        ok(SB.paceWords(real1) === 'REAL TIME', `RUNNING says ${SB.paceWords(real1)} (${real1.toFixed(3)} world s a second)`);
        ok(Math.abs(reading('galaxy-rate').value - SB.REAL_PACE) < 1e-9, "and so does the readout's galaxy clock");
        // Near a planet's ground (`ease` small) REAL TIME is still a second a second.
        const eased = galaxy.ease;
        galaxy.ease = 1 / 12;
        ok(SB.easedShare(SB.REAL_PACE / SB.HOUR_S, galaxy.ease) / galaxy.ease === 12 / 3600 && Math.abs(reading('galaxy-rate').value - SB.REAL_PACE) < 1e-9, 'on the ground the galaxy clock still says a second a second');
        galaxy.ease = eased;
        cosmos.root.sandbox.clock = SB.togglePause(cosmos.root.sandbox.clock, real);
        const stood = ST.simTime(galaxy);
        for (let n = 0; n < 60; n += 1) engine.step(state, v, env);
        ok(ST.simTime(galaxy) === stood, 'paused at REAL TIME the orbits stand');
        const at = ST.simTime(galaxy);
        // (By the keys, on the clock that is there: [ > ], then the pace. A clock opened anew would begin at the shared moment.)
        cosmos.root.sandbox.clock = SB.setPace(SB.togglePause(cosmos.root.sandbox.clock, real), real, SB.HOUR_S, 60);
        real += 1000 / 60;
        engine.step(state, v, env);
        ok(ST.simTime(galaxy) - at > 0 && ST.simTime(galaxy) - at < 0.05, `back at 1 HOUR/S they go on from where they are, no jump (${(ST.simTime(galaxy) - at).toFixed(4)} s in a frame)`);
      }
      // A scene keeps where the orbits are, not the drift's time, which runs far ahead of them after a slow pace.
      {
        const L = require(path.join(OUT, 'cyclical/scene-live.js'));
        const g = state.galaxy;
        const saved = L.galaxyOut(g, state.dot, null, null);
        ok(g.simRate !== undefined && Math.abs(g.t - g.simT) > 1 && saved.t === ST.simTime(g), `a scene saved after REAL TIME keeps the orbits' time (${saved.t.toFixed(2)}, the drift at ${g.t.toFixed(2)})`);
        const fresh = ST.newStars(w, h, { atlas: OA.OMEGA_ATLAS.of('home') });
        fresh.simRate = 1 / 3600;
        L.putBack(fresh, saved, []);
        ok(ST.simTime(fresh) === saved.t, 'and puts them back there');
      }
      const frame = reading('frame-ms');
      ok(frame !== undefined && frame.value > 0 && frame.quiet === true, `and FRAME, what a frame takes, for the bar (${frame?.value.toFixed(2)} ms)`);
      cosmos.root.sandbox.clock = keep;
      S.CYCLICAL_CLOCK.now = was;
    }
    // The scale in view, named after the phase; the readout's words.
    const readings = () => engine.meters(state, v, env);
    const scale = () => readings().find((r) => r.id === 'scale').value;
    const z0 = state.galaxy.visit.zoom;
    ok(scale() === 1, `pulled back round its sun: the readout says GALAXY (scale ${scale()}, zoom ${z0}, shown ${state.galaxy.visit.shown}, arrive ${state.galaxy.visit.arrive}, planet ${state.galaxy.visit.planet}, zoomMost ${ST.zoomMost(state.galaxy, state.galaxy.visit, v)}, SUN ${require(path.join(OUT, 'starfieldplus/stretch.js')).RATIOS.SUN}, portrait ${state.galaxy.portrait !== null})`);
    state.galaxy.visit.zoom = 1;
    ok(scale() === 1, 'rolling in to its system, not there yet: GALAXY still');
    state.galaxy.visit.shown = 1;
    ok(scale() === 2, 'the system framed: SYSTEM');
    engine.step(state, v, env);
    state.galaxy.visit.zoom = 1;
    state.galaxy.visit.shown = 1;
    state.galaxy.visit.planet = 0;
    state.galaxy.visit.arrive = 0.5;
    ok(scale() === 2, 'on the way to one of its planets: SYSTEM');
    state.galaxy.visit.system += 1;
    ok(scale() === 1, "on the way to another system's planet: GALAXY");
    state.galaxy.visit.system -= 1;
    state.galaxy.visit.arrive = 1;
    state.galaxy.visit.planet = -1;
    state.galaxy.visit.arrive = 0.5;
    ok(scale() === 2, 'rolling back out from a planet to its sun: SYSTEM, never GALAXY on the way');
    state.galaxy.visit.system += 1;
    ok(scale() === 1, 'on the way to another sun: GALAXY');
    state.galaxy.visit.system -= 1;
    state.galaxy.visit.planet = 0;
    state.galaxy.visit.arrive = 1;
    ok(scale() === 3, 'at a planet: PLANET');
    const ours = readings().filter((r) => ['scale', 'galaxy-stage', 'galaxy-age', 'galaxy-years', 'galaxy-rate'].includes(r.id));
    ok(ours.length === 5 && ours.every((r) => r.quiet === true), "OMEGA's own readings are quiet: never drawn among the settings window's meters");
    const words = RD.galaxyLines(readings());
    ok(words.scale === 'PLANET' && words.galaxy.startsWith(`THIS GALAXY · ${require(path.join(OUT, 'cyclical/fate.js')).stageWord(state.phase.place.stage)}`), `the readout: "${words.scale}", "${words.galaxy}"`);
    ok(words.rate === 86400 && RD.galaxyLines(engine.meters(state, omegaValues({ time: 2, backwards: true }), env)).rate === -172800, 'and its time line: a day a second at TIME 1x, two back at 2x BACKWARDS');
    state.galaxy.ease = 0.25;
    ok(RD.galaxyLines(readings()).rate === 21600, 'near the ground it says how slow time runs there');
    state.galaxy.ease = 1;
    state.galaxy.visit.planet = -1;
    state.galaxy.visit.zoom = z0;
    rolledOut(state, v, env);
    ok(state.rung === 'cosmos' && state.phase === null, 'out on the web: no galaxy phase left');
    const back = RD.galaxyLines(engine.meters(state, v, env));
    ok(back.scale === 'COSMOS' && back.galaxy === null && back.rate === null, 'and the readout says COSMOS, its own time line');
  }
  // HOME goes like any other (Luke, 2026-12-22; neutral in every stage until then).
  {
    // The latest moment whose HOME patch still has a dot of the web (late on, all of its dots can be swallowed).
    let home = -1;
    let when = 0;
    let state = null;
    for (const f of [0.7, 0.62, 0.55, 0.45, 0.3]) {
      // A fresh OMEGA stepped at that moment: the rails (which dots are swallowed) move on a step, not on the clock.
      at(f);
      state = engine.init(env, v);
      engine.step(state, v, env);
      home = homeDot(state.cosmos);
      // (Its own dot taken, no other of its dots leads into it: OUT BEFORE THE END.)
      if (home >= 0 && O.dotPlace(state.cosmos, home, v).stage === 'swallowed') home = -1;
      when = f;
      if (home >= 0) break;
    }
    ok(home >= 0, `the HOME patch has a dot of the web at some moment (last tried ${when})`);
    O.dive(state, home, v, env);
    settled(state, v, env);
    const got = O.galaxyValues(state, v);
    ok(home >= 0 && state.seed === G.HOME_SEED, `a dot of the HOME galaxy (dot ${home}, seed ${state.seed})`);
    const dotsOwn = O.dotPlace(state.cosmos, home, v);
    const want = lay(dotsOwn.stage, dotsOwn.age);
    ok(got.holes === want.values.holes && got.glow === want.values.glow && got.starless === want.values.starless && state.galaxy.age === want.age, `the HOME galaxy: its dot's own stage, as any other's (${dotsOwn.stage} ${dotsOwn.age.toFixed(2)}; holes ${got.holes}/${want.values.holes}, age ${state.galaxy.age})`);
    ok(RD.galaxyLines(engine.meters(state, v, env)).galaxy.startsWith('THIS GALAXY · '), 'and the readout says so');
    engine.render(state, v, new Uint32Array(env.w * env.h), palette, env);
    rolledOut(state, v, env);
  }
  S.CYCLICAL_CLOCK.now = () => REAL;
}

/* ------------------------------------------------------------- 9. never the web inside a galaxy */
{
  const at = (f) => {
    S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * LENGTH + Math.round(f * LENGTH);
  };
  const v = omegaValues({});
  const env = envOf({ pointer: centre, random: () => 0.5 });
  at(0.3);
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const cosmos = state.cosmos;
  const matter = cosmos.cycle.matter;
  const found = new Map();
  for (const f of [0.3, 0.45, 0.55, 0.62, 0.7, 0.78]) {
    at(f);
    for (let i = 0; i < matter.n; i += 7) {
      if (G.galaxySeed(cosmos.u, cosmos.n, matter, i) === G.HOME_SEED) continue;
      const stage = O.dotPlace(cosmos, i, v).stage;
      if (!found.has(stage)) found.set(stage, { dot: i, f });
    }
  }
  ok(found.has('unlit') && found.has('swallowed') && found.has('burning'), `an unlit, a swallowed and a burning dot to dive into (${[...found.keys()].join(', ')})`);
  for (const [stage, { dot, f }] of found) {
    at(f);
    O.dive(state, dot, v, env);
    settled(state, v, env);
    if (stage === 'swallowed') {
      ok(state.rung === 'cosmos', 'no way into a swallowed one');
      continue;
    }
    ok(state.rung === 'galaxy', `inside a ${stage} galaxy`);
    const far = state.galaxy.visit.zoom;
    for (const zoom of [far, far * 0.6, O.SYSTEM_TO, 1]) {
      state.galaxy.visit.zoom = zoom;
      state.galaxy.visit.shown = zoom;
      const [shown, bare] = [new Uint32Array(w * h), new Uint32Array(w * h)];
      const out = state.galaxy.outer.p;
      if (zoom !== far) state.galaxy.outer.p = 0.5;
      engine.render(state, v, shown, palette, env);
      withSky(state, v, env, () => SFP.render(state.galaxy, O.galaxyValues(state, v), bare, palette, env));
      state.galaxy.outer.p = out;
      // (Seen from just outside, the galaxies round it show too, where it is empty, and through a nebula's faint stain as the
      // brighter of the two in each colour: dive.ts drawAround, its STAIN of 56. A star, a grain or a lit cloud is never covered.)
      const ch = (p, s) => (p >>> s) & 255;
      const stain = (p) => ch(p, 0) <= 56 && ch(p, 8) <= 56 && ch(p, 16) <= 56;
      const through = (i) => stain(bare[i]) && [0, 8, 16].every((s) => ch(shown[i], s) >= ch(bare[i], s));
      let over = 0;
      for (let i = 0; i < bare.length; i += 1) if (shown[i] !== bare[i] && ((bare[i] !== 0 && !through(i)) || zoom !== far)) over += 1;
      ok(over === 0, `the picture is the galaxy's alone (${stage}, zoom ${zoom.toFixed(0)}; ${over} cells not)`);
    }
    state.galaxy.visit.zoom = far;
    state.galaxy.visit.shown = far;
    rolledOut(state, v, env);
  }
  S.CYCLICAL_CLOCK.now = () => REAL;
}

// 10. D9 (a), PREFETCH: the pointer resting on a dot at the deepest zoom makes its galaxy ahead while the view is still the
// cosmos, once however long it rests, and the dive into it then makes nothing; far out, or with no pointer, nothing is made
// ahead; the HOME dot's galaxy never (THE universe is made once for the page).
{
  const v = omegaValues({});
  const env = envOf({ pointer: centre });
  const bare = envOf({ pointer: null });
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const cosmos = state.cosmos;
  const matter = cosmos.cycle.matter;
  const steps = (e, n) => {
    for (let k = 0; k < n; k += 1) engine.step(state, v, e);
  };
  let ahead = G.MADE.ahead;
  steps(env, 30);
  ok(state.rung === 'cosmos' && G.MADE.ahead === ahead, `at the home view, nothing is made ahead (${G.MADE.ahead - ahead})`);
  // A dot whose galaxy no earlier section made: from the end of the list, not home, not swallowed.
  let dot = -1;
  let seed = -1;
  const seen = new Set([G.HOME_SEED, PINNED_SEED]);
  for (let i = matter.n - 1; i >= 0 && dot < 0; i -= 3) {
    if (cosmos.rails.matterIn[i] === 1) continue;
    const s = G.galaxySeed(cosmos.u, cosmos.n, matter, i);
    {
      const at = PL.patchIndexOf(matter.qx[i], matter.qy[i]);
      if (PL.KIND_IDS[PL.placesOf(cosmos.cycle).kind[at]] === 'spiral') continue;
    }
    if (seen.has(s)) continue;
    S.centreOnDot(cosmos, i, S.ZOOM.most);
    if (S.dotUnder(cosmos, centre.x, centre.y, env, O.DIVE.reach) !== i) continue;
    // Far out (short of where a galaxy to be drawn from its own sky is made, on this very dot, which the deepest zoom then makes ahead):
    // nothing, with a pointer or none.
    S.centreOnDot(cosmos, i, O.STAND.made * 0.95);
    ahead = G.MADE.ahead;
    steps(env, 10);
    steps(bare, 10);
    ok(G.MADE.ahead === ahead && (state.stand ?? null) === null, `at zoom ${(O.STAND.made * 0.95).toFixed(0)}, nothing made ahead (${G.MADE.ahead - ahead})`);
    S.centreOnDot(cosmos, i, S.ZOOM.most);
    ahead = G.MADE.ahead;
    steps(env, 1);
    if (G.MADE.ahead - ahead !== 1) {
      seen.add(s);
      continue;
    }
    dot = i;
    seed = s;
  }
  ok(dot >= 0, `the pointer resting on a dot at the deepest zoom makes its galaxy ahead (dot ${dot}, seed ${seed})`);
  ok(state.rung === 'cosmos' && state.galaxy === null, 'made ahead while the view is still the cosmos');
  ahead = G.MADE.ahead;
  steps(env, 60);
  ok(G.MADE.ahead === ahead, `once, however long the pointer rests (${G.MADE.ahead - ahead} more over a second)`);
  // (On a busy machine a second is not always enough to make it.)
  for (let n = 0; n < 900 && !G.galaxyMade(seed); n += 1) steps(env, 1);
  const made = G.MADE.count;
  engine.action(state, 'wheel-in', v, env);
  ok(state.rung === 'in' && state.seed === seed, `the wheel dives into that dot's galaxy (${state.seed})`);
  ok(engine.meters(state, v, env).find((r) => r.id === 'scale').value === 0, 'the dive under way: COSMOS still, until the galaxy is whole');
  ok(G.MADE.count === made, `and the dive made nothing: it found the galaxy made (${G.MADE.count - made} made)`);
  ok(state.galaxy.systems === G.enterGalaxy(seed).systems, 'the very systems made ahead');
  {
    const want = G.specOfDot(cosmos.cycle, matter, dot, seed);
    const got = ST_STRUCT.STRUCTURE_OF.get(state.galaxy);
    ok(got !== undefined && got.kind === want.kind && got.kind !== 'spiral' && state.galaxy.span === 8, `a galaxy made ahead is what its dot is (a ${got && got.kind}, span ${state.galaxy.span})`);
  }
  settled(state, v, env);
  rolledOut(state, v, env);
  ok(state.rung === 'cosmos', 'and back out');
  // Made over frames, a small piece at a time: with a clock on which each look is a millisecond, a frame's 4 ms are 4 pieces.
  {
    const other = seed + 1;
    const spec = { kind: 'spiral', heart: PL.HOME_HEART };
    G.rememberGalaxy(other, spec);
    let clock = 0;
    const tick = () => (clock += 1);
    ok(G.makeAhead(other) && !G.makeAhead(other), 'a galaxy asked for ahead, and not twice');
    let frames = 0;
    while (!G.workAhead(O.AHEAD_MS, tick) && frames < 9999) frames += 1;
    ok(frames > 40 && frames < 9999, `it is made over ${frames} such frames (and HOME with it, if it was not)`);
    const done = G.MADE.count;
    const ahead = G.enterGalaxy(other);
    G.leaveGalaxy(other);
    const once = ST_STRUCT.buildGalaxy(other, spec);
    ok(G.MADE.count === done && JSON.stringify(ahead.systems) === JSON.stringify(once.systems) && JSON.stringify(ahead.holes) === JSON.stringify(once.holes), 'the very galaxy made in one go, and found made');
    // Half made, then dived into: the rest at once, the same one.
    const third = seed + 2;
    G.rememberGalaxy(third, spec);
    G.makeAhead(third);
    for (let n = 0; n < 10; n += 1) G.workAhead(O.AHEAD_MS, tick);
    const half = G.enterGalaxy(third);
    G.leaveGalaxy(third);
    ok(JSON.stringify(half.systems) === JSON.stringify(ST_STRUCT.buildGalaxy(third, spec).systems), 'dived into half made, it is whole');
    ok(O.WARM.drawn === O.WARM.most, `and the galaxies' drawing was warmed up meanwhile (${O.WARM.drawn} small pictures)`);
  }
  // The HOME dot: never asked for ahead (it is made whenever there is nothing else to make).
  {
    ok(O.WARM.drawn === O.WARM.most, 'the galaxies warmed up');
  }
  const home = homeDot(cosmos);
  ok(home >= 0, 'a HOME dot');
  S.centreOnDot(cosmos, home, S.ZOOM.most);
  ahead = G.MADE.ahead;
  steps(env, 30);
  ok(S.dotUnder(cosmos, centre.x, centre.y, env, O.DIVE.reach) === home && G.MADE.ahead === ahead, `the HOME dot's galaxy is never made ahead (${G.MADE.ahead - ahead})`);
}

// 11. Push 4, LIVE GRAVITY inside a galaxy: an OMEGA galaxy holds up to LIVE_MOST (100) live bodies (STARFIELDPLUS's own skies keep
// MOST_FREE); the corner's LIVE reading counts them; the rewind ring is new at each dive and ticks once a second inside the
// galaxy, the untouched galaxy too; [ < ] puts a crash back (two bodies whole again) and, pressed on, the galaxy as it was
// made; in the cosmos it does nothing.
{
  const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
  const { REWIND_S } = require(path.join(OUT, 'cyclical/sandbox.js'));
  const v = omegaValues({});
  const env = envOf({ pointer: centre });
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const dot = aDot(state.cosmos);
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  const camBefore = JSON.stringify(state.cosmos.root.camTo);
  engine.action(state, 'rewind', v, env);
  ok(state.rung === 'cosmos' && JSON.stringify(state.cosmos.root.camTo) === camBefore, 'in the cosmos [ < ] does nothing');
  engine.action(state, 'wheel-in', v, env);
  settled(state, v, env);
  ok(state.rung === 'galaxy', 'dived into a galaxy');
  const sb = () => state.galaxy.sb;
  ok(O.LIVE_MOST === 100 && sb().mostFree === O.LIVE_MOST && PW.freeCap(sb()) === O.LIVE_MOST, `an OMEGA galaxy holds up to 100 live bodies (${sb().mostFree})`);
  const own = ST.newStars(w, h);
  ok(own.sb.mostFree === PW.MOST_FREE && own.sb.stepper === null, `STARFIELDPLUS's own sky keeps MOST_FREE (${own.sb.mostFree}) and its own stepper`);
  ok(typeof sb().stepper === 'function', 'an OMEGA galaxy has the live stepper');
  const steps = (n) => {
    for (let k = 0; k < n; k += 1) engine.step(state, v, env);
  };
  steps(130);
  const ring = () => state.rewind.snaps.length;
  ok(sb().touched === false && ring() >= 2, `the ring ticks once a second inside the galaxy, untouched too (${ring()} kept over 130 steps)`);
  const live = () => engine.meters(state, v, env).find((r) => r.id === 'galaxy-live');
  ok(live() !== undefined && live().value === 0 && live().most === O.LIVE_MOST && live().quiet === true, 'the LIVE reading: 0 of 100, quiet');
  // Two planets far out of the systems' way, heading slowly into each other (a crash well over one press of [ < ] away).
  const at = (x) => ({ x, y: 1200, z: 1200 });
  PW.addFree(sb(), PW.PLANET, at(1175), { x: 1, y: 0, z: 0 }, 1, 1, 0.3, 0);
  PW.addFree(sb(), PW.PLANET, at(1225), { x: -1, y: 0, z: 0 }, 1, 1, 0.6, 0);
  ok(live().value === 2, `the LIVE reading counts them (${live().value})`);
  let frames = 0;
  while (frames < 3600 && sb().free.filter((b) => b.alive).length === 2) {
    steps(1);
    frames += 1;
  }
  const crashS = frames / 60;
  ok(sb().free.length === 1 && live().value === 1, `they crash (${crashS.toFixed(1)} s after, ${sb().free.length} left)`);
  ok(crashS > REWIND_S + 1.5, `more than one press of [ < ] after they were added (${crashS.toFixed(1)} s)`);
  engine.action(state, 'rewind', v, env);
  ok(sb().free.length === 2 && sb().free.every((b) => b.alive && b.m === 1 && b.r === 1), `one press of [ < ] (${REWIND_S} s) puts the crash back: both whole again (${sb().free.length})`);
  // Closing at 2 a second or faster (they fall together too), and touching at a gap of 2: REWIND_S back, the gap was wide.
  const gap = sb().free[1].x - sb().free[0].x;
  ok(gap < 50 && gap > 2 + 2 * (REWIND_S - 1.5), `where they were ${REWIND_S} s before, part of the way in (gap ${gap.toFixed(2)})`);
  let presses = 1;
  while (presses < 60 && (sb().touched || sb().free.length > 0)) {
    engine.action(state, 'rewind', v, env);
    presses += 1;
  }
  ok(sb().touched === false && sb().free.length === 0, `pressed on, the galaxy as it was made (${presses} presses in all)`);
  // Live gravity: two planets left at rest fall toward each other (STARFIELDPLUS's own: planets pull nothing).
  {
    const p = PW.addFree(sb(), PW.PLANET, { x: -1200, y: -1200, z: -1200 }, { x: 0, y: 0, z: 0 }, 1, 0.5, 0.3, 0);
    const q = PW.addFree(sb(), PW.PLANET, { x: -1190, y: -1200, z: -1200 }, { x: 0, y: 0, z: 0 }, 1, 0.5, 0.6, 0);
    steps(30);
    ok(p.alive && q.alive && p.vx > 0 && q.vx < 0 && q.x - p.x < 10, `two planets pull each other in an OMEGA galaxy (gap ${(q.x - p.x).toFixed(4)}, speeds ${p.vx.toExponential(2)} / ${q.vx.toExponential(2)})`);
    while (presses < 90 && (sb().touched || sb().free.length > 0)) {
      engine.action(state, 'rewind', v, env);
      presses += 1;
    }
    ok(sb().free.length === 0, 'and rewound away');
  }
  // LIVE_MOST at once: one more takes the oldest's place.
  for (let k = 0; k < O.LIVE_MOST + 100; k += 1) PW.addFree(sb(), PW.PLANET, { x: -1000 + (k % 20) * 10, y: -1000 + Math.floor(k / 20) * 10, z: 1300 }, { x: 0, y: 0, z: 0 }, 0.1, 0.5, 0.5, 0);
  ok(sb().free.length === O.LIVE_MOST && live().value === O.LIVE_MOST, `${O.LIVE_MOST + 100} added, ${O.LIVE_MOST} held (${sb().free.length})`);
  // A new dive starts a new ring.
  // ESC: a visit is left first, then the open sky climbs.
  for (let k = 0; k < 3 && state.rung === 'galaxy'; k += 1) engine.action(state, 'wide', v, env);
  settled(state, v, env);
  ok(state.rung === 'cosmos', 'back out');
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  engine.action(state, 'wheel-in', v, env);
  ok(state.rung === 'in' && ring() === 0, `a new dive starts a new ring (${ring()} kept)`);
  settled(state, v, env);
}

// 12. Push 4, AIM inside a galaxy: while a free body is held, the dotted line is where it flies if let go now. With no other
// planets about it is the flight itself, point for point (the live stepper, a free sun bending it); other planets are left
// out of the copy; nothing held, a slow planet set on an orbit, BACKWARDS, a stopped clock or RUSH: no line; it is drawn.
{
  const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
  const AP = require(path.join(OUT, 'cyclical/aim-path.js'));
  // The line's time allowance on a clock of the check's own: each read a tenth of a millisecond on (3 pieces a frame).
  const realClock = AP.AIM_CLOCK.now;
  let tick = 0;
  AP.AIM_CLOCK.now = () => (tick += 0.1);
  const v = omegaValues({});
  const env = envOf({ pointer: centre });
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const dot = aDot(state.cosmos);
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  engine.action(state, 'wheel-in', v, env);
  settled(state, v, env);
  ok(state.rung === 'galaxy', 'dived into a galaxy (aim)');
  const galaxy = state.galaxy;
  const sb = galaxy.sb;
  const hand = { x: centre.x + 20, y: centre.y - 10, down: true };
  const held = envOf({ pointer: hand });
  const loose = envOf({ pointer: { ...hand, down: false } });
  const planet = PW.addFree(sb, PW.PLANET, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 0.3, 0.5, 0.4, 0);
  // Held well inside the universe (the galaxy's camera is out past its edge): six tenths of the way to the middle.
  const cam = galaxy.camera;
  const toMid = -(cam.x * cam.fx + cam.y * cam.fy + cam.z * cam.fz);
  const grab = { what: 'free', index: 0, body: planet, depth: toMid * 0.6, vx: 9, vy: 1, vz: -4, handX: hand.x, handY: hand.y, moved: 40, shiftX: 0, shiftY: 0, shiftZ: 0, startX: 0, startY: 0, startZ: 0, orbit: false };
  sb.grab = grab;
  engine.step(state, v, held);
  ok(sb.grab === grab && state.aimPath && state.aimPath.points > 0, `a held planet has a line (${state.aimPath && state.aimPath.points} points)`);
  // A free sun to one side of where it flies, so the line is bent.
  const [px, py, pz] = [planet.x, planet.y, planet.z];
  const sun = PW.addFree(sb, PW.SUN, { x: px + 25, y: py + 12, z: pz }, { x: 0, y: 0, z: 0 }, 30, 1.5, 0.5, 0.5);
  engine.step(state, v, held);
  const ap = state.aimPath;
  ok(ap.building && !ap.whole && ap.points > 0 && ap.points < 100, `a body added starts the line again, shown growing (${ap.points} points after one frame)`);
  // Built over frames (D7): the real sandbox left as it is while the rest is flown.
  const gv0 = O.galaxyValues(state, v);
  let frames = 1;
  while (ap.building && frames < 1000) {
    AP.stepAimPath(ap, galaxy, gv0);
    frames += 1;
  }
  ok(!ap.building && ap.whole && frames > 2, `the whole line built over ${frames} frames, a frame's work each`);
  ok(ap.others.length === 2 && ap.points > 50, `the line flown with the planet and the sun (${ap.others.length} bodies, ${ap.points} points, hit ${ap.hit})`);
  const line = Array.from(ap.path.slice(0, ap.points * 3));
  const points = ap.points;
  // Let go: the next step's let-go gives the same throw, and the galaxy's own step flies it.
  const real = [];
  for (let k = 0; k < points * 3 && planet.alive && sun.alive; k += 1) {
    engine.step(state, v, loose);
    if ((k + 1) % (AP.AIM_EVERY / 2) === 0) real.push(planet.x, planet.y, planet.z);
  }
  ok(sb.grab === null && state.aimPath.points === 0, 'let go: no line');
  const compared = Math.min(real.length, line.length) / 3;
  let worst = 0;
  for (let i = 0; i < compared * 3; i += 1) worst = Math.max(worst, Math.abs(line[i] - Math.fround(real[i])));
  ok(compared >= 50 && worst === 0, `the line is the flight, point for point (${compared} points compared, worst ${worst})`);
  // Bent: the middle point off the straight line from the first to the last compared.
  {
    const p = (i) => [line[i * 3], line[i * 3 + 1], line[i * 3 + 2]];
    const [a, b, m] = [p(0), p(compared - 1), p(Math.floor(compared / 2))];
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const am = [m[0] - a[0], m[1] - a[1], m[2] - a[2]];
    const len = Math.hypot(...ab);
    const along = (am[0] * ab[0] + am[1] * ab[1] + am[2] * ab[2]) / len;
    const off = Math.sqrt(Math.max(0, am[0] ** 2 + am[1] ** 2 + am[2] ** 2 - along ** 2));
    ok(off > 0.05, `the sun bends it (the middle ${off.toFixed(3)} off the straight line)`);
  }
  // Other planets about: left out of the copy (the line still made).
  const p2 = PW.addFree(sb, PW.PLANET, { x: planet.x, y: planet.y, z: planet.z }, { x: 0, y: 0, z: 0 }, 0.3, 0.5, 0.4, 0);
  for (let k = 0; k < 50; k += 1) PW.addFree(sb, PW.PLANET, { x: -1000 + k * 10, y: 1000, z: 1000 }, { x: 0, y: 0, z: 0 }, 0.3, 0.5, 0.5, 0);
  sb.grab = { ...grab, body: p2, vx: 9, vy: 1, vz: -4 };
  engine.step(state, v, held);
  ok(state.aimPath.points > 0 && state.aimPath.others.length === 1 + sb.free.filter((b) => b.kind !== PW.PLANET).length, `other planets left out of the copy (${state.aimPath.others.length} of ${sb.free.length} flown)`);
  // Drawn: the frame with the line differs from the same frame without it.
  {
    const withLine = new Uint32Array(w * h);
    engine.render(state, v, withLine, palette, held);
    const keep = state.aimPath.points;
    state.aimPath.points = 0;
    const without = new Uint32Array(w * h);
    engine.render(state, v, without, palette, held);
    state.aimPath.points = keep;
    let differ = 0;
    for (let i = 0; i < withLine.length; i += 1) if (withLine[i] !== without[i]) differ += 1;
    ok(differ > 0, `the line is drawn (${differ} cells)`);
  }
  const gv = O.galaxyValues(state, v);
  const again = (values) => {
    AP.stepAimPath(state.aimPath, galaxy, values);
    return state.aimPath.points;
  };
  ok(again(gv) > 0, 'asked again: a line');
  ok(again({ ...gv, backwards: true }) === 0, 'BACKWARDS: no line');
  ok(again({ ...gv, time: 0 }) === 0, 'a stopped clock: no line');
  galaxy.rushing = true;
  ok(again(gv) === 0, 'RUSH: no line');
  galaxy.rushing = false;
  sb.grab.orbit = true;
  sb.grab.vx = 0.5;
  sb.grab.vy = 0;
  sb.grab.vz = 0;
  ok(again(gv) === 0, 'a planet let go slowly, set on an orbit: no line');
  sb.grab.vx = 9;
  ok(again(gv) > 0, 'thrown hard, an orbit-ready planet still has its line');
  // The line runs as far out as the galaxy's own step keeps a body: 1500, or that many times its span (R1207-02).
  {
    const [x0, y0, z0, edge0] = [p2.x, p2.y, p2.z, sb.edge];
    [p2.x, p2.y, p2.z] = [0, 1450, 0];
    [sb.grab.vx, sb.grab.vy, sb.grab.vz] = [0, 60, 0];
    const endsAt = (edge) => {
      sb.edge = edge;
      state.aimPath.building = false;
      for (let n = 0; n < 1000 && (n === 0 || state.aimPath.building); n += 1) again(gv);
      return state.aimPath.path[state.aimPath.points * 3 - 2];
    };
    const near = endsAt(PW.EDGE);
    const far = endsAt(PW.EDGE * 8);
    ok(near > 1450 && near < 1600, `AIM: the line stops where a body is lost (${near.toFixed(0)})`);
    ok(far > 2000, `AIM: in a wider galaxy it goes on (${far.toFixed(0)})`);
    [p2.x, p2.y, p2.z, sb.edge] = [x0, y0, z0, edge0];
  }
  sb.grab = null;
  ok(again(gv) === 0, 'nothing held: no line');
  AP.AIM_CLOCK.now = realClock;
}

// 13. Push 5, EDIT inside a galaxy (D6): a press on a sun opens its card (every row, real units) and sends it once; a row set
// takes the system off its rails into the live sandbox (GONE without a spark, every body a free body where it was, the sun as
// heavy as the card says, its planets still going round); a word the row hasn't, or one for another body, changes nothing; a
// planet made a hole is a hole in the sky; RESET puts the system back on its rails; a body POWERS added has its own card
// (mass doubled on its free body, RESET puts it back); closed, the page is told once.
{
  const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
  const EW = require(path.join(OUT, 'cyclical/edit-words.js'));
  const v = omegaValues({});
  const env = envOf({ pointer: centre });
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const dot = aDot(state.cosmos);
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  engine.action(state, 'wheel-in', v, env);
  settled(state, v, env);
  ok(state.rung === 'galaxy', 'dived into a galaxy (edit)');
  const galaxy = state.galaxy;
  const sb = galaxy.sb;
  const sys = galaxy.systems;
  // A visit to the system nearest the middle that is not in the heart's court (a freed court sun can fall into the heart; layout.ts COURT = 6), so its sun and planets are drawn up close. (Sorted 2026-12-13: not a dim one, whose worlds are drawn tight in against the sun, inside its pick reach.)
  // (One with no moons: loose, a moon heavier than its planet meets it (2026-12-11: system 93, the nearest the new layout lays, lost its planet 1 to its own moon in three seconds; nothing outside pulled at it, the sandbox holds only the system's own bodies).)
  let k = 6;
  for (let j = 7; j < Math.min(sys.length, 200); j += 1) if (Math.hypot(sys[j].x, sys[j].y, sys[j].z) < Math.hypot(sys[k].x, sys[k].y, sys[k].z) && sys[j].planets.length >= 2 && sys[j].sort !== 'dim' && sys[j].planets.every((p) => p.moons.length === 0)) k = j;
  ST.goTo(galaxy, k, O.galaxyValues(state, v));
  // (467 steps on: none of its planets about to meet another once they are loose.)
  for (let n = 0; n < 467; n += 1) engine.step(state, v, env);
  // And on until the camera is there: short of it, a system with small orbits has every planet inside its sun's pick reach. The
  // system picked moves with the layout (2026-12-12: LAND #1 with LIVING SKY's loners picks 95, its planets 5 to 16 out).
  for (let n = 0; n < 200 && galaxy.visit.arrive < 1; n += 1) engine.step(state, v, env);
  const px = new Uint32Array(w * h);
  engine.render(state, v, px, palette, env);
  // Where the sun and a planet of the system are drawn: the cells bodyUnder names them at.
  let sunAt = null;
  let planetAt = null;
  for (let y = 0; y < h && (sunAt === null || planetAt === null); y += 1) {
    for (let x = 0; x < w; x += 1) {
      const hit = ST.bodyUnder(galaxy, x, y);
      if (hit === null || hit[0] !== k) continue;
      if (hit[1] < 0) sunAt ??= { x, y };
      else planetAt ??= { x, y, p: hit[1] };
    }
  }
  ok(sunAt !== null && planetAt !== null, `system ${k}'s sun and a planet are drawn in the visit`);
  engine.press(state, sunAt.x, sunAt.y, v, env, false);
  ok(state.edit?.id === `s${k}` && state.edit.k === k, `a press on the sun opens its card (s${k})`);
  const first = engine.card(state, v, env);
  ok(first !== undefined && first !== null && first.card.id === `s${k}` && first.follow === true, 'the card goes to the page, with FOLLOW (on its rails)');
  const massRow = first.card.rows.find((r) => r.key === 'mass');
  ok(massRow !== undefined && first.card.rows.length >= 6, `its rows (${first.card.rows.length}), MASS among them`);
  ok(engine.card(state, v, env) === undefined, 'nothing new: the card is not sent again');
  ok(sb.how[k] === PW.WHOLE, 'opening the card changes nothing in the sky');
  // A word the row hasn't, and a word for another body: nothing.
  engine.action(state, EW.editAction(`s${k}`, 'type', 'banana'), v, env);
  engine.action(state, EW.editAction(`s${k}p0`, 'mass', 3), v, env);
  ok(sb.how[k] === PW.WHOLE && engine.card(state, v, env) === undefined, 'a word the row has not got, or one for another body: nothing');
  const freeBefore = sb.free.length;
  const madeMass = sys[k].mass;
  engine.action(state, EW.editAction(`s${k}`, 'mass', massRow.value * 1.5), v, env);
  const live = state.edit;
  // (BODY EDITOR B2: a sun's MASS re-fits its planets' rails, the system kept WHOLE (section 13d); made a dwarf it lets its planets
  // go, which takes the system, and made a star again it is as heavy as the MASS edit made it.)
  ok(sb.how[k] === PW.WHOLE && !live.taken && Math.abs(sys[k].mass - madeMass * 1.5) < 1e-9 * madeMass, 'B2: the sun\'s MASS x1.5 keeps the system on its rails, the sky\'s sun x1.5');
  engine.action(state, EW.editAction(`s${k}`, 'type', 'dwarf'), v, env);
  engine.action(state, EW.editAction(`s${k}`, 'type', 'star'), v, env);
  ok(sb.how[k] === PW.GONE, 'a sun made a dwarf takes the system off its rails (GONE in the sandbox)');
  ok(live.taken && live.bound.size === live.es.bodies.length && sb.free.length - freeBefore === live.es.bodies.length, `every body of it a free body (${live.bound.size})`);
  const sun = live.bound.get(`s${k}`);
  ok(sun.kind === PW.SUN && Math.abs(sun.m - madeMass * 1.5) < 1e-9 * madeMass, `the sun as heavy as the card says (x1.5: ${sun.m.toFixed(4)})`);
  const planets = [...live.bound.entries()].filter(([id]) => /p\d+$/.test(id)).map(([, f]) => f);
  const out0 = planets.map((f) => Math.hypot(f.x - sun.x, f.y - sun.y, f.z - sun.z));
  ok(planets.every((f) => f.kind === PW.PLANET && f.m < sun.m), `its ${planets.length} planets are planets, lighter than the sun`);
  // A planet pulls with R4's own weight for its size (what POWERS throws: 0.04 + 0.1 r), its card mass at 4 a unit of radius.
  const weightOff = Math.max(...[...live.bound.entries()].filter(([id]) => /p\d+$/.test(id)).map(([id, f]) => {
    const b = live.es.bodies.find((e) => e.id === id);
    const want = (b.m * (0.04 + 0.1 * b.r)) / (4 * b.r);
    return Math.abs(f.m - want) / want;
  }));
  ok(weightOff < 1e-9, `each planet pulls with R4's weight for its size (worst off ${weightOff.toExponential(1)})`);
  const after = engine.card(state, v, env);
  ok(after !== null && after !== undefined && after.follow === true, 'the card is sent again at once, FOLLOW still offered (loose now: BODY EDITOR F1)');
  const sunM1 = sun.m;
  const others = [...live.bound.values()].filter((f) => f !== sun);
  const otherM = others.map((f) => f.m);
  for (let n = 0; n < 180; n += 1) engine.step(state, v, env);
  // (BODY EDITOR F3: a heavier sun is bigger too, so an inner planet its pull now swings in close (and its moons) can fall into
  // it: a merge, their mass the sun's. Every planet not merged so still goes round.)
  const out1 = planets.map((f) => (f.alive ? Math.hypot(f.x - sun.x, f.y - sun.y, f.z - sun.z) : Infinity));
  const merged = otherM.reduce((sum, m, i) => (others[i].alive ? sum : sum + m), 0);
  const worst = Math.max(...out1.map((d, i) => (planets[i].alive ? d / out0[i] : 0)));
  const kept = planets.filter((f) => f.alive).length;
  const planetsGone = planets.reduce((sum, f) => (f.alive ? sum : sum + otherM[others.indexOf(f)]), 0);
  ok(kept >= 1 && worst < 3 && sun.m - sunM1 <= merged + 1e-9 * sun.m && sun.m - sunM1 >= planetsGone - 1e-9 * sun.m, `three seconds on, its planets still go round the heavier sun (${kept} of ${planets.length}, farthest ${worst.toFixed(2)} x where it started; the rest merged into it: the sun ${sunM1.toFixed(4)} -> ${sun.m.toFixed(4)})`);
  // (BODY EDITOR B6, feedback B: off its rails the system is drawn as itself, `starfieldplus/loose.ts`, so its sun is visited on.)
  engine.render(state, v, px, palette, env);
  ok(galaxy.visit?.system === k && galaxy.visit.planet === -1 && live.hold == null, 'off its rails the system is visited on, no camera held');
  ok(Math.hypot(sun.sx - galaxy.aim.x, sun.sy - galaxy.aim.y) < 2, `and its sun is drawn where the visit looks (${sun.sx.toFixed(1)}, ${sun.sy.toFixed(1)})`);
  // BODY EDITOR F4: the card reads the sky back. A planet (not the one pressed below) put inside the sun merges into it; the
  // sun's card then reads the sky's mass, and a heat edit leaves that mass as it is (it put the card's old mass back).
  const cardNow = () => {
    for (let n = 0; n < 8; n += 1) {
      const c = engine.card(state, v, env);
      if (c !== undefined) return c;
    }
    return undefined;
  };
  {
    const food = [...live.bound.entries()].find(([id, f]) => /p\d+$/.test(id) && id !== `s${k}p${planetAt.p}` && f.alive)?.[1];
    ok(food !== undefined && food.alive, 'F4: a planet of the system to feed its sun');
    const m0 = sun.m;
    // (Just inside the sun's edge, moving with it: slow, so it merges; set at its middle the pull there would fling it in fast
    // enough to shatter.)
    food.x = sun.x + (sun.r + food.r) * 0.8;
    food.y = sun.y;
    food.z = sun.z;
    food.vx = sun.vx;
    food.vy = sun.vy;
    food.vz = sun.vz;
    for (let n = 0; n < 10 && food.alive; n += 1) engine.step(state, v, env);
    ok(!food.alive && sun.alive && sun.m > m0, `F4: the planet merged into the sun (${m0.toFixed(4)} -> ${sun.m.toFixed(4)})`);
    const fed = cardNow();
    const fedMass = fed?.card.rows.find((r) => r.key === 'mass');
    ok(fed?.card.id === `s${k}` && Math.abs(fedMass.value - sun.m) < 1e-9 * sun.m, `F4: the sun's card reads the sky's mass (${fedMass?.value.toFixed(4)} against ${sun.m.toFixed(4)})`);
    const kelvin = fed.card.rows.find((r) => r.key === 'kelvin');
    const mFed = sun.m;
    engine.action(state, EW.editAction(`s${k}`, 'kelvin', kelvin.value + 200), v, env);
    ok(Math.abs(sun.m - mFed) < 1e-12 * mFed, `F4: a heat edit leaves the sky's mass as it is (${mFed.toFixed(4)} -> ${sun.m.toFixed(4)})`);
  }
  // A planet made a black hole.
  engine.press(state, NaN, NaN, v, env, false);
  ok(state.edit === live, 'a press on nothing leaves the card open');
  const pid = `s${k}p${planetAt.p}`;
  engine.render(state, v, px, palette, env);
  const pf = live.bound.get(pid);
  ok(pf !== undefined && pf.alive && !Number.isNaN(pf.sx), `the planet ${pid} is drawn`);
  engine.press(state, pf.sx, pf.sy, v, env, false);
  ok(state.edit === live && live.id === pid, 'a press on a body of the system taken: the same card, at that body');
  // BODY EDITOR F1: [ FOLLOW ] off the rails flies to the card's body, as on them, and stays with it as it moves.
  engine.action(state, EW.EDIT_FOLLOW, v, env);
  for (let n = 0; n < 900 && galaxy.visit.arrive < 1; n += 1) engine.step(state, v, env);
  for (let n = 0; n < 60; n += 1) engine.step(state, v, env);
  engine.render(state, v, px, palette, env);
  engine.render(state, v, px, palette, env);
  if (pf.alive) {
    ok(galaxy.visit.system === k && galaxy.visit.planet === planetAt.p && live.hold == null, `F1: FOLLOW visits ${pid}, off its rails`);
    ok(Math.hypot(pf.sx - galaxy.aim.x, pf.sy - galaxy.aim.y) < 2, `F1: and it is where the visit looks (${pf.sx.toFixed(1)}, ${pf.sy.toFixed(1)})`);
  }
  engine.action(state, EW.editAction(pid, 'type', 'hole'), v, env);
  const madeHole = live.bound.get(pid);
  ok(madeHole !== undefined && madeHole.kind === PW.HOLE, `a planet made a hole is a hole in the sky (${pid})`);
  {
    // BODY EDITOR F1: no ground and no visit left there: the camera is held on it, where it is DRAWN, as it moves.
    engine.step(state, v, env);
    ok(galaxy.visit === null && live.hold?.id === pid, `F1: the world visited made a hole: the camera is held on it (on ${live.hold?.id})`);
    for (let n = 0; n < 30; n += 1) engine.step(state, v, env);
    const cam = galaxy.camera;
    const shown = ST.seenPlace(galaxy, madeHole, { x: 0, y: 0, z: 0 });
    ok(!madeHole.alive || Math.hypot(cam.x - shown.x - live.hold.dx, cam.y - shown.y - live.hold.dy, cam.z - shown.z - live.hold.dz) < 1e-6 * Math.hypot(live.hold.dx, live.hold.dy, live.hold.dz), 'F1: and kept there as it moves (30 steps)');
  }
  // RESET: the free bodies taken away and the system back on its rails.
  const bound = [...live.bound.values()];
  engine.action(state, EW.EDIT_RESET, v, env);
  ok(sb.how[k] === PW.WHOLE && !live.taken && bound.every((f) => !f.alive) && live.bound.size === 0, 'RESET: the system back on its rails, its free bodies gone');
  const reset = engine.card(state, v, env);
  ok(reset !== null && reset !== undefined && reset.follow === true && reset.card.loose === false, 'RESET: the card on its rails again, FOLLOW back');
  engine.step(state, v, env);
  ok(galaxy.visit !== null && galaxy.visit.system === k && live.hold == null, 'RESET: the system visited again, the camera its own');
  // A body POWERS added, on its own card.
  // (From its sun: RESET leaves you at the world you were at, BODY EDITOR B6.)
  ok(galaxy.visit.planet === planetAt.p, 'RESET: at the world visited before it was a hole');
  ST.goTo(galaxy, k, O.galaxyValues(state, v));
  for (let n = 0; n < 900 && galaxy.visit.arrive < 1; n += 1) engine.step(state, v, env);
  const added = PW.addFree(sb, PW.PLANET, { x: sys[k].x + sb.off[k * 3] + 3, y: sys[k].y + sb.off[k * 3 + 1], z: sys[k].z + sb.off[k * 3 + 2] }, { x: 0.5, y: 0, z: 0 }, 0.2, 0.4, 0.3, 0);
  sb.touched = true;
  engine.step(state, v, env);
  engine.render(state, v, px, palette, env);
  ok(!Number.isNaN(added.sx), 'the added planet is drawn');
  engine.press(state, added.sx, added.sy, v, env, false);
  ok(state.edit !== live && state.edit.k === -1 && state.edit.bound.get(state.edit.id) === added, 'a press on a body POWERS added opens its own card');
  const lone = engine.card(state, v, env);
  const loneMass = lone.card.rows.find((r) => r.key === 'mass');
  const m0 = added.m;
  engine.action(state, EW.editAction(state.edit.id, 'mass', loneMass.value * 2), v, env);
  // (Its card's mass doubled: BODY EDITOR F3 makes it cbrt(2) as big, and a planet pulls with R4's weight for its mass and size.)
  const r0 = 0.4;
  const card0 = (m0 * 4 * r0) / (0.04 + 0.1 * r0);
  const r2 = r0 * Math.cbrt(2);
  const want2 = (2 * card0 * (0.04 + 0.1 * r2)) / (4 * r2);
  ok(Math.abs(added.r - r2) < 1e-9 && Math.abs(added.m - want2) < 1e-9, `its mass doubled on its free body (pull ${m0.toFixed(3)} -> ${added.m.toFixed(3)}, size ${r0} -> ${added.r.toFixed(3)})`);
  engine.action(state, EW.EDIT_RESET, v, env);
  ok(added.alive && Math.abs(added.m - m0) < 1e-12, 'RESET puts the added body back as its card found it');
  engine.action(state, EW.EDIT_CLOSE, v, env);
  ok(state.edit === null && engine.card(state, v, env) === null && engine.card(state, v, env) === undefined, 'closed: the page is told once');
}

// 13b. BODY EDITOR (OMEGA-STRUCTURE's BODY-EDITOR.md, "THE SMALLEST FIX"; Luke: "when editing the mass of an object you loose
// track of it and its mass doesnt seem to even really change"). F4: a sun that grew on its rails opens its card at its grown
// mass and size. F1: a mass edit on the planet the visit is on holds the camera on that planet, not the sun: 600 steps on its
// place against the camera is the same to a hair and it is still drawn on the screen; that planet merged into its sun, the
// camera is held on the sun from where it stands (no jump) and kept with it.
{
  const EW = require(path.join(OUT, 'cyclical/edit-words.js'));
  const LAYERS = require(path.join(OUT, 'starfieldplus/layers.js'));
  const v = omegaValues({});
  const env = envOf({ pointer: centre });
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const dot = aDot(state.cosmos);
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  engine.action(state, 'wheel-in', v, env);
  settled(state, v, env);
  ok(state.rung === 'galaxy', 'dived into a galaxy (body editor)');
  const galaxy = state.galaxy;
  const sb = galaxy.sb;
  const sys = galaxy.systems;
  // The systems nearest the galaxy's middle, with two planets or more, tried in turn: one whose outermost planet (the inner
  // ones can fall into the grown, heavier sun) is drawn where a press finds it (one near the heart can sit behind the hole's
  // disc, which is not there to point at).
  const near = [];
  for (let j = 6; j < Math.min(sys.length, 200); j += 1) if (sys[j].planets.length >= 2) near.push(j);
  near.sort((a, b) => Math.hypot(sys[a].x, sys[a].y, sys[a].z) - Math.hypot(sys[b].x, sys[b].y, sys[b].z));
  const px = new Uint32Array(w * h);
  let k = -1;
  let p = -1;
  let planetAt = null;
  const tried = [];
  for (const j of near.slice(0, 8)) {
    const q = sys[j].planets.length - 1;
    // The sun grew on its rails (as by a swallowing): half again as heavy.
    sb.grown[j] = 1.5;
    ST.goTo(galaxy, j, O.galaxyValues(state, v), q);
    for (let n = 0; n < 467; n += 1) engine.step(state, v, env);
    engine.render(state, v, px, palette, env);
    for (let y = 0; y < h && planetAt === null; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const hit = ST.bodyUnder(galaxy, x, y);
        if (hit !== null && hit[0] === j && hit[1] === q) {
          planetAt = { x, y };
          break;
        }
      }
    }
    tried.push(`s${j}p${q}`);
    if (planetAt !== null && galaxy.visit?.system === j && galaxy.visit?.planet === q) {
      [k, p] = [j, q];
      break;
    }
    planetAt = null;
    sb.grown[j] = 1;
  }
  const pid = `s${k}p${p}`;
  ok(k >= 0 && planetAt !== null, `the visit is on ${pid}, drawn (tried ${tried.join(', ')})`);
  engine.press(state, planetAt.x, planetAt.y, v, env, false);
  const live = state.edit;
  ok(live?.id === pid, `a press on it opens its card (${pid})`);
  const sunCard = live.es.bodies.find((b) => b.id === `s${k}`);
  const madeSun = LAYERS.bodiesOf(sys)[k].suns[0];
  ok(Math.abs(sunCard.m - madeSun.mass * 1.5) < 1e-9 * madeSun.mass && Math.abs(sunCard.r - madeSun.radius * Math.cbrt(1.5)) < 1e-9, `F4: the grown sun's card says its grown mass and size (${sunCard.m.toFixed(4)} SUNS, x1.5)`);
  // F1: the planet's mass edit; the camera held on the planet. (BODY EDITOR B2: the mass edit keeps it on its rails, the visit
  // on it; its SPEED past what the grown sun holds sets it loose, which takes the system: the camera then held on the planet.)
  const card = engine.card(state, v, env);
  const massRow = card.card.rows.find((r) => r.key === 'mass');
  engine.action(state, EW.editAction(pid, 'mass', massRow.value * 1.3), v, env);
  ok(!live.taken && galaxy.visit?.system === k && galaxy.visit?.planet === p, `B2: ${pid}'s MASS x1.3 keeps it on its rails, the visit on it`);
  const speedRow = engine.card(state, v, env).card.rows.find((r) => r.key === 'speed');
  ok(speedRow.value * 2.5 <= speedRow.max, `B2: two and a half times its speed is inside the SPEED row (${speedRow.value.toFixed(1)} KM/S)`);
  engine.action(state, EW.editAction(pid, 'speed', speedRow.value * 2.5), v, env);
  ok(live.taken && live.hold == null && galaxy.visit?.system === k && galaxy.visit.planet === p, `F1: set loose, ${pid} is visited on (BODY EDITOR B6, feedback A)`);
  const sun = live.bound.get(`s${k}`);
  ok(Math.abs(sun.m - madeSun.mass * 1.5) < 1e-9 * madeSun.mass, 'F4: and its sun goes into the sky as heavy as it was drawn');
  const pf = live.bound.get(pid);
  const sunFrom = { x: sun.x, y: sun.y, z: sun.z };
  for (let n = 0; n < 600; n += 1) engine.step(state, v, env);
  const sunMoved = Math.hypot(sun.x - sunFrom.x, sun.y - sunFrom.y, sun.z - sunFrom.z);
  engine.render(state, v, px, palette, env);
  engine.render(state, v, px, palette, env);
  ok(pf.alive && Math.hypot(pf.sx - galaxy.aim.x, pf.sy - galaxy.aim.y) < 2, `F1: 600 steps on, ${pid} is still drawn where the visit looks (${pf.sx?.toFixed(1)}, ${pf.sy?.toFixed(1)}, looking at ${galaxy.aim.x.toFixed(1)}, ${galaxy.aim.y.toFixed(1)}, ${JSON.stringify({ ...galaxy.visit, from: 0, trail: 0 })}; the sun moved ${sunMoved.toFixed(3)})`);
  // F1: the visited planet merged into its sun (put at the sun's edge, moving with it): the visit goes on at the sun, flown to.
  pf.x = sun.x + (sun.r + pf.r) * 0.8;
  pf.y = sun.y;
  pf.z = sun.z;
  pf.vx = sun.vx;
  pf.vy = sun.vy;
  pf.vz = sun.vz;
  for (let n = 0; n < 10 && pf.alive; n += 1) engine.step(state, v, env);
  engine.step(state, v, env);
  ok(!pf.alive && galaxy.visit?.system === k && galaxy.visit.planet === -1, 'F1: the planet merged, the visit is on its sun');
  for (let n = 0; n < 900 && galaxy.visit.arrive < 1; n += 1) engine.step(state, v, env);
  engine.render(state, v, px, palette, env);
  ok(Math.hypot(sun.sx - galaxy.aim.x, sun.sy - galaxy.aim.y) < 2, `F1: and gets there (${sun.sx.toFixed(1)}, ${sun.sy.toFixed(1)})`);
  // (Put back as made before it is closed, as section 13 does: the galaxy is kept, and 13c reads its system's made values from
  // the sky. Since SCALE STRETCH V1 and GALAXY MEANING M2, 13c's pick can be this same world: s85p3, its size grown by this
  // section's MASS x1.3, was read as made, 2026-12-13.)
  engine.action(state, EW.EDIT_RESET, v, env);
  engine.action(state, EW.EDIT_CLOSE, v, env);
}

// 13c. BODY EDITOR B1 (OMEGA-STRUCTURE's BODY-EDITOR.md, "LOOK EDITS STAY ON THE RAILS"; its proof): RINGS on, AIR 5 and SIZE
// times 2 on a gas world of the system visited, then its sun's SURFACE and SIZE: the system is still WHOLE and visited, no free
// body was added, the card is on its rails, and the sky's own numbers read back so (the world's `ring`, its air, its size, drawn
// twice as big the same moment; the sun's heat and size); RESET gives every made value back.
{
  const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
  const EW = require(path.join(OUT, 'cyclical/edit-words.js'));
  const ED = require(path.join(OUT, 'starfieldplus/edits.js'));
  const CU = require(path.join(OUT, 'starfieldplus/closeup.js'));
  const LAYERS = require(path.join(OUT, 'starfieldplus/layers.js'));
  const v = omegaValues({});
  const env = envOf({ pointer: centre });
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const dot = aDot(state.cosmos);
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  engine.action(state, 'wheel-in', v, env);
  settled(state, v, env);
  ok(state.rung === 'galaxy', 'dived into a galaxy (B1)');
  const galaxy = state.galaxy;
  const sb = galaxy.sb;
  const sys = galaxy.systems;
  // The systems nearest the middle with a gas world, visited in turn until one of its gas worlds is drawn where a press finds it.
  const near = [];
  for (let j = 6; j < Math.min(sys.length, 200); j += 1) if (sys[j].planets.some((pl) => pl.radius > 0.36)) near.push(j);
  near.sort((a, b) => Math.hypot(sys[a].x, sys[a].y, sys[a].z) - Math.hypot(sys[b].x, sys[b].y, sys[b].z));
  const px = new Uint32Array(w * h);
  let k = -1;
  let at = null;
  const tried = [];
  for (const j of near.slice(0, 8)) {
    // (Its sun grew on its rails, as by a swallowing: a size edit sets the made size, the sky multiplies the growth back in.)
    sb.grown[j] = 1.5;
    ST.goTo(galaxy, j, O.galaxyValues(state, v));
    for (let n = 0; n < 467; n += 1) engine.step(state, v, env);
    engine.render(state, v, px, palette, env);
    for (let y = 0; y < h && at === null; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const hit = ST.bodyUnder(galaxy, x, y);
        if (hit !== null && hit[0] === j && hit[1] >= 0 && sys[j].planets[hit[1]].radius > 0.36) {
          at = { x, y, p: hit[1] };
          break;
        }
      }
    }
    tried.push(`s${j}`);
    if (at !== null && galaxy.visit?.system === j) {
      k = j;
      break;
    }
    at = null;
    sb.grown[j] = 1;
  }
  ok(k >= 0, `a gas world of the system visited is drawn (tried ${tried.join(', ')})`);
  const pid = `s${k}p${at.p}`;
  const planet = sys[k].planets[at.p];
  const made = { radius: planet.radius, ring: planet.ring, air: ED.skyAir(planet), sunR: sys[k].radius, heat: sys[k].heat };
  ok(made.air === CU.airOf(planet.radius, planet.tone), 'B1: untouched, the sky draws its own air');
  engine.press(state, at.x, at.y, v, env, false);
  const live = state.edit;
  ok(live?.id === pid, `a press opens ${pid}'s card`);
  engine.card(state, v, env);
  const freeBefore = sb.free.length;
  const drawnBefore = galaxy.pickR[at.p];
  const size0 = live.es.bodies.find((b) => b.id === pid).r * 12.5;
  ok(size0 * 2 <= 30, `B1: twice its size is inside the SIZE row (${size0.toFixed(2)} EARTHS)`);
  engine.action(state, EW.editAction(pid, 'rings', made.ring ? 'off' : 'on'), v, env);
  engine.action(state, EW.editAction(pid, 'air', 5), v, env);
  // (BODY EDITOR B6: a SIZE alone is a look with MASS held; else the mass moves with it, and what goes round it.)
  engine.action(state, EW.editAction(pid, 'hold', 'mass'), v, env);
  engine.action(state, EW.editAction(pid, 'radius', size0 * 2), v, env);
  engine.render(state, v, px, palette, env);
  const drawnAfter = galaxy.pickR[at.p];
  ok(sb.how[k] === PW.WHOLE && !live.taken && sb.free.length === freeBefore && live.bound.size === 0, `B1: RINGS, AIR and SIZE: the system still WHOLE, nothing set loose (free bodies ${freeBefore} -> ${sb.free.length})`);
  ok(galaxy.visit?.system === k, 'B1: and still visited');
  ok(planet.ring === !made.ring && Math.abs(ED.skyAir(planet) - 0.05) < 1e-12 && Math.abs(planet.radius - made.radius * 2) < 1e-9, `B1: the sky's own numbers read back (ring ${planet.ring}, air ${ED.skyAir(planet)}, size ${made.radius.toFixed(4)} -> ${planet.radius.toFixed(4)})`);
  const listed = LAYERS.bodiesOf(sys)[k].bodies.find((b) => b.id === pid);
  ok(listed.rings === planet.ring && Math.abs(listed.air - 0.05) < 1e-12 && listed.radius === planet.radius, 'B1: and the body list the card reads');
  ok(Math.abs(drawnAfter / drawnBefore - 2) < 1e-6, `B1: drawn twice as big the same moment (${drawnBefore.toFixed(2)} -> ${drawnAfter.toFixed(2)} cells)`);
  const card = engine.card(state, v, env);
  ok(card?.card.loose === false && card.card.line.endsWith('ON RAILS'), `B1: the card on its rails (${card?.card.line})`);
  // A sun's SURFACE and SIZE: on its rails too.
  let sunAt = null;
  for (let y = 0; y < h && sunAt === null; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const hit = ST.bodyUnder(galaxy, x, y);
      if (hit !== null && hit[0] === k && hit[1] < 0) {
        sunAt = { x, y };
        break;
      }
    }
  }
  ok(sunAt !== null, `system ${k}'s sun is drawn`);
  engine.press(state, sunAt.x, sunAt.y, v, env, false);
  ok(state.edit === live && live.id === `s${k}`, 'a press on the sun: the same card, at the sun');
  const sunCard = engine.card(state, v, env);
  const sunR = sunCard.card.rows.find((r) => r.key === 'radius');
  engine.action(state, EW.editAction(`s${k}`, 'kelvin', 9000), v, env);
  engine.action(state, EW.editAction(`s${k}`, 'hold', 'mass'), v, env);
  engine.action(state, EW.editAction(`s${k}`, 'radius', sunR.value * 1.5), v, env);
  ok(sb.how[k] === PW.WHOLE && !live.taken && sb.free.length === freeBefore, 'B1: a sun\'s SURFACE and SIZE: still WHOLE, nothing loose');
  const heat9000 = Math.min(1, Math.log(9000 / 3200) / Math.log(4.4));
  ok(Math.abs(sys[k].radius - made.sunR * 1.5) < 1e-9 * made.sunR && Math.abs(sys[k].heat - heat9000) < 1e-9 && Math.abs(LAYERS.bodiesOf(sys)[k].suns[0].heat - sys[k].heat) < 1e-12, `B1: the sun's size and heat in the sky (${made.sunR.toFixed(3)} -> ${sys[k].radius.toFixed(3)}, heat ${made.heat.toFixed(3)} -> ${sys[k].heat.toFixed(3)})`);
  for (let n = 0; n < 60; n += 1) engine.step(state, v, env);
  ok(sb.how[k] === PW.WHOLE && galaxy.visit?.system === k, 'B1: a second on, still WHOLE and visited');
  // RESET: every made value back.
  engine.action(state, EW.EDIT_RESET, v, env);
  ok(planet.ring === made.ring && planet.radius === made.radius && ED.skyAir(planet) === made.air && sys[k].radius === made.sunR && sys[k].heat === made.heat, 'B1: RESET gives every made value back (ring, air, size; the sun\'s size and heat)');
  const back = LAYERS.bodiesOf(sys)[k].bodies.find((b) => b.id === pid);
  ok(back.radius === made.radius && back.rings === made.ring && LAYERS.bodiesOf(sys)[k].suns[0].heat === made.heat, 'B1: and in the body list');
  engine.action(state, EW.EDIT_CLOSE, v, env);
}

// 13d. BODY EDITOR B2 (OMEGA-STRUCTURE's BODY-EDITOR.md, "RAIL RE-FIT"; Luke's answer 1, "Real, shown first"): on the planet the
// visit is on, RINGS then DISTANCE x1.2; then its sun's MASS x1.3. The system stays WHOLE and visited, nothing is set loose, and
// the sky's own rails are the card's: the planet's rail as far out as DISTANCE says and it where the card has it; the sun as
// heavy as MASS says (its system and the body list) and every planet, the moment after, where it was on a rail made for that
// mass; a second on still so. RESET puts back every rail, the mass and the ring exactly.
{
  const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
  const EW = require(path.join(OUT, 'cyclical/edit-words.js'));
  const U = require(path.join(OUT, 'starfieldplus/universe.js'));
  const LAYERS = require(path.join(OUT, 'starfieldplus/layers.js'));
  const G = U.KEPLER * U.KEPLER;
  const v = omegaValues({});
  const env = envOf({ pointer: centre });
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const dot = aDot(state.cosmos);
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  engine.action(state, 'wheel-in', v, env);
  settled(state, v, env);
  ok(state.rung === 'galaxy', 'dived into a galaxy (B2)');
  const galaxy = state.galaxy;
  const sb = galaxy.sb;
  const sys = galaxy.systems;
  const list = LAYERS.bodiesOf(sys);
  // The one-sun systems nearest the middle with two planets or more, visited in turn on their outermost planet until it is drawn
  // where a press finds it.
  const near = [];
  for (let j = 6; j < Math.min(sys.length, 200); j += 1) if (sys[j].planets.length >= 2 && list[j].suns.length === 1) near.push(j);
  near.sort((a, b) => Math.hypot(sys[a].x, sys[a].y, sys[a].z) - Math.hypot(sys[b].x, sys[b].y, sys[b].z));
  const px = new Uint32Array(w * h);
  let k = -1;
  let at = null;
  const tried = [];
  for (const j of near.slice(0, 8)) {
    const q = sys[j].planets.length - 1;
    ST.goTo(galaxy, j, O.galaxyValues(state, v), q);
    for (let n = 0; n < 467; n += 1) engine.step(state, v, env);
    engine.render(state, v, px, palette, env);
    for (let y = 0; y < h && at === null; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const hit = ST.bodyUnder(galaxy, x, y);
        if (hit !== null && hit[0] === j && hit[1] === q) {
          at = { x, y, p: q };
          break;
        }
      }
    }
    tried.push(`s${j}p${q}`);
    if (at !== null && galaxy.visit?.system === j && galaxy.visit?.planet === q) {
      k = j;
      break;
    }
    at = null;
  }
  ok(k >= 0, `the visit is on an outermost planet, drawn (tried ${tried.join(', ')})`);
  const pid = `s${k}p${at.p}`;
  const planets = sys[k].planets;
  const RAIL = ['a', 'e', 'px', 'py', 'pz', 'qx', 'qy', 'qz', 'm0', 'n'];
  const made = { rails: planets.map((pl) => RAIL.map((f) => pl[f])), mass: sys[k].mass, ring: planets[at.p].ring, star: list[k].bodies.filter((b) => b.planet === at.p).map((b) => b.starDistance) };
  engine.press(state, at.x, at.y, v, env, false);
  const live = state.edit;
  ok(live?.id === pid, `a press opens ${pid}'s card`);
  const freeBefore = sb.free.length;
  const still = () => sb.how[k] === PW.WHOLE && !live.taken && sb.free.length === freeBefore && live.bound.size === 0 && galaxy.visit?.system === k && galaxy.visit?.planet === at.p;
  /** Where the sky's rail puts planet `p` against its sun at the sky's time now, and how far that is from where the card has it. */
  const skyPlace = (p) => U.placeOnOrbit(planets[p], ST.simTime(galaxy), { x: 0, y: 0, z: 0 });
  const offCard = (p) => {
    const b = live.es.bodies.find((one) => one.id === `s${k}p${p}`);
    const s = live.es.bodies.find((one) => one.id === `s${k}`);
    const place = skyPlace(p);
    return Math.hypot(place.x - (b.x - s.x), place.y - (b.y - s.y), place.z - (b.z - s.z));
  };
  engine.action(state, EW.editAction(pid, 'rings', made.ring ? 'off' : 'on'), v, env);
  const distance = engine.card(state, v, env).card.rows.find((r) => r.key === 'distance');
  engine.action(state, EW.editAction(pid, 'distance', distance.value * 1.2), v, env);
  ok(still(), `B2: DISTANCE x1.2: the system still WHOLE and visited, nothing set loose (free bodies ${freeBefore} -> ${sb.free.length})`);
  ok(Math.abs(planets[at.p].a * 0.25 - distance.value * 1.2) < 1e-9 * distance.value, `B2: the sky's rail as far out as the card says (${distance.text} -> ${(planets[at.p].a * 0.25).toFixed(3)} AU)`);
  ok(offCard(at.p) < 1e-9, `B2: and the sky's rail has it where the card does (off ${offCard(at.p).toExponential(1)})`);
  ok(list[k].bodies.filter((b) => b.planet === at.p).every((b) => b.starDistance === planets[at.p].a), 'B2: the body list says how far out it is now');
  // Its sun's MASS x1.3, the card moved to the sun as a press on it moves it.
  live.id = `s${k}`;
  live.version += 1;
  const mass = engine.card(state, v, env).card.rows.find((r) => r.key === 'mass');
  const before = planets.map((_, p) => skyPlace(p));
  engine.action(state, EW.editAction(`s${k}`, 'mass', mass.value * 1.3), v, env);
  ok(still(), 'B2: the sun\'s MASS x1.3: still WHOLE and visited, nothing set loose');
  ok(Math.abs(sys[k].mass - made.mass * 1.3) < 1e-9 * made.mass && list[k].suns[0].mass === sys[k].mass, `B2: the sky's sun is as heavy as the card says (${made.mass.toFixed(3)} -> ${sys[k].mass.toFixed(3)}), the body list too`);
  const moved = Math.max(...planets.map((_, p) => Math.hypot(skyPlace(p).x - before[p].x, skyPlace(p).y - before[p].y, skyPlace(p).z - before[p].z)));
  const pull = Math.max(...planets.map((pl) => Math.abs((pl.n * pl.n * pl.a ** 3) / (G * sys[k].mass) - 1)));
  ok(moved < 1e-9 && pull < 1e-9, `B2: every planet where it was the moment after (moved ${moved.toExponential(1)}), on a rail made for the new mass (off ${pull.toExponential(1)})`);
  ok(planets.every((_, p) => offCard(p) < 1e-9), 'B2: and where the card has it');
  const fitted = planets.map((pl) => RAIL.map((f) => pl[f]));
  for (let n = 0; n < 60; n += 1) engine.step(state, v, env);
  ok(still() && planets.every((pl, p) => RAIL.every((f, i) => pl[f] === fitted[p][i])), 'B2: a second on, still WHOLE and visited, on the same rails');
  engine.action(state, EW.EDIT_RESET, v, env);
  const railsBack = planets.every((pl, p) => RAIL.every((f, i) => pl[f] === made.rails[p][i]));
  ok(railsBack && sys[k].mass === made.mass && list[k].suns[0].mass === made.mass && planets[at.p].ring === made.ring, 'B2: RESET puts back every rail, the sun\'s mass and the ring exactly');
  ok(list[k].bodies.filter((b) => b.planet === at.p).every((b, i) => b.starDistance === made.star[i]), 'B2: and the body list');
  engine.action(state, EW.EDIT_CLOSE, v, env);
}

// 14. Push 6, SCALE: the room for live bodies (`sb.mostFree`) grows LIVE_STEP at a time while a full galaxy's frames keep
// median 8 ms (on a clock of the check's own: a frame's work costs what its bodies are said to), to the count they can
// carry and no further; an empty galaxy's quick frames say nothing; slow frames bring it down without taking a body away,
// never under LIVE_MOST; what the machine showed is kept across dives; the LIVE reading gives the room.
{
  const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
  const realPerf = S.CYCLICAL_CLOCK.perf;
  let clock = 1000;
  S.CYCLICAL_CLOCK.perf = () => clock;
  const v = omegaValues({});
  const env = envOf({ pointer: centre });
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const dot = aDot(state.cosmos);
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  engine.action(state, 'wheel-in', v, env);
  settled(state, v, env);
  const sb = () => state.galaxy.sb;
  const px14 = new Uint32Array(w * h);
  const frames = (n, cost, top) => {
    for (let k = 0; k < n; k += 1) {
      engine.step(state, v, env);
      clock += cost(sb().free.length);
      engine.render(state, v, px14, palette, env);
      clock += 8; // the rest until the next frame: not this background's work
      if (top) while (sb().free.length < sb().mostFree) lay();
    }
  };
  let laid = 0;
  const lay = () => {
    laid += 1;
    PW.addFree(sb(), PW.PLANET, { x: -1400 + (laid % 70) * 40, y: -1400 + Math.floor((laid % 4900) / 70) * 40, z: 1400 }, { x: 0, y: 0, z: 0 }, 0.02, 0.2, 0.5, 0);
  };
  frames(900, () => 7, false);
  ok(sb().mostFree === O.LIVE_MOST, `an empty galaxy's quick frames leave the room at ${O.LIVE_MOST} (${sb().mostFree})`);
  while (sb().free.length < O.LIVE_MOST) lay();
  // 7.5 ms up to 200 bodies, 9 over: it may try 250, and comes back.
  const curve = (n) => (n <= 200 ? 7.5 : 9);
  frames(450, curve, true);
  ok(sb().mostFree === O.LIVE_MOST + O.LIVE_STEP, `3 s of a full galaxy's quick work: one step more room (${sb().mostFree})`);
  let most = 0;
  for (let k = 0; k < 16; k += 1) {
    frames(100, curve, true);
    most = Math.max(most, sb().mostFree);
  }
  ok(most > 200 && most <= 251, `it climbs to what the frames carry, and tries one step past it (${most})`);
  // The step past it came back: the room is down again, the bodies stay, and one more takes the oldest's place.
  const before = sb().free.length;
  const room0 = state.cap.room;
  ok(room0 === 200 && before === 250, `the step that cost too much comes back (${room0}), taking no body away (${before})`);
  const oldest = sb().free[0];
  lay();
  ok(sb().free.length === before && sb().free[0] !== oldest, `a new one takes the oldest's place (${sb().free.length})`);
  const reading = engine.meters(state, v, env).find((r) => r.id === 'galaxy-live');
  ok(reading.value === before && reading.most === sb().mostFree, `LIVE reads ${reading.value} of ${reading.most}`);
  // Slow now, with as many as the room holds: down a step.
  sb().free.length = room0;
  frames(60, () => 20, false);
  ok(state.cap.room === room0 - O.LIVE_STEP && sb().free.length === room0, `slow frames bring the room down (${room0} to ${state.cap.room}, ${sb().free.length} bodies)`);
  // Out and into another galaxy: the same machine, the same room.
  const room = state.cap.room;
  for (let k = 0; k < 3 && state.rung === 'galaxy'; k += 1) engine.action(state, 'wide', v, env);
  settled(state, v, env);
  ok(state.rung === 'cosmos', `out on the web (${state.rung})`);
  S.centreOnDot(state.cosmos, dot + 1, S.ZOOM.most);
  engine.action(state, 'wheel-in', v, env);
  settled(state, v, env);
  frames(2, () => 5, false);
  ok(state.rung === 'galaxy' && sb().free.length < room && room > O.LIVE_MOST && sb().mostFree === room, `the room is the machine's, kept across dives (${room}, ${sb().mostFree})`);
  // Never under LIVE_MOST, however slow.
  while (sb().free.length < O.LIVE_MOST) lay();
  frames(400, () => 40, false);
  ok(state.cap.room === O.LIVE_MOST, `never under ${O.LIVE_MOST} (${state.cap.room})`);
  S.CYCLICAL_CLOCK.perf = realPerf;
}

// 15. Push 7, saved scenes: what the sky hands the page to save, through text (as it is kept) and onto a sky made afresh,
// is the same galaxy: every added body bit for bit, the pushed and blown up systems, its time, its stage, the view; and it
// goes on the same from there. The web alone, the HOME galaxy, an edited system's held camera, and junk, too.
{
  const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
  const SW = require(path.join(OUT, 'cyclical/scene-words.js'));
  const SC = require(path.join(OUT, 'cyclical/scenes.js'));
  const EW = require(path.join(OUT, 'cyclical/edit-words.js'));
  const v = omegaValues({});
  const env = envOf({ pointer: null });
  const at = { ...env, pointer: centre };
  const fresh = () => {
    const state = engine.init(env, v);
    engine.step(state, v, env);
    return state;
  };
  const into = (dot) => {
    const state = fresh();
    S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
    engine.action(state, 'wheel-in', v, at);
    settled(state, v, env);
    return state;
  };
  /** Asked, stepped, answered once; then kept as `scenes.ts` keeps it and read back. */
  const saved = (state) => {
    ok(engine.scene(state) === undefined, 'nothing to save until asked');
    engine.action(state, SW.SCENE_SAVE, v, env);
    const part = engine.scene(state);
    ok(part !== undefined && engine.scene(state) === undefined, 'asked once, answered once');
    const back = SC.decodeScene(SC.encodeScene({ v: 1, name: 'A', savedAt: 1, knobs: {}, clock: { t: 1, rate: 1 }, bodies: part.bodies, galaxy: part.galaxy, sky: part.sky }));
    ok(back !== null, 'what the sky holds is a scene the store keeps');
    return { galaxy: back.galaxy, bodies: back.bodies, sky: back.sky };
  };
  const load = (state, part) => engine.action(state, SW.sceneAction(part), v, env);
  const bodiesOf = (state) => JSON.stringify(state.galaxy.sb.free.map((f) => [f.kind, f.x, f.y, f.z, f.vx, f.vy, f.vz, f.m, f.r, f.tone, f.heat]));
  const systemsOf = (state) => {
    const sb = state.galaxy.sb;
    return [sb.off, sb.vel, sb.how, sb.grown].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64')).join();
  };
  const viewOf = (state) => JSON.stringify([state.galaxy.visit?.system, state.galaxy.visit?.planet, state.galaxy.visit?.yaw, state.galaxy.visit?.pitch, state.galaxy.visit?.zoom]);

  const dot = aDot(fresh().cosmos);
  const one = into(dot);
  const g = one.galaxy;
  const sb = g.sb;
  let k = 0;
  for (let j = 1; j < Math.min(g.systems.length, 150); j += 1) if (g.systems[j].planets.length > g.systems[k].planets.length) k = j;
  ST.goTo(g, k, O.galaxyValues(one, v), 1);
  // (As long as it was, and on till the flight is in: a far one takes up to 9 s, GRAND 7.)
  for (let n = 0; n < 900 && (n < 300 || g.visit.arrive < 1); n += 1) engine.step(one, v, env);
  const c = g.systems[k];
  for (let n = 0; n < 24; n += 1) PW.addFree(sb, n % 3, { x: c.x + 9 + n * 3, y: c.y + n, z: c.z - n * 2 }, { x: 0.3, y: 0.1 * n, z: -0.2 }, 0.1 + n * 0.02, 0.3, n / 24, 0.2);
  // One system flung, one gone, one dead, one grown.
  const [a, b, d, e] = [0, 1, 2, 3].map((n) => (k + 40 + n) % g.systems.length);
  sb.vel.set([2, 0.5, -1], a * 3);
  sb.off.set([4, 5, 6], a * 3);
  sb.moving.push(a);
  sb.how[b] = PW.GONE;
  sb.how[d] = PW.DWARF;
  sb.grown[e] = 1.75;
  sb.touched = true;
  // Out from where a visit starts, so a zoom not put back shows.
  g.visit.zoom *= 1.4;
  for (let n = 0; n < 30; n += 1) engine.step(one, v, env);
  const part = saved(one);
  ok(part.galaxy === one.seed && part.bodies.length === sb.free.filter((f) => f.alive).length && part.bodies.length > 12, `the galaxy's seed and its ${part.bodies.length} added bodies are saved`);
  const two = fresh();
  load(two, part);
  ok(two.rung === 'galaxy' && two.seed === one.seed && two.dot === dot, 'loaded on a sky made afresh: that galaxy, in its own dot');
  ok(bodiesOf(two) === bodiesOf(one), 'every added body where it was, bit for bit');
  ok(systemsOf(two) === systemsOf(one) && two.galaxy.sb.moving.join() === sb.moving.join(), 'the systems pushed, gone, dead and grown as they were');
  ok(two.galaxy.t === g.t && viewOf(two) === viewOf(one), 'its own time, and the view');
  ok(two.phase.place.stage === one.phase.place.stage, 'the stage of life of its dot');
  const run = (state, n) => {
    for (let i = 0; i < n; i += 1) engine.step(state, v, env);
  };
  run(one, 120);
  run(two, 120);
  ok(bodiesOf(two) === bodiesOf(one) && systemsOf(two) === systemsOf(one), 'and it goes on the same from there (2 s)');
  const px1 = new Uint32Array(w * h);
  const px2 = new Uint32Array(w * h);
  engine.render(two, v, px2, palette, env);
  ok(px2.some((cell) => cell !== px2[0]), 'and is drawn');
  // Loaded over a galaxy already in view: the same.
  load(two, part);
  load(one, part);
  ok(bodiesOf(two) === bodiesOf(one) && one.galaxy !== g, 'loaded over a galaxy in view: put back as saved');

  // A dot this moment hasn't got: the stage it was saved in, kept.
  const lost = fresh();
  load(lost, { ...part, sky: { ...part.sky, galaxy: { ...part.sky.galaxy, dot: dot + 1e6, place: { stage: 'unlit', age: 0, years: 0 } } } });
  for (let n = 0; n < 200; n += 1) engine.step(lost, v, env);
  engine.render(lost, v, px1, palette, env);
  ok(lost.rung === 'galaxy' && lost.dot === -1 && lost.phase.place.stage === 'unlit', 'a galaxy whose dot is not in this cycle keeps the stage it was saved in');

  // An edited system: visited on off its rails (BODY EDITOR B6, feedback A), and loaded so.
  const ed = into(dot);
  ST.goTo(ed.galaxy, k, O.galaxyValues(ed, v));
  for (let n = 0; n < 900 && (n < 400 || ed.galaxy.visit.arrive < 1); n += 1) engine.step(ed, v, env);
  engine.render(ed, v, px1, palette, env);
  let sunAt = null;
  for (let y = 0; y < h && sunAt === null; y += 1) for (let x = 0; x < w && sunAt === null; x += 1) {
    const hit = ST.bodyUnder(ed.galaxy, x, y);
    if (hit !== null && hit[0] === k && hit[1] < 0) sunAt = { x, y };
  }
  engine.press(ed, sunAt.x, sunAt.y, v, env, false);
  // (A sun made a dwarf takes the system off its rails; BODY EDITOR B2 keeps a MASS edit on them, which a
  // scene keeps too: check-omega-editor's SCENE.)
  engine.action(ed, EW.editAction(`s${k}`, 'type', 'dwarf'), v, env);
  run(ed, 60);
  ok(ed.edit.taken && ed.galaxy.visit?.system === k && ed.edit.hold == null, 'an edited system is visited on off its rails');
  const edPart = saved(ed);
  const cam = (state) => [state.galaxy.camera.x, state.galaxy.camera.y, state.galaxy.camera.z, state.galaxy.camera.yaw, state.galaxy.camera.pitch];
  const off = (state) => Math.hypot(...[0, 1, 2].map((i) => cam(state)[i] - cam(ed)[i])) / Math.hypot(cam(ed)[0] - ed.galaxy.systems[k].x, cam(ed)[1] - ed.galaxy.systems[k].y, cam(ed)[2] - ed.galaxy.systems[k].z);
  const ed2 = fresh();
  load(ed2, edPart);
  run(ed, 30);
  run(ed2, 30);
  ok(ed2.galaxy.sb.how[k] === PW.GONE && ed2.galaxy.sb.loose?.has(k) === true, 'an edited system loads off its rails, drawn as itself');
  ok(viewOf(ed2) === viewOf(ed) && off(ed2) < 1e-3, `at the same visit, seen from where it was (${off(ed2).toExponential(1)} of the way off)`);
  const edSys = JSON.stringify(ed.galaxy.systems[k].planets.map((p) => p.loose));
  ok(edSys.length > 40 && JSON.stringify(ed2.galaxy.systems[k].planets.map((p) => p.loose)) === edSys, 'every world of it where it was, bit for bit');

  // One seen by a held camera (its sun made a hole: nothing to visit): held as its card held it, until a touch.
  engine.action(ed, EW.editAction(`s${k}`, 'type', 'hole'), v, env);
  engine.action(ed, EW.EDIT_FOLLOW, v, env);
  run(ed, 60);
  ok(ed.galaxy.visit === null && ed.edit.hold?.id === `s${k}`, 'its sun made a hole, the camera is held on that');
  const holePart = saved(ed);
  const near = (p, q) => p.every((n, i) => Math.abs(n - q[i]) < 1e-6);
  const ed3 = fresh();
  load(ed3, holePart);
  ok(ed3.galaxy.sb.how[k] === PW.GONE && near(cam(ed3), cam(ed)), 'loaded: seen from where it was');
  const again = saved(ed3);
  ok(JSON.stringify(again.sky.galaxy.hold) === JSON.stringify(holePart.sky.galaxy.hold), 'saved again: the same view');
  engine.action(ed3, 'turn-left', v, env);
  ok(ed3.held === null && ed3.galaxy.back > 0, 'a touch lets the camera go: it glides back');

  // The web alone; HOME; junk.
  const web = fresh();
  web.cosmos.root.camTo = { x: 0.31, y: 0.42, z: 7 };
  const webPart = saved(web);
  load(one, webPart);
  ok(webPart.galaxy === null && one.rung === 'cosmos' && one.galaxy === null && one.cosmos.root.cam.z === 7, 'a scene of the web: out of the galaxy, its camera back');
  const home = into(homeDot(fresh().cosmos));
  const homePart = saved(home);
  load(web, homePart);
  ok(homePart.galaxy === G.HOME_SEED && web.seed === G.HOME_SEED && web.rung === 'galaxy', 'the HOME galaxy');
  for (const [galaxy, bodies, sky] of [[-1, [], null], [1.5, [], {}], ['x', 'y', 'z'], [part.galaxy, null, { web: 4, galaxy: 5 }], [null, null, null]]) {
    const state = into(dot);
    load(state, { galaxy, bodies, sky });
    run(state, 5);
    ok(state.rung === 'cosmos', `junk is the web, never a crash (${JSON.stringify(galaxy)})`);
  }
  const bent = fresh();
  load(bent, { galaxy: part.galaxy, bodies: [1, {}, { ...part.bodies[0], kind: 9 }, { ...part.bodies[0], m: -1 }, part.bodies[1]], sky: { ...part.sky, galaxy: { ...part.sky.galaxy, systems: [[9999, 0, 0, 0, 0, 0, 0, 1, 1], ['x'], [5, 0, 0, 0, 0, 0, 0, 7, 1]], moving: [-1, 1e9, 2, 2], visit: { system: 1e6, planet: 0, yaw: 0, pitch: 0, zoom: 1 } } } });
  ok(bent.galaxy.sb.free.length === 1 && bent.galaxy.sb.moving.join() === '2' && bent.galaxy.visit === null && bent.galaxy.sb.how[5] === PW.WHOLE, 'what is out of range is left out');
  run(bent, 30);
  engine.action(bent, 'scene-load|{', v, env);
  ok(bent.rung === 'galaxy', 'a broken word changes nothing');
  for (const galaxy of [1.5, -3, 'x']) {
    load(bent, { ...part, galaxy });
    ok(bent.rung === 'cosmos' && bent.galaxy === null, `a galaxy of no seed (${galaxy}): the web, not a galaxy`);
  }
}


// 16. OMEGA-STRUCTURE part 8 HOOK-UP: the corner label's readings from the galaxy (kind, width, heart, then from the heart and to the
// next sun at a visit, AU at a planet), TO THE HEART (a court sun with the heart in view; nothing in a dwarf or out in the cosmos),
// and the galaxy's frames at a landing and at the pull-back's end inside 8 / 12 ms, at the court and on the way out inside 17 / 22 (SERVER; CYCLICAL_SPEED=off says
// instead of holding).
{
  const v = omegaValues({});
  const HW = 455;
  const HH = 256;
  const env = { w: HW, h: HH, pointer: centre, solids: [], random: Math.random, ground: 0 };
  const px = new Uint32Array(HW * HH);
  // (`lit`: one that is lit now, or one that is not yet; left out, the first of its kind. The corner says nothing of a galaxy before it lights, since 2026-12-24.)
  const FT = require(path.join(OUT, 'cyclical/fate.js'));
  const intoKind = (kind, lit) => {
    const state = engine.init(env, v);
    engine.step(state, v, env);
    const cosmos = state.cosmos;
    let dot = -1;
    const places = PL.placesOf(cosmos.cycle);
    for (let i = 0; i < cosmos.cycle.matter.n && dot < 0; i += 1) {
      if (cosmos.rails.matterIn[i] === 1 || G.galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, i) === G.HOME_SEED) continue;
      const at = PL.patchIndexOf(cosmos.cycle.matter.qx[i], cosmos.cycle.matter.qy[i]);
      if (lit !== undefined) {
        const { stage } = FT.stageOf(FT.fateOf(FT.fateAt(cosmos.cycle, i, FT.newFate())), cosmos.rails.f);
        if (lit ? stage === 'unlit' || stage === 'swallowed' : stage !== 'unlit') continue;
      }
      if (PL.KIND_IDS[places.kind[at]] === kind && places.seat[at] < 0) dot = i;
    }
    assert.ok(dot >= 0, `a dot of a ${kind} patch${lit === undefined ? '' : lit ? ', lit' : ', not lit yet'}`);
    O.dive(state, dot, v, env);
    settled(state, v, env);
    assert.equal(state.rung, 'galaxy', `dived into a ${kind}`);
    return state;
  };
  const meterOf = (state, id) => {
    const r = engine.meters(state, v, env).find((m) => m.id === id);
    return r === undefined ? undefined : r.value;
  };
  ok(CYCLICAL_DEF.actions.some((a) => a.id === ST_STRUCT.TO_HEART && a.label === 'TO THE HEART'), 'the TO THE HEART key is in OMEGA\'s window');

  // A spiral: its readings, the label's line, TO THE HEART.
  {
    const early = intoKind('spiral', false);
    const said = RO.whereLine(engine.meters(early, v, env));
    ok(early.phase.place.stage === 'unlit' && !/\bLY\b|\bAU\b|HEART|SPIRAL|SUN/.test(said ?? ''), `a spiral not lit yet: the label says its place and nothing of it: "${said}"`);
  }
  const spiral = intoKind('spiral', true);
  ok(!['unlit', 'swallowed'].includes(spiral.phase.place.stage), `and one that is lit (${spiral.phase.place.stage}):`);
  const st = ST_STRUCT.STRUCTURE_OF.get(spiral.galaxy);
  ok(meterOf(spiral, 'kind') === 1 && meterOf(spiral, 'galaxy-ly') === st.acrossLy && meterOf(spiral, 'heart-suns') === st.heart.suns, `a spiral says what it is (kind 1, ${Math.round(st.acrossLy)} LY across, ${st.heart.suns.toExponential(1)} suns at its heart)`);
  {
    // The dive lands at a sun, so the distance from the heart is there from the first frame; leaving the visit takes it away.
    const landed = spiral.galaxy.visit;
    const at = landed === null ? null : spiral.galaxy.systems[landed.system];
    ok(at !== null && Math.abs(meterOf(spiral, 'heart-ly') - Math.hypot(at.x, at.y, at.z) * 23) < 1e-6, 'landed at a sun: its distance from the heart is read');
    const kept = spiral.galaxy.visit;
    spiral.galaxy.visit = null;
    ok(meterOf(spiral, 'heart-ly') === undefined && meterOf(spiral, 'next-ly') === undefined && meterOf(spiral, 'kind') === 1, 'with nothing visited: no distance, the kind still said');
    spiral.galaxy.visit = kept;
  }
  const line0 = RO.whereLine(engine.meters(spiral, v, env));
  ok(typeof line0 === 'string' && /LY/.test(line0), `the label's line at the landing: "${line0}"`);
  engine.action(spiral, ST_STRUCT.TO_HEART, v, env);
  const visit = spiral.galaxy.visit;
  ok(visit !== null && visit.system === st.court[0], `TO THE HEART: the first court sun is visited (${visit && visit.system})`);
  // (THE HOLE IS FAR, 24 December 2026: the key goes the wheel's own way, 87 rolls, in ten seconds at most (`FAR_MOST`); it was six, and this waited 400 steps.)
  let flown = 0;
  for (; flown < 900 && !(visit.arrive >= 1); flown += 1) engine.step(spiral, v, env);
  ok(flown <= 640, `the flight there lasts ${(flown / 60).toFixed(1)} s (ten, and a little for its start, at most)`);
  for (let n = 0; n < 60; n += 1) engine.step(spiral, v, env);
  const fromHeart = meterOf(spiral, 'heart-ly');
  ok(fromHeart === 0 && meterOf(spiral, 'next-ly') === undefined, `at the heart: no way from it (${fromHeart}), and no next sun`);
  const line1 = RO.whereLine(engine.meters(spiral, v, env));
  ok(line1 === 'AT THE HEART', `the label's line there: "${line1}"`);
  // The heart is in view: its way from the camera is inside the view cone (the court yaw turns a little aside from the heart).
  {
    const cam = spiral.galaxy.camera;
    const toHeart = [-cam.x, -cam.y, -cam.z];
    const len = Math.hypot(...toHeart);
    const cos = (toHeart[0] * cam.fx + toHeart[1] * cam.fy + toHeart[2] * cam.fz) / len;
    ok(cos > Math.cos(0.9), `the heart is in view from the court (${(Math.acos(cos) * 57.3).toFixed(0)} degrees off the way the camera looks)`);
  }
  // At a planet: AU.
  const withPlanets = spiral.galaxy.systems.findIndex((s, i) => i >= 6 && s.planets.length > 0);
  ST.goTo(spiral.galaxy, withPlanets, O.galaxyValues(spiral, v));
  for (let n = 0; n < 900 && (n < 300 || spiral.galaxy.visit.arrive < 1); n += 1) engine.step(spiral, v, env);
  {
    const sun = spiral.galaxy.systems[withPlanets];
    const [from, next] = [meterOf(spiral, 'heart-ly'), meterOf(spiral, 'next-ly')];
    ok(Math.abs(from - Math.hypot(sun.x, sun.y, sun.z) * 23) < 1e-6 && from > 0 && next > 0 && next < st.acrossLy, `on to a sun: ${Math.round(from)} LY from the heart, ${Math.round(next)} to the next`);
  }
  {
    // SCALE-STRETCH M2: the sun visited reads its own quiet: the loneliest and the most crowded of the suns shown each read theirs.
    const sys = spiral.galaxy.systems;
    const shownN = Math.min(sys.length, Math.round(O.galaxyValues(spiral, v).systems ?? sys.length));
    const mean3 = (k) => {
      const d = [];
      for (let j = 0; j < shownN; j += 1) if (j !== k) d.push(Math.hypot(sys[j].x - sys[k].x, sys[j].y - sys[k].y, sys[j].z - sys[k].z));
      d.sort((p, q) => p - q);
      return (d[0] + d[1] + d[2]) / 3;
    };
    let [loner, member] = [0, 0];
    for (let k = 1; k < shownN; k += 1) {
      if (mean3(k) > mean3(loner)) loner = k;
      if (mean3(k) < mean3(member)) member = k;
    }
    const keptVisit = { ...spiral.galaxy.visit };
    const readAt = (k) => {
      spiral.galaxy.visit = { ...keptVisit, system: k, planet: -1 };
      return [meterOf(spiral, 'lonely'), meterOf(spiral, 'near3-ly')];
    };
    const [lonelyL, thirdL] = readAt(loner);
    const [lonelyM, thirdM] = readAt(member);
    const want = (k) => Math.min(1, Math.max(0, (mean3(k) - 250) / (1750 - 250)));
    ok(Math.abs(lonelyL - want(loner)) < 1e-9 && Math.abs(lonelyM - want(member)) < 1e-9 && lonelyL > lonelyM, `M2: each sun reads its own quiet (the loner ${lonelyL.toFixed(2)}, a cluster member ${lonelyM.toFixed(2)})`);
    ok(thirdL > thirdM && thirdM > 0, `M2: the third nearest sun is farther for the loner (${Math.round(thirdL)} LY vs ${Math.round(thirdM)} LY)`);
    spiral.galaxy.visit = keptVisit;
    // THE RULER: the view's width from THE one number, inside the galaxy narrower than the cosmos.
    const ruler = meterOf(spiral, 'ruler-ly');
    const cam = spiral.galaxy.camera;
    const sun = sys[keptVisit.system];
    const wantUnits = (spiral.galaxy.w * Math.hypot(cam.x - sun.x, cam.y - sun.y, cam.z - sun.z)) / cam.focal;
    const scale = O.scaleOf(spiral);
    // (TRUE BODIES, 2026-12-22: in a system's ruler its orbits are drawn SUN times as wide as their numbers, so a unit is that many times fewer AU.)
    const wide = require(path.join(OUT, 'starfieldplus/stretch.js')).RATIOS.SUN;
    ok(Math.abs(ruler - (scale >= 2 ? (wantUnits * 0.25) / wide / 63_241 : wantUnits * 23)) <= 1e-9 * ruler && ruler > 0 && ruler < st.acrossLy * 2, `M2: the ruler's reading, the view's width at the visited sun (${ruler.toPrecision(3)} LY across at scale ${scale})`);
  }
  spiral.galaxy.visit.planet = 0;
  const au = meterOf(spiral, 'sun-au');
  { const vis = spiral.galaxy.visit; const pl = spiral.galaxy.systems[vis.system].planets[vis.planet]; ok(vis.planet >= 0 && Math.abs(au - pl.a * 0.25) < 1e-9, `at a planet: ${au} AU from its sun (its orbit times 0.25)`); }
  ok(/AU/.test(RO.whereLine(engine.meters(spiral, v, env)) ?? ''), 'the label says it in AU');
  ok(meterOf(spiral, 'ruler-ly') < 0.01, `M2: at a planet the ruler reads in AU, a system's width (${meterOf(spiral, 'ruler-ly')} LY)`);
  {
    // (2026-12-22: and agrees with the orbits on the screen: at a system's own view it is about as wide as the system's own reach, twice over, never SUN times it.)
    const at = spiral.galaxy.systems[spiral.galaxy.visit.system];
    const acrossAu = meterOf(spiral, 'ruler-ly') * 63_241;
    const reachAu = at.reach * 0.25;
    ok(acrossAu > reachAu && acrossAu < reachAu * 12, `M2: the ruler agrees with the orbits it is laid over (the view ${acrossAu.toFixed(1)} AU across, the system reaching ${reachAu.toFixed(1)} AU each way)`);
  }

  // A dwarf: no heart, so TO THE HEART does nothing; heart-suns 0.
  const dwarf = intoKind('dwarf');
  ok(meterOf(dwarf, 'kind') === 0 && meterOf(dwarf, 'heart-suns') === 0, 'a dwarf says kind 0 and no heart');
  const dwarfVisit = dwarf.galaxy.visit;
  engine.action(dwarf, ST_STRUCT.TO_HEART, v, env);
  ok(dwarf.galaxy.visit === dwarfVisit && dwarf.galaxy.visit.system === dwarfVisit.system, 'TO THE HEART in a dwarf does nothing');
  // In the cosmos, nothing either.
  const sky = engine.init(env, v);
  engine.step(sky, v, env);
  engine.action(sky, ST_STRUCT.TO_HEART, v, env);
  ok(sky.rung === 'cosmos' && (sky.galaxy === null || sky.galaxy === undefined), 'and in the cosmos');
  // HOME with its islands: a spiral of 4 million suns; the readings carry it.
  ST_STRUCT.HOME_ISLANDS.on = true;
  {
    const home = engine.init(env, v);
    engine.step(home, v, env);
    const at = homeDot(home.cosmos);
    O.dive(home, at, v, env);
    settled(home, v, env);
    ok(meterOf(home, 'kind') === 1 && meterOf(home, 'heart-suns') === 4_000_000, 'HOME says: a spiral, 4 million suns at its heart');
  }
  ST_STRUCT.HOME_ISLANDS.on = false;

  // Frames: a landing, the court, the way out from it and the pull-back's end (the camera drawn back with WIDE).
  const frames = (state, count) => {
    const times = [];
    for (let n = 0; n < count; n += 1) {
      const t0 = process.hrtime.bigint();
      engine.step(state, v, env);
      px.fill(0);
      engine.render(state, v, px, palette, env);
      times.push(Number(process.hrtime.bigint() - t0) / 1e6);
    }
    times.sort((a, b) => a - b);
    return { median: times[Math.floor(times.length / 2)], p95: times[Math.floor(times.length * 0.95)] };
  };
  const timed = [];
  // (Timed as it runs on the site: the hole shedding its detail where it is slow.)
  const CARE = require(path.join(OUT, 'starfieldplus/grand.js')).CARE;
  CARE.on = true;
  {
    const landing = intoKind('spiral');
    timed.push(['landing', frames(landing, 150)]);
    engine.action(landing, ST_STRUCT.TO_HEART, v, env);
    for (let n = 0; n < 200; n += 1) engine.step(landing, v, env);
    timed.push(['the court', frames(landing, 150)]);
    for (let k = 0; k < 3 && landing.galaxy.visit !== null; k += 1) engine.action(landing, 'wide', v, env);
    // (Two views, not one, 2026-12-22: until then these first pictures, beside the hole still, were held as the pull-back's end. They are the way out, and
    // held as the hole's own view is, the court's: a WIDER limit than they had. The end is held once it is reached, to the limits it always had.)
    timed.push(['the way out, beside the hole', frames(landing, 150)]);
    for (let n = 0; n < 200; n += 1) engine.step(landing, v, env);
    timed.push(["the pull-back's end", frames(landing, 150)]);
  }
  CARE.on = false;
  for (const [what, t] of timed) {
    console.log(`  ${what} at ${HW} x ${HH}: median ${t.median.toFixed(2)} ms, 95th ${t.p95.toFixed(2)} ms`);
    // (The court is round the giant hole, which fills the view there: OMEGA GRAND, 2026-12-11.)
    const [middle, most] = /court|hole/.test(what) ? [17, 22] : [8, 12];
    // (CYCLICAL_SPEED=arrived holds that one view alone: mutate-dive's planted slow galaxy must turn it red and no other.)
    if (process.env.CYCLICAL_SPEED === 'arrived' && what !== "the pull-back's end") continue;
    if (process.env.CYCLICAL_SPEED !== 'off' && !ON_SERVER) ok(t.median < middle && t.p95 < most, `a galaxy frame at ${what} inside ${middle} / ${most} ms (median ${t.median.toFixed(2)}, 95th ${t.p95.toFixed(2)})`);
  }
}

// 17. OMEGA-STRUCTURE GALAXY-VIEW V1 GRAINS and V2 PORTRAIT: the galaxy's other suns for the far view (seeded, an even first part,
// arms on layout.ts's winding, the dark round the heart kept), and what a galaxy carries for the far view's camera.
{
  const GR = require(path.join(OUT, 'cyclical/grains.js'));
  const TAN = Math.tan((18 * Math.PI) / 180);
  const heartOf = (kind, seed) => (kind === 'dwarf' ? null : { r: LAY.heartRadius(kind, seed), suns: 1e6 });
  const SKEL = require(path.join(OUT, 'cyclical/skeleton.js'));
  const SEATS = require(path.join(OUT, 'cyclical/seats.js'));
  const built =(kind, seed) => ST_STRUCT.buildGalaxy(seed, { kind, heart: heartOf(kind, seed) });
  const digest = (g) => crypto.createHash('sha1').update(Buffer.from(g.x.buffer)).update(Buffer.from(g.y.buffer)).update(Buffer.from(g.z.buffer)).update(g.heat).update(g.rank).update(g.light).digest('hex');
  // The same seed, the same grains, to the bit; another seed, others.
  ok(digest(built('spiral', 77).portrait.grains) === digest(built('spiral', 77).portrait.grains), 'V1: the same seed makes the same grains, to the bit');
  ok(digest(built('spiral', 77).portrait.grains) !== digest(built('spiral', 78).portrait.grains), 'and another seed other grains');
  // (8000, 28000 and 40000, GRAIN_COUNT: GRAND part 2, a galaxy's whole body is tens of thousands of grains, not the first 3000, 9000 and 12000.)
  for (const [kind, count] of [['dwarf', 8000], ['spiral', 28000], ['giant', 40000]]) {
    const gr = built(kind, 91).portrait.grains;
    ok(gr.n === count && gr.x.length === count && gr.rank.length === count, `a ${kind} has ${count} grains`);
  }
  // A spiral's grains: on the arms, clear of the heart, inside the radius.
  for (const seed of [5, 91, 12345]) {
    const b = built('spiral', seed);
    const gr = b.portrait.grains;
    const radius = b.portrait.radius;
    const g = radius / 2200;
    const clear = GR.HEART_CLEAR * b.structure.heart.r;
    // (THE HOLE IS FAR, 24 December 2026: part of the crowd lies right up to the hole at its true size, none in its dark or the inner edge of its hot matter; `check-starfieldplus-body` holds how it thickens.)
    const hole = b.holes.find((h) => h.giant === true);
    const dark = hole.truly === undefined ? null : require(path.join(OUT, 'starfieldplus/hole-far.js')).darkOf(hole);
    let onArm = 0;
    let nearHeart = 0;
    let closeIn = 0;
    let past = 0;
    // How far (radians) the grain lies from the nearest of the galaxy's own arms (layout.ts armsOf: 2 or 3 arms, each its own pitch, a barred one; GRAND part 1), not from one winding of 18 degrees.
    const arms = LAY.armsOf('spiral', seed);
    const armLine = (i) => {
      const r = Math.hypot(gr.x[i], gr.z[i]);
      const a = Math.atan2(gr.z[i], gr.x[i]);
      let best = Math.PI;
      for (let k = 0; k < arms.arms; k += 1) {
        const d = a - LAY.armAngle(arms, k, r, g);
        best = Math.min(best, Math.abs((((d % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI));
      }
      return best;
    };
    for (let i = 0; i < gr.n; i += 1) {
      if (armLine(i) < 0.2) onArm += 1;
      const d = Math.hypot(gr.x[i], gr.y[i], gr.z[i]);
      // The clear is 11 heart radii out along the disc and 1.5 times nearer over and under it (grains.ts HEART_CLEAR, HEART_FLAT: a hole shows by the crowd round it, Luke 2026-12-11), not a sphere.
      const close = Math.hypot(gr.x[i], gr.z[i], gr.y[i] * 1.5) < clear;
      if (close) closeIn += 1;
      if (dark === null ? close : d < dark * 1.1) nearHeart += 1;
      if (d > radius + 1e-2) past += 1;
    }
    // (About half: 0.45, not 0.55. The arms spread wider since GRAND part 1 (a barred or three-armed galaxy, each arm its own pitch, a lane inside each, spurs and a bulge), 52 to 57% lie within 0.2 radian of a line against 13% for grains strewn at random.)
    ok(onArm / gr.n >= 0.45, `V1: a spiral's grains (seed ${seed}): ${((onArm / gr.n) * 100).toFixed(0)}% within 0.2 of an arm's line`);
    ok(nearHeart === 0 && past === 0, dark === null ? 'none within 3 heart radii and none past the radius' : `none in the hole's dark (${nearHeart}) and none past the radius (${past})`);
    ok(dark === null ? closeIn === 0 : closeIn > 500, `and ${closeIn} of the crowd on the way in to the hole`);
    // The first tenth is an even sample: the arm share and the light shares within 3 points of the whole's.
    const tenth = gr.n / 10;
    let armTen = 0;
    const lights = [0, 0, 0, 0];
    const lightsTen = [0, 0, 0, 0];
    for (let i = 0; i < gr.n; i += 1) {
      lights[gr.light[i]] += 1;
      if (i < tenth) {
        lightsTen[gr.light[i]] += 1;
        if (armLine(i) < 0.2) armTen += 1;
      }
    }
    ok(Math.abs(armTen / tenth - onArm / gr.n) < 0.03 && lights.every((c, k) => Math.abs(lightsTen[k] / tenth - c / gr.n) < 0.03), "and the first tenth holds the whole's shares within 3 points");
    // (Four levels, 70 / 22 / 7 / 1 (grains.ts GRAIN_SHARE): GRAND part 2 added a brightest fraction of the grains and thinned the faint.)
    ok(GR.GRAIN_SHARE.every((s, k) => Math.abs(lights[k] / gr.n - s) < 0.02), 'light: 70% at the first, 22% the second, 7% the third, 1% the fourth');
  }
  // A giant is a swarm red to gold; a dwarf's grains are blue and inside its radius.
  {
    const gi = built('giant', 9).portrait.grains;
    const dwb = built('dwarf', 9);
    const dw = dwb.portrait.grains;
    ok(gi.heat.every((h) => h >= 12 && h <= 116) && dw.heat.every((h) => h >= 126), "a giant's heats are 0.05 to 0.45, a dwarf's 0.5 to 1");
    let farthest = 0;
    for (let i = 0; i < dw.n; i += 1) farthest = Math.max(farthest, Math.hypot(dw.x[i], dw.z[i]));
    ok(farthest <= dwb.portrait.radius, "and a dwarf's grains are inside its radius");
  }
  // The wave.
  ok(GR.waveOut(0.2) === 0 && GR.waveOut(0.55) === 1 && GR.waveOut(0.1) === 0 && GR.waveOut(0.9) === 1, 'the wave: out rises 0 to 1 between 0.2 and 0.55');
  ok(GR.waveShows(0, 0.5) === 0 && Math.abs(GR.waveShows(1, 1) - 1) < 1e-9 && GR.waveShows(0.85 * 0.5, 0.5) === 0 && Math.abs(GR.waveShows(0.85 * 0.5 + 0.15, 0.5) - 1) < 1e-9 && GR.waveShows(0.5, 0.2) > GR.waveShows(0.5, 0.6), 'a grain shows once the wave passes 0.85 of its rank, fading in over the next 0.15, the middle first');

  // V2: a galaxy carries a portrait (the radius as built, the oval's end numbers, the grains); HOME's too; STARFIELDPLUS's own has none.
  let same = true;
  let tilts = 0;
  const input = ST.newStars(10, 10).systems;
  for (let seed = 1; seed <= 50; seed += 1) {
    for (const kind of ['dwarf', 'spiral', 'giant']) {
      const b = built(kind, seed);
      // (A spiral's suns follow its field, LIVING SKY part 5: the radius it grows to depends on it.)
      const field = kind === 'spiral' ? require(path.join(OUT, 'cyclical/field.js')).fieldFor('spiral', seed, LAY.RADIUS.spiral, 'young') : undefined;
      // (GALAXY MEANING M2: built on its skeleton's seats, as structure.ts lays it; without them 26 of the 150 radii differ.)
      const heartR = b.structure.heart === null ? undefined : b.structure.heart.r;
      const skeleton = SKEL.skeletonOf(kind, seed, LAY.RADIUS[kind], kind === 'dwarf' ? 0 : (heartR ?? LAY.heartRadius(kind, seed)));
      const seated = { skeleton, places: SEATS.seatPlaces(skeleton, Math.min(input.length, LAY.COUNTS[kind])) };
      const lay = LAY.layoutGalaxy(kind, seed, input, { heartR, field, seated });
      const end = ST_STRUCT.ovalOf(kind);
      const p = b.portrait;
      if (p.radius !== lay.radius || p.endCells !== end.cells || p.endFlat !== end.flat || !(p.endTilt >= 0 && p.endTilt < Math.PI) || b.structure.portrait !== p) same = false;
      tilts += (kind === 'spiral') === (p.endTilt > 0) ? 1 : 0;
    }
  }
  ok(same && tilts === 150, "V2: for 50 seeds of each kind the portrait is the radius as built and the oval's numbers as the cosmos draws it (a spiral a third as tall as long, the others round), a spiral's tilt from the seed");
  ST_STRUCT.HOME_ISLANDS.on = true;
  const home = ST_STRUCT.homeBuilt({ r: 10, suns: 4e6 });
  ST_STRUCT.HOME_ISLANDS.on = false;
  ok(home !== null && home.portrait.grains.n === 28000 && home.portrait.endCells === ST_STRUCT.ovalOf('spiral').cells, "HOME has a portrait (a spiral's grains)");
  ok(ST.newStars(200, 120).portrait === null, "and STARFIELDPLUS's own sky has none");
}

// THE DRAG (Luke, 2026-12-11; the rest of it is check-cyclical-sandbox.cjs's 3b): through OMEGA the web keeps up with the hand on
// every step, the ones between the cosmos's own too; nothing is made ahead meanwhile; a press held through a dive drags nothing.
{
  const v = omegaValues({ pointer: 'ignore' });
  const env = envOf({ pointer: { ...centre } });
  const state = engine.init(env, v);
  for (let k = 0; k < 4; k += 1) engine.step(state, v, env);
  const root = state.cosmos.root;
  const s = S.viewAt(w, h, S.HOME_CAM).s;
  engine.press(state, centre.x, centre.y, v, env);
  let kept = true;
  for (let k = 1; k <= 12; k += 1) {
    env.pointer = { x: centre.x + 3 * k, y: centre.y - 2 * k, down: true };
    engine.step(state, v, env);
    if (Math.abs((S.HOME_CAM.x - root.cam.x) * s - 3 * k) > 1e-6 || Math.abs((S.HOME_CAM.y - root.cam.y) * s + 2 * k) > 1e-6) kept = false;
  }
  ok(kept, 'the web is under the hand on every step of the page');
  env.pointer = { ...env.pointer, down: false };
  let last = root.cam.x;
  let glided = 0;
  for (let k = 0; k < 10; k += 1) {
    engine.step(state, v, env);
    if (Math.abs(root.cam.x - last) * s > 0.1) glided += 1;
    last = root.cam.x;
  }
  ok(glided === 10, `and glides on every step, let go (${glided} of 10)`);
  // Held through a dive.
  S.centreOnDot(state.cosmos, aDot(state.cosmos), S.ZOOM.most);
  root.glide = { vx: 4, vy: 0 };
  env.pointer = { ...centre };
  engine.action(state, 'wheel-in', v, env);
  ok(state.rung === 'in', 'a dive');
  for (let k = 1; k <= 12; k += 1) {
    env.pointer = { x: centre.x + 5 * k, y: centre.y, down: true };
    engine.step(state, v, env);
  }
  const spot = S.dotAt(state.cosmos, state.dot, env);
  ok(Math.hypot(spot.x - w / 2, spot.y - h / 2) < 2 && root.drag === null && root.glide === null, 'a press held through a dive drags nothing, and a glide ends with it');
  // Held over a galaxy that would be made ahead of a dive.
  const rest = engine.init(env, v);
  engine.step(rest, v, env);
  let far = -1;
  for (let i = rest.cosmos.cycle.matter.n - 1; i >= 0 && far < 0; i -= 1) if (rest.cosmos.rails.matterIn[i] !== 1) far = i;
  S.centreOnDot(rest.cosmos, far, S.ZOOM.most);
  const before = G.MADE.ahead;
  env.pointer = { ...centre, down: true };
  for (let k = 0; k < 60; k += 1) engine.step(rest, v, env);
  ok(G.MADE.ahead === before, `nothing made ahead while the web is held (${G.MADE.ahead - before})`);
  env.pointer = { ...centre };
  for (let k = 0; k < 60; k += 1) engine.step(rest, v, env);
  ok(G.MADE.ahead > before, 'and it is, let go');
}

ok(gatesNow() === SHIPPED, 'every STARFIELDPLUS switch as shipped at the end');
console.log(`check-cyclical-dive: ok (${passed} held)`);
