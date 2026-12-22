/**
 * G1 THE STAR GULF, FATED's framing (fated-live.ts, CYCLICAL's since coordinator-1218): with the gear on a system is drawn where
 * `inFrameOf` puts it (moved whole, at today's size), so a press, the drive window's marks, a spike's world, the comet and the
 * hold must all be read there. Here the sky's `frame` moves system RK's points by D, as `shiftInFrame` does (the whole
 * system, nothing in it changes size), on a sandbox of this check's own (check-omega-fated-live's world):
 *   1. gear off (no `frame`, or one that moves nothing and `geared` false): fatedSeen, fatedPress and a held moon's sizes
 *      the same, number for number;
 *   2. the press: on the moon where it is drawn (moved by D) it takes hold; on where it was before the frame, nothing;
 *   3. the drive window (fatedSeen): the moon and its planet where they are drawn;
 *   4. the hold: a hand pulling the moon where it is drawn sizes its orbit exactly as the same hand does unmoved;
 *   5. a spike's world where it is drawn;
 *   6. the comet: with the gear on, where it is drawn (`sx`, `sy`); with it off, as before.
 *   7. TRUE BODIES (2026-12-22): with worlds drawn 52 times as far from their sun and moons 18 times as far from their world, the press
 *      takes the moon where it is drawn, and the same pull sizes it the same (the hand's reach goes by the rail as it is drawn).
 * Plants (G1_FATED_PLANT=name, or --plants): each must fail.
 * Run: node Temp/check-cyclical-g1-fated.cjs [--plants]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');

const OUT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const LIVE_TS = path.join(OUT, 'cyclical/fated-live.ts');
const PLANTS = {
  'press-unframed': [LIVE_TS, "    if (b.gone || sky.sb.how[b.system] !== WHOLE || !placeOf(sky, b, at, centre)) continue;\n    framed(sky, b);", "    if (b.gone || sky.sb.how[b.system] !== WHOLE || !placeOf(sky, b, at, centre)) continue;"],
  'seen-unframed': [LIVE_TS, "    if (b.gone || !placeOf(sky, b, at, centre)) continue;\n    framed(sky, b);", "    if (b.gone || !placeOf(sky, b, at, centre)) continue;"],
  'seen-body-only': [LIVE_TS, "  drawnOf(sky, b, centre, at);\n  sky.frame?.(centre, b.system);\n", "  drawnOf(sky, b, centre, at);\n"],
  'hold-unframed': [LIVE_TS, "  framed(sky, b);\n  const drawnOwn", "  const drawnOwn"],
  'spike-unframed': [LIVE_TS, "      sky.frame?.(at, e.system);\n", ''],
  'comet-always-projected': [LIVE_TS, "at: sky.geared?.() === true ? (", "at: false ? ("],
  'comet-always-drawn': [LIVE_TS, "at: sky.geared?.() === true ? (", "at: true ? ("],
  'comet-hidden-projected': [LIVE_TS, "(Number.isNaN(g.body.sx) ? null :", "(Number.isNaN(g.body.sx) ? seenOf(g.body, camera, w, h) :"],
  'hold-by-the-old-rail': [LIVE_TS, "reach / drawnOwn", "reach / own"],
  'moon-by-the-suns-width': [LIVE_TS, "  if (b.moon >= 0 && sky.moon !== undefined) sky.moon(parent, p, b.system, b.planet);\n  else sky.frame?.(p, b.system);", "  sky.frame?.(p, b.system);"],
  'frame-the-galaxy-way': [LIVE_TS, "  drawnOf(sky, b, centre, at);\n  sky.frame?.(centre, b.system);\n", "  sky.frame?.(at, -1);\n  sky.frame?.(centre, -1);\n"],
};
const plant = process.env.G1_FATED_PLANT;
if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, G1_FATED_PLANT: name }, encoding: 'utf8' });
    const caught = run.status !== 0;
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 170)})` : ''}`);
    if (!caught) bad += 1;
  }
  console.log(bad === 0 ? 'every plant caught' : `${bad} plant(s) missed`);
  process.exit(bad === 0 ? 0 : 1);
}

const cache = new Map();
function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
function loadTs(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (plant !== undefined && PLANTS[plant][0] === file) {
    const [, from, to] = PLANTS[plant];
    assert.ok(code.split(from).length === 2, `plant text found once: ${plant}`);
    code = code.replace(from, to);
  }
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (spec) => (spec.startsWith('.') ? loadTs(resolveTs(file, spec)) : require(spec));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const P = loadTs(path.join(OUT, 'starfieldplus/powers.ts'));
const U = loadTs(path.join(OUT, 'starfieldplus/universe.ts'));
const F = loadTs(path.join(OUT, 'cyclical/fated.ts'));
const L = loadTs(LIVE_TS);

let claims = 0;
const ok = (cond, what) => {
  assert.ok(cond, what);
  claims += 1;
};
const MINUTES = 60;
const FRAME = 1 / 60;
const DS = FRAME / (MINUTES * 60);
const W = 320;
const H = 200;
const AT = 0.5;

// A system with a moon on a planet with no ring (check-omega-fated-live's pick).
const [RK, RP] = (() => {
  const sys = U.makeUniverse(1998).slice(0, 40);
  for (let j = 0; j < sys.length; j += 1) for (let p = 0; p < sys[j].planets.length; p += 1) if (sys[j].planets[p].moons.length >= 2 && !sys[j].planets[p].ring) return [j, p];
  throw new Error('no moon to sink');
})();

/** The frame: system RK's points moved by D, as the gear moves a system that is not the ruler's (the galaxy STARS times as far). */
const D = (() => {
  const sun = U.makeUniverse(1998)[RK];
  const G = 3;
  return { x: (G - 1) * sun.x + 40, y: (G - 1) * sun.y + 7, z: (G - 1) * sun.z - 25 };
})();
const moved = (p) => ({ x: p.x + D.x, y: p.y + D.y, z: p.z + D.z });
const FRAMES = {
  none: () => ({}),
  still: () => ({ frame: () => {}, geared: () => false }),
  on: () => ({
    frame: (p, k) => {
      if (k !== RK) return;
      [p.x, p.y, p.z] = [p.x + D.x, p.y + D.y, p.z + D.z];
    },
    geared: () => true,
  }),
  wide: (w) => ({
    frame: (p, k) => { Object.assign(p, outBy(p, P.centreOf(w.sb, w.systems[k], k, { x: 0, y: 0, z: 0 }), WIDE)); },
    moon: (world, moon, k) => {
      const drawn = outBy(world, P.centreOf(w.sb, w.systems[k], k, { x: 0, y: 0, z: 0 }), WIDE);
      Object.assign(moon, { x: drawn.x + (moon.x - world.x) * MOONS, y: drawn.y + (moon.y - world.y) * MOONS, z: drawn.z + (moon.z - world.z) * MOONS });
    },
    geared: () => true,
  }),
};
const [WIDE, MOONS] = [52, 18];
const outBy = (p, from, by) => ({ x: from.x + (p.x - from.x) * by, y: from.y + (p.y - from.y) * by, z: from.z + (p.z - from.z) * by });

function world(how) {
  const systems = U.makeUniverse(1998).slice(0, 40);
  const sb = P.newSandbox();
  const w = { systems, sb, t: 0 };
  w.sky = { systems, sb, time: () => w.t, ...FRAMES[how](w) };
  sb.crash = () => false;
  const floor = Math.min(0.95, (F.MOON_FLOOR * systems[RK].planets[RP].radius) / systems[RK].planets[RP].moons[0].a);
  const events = [
    { id: '5.0.1', at: AT, kind: 'ring', system: RK, planet: RP, moon: 0, from: [0.6, 0.48, 0.64], fast: false, floor },
    { id: '5.0.2', at: AT + 0.2, kind: 'spike', system: RK, planet: RP, moon: -1, from: [0.6, 0.48, 0.64], fast: false, floor: 0 },
  ];
  w.live = L.newFatedLive(5, 0, events, systems, { load: (done) => done([]), save: () => {} });
  w.sb.stepper = (s2, systems2, count, h, strength) => {
    L.fatedGuard(w.live, w.sky);
    P.ownStep(s2, systems2, count, h, strength);
    L.fatedGuide(w.live, w.sky);
  };
  return w;
}
let random = U.seeded(9);
function frame(w, s, pointer, camera) {
  L.fatedStep(w.live, w.sky, s, MINUTES, { near: () => true, pointer, camera, w: W, h: H, random });
  P.stepSandbox(w.sb, w.systems, w.systems.length, 7, w.t, FRAME, 50, random);
  w.t += FRAME;
}
const whereOf = (w) => {
  const c = P.centreOf(w.sb, w.systems[RK], RK, { x: 0, y: 0, z: 0 });
  const planet = w.systems[RK].planets[RP];
  const o = U.placeOnOrbit(planet, w.t, { x: 0, y: 0, z: 0 });
  const pp = { x: c.x + o.x, y: c.y + o.y, z: c.z + o.z };
  const m = U.placeOnOrbit(planet.moons[0], w.t, { x: 0, y: 0, z: 0 });
  return { sun: c, parent: pp, moon: { x: pp.x + m.x, y: pp.y + m.y, z: pp.z + m.z } };
};
function cameraOver(orbit, parent, d = 6) {
  const n = [orbit.py * orbit.qz - orbit.pz * orbit.qy, orbit.pz * orbit.qx - orbit.px * orbit.qz, orbit.px * orbit.qy - orbit.py * orbit.qx];
  return { x: parent.x + n[0] * d, y: parent.y + n[1] * d, z: parent.z + n[2] * d, yaw: 0, pitch: 0, focal: 300, fx: -n[0], fy: -n[1], fz: -n[2], rx: orbit.px, ry: orbit.py, rz: orbit.pz, ux: orbit.qx, uy: orbit.qy, uz: orbit.qz };
}
const screenOf = (camera, p) => U.project(camera, p.x, p.y, p.z, W, H, { sx: 0, sy: 0, depth: 0 });
const near = (a, b, e = 1e-6) => a !== null && b !== null && Math.abs(a.x - b.x) < e && Math.abs(a.y - b.y) < e;

/**
 * A run of the sinking moon, three minutes before its moment: a press on it where it is drawn, then a hand pulling it to 1.05
 * of its own orbit for half a minute. `drawnAt`: where the camera and the hand think the system is (D with the gear on).
 */
function run(how, drawnAt = (p) => p, d = 6) {
  const w = world(how);
  const planet = w.systems[RK].planets[RP];
  let s = AT - 3.2 / MINUTES;
  for (; s < AT - 3 / MINUTES; s += DS) frame(w, s, null, U.newCamera());
  const at = whereOf(w);
  const orbit = planet.moons[0];
  const camera = cameraOver(orbit, drawnAt(at.parent, at), d);
  const seen0 = JSON.parse(JSON.stringify(L.fatedSeen(w.live, w.sky, camera, W, H)));
  const p = screenOf(camera, drawnAt(at.moon, at));
  const q = screenOf(camera, at.moon);
  const pressed = L.fatedPress(w.live, w.sky, p.sx, p.sy, camera, W, H);
  const sizes = [];
  for (let i = 0; i < 1800 && pressed; i += 1, s += DS) {
    const a = whereOf(w);
    const own = w.live.rail.get(orbit) ?? orbit.a;
    const [dx, dy, dz] = [a.moon.x - a.parent.x, a.moon.y - a.parent.y, a.moon.z - a.parent.z];
    const d = Math.hypot(dx, dy, dz);
    const goal = drawnAt({ x: a.parent.x + (dx / d) * own * 1.05, y: a.parent.y + (dy / d) * own * 1.05, z: a.parent.z + (dz / d) * own * 1.05 }, a);
    const g = screenOf(camera, goal);
    frame(w, s, { x: g.sx, y: g.sy, down: true }, camera);
    sizes.push(w.live.hold === null ? null : w.live.hold.size);
  }
  return { w, camera, at, p, q, pressed, sizes, seen0 };
}

// 1. Gear off: no frame, and one that moves nothing, the same number for number.
const off = run('none');
const still = run('still');
ok(off.pressed && still.pressed, '1. with the gear off, a press on the sinking moon takes hold (both ways)');
ok(JSON.stringify(off.seen0) === JSON.stringify(still.seen0), '1. GEAR OFF: the drive window reads the same, number for number');
ok(off.sizes.length === still.sizes.length && off.sizes.every((x, i) => x === still.sizes[i]), `1. GEAR OFF: the held moon's sizes the same, frame for frame (${off.sizes.length} frames, ending ${off.sizes.at(-1)})`);
ok(off.sizes.at(-1) > 1.01, `1. and the hand did pull it out (${off.sizes.at(-1)?.toFixed(4)})`);

// 2. The press, with the gear on.
const on = run('on', moved);
ok(on.pressed, `2. THE PRESS: on the moon where it is drawn (cell ${on.p.sx.toFixed(1)}, ${on.p.sy.toFixed(1)}), it takes hold`);
{
  const w = world('on');
  for (let s = AT - 3.2 / MINUTES; s < AT - 3 / MINUTES; s += DS) frame(w, s, null, U.newCamera());
  const a = whereOf(w);
  const camera = cameraOver(w.systems[RK].planets[RP].moons[0], a.parent);
  const p = screenOf(camera, a.moon);
  ok(!L.fatedPress(w.live, w.sky, p.sx, p.sy, camera, W, H), '2. and on where it was before the frame moved it, nothing is taken');
}

// 3. The drive window.
{
  const body = on.seen0.bodies.find((b) => b.kind === 'ring');
  const m = screenOf(on.camera, moved(on.at.moon));
  const pp = screenOf(on.camera, moved(on.at.parent));
  ok(body !== undefined && near(body.at, { x: m.sx, y: m.sy }) && near(body.parent, { x: pp.sx, y: pp.sy }), `3. THE DRIVE WINDOW: the moon and its planet where they are drawn (${JSON.stringify(body?.at)} / ${m.sx.toFixed(2)}, ${m.sy.toFixed(2)}; ${JSON.stringify(body?.parent)})`);
  const bodyOff = off.seen0.bodies.find((b) => b.kind === 'ring');
  ok(bodyOff !== undefined && near(body.at, bodyOff.at, 1e-6) && Math.abs(body.reach - bodyOff.reach) < 1e-9, `3. and it reads there as the gear off reads it unmoved (the same cell and reach; before or behind is a tie looking straight down: ${JSON.stringify(body)} / ${JSON.stringify(bodyOff)})`);
}

// 4. The hold.
ok(on.sizes.length === off.sizes.length && on.sizes.every((x, i) => x !== null && Math.abs(x - off.sizes[i]) < 1e-9), `4. THE HOLD: the hand pulling the moon where it is drawn sizes it as the same hand does unmoved (ending ${on.sizes.at(-1)?.toFixed(6)} / ${off.sizes.at(-1)?.toFixed(6)})`);

// 5. A spike's world.
{
  const spike = on.seen0.spikes.find((e) => e.id === '5.0.2');
  const pp = screenOf(on.camera, moved(on.at.parent));
  const spikeOff = off.seen0.spikes.find((e) => e.id === '5.0.2');
  ok(spike !== undefined && near(spike.at, { x: pp.sx, y: pp.sy }) && near(spike.at, spikeOff.at), `5. A SPIKE's world where it is drawn (${JSON.stringify(spike?.at)} / ${pp.sx.toFixed(2)}, ${pp.sy.toFixed(2)})`);
}

// 6. The comet: a guided one put in by hand, drawn by the galaxy at a cell of its own.
for (const how of ['on', 'still']) {
  const w = world(how);
  const place = whereOf(w);
  const camera = cameraOver(w.systems[RK].planets[RP].moons[0], place.parent);
  // (In front of the camera, by the moon: projected it is on the screen, and not at the cell the galaxy drew.)
  const body = { id: 77, alive: true, x: place.moon.x, y: place.moon.y, z: place.moon.z, sx: 41, sy: 23, sr: 2 };
  ok(screenOf(camera, body).depth > 0, '6. (the test comet is before the camera)');
  w.live.guided = { event: { id: '5.0.9' }, ended: false, body };
  const comet = L.fatedSeen(w.live, w.sky, camera, W, H).comet;
  const projected = screenOf(camera, body);
  if (how === 'on') {
    ok(comet !== null && near(comet.at, { x: 41, y: 23 }), `6. THE COMET with the gear on: where the galaxy draws it (${JSON.stringify(comet?.at)})`);
    body.sx = Number.NaN;
    const hidden = L.fatedSeen(w.live, w.sky, camera, W, H).comet;
    ok(hidden !== null && hidden.at === null && hidden.drawn === null, `6. and not drawn: nowhere on the screen (${JSON.stringify(hidden?.at)})`);
  }
  else ok(comet !== null && (projected.depth <= 0 ? comet.at === null : near(comet.at, { x: projected.sx, y: projected.sy })), `6. and with the gear off, as before: projected (${JSON.stringify(comet?.at)})`);
}

// 7. The true width: worlds and moons drawn farther out, each from its own centre.
{
  const wide = run('wide', (p, a) => {
    const world = outBy(a.parent, a.sun, WIDE);
    return { x: world.x + (p.x - a.parent.x) * MOONS, y: world.y + (p.y - a.parent.y) * MOONS, z: world.z + (p.z - a.parent.z) * MOONS };
  }, 6 * MOONS);
  ok(wide.pressed, `7. THE TRUE WIDTH: the press takes the moon where it is drawn (cell ${wide.p.sx.toFixed(1)}, ${wide.p.sy.toFixed(1)})`);
  ok(wide.sizes.length === off.sizes.length && wide.sizes.every((x, i) => x !== null && Math.abs(x - off.sizes[i]) < 1e-6), `7. and the same pull on the rail as drawn sizes it the same (ending ${wide.sizes.at(-1)?.toFixed(6)} / ${off.sizes.at(-1)?.toFixed(6)})`);
  const rail = L.heldRail(wide.w.live, wide.w.sky, 96, true);
  const a = whereOf(wide.w);
  const world = outBy(a.parent, a.sun, WIDE);
  const own = wide.w.live.rail.get(wide.w.systems[RK].planets[RP].moons[0]) ?? wide.w.systems[RK].planets[RP].moons[0].a;
  ok(rail.length === 96 && rail.every((q) => Math.abs(Math.hypot(q.x - world.x, q.y - world.y, q.z - world.z) / (own * MOONS) - 1) < 1e-6), '7. and its rail is dotted round its world as drawn, as wide as its moons are');
}

console.log(`check-cyclical-g1-fated: ${claims} claims passed`);
