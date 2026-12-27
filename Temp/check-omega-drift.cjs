// check-omega-drift (LIFE-LAYER.md §15.1: "Left alone for a while, the view drifts slowly toward the brightest-breathing system
// and stops there. It never pulls, and any touch ends it. With reduced motion set, there is no drift"; the coordinator's (b):
// a pan at GALAXY scale, no flight, no zoom; STARFIELD's conditions, 2026-12-13: none while M1's `behind` or a drag, the yaw
// continuous, the road keeping the sun on its cell, no turn near M1's 2.4 degrees a frame).
// How: dive.ts compiled here, never shipped; into HOME by the wheel at a moment its dot is free, the pointer then left still
// in the middle. Each frame, what the drift itself turned the orbit is the frame's turn less the view's own (`drift.self`).
//   1. the first 30 s alone it turns nothing (the view turns by itself, as ever);
//   2. then it turns the orbit to put the brightest breathing system (not the one visited) straight behind the sun visited,
//      gets there, and stops: the system is drawn on the sun's line, and the orbit holds there 10 s;
//   3. it never pulls: the sun visited, the pitch, the zoom and the sun's place on the screen are as they were;
//   4. no jump: the orbit turns at most DRIFT.most degrees a second, and the camera's facing at most TURN degrees a frame;
//   5. a touch ends it at once: the pointer moved, a press, a key (a timer's home or SANDBOX word is not one);
//   6. none with reduced motion, nor while M1 eases the view on (`behind`), nor in a drag, nor outside HOME, nor at SYSTEM scale.
// Plants: Temp/cyclical/mutate-omega-drift.cjs, which runs this with `--out <a planted copy of the compiled code>`.
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const REPO = process.cwd();
const at = process.argv.indexOf('--out');
const OUT_DIR = at > 0 ? path.resolve(process.argv[at + 1]) : path.join(REPO, 'Temp', 'drift-out');
if (at < 0) {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  const lib = path.join(REPO, 'app', 'lib');
  execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'),
    ...['cyclical/dive.ts', 'cyclical/def.ts', 'cyclical/looks.ts', 'starfieldplus/def.ts', 'knobs.ts', 'engine.ts'].map((f) => path.join(lib, 'backdrops', f)),
    '--outDir', OUT_DIR, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { stdio: 'inherit' });
}
const OUT = path.join(OUT_DIR, 'backdrops');
const O = require(OUT + '/cyclical/dive.js'), S = require(OUT + '/cyclical/sim.js'), C = require(OUT + '/cyclical/cycle.js'), K = require(OUT + '/knobs.js');
const G = require(OUT + '/cyclical/galaxies.js'), HA = require(OUT + '/cyclical/home-arrival.js'), E = require(OUT + '/engine.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
const { OMEGA_DEFAULT } = require(OUT + '/cyclical/looks.js');
S.AUTO.on = false;

const [W, H] = [240, 135];
const DEG = Math.PI / 180;
const TURN = 2.4;
const D = HA.DRIFT;
let t = 0;
S.CYCLICAL_CLOCK.now = () => t;
S.CYCLICAL_CLOCK.perf = () => t;
require(OUT + '/cyclical/aim-path.js').AIM_CLOCK.now = () => t;
require(OUT + '/starfieldplus/grand.js').CARE.now = () => t;
const v = K.parseValues(CYCLICAL_DEF, { ...OMEGA_DEFAULT, cell: 6 });
let seed = 4242;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};
// A moment HOME's dot is there to roll into (at some it is inside another).
function homeDot(ms) {
  t = ms;
  const env = { w: W, h: H, pointer: null, solids: [], random, ground: 0 };
  const st = O.omegaEngine.init(env, v);
  O.omegaEngine.step(st, v, env);
  const { matter } = st.cosmos.cycle;
  for (let i = 0; i < matter.n; i += 1) if (st.cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(st.cosmos.u, st.cosmos.n, matter, i) === G.HOME_SEED) return i;
  return -1;
}
let T0 = -1, DOT = -1;
for (let n = 1086; n < 1130 && T0 < 0; n += 1) {
  for (const share of [0.3, 0.4, 0.5]) {
    const ms = C.CYCLE_EPOCH + (n + share) * 600000;
    const d = homeDot(ms);
    if (d >= 0) [T0, DOT] = [ms, d];
    if (d >= 0) break;
  }
}
assert.ok(T0 > 0, 'a moment HOME is free to roll into');
t = T0;
const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random, ground: 0 };
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
palette.white = E.pixel(255, 255, 255);
const e = O.omegaEngine, s = e.init(env, v), px = new Uint32Array(W * H);
require(OUT + '/cyclical/darkmatter.js').pourOf(s.cosmos.cycle, 1e9);
const raw = () => {
  t += 1000 / 60;
  e.step(s, v, env);
  e.render(s, v, px, palette, env);
};
const there = S.dotAt(s.cosmos, DOT, env);
[env.pointer.x, env.pointer.y] = [Math.min(W - 1, Math.max(0, there.x)), Math.min(H - 1, Math.max(0, there.y))];
for (let j = 0; j < 6; j += 1) raw();
for (let k = 0; k < 90 && s.rung !== 'galaxy'; k += 1) {
  e.action(s, 'wheel-in', v, env);
  for (let j = 0; j < 7 && s.rung !== 'galaxy'; j += 1) raw();
}
assert.equal(s.rung, 'galaxy', 'rolled into a galaxy');
assert.equal(s.seed, G.HOME_SEED, 'the galaxy is HOME');
[env.pointer.x, env.pointer.y] = [W / 2, H / 2];
const g = s.galaxy;
// Arrived, and M1 done easing the view on (a step inside first: the dive's last step ends out of it).
raw();
for (let j = 0; j < 60 * 20 && (g.visit === null || g.visit.arrive < 1 || g.visit.behind === true); j += 1) raw();
// (And out again to where the way in used to leave one, 315 of the sun's own lengths off: how near one stands as the galaxy takes over is the wheel's affair, and two rolls nearer the sun swings half as far again on
// its cell as the view turns by itself, with EVEN WHEEL and without. Counted from there.)
for (let k = 0; k < 12 && g.visit !== null && g.visit.zoom < 300; k += 1) {
  e.action(s, 'wheel-out', v, env);
  for (let j = 0; j < 60; j += 1) raw();
  s.drift.alone = 0;
}
assert.ok(g.visit !== null && g.visit.arrive >= 1 && O.scaleOf(s) === 1, `arrived at GALAXY scale (scale ${O.scaleOf(s)})`);

let passed = 0;
const fails = [];
const ok = (cond, what) => (cond ? (passed += 1) : fails.push(what));

const sunOf = (k) => ({ x: g.systems[k].x + g.sb.off[k * 3], y: g.systems[k].y + g.sb.off[k * 3 + 1], z: g.systems[k].z + g.sb.off[k * 3 + 2] });
const onScreen = (p) => {
  const c = g.camera;
  const [dx, dy, dz] = [p.x - c.x, p.y - c.y, p.z - c.z];
  const ahead = dx * c.fx + dy * c.fy + dz * c.fz;
  return ahead <= 0 ? null : { x: W / 2 + ((dx * c.rx + dy * c.ry + dz * c.rz) / ahead) * c.focal, y: H / 2 - ((dx * c.ux + dy * c.uy + dz * c.uz) / ahead) * c.focal };
};
// One frame, and what the drift turned in it (the frame's turn less the view's own, as the step measured it).
let facing = null;
function frame() {
  const vis = g.visit;
  const yaw = vis.yaw;
  raw();
  const f = [g.camera.fx, g.camera.fy, g.camera.fz];
  const turned = facing === null ? 0 : Math.acos(Math.max(-1, Math.min(1, f[0] * facing[0] + f[1] * facing[1] + f[2] * facing[2]))) / DEG;
  facing = f;
  return { written: g.visit === vis ? vis.yaw - yaw - s.drift.self : NaN, yaw: vis.yaw, self: s.drift.self, turned };
}

const visit = g.visit;
const was = { system: visit.system, pitch: visit.pitch, zoom: visit.zoom, sun: onScreen(sunOf(visit.system)) };
// The system it should turn to: the guide's own breathing list (the one its rings are drawn from), first not visited.
const k = HA.driftTarget(O.homeWorlds(g).breathing, visit.system);
assert.ok(k >= 0 && k !== visit.system, `HOME has a breathing system other than the one visited (${k})`);

// 1. The first 30 s alone: nothing written.
let early = 0, earlyFrames = 0, sunEarly = 0;
while (s.drift.alone < D.after) {
  early = Math.max(early, Math.abs(frame().written));
  earlyFrames += 1;
  const sun = onScreen(sunOf(visit.system));
  if (sun !== null && was.sun !== null) sunEarly = Math.max(sunEarly, Math.hypot(sun.x - was.sun.x, sun.y - was.sun.y));
}
ok(earlyFrames >= D.after - 1, `1: counted from the arrival (${earlyFrames} frames)`);
ok(early < 1e-12, `1: the first 30 s alone it turns nothing (${(early / DEG).toExponential(2)} degrees)`);
const self = s.drift.self;
ok(Math.abs(self) > 0, `1: the view turns by itself meanwhile (${((self * 60) / DEG).toFixed(2)} degrees a second)`);

// 2 to 4. On: it gets there and stops, the system on the sun's line; nothing pulled, nothing jumps.
let most = 0, mostFacing = 0, wrote = 0, frames = 0, sunMoved = 0, still = 0;
const pace = (D.most * DEG) / 60;
// (Where the sun is drawn as the drift begins: the road settles it a few cells in the first seconds, the view turning by itself.)
was.sun = onScreen(sunOf(visit.system));
while (frames < 60 * 240 && still < 600) {
  const f = frame();
  frames += 1;
  // (The orbit's whole turn in the frame: the drift's and the view's own.)
  most = Math.max(most, Math.abs(f.written + f.self));
  mostFacing = Math.max(mostFacing, f.turned);
  wrote += Math.abs(f.written);
  const sun = onScreen(sunOf(visit.system));
  if (sun !== null && was.sun !== null) sunMoved = Math.max(sunMoved, Math.hypot(sun.x - was.sun.x, sun.y - was.sun.y));
  // Held: the orbit stands still (its own turn cancelled), after the drift has turned something.
  still = wrote > 0.01 && Math.abs(f.written + f.self) < 1e-12 ? still + 1 : 0;
}
ok(wrote > 0.01, `2: it turned the orbit (${(wrote / DEG).toFixed(1)} degrees of its own)`);
ok(still >= 600, `2: it gets there and stops: the orbit held 10 s (${(frames / 60).toFixed(0)} s on)`);
// The brightest breathing system (not the one visited) straight behind the sun: the orbit looks along it, and on the screen
// it is drawn on the sun's line, beyond it.
{
  const [sun, to] = [sunOf(visit.system), sunOf(k)];
  const [dx, dz] = [to.x - sun.x, to.z - sun.z];
  const [fx, fz] = [Math.sin(visit.yaw), Math.cos(visit.yaw)];
  const off = Math.atan2(Math.abs(fx * dz - fz * dx), fx * dx + fz * dz) / DEG;
  ok(off < D.hold, `2: the orbit looks along the sun to system ${k}, the brightest breathing (${off.toFixed(2)} degrees off)`);
}
const atEnd = onScreen(sunOf(k)), sunEnd = onScreen(sunOf(visit.system));
ok(atEnd !== null && sunEnd !== null && Math.abs(atEnd.x - sunEnd.x) < 0.08 * W, `2: drawn on the sun's line (${atEnd && sunEnd ? (atEnd.x - sunEnd.x).toFixed(1) : 'off screen'} cells across)`);
ok(visit === g.visit && visit.system === was.system, '3: it never pulls: the same sun visited');
ok(visit.pitch === was.pitch && visit.zoom === was.zoom, `3: nor the pitch or the zoom (${visit.pitch} ${visit.zoom})`);
ok(O.scaleOf(s) === 1, '3: still at GALAXY scale');
// (Under 4 of the screen's cells: 2 until 2026-12-22, when life's new dates (`life/where.ts`) made another system the brightest and the
// orbit turns to it the other way; it slides 3.8 cells in 34 s, about as the view does turning by itself. docs/lanes/home-off/BACK.md.)
ok(sunMoved < 4, `3: the road keeps the sun on its cell (it moved ${sunMoved.toFixed(2)} cells; the first 30 s, the view turning by itself: ${sunEarly.toFixed(2)})`);
ok(most <= pace + 1e-9, `4: the orbit turns at most ${D.most} degrees a second (${((most * 60) / DEG).toFixed(2)})`);
ok(mostFacing < TURN, `4: the camera's facing turns at most ${TURN} degrees a frame (${mostFacing.toFixed(3)})`);

// 5. A touch ends it at once, and it waits 30 s again. Armed first (as if left alone that long), then touched.
const arm = () => { s.drift.alone = D.after + D.ease; };
const quiet = (n) => {
  let w = 0;
  for (let j = 0; j < n; j += 1) w = Math.max(w, Math.abs(frame().written));
  return w;
};
// (Away from the want against the view's own turn, so an armed drift has something of its own to turn.)
visit.yaw += Math.sign(self) * 1.2;
quiet(2);
arm();
const armed = [];
for (let j = 0; j < 3; j += 1) armed.push(frame().written);
ok(armed.every((x) => Math.sign(x) === -Math.sign(self) && Math.abs(x) > 1e-6), `5: armed away from the want, it turns (${armed.map((x) => ((x * 60) / DEG).toFixed(2)).join(', ')} degrees a second of its own)`);
env.pointer = { x: W / 2 + 0.5, y: H / 2, down: false };
arm();
ok(quiet(1) === 0 && s.drift.alone === 0, '5: the pointer moved: none that frame, the count back to 0');
ok(quiet(120) === 0, '5: and none after, until 30 s alone again');
arm();
env.pointer = { ...env.pointer, down: true };
ok(quiet(1) === 0 && s.drift.alone === 0, '5: a press ends it');
env.pointer = { ...env.pointer, down: false };
quiet(1);
arm();
e.action(s, 'crashes', v, env);
ok(s.drift.alone === 0 && quiet(1) === 0, '5: a key ends it');
e.action(s, 'crashes', v, env);
e.action(s, 'crashes', v, env);
arm();
e.action(s, HA.homeAction(null), v, env);
e.action(s, 'sandbox ' + JSON.stringify({ on: false, clock: {} }), v, env);
ok(s.drift.alone > 0, "5: the page's timed home and SANDBOX words are not a touch");

// 6. None under reduced motion, nor behind, nor in a drag, nor outside HOME, nor at SYSTEM scale.
// (Each kept on every frame: the step itself ends a drag with no press, and M1 lets `behind` go once the view has turned.)
const none = (what, set, unset) => {
  arm();
  let w = 0, left = 0;
  for (let j = 0; j < 30; j += 1) {
    set();
    w = Math.max(w, Math.abs(frame().written));
    left = Math.max(left, s.drift.alone);
  }
  unset();
  ok(w === 0 && left === 0, `6: none ${what} (${(w / DEG).toExponential(2)} degrees, at most ${left} frames alone)`);
};
none('with reduced motion', () => { env.still = true; }, () => { delete env.still; });
none("while M1 eases the view on (behind)", () => { visit.behind = true; }, () => { visit.behind = false; });
none('in a drag', () => { g.dragX = env.pointer.x; g.dragY = env.pointer.y; }, () => { g.dragX = null; g.dragY = null; });
const home = s.seed;
none('outside HOME', () => { s.seed = home + 1; }, () => { s.seed = home; });
// Rolled in to SYSTEM scale (a touch too: armed after it).
for (let n = 0; n < 60 && O.scaleOf(s) === 1; n += 1) { e.action(s, 'wheel-in', v, env); quiet(20); }
quiet(60);
ok(O.scaleOf(s) === 2, `6: rolled in to SYSTEM scale (${O.scaleOf(s)})`);
arm();
const w = quiet(30);
ok(w === 0 && s.drift.alone === 0, `6: none at SYSTEM scale (${w})`);

console.log(`  the drift: ${(wrote / DEG).toFixed(1)} degrees of its own, still after ${(frames / 60 - 10).toFixed(0)} s; the orbit at most ${((most * 60) / DEG).toFixed(2)} degrees a second, the facing at most ${mostFacing.toFixed(3)} degrees a frame; the sun moved ${sunMoved.toFixed(2)} cells (${sunEarly.toFixed(2)} before it)`);
for (const f of fails) console.log(`FAIL ${f}`);
console.log(`check-omega-drift: HOME dot ${DOT}, sun ${was.system} -> system ${k}; ${passed} passed, ${fails.length} failed`);
process.exit(fails.length === 0 ? 0 : 1);
