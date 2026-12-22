// check-omega-stretch (SCALE-STRETCH card 5, G1 THE STAR GULF, step 1: STARS = 211 behind its switch, 2026-12-18): with the gear
// on (`stretch.ts` gearStars(true), as the turn-on will), OMEGA's systems are drawn 211 times smaller in the same galaxy, the
// camera working in the followed system's own numbers during a visit (`sim.ts` syncRuler, galaxyCamera):
//   1. THE SWITCH MOVES NOTHING: the camera put from the system's ruler into the galaxy's, where it is, draws the same picture
//      (arrived at a sun, and pulled right back): the followed sun where it was to a tenth of a cell, no more than 25 cells changed.
//   2. LIGHT BY TRUE DISTANCE: in the system's ruler the far suns drawn are the galaxy ruler's (none lost to the stretched
//      distance: the sky does not go out), and pulled right back they are the gear-off sky's, the same ones.
//   3. THE SYSTEM KEEPS TODAY'S LOOK: arrived at a sun, its worlds are where and as big as with the gear off, to a tenth of a cell.
//   4. THE PULL-BACK REACHES THE SAME GALAXY: pulled right back, the galaxy camera is as far from the sun (within 2%) as the
//      camera is with the gear off.
//   5. THE GULF: arrived at a sun, the other suns shown as bodies are some of those shown with the gear off (each now STARS
//      times smaller on the screen, so one whose glow only reached in from off the screen is not).
//   6. STARFIELDPLUS: with OMEGA off the gear changes nothing, cell for cell.
//   7. THE HEART IS THE GALAXY'S: in HOME, a visit to the heart (by its court's first sun, from the open) flies the same way with
//      the gear on as off (the camera in the galaxy's ruler, where it is each frame to a millionth of the way, arrived in the same frame).
//   8. THE KEYS MEASURE THE GALAXY: in a sun's visit pulled right back, NEAREST and NEXT pick the same suns with the gear on as off.
//   9. THE HANDED DOTS GO WITH THEIR SUNS (C6): arrived at a sun, a dot round it draws on the same cell with the gear on as off,
//      and a dot round another sun (some of its reach out) draws on that sun's own cell, within a cell and a half.
//  10. THE GALAXY CAMERA PAIR (for CYCLICAL and the camera's other callers): in a sun's visit galaxyCameraOf is the camera the
//      galaxy is drawn from, as far from the sun as with the gear off; setGalaxyCamera of it puts the camera back where it was
//      (to 1e-9); moved by one galaxy unit it moves G units in the system's ruler; with the gear off both are the camera as it is.
//  11. THE ADDED BODIES GO WITH THEIR SYSTEMS (POWERS, G1 step 2): arrived at a sun, a loose planet in its reach draws on the
//      same cell with the gear on as off, and one let loose from another sun's system (its `of`) draws on that sun's own cell,
//      within a cell and a half; one in the open between them is a point of the galaxy (drawn where the galaxy camera sees it).
//  12. ATTENDED (rule 2 outside a visit, `attendTo`): out in the drift, a system attended takes the camera into its ruler with
//      nothing on the screen moving (at most 25 cells), and the drift flies on in it as it does without (30 steps: the galaxy
//      camera the same to 1e-6, the pictures within 25 cells); with the gear off it changes nothing.
//  13. EDIT-LIVE'S HELD CAMERA (FOLLOW on a system taken loose): the visit ends (the system taken is GONE) and the camera held
//      on the body stays in that system's ruler, as far from it and drawn as big as with the gear off (1%).
//  14. FATED'S COMET FOLLOW: in a sun's visit pulled right back (the system's ruler), a comet taken and followed leaves the
//      camera where it was (1e-6 of its distance), as with the gear off.
//  15. CRASH-GO (X3) WITH ITS SYSTEM ATTENDED: out in the drift, a flight to a crash of two bodies in a system frames them on
//      from as near, the bodies as big on the screen, as with the gear off (2%).
//  16. THE ROLL BY THE GALAXY (R12's outer.p, the sky's whole look on the way out): in a sun's visit pulled out to the same
//      galaxy distance (STARS times the zoom in its ruler) the roll is where it is with the gear off (1e-6), 50 times out from the system, a
//      third and two thirds of the way from there to the farthest (section 24: the roll begins about there at the true width); and pulled out STARS times from the system it has not begun (the gulf).
//  17. THE SHARED HELPER (inFrameOf, coordinator-1218's rule 2): every sun drawn, its own place handed through inFrameOf and
//      projected with the camera, lands on the cell the picture drew it in (half a cell; 95% of them, a hole may bend a few),
//      in the galaxy's ruler, in another system's ruler and for the ruler's own sun, and with the gear off; and FATED's dotted
//      rail, drawn round a held body of a system not the ruler's, is drawn there too.
//  18. RUSH WHILE ATTENDED: a system attended in the drift, then RUSH for 2 s: the ruler is the galaxy's while it flies, the
//      galaxy camera where an unattended twin's is (1e-6 of the way flown) and the pictures alike (25 cells); the rush over,
//      the attended system's ruler again.
//  19. A LOOSE BODY: one let go in a sun's visit and taken out through the edge of its system (1.5 to 2 reaches) into the gulf
//      goes smoothly (taken in twice as many steps, its biggest step on the screen at most 0.6 of it), and one beside another
//      sun moves at most half a cell when the camera starts attending that sun (the ruler's switch); between a sun and its
//      nearest neighbour, where their edges are equally near, in that sun's visit pulled half out, it is drawn within 2 cells
//      of where the galaxy's point halfway between them is drawn.
//  20. STARS x SUN: the frame spreads the systems by both rulers: with SUN forced to 52 (TRUE BODIES' G2, off as shipped) a
//      sun's visit takes the ruler at 211 x 52; SUN back at 1, at 211.
//  21. THE LOOSE BODIES WIDEN WITH SUN (TRUE BODIES' widenFree, in freeInFrame): with SUN at 1 a loose body in a sun's visit
//      pulled half out is drawn where it was; with SUN forced to 52 the blended one (no world let loose) moves.
//  22. THE MAP'S SUNS ARE THERE TO CLICK: in the drift, every sun drawn on the screen is named where it is drawn (bodyUnder
//      reads the old reach in the galaxy's numbers, not the frame's STARS times longer depths).
//  23. A HOLE BEHIND YOU HIDES NOTHING: near the galaxy's giant hole with it behind the camera, or just past side-on, every sun
//      where its disc was last seen is still named there (CYCLICAL's dive check found it: the old disc swallowed the click).
//  24. ... AND LEAVES NO MARK: that same view is the same picture whichever way the camera looked before (the bloom kept off the old disc).
// Plants (`--plant <name>`, each must fail a claim): light (light and fade by the stretched distance: 2), zoom (the pull-back
// not STARS longer: 4), pair (setGalaxyCamera leaves the place in galaxy numbers: 10), dots (every handed dot a point of the galaxy, none with its sun: 9), free (the added bodies left out of the frame: 11), attend (no visit, no system's ruler: 12, 13, 15), drift (the drift's flight left in the galaxy's numbers: 12), follow (fated's follow put in the ruler's numbers raw: 14), helper (inFrameOf hands back the point raw: 17), rush (RUSH flown in an attended system's numbers: 18), band (a loose body put in the gulf at once past 1.5 reaches: 19), loose (only the ruler's sun takes a loose body in: 19), share (two systems' pulls added up, not shared out: 19), rail (FATED's rail projected raw: 17), roll (the roll by the zoom in the system's ruler: 16), keys (the keys measured in the camera's own numbers: 8), heart (the heart's flight left in the system's ruler: 7), flight (a flight in timed by the system's numbers, not the galaxy's: 3), frame (the galaxy's ruler drawn with no frame,
// the systems STARS times too big: 1), gate (the gear read outside OMEGA: 6), sun (the spread by STARS alone: 20), widen (the blended loose bodies left unwidened: 21), pick (the old reach read in the frame's depths: 22), behind (the hole behind you hides: 23), side (only its depth asked: 23, side-on), mark (the bloom kept off its old disc: 24).
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const REPO = process.cwd();
const PLANT = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : '';
let lib = path.join(REPO, 'app', 'lib');
if (PLANT) {
  const copy = path.join(REPO, 'Temp', 'stretch-plant-src');
  fs.rmSync(copy, { recursive: true, force: true });
  fs.cpSync(path.join(REPO, 'app', 'lib'), path.join(copy, 'lib'), { recursive: true });
  const f = path.join(copy, 'lib', 'backdrops', 'starfieldplus', 'sim.ts');
  let t = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const swap = (a, b) => { if (t.split(a).length !== 2) throw new Error('plant anchor: ' + a); t = t.replace(a, () => b); };
  const swapIn = (file, a, b) => {
    const p = path.join(copy, 'lib', 'backdrops', file);
    const u = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
    if (u.split(a).length !== 2) throw new Error('plant anchor: ' + a);
    fs.writeFileSync(p, u.replace(a, () => b));
  };
  if (PLANT === 'light') swap('    const gd = depth / gearG;', '    const gd = depth;');
  else if (PLANT === 'zoom') swap('((state.rushing ? PULL_FAR_RUSH : farthest) * g) /', '((state.rushing ? PULL_FAR_RUSH : farthest) * 1) /');
  else if (PLANT === 'flight') swap(' / (same ? 1 : state.ruler.g);', ';');
  else if (PLANT === 'frame') swap(': rulerSun >= 0 ? { ...rulerAt(state, rulerSun) } : { x: gcam.x, y: gcam.y, z: gcam.z };', ': rulerSun >= 0 ? { ...rulerAt(state, rulerSun) } : null;');
  else if (PLANT === 'heart') swap('  syncRuler(state, undefined, -1);\n  const visit = state.visit as Visit;', '  const visit = state.visit as Visit;');
  else if (PLANT === 'keys') swap('  if (state.ruler.of >= 0) {\n    const f = rulerAt(state, state.ruler.of);\n    const g = state.ruler.g;', '  if (false) {\n    const f = rulerAt(state, state.ruler.of);\n    const g = state.ruler.g;');
  else if (PLANT === 'dots') swap('      if (j >= 0 && j < state.systems.length) {', '      if (j >= 0 && j < 0) {');
  else if (PLANT === 'pair') swap('  c.x = f.x + (x - f.x) * ruler.g;', '  c.x = x;');
  else if (PLANT === 'free') swap('    if (rf !== null) freeInFrame(', '    if (rf !== null && gearG < 0) freeInFrame(');
  else if (PLANT === 'attend') swap('    return k >= 0 && k < state.systems.length && !state.rushing ? k : -1;', '    return k >= 0 && k < 0 && !state.rushing ? k : -1;'); // (anchor restated 2026-12-19: the rush rule joined the line)
  else if (PLANT === 'drift') swap('    if (state.ruler.of >= 0) setGalaxyCamera(state, { x: state.camera.x, y: state.camera.y, z: state.camera.z });', '');
  else if (PLANT === 'follow') swapIn('cyclical/fated-hookup.ts', '  setGalaxyCamera(galaxy, { x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.pitch });', '  Object.assign(galaxy.camera, { x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.pitch });');
  else if (PLANT === 'roll') swap(' : outOf(state, visit, visit.shown, zoomMost(state, visit, values));', ' : outwards(visit.shown, ZOOM_SYSTEM, zoomMost(state, visit, values));');
  else if (PLANT === 'helper') swap('  if (gearG === 1) return out;\n  shiftInFrame(', '  if (gearG !== 0) return out;\n  shiftInFrame(');
  else if (PLANT === 'rail') swapIn('cyclical/fated-hookup.ts', 'heldRail(live, fatedSky(galaxy), 96, true)', 'heldRail(live, fatedSky(galaxy), 96)');
  else if (PLANT === 'rush') swap(' && !state.rushing ? k : -1;', ' ? k : -1;');
  else if (PLANT === 'band') swap('    const t = (1 - u * u * (3 - 2 * u)) * (1 - v * v * (3 - 2 * v));', '    const t = (u <= 0 ? 1 : 0) * (1 - v * v * (3 - 2 * v));');
  else if (PLANT === 'loose') swap('    const u = (Math.max(looseOver[n], LOOSE_IN)', '    if (n !== rulerSun) continue;\n    const u = (Math.max(looseOver[n], LOOSE_IN)');
  else if (PLANT === 'share') swap('  const by = sum > 1 ? 1 / sum : 1;', '  const by = 1;');
  else if (PLANT === 'sun') swap('(state.features.omega === true ? RATIOS.STARS * RATIOS.SUN : 1)', '(state.features.omega === true ? RATIOS.STARS : 1)');
  else if (PLANT === 'widen') swap('    if (sunIn(state) !== 1) widenFree(state, n, b, looseAt);\n', '');
  else if (PLANT === 'pick') swap('  const far = NEAR_FAR * state.span * (state.ruler.of >= 0 ? state.ruler.g : starsOf(state));', '  const far = NEAR_FAR * state.span;');
  else if (PLANT === 'behind') swap('s.kind[n] >= 3 && !notInFront(n) && s.depth[n] < depth', 's.kind[n] >= 3 && s.depth[n] < depth');
  else if (PLANT === 'side') swap('s.kind[n] >= 3 && !notInFront(n) && s.depth[n] < depth', 's.kind[n] >= 3 && s.depth[n] > 0 && s.depth[n] < depth');
  else if (PLANT === 'mark') swap('s.kind[n] !== 0 && !notInFront(n) && (s.rad', 's.kind[n] !== 0 && (s.rad');
  else if (PLANT === 'gate') swap('(state.features.omega === true ? RATIOS.STARS * RATIOS.SUN : 1)', '(RATIOS.STARS * RATIOS.SUN)');
  else throw new Error('no plant ' + PLANT);
  fs.writeFileSync(f, t);
  lib = path.join(copy, 'lib');
}
const OUT_DIR = path.join(REPO, 'Temp', PLANT ? 'stretch-plant-out' : 'stretch-out');
fs.rmSync(OUT_DIR, { recursive: true, force: true });
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'),
  ...['starfieldplus/sim.ts', 'starfieldplus/def.ts', 'knobs.ts', 'engine.ts', 'cyclical/structure.ts', 'cyclical/places.ts', 'cyclical/edit-live.ts', 'cyclical/fated-hookup.ts', 'cyclical/crash-go.ts'].map((f) => path.join(lib, 'backdrops', f)),
  '--outDir', OUT_DIR, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict', '--jsx', 'react-jsx'], { stdio: 'inherit' });
const at = (f) => require(path.join(OUT_DIR, 'backdrops', f));
const ST = at('starfieldplus/sim.js');
const SR = at('starfieldplus/stretch.js');
const D = at('starfieldplus/def.js');
const K = at('knobs.js');
const E = at('engine.js');
const SC = at('cyclical/structure.js');
const P = at('cyclical/places.js');
const UV = at('starfieldplus/universe.js');
const GR = at('starfieldplus/grand.js');

// (SCALE-STRETCH 17.1: this is the proof of the STARS gear, with a system as wide against its bodies as it always was. SUN and MOONS, on since 2026-12-19,
// are put to 1 for it; what they do together with STARS is claims 20 and 21, and SUN's own proof is check-omega-true-sun.cjs.)
SR.trueSun(false);
SR.trueMoons(false);

const [W, H] = [480, 270];
const V = K.parseValues(D.STARFIELD_PLUS_DEF, {});
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(60 + ((n * 97) % 180), 60 + ((n * 57) % 180), 60 + ((n * 151) % 180))]));
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const engine = ST.starfieldplusEngine;
const fails = [];
const ok = (yes, what) => {
  if (!yes) fails.push(what);
  console.log(`  ${yes ? 'ok  ' : 'FAIL'} ${what}`);
};

// A visit to the first sun with three worlds, arrived (`out`: then pulled right back), with the gear as given.
const visit = (gear, omega, kind) => {
  SR.gearStars(gear);
  const state = ST.newStars(W, H, { atlas: null, features: { omega, terrain: false, skySound: false } });
  let k = 0;
  while (k < state.systems.length && state.systems[k].planets.length < 3) k += 1;
  ST.goTo(state, k, V);
  for (let n = 0; n < 1500 && state.visit.arrive < 1; n += 1) engine.step(state, V, env, 1 / 60);
  for (let n = 0; n < 60; n += 1) engine.step(state, V, env, 1 / 60);
  if (kind === 'out') {
    const z = ST.zoomMost(state, state.visit, V);
    Object.assign(state.visit, { zoom: z, shown: z, swing: 0 });
    for (let n = 0; n < 240; n += 1) engine.step(state, V, env, 1 / 60);
  }
  return { state, k };
};
const draw = (state, k) => {
  const pixels = new Uint32Array(W * H);
  engine.render(state, V, pixels, palette, env);
  const picks = Array.from({ length: state.systems[k].planets.length }, (_, p) => [state.pickX[p], state.pickY[p], state.pickR[p]]);
  return { pixels, far: ST.farStarsDrawn().map(([fk, x, y]) => [fk, x, y]), sun: [state.lastX[k], state.lastY[k]], picks };
};
const changed = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
  return n;
};
const sunAt = (state, k) => {
  const sys = state.systems[k];
  return [sys.x + state.sb.off[k * 3] + state.visit.ox, sys.y + state.sb.off[k * 3 + 1] + state.visit.oy, sys.z + state.sb.off[k * 3 + 2] + state.visit.oz];
};
const off = (state, k) => {
  const [x, y, z] = sunAt(state, k);
  return Math.hypot(state.camera.x - x, state.camera.y - y, state.camera.z - z);
};
const G = SR.STARS_TRUE;

// 1 + 2. The switch: the same moment drawn from the system's ruler and from the galaxy's.
for (const kind of ['sun', 'out']) {
  const { state, k } = visit(true, true, kind);
  const inSystem = draw(state, k);
  const rulerWas = state.ruler.of;
  ST.syncRuler(state, undefined, -1);
  const inGalaxy = draw(state, k);
  // (Both not drawn as a body, pulled right back: nothing moved.)
  const bothOff = Number.isNaN(inSystem.sun[0]) && Number.isNaN(inGalaxy.sun[0]);
  const moved = bothOff ? 0 : Math.hypot(inSystem.sun[0] - inGalaxy.sun[0], inSystem.sun[1] - inGalaxy.sun[1]);
  const cells = changed(inSystem.pixels, inGalaxy.pixels);
  ok(rulerWas === k && state.ruler.of === -1 && moved < 0.1 && cells <= 25, `1. THE SWITCH (${kind}): ruler ${rulerWas} to ${state.ruler.of}, the sun moved ${moved.toFixed(4)} cells, ${cells} cells differ of ${W * H}`);
  const farSys = new Set(inSystem.far.map(([fk]) => fk)), farGal = new Set(inGalaxy.far.map(([fk]) => fk));
  const lost = [...farGal].filter((fk) => !farSys.has(fk)).length;
  ok((kind === 'sun' || farGal.size >= 10) && lost === 0, `2. LIGHT BY TRUE DISTANCE (${kind}): far suns ${farSys.size} in the system's ruler, ${farGal.size} in the galaxy's, ${lost} lost`);
}

// 3 + 5. Arrived at a sun: its worlds as with the gear off; the other suns far.
{
  const on = visit(true, true, 'sun');
  const a = draw(on.state, on.k);
  const offGear = visit(false, true, 'sun');
  const b = draw(offGear.state, offGear.k);
  let most = 0;
  for (let p = 0; p < a.picks.length; p += 1) {
    const [x1, y1, r1] = a.picks[p], [x2, y2, r2] = b.picks[p];
    if (Number.isNaN(x1) !== Number.isNaN(x2)) most = Infinity;
    else if (!Number.isNaN(x1)) most = Math.max(most, Math.hypot(x1 - x2, y1 - y2), Math.abs(r1 - r2));
  }
  const sunMoved = Math.hypot(a.sun[0] - b.sun[0], a.sun[1] - b.sun[1]);
  ok(most < 0.1 && sunMoved < 0.1, `3. THE SYSTEM KEEPS TODAY'S LOOK: its worlds off by ${most.toFixed(4)} cells at most, its sun ${sunMoved.toFixed(4)}`);
  // (Near enough to be a body: with the gear on none but the visited sun is; off, at least one other is.)
  const shown = (st, kk) => Array.from(st.lastX).flatMap((x, n) => (n !== kk && !Number.isNaN(x) ? [n] : []));
  const bodiesOn = shown(on.state, on.k), bodiesOff = new Set(shown(offGear.state, offGear.k));
  const extra = bodiesOn.filter((n) => !bodiesOff.has(n)).length;
  ok(bodiesOn.length >= 1 && extra === 0, `5. THE GULF: other suns shown as bodies ${bodiesOn.length} (gear off: ${bodiesOff.size}), ${extra} not shown with the gear off`);
}

// 4. Pulled right back: the galaxy camera as far from the sun as the camera with the gear off.
{
  const on = visit(true, true, 'out');
  const offGear = visit(false, true, 'out');
  const galaxyOff = off(on.state, on.k) / G, plainOff = off(offGear.state, offGear.k);
  const farOn = new Set(draw(on.state, on.k).far.map(([fk]) => fk)), farOff = new Set(draw(offGear.state, offGear.k).far.map(([fk]) => fk));
  const odd = [...farOn].filter((fk) => !farOff.has(fk)).length + [...farOff].filter((fk) => !farOn.has(fk)).length;
  ok(farOff.size >= 10 && odd === 0, `2. LIGHT BY TRUE DISTANCE (out): far suns ${farOn.size} with the gear on, ${farOff.size} off, ${odd} in one and not the other`);
  ok(Math.abs(galaxyOff / plainOff - 1) < 0.02, `4. THE PULL-BACK: the galaxy camera ${galaxyOff.toFixed(2)} from the sun, the gear off ${plainOff.toFixed(2)}`);
}

// 6. STARFIELDPLUS: OMEGA off, the gear on and off draw the same.
for (const kind of ['sun', 'out']) {
  const a = visit(true, false, kind), b = visit(false, false, kind);
  const cells = changed(draw(a.state, a.k).pixels, draw(b.state, b.k).pixels);
  ok(cells === 0 && a.state.ruler.of === -1, `6. STARFIELDPLUS (${kind}): ${cells} cells differ with the gear on, the ruler ${a.state.ruler.of}`);
}
// 7. The heart's flight.
{
  const fly = (gear) => {
    SR.gearStars(gear);
    const home = SC.homeBuilt(P.HOME_HEART);
    const state = ST.newStars(W, H, { systems: home.systems, holes: home.holes, span: home.span, portrait: home.portrait, atlas: null, features: { omega: true, terrain: false, skySound: false } });
    if (!state.holes.some((hole) => hole.giant === true)) return null;
    for (let n = 0; n < 30; n += 1) engine.step(state, V, env, 1 / 60);
    ST.goToHeart(state, home.structure.court[0], V);
    const path = [];
    for (let n = 0; n < 1500 && state.visit.arrive < 1; n += 1) {
      engine.step(state, V, env, 1 / 60);
      path.push([state.camera.x, state.camera.y, state.camera.z, state.ruler.of]);
    }
    return path;
  };
  const off = fly(false), on = fly(true);
  if (off === null) ok(false, "7. THE HEART: this galaxy has a heart to visit");
  else {
    let most = 0, ruler = -1;
    const span = Math.max(1, ...off.map(([x, y, z]) => Math.hypot(x - off[0][0], y - off[0][1], z - off[0][2])));
    for (let n = 0; n < Math.min(on.length, off.length); n += 1) {
      most = Math.max(most, Math.hypot(on[n][0] - off[n][0], on[n][1] - off[n][1], on[n][2] - off[n][2]) / span);
      ruler = Math.max(ruler, on[n][3]);
    }
    ok(on.length === off.length && most < 1e-6 && ruler === -1, `7. THE HEART: arrived in ${on.length} frames (gear off ${off.length}), the camera off by ${most.toExponential(1)} of the way at most, ruler ${ruler}`);
  }
}
// 8. The keys.
{
  const picks = (gear) => {
    const got = [];
    for (const key of ['nearest', 'next']) {
      const copy = visit(gear, true, 'out').state;
      ST.actOn(copy, key, V, env);
      got.push(copy.visit?.system ?? -1);
    }
    return got;
  };
  const off = picks(false), on = picks(true);
  ok(off.every((k) => k >= 0) && on.join() === off.join(), `8. THE KEYS: NEAREST and NEXT pick ${on.join(', ')} with the gear on, ${off.join(', ')} off`);
}
// 9. The handed dots.
{
  const one = (state, at, system) => ({ count: 1, x: [at[0]], y: [at[1]], z: [at[2]], tone: [0.3], light: [1], system: [system] });
  // The cells a dot adds to the picture, and where (their middle).
  const dotCell = (state, k, dots) => {
    state.dots = null;
    const bare = draw(state, k).pixels;
    state.dots = dots;
    const withDot = draw(state, k).pixels;
    state.dots = null;
    let n = 0, sx = 0, sy = 0;
    for (let i = 0; i < bare.length; i += 1) if (bare[i] !== withDot[i]) [n, sx, sy] = [n + 1, sx + (i % W) + 0.5, sy + Math.floor(i / W) + 0.5];
    return n === 0 ? null : [sx / n, sy / n];
  };
  const on = visit(true, true, 'sun'), offGear = visit(false, true, 'sun');
  const k = on.k;
  const planetAt = (state) => {
    const [x, y, z] = sunAt(state, k);
    const r = state.systems[k].reach * 0.35;
    return [x + r, y + r * 0.2, z - r * 0.5];
  };
  const homeOn = dotCell(on.state, k, one(on.state, planetAt(on.state), k));
  const homeOff = dotCell(offGear.state, k, one(offGear.state, planetAt(offGear.state), k));
  const homeMoved = homeOn === null || homeOff === null ? Infinity : Math.hypot(homeOn[0] - homeOff[0], homeOn[1] - homeOff[1]);
  // Another sun drawn on the screen (STARS times as far: a small body), not at its edge, and a dot a fifth of its reach out from it.
  draw(on.state, k);
  const far = Array.from(on.state.lastX).flatMap((x, j) => (j !== k && x > 8 && x < W - 8 && on.state.lastY[j] > 8 && on.state.lastY[j] < H - 8 ? [[j, x, on.state.lastY[j]]] : []));
  let worst = far.length === 0 ? Infinity : 0, tried = 0;
  for (const [j, fx, fy] of far.slice(0, 4)) {
    const s = on.state.systems[j];
    const r = s.reach * 0.2;
    const sun = [s.x + on.state.sb.off[j * 3], s.y + on.state.sb.off[j * 3 + 1], s.z + on.state.sb.off[j * 3 + 2]];
    const cell = dotCell(on.state, k, one(on.state, [sun[0] + r, sun[1] - r * 0.4, sun[2] + r * 0.7], j));
    tried += 1;
    worst = Math.max(worst, cell === null ? Infinity : Math.hypot(cell[0] - fx, cell[1] - fy));
  }
  ok(homeMoved < 0.01 && worst < 1.5, `9. THE HANDED DOTS: round the visited sun ${homeMoved.toFixed(3)} cells from the gear-off cell; round ${tried} other suns at most ${worst.toFixed(2)} cells from their sun`);
}
// 10. The galaxy camera pair.
{
  const on = visit(true, true, 'out'), offGear = visit(false, true, 'out');
  const g = ST.galaxyCameraOf(on.state);
  const fromSun = (cam, state, k) => {
    const s = state.systems[k];
    return Math.hypot(cam.x - (s.x + state.sb.off[k * 3]), cam.y - (s.y + state.sb.off[k * 3 + 1]), cam.z - (s.z + state.sb.off[k * 3 + 2]));
  };
  const farOn = fromSun(g, on.state, on.k), farOff = fromSun(offGear.state.camera, offGear.state, offGear.k);
  const was = { ...on.state.camera };
  ST.setGalaxyCamera(on.state, g);
  const back = Math.max(Math.abs(on.state.camera.x - was.x), Math.abs(on.state.camera.y - was.y), Math.abs(on.state.camera.z - was.z));
  ST.setGalaxyCamera(on.state, { ...g, x: g.x + 1 });
  const step = on.state.camera.x - was.x;
  ST.setGalaxyCamera(on.state, g);
  const o = offGear.state.camera, og = ST.galaxyCameraOf(offGear.state);
  const same = og !== o && og.x === o.x && og.y === o.y && og.z === o.z && og.fx === o.fx;
  ST.setGalaxyCamera(offGear.state, { x: o.x + 1, y: o.y, z: o.z });
  const offStep = offGear.state.camera.x - og.x;
  ok(on.state.ruler.of === on.k && Math.abs(farOn / farOff - 1) < 0.02 && back < 1e-9 && Math.abs(step - G) < 1e-6 && same && Math.abs(offStep - 1) < 1e-12,
    `10. THE PAIR: the galaxy camera ${farOn.toFixed(1)} from the sun (gear off ${farOff.toFixed(1)}), back to ${back.toExponential(1)}, one galaxy unit is ${step.toFixed(3)} in the ruler; gear off a copy (${same}), one unit ${offStep.toFixed(3)}`);
}
// 11. The added bodies.
{
  const PW = at('starfieldplus/powers.js');
  // The cells a loose planet adds to the picture, and where (their middle).
  const bodyCell = (state, k, place, of) => {
    const bare = draw(state, k).pixels;
    const b = PW.addFree(state.sb, PW.PLANET, { x: place[0], y: place[1], z: place[2] }, { x: 0, y: 0, z: 0 }, 1e-6, 0.3, 0.4, 0);
    if (of !== undefined) b.of = of;
    const withBody = draw(state, k).pixels;
    state.sb.free.splice(state.sb.free.indexOf(b), 1);
    let n = 0, sx = 0, sy = 0;
    for (let i = 0; i < bare.length; i += 1) if (bare[i] !== withBody[i]) [n, sx, sy] = [n + 1, sx + (i % W) + 0.5, sy + Math.floor(i / W) + 0.5];
    return n === 0 ? null : [sx / n, sy / n];
  };
  const on = visit(true, true, 'sun'), offGear = visit(false, true, 'sun');
  const k = on.k;
  const near = (state) => {
    const [x, y, z] = sunAt(state, k);
    const r = state.systems[k].reach * 0.35;
    return [x + r, y + r * 0.2, z - r * 0.5];
  };
  const homeOn = bodyCell(on.state, k, near(on.state)), homeOff = bodyCell(offGear.state, k, near(offGear.state));
  const homeMoved = homeOn === null || homeOff === null ? Infinity : Math.hypot(homeOn[0] - homeOff[0], homeOn[1] - homeOff[1]);
  draw(on.state, k);
  const far = Array.from(on.state.lastX).flatMap((x, j) => (j !== k && x > 8 && x < W - 8 && on.state.lastY[j] > 8 && on.state.lastY[j] < H - 8 ? [[j, x, on.state.lastY[j]]] : []));
  let worst = far.length === 0 ? Infinity : 0, tried = 0;
  for (const [j, fx, fy] of far.slice(0, 4)) {
    const s = on.state.systems[j];
    const r = s.reach * 0.2;
    const sun = [s.x + on.state.sb.off[j * 3], s.y + on.state.sb.off[j * 3 + 1], s.z + on.state.sb.off[j * 3 + 2]];
    const cell = bodyCell(on.state, k, [sun[0] + r, sun[1] - r * 0.4, sun[2] + r * 0.7], j * 16);
    tried += 1;
    worst = Math.max(worst, cell === null ? Infinity : Math.hypot(cell[0] - fx, cell[1] - fy));
  }
  // In the open: a point in view of the galaxy camera 2 reaches (and 2) or more from every sun (the gulf, by the galaxy's
  // numbers: suns are only a few reaches apart there, so it is looked for along the view), drawn where that camera sees it.
  let open = Infinity;
  const gulf = (p) => on.state.systems.every((q, n) => Math.hypot(p[0] - q.x - on.state.sb.off[n * 3], p[1] - q.y - on.state.sb.off[n * 3 + 1], p[2] - q.z - on.state.sb.off[n * 3 + 2]) > q.reach * 2 + 2.5);
  if (far.length > 0) {
    const [j] = far[0];
    const s = on.state.systems[j];
    const gc = ST.galaxyCameraOf(on.state);
    let mid = null;
    for (let d = 40; d <= 600 && mid === null; d += 20) for (let a = -0.5; a <= 0.5 && mid === null; a += 0.125) for (let e = -0.25; e <= 0.25 && mid === null; e += 0.125) {
      const p = [gc.x + d * (gc.fx + a * gc.rx + e * gc.ux), gc.y + d * (gc.fy + a * gc.ry + e * gc.uy), gc.z + d * (gc.fz + a * gc.rz + e * gc.uz)];
      if (gulf(p)) mid = p;
    }
    if (mid === null) throw new Error('11: no gulf in view');
    const cell = bodyCell(on.state, k, mid);
    const where = { sx: 0, sy: 0, depth: 0 };
    at('starfieldplus/universe.js').project(ST.galaxyCameraOf(on.state), mid[0], mid[1], mid[2], W, H, where);
    // (Drawn STARS times smaller there: a cell at most, so its middle is within one of the point.)
    open = cell === null ? (where.depth > 0 && (where.sx < 0 || where.sx >= W || where.sy < 0 || where.sy >= H) ? 0 : Infinity) : Math.hypot(cell[0] - where.sx, cell[1] - where.sy);
  }
  ok(homeMoved < 0.01 && worst < 1.5 && open < 1.5, `11. THE ADDED BODIES: in the visited system ${homeMoved.toFixed(3)} cells from the gear-off cell; let loose from ${tried} other suns at most ${worst.toFixed(2)} cells from their sun; in the open ${open.toFixed(2)} cells from the galaxy's point`);
}
const PW = at('starfieldplus/powers.js');
const U = at('starfieldplus/universe.js');
// A drift in OMEGA, stepped `n` frames, with the gear as given.
const drift = (gear, n = 120) => {
  SR.gearStars(gear);
  const state = ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
  for (let i = 0; i < n; i += 1) engine.step(state, V, env, 1 / 60);
  return state;
};
// The system nearest the camera (galaxy numbers), with three worlds.
const nearestSystem = (state) => {
  const c = ST.galaxyCameraOf(state);
  let best = -1, bd = Infinity;
  state.systems.forEach((s, j) => {
    const d = Math.hypot(s.x + state.sb.off[j * 3] - c.x, s.y + state.sb.off[j * 3 + 1] - c.y, s.z + state.sb.off[j * 3 + 2] - c.z);
    if (s.planets.length >= 3 && d < bd) [best, bd] = [j, d];
  });
  return best;
};
// 12. Attended.
{
  // (The gear is one switch for every sky: the gear-on pair first, then the gear-off pair.)
  const a = drift(true), b = drift(true);
  const k = nearestSystem(a);
  const before = draw(a, k).pixels;
  ST.attendTo(a, k);
  const after = draw(a, k).pixels;
  const switched = changed(before, after);
  const ruled = a.ruler.of;
  for (let i = 0; i < 30; i += 1) [a, b].forEach((st) => engine.step(st, V, env, 1 / 60));
  const ga = ST.galaxyCameraOf(a), gb = ST.galaxyCameraOf(b);
  const flown = Math.hypot(ga.x - gb.x, ga.y - gb.y, ga.z - gb.z);
  const later = changed(draw(a, k).pixels, draw(b, k).pixels);
  const off1 = drift(false), off2 = drift(false);
  ST.attendTo(off1, k);
  const offRuled = off1.ruler.of;
  for (let i = 0; i < 30; i += 1) [off1, off2].forEach((st) => engine.step(st, V, env, 1 / 60));
  const offSame = changed(draw(off1, k).pixels, draw(off2, k).pixels);
  ok(ruled === k && switched <= 25 && flown < 1e-6 && later <= 25 && offRuled === -1 && offSame === 0,
    `12. ATTENDED: ruler -1 to ${ruled} (system ${k}), ${switched} cells changed; after 30 steps the galaxy camera ${flown.toExponential(1)} apart, ${later} cells differ; gear off ruler ${offRuled}, ${offSame} cells differ`);
}
// 13. Edit-live's held camera.
{
  const EL = at('cyclical/edit-live.js');
  const held = (gear) => {
    const { state, k } = visit(gear, true, 'sun');
    const [x, y, z] = sunAt(state, k);
    const r = state.systems[k].reach * 0.3;
    const f = PW.addFree(state.sb, PW.PLANET, { x: x + r, y, z }, { x: 0, y: 0, z: 0 }, 1e-9, 0.3, 0.4, 0);
    const live = { k, id: `s${k}p0`, taken: true, bound: new Map([[`s${k}p0`, f]]), hold: null };
    EL.followLive(live, state);
    ST.leaveVisit(state);
    for (let i = 0; i < 30; i += 1) {
      engine.step(state, V, env, 1 / 60);
      EL.holdCamera(live, state);
    }
    const c = state.camera;
    draw(state, k);
    return { of: state.ruler.of, k, real: Math.hypot(c.x - f.x, c.y - f.y, c.z - f.z), size: f.sr, visit: state.visit };
  };
  const on = held(true), offGear = held(false);
  ok(on.visit === null && on.of === on.k && Math.abs(on.real / offGear.real - 1) < 0.01 && Math.abs(on.size / offGear.size - 1) < 0.01,
    `13. EDIT-LIVE: the visit over, the ruler ${on.of} (system ${on.k}); the camera ${on.real.toFixed(3)} from the held body (gear off ${offGear.real.toFixed(3)}), drawn ${on.size.toFixed(2)} cells across (gear off ${offGear.size.toFixed(2)})`);
}
// 14. Fated's comet follow.
{
  const FH = at('cyclical/fated-hookup.js');
  const follow = (gear) => {
    const { state, k } = visit(gear, true, 'out');
    const [x, y, z] = sunAt(state, k);
    const comet = PW.addFree(state.sb, PW.PLANET, { x: x + 60, y: y + 4, z: z - 30 }, { x: 0, y: 0, z: 0 }, 1e-9, 0.1, 0.5, 0);
    FH.FATED_OF.set(state, { guided: { body: comet }, hold: null });
    const was = { ...state.camera };
    FH.fatedFollowTake(state);
    FH.fatedFollowStep(state);
    const c = state.camera;
    return { of: state.ruler.of, moved: Math.hypot(c.x - was.x, c.y - was.y, c.z - was.z) / Math.hypot(was.x - comet.x, was.y - comet.y, was.z - comet.z), following: FH.fatedFollowing(state) };
  };
  const on = follow(true), offGear = follow(false);
  ok(on.of >= 0 && on.following && on.moved < 1e-6 && offGear.moved < 1e-6,
    `14. FATED FOLLOW: in the ruler ${on.of}, the camera moved ${on.moved.toExponential(1)} of its distance (gear off ${offGear.moved.toExponential(1)})`);
}
// 15. Crash-go with its system attended.
{
  const CG = at('cyclical/crash-go.js');
  const go = (gear) => {
    const state = drift(gear);
    const k = nearestSystem(state);
    const [x, y, z] = [state.systems[k].x + state.sb.off[k * 3], state.systems[k].y + state.sb.off[k * 3 + 1], state.systems[k].z + state.sb.off[k * 3 + 2]];
    const r = state.systems[k].reach * 0.3;
    const a = PW.addFree(state.sb, PW.PLANET, { x: x + r, y: y + 0.2, z }, { x: 0, y: 0, z: 0 }, 1e-9, 0.2, 0.4, 0);
    const b = PW.addFree(state.sb, PW.PLANET, { x: x + r + 0.8, y: y - 0.2, z: z + 0.3 }, { x: 0, y: 0, z: 0 }, 1e-9, 0.2, 0.6, 0);
    const c = { key: 'c1', soon: false, weight: 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, system: k, who: [`f${a.id}`, `f${b.id}`], made: [], t: 0 };
    ST.attendTo(state, k);
    const g = CG.startGo(c, state.camera, 1, 0);
    for (let i = 0; i < 150; i += 1) {
      CG.stepGo(g, state.sb, state.systems, state.camera, 0, 1 / 60, 0, W);
      U.aimCamera(state.camera);
    }
    draw(state, k);
    const cam = state.camera;
    return { of: state.ruler.of, far: Math.hypot(cam.x - c.x, cam.y - c.y, cam.z - c.z), size: a.sr };
  };
  const on = go(true), offGear = go(false);
  ok(on.of >= 0 && Math.abs(on.far / offGear.far - 1) < 0.02 && Math.abs(on.size / offGear.size - 1) < 0.02,
    `15. CRASH-GO: in the ruler ${on.of}, the camera ${on.far.toFixed(2)} from the crash, a body ${on.size.toFixed(2)} cells across (gear off ${offGear.far.toFixed(2)}, ${offGear.size.toFixed(2)})`);
}
// 16. The roll by the galaxy: HOME (the roll needs a galaxy's portrait), through the portrait kit, which reads sim.ts from the
// planted copy when there is one.
{
  if (PLANT) process.env.SIM_SRC = path.join(REPO, 'Temp', 'stretch-plant-src', 'lib', 'backdrops', 'starfieldplus', 'sim.ts');
  const kit = require(path.join(REPO, 'Temp', 'omega-crowd', 'portrait-kit.cjs'));
  const KS = kit.of('starfieldplus', 'stretch.ts');
  const values = kit.VALUES({ orbits: 0 });
  const { world } = kit.galaxy('spiral', 1998, { home: true, tilt: 0.12 });
  const rollAt = (gear, zoomOff) => {
    KS.gearStars(gear);
    const { state, e } = kit.stateAt(world, W, H, values, 3, 0);
    const z = zoomOff * (gear ? G : 1);
    for (let i = 0; i < 40; i += 1) {
      Object.assign(state.visit, { zoom: z, shown: z, swing: 0 });
      kit.ST.starfieldplusEngine.step(state, values, e);
    }
    return state.outer.p;
  };
  KS.gearStars(false);
  const most = kit.ST.zoomMost(kit.stateAt(world, W, H, values, 3, 0).state, kit.stateAt(world, W, H, values, 3, 0).state.visit, values);
  const reachZoom = ST.ZOOM_SYSTEM * 50;
  // (Moved, section 24: at the true width the roll begins only about 50 times out from the system (0.15 at 60, 1 at the farthest, 137), so a third and two
  // thirds of its way are taken from there to the farthest, not from the system.)
  const zooms = [reachZoom, reachZoom * (most / reachZoom) ** (1 / 3), reachZoom * (most / reachZoom) ** (2 / 3)];
  let worst = 0;
  const rows = [];
  for (const z of zooms) {
    const on = rollAt(true, z), offP = rollAt(false, z);
    worst = Math.max(worst, Math.abs(on - offP));
    rows.push(`${offP.toFixed(3)}/${on.toFixed(3)}`);
  }
  // The gulf: STARS times out from the system's arrival in its ruler (the galaxy's zoom ZOOM_SYSTEM): not yet rolling.
  const gulf = rollAt(true, ST.ZOOM_SYSTEM);
  KS.gearStars(false);
  ok(worst < 1e-6 && rows.some((r) => !r.startsWith('0.000')) && gulf < 1e-9, `16. THE ROLL: off/on at the same galaxy distance ${rows.join(', ')} (worst ${worst.toExponential(1)}); STARS times out from the system ${gulf.toFixed(4)}`);
}
// 17. The shared helper.
{
  const FH = at('cyclical/fated-hookup.js');
  const FL = at('cyclical/fated-live.js');
  const U17 = at('starfieldplus/universe.js');
  const where = { sx: 0, sy: 0, depth: 0 };
  const sunPlace = (state, j) => [state.systems[j].x + state.sb.off[j * 3], state.systems[j].y + state.sb.off[j * 3 + 1], state.systems[j].z + state.sb.off[j * 3 + 2]];
  // Every sun drawn on the screen (not the ruler's own unless `own`): how many land within half a cell.
  const landed = (state, only = -1) => {
    const pixels = new Uint32Array(W * H);
    engine.render(state, V, pixels, palette, env);
    let [drawn, on] = [0, 0];
    const p = { x: 0, y: 0, z: 0 };
    state.systems.forEach((_, j) => {
      if (only >= 0 && j !== only) return;
      const [lx, ly] = [state.lastX[j], state.lastY[j]];
      if (!(lx >= 0 && lx < W && ly >= 0 && ly < H)) return;
      drawn += 1;
      const [x, y, z] = sunPlace(state, j);
      ST.inFrameOf(state, x, y, z, j, p);
      U17.project(state.camera, p.x, p.y, p.z, W, H, where);
      if (where.depth > 0 && Math.hypot(where.sx - lx, where.sy - ly) < 0.5) on += 1;
    });
    return { drawn, on };
  };
  const fine = (r) => r.drawn >= 1 && r.on >= Math.ceil(r.drawn * 0.95);
  const galaxyR = drift(true);
  const inGalaxy = landed(galaxyR);
  // (A system's ruler with the camera far from its sun, a sun's visit pulled half way out (logarithmically), so raw and framed differ: near the ruler's
  // sun, or in the galaxy's ruler, they project alike, the frame being a stretch about the eye.)
  const outVisit = visit(true, true, 'sun');
  const ruled = outVisit.state;
  const k = outVisit.k;
  {
    const z = Math.sqrt(ST.ZOOM_SYSTEM * ST.zoomMost(ruled, ruled.visit, V));
    Object.assign(ruled.visit, { zoom: z, shown: z, swing: 0 });
    for (let n = 0; n < 240; n += 1) engine.step(ruled, V, env, 1 / 60);
  }
  const inRuler = landed(ruled);
  // (The ruler's own sun: in its visit, where it is in view; its place there takes the visit's offset.)
  const sunVisit = visit(true, true, 'sun');
  const own = (() => {
    const st = sunVisit.state;
    const pixels = new Uint32Array(W * H);
    engine.render(st, V, pixels, palette, env);
    const [x, y, z] = sunAt(st, sunVisit.k);
    const p = ST.inFrameOf(st, x, y, z, sunVisit.k, { x: 0, y: 0, z: 0 });
    U17.project(st.camera, p.x, p.y, p.z, W, H, where);
    const [lx, ly] = [st.lastX[sunVisit.k], st.lastY[sunVisit.k]];
    const drawn = lx >= 0 && lx < W && ly >= 0 && ly < H && st.ruler.of === sunVisit.k ? 1 : 0;
    return { drawn, on: drawn === 1 && Math.hypot(where.sx - lx, where.sy - ly) < 0.5 ? 1 : 0 };
  })();
  // FATED's rail round a body of another system's, drawn where its system is (one point: its sun's own place).
  let j = -1;
  ruled.systems.forEach((_, n) => { if (j < 0 && n !== k && ruled.lastX[n] >= 2 && ruled.lastX[n] < W - 2 && ruled.lastY[n] >= 2 && ruled.lastY[n] < H - 2) j = n; });
  const railRail = FL.heldRail;
  const [jx, jy, jz] = sunPlace(ruled, j);
  // (2026-12-22: the rail frames its own points when asked for them as drawn, a moon's by its world: the stand-in does as it does.)
  FL.heldRail = (_live, sky, _count, drawn) => { const p = { x: jx, y: jy, z: jz }; if (drawn === true) sky.frame(p, j); return [p]; };
  FH.FATED_OF.set(ruled, { hold: { key: 'x', event: { system: j }, size: 1 } });
  const railPixels = new Uint32Array(W * H);
  FH.drawFated(ruled, railPixels, palette, W, H);
  FL.heldRail = railRail;
  FH.FATED_OF.delete(ruled);
  const lit = railPixels.findIndex((c) => c !== 0);
  const railOff = lit < 0 ? Infinity : Math.hypot((lit % W) + 0.5 - ruled.lastX[j], Math.floor(lit / W) + 0.5 - ruled.lastY[j]);
  const offR = landed(drift(false));
  SR.gearStars(false);
  ok(fine(inGalaxy) && fine(inRuler) && own.drawn === 1 && own.on === 1 && fine(offR) && railOff < 1,
    `17. THE SHARED HELPER: suns on their drawn cell in the galaxy's ruler ${inGalaxy.on}/${inGalaxy.drawn}, in system ${k}'s pulled out (ruler ${ruled.ruler.of}) ${inRuler.on}/${inRuler.drawn}, its own (a visit) ${own.on}/${own.drawn}, gear off ${offR.on}/${offR.drawn}; FATED's rail round system ${j} ${railOff.toFixed(2)} cells from its sun`);
}
// 18. RUSH while attended.
{
  const a = drift(true), b = drift(true);
  const k = nearestSystem(a);
  ST.attendTo(a, k);
  const attended = a.ruler.of;
  const RV = { ...V, mode: 'rush' };
  let rushRuler = -2;
  for (let i = 0; i < 120; i += 1) {
    [a, b].forEach((st) => engine.step(st, RV, env, 1 / 60));
    if (i === 60) rushRuler = a.ruler.of;
  }
  const ga = ST.galaxyCameraOf(a), gb = ST.galaxyCameraOf(b);
  const apart = Math.hypot(ga.x - gb.x, ga.y - gb.y, ga.z - gb.z);
  const pa = new Uint32Array(W * H), pb = new Uint32Array(W * H);
  engine.render(a, RV, pa, palette, env);
  engine.render(b, RV, pb, palette, env);
  const differ = changed(pa, pb);
  for (let i = 0; i < 3; i += 1) engine.step(a, V, env, 1 / 60);
  const after = a.ruler.of;
  ok(attended === k && rushRuler === -1 && apart < 1e-3 && differ <= 25 && after === k,
    `18. RUSH WHILE ATTENDED: ruler ${attended} (system ${k}), ${rushRuler} while rushing; the galaxy camera ${apart.toExponential(1)} from an unattended twin's, ${differ} cells differ; the rush over, ruler ${after}`);
}
// 19. A loose body.
{
  const sunVisit = visit(true, true, 'sun');
  const st = sunVisit.state, k = sunVisit.k;
  const reach = st.systems[k].reach;
  const [fx, fy, fz] = sunAt(st, k);
  const c = st.camera;
  // Mostly away from the camera, a little to the right: on the screen all the way out.
  const v = [0.98 * c.fx + 0.2 * c.rx, 0.98 * c.fy + 0.2 * c.ry, 0.98 * c.fz + 0.2 * c.rz];
  const vl = Math.hypot(...v);
  const body = PW.addFree(st.sb, PW.PLANET, { x: fx, y: fy, z: fz }, { x: 0, y: 0, z: 0 }, 1e-9, 0.3, 0.4, 0);
  const pixels = new Uint32Array(W * H);
  const biggest = (steps) => {
    let [most, last] = [0, null];
    for (let n = 0; n <= steps; n += 1) {
      const d = (1.2 + (2.1 * n) / steps) * reach + 2;
      Object.assign(body, { x: fx + (v[0] / vl) * d, y: fy + (v[1] / vl) * d, z: fz + (v[2] / vl) * d });
      engine.render(st, V, pixels, palette, env);
      const now = Number.isNaN(body.sx) ? null : [body.sx, body.sy];
      if (now !== null && last !== null) most = Math.max(most, Math.hypot(now[0] - last[0], now[1] - last[1]));
      if (now === null) most = Infinity;
      last = now;
    }
    return most;
  };
  const coarse = biggest(150), fineStep = biggest(300);
  st.sb.free.splice(st.sb.free.indexOf(body), 1);
  // The ruler's switch: a loose body beside the nearest sun drawn on the screen (this side of it), before and after the camera
  // attends that sun.
  const a = drift(true);
  engine.render(a, V, pixels, palette, env);
  const gc = ST.galaxyCameraOf(a);
  const sunOf = (n) => [a.systems[n].x + a.sb.off[n * 3], a.systems[n].y + a.sb.off[n * 3 + 1], a.systems[n].z + a.sb.off[n * 3 + 2]];
  let [j, bd] = [-1, Infinity];
  a.systems.forEach((s, n) => {
    const [x, y, z] = sunOf(n);
    const d = Math.hypot(x - gc.x, y - gc.y, z - gc.z);
    if (s.planets.length >= 3 && a.lastX[n] > 20 && a.lastX[n] < W - 20 && a.lastY[n] > 20 && a.lastY[n] < H - 20 && d < bd) [j, bd] = [n, d];
  });
  if (j < 0) throw new Error('19: no sun on the screen');
  const sj = a.systems[j];
  const [sx, sy, sz] = sunOf(j);
  const r = Math.min(sj.reach * 0.3, bd * 0.5);
  const near = { x: sx + ((gc.x - sx) / bd) * r + gc.rx * r * 0.3, y: sy + ((gc.y - sy) / bd) * r + gc.ry * r * 0.3, z: sz + ((gc.z - sz) / bd) * r + gc.rz * r * 0.3 };
  const beside = PW.addFree(a.sb, PW.PLANET, near, { x: 0, y: 0, z: 0 }, 1e-9, 0.3, 0.4, 0);
  engine.render(a, V, pixels, palette, env);
  const was = [beside.sx, beside.sy];
  ST.attendTo(a, j);
  engine.render(a, V, pixels, palette, env);
  const moved = Math.hypot(beside.sx - was[0], beside.sy - was[1]);
  // Shared: in a sun's visit pulled half out (logarithmically), between that sun and its nearest neighbour.
  const pv = visit(true, true, 'sun');
  const ps = pv.state, pk = pv.k;
  {
    const z = Math.sqrt(ST.ZOOM_SYSTEM * ST.zoomMost(ps, ps.visit, V));
    Object.assign(ps.visit, { zoom: z, shown: z, swing: 0 });
    for (let n = 0; n < 240; n += 1) engine.step(ps, V, env, 1 / 60);
  }
  const A = sunAt(ps, pk);
  const sunAtOf = (n) => [ps.systems[n].x + ps.sb.off[n * 3], ps.systems[n].y + ps.sb.off[n * 3 + 1], ps.systems[n].z + ps.sb.off[n * 3 + 2]];
  let [pj, pd] = [-1, Infinity];
  ps.systems.forEach((s, n) => {
    const [x, y, z] = sunAtOf(n);
    const d = Math.hypot(x - A[0], y - A[1], z - A[2]);
    if (n !== pk && d < pd) [pj, pd] = [n, d];
  });
  const B = sunAtOf(pj);
  const [ra, rb] = [ps.systems[pk].reach, ps.systems[pj].reach];
  // Where the two edges are equally near: (f pd - 2) / ra = ((1 - f) pd - 2) / rb.
  const f = (2 / ra + (pd - 2) / rb) / (pd / ra + pd / rb);
  const P = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f];
  const shared = PW.addFree(ps.sb, PW.PLANET, { x: P[0], y: P[1], z: P[2] }, { x: 0, y: 0, z: 0 }, 1e-9, 0.3, 0.4, 0);
  engine.render(ps, V, pixels, palette, env);
  const mid = ST.inFrameOf(ps, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2, -1, { x: 0, y: 0, z: 0 });
  const mw = { sx: 0, sy: 0, depth: 0 };
  U.project(ps.camera, mid.x, mid.y, mid.z, W, H, mw);
  const between = Number.isNaN(shared.sx) ? Infinity : Math.hypot(shared.sx - mw.sx, shared.sy - mw.sy);
  const edge = (f * pd - 2) / ra;
  SR.gearStars(false);
  ok(coarse > 0 && fineStep <= coarse * 0.6 && moved < 0.5 && between < 2 && edge < 1.5,
    `19. A LOOSE BODY: out through its system's edge, its biggest step on the screen ${coarse.toFixed(2)} cells in 150 steps, ${fineStep.toFixed(2)} in 300; beside sun ${j}, the ruler's switch (${a.ruler.of}) moved it ${moved.toFixed(3)} cells; between suns ${pk} and ${pj} (${edge.toFixed(2)} reaches from each edge), ${between.toFixed(2)} cells from the galaxy's halfway`);
}
// 20. STARS x SUN.
{
  SR.RATIOS.SUN = 52;
  let withSun;
  try {
    withSun = visit(true, true, 'sun').state.ruler.g;
  } finally {
    SR.RATIOS.SUN = 1;
  }
  const without = visit(true, true, 'sun').state.ruler.g;
  ok(withSun === G * 52 && without === G, `20. STARS x SUN: with SUN at 52 the visit's ruler at ${withSun} (${G} x 52 = ${G * 52}); SUN at 1, ${without}`);
}
// 21. The loose bodies widen with SUN.
{
  const pv = visit(true, true, 'sun');
  const ps = pv.state, pk = pv.k;
  const z = Math.sqrt(ST.ZOOM_SYSTEM * ST.zoomMost(ps, ps.visit, V));
  Object.assign(ps.visit, { zoom: z, shown: z, swing: 0 });
  for (let n = 0; n < 240; n += 1) engine.step(ps, V, env, 1 / 60);
  const [x, y, z0] = sunAt(ps, pk);
  const r = ps.systems[pk].reach * 0.5;
  const loose = PW.addFree(ps.sb, PW.PLANET, { x: x + r, y, z: z0 + r * 0.3 }, { x: 0, y: 0, z: 0 }, 1e-9, 0.3, 0.4, 0);
  const px = new Uint32Array(W * H);
  const placeAt = () => { engine.render(ps, V, px, palette, env); return [loose.sx, loose.sy]; };
  const before = placeAt();
  SR.RATIOS.SUN = 1;
  const atOne = placeAt();
  let at52;
  SR.RATIOS.SUN = 52;
  try { at52 = placeAt(); } finally { SR.RATIOS.SUN = 1; }
  const still = Math.hypot(atOne[0] - before[0], atOne[1] - before[1]);
  const moved = Number.isNaN(at52[0]) ? Infinity : Math.hypot(at52[0] - before[0], at52[1] - before[1]);
  ok(still === 0 && moved > 1, `21. THE LOOSE BODIES WIDEN WITH SUN: at SUN 1 moved ${still} cells, at SUN 52 ${moved.toFixed(2)} cells`);
}
// 22. The map's suns are there to click.
{
  const ps = ST.newStars(W, H, { atlas: null, features: { omega: true, terrain: false, skySound: false } });
  for (let n = 0; n < 600; n += 1) engine.step(ps, V, env, 1 / 60);
  engine.render(ps, V, new Uint32Array(W * H), palette, env);
  let [drawn, named] = [0, 0];
  ps.systems.forEach((_, k) => {
    const [x, y] = [ps.lastX[k], ps.lastY[k]];
    if (!(x > 3 && x < W - 3 && y > 3 && y < H - 3)) return;
    drawn += 1;
    if (ST.bodyUnder(ps, x, y)?.[0] === k) named += 1;
  });
  ok(drawn >= 10 && named === drawn, `22. THE MAP'S SUNS ARE THERE TO CLICK: ${named} of the ${drawn} drawn on the screen named where they are`);
}
// 23, 24. HOME's giant hole (THE universe has none) behind you.
for (const gear of [true, false]) {
  SR.gearStars(gear);
  // A fresh sky 16 of the hole's own radii from it (so near that it is listed whichever way you look), turned `yaw`: -90 degrees is straight at it.
  const look = (yaw) => {
    const home = SC.homeBuilt(P.HOME_HEART);
    const state = ST.newStars(W, H, { systems: home.systems, holes: home.holes, span: home.span, portrait: home.portrait, atlas: null, features: { omega: true, terrain: false, skySound: false } });
    engine.step(state, V, env, 1 / 60);
    const hole = state.holes.find((h) => h.giant === true);
    assert.ok(hole, "HOME has a giant hole to stand by");
    ST.setGalaxyCamera(state, { x: hole.x + GR.radiiOff(GR.grandRadius(hole.r), 16), y: hole.y, z: hole.z, yaw, pitch: 0 });
    UV.aimCamera(state.camera);
    const pixels = new Uint32Array(W * H);
    engine.render(state, V, pixels, palette, env);
    return { state, pixels, front: GR.grand.front, hx: GR.grand.hx, hy: GR.grand.hy, rad: state.camera.focal * Math.tan(Math.min(1.5, GR.grand.edge)) };
  };
  for (const [name, yaw] of [['behind you', Math.PI / 2], ['just past side-on', -0.03]]) {
    // `before`: the way the camera looked last, so where the hole was last seen: the middle of the screen, or far off it.
    const after = (before) => {
      const was = look(before), now = look(yaw);
      const suns = now.state.systems.flatMap((_, k) => {
        const [x, y] = [now.state.lastX[k], now.state.lastY[k]];
        if (!(x > 3 && x < W - 3 && y > 3 && y < H - 3) || Math.hypot(x - W / 2, y - H / 2) > was.rad - 1) return [];
        return [[k, ST.bodyUnder(now.state, x, y)?.[0] ?? -1]];
      });
      return { was, now, suns };
    };
    const mid = after(-Math.PI / 2), off = after(-0.06);
    const found = (a) => a.suns.filter(([, hit]) => hit >= 0).length;
    ok(mid.was.front && Math.abs(mid.was.hx - W / 2) < 2 && mid.was.rad > 20 && !mid.now.front && off.suns.length >= 3 && found(off) === off.suns.length && mid.suns.join() === off.suns.join(),
      `23. A HOLE ${name.toUpperCase()} HIDES NOTHING (gear ${gear ? 'on' : 'off'}): ${found(mid)} of the ${mid.suns.length} suns where its ${mid.was.rad.toFixed(0)}-cell disc was are named, ${found(off)} of ${off.suns.length} when it was last seen off the screen (then ${mid.was.front ? 'in front' : 'NOT IN FRONT'} at ${mid.was.hx.toFixed(0)},${mid.was.hy.toFixed(0)}, now ${mid.now.front ? 'IN FRONT' : 'not in front'})`);
    let cells = 0;
    for (let n = 0; n < W * H; n += 1) if (mid.now.pixels[n] !== off.now.pixels[n]) cells += 1;
    ok(cells === 0, `24. ... AND LEAVES NO MARK (${name}, gear ${gear ? 'on' : 'off'}): ${cells} cells differ by where it was last seen`);
  }
}
SR.gearStars(false);

assert.equal(fails.length, 0, `${fails.length} failed: ${fails.join(' | ')}`);
console.log('check-omega-stretch: STARS 211 on: the ruler switch moves nothing, light by true distance, the system as today, the pull-back reaches the galaxy, STARFIELDPLUS untouched');
