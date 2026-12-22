/**
 * SECOND SUNS (docs/lanes/second-suns/BRIEF.md; app/lib/backdrops/cyclical/wander-play.ts and its lines in fated-live.ts, fated-hookup.ts
 * and crash-go.ts): a star that passes a system, and one that is caught for a while.
 *   1. the same place, light and size for two readers, after a reload and with the clock dragged back, to the last bit, whatever a
 *      galaxy's own TIME has done; and two readers in a whole galaxy of OMEGA's own (`--live`);
 *   2. never nearer than its dealt width, over 50 galaxies and more; a sinking one ends no nearer than its safe `pair`, and on the way
 *      in is never within 0.45 of a world's nearest distance of its orbit;
 *   3. it comes in from afar: no light at its first moment, a whole star no sooner than about a minute; no jump in its place, its
 *      light or its size from one picture to the next, through the whole of it, all three ends;
 *   4. all three ends: gone after LEAVES, there to the cycle's end after STAYS, on the pair's orbit after SINKS;
 *   5. a system born with two suns keeps them; the wanderer goes clear outside them, and one that would sink stays wide;
 *   6. a small, dim sun: red, smaller than its host, with less light than it;
 *   7. stopped: a PASS taken hold of goes its own way, outwards; a CAUGHT one let go outside its orbit leaves, let go on it goes back;
 *      stopped stays stopped after a reload and with the clock dragged back; the WELL pulls a PASS off its way;
 *   8. put back: after it, after `fatedRestore`, and where one was left on by somebody else, the systems are byte for byte as made;
 *      a system's `reach` never changes (the camera's arrival is framed by it);
 *   9. the lists of every other kind, with PASS and CAUGHT on and off;
 *  10. the words, and the mark: red and on the sun while it is there; the flight's key finds it, and nothing once it is gone;
 *  11. the picture (OMEGA's own, drawn): the second sun's cell brightens step by step and never switches on; with both off, no list has one
 *      and no system is written to;
 *  12. it pulls nothing: a system off its rails goes the very same way with one there as without.
 * Plants (SUNS_PLANT=name, or --plants): each must fail.
 * Run through `npm run checks -- --names check-omega-second-suns.cjs`.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const ts = require('typescript');

const OUT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const at = (f) => path.join(OUT, f);
const [WANDER, LIVE, HOOK, GO] = ['cyclical/wander-play.ts', 'cyclical/fated-live.ts', 'cyclical/fated-hookup.ts', 'cyclical/crash-go.ts'].map(at);
const PLANTS = {
  // One left on a system counts as a sun it was made with: the next reader's goes another way.
  'left-on-counts-as-made': [LIVE, 'system.companions?.filter((c) => !WANDERERS.has(c))', 'system.companions'],
  'through-the-worlds': [WANDER, 'const near = Math.max((e.wide ?? 0) * outer,', 'const near = Math.max(0.4 * outer,'],
  'sinks-through-them': [WANDER, 'export const SINK_OVER = (75 * Math.PI) / 180;', 'export const SINK_OVER = 0;'],
  'pair-too-near': [WANDER, 'put(w, k < 1 ? r : w.pair,', 'put(w, k < 1 ? r : w.pair * 0.8,'],
  'pair-by-a-stretched-orbit': [WANDER, 'inner < PAIR_NEAREST * (e.pair ?? 0)', 'false'],
  'switches-on': [WANDER, 'return [smooth(near / BRIGHTEN_S),', 'return [near > 0 ? 1 : 0,'],
  'disc-switches-on': [WANDER, 'smooth((near - BRIGHTEN_S) / SWELL_S)]', 'near > BRIGHTEN_S ? 1 : 0]'],
  'jumps-when-held': [WANDER, 'put(w, w.near, fell + rate * (t - FALL_S), 0, now);', 'put(w, w.near, rate * (t - FALL_S), 0, now);'],
  'from-math-random': [WANDER, 'const random = seeded(h >>> 0);', 'const random = Math.random;'],
  'moved-by-the-galaxys-time': [WANDER, 'm0: 0, n: 0 }, planets: []', 'm0: 0, n: 1 }, planets: []'],
  'restore-forgets': [LIVE, '  for (const one of live.wanderers.values()) takeOff(one);\n', ''],
  'restore-leaves-a-list': [LIVE, 'if (one.made === undefined) delete one.system.companions;', 'if (one.made === undefined) one.system.companions = [];'],
  'stopped-comes-back': [LIVE, 'one.now = live.stopped.has(e.id) ? null : wanderAt(one.w, t, kept);', 'one.now = wanderAt(one.w, t, kept);'],
  'stopped-after-a-reload': [LIVE, 'if (!(t > 0) || live.stopped.has(e.id)) continue;\n      const made', 'if (!(t > 0)) continue;\n      live.stopped.delete(e.id);\n      const made'],
  'let-go-inwards': [WANDER, 'const more = Math.max(outwards, w.near * LOOSE_SPEED) - outwards;', 'const more = 0;'],
  'nova-does-nothing': [LIVE, 'one.how === WHOLE && sky.sb.how[e.system] !== WHOLE', 'false'],
  'mark-lost-in-the-crowd': [LIVE, 'if (one.now !== null && !chosen.includes(one.w.event)) chosen.push(one.w.event);', ';'],
  'camera-fights-the-hand': [LIVE, 'const less = flight ? 1 : 0;', 'const less = 0;'],
  'mark-not-red-while-there': [HOOK, 'soon: on || m.left > 0', 'soon: m.left > 0'],
  'cannot-be-held': [LIVE, 'if (best === null) return sunPress(live, sky, x, y, camera, w, h);', 'if (best === null) return false;'],
  'well-does-nothing': [LIVE, 'if (d < WELL_REACH) letGo(', 'if (d < 0) letGo('],
  'dropped-by-the-cap-stays-on': [LIVE, '    takeOff(one);\n    live.wanderers.delete(id);', '    live.wanderers.delete(id);'],
  'among-the-other-suns': [WANDER, 'PAST_OTHERS * apart);', '0 * apart);'],
  'brighter-than-its-host': [WANDER, 'Math.min(between(random, WANDER_RED), system.heat)', '0.6'],
  'widens-the-visit': [LIVE, 'one.system.companions = one.suns = [', 'one.system.reach = one.w.near;\n    one.system.companions = one.suns = ['],
  'mark-on-the-first-sun': [LIVE, 'if (sun !== null) [target.x, target.y, target.z] = [sun.x, sun.y, sun.z];', ''],
  'off-the-top-of-the-picture': [GO, 'export const WANDER_VIEW = 0.3;', 'export const WANDER_VIEW = 0.6;'],
  'flight-loses-it': [GO, "if (key.startsWith(WANDER_KEY)) return WANDER_AT.of?.(sb, key.slice(WANDER_KEY.length)) ?? null;", ''],
  'dark-patch-on-a-tinted-desk': [HOOK, 'const under = pixels[py * w + px] || empty;', 'const under = pixels[py * w + px] || pixel(0, 0, 0);'],
  'cell-switches-on': [HOOK, 'onPage(mix(behind(pixels, w, h, x, y, empty), ink, light), empty);', 'ink;'],
};
const plant = process.env.SUNS_PLANT;

if (process.argv.includes('--plants')) {
  (async () => {
    const names = Object.keys(PLANTS);
    let bad = 0;
    const one = async () => {
      for (let name = names.shift(); name !== undefined; name = names.shift()) {
        const run = spawn(process.execPath, [__filename], { env: { ...process.env, SUNS_PLANT: name } });
        let said = '';
        run.stderr.on('data', (d) => (said += d));
        const status = await new Promise((done) => run.on('close', done));
        const why = (said.match(/AssertionError[^\n]*/) || [''])[0];
        const caught = status !== 0 && why !== '' && !why.includes('plant text found');
        console.log(`${caught ? 'caught' : 'MISSED'}: ${name} (${why.slice(0, 190)})`);
        if (!caught) bad += 1;
      }
    };
    await Promise.all([one(), one(), one()]);
    process.exit(bad === 0 ? 0 : 1);
  })();
  return;
}

function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
const cache = new Map();
function loadTs(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (plant !== undefined && PLANTS[plant][0] === file) {
    const [, from, to] = PLANTS[plant];
    assert.ok(code.includes(from), `plant text found: ${plant}`);
    code = code.replace(from, () => to);
  }
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (spec) => (spec.startsWith('.') ? loadTs(resolveTs(file, spec)) : require(spec));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const U = loadTs(at('starfieldplus/universe.ts'));
const P = loadTs(at('starfieldplus/powers.ts'));
const V = loadTs(at('cyclical/variety.ts'));
const B = loadTs(at('starfieldplus/beacons.ts'));
const F = loadTs(at('cyclical/fated.ts'));
const W = loadTs(WANDER);
const L = loadTs(LIVE);
const GOES = loadTs(GO);

let claims = 0;
const ok = (cond, what) => {
  assert.ok(cond, what);
  claims += 1;
  console.log(`  ok   ${what}`);
};
const json = (x) => JSON.stringify(x);
const shipped = { ...F.BRIEF };
const BURNING = { ignite: -3, tau: 10, swallow: Infinity };
const SYSTEMS = { dwarf: 96, spiral: 224, giant: 320 };
const KINDS = ['dwarf', 'spiral', 'giant'];
/** Galaxy `g` as made: its systems (pairs and triples among them), and its list with every kind on. */
const galaxy = (g) => {
  const kind = KINDS[g % 3];
  const made = U.makeUniverse(1998 + g * 7).slice(0, SYSTEMS[kind]);
  const systems = V.dealVariety(made, { seed: 40 + g, count: made.length }).systems;
  return { kind, seed: 3000 + g * 7919, n: g % 9, systems };
};
const listOf = (g, on = true) => {
  Object.assign(F.BRIEF, { pass: on, caught: on, spike: true });
  const list = F.fatedOf(g.seed, g.n, g.kind, g.systems, BURNING);
  Object.assign(F.BRIEF, shipped);
  return list;
};
const store = () => {
  const kept = [];
  return { kept, load: (then) => then([...kept]), save: (codes) => kept.push(...codes) };
};
const MIN = 60;
const DT = 1 / 60;

// ---- The wanderers of 50 galaxies ----
const galaxies = Array.from({ length: 50 }, (_, g) => galaxy(g));
const all = [];
for (const g of galaxies) {
  g.list = listOf(g);
  for (const e of g.list) if (W.isWanderer(e)) all.push({ g, e, system: g.systems[e.system], w: W.wanderOf(e, g.systems[e.system], g.systems[e.system].companions) });
}
const ENDS = { leaves: 0, stays: 0, sinks: 0 };
for (const a of all) if (a.e.kind === 'caught') ENDS[a.w.end] += 1;
// (A sinking one is about one caught in ten: more galaxies until there are three.)
for (let g = 50; ENDS.sinks < 12 && g < 400; g += 1) {
  const more = galaxy(g);
  for (const e of listOf(more)) if (e.kind === 'caught' && e.end === 'sinks') {
    const w = W.wanderOf(e, more.systems[e.system], more.systems[e.system].companions);
    if (w.end === 'sinks') all.push({ g: more, e, system: more.systems[e.system], w }), (ENDS.sinks += 1);
  }
}
ok(all.length > 100 && ENDS.leaves > 0 && ENDS.stays > 0 && ENDS.sinks >= 3, `the second suns of 50 galaxies and more: ${all.filter((a) => a.e.kind === 'pass').length} that pass, ${ENDS.leaves} caught that leave, ${ENDS.stays} that stay, ${ENDS.sinks} that sink`);

/** Its place each `every` seconds from its moment to past its end. */
const lastOf = (w) => Math.min(W.wanderEnds(w), (w.event.minutes ?? 0) * 60 + 400);
const copy = (now) => (now === null ? null : { ...now });

// ---- 1. pure ----
{
  let same = true;
  for (const { e, system, w } of all) {
    const again = W.wanderOf(JSON.parse(json(e)), JSON.parse(json(system)), JSON.parse(json(system.companions ?? [])));
    for (let j = 0; j < 40; j += 1) {
      const t = (((j * 17) % 40) / 40) * lastOf(w) + 0.123;
      same = same && json(copy(W.wanderAt(w, t))) === json(copy(W.wanderAt(again, t)));
    }
  }
  ok(same, '1: two readers have the same sun at the same moment, to the last bit, in whatever order the moments are asked');
}

// ---- 2. never among the worlds ----
{
  let least = Infinity;
  let sunk = Infinity;
  for (const { e, system, w } of all) {
    const outer = Math.max(...system.planets.map((p) => p.a));
    const far = Math.max(...system.planets.map((p) => p.a * (1 + p.e)));
    const dealt = e.wide * outer;
    assert.ok(dealt > far, '2: the dealt width is past the farthest any world goes');
    for (let t = 0.5; t < lastOf(w); t += 1) {
      const now = W.wanderAt(w, t);
      if (now === null) continue;
      const d = Math.hypot(now.x, now.y, now.z);
      if (now.doing !== 'sinks' && now.doing !== 'pair') {
        least = Math.min(least, d / dealt);
        assert.ok(d >= dealt * (1 - 1e-9), `2: ${e.kind} ${e.id} is ${(d / outer).toFixed(3)} outermost orbits off, dealt ${e.wide.toFixed(3)}`);
        continue;
      }
      assert.ok(d >= e.pair * (1 - 1e-9), `2: a sinking one ${d.toFixed(4)} from its first sun, the list's safe pair ${e.pair.toFixed(4)}`);
      for (const p of system.planets) for (let m = 0; m < 24; m += 1) {
        const c = (m / 24) * Math.PI * 2;
        const x = p.a * (Math.cos(c) - p.e);
        const y = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(c);
        const gap = Math.hypot(p.px * x + p.qx * y - now.x, p.py * x + p.qy * y - now.y, p.pz * x + p.qz * y - now.z);
        sunk = Math.min(sunk, gap / (p.a * (1 - p.e)));
        assert.ok(gap > 0.45 * p.a * (1 - p.e), `2: a sinking one (${e.id}, ${now.doing}, ${(t - e.minutes * 60).toFixed(0)} s, ${(d / p.a).toFixed(2)} out, its orbit's e ${p.e.toFixed(2)}) comes within ${(gap / (p.a * (1 - p.e))).toFixed(2)} of a world's nearest distance of its orbit`);
      }
    }
  }
  ok(least >= 1 - 1e-9, `2: ${all.length} of them, never nearer than the dealt width (the nearest ${least.toFixed(4)} of it)`);
  ok(sunk > 0.45, `2: a sinking one goes over the worlds: never within ${sunk.toFixed(2)} of a world's nearest distance from its sun of its orbit, and ends at the safe pair`);
}

// ---- 3. no jump ----
{
  let [far, light, size] = [0, 0, 0];
  for (const { e, w } of all) {
    assert.equal(W.wanderAt(w, 0), null, '3: nothing at its moment');
    let was = null;
    const ends = lastOf(w);
    let whole = -1;
    for (let t = DT; t < ends + 1; t += DT * 3) {
      const now = copy(W.wanderAt(w, t));
      if (now === null) {
        assert.ok(was === null || was.light < 0.001, `3: ${e.kind} goes at light ${was?.light}`);
        was = null;
        continue;
      }
      if (was === null) assert.ok(now.light < 0.001 && now.radius === 0, `3: a sun that switches on: ${e.kind} is there at light ${now.light.toFixed(3)} in its first picture`);
      else {
        const step = Math.hypot(now.x - was.x, now.y - was.y, now.z - was.z);
        far = Math.max(far, step / w.near);
        light = Math.max(light, Math.abs(now.light - was.light));
        size = Math.max(size, Math.abs(now.radius - was.radius));
        assert.ok(step < 0.02 * w.near, `3: ${e.kind} ${e.id} jumps ${(step / w.near).toFixed(3)} of its orbit in a picture (${now.doing}, ${t.toFixed(1)} s)`);
        assert.ok(Math.abs(now.light - was.light) < 0.01 && Math.abs(now.radius - was.radius) < 0.02, `3: its light or size jumps (${t.toFixed(1)} s)`);
      }
      if (whole < 0 && now.light >= 0.98) whole = t;
      was = now;
    }
    assert.ok(whole > 45 && whole < 75, `3: a whole star after ${whole.toFixed(0)} s`);
  }
  ok(true, `3: it brightens over about a minute, and nothing jumps: at most ${(far * 100).toFixed(2)}% of its orbit, ${light.toFixed(4)} of its light and ${size.toFixed(4)} of its size in three steps`);
}

// ---- 4. the ends ----
{
  for (const { e, w } of all) {
    const held = e.minutes * 60;
    if (e.kind === 'pass') {
      assert.ok(W.wanderAt(w, 179) !== null && W.wanderAt(w, 180.1) === null, '4: a PASS is gone after its 3 minutes');
      continue;
    }
    assert.equal(W.wanderAt(w, held - 1).doing, 'held', '4: held to the end of its minutes');
    if (w.end === 'leaves') assert.ok(W.wanderAt(w, held + W.LEAVE_S + 1) === null, '4: LEAVES: gone');
    if (w.end === 'stays') assert.equal(W.wanderAt(w, 3 * 3600).doing, 'held', '4: STAYS: there to the end of the cycle');
    if (w.end === 'sinks') {
      const now = W.wanderAt(w, held + W.SINK_S + 60);
      assert.ok(now.doing === 'pair' && Math.abs(Math.hypot(now.x, now.y, now.z) - e.pair) < 1e-9 * e.pair, '4: SINKS: on the pair the list says');
    }
  }
  ok(true, '4: all three ends: gone, there to the end, and a close pair');
}

// ---- 5 and 6. with other suns; small and dim ----
{
  let born = 0;
  for (const { e, system, w } of all) {
    const others = system.companions ?? [];
    const apart = others.reduce((m, c) => Math.max(m, c.orbit.a * (1 + c.orbit.e)), 0);
    if (others.length > 0) {
      born += 1;
      assert.ok(w.near >= 1.5 * apart, `5: ${(w.near / apart).toFixed(2)} times as far out as the other sun goes`);
      assert.ok(w.end !== 'sinks', '5: no third sun sinks to a close pair');
    }
    const lights = (r, h) => B.lightOfSun(r, V.kelvinOf(h));
    assert.ok(w.radius <= 0.8 * system.radius + 1e-9 && w.radius <= 0.72 && lights(w.radius, w.heat) <= 0.65 * lights(system.radius, system.heat), `6: ${w.radius.toFixed(2)} across, light ${lights(w.radius, w.heat).toFixed(3)}`);
    assert.ok(Math.floor(w.heat * 6) === 0, '6: red, the coolest of the six colours');
    void e;
  }
  ok(born >= 5, `5: ${born} come to a system born with two suns or three: clear outside them, and none sinks there`);
  ok(true, '6: every one small (0.72 across at most, 0.8 of its host), dim (under two thirds of its host\'s light) and red');
}

// ---- A live galaxy of the check's own ----
const RANDOM = () => 0.5;
const cameraOn = () => {
  const c = U.newCamera ? U.newCamera() : { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, focal: 300, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
  return c;
};
/** The galaxy played for one reader: `one` event of it only, on systems of its own copy. */
function reader(g, e, kept = store(), systems = structuredClone(g.systems)) {
  const sb = P.newSandbox(systems.length);
  const r = { systems, sb, t: 0, kept, camera: cameraOn(), pointer: null };
  r.sky = { systems, sb, time: () => r.t };
  r.live = L.newFatedLive(g.seed, g.n, [e], systems, kept);
  r.at = (sec, dt = 0) => {
    r.t += dt;
    L.fatedStep(r.live, r.sky, e.at + sec / 3600, MIN, { near: () => true, pointer: r.pointer, camera: r.camera, w: 320, h: 180, random: RANDOM });
    return systems[e.system].companions?.at(-1);
  };
  r.off = () => (systems[e.system].companions ?? []).length === (g.systems[e.system].companions ?? []).length;
  r.place = () => {
    const c = systems[e.system].companions.at(-1);
    const out = { x: 0, y: 0, z: 0 };
    U.placeOnOrbit(c.orbit, r.t, out);
    return out;
  };
  return r;
}
const pick = (kind, end, others = false) => all.find((a) => a.e.kind === kind && a.w.end === end && (a.system.companions !== undefined) === others);
const [PASS, LEAVES, STAYS, SINKS] = [pick('pass', 'leaves'), pick('caught', 'leaves'), pick('caught', 'stays'), pick('caught', 'sinks')];

// ---- 1b. two readers live, one with a fast TIME, one come late, one dragged back ----
for (const [name, { g, e }] of Object.entries({ PASS, LEAVES, SINKS })) {
  const [a, b, c] = [reader(g, e), reader(g, e), reader(g, e)];
  const end = name === 'PASS' ? 170 : e.minutes * 60 + 60;
  for (let t = -5; t < end; t += 1) a.at(t, 1 / 60);
  const mine = a.at(end, 1 / 60);
  b.t = 12345.6;
  const theirs = b.at(end, 40);
  for (const t of [end + 5, 30, end - 3, 80, end]) c.at(t, 3);
  const dragged = c.systems[e.system].companions.at(-1);
  assert.ok(json(mine) === json(theirs) && json(mine) === json(dragged), `1: ${name}: watched from the start, come late with another TIME, and dragged back: the same sun`);
  assert.ok(json(a.place()) === json(b.place()), `1: ${name}: and it is drawn at the same place`);
}
ok(true, '1: played live: a reader from the start, one come late on another TIME and one who dragged the clock have it in the same place, to the last bit');

// ---- 7. stopped ----
/** The camera square on to the wanderer's plane, `far` out; and the cell a place of the system falls on. */
function lookAt(r, a, far) {
  const s = r.systems[a.e.system];
  const { p, q } = a.w;
  const n = { x: p.y * q.z - p.z * q.y, y: p.z * q.x - p.x * q.z, z: p.x * q.y - p.y * q.x };
  Object.assign(r.camera, { x: s.x - n.x * far, y: s.y - n.y * far, z: s.z - n.z * far, yaw: Math.atan2(n.x, n.z), pitch: Math.asin(Math.max(-1, Math.min(1, n.y))) });
  U.aimCamera(r.camera);
  return (v) => {
    const at2 = { sx: 0, sy: 0, depth: 0 };
    U.project(r.camera, s.x + v.x, s.y + v.y, s.z + v.z, 320, 180, at2);
    return { x: at2.sx, y: at2.sy };
  };
}
const dist = (v) => Math.hypot(v.x, v.y, v.z);
function hold(a, from, out, steps, kept) {
  const r = reader(a.g, a.e, kept);
  for (let t = from - 1; t < from; t += DT) r.at(t, DT);
  const see = lookAt(r, a, a.w.near * 6);
  const place = r.place();
  const cell = see(place);
  const took = L.fatedPress(r.live, r.sky, cell.x, cell.y, r.camera, 320, 180);
  const to = see({ x: place.x * out, y: place.y * out, z: place.z * out });
  r.pointer = { ...to, down: true };
  let t = from;
  let least = Infinity;
  for (let j = 0; j < steps; j += 1) {
    r.at((t += DT), DT);
    least = Math.min(least, dist(r.place()) / a.w.near);
  }
  const heldAt = dist(r.place()) / a.w.near;
  r.pointer = { ...to, down: false };
  let was = r.place();
  let jump = 0;
  for (let j = 0; j < 240; j += 1) {
    r.at((t += DT), DT);
    if (r.off()) break;
    const now = r.place();
    least = Math.min(least, dist(now) / a.w.near);
    jump = Math.max(jump, Math.hypot(now.x - was.x, now.y - was.y, now.z - was.z) / a.w.near);
    was = now;
  }
  return { r, t, took, heldAt, least, jump, after: r.off() ? NaN : dist(r.place()) / a.w.near };
}
{
  // A CAUGHT one pulled out and let go: it leaves, and is gone for good.
  const kept = store();
  const h = hold(LEAVES, 300, 2, 120, kept);
  assert.ok(h.took, '7: a press on a caught sun takes hold of it');
  assert.ok(h.heldAt > 1.5, `7: held out at ${h.heldAt.toFixed(2)} of its orbit, after the hand`);
  assert.ok(h.r.live.stopped.has(LEAVES.e.id) && kept.kept.length === 1 && h.after > h.heldAt, `7: let go outside its orbit it leaves (${h.after.toFixed(2)} and going)`);
  assert.ok(h.least >= 1 - 1e-9 && h.jump < 0.03, `7: never inside its orbit (${h.least.toFixed(3)}), no jump as it is let go (${h.jump.toFixed(3)})`);
  let nearest = Infinity;
  for (let t = h.t; t < h.t + 100; t += 0.5) if (h.r.at(t, 0) !== undefined && !h.r.off()) nearest = Math.min(nearest, dist(h.r.place()) / LEAVES.w.near);
  assert.ok(h.r.off() && nearest >= 1, '7: and it is gone soon after, and never came in');
  h.r.at(300, 0);
  assert.ok(h.r.off(), '7: with the clock dragged back to before it was let go, it is still stopped');
  const again = reader(LEAVES.g, LEAVES.e, kept);
  for (const t of [30, 300, 500]) {
    again.at(t);
    assert.ok(again.off(), '7: and after a reload it never comes');
  }
  // (The reader's store answers a moment after the galaxy is come into: one already in the sky then is taken off.)
  let answer = () => {};
  const slow = reader(LEAVES.g, LEAVES.e, { load: (then) => (answer = () => then([...kept.kept])), save: () => {} });
  slow.at(300);
  assert.ok(!slow.off(), '7: there until the store has answered');
  answer();
  slow.at(301);
  assert.ok(slow.off(), '7: and gone once it has: a stopped one does not come back');
  // Let go on its orbit: it goes back, and is not stopped.
  const back = hold(LEAVES, 300, 1.03, 60);
  const plain = reader(LEAVES.g, LEAVES.e);
  plain.at(back.t);
  assert.ok(!back.r.live.stopped.has(LEAVES.e.id) && json(back.r.place()) === json(plain.place()), '7: let go on its orbit it is back on it, not stopped, to the bit');
  const inwards = hold(LEAVES, 300, 0.2, 60);
  assert.ok(inwards.least >= 1 - 1e-6 && !inwards.r.live.stopped.has(LEAVES.e.id), '7: pushed inwards it stays on its orbit: nobody can put it among the worlds');
  ok(true, `7: a CAUGHT sun taken hold of follows the hand out (to ${h.heldAt.toFixed(2)} orbits), let go there it leaves for good; let go on its orbit it goes back; it cannot be pushed in`);
}
{
  const kept = store();
  const h = hold(PASS, 80, 1.2, 40, kept);
  assert.ok(h.took && h.r.live.stopped.has(PASS.e.id) && kept.kept.length === 1, '7: a PASS taken hold of is stopped');
  assert.ok(h.least >= 1 - 1e-9 && h.jump < 0.03, `7: and goes its own way outside the worlds (${h.least.toFixed(3)}, ${h.jump.toFixed(3)})`);
  const again = reader(PASS.g, PASS.e, kept);
  again.at(100);
  assert.ok(again.off(), '7: a PASS stays stopped after a reload');
  // The WELL near it.
  const w = reader(PASS.g, PASS.e);
  w.at(70);
  const [s, p] = [w.systems[PASS.e.system], w.place()];
  w.sb.well = { x: s.x + p.x * 0.1, y: s.y + p.y * 0.1, z: s.z + p.z * 0.1 };
  let least = Infinity;
  for (let t = 70; t < 200; t += 0.25) {
    w.at(t);
    if (!w.off()) least = Math.min(least, dist(w.place()) / PASS.w.near);
  }
  assert.ok(w.live.stopped.has(PASS.e.id) && least >= 1 - 1e-9 && w.off(), '7: the WELL pulls a PASS off its way, never in among the worlds, and it goes');
  // Its first sun blown up beside it.
  const b = reader(PASS.g, PASS.e);
  for (let t = 60; t < 70; t += 0.25) b.at(t);
  P.nova(b.sb, b.systems[PASS.e.system], PASS.e.system, 8, 0, RANDOM);
  b.at(70.25);
  const from = dist(b.place());
  b.at(80);
  assert.ok(b.live.stopped.has(PASS.e.id) && dist(b.place()) > from, '7: a NOVA of its first sun pushes a PASS off, outwards');
  ok(true, '7: a PASS taken hold of, pulled by the WELL or pushed by a NOVA, goes its own way in this copy only and stays stopped');
}
{
  // One sinking, taken over the worlds: let go it leaves over them.
  const from = SINKS.e.minutes * 60 + 80;
  const h = hold(SINKS, from, 1, 30);
  assert.ok(h.took && h.r.live.stopped.has(SINKS.e.id), '7: a sinking sun can be stopped too');
  let nearest = Infinity;
  for (let t = h.t; t < h.t + 100; t += 0.5) {
    h.r.at(t);
    if (h.r.off()) break;
    const at2 = h.r.place();
    for (const p of SINKS.system.planets) for (let m = 0; m < 24; m += 1) {
      const [c, q] = [Math.cos((m / 24) * Math.PI * 2) * p.a, Math.sin((m / 24) * Math.PI * 2) * p.a];
      nearest = Math.min(nearest, Math.hypot(p.px * c + p.qx * q - at2.x, p.py * c + p.qy * q - at2.y, p.pz * c + p.qz * q - at2.z) / p.a);
    }
  }
  ok(h.r.off() && nearest > 0.4, `7: a sinking sun taken hold of and let go leaves over the worlds (never within ${nearest.toFixed(2)} of a world's own distance)`);
}

// ---- 8. put back ----
{
  for (const a of [PASS, LEAVES, STAYS, SINKS, pick('pass', 'leaves', true)]) {
    const r = reader(a.g, a.e);
    const made = json(a.g.systems);
    const reach = r.systems[a.e.system].reach;
    r.at(100);
    assert.ok(!r.off(), '8: it is on');
    assert.equal(r.systems[a.e.system].reach, reach, '8: a system is framed as it was: its reach is the same with a second sun there');
    assert.equal(json(r.systems[a.e.system].companions.slice(0, -1)), json(a.g.systems[a.e.system].companions ?? []), '8: the suns it was born with are there as they were');
    L.fatedRestore(r.live);
    assert.equal(json(r.systems), made, '8: put back, the galaxy is byte for byte as made');
    r.at(100);
    r.at(-30);
    assert.equal(json(r.systems), made, '8: and with the clock dragged to before it');
    if (a.w.end === 'leaves') {
      r.at(100);
      r.at(lastOf(a.w) + 5);
      assert.equal(json(r.systems), made, '8: and after it');
    }
    // One left on by somebody else (a page that went away without a word): the next reader's list and sun are the same.
    r.at(100);
    const next = reader(a.g, a.e, store(), r.systems);
    const fresh = reader(a.g, a.e);
    assert.equal(json(next.at(120)), json(fresh.at(120)), '8: one left on a system changes nobody\'s sun');
    // (The list reads no companions as it is dealt today: this holds it to that.)
    Object.assign(F.BRIEF, { pass: true, caught: true, spike: true });
    assert.equal(json(F.fatedOf(a.g.seed, a.g.n, a.g.kind, r.systems, BURNING)), json(F.fatedOf(a.g.seed, a.g.n, a.g.kind, a.g.systems, BURNING)), '8: nor anybody\'s list');
    Object.assign(F.BRIEF, shipped);
    L.fatedRestore(next.live);
    assert.equal(json(r.systems), made, '8: and is gone with the next restore');
  }
  // Another CYCLE length caps the list otherwise: one no longer in it is taken off.
  const r = reader(PASS.g, PASS.e);
  r.at(100);
  r.live.all = [];
  r.live.cappedFor = NaN;
  r.at(101);
  ok(r.off(), '8: put back byte for byte: by the restore, after it, dragged to before it, left on by another, and dropped by another CYCLE length');
}

// ---- 9. the other kinds' lists ----
{
  for (const g of galaxies) {
    const [on, off] = [listOf(g), listOf(g, false)];
    assert.ok(!off.some(W.isWanderer), '9: off, none is dealt');
    const others = (list) => list.filter((e) => !W.isWanderer(e));
    const slots = new Set(on.filter(W.isWanderer).map((e) => e.id));
    // (One's own slot goes back to an old kind: every event in no such slot is there either way.)
    assert.equal(json(others(on).map((e) => [e.id, e.at])), json(off.filter((e) => !slots.has(e.id)).map((e) => [e.id, e.at])), '9: every other event at its own moment, on or off');
    assert.equal(json(others(on).filter((e) => e.kind === 'spike')), json(off.filter((e) => e.kind === 'spike')), '9: and every spike the same');
  }
  ok(true, '9: over 50 galaxies every other event keeps its place in the list and its moment, and every SPIKE is the same, on or off');
}

// ---- 10. words, mark, flight ----
{
  const r = reader(LEAVES.g, LEAVES.e);
  r.at(390);
  const held = LEAVES.e.minutes;
  const words = W.wanderWords(LEAVES.w, 390);
  assert.equal(words, `CAUGHT 6 MIN AGO · LEAVES IN ${Math.ceil(held - 6.5)}`, '10: the words while it is held');
  const [mark] = L.fatedMarks(r.live, r.sky, r.live.s, MIN, true);
  const s = r.systems[LEAVES.e.system];
  const p = r.place();
  assert.ok(mark.now !== undefined && mark.now.words === words && Math.hypot(mark.x - s.x - p.x, mark.y - s.y - p.y, mark.z - s.z - p.z) < 1e-9, '10: its mark is on it');
  const where = L.wandererAt(r.live, r.sky, LEAVES.e.id);
  GOES.WANDER_AT.of = (sb, id) => (sb === r.sb ? L.wandererAt(r.live, r.sky, id) : null);
  assert.equal(json(GOES.bodyAt(r.sb, r.systems, GOES.WANDER_KEY + LEAVES.e.id)), json(where), '10: the flight finds it by its key');
  // The flight: both suns in the view, all the way; and for the one that stands most above its sun, seen from where the two lie one over the other.
  const up = (a) => { const now = W.wanderAt(a.w, 390); return Math.abs(now.y) / Math.hypot(now.x, now.y, now.z); };
  const STEEP = all.filter((a) => a.e.kind === 'caught' && a.w.end === 'leaves').sort((a, b) => up(b) - up(a))[0];
  assert.ok(up(STEEP) > 0.8, `10: one that stands well above its sun (${up(STEEP).toFixed(2)})`);
  for (const a of [LEAVES, STEEP]) {
    const f = reader(a.g, a.e);
    f.at(390);
    const [q, sun] = [f.place(), f.systems[a.e.system]];
    const flat = Math.hypot(q.x, q.z) || 1;
    const camera = { ...f.camera, x: sun.x + q.x / 2 + (q.x / flat) * 60, y: sun.y + q.y / 2, z: sun.z + q.z / 2 + (q.z / flat) * 60 };
    GOES.WANDER_AT.of = (sb, id) => (sb === f.sb ? L.wandererAt(f.live, f.sky, id, true) : null);
    const go = GOES.startGo({ key: 'fated:x', soon: true, who: [GOES.WANDER_KEY + a.e.id, `s${a.e.system}`], x: sun.x + q.x / 2, y: sun.y + q.y / 2, z: sun.z + q.z / 2, t: 1e9 }, camera, 1, 1);
    for (let t = 390, j = 0; j < 900; j += 1) {
      f.at((t += DT));
      GOES.stepGo(go, f.sb, f.systems, camera, 0, DT, 1, 320);
      if (j < 300) continue;
      U.aimCamera(camera);
      for (const v of [L.wandererAt(f.live, f.sky, a.e.id), sun]) {
        const cell = { sx: 0, sy: 0, depth: 0 };
        U.project(camera, v.x, v.y, v.z, 320, 180, cell);
        assert.ok(cell.depth > 0 && cell.sx > 0 && cell.sx < 320 && cell.sy > 18 && cell.sy < 162, `10: both suns in the picture while it is followed (${cell.sx.toFixed(0)}, ${cell.sy.toFixed(0)})`);
      }
    }
  }
  r.at(lastOf(LEAVES.w) + 5);
  const [gone] = L.fatedMarks(r.live, r.sky, r.live.s, MIN, true);
  assert.ok(gone.now === undefined && gone.x === s.x && L.wandererAt(r.live, r.sky, LEAVES.e.id) === null, '10: gone, its mark is on its system');
  assert.ok(W.wanderWords(STAYS.w, 60 * 30).endsWith('IT STAYED') && /PASSING NOW · GONE IN 2/.test(W.wanderWords(PASS.w, 70)) && W.wanderWords(PASS.w, -5) === '', '10: a PASS\'s and a stayer\'s words');
  ok(true, `10: "${words}"; its mark is on it, and the flight from the mark keeps it and its first sun in the picture`);
}

// ---- 12. it pulls nothing ----
{
  const run = (on) => {
    const r = reader(LEAVES.g, LEAVES.e);
    const k = LEAVES.e.system;
    P.releasePlanets(r.sb, r.systems[k], k, 8, 0, 1);
    for (let j = 0; j < 600; j += 1) {
      if (on) r.at(300 + j / 60);
      P.stepSandbox(r.sb, r.systems, r.systems.length, 8, j / 60, 1 / 60, 1, RANDOM);
    }
    return json([r.sb.free.map((b) => [b.x, b.y, b.z, b.vx, b.vy, b.vz]), r.sb.off[k * 3]]);
  };
  const without = run(false);
  ok(without.length > 40 && run(true) === without, '12: a system set loose from its rails goes the very same way with a second sun there: it pulls nothing');
}

// ---- 11. OMEGA's own galaxy, drawn ----
{
  const E = loadTs(at('engine.ts'));
  const K = loadTs(at('knobs.ts'));
  const S = loadTs(at('cyclical/sim.ts'));
  const C = loadTs(at('cyclical/cycle.ts'));
  const D = loadTs(at('cyclical/dive.ts'));
  const H = loadTs(HOOK);
  const SP = loadTs(at('starfieldplus/sim.ts'));
  const { CYCLICAL_DEF } = loadTs(at('cyclical/def.ts'));
  let clock = 0;
  let perf = 0;
  S.CYCLICAL_CLOCK.now = () => clock;
  S.CYCLICAL_CLOCK.perf = () => (perf += 0.25);
  const [CYCLE, DOT] = [200, 3];
  const env = { w: 320, h: 180, pointer: null, solids: [], random: RANDOM, ground: 0 };
  const v = K.parseValues(CYCLICAL_DEF, { ...CYCLICAL_DEF.defaults, twinkle: 0, crowd: 0 });
  const into = (share) => {
    clock = C.CYCLE_EPOCH + (CYCLE + share) * 3_600_000;
    const state = D.omegaEngine.init(env, v);
    D.omegaEngine.step(state, v, env);
    D.dive(state, DOT, v, env);
    for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) D.omegaEngine.step(state, v, env);
    D.omegaEngine.step(state, v, env);
    return state;
  };
  Object.assign(F.BRIEF, { pass: false, caught: false, spike: true });
  const off = into(0.5);
  const live0 = H.FATED_OF.get(off.galaxy);
  assert.ok(!live0.all.some(W.isWanderer) && live0.wanderers.size === 0, '11: off, no galaxy has one');
  Object.assign(F.BRIEF, { pass: true, caught: true });
  const first = into(0.5);
  const e = H.FATED_OF.get(first.galaxy).events.find((x) => x.kind === 'caught');
  assert.ok(e !== undefined, '11: a caught sun in the galaxy gone into');
  const stepAt = (state, sec) => {
    clock = C.CYCLE_EPOCH + (CYCLE + e.at + sec / 3600) * 3_600_000;
    D.omegaEngine.step(state, v, env);
  };
  const state = into(e.at - 20 / 3600);
  SP.goTo(state.galaxy, e.system, v);
  for (let j = 0; j < 900; j += 1) stepAt(state, -15 + j / 60);
  // (Far enough out for its way in to cross the picture; its brightest cell round where it is, second by second.)
  state.galaxy.visit.zoom *= 5;
  const palette = Object.fromEntries(E.DYES.map((name) => [name, E.pixel(255, name === 'tangerine' ? 147 : 157, name === 'tangerine' ? 104 : 162)]));
  const pixels = new Uint32Array(320 * 180);
  const live = H.FATED_OF.get(state.galaxy);
  const light = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
  const seen = [];
  for (let sec = 1; sec <= 75; sec += 1) {
    for (let j = 1; j <= 4; j += 1) stepAt(state, sec - 1 + j / 4);
    D.omegaEngine.render(state, v, pixels, palette, env);
    const sun = L.fatedSeen(live, H.fatedSky(state.galaxy), state.galaxy.camera, 320, 180).suns[0];
    if (sun === undefined || sun.at === null) continue;
    const [x, y] = [Math.floor(sun.at.x), Math.floor(sun.at.y)];
    if (x < 1 || y < 1 || x > 318 || y > 178) continue;
    seen.push([sec, sun.light, light(pixels[y * 320 + x])]);
  }
  assert.ok(seen.length > 30, `11: seen for ${seen.length} s of its coming`);
  const early = seen.filter(([, l]) => l < 0.12).map(([, , c]) => c);
  const full = seen.filter(([, l]) => l > 0.98).map(([, , c]) => c);
  const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  assert.ok(early.length > 0 && full.length > 0 && mean(early) < 0.45 * mean(full), `11: a cell that switches on: ${mean(early).toFixed(0)} in its first seconds, ${mean(full).toFixed(0)} when it is whole`);
  // On a theme's tinted desk an empty cell shows the desk: its glow is laid over that, and leaves no dark patch.
  {
    const tinted = E.pixel(48, 20, 6);
    env.ground = tinted;
    stepAt(state, 75.1);
    D.omegaEngine.render(state, v, pixels, palette, env);
    const sun = L.fatedSeen(live, H.fatedSky(state.galaxy), state.galaxy.camera, 320, 180).suns[0];
    let [dark, lit] = [0, 0];
    for (let y = Math.floor(sun.at.y) - 20; y <= sun.at.y + 20; y += 1) for (let x = Math.floor(sun.at.x) - 20; x <= sun.at.x + 20; x += 1) {
      if (x < 0 || y < 0 || x >= 320 || y >= 180) continue;
      const c = pixels[y * 320 + x];
      if (c !== 0 && light(c) < 0.9 * light(tinted)) dark += 1;
      if (light(c) > 1.3 * light(tinted)) lit += 1;
    }
    assert.ok(lit > 40 && dark < 4, `11: a dark patch round it on a tinted desk (${dark} cells darker than the desk, ${lit} lit)`);
    env.ground = 0;
  }
  // Its mark as the page has it: kept, red, whatever has come since, and named for the flight.
  const markOf = () => H.fatedCandidates(state.galaxy, 0, 1, 1e9).find((c) => c.key === `fated:${e.id}`);
  let mark = markOf();
  assert.ok(mark !== undefined && mark.soon && mark.who[0] === GOES.WANDER_KEY + e.id && mark.t > 0, '11: its mark is red while it is there, and names it');
  live.events.unshift(...Array.from({ length: 9 }, (_, i) => ({ ...e, kind: 'comet', id: `x.0.${900 + i}`, at: live.s - 1e-6 })));
  live.events.sort((a, b) => a.at - b.at);
  assert.ok(markOf() !== undefined, '11: nine crashes later it still has its mark');
  live.events = live.events.filter((x) => !x.id.startsWith('x.'));
  // Held out from its orbit: the flight's place for it does not move with the hand.
  const own = GOES.bodyAt(state.galaxy.sb, state.galaxy.systems, mark.who[0]);
  live.wanderers.get(e.id).off = { x: 5, y: 0, z: 0 };
  stepAt(state, 75);
  const held = GOES.bodyAt(state.galaxy.sb, state.galaxy.systems, mark.who[0]);
  assert.ok(own !== null && Math.hypot(held.x - own.x, held.y - own.y, held.z - own.z) < 0.5, '11: the flight holds still while the hand moves it');
  stepAt(state, e.minutes * 60 + 200);
  mark = markOf();
  assert.ok(mark === undefined || (!mark.soon && !mark.who[0].startsWith(GOES.WANDER_KEY)), '11: gone, its mark is a past one');
  // Two readers in the whole galaxy: one from the start, one come in later.
  stepAt(state, 400);
  const late = into(e.at + 395 / 3600);
  stepAt(late, 400);
  assert.equal(json(late.galaxy.systems[e.system].companions), json(state.galaxy.systems[e.system].companions), '11: two readers in the whole galaxy have the same second sun');
  Object.assign(F.BRIEF, shipped);
  ok(true, `11: drawn in OMEGA's own galaxy: its cell goes from ${mean(early).toFixed(0)} to ${mean(full).toFixed(0)} as it brightens; the same for a reader come late; off, none`);
}

console.log(`check-omega-second-suns: ok (${claims} held)`);
