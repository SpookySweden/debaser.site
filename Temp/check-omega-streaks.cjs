// check-omega-streaks (grey streaks, 2026-12-12): in OMEGA a sun's or a dust speck's streak goes back along the way the camera
// MOVED, never the way it turned. What Luke saw (cycle 1086, 02:50 to 03:05, an unlit spiral): long, straight, dotted grey streaks
// across the sky, 300 to 700 px, all at one angle; and over the gas beside a sun (body-editor-b1.png, frames 3 and 4) short rainbow
// dashes, again all one way. Each streak was drawn back along its thing's last step ON THE SCREEN, `trail` times it; the view's
// own turn moves everything on the screen the same way, so a turn drew every sun (in its own colour) and every speck (grey)
// streaking alike.
//
// How: a copy of app/lib with a probe on the two streaks (the sun's, the speck's), compiled here, never shipped. The dive into HOME
// (lit: its suns drawn) as check-omega-scale-retained dives; then its galaxy drawn straight (renderStars) in a warp jump, DUST on:
//   1. TURNING: the camera held where it is, turning 3 degrees a frame: no streak longer than 1.5 cells.
//   2. MOVING: the camera going sideways 2 units a frame, not turning: suns and specks still streak (a streak of 3 cells or
//      more), as long as before.
//   3. STARFIELDPLUS (frozen, dot for dot): the same turn with OMEGA's flag off still streaks, as it always has.
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const REPO = process.cwd();
const SRC = path.join(REPO, 'Temp', 'streaks-src');
const OUT_DIR = path.join(REPO, 'Temp', 'streaks-out');
fs.rmSync(SRC, { recursive: true, force: true });
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.cpSync(path.join(REPO, 'app', 'lib'), path.join(SRC, 'app', 'lib'), { recursive: true });
{
  const { pieceWith } = require('./omega-sim.cjs');
  const P = '(globalThis as any).__streak?.';
  for (const [kind, anchor] of [['sun', 'if (Math.abs(ex - where.sx) + Math.abs(ey - where.sy) < (w + h) / 3)'], ['dust', 'if (Math.abs(ex - where.sx) + Math.abs(ey - where.sy) < (w + h) / 2.5)']]) {
    const f = pieceWith(path.join(SRC, 'app/lib/backdrops/starfieldplus'), anchor);
    const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
    const at = lines.findIndex((l) => l.includes(anchor));
    assert.ok(at >= 0 && lines.filter((l) => l.includes(anchor)).length === 1, `the probe's anchor is in sim.ts once: ${anchor}`);
    lines.splice(at + 1, 0, `      ${P}('${kind}', Math.hypot(ex - where.sx, ey - where.sy), Math.abs(ex - where.sx) + Math.abs(ey - where.sy) < (w + h) / ${kind === 'sun' ? 3 : 2.5});`);
    fs.writeFileSync(f, lines.join('\n'));
  }
}
const lib = path.join(SRC, 'app', 'lib');
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'),
  ...['cyclical/dive.ts', 'cyclical/def.ts', 'cyclical/looks.ts', 'starfieldplus/def.ts', 'knobs.ts', 'engine.ts'].map((f) => path.join(lib, 'backdrops', f)),
  '--outDir', OUT_DIR, '--rootDir', lib, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { stdio: 'inherit' });
const OUT = path.join(OUT_DIR, 'backdrops');
const O = require(OUT + '/cyclical/dive.js'), S = require(OUT + '/cyclical/sim.js'), C = require(OUT + '/cyclical/cycle.js'), K = require(OUT + '/knobs.js');
const E = require(OUT + '/engine.js');
const SIM = require(OUT + '/starfieldplus/sim.js');
const U = require(OUT + '/starfieldplus/universe.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
const { CLASSIC } = require(OUT + '/cyclical/looks.js');
S.AUTO.on = false;

const [W, H] = [240, 135];
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
palette.white = E.pixel(255, 255, 255);
// His light-void settings, as check-omega-scale-retained has them.
const LUKE = { ...CLASSIC, theme: false, detail: 'high', cell: 6, minutes: 10, pbh: 'narrow', colours: 'mix', nebulae: 0, dust: 0 };
// (Minute 30 of the hour: HOME's suns lit at 19.5 and its hole comes at 43.8. Until 2026-12-22 it was the minute he saw, 17, and HOME was always
// lit; it goes like any other now, so at 17 it has no sun to streak.)
let t = C.CYCLE_EPOCH + 1086 * 600000 + 300000;
S.CYCLICAL_CLOCK.now = () => t;
S.CYCLICAL_CLOCK.perf = () => t;
require(OUT + '/cyclical/aim-path.js').AIM_CLOCK.now = () => t;
require(OUT + '/starfieldplus/grand.js').CARE.now = () => t;
const v = K.parseValues(CYCLICAL_DEF, LUKE);
let seed = 7919;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};
const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random, ground: 0 };
const e = O.omegaEngine, s = e.init(env, v), px = new Uint32Array(W * H);
const frame = () => {
  t += 1000 / 60;
  e.step(s, v, env);
  e.render(s, v, px, palette, env);
};
require(OUT + '/cyclical/darkmatter.js').pourOf(s.cosmos.cycle, 1e9);
// HOME, lit by now (its suns drawn, so theirs streak too).
const DOT = S.homeDotOf(s.cosmos.cycle);
const at = S.dotAt(s.cosmos, DOT, env);
env.pointer.x = Math.min(W - 1, Math.max(0, at.x));
env.pointer.y = Math.min(H - 1, Math.max(0, at.y));
for (let j = 0; j < 6; j += 1) frame();
for (let k = 0; k < 90 && s.rung !== 'galaxy'; k += 1) {
  e.action(s, 'wheel-in', v, env);
  for (let j = 0; j < 7 && s.rung !== 'galaxy'; j += 1) frame();
}
assert.equal(s.rung, 'galaxy', `rolled into HOME (dot ${DOT})`);
assert.equal(s.dot, DOT, `the dive went into HOME, dot ${DOT} (it went into ${s.dot})`);
for (let j = 0; j < 60; j += 1) frame();

const g = s.galaxy;
assert.ok(g.features.omega, "the galaxy is OMEGA's");
// Its own values, DUST and WARP up (the specks and how long the streaks are).
const values = { ...O.galaxyValues(s, v), dust: 60, warp: 50 };
const streaks = [];
globalThis.__streak = (kind, long, shown) => { if (shown) streaks.push({ kind, long }); };
const cam = g.camera;
// 60 units off the nearest system drawn (one of its first SYSTEMS) with planets, looking at it (its sun and its neighbours drawn as bodies, as on a visit).
const sys = g.systems.filter((x, k) => k < values.systems && x.planets.length > 0).sort((a, b) => Math.hypot(a.x - cam.x, a.y - cam.y, a.z - cam.z) - Math.hypot(b.x - cam.x, b.y - cam.y, b.z - cam.z))[0];
const home = { x: sys.x - 36, y: sys.y + 12, z: sys.z - 46 };
// (A camera of its own facing, by yaw and pitch: the galaxy's road turns it otherwise, and is not stepped here.)
const [yaw0, pitch0] = [Math.atan2(sys.x - home.x, sys.z - home.z), Math.atan2(sys.y - home.y, Math.hypot(sys.x - home.x, sys.z - home.z))];
/** `n` frames drawn straight, the camera moved by `move` and turned by `turn` degrees each; the streaks of all but the first. */
const drawn = (n, move, turn) => {
  Object.assign(cam, home, { yaw: yaw0, pitch: pitch0 });
  U.aimCamera(cam);
  g.lastX.fill(Number.NaN);
  g.dustX.fill(Number.NaN);
  const out = [];
  for (let j = 0; j < n; j += 1) {
    // (A warp jump at its height: suns streak only in one, or in a rush.)
    g.hyper = 1;
    g.velocity = 400;
    Object.assign(g.lastCamera, { x: cam.x, y: cam.y, z: cam.z });
    // (Sideways: the sun looked at, dead ahead, moves on the screen only so.)
    cam.x += cam.rx * move;
    cam.y += cam.ry * move;
    cam.z += cam.rz * move;
    cam.yaw += (turn * Math.PI) / 180;
    U.aimCamera(cam);
    streaks.length = 0;
    SIM.renderStars(g, values, px, palette, env);
    if (j > 0) out.push(...streaks);
  }
  return out;
};
const sum = (list) => {
  const by = (k) => list.filter((x) => x.kind === k);
  const most = (k) => Math.max(0, ...by(k).map((x) => x.long));
  return { n: list.length, suns: by('sun').length, specks: by('dust').length, sun: most('sun'), dust: most('dust') };
};
const show = (o) => `${o.n} streaks (${o.suns} suns, ${o.specks} specks), the longest ${o.sun.toFixed(1)} and ${o.dust.toFixed(1)} cells`;

const turning = sum(drawn(12, 0, 3));
const moving = sum(drawn(12, 2, 0));
g.features.omega = false;
const frozen = sum(drawn(12, 0, 3));
g.features.omega = true;
console.log(`  turning 3 degrees a frame, held where it is: ${show(turning)}`);
console.log(`  going sideways 2 a frame: ${show(moving)}`);
console.log(`  STARFIELDPLUS (OMEGA's flag off), turning: ${show(frozen)}`);
const fails = [];
if (!(Math.max(turning.sun, turning.dust) <= 1.5)) fails.push(`1. TURNING: a streak ${Math.max(turning.sun, turning.dust).toFixed(1)} cells long (at most 1.5), the view only turning`);
if (!(moving.suns > 0 && moving.specks > 0 && moving.sun >= 3 && moving.dust >= 3)) fails.push(`2. MOVING: suns and specks still streak, 3 cells or more (${show(moving)})`);
if (!(frozen.n > 0 && Math.max(frozen.sun, frozen.dust) >= 10)) fails.push(`3. STARFIELDPLUS: its streaks as they were when the view turns (${show(frozen)})`);
assert.equal(fails.length, 0, fails.join(' | '));
console.log('check-omega-streaks: in OMEGA the view turning streaks nothing; moving, suns and specks streak; STARFIELDPLUS as it was');
