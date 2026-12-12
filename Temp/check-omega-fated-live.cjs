/**
 * FATED CRASHES, F3 and F4 live (app/lib/backdrops/cyclical/fated-live.ts; FATED-CRASHES.md), driven on a sandbox of this
 * check's own (STARFIELDPLUS's `stepSandbox` with its own stepper, wrapped in the two FATED lines as `dive.ts` wraps OMEGA's):
 *   F3. a comet: with TIME 0, 1 and BACKWARDS it is within reach of its target at its moment and strikes then (a planet and a
 *       sun); out of sight no body is added; a fast hit on a planet goes to the galaxy's crash hook (CROWD's lumps); a second
 *       reader with an empty store sees it strike; taken by hand, its EDIT card is named COMET. Stopped, each its own run: (1) grabbed and let go pointing away: no strike,
 *       `YOU STOPPED IT` kept, and a state made afresh with the same store reads the same; (2) a planet-sized body set in its
 *       path: they crash where they meet, the target is not struck; (3) the WELL near it, and a NOVA's push: guided no more;
 *       (4) its target's system pushed 200 units mid-flight: it flies on straight and misses.
 *   F4. a moon sinks with no picture-to-picture jump over 2 percent and at its moment the planet has a ring and one moon
 *       fewer; another reader agrees; from a falling world's ground its sun's size at least doubles in the last five minutes;
 *       the clock dragged back restores both. Stopped, each its own run: (1) held two minutes in, pulled to 1.05 and let go:
 *       no ring, the moon kept, `YOU STOPPED IT`, a fresh state with the store has it on its own rail and one with an empty
 *       store has the ring; (2) let go at 0.7: at the floor at its moment, no jump at the letting go; (3) held still 30 s:
 *       it does not sink; (4) a world follows the hand more slowly than a moon; (5) its system set loose before the sinking:
 *       `SPARED`, no ring; (6) a press on a body that is not sinking is not taken.
 * Plants (FATED_LIVE_PLANT=name, or --plants): each must fail.
 * Run: node Temp/check-omega-fated-live.cjs [--plants]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');

const OUT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const LIVE_TS = path.join(OUT, 'cyclical/fated-live.ts');
const FATED_TS = path.join(OUT, 'cyclical/fated.ts');
const PLANTS = {
  'path-aimed-at-old-place': [LIVE_TS, 'placeOnOrbit(planet, sky.time(), at);\n  [out.x, out.y, out.z] = [out.x + at.x', 'placeOnOrbit(planet, 0, at);\n  [out.x, out.y, out.z] = [out.x + at.x'],
  'push-ignored': [LIVE_TS, 'return Math.hypot(b.vx - g.v[0], b.vy - g.v[1], b.vz - g.v[2]) > PUSHED;', 'return false;'],
  'well-ignored': [LIVE_TS, 'if (sb.well !== null && Math.hypot(', 'if (false && Math.hypot('],
  'system-push-ignored': [LIVE_TS, "if (sb.how[k] !== WHOLE || Math.hypot(sb.off[k * 3] - g.off[0]", "if (sb.how[k] !== WHOLE || 0 * Math.hypot(sb.off[k * 3] - g.off[0]"],
  'path-through-the-sun': [LIVE_TS, '    if (c < 0) [fx, fy, fz] =', '    if (c < -9) [fx, fy, fz] ='],
  'strike-a-picture-late': [LIVE_TS, '    if (s >= g.event.at) {', '    if (s >= g.event.at + 1.5 / (minutes * 3600)) {'],
  'stopped-not-stored': [LIVE_TS, 'live.store?.save([indexOf(e) * 4 + how]);', 'void indexOf;'],
  'state-without-store': [LIVE_TS, 'live.state = fatedState(live.events, s, minutes, new Set(live.stopped.keys()));', 'live.state = fatedState(live.events, s, minutes);'],
  'any-touch-stops': [LIVE_TS, "if (held || (after !== undefined && 'settle' in after)) stop(", "if (held || after !== undefined) stop("],
  'hold-no-weight': [LIVE_TS, '(b.moon >= 0 ? HOLD.moon : HOLD.world)', 'HOLD.moon'],
  'let-go-jumps-to-curve': [LIVE_TS, "    else live.after.set(b.event.id, { from: live.s, size: hold.size });", '    else live.after.delete(b.event.id);'],
  'held-sinks-on': [LIVE_TS, '  if (live.hold?.key === b.key) return live.hold.size;', '  if (live.hold?.key === b.key && false) return live.hold.size;'],
  'loose-not-spared': [LIVE_TS, "live.yours.get(e.id) === true ? STOPPED.spared : STOPPED.stopped", 'STOPPED.stopped'],
  'late-reader-never-meets-it': [LIVE_TS, '      if (u >= COMET_LATE) live.flown.add(e.id);', '      live.flown.add(e.id);'],
  'late-reader-meets-it-beside-target': [LIVE_TS, '      if (u >= COMET_LATE) live.flown.add(e.id);', '      void COMET_LATE;'],
  'plain-press-misses-comet': [LIVE_TS, '  return Math.hypot(g.body.sx - x, g.body.sy - y) < Math.max(4, g.body.sr + 2);', '  return Math.hypot(g.body.sx - x, g.body.sy - y) < 0;'],
  'comet-card-unnamed': [LIVE_TS, '    FATED_COMETS.add(body);\n', ''],
  'flight-not-on-comet': [LIVE_TS, ' ? null : `f${g.body.id}`;', ' ? null : null;'],
  'follow-moves-while-held': [LIVE_TS, '    [f.vx, f.vy, f.vz] = [0, 0, 0];\n    [f.ox, f.oy, f.oz] = [f.x - b.x, f.y - b.y, f.z - b.z];\n    return;', '    [f.ox, f.oy, f.oz] = [f.x - b.x, f.y - b.y, f.z - b.z];'],
  'follow-snaps': [LIVE_TS, '  const k = Math.min(1, (2 / FOLLOW_SETTLE) * dt);', '  const k = 1;'],
  'follow-uncapped': [LIVE_TS, '  if (speed > most) [f.vx', '  if (speed > most * 99) [f.vx'],
  'follow-lags': [LIVE_TS, '  f.vx += (ux + (b.x + f.ox - f.x - ux * dt) * gap - f.vx) * k;', '  f.vx += ((b.x + f.ox - f.x) * gap - f.vx) * k;'],
  'follow-step-ahead': [LIVE_TS, '  f.vx += (ux + (b.x + f.ox - f.x - ux * dt) * gap - f.vx) * k;', '  f.vx += (ux + (b.x + f.ox - f.x) * gap - f.vx) * k;'],
  'press-takes-any-moon': [LIVE_TS, '  for (const b of live.state.bodies.values()) {\n    if (b.gone || sky.sb.how', '  for (const b of [...live.state.bodies.values(), ...live.events.filter((e) => e.kind === \'ring\').map((e) => ({ key: `${e.system}:${e.planet}:${e.moon}`, event: e, system: e.system, planet: e.planet, moon: e.moon, size: 1, gone: false }))]) {\n    if (b.gone || sky.sb.how'],
};
const plant = process.env.FATED_LIVE_PLANT;

if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, FATED_LIVE_PLANT: name }, encoding: 'utf8' });
    const caught = run.status !== 0;
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*\n?[^\n]*/) || [''])[0].replace(/\s+/g, ' ').slice(0, 160)})` : ''}`);
    if (!caught) bad += 1;
  }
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
    assert.ok(code.includes(from), `plant text found: ${plant}`);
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
const F = loadTs(FATED_TS);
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

/** A galaxy of this check's own: 40 systems of a seed, a sandbox, a clock; stepped as OMEGA steps one. */
function world(seed = 1998) {
  const systems = U.makeUniverse(seed).slice(0, 40);
  const sb = P.newSandbox();
  const w = { systems, sb, t: 0, rate: 1, crashes: [], hooked: 0 };
  w.sky = { systems, sb, time: () => w.t };
  sb.onCrash = (e) => w.crashes.push(e);
  sb.crash = () => {
    w.hooked += 1;
    return false;
  };
  return w;
}
const memoryStore = (list = []) => ({ list, load: (done) => done([...list]), save: (more) => list.push(...more) });
function liveOf(w, events, store = memoryStore()) {
  const live = L.newFatedLive(5, 0, events, w.systems, store);
  w.live = live;
  w.store = store;
  w.sb.stepper = (sb, systems, count, h, strength) => {
    L.fatedGuard(w.live, w.sky);
    P.ownStep(sb, systems, count, h, strength);
    L.fatedGuide(w.live, w.sky);
  };
  return live;
}
let random = U.seeded(9);
function frame(w, s, opts = {}) {
  L.fatedStep(w.live, w.sky, s, MINUTES, { near: opts.near ?? (() => true), pointer: opts.pointer ?? null, camera: opts.camera ?? U.newCamera(), w: W, h: H, random });
  opts.before?.();
  const dt = FRAME * w.rate;
  P.stepSandbox(w.sb, w.systems, w.systems.length, 7, w.t, dt, 50, random);
  w.t += dt;
}
const event = (i, kind, system, planet, moon, at, extra = {}) => ({ id: `5.0.${i}`, at, kind, system, planet, moon, from: [0.6, 0.48, 0.64], fast: true, floor: 0, ...extra });
const where = (w, k, p) => {
  const c = P.centreOf(w.sb, w.systems[k], k, { x: 0, y: 0, z: 0 });
  if (p < 0) return c;
  const o = U.placeOnOrbit(w.systems[k].planets[p], w.t, { x: 0, y: 0, z: 0 });
  return { x: c.x + o.x, y: c.y + o.y, z: c.z + o.z };
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
// A system with planets (the first with three or more) and one with a moon on a planet with no ring.
const PICK = (() => {
  const sys = U.makeUniverse(1998).slice(0, 40);
  const k = sys.findIndex((s) => s.planets.length >= 3);
  let ring = null;
  for (let j = 0; j < sys.length && ring === null; j += 1) for (let p = 0; p < sys[j].planets.length; p += 1) if (sys[j].planets[p].moons.length >= 2 && !sys[j].planets[p].ring) ring = [j, p];
  return { k, ring };
})();
const AT = 0.5;
const S0 = AT - 50 / (MINUTES * 60);

/** A comet's run from 50 s before its moment to 5 s after: what happened. */
function cometRun({ planet = 1, rate = 1, near = true, store, during, extra } = {}) {
  const w = world();
  w.rate = rate;
  const e = event(0, 'comet', PICK.k, planet, -1, AT, extra);
  liveOf(w, [e], store);
  let added = 0;
  let closest = Infinity;
  let struckAt = null;
  let lastFrom = null;
  for (let s = S0; s < AT + 5 / (MINUTES * 60); s += DS) {
    const before = w.sb.free.length;
    frame(w, s, { near: () => (typeof near === 'function' ? near(s) : near), before: () => during?.(w, s) });
    if (w.sb.free.length > before && added === 0) added = w.sb.free.length - before;
    const g = w.live.guided;
    if (g !== null && s < AT && AT - s < DS * 1.5) {
      // (Against its target where the guidance last saw it: the picture's time before this step moved it on.)
      const r = planet < 0 ? w.systems[PICK.k].radius : w.systems[PICK.k].planets[planet].radius;
      const t = w.t;
      w.t -= FRAME * w.rate;
      lastFrom = dist(g.body, where(w, PICK.k, planet)) - r;
      w.t = t;
    }
    if (struckAt === null && w.crashes.some((c) => c.a.system === PICK.k || c.b.system === PICK.k)) struckAt = s;
    if (g !== null) closest = Math.min(closest, dist(g.body, where(w, PICK.k, planet)));
  }
  return { w, e, added, struckAt, lastFrom, closest };
}

// ---- F3 ----
for (const [rate, word] of [[0, 'TIME 0'], [1, 'TIME 1'], [-1, 'BACKWARDS'], [40, 'TIME 40']]) {
  for (const planet of [1, -1]) {
    const run = cometRun({ rate, planet });
    const what = `${word}, into ${planet < 0 ? 'a sun' : 'a planet'}`;
    ok(run.added === 1, `F3: ${what}: the comet is a body in the sandbox (${run.added})`);
    ok(run.lastFrom !== null && run.lastFrom < 2 * L.COMET.r, `F3: ${what}: at its moment it is at its target's surface, within its own size (${run.lastFrom && run.lastFrom.toFixed(4)} out)`);
    ok(run.struckAt !== null && Math.abs(run.struckAt - AT) <= DS * 1.01, `F3: ${what}: it strikes at its moment, to the picture (${run.struckAt === null ? 'never' : ((run.struckAt - AT) / DS).toFixed(2) + ' pictures'})`);
    ok(run.w.live.stopped.size === 0, `F3: ${what}: untouched, nothing is stopped`);
    if (planet >= 0) ok(run.w.hooked === 1, `F3: ${what}: a fast hit on a planet goes to the galaxy's crash hook (CROWD's lumps) once (${run.w.hooked})`);
  }
}
{
  const run = cometRun({ near: false });
  ok(run.added === 0 && run.struckAt === null, 'F3: out of sight no body is added and nothing plays');
  // A reader come near during its flight (F5's drive: rolled in after the red mark) meets it on its path; one come near in
  // its last quarter does not (it would appear beside its target).
  const from = (secs) => (s) => AT - s <= secs / (MINUTES * 60);
  const late = cometRun({ near: from(20) });
  ok(late.added === 1 && late.struckAt !== null && Math.abs(late.struckAt - AT) <= DS * 1.01, `F3: come near 20 s before, the comet is met on its path and strikes at its moment (${late.added}, ${late.struckAt === null ? 'never' : 'struck'})`);
  const tooLate = cometRun({ near: from(5) });
  ok(tooLate.added === 0 && tooLate.struckAt === null, `F3: come near 5 s before, no comet appears beside its target (${tooLate.added})`);
  const slow = cometRun({ extra: { fast: false } });
  ok(slow.struckAt !== null && slow.w.hooked === 0, 'F3: a slow hit plays its flash without the lumps');
}
// Luke, 2026-12-12: a plain press takes a FATED comet (where the sandbox drew it, with a SHIFT press's reach), and X3's flight
// follows it (its loose body's key while it flies on its path; none for another event, none once it has struck).
{
  let seen = null;
  const run = cometRun({
    during: (w, s) => {
      const g = w.live.guided;
      if (seen !== null || !g || (AT - s) * MINUTES * 60 > 20) return;
      [g.body.sx, g.body.sy, g.body.sr] = [100, 60, 1];
      // Its EDIT card (the coordinator's fix (a), 2026-12-12): COMET, not ADDED PLANET 1; a planet POWERS added keeps its own.
      const E = loadTs(path.join(OUT, 'cyclical/edit-live.ts'));
      const card = E.cardLive(E.openEdit({ sb: w.sb }, 101, 60, null), { sb: w.sb });
      const other = P.addFree(w.sb, P.PLANET, { x: 9e4, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 0.06, 0.3, 0.5, 0);
      [other.sx, other.sy, other.sr] = [200, 150, 1];
      const added = E.cardLive(E.openEdit({ sb: w.sb }, 200, 150, null), { sb: w.sb });
      other.alive = false;
      w.sb.free.splice(w.sb.free.indexOf(other), 1);
      seen = { card: card?.card.name, added: added?.card.name, on: L.fatedCometAt(w.live, 102, 61), off: L.fatedCometAt(w.live, 110, 60), key: L.fatedCometKey(w.live, g.event.id), body: `f${g.body.id}`, other: L.fatedCometKey(w.live, 'x') };
    },
  });
  ok(seen !== null && seen.on && !seen.off, `F3 press: a press 2 cells from the drawn comet is on it, one 10 cells off is not (${seen && `${seen.on} ${seen.off}`})`);
  ok(seen !== null && seen.card === 'COMET' && /^ADDED PLANET \d+$/.test(seen.added), `F3 card: a taken comet's EDIT card is named COMET (${seen && seen.card}), a planet POWERS added keeps ADDED PLANET (${seen && seen.added})`);
  ok(seen !== null && seen.key === seen.body && seen.other === null, `F3 follow: the flying comet is named by its loose body's key (${seen && seen.key}), another event's by none`);
  ok(run.struckAt !== null && !L.fatedCometAt(run.w.live, 100, 60) && L.fatedCometKey(run.w.live, run.e.id) === null, 'F3 press and follow: once it has struck there is no comet to press or follow');
}
// "Stay on the comet" (Luke, 2026-12-12): held, the camera does not move whatever the hand does; let go, it keeps its place
// from the comet (so the comet keeps its place on the screen), eased up to the comet's speed with no swing past, never faster
// than FOLLOW_MOST times the comet (plus FOLLOW_FLOOR).
{
  const dt = 1 / 60;
  const pose = { x: 0, y: 0, z: -10, yaw: 0.3, pitch: -0.1 };
  const b = { x: 0, y: 0, z: 0 };
  const f = L.newFollow(7, pose, b);
  let still = 0;
  for (let i = 0; i < 180; i += 1) {
    // The hand shakes it about (up to 3 units a frame).
    [b.x, b.y] = [3 * Math.sin(i * 0.7), 2 * Math.cos(i * 1.3)];
    L.followStep(f, b, true, dt);
    still = Math.max(still, Math.hypot(f.x - pose.x, f.y - pose.y, f.z - pose.z));
  }
  ok(still === 0 && f.yaw === pose.yaw && f.pitch === pose.pitch, `Stay on the comet: held 3 s and shaken, the camera never moves (${still})`);
  const off = [f.ox, f.oy, f.oz];
  ok(Math.hypot(off[0] - (pose.x - b.x), off[1] - (pose.y - b.y), off[2] - (pose.z - b.z)) < 1e-9, 'Stay on the comet: let go, the place kept from the comet is where the hand left it');
  // Let go, thrown at 20 units a second.
  const v = [20, -6, 4];
  let most = 0;
  let worst = 0;
  let last = Infinity;
  let past = 0;
  let jerk = 0;
  let was = 0;
  for (let i = 0; i < 300; i += 1) {
    [b.x, b.y, b.z] = [b.x + v[0] * dt, b.y + v[1] * dt, b.z + v[2] * dt];
    L.followStep(f, b, false, dt);
    const gap = Math.hypot(b.x + off[0] - f.x, b.y + off[1] - f.y, b.z + off[2] - f.z);
    const speed = Math.hypot(f.vx, f.vy, f.vz);
    most = Math.max(most, speed);
    jerk = Math.max(jerk, Math.abs(speed - was) / dt);
    was = speed;
    worst = Math.max(worst, gap);
    if (i > 30 && gap > last + 1e-9) past += 1;
    last = gap;
  }
  const end = Math.hypot(b.x + off[0] - f.x, b.y + off[1] - f.y, b.z + off[2] - f.z);
  const vb = Math.hypot(...v);
  ok(end < 0.01, `Stay on the comet: 5 s after the throw the camera is back at its place from the comet (${end.toFixed(4)} units off)`);
  ok(worst < vb * 0.6, `Stay on the comet: it never falls more than ${(vb * 0.6).toFixed(1)} units behind (${worst.toFixed(2)})`);
  ok(past === 0, `Stay on the comet: once it is catching up it never swings past and back (${past} frames widening)`);
  ok(most <= L.FOLLOW_MOST * vb + L.FOLLOW_FLOOR + 1e-9 && most > vb, `Stay on the comet: its speed is capped (${most.toFixed(1)} <= ${(L.FOLLOW_MOST * vb + L.FOLLOW_FLOOR).toFixed(1)})`);
  // (A snap to the comet's speed would be 60 times it a second; settled over FOLLOW_SETTLE it is 2/FOLLOW_SETTLE times.)
  ok(jerk < vb * 12, `Stay on the comet: its speed rises smoothly from still (at most ${jerk.toFixed(0)} units a second, a second)`);
  // A comet that has stopped with the camera 30 units off its place (a jump): the camera goes back no faster than FOLLOW_FLOOR.
  const g = L.newFollow(8, { x: 30, y: 0, z: -10, yaw: 0, pitch: 0 }, { x: 0, y: 0, z: 0 });
  [g.ox, g.oy, g.oz] = [0, 0, -10];
  let quick = 0;
  for (let i = 0; i < 120; i += 1) {
    L.followStep(g, { x: 0, y: 0, z: 0 }, false, dt);
    quick = Math.max(quick, Math.hypot(g.vx, g.vy, g.vz));
  }
  ok(quick <= L.FOLLOW_FLOOR + 1e-9 && quick > L.FOLLOW_FLOOR * 0.9, `Stay on the comet: a camera far off its place goes back at no more than ${L.FOLLOW_FLOOR} units a second over the comet's own (${quick.toFixed(2)})`);
}
// Stopped (1): grabbed 20 s before, let go pointing away.
{
  const store = memoryStore();
  const run = cometRun({
    store,
    during: (w, s) => {
      const g = w.live.guided ?? w.held;
      const left = (AT - s) * MINUTES * 60;
      if (left < 20 && left > 19 && g) {
        w.held = g;
        w.sb.grab = { what: 'free', index: -1, body: g.body, depth: 10, vx: 0, vy: 0, vz: 0, handX: 0, handY: 0, moved: 0, shiftX: 0, shiftY: 0, shiftZ: 0, startX: 0, startY: 0, startZ: 0, orbit: false };
        const [fx, fy, fz] = g.event.from;
        [g.body.vx, g.body.vy, g.body.vz] = [fx * 6, fy * 6, fz * 6];
      } else if (left <= 19 && w.sb.grab !== null) w.sb.grab = null;
    },
  });
  ok(run.struckAt === null, 'F3 stopped (1): grabbed and let go pointing away, it does not strike');
  ok(run.w.live.stopped.get(run.e.id) === L.STOPPED.stopped, 'F3 stopped (1): the record says YOU STOPPED IT');
  const again = L.newFatedLive(5, 0, [run.e], run.w.systems, store);
  ok(again.stopped.get(run.e.id) === L.STOPPED.stopped, 'F3 stopped (1): a state made afresh with the same store reads the same');
  const other = cometRun({ store: memoryStore() });
  ok(other.struckAt !== null && other.w.live.stopped.size === 0, 'F3 stopped (1): a second reader with an empty store sees it strike');
}
// Stopped (2): a planet-sized body set in its path.
{
  let met = null;
  const run = cometRun({
    during: (w, s) => {
      const left = (AT - s) * MINUTES * 60;
      const g = w.live.guided;
      if (g && left < 20 && w.block === undefined) {
        const t = where(w, PICK.k, 1);
        const d = dist(g.body, t);
        const [fx, fy, fz] = [(g.body.x - t.x) / d, (g.body.y - t.y) / d, (g.body.z - t.z) / d];
        w.block = P.addFree(w.sb, P.PLANET, { x: t.x + fx * d * 0.5, y: t.y + fy * d * 0.5, z: t.z + fz * d * 0.5 }, { x: 0, y: 0, z: 0 }, 0.1, 0.6, 0.3, 0);
        w.blockAt = d * 0.5;
      }
      // (Held in the comet's way, half way out, as a reader's hand would hold it: gravity does not take it away first.)
      if (w.block?.alive && g) {
        const t = where(w, PICK.k, 1);
        const d = dist(g.body, t);
        const [fx, fy, fz] = [(g.body.x - t.x) / d, (g.body.y - t.y) / d, (g.body.z - t.z) / d];
        [w.block.x, w.block.y, w.block.z, w.block.vx, w.block.vy, w.block.vz] = [t.x + fx * w.blockAt, t.y + fy * w.blockAt, t.z + fz * w.blockAt, 0, 0, 0];
      }
      if (met === null && w.block && w.crashes.length > 0) met = w.crashes[0];
    },
  });
  ok(met !== null && met.b.body !== null && met.a.body !== null, 'F3 stopped (2): the comet and the body in its path crash where they meet (the reader\'s own record)');
  ok(!run.w.crashes.some((c) => c.a.system === PICK.k && c.a.planet === 1), 'F3 stopped (2): the target is not struck');
  ok(run.w.live.stopped.has(run.e.id), 'F3 stopped (2): it is stopped');
}
// Stopped (3): the WELL near it; a NOVA's push.
for (const how of ['well', 'push']) {
  const run = cometRun({
    rate: 0,
    during: (w, s) => {
      const left = (AT - s) * MINUTES * 60;
      const g = w.live.guided;
      if (!g || left > 20 || w.done) return;
      w.done = true;
      if (how === 'well') w.sb.well = { x: g.body.x + 5, y: g.body.y, z: g.body.z };
      else g.body.vx += 9;
    },
  });
  ok(run.struckAt === null && run.w.live.stopped.has(run.e.id), `F3 stopped (3): ${how === 'well' ? 'the WELL within reach' : 'a NOVA\'s push'}: its path leaves the set one, no strike`);
}
// Stopped (4): its target's system pushed 200 units mid-flight.
{
  const run = cometRun({
    during: (w, s) => {
      const left = (AT - s) * MINUTES * 60;
      if (left < 20 && !w.done) {
        w.done = true;
        w.sb.off[PICK.k * 3] += 200;
      }
    },
  });
  ok(run.struckAt === null && run.w.live.stopped.has(run.e.id), 'F3 stopped (4): its target\'s system pushed 200 units: it flies on and misses');
}

// ---- F4 ----
const [RK, RP] = PICK.ring;
const MOON_FLOOR = (w) => Math.min(0.95, (F.MOON_FLOOR * w.systems[RK].planets[RP].radius) / w.systems[RK].planets[RP].moons[0].a);
/** A camera looking straight down on an orbit's plane from `d` out, its parent in the middle of the screen. */
function cameraOver(orbit, parent, d = 6) {
  const n = [orbit.py * orbit.qz - orbit.pz * orbit.qy, orbit.pz * orbit.qx - orbit.px * orbit.qz, orbit.px * orbit.qy - orbit.py * orbit.qx];
  return { x: parent.x + n[0] * d, y: parent.y + n[1] * d, z: parent.z + n[2] * d, yaw: 0, pitch: 0, focal: 300, fx: -n[0], fy: -n[1], fz: -n[2], rx: orbit.px, ry: orbit.py, rz: orbit.pz, ux: orbit.qx, uy: orbit.qy, uz: orbit.qz };
}
const screenOf = (camera, p) => U.project(camera, p.x, p.y, p.z, W, H, { sx: 0, sy: 0, depth: 0 });
const moonPlace = (w) => {
  const planet = w.systems[RK].planets[RP];
  const pp = where(w, RK, RP);
  const m = U.placeOnOrbit(planet.moons[0], w.t, { x: 0, y: 0, z: 0 });
  return { parent: pp, moon: { x: pp.x + m.x, y: pp.y + m.y, z: pp.z + m.z } };
};
/** A ring event's run from `from` minutes before its moment to a little after, with a hand (`hand(w, s)` returns a pointer or null). */
function ringRun({ store, hand, from = 5.5, kind = 'ring', loose = false } = {}) {
  const w = world();
  const planet = w.systems[RK].planets[RP];
  const floor = kind === 'ring' ? MOON_FLOOR(w) : Math.min(0.95, w.systems[RK].radius / w.systems[RK].planets[0].a);
  const e = kind === 'ring' ? event(1, 'ring', RK, RP, 0, AT, { floor, fast: false }) : event(2, 'fall', RK, 0, -1, AT, { floor, fast: false });
  liveOf(w, [e], store);
  const moons = planet.moons.length;
  const sizes = [];
  let camera = U.newCamera();
  for (let s = AT - from / MINUTES; s < AT + 2 / (MINUTES * 60); s += DS) {
    if (loose && s > AT - 6 / MINUTES) w.sb.how[RK] = P.GONE;
    const pointer = hand?.(w, s, (c) => (camera = c)) ?? null;
    frame(w, s, { pointer, camera });
    const body = kind === 'ring' ? planet.moons.includes(w.live.moons.get(planet)[0]) ? w.live.moons.get(planet)[0] : null : planet;
    sizes.push({ s, size: body === null || body.gone ? null : body.a / w.live.rail.get(body) });
  }
  return { w, e, planet, moons, sizes, floor };
}
const jumpOf = (sizes, from = 0, to = Infinity) => {
  let worst = 0;
  for (let i = 1; i < sizes.length; i += 1) if (sizes[i].s >= from && sizes[i].s <= to && sizes[i].size !== null && sizes[i - 1].size !== null) worst = Math.max(worst, Math.abs(sizes[i].size - sizes[i - 1].size));
  return worst;
};
{
  const run = ringRun();
  ok(jumpOf(run.sizes) < 0.02, `F4: the moon's orbit falls with no picture-to-picture jump over 2 percent (${(jumpOf(run.sizes) * 100).toFixed(3)}%)`);
  const end = run.sizes.filter((x) => x.s < AT && x.size !== null).pop();
  ok(Math.abs(end.size - run.floor) < 0.01, `F4: it reaches 1.6 planet radii at its moment (${end.size.toFixed(3)} against ${run.floor.toFixed(3)})`);
  ok(run.planet.ring === true && run.planet.moons.length === run.moons - 1, `F4: at its moment the planet has a ring and one moon fewer (${run.planet.moons.length} of ${run.moons})`);
  // Another reader, its galaxy made apart, at the same moment: the same sky.
  const other = world();
  liveOf(other, [run.e]);
  frame(other, AT + 1 / (MINUTES * 60));
  const op = other.systems[RK].planets[RP];
  ok(op.ring === true && op.moons.length === run.moons - 1 && op.moons.every((m, i) => m.a === run.planet.moons[i].a), 'F4: a second machine\'s sky agrees');
  // Dragged back: as it was.
  frame(other, AT - 6 / MINUTES);
  ok(op.ring === false && op.moons.length === run.moons && Math.abs(op.moons[0].a - other.live.rail.get(op.moons[0])) < 1e-12, 'F4: the clock dragged back restores the moon and takes the ring away');
}
{
  const run = ringRun({ kind: 'fall', from: 10.5 });
  const sizeAt = (s) => run.sizes.reduce((best, x) => (Math.abs(x.s - s) < Math.abs(best.s - s) ? x : best)).size;
  const grows = sizeAt(AT - 5 / MINUTES) / sizeAt(AT - DS);
  ok(grows >= 2, `F4: from the falling world's ground its sun's drawn size at least doubles in the last five minutes (${grows.toFixed(2)} x)`);
  ok(run.planet.gone === true && L.fallen(run.w.live, RK, 0), 'F4: at its moment the world is gone');
  frame(run.w, AT - 11 / MINUTES);
  ok(run.planet.gone !== true && run.planet.a === run.w.live.rail.get(run.planet), 'F4: the clock dragged back puts the world back on its rail');
}
/** A hand that presses on the sinking moon `at` minutes before its moment, then pulls it to `to` of its own orbit and holds there until `until` (or lets go at once). */
const pull = ({ at = 3, to = 1.05, until = at - 0.02, kind = 'ring' } = {}) => {
  let pressed = false;
  return (w, s, setCamera) => {
    const left = (AT - s) * MINUTES;
    if (left > at || left < until) return null;
    const planet = w.systems[RK].planets[kind === 'ring' ? RP : 0];
    const { parent, moon } = kind === 'ring' ? moonPlace(w) : { parent: where(w, RK, -1), moon: where(w, RK, 0) };
    const orbit = kind === 'ring' ? planet.moons[0] : planet;
    const camera = cameraOver(orbit, parent, kind === 'ring' ? 6 : 30);
    setCamera(camera);
    if (!pressed) {
      const p = screenOf(camera, moon);
      pressed = true;
      ok(L.fatedPress(w.live, w.sky, p.sx, p.sy, camera, W, H), `F4: a press on the sinking ${kind === 'ring' ? 'moon' : 'world'} takes hold of it`);
    }
    const own = w.live.rail.get(orbit);
    const [dx, dy, dz] = [moon.x - parent.x, moon.y - parent.y, moon.z - parent.z];
    const d = Math.hypot(dx, dy, dz);
    const goal = { x: parent.x + (dx / d) * own * to, y: parent.y + (dy / d) * own * to, z: parent.z + (dz / d) * own * to };
    const p = screenOf(camera, goal);
    return { x: p.sx, y: p.sy, down: true };
  };
};
{
  const store = memoryStore();
  const run = ringRun({ store, hand: pull({ at: 3, to: 1.05, until: 2.5 }) });
  ok(run.planet.ring === false && run.planet.moons.length === run.moons, 'F4 stopped (1): pulled back to 1.05 and let go: no ring, the moon kept');
  ok(run.w.live.stopped.get(run.e.id) === L.STOPPED.stopped, 'F4 stopped (1): the record says YOU STOPPED IT');
  const after = run.sizes.filter((x) => x.s > AT - 2 / MINUTES && x.s < AT);
  ok(after.every((x) => x.size >= 0.999), `F4 stopped (1): it stays on its old orbit after it is let go (least ${Math.min(...after.map((x) => x.size)).toFixed(4)})`);
  const fresh = world();
  liveOf(fresh, [run.e], store);
  frame(fresh, AT + 1 / (MINUTES * 60));
  const fp = fresh.systems[RK].planets[RP];
  ok(fp.ring === false && fp.moons.length === run.moons && fp.moons[0].a === fresh.live.rail.get(fp.moons[0]), 'F4 stopped (1): a state made afresh with the same store has the moon on its own rail');
  const stranger = world();
  liveOf(stranger, [run.e]);
  frame(stranger, AT + 1 / (MINUTES * 60));
  ok(stranger.systems[RK].planets[RP].ring === true, 'F4 stopped (1): a second reader with an empty store has the ring');
}
{
  const run = ringRun({ hand: pull({ at: 3, to: 0.7, until: 2.5 }) });
  ok(run.planet.ring === true && run.w.live.stopped.size === 0, 'F4 (2): let go at 0.7, it sinks on and breaks at its moment');
  const end = run.sizes.filter((x) => x.s < AT && x.size !== null).pop();
  ok(Math.abs(end.size - run.floor) < 0.01, `F4 (2): at the floor at its moment (${end.size.toFixed(3)})`);
  const letGo = AT - 2.5 / MINUTES;
  ok(jumpOf(run.sizes, letGo - 0.25 / MINUTES, letGo + 0.5 / MINUTES) < 0.02, `F4 (2): no picture-to-picture jump over 2 percent at the letting go (${(jumpOf(run.sizes, letGo - 0.25 / MINUTES, letGo + 0.5 / MINUTES) * 100).toFixed(3)}%)`);
}
{
  // (3) Held still for 30 s at the size it had: it does not sink.
  let held = null;
  const run = ringRun({
    hand: (w, s, setCamera) => {
      const left = (AT - s) * MINUTES;
      if (left > 3 || left < 2.5) return null;
      const { parent, moon } = moonPlace(w);
      const camera = cameraOver(w.systems[RK].planets[RP].moons[0], parent);
      setCamera(camera);
      const p = screenOf(camera, moon);
      if (held === null) {
        held = p;
        L.fatedPress(w.live, w.sky, p.sx, p.sy, camera, W, H);
      }
      return { x: held.sx, y: held.sy, down: true };
    },
  });
  const during = run.sizes.filter((x) => x.s > AT - 2.98 / MINUTES && x.s < AT - 2.52 / MINUTES).map((x) => x.size);
  ok(during.length > 1000 && Math.min(...during) > during[0] - 0.01, `F4 (3): held still for 30 s its size does not fall (${during[0].toFixed(3)} to ${Math.min(...during).toFixed(3)})`);
}
{
  // (4) Ten pictures of pulling: a world has come a smaller share of the way to the hand than a moon (it is heavier).
  const travel = (kind) => {
    const run = ringRun({ kind, from: kind === 'ring' ? 5.5 : 10.5, hand: pull({ at: 3, to: 1.1, until: 3 - 10.5 / 3600, kind }) });
    const start = run.sizes.findIndex((x) => (AT - x.s) * MINUTES <= 3) - 1;
    return (run.sizes[start + 10].size - run.sizes[start].size) / (1.1 - run.sizes[start].size);
  };
  const [moon, world_] = [travel('ring'), travel('fall')];
  ok(moon > 0.8 && world_ < moon * 0.75, `F4 (4): after 10 pictures a world has come a smaller share of the way to the hand than a moon (${world_.toFixed(3)} against ${moon.toFixed(3)})`);
}
{
  // (5) Its system set loose before the sinking began: spared, already the reader's.
  const run = ringRun({ loose: true });
  ok(run.w.live.stopped.get(run.e.id) === L.STOPPED.spared, 'F4 (5): set loose before the sinking: SPARED, IT WAS ALREADY YOURS');
  // (6) A press on a moon that is not sinking is not taken.
  const w = world();
  liveOf(w, [event(1, 'ring', RK, RP, 0, AT, { floor: MOON_FLOOR(w) })]);
  frame(w, AT - 20 / MINUTES);
  const { parent, moon } = moonPlace(w);
  const camera = cameraOver(w.systems[RK].planets[RP].moons[0], parent);
  const p = screenOf(camera, moon);
  ok(!L.fatedPress(w.live, w.sky, p.sx, p.sy, camera, W, H), 'F4 (6): a press on a moon that is not sinking does what it does today');
}

console.log(`FATED F3+F4 live: ${claims} claims held`);
