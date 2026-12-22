// FOLLOW AN EYE WORLD (Luke, 2026-12-22; docs/lanes/missing-white/BRIEF.md, piece 2): FOLLOW goes to EYE worlds, and the view keeps up with them.
// The engine itself, stepped as OMEGA's galaxies are. Files: app/lib/backdrops/starfieldplus/keys.ts ('follow'), flights.ts (keepDay, keepEye, letEyeGo).
//   GOES    in every system, FOLLOW's round is the round it had, with the EYE worlds its sun has not swallowed added and nothing else
//   SIGHT   30 seconds on each EYE world of three galaxies: the eye stays on the side seen, most of the time well round to the front
//   LIMIT   the view turns no faster than 1.5 times the world goes round on average (or the old limit); every other planet at the old limit
//   SMOOTH  its turning never changes by a jump: setting off, arriving, a drag taken and let go, TIME changed under it, time turned back
//   PRESS   a press that turns nothing leaves it kept up with after
//   FAST    with TIME so high the world whirls, it is still arrived at on its day side, and from there the view holds to the old limit
// Then each planted fault turns its claim red. Run: npm run checks -- --names check-follow-eye.cjs
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { makeLoader, ROOT } = require('./terrain-bake2/loader.cjs');
const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const at = (f) => path.join(SF, f);
const read = (f) => fs.readFileSync(at(f), 'utf8').replace(/\r\n/g, '\n');
const PLANTS = [
  { n: 1, red: 'GOES', what: 'EYE worlds skipped as before', file: 'keys.ts', from: 'while (next >= 0 && !eye(next) && swallowed(', to: 'while (next >= 0 && swallowed(' },
  { n: 2, red: 'GOES', what: 'every inner world gone to', file: 'keys.ts', from: 'const eye = (n: number): boolean => isEyeBody(turnBody(state.systems, visit.system, n)) && ', to: 'const eye = (n: number): boolean => ' },
  { n: 3, red: 'SIGHT', what: 'held to the old limit, as before', file: 'flights.ts', from: 'if (isEyeBody(turnBody(state.systems, visit.system, visit.planet))) return', to: 'if (planet === null) return' },
  { n: 4, red: 'LIMIT', what: 'no limit while it catches up', file: 'flights.ts', from: 'const EYE_OVER = 1.5;', to: 'const EYE_OVER = 3;' },
  { n: 5, red: 'SMOOTH', what: 'its speed not eased', file: 'flights.ts', from: 'const EYE_EASE = 2;', to: 'const EYE_EASE = 200;' },
  { n: 6, red: 'SMOOTH', what: 'stops dead when taken in hand', file: 'flights.ts', from: "  if (visit.eye === undefined) return;\n", to: '  if (visit.eye !== undefined) visit.eye = { turn: 0, tip: 0 };\n  if (visit.eye === undefined) return;\n' },
  { n: 7, red: 'PRESS', what: 'let go for good by a mere press', file: 'flights.ts', from: '  if (kept) [visit.heading', to: '  if (kept && visit.eye === undefined) [visit.heading' },
  { n: 8, red: 'FAST', what: 'kept up with at any speed', file: 'flights.ts', from: 'const EYE_MOST = 1;', to: 'const EYE_MOST = 1000;' },
  { n: 9, red: 'FAST', what: 'come to on the dark side when TIME is up', file: 'flights.ts', from: 'if (visit.arrive < 1 && round > EYE_MOST) {', to: 'if (visit.arrive < 0) {' },
  { n: 10, red: 'GOES', what: 'gone to inside its sun', file: 'keys.ts', from: 'isEyeBody(turnBody(state.systems, visit.system, n)) && !swallowed(state, visit.system, n, values);', to: 'isEyeBody(turnBody(state.systems, visit.system, n));' },
];
if (process.env.EYE_PLANT === undefined) {
  const todo = [{ n: 0 }, ...PLANTS];
  let bad = 0;
  const one = async () => {
    for (let p = todo.shift(); p !== undefined; p = todo.shift()) {
      const got = await new Promise((done) => {
        let out = '';
        const c = spawn(process.execPath, [__filename], { env: { ...process.env, EYE_PLANT: String(p.n) } });
        c.stdout.on('data', (d) => (out += d));
        c.stderr.on('data', (d) => (out += d));
        c.on('close', (code) => done({ out, code }));
      });
      if (p.n === 0) {
        if (got.code !== 0) bad += 1;
        console.log(got.out.trimEnd());
        continue;
      }
      const red = got.out.split('\n').filter((l) => l.startsWith('FAIL')).map((l) => l.split(/\s+/)[1]);
      const ok = red.includes(p.red);
      if (!ok) bad += 1;
      console.log(`${ok ? 'ok  ' : 'FAIL'} PLANT ${p.n}, ${p.what}: ${ok ? 'red as wanted' : 'NOT RED'} [${red}]${ok ? '' : `\n${got.out.slice(-600)}`}`);
    }
  };
  Promise.all([one(), one(), one(), one()]).then(() => process.exit(bad === 0 ? 0 : 1));
  return;
}

const overrides = {};
const plant = PLANTS.find((p) => p.n === Number(process.env.EYE_PLANT));
if (plant !== undefined) {
  if (read(plant.file).split(plant.from).length !== 2) throw new Error(`plant ${plant.n} has lost its place`);
  const f = path.join(os.tmpdir(), `follow-plant-${process.pid}.ts`);
  fs.writeFileSync(f, read(plant.file).replace(plant.from, () => plant.to));
  process.on('exit', () => fs.rmSync(f, { force: true }));
  overrides[at(plant.file)] = f;
}
const load = makeLoader(overrides);
const ST = load(at('sim.ts'));
const DF = load(at('def.ts'));
const K = load(path.join(SF, '..', 'knobs.ts'));
const U = load(at('universe.ts'));
const T = load(at('terrain/index.ts'));
const TU = load(at('turns.ts'));
const F = load(at('flights.ts'));
const engine = ST.starfieldplusEngine;
const [W, H] = [320, 180];
const V = K.parseValues(DF.STARFIELD_PLUS_DEF, { ...DF.STARFIELD_PLUS_OLD_DEFAULTS, dust: 0, moments: 0, music: 0, nebulae: 0, galaxy: 0, glow: 0, stars: 20, systems: 320 });
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
let failed = 0;
const claim = (name, ok, text) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${text}`);
  if (!ok) failed += 1;
};
const DAY_TURN = 0.45;
const OVER = 1.5;
const EASE = 2;
/** The edge of a world seen from where FOLLOW comes to (4 to 10 of its radii off), in degrees from the middle of what is seen, or a little less. */
const EDGE = 78;
const between = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const galaxies = [undefined, 7919 * 22 + 13, 7919 * 13 + 13].map((seed) => U.makeUniverse(seed));
/** OMEGA's galaxy of these systems, at the sim's own rate. */
const open = (systems, rate) => {
  const s = ST.newStars(W, H, { atlas: null, systems, features: { terrain: true, omega: true } });
  if (rate !== undefined) s.simRate = rate;
  return s;
};
const step = (s, values = V, e = env) => engine.step(s, values, e, 1 / 60);
const eyesOf = (systems) => systems.flatMap((sys, k) => sys.planets.flatMap((p, n) => (T.isEyeBody(TU.turnBody(systems, k, n)) ? [{ k, n, p }] : [])));

/* ------------------------------------------------------------------ GOES */
{
  let extra = 0;
  let other = 0;
  const s = open(galaxies[0]);
  step(s);
  for (const size of [1, V.size, 4]) {
    const values = { ...V, size };
    for (let k = 0; k < s.systems.length; k += 1) {
      const planets = s.systems[k].planets;
      if (planets.length === 0) continue;
      // The rule as it stood before EYE worlds were let in, written out here.
      const drawn = ST.sizeOf?.(s, values) ?? load(at('whereabouts.ts')).sizeOf(s, values);
      const inside = (n, room, by) => planets[n].a * (1 - planets[n].e) < s.systems[k].radius * by * room;
      const skim = Math.max(drawn, 3);
      const most = Math.min(Math.round(values.planets), planets.length);
      const room = planets.slice(0, most).some((_, n) => !inside(n, 1.6, skim)) ? 1.6 : 1.1;
      const was = [];
      const eyes = [];
      for (let n = 0; n < most; n += 1) {
        if (!inside(n, room, skim)) was.push(n);
        else if (T.isEyeBody(TU.turnBody(s.systems, k, n))) {
          if (!inside(n, 1.1, drawn)) eyes.push(n);
        }
      }
      F.goTo(s, k, values, -1);
      const now = [];
      for (let n = 0; n <= most; n += 1) {
        engine.action(s, 'follow', values, env);
        if (s.visit.planet < 0) break;
        now.push(s.visit.planet);
      }
      extra += eyes.length;
      if (now.join() !== [...was, ...eyes].sort((a, b) => a - b).join()) other += 1;
    }
  }
  // One brought inside its sun as drawn, where there are others to go to: passed over.
  const sunk = eyesOf(s.systems).find(({ k }) => s.systems[k].planets.length > 2);
  const orbit = s.systems[sunk.k].planets[sunk.n];
  const own = orbit.a;
  orbit.a = (s.systems[sunk.k].radius * load(at('whereabouts.ts')).sizeOf(s, V)) / (1 - orbit.e);
  F.goTo(s, sunk.k, V, sunk.n - 1);
  engine.action(s, 'follow', V, env);
  const passed = s.visit.planet !== sunk.n;
  orbit.a = own;
  claim('GOES', extra > 6 && other === 0 && passed, `${extra} EYE worlds gone to that were skipped (one inside its sun as drawn: ${passed ? 'still skipped' : 'GONE TO'}), ${other} systems whose round is not the old one with those added`);
}

/* ------------------------------------------------------------------ SIGHT, LIMIT, SMOOTH */
const out = { x: 0, y: 0, z: 0 };
/** How far round from the eye's middle the view is (degrees): the way it looks against the way the sun shines. */
const offEye = (s, k, n) => {
  U.placeOnOrbit(s.systems[k].planets[n], ST.simTime?.(s) ?? (s.simRate === undefined ? s.t : s.simT), out);
  const l = Math.hypot(out.x, out.y, out.z);
  const { yaw, pitch } = s.visit;
  const c = Math.cos(pitch);
  return (Math.acos(Math.max(-1, Math.min(1, (Math.sin(yaw) * c * out.x + Math.sin(pitch) * out.y + Math.cos(yaw) * c * out.z) / l))) * 180) / Math.PI;
};
/** Steps on, telling of the view's turning: its fastest, and its greatest change from frame to frame (radians a second, a second). */
const watch = (s) => {
  let yaw = s.visit.yaw;
  let rate = null;
  const told = { fastest: 0, jump: 0 };
  told.next = (values, e) => {
    step(s, values, e);
    const now = between(yaw, s.visit.yaw) * 60;
    yaw = s.visit.yaw;
    told.fastest = Math.max(told.fastest, Math.abs(now));
    if (rate !== null) told.jump = Math.max(told.jump, Math.abs(now - rate) * 60);
    rate = now;
  };
  return told;
};
{
  let seen = 0;
  let hidden = 0;
  let front = 0;
  let looks = 0;
  let wild = 0;
  let over = -Infinity;
  let jump = 0;
  for (const systems of galaxies) {
    const s = open(systems, 1);
    for (const { k, n, p } of eyesOf(systems)) {
      F.goTo(s, k, V, n);
      const told = watch(s);
      for (let m = 0; m < 900 && s.visit.arrive < 1; m += 1) told.next();
      let dark = 0;
      const off = [];
      for (let m = 0; m < 1800; m += 1) {
        told.next();
        if (m % 10 === 0) off.push(offEye(s, k, n));
      }
      dark = off.filter((d) => d > EDGE).length;
      seen += 1;
      hidden += dark;
      front += off.filter((d) => d < 60).length;
      looks += off.length;
      if (dark > off.length * 0.15) wild += 1;
      over = Math.max(over, told.fastest - Math.max(DAY_TURN, Math.abs(p.n) * OVER));
      jump = Math.max(jump, told.jump);
    }
  }
  claim('SIGHT', seen >= 12 && hidden < looks * 0.015 && front > looks * 0.95 && wild === 0, `${seen} EYE worlds, 30 s each: the eye was out of sight at ${((hidden / looks) * 100).toFixed(1)}% of the looks, well round to the front at ${((front / looks) * 100).toFixed(1)}%`);
  let others = 0;
  let most = 0;
  const s = open(galaxies[0], 1);
  for (let k = 0; k < s.systems.length && others < 25; k += 7) for (let n = 0; n < Math.min(2, s.systems[k].planets.length) && others < 25; n += 1) {
    if (T.isEyeBody(TU.turnBody(s.systems, k, n))) continue;
    F.goTo(s, k, V, n);
    for (let m = 0; m < 900 && s.visit.arrive < 1; m += 1) step(s);
    const told = watch(s);
    for (let m = 0; m < 300; m += 1) told.next();
    most = Math.max(most, told.fastest);
    others += 1;
  }
  claim('LIMIT', over < 1e-6 && others === 25 && most < DAY_TURN + 1e-6, `EYE worlds: at the nearest ${(-over).toFixed(3)} under their limit; ${others} other planets: ${most.toFixed(3)} radians a second at the most`);

  // Taken in hand, let go, TIME changed, time turned back: on the galaxy's quickest EYE world.
  const quick = eyesOf(galaxies[1]).sort((a, b) => Math.abs(b.p.n) - Math.abs(a.p.n))[0];
  const q = open(galaxies[1], 1);
  const arrive = () => {
    F.goTo(q, quick.k, V, quick.n);
    for (let m = 0; m < 900 && q.visit.arrive < 1; m += 1) step(q);
    for (let m = 0; m < 200; m += 1) step(q);
  };
  const during = (does, frames = 240) => {
    arrive();
    const told = watch(q);
    for (let m = 0; m < 5; m += 1) told.next();
    for (let m = 0; m < frames; m += 1) does(told, m);
    q.simRate = 1;
    return told.jump;
  };
  const held = { ...env, pointer: { x: 40, y: 20, down: true } };
  const parts = {
    // (Held for two thirds of a second, let go.)
    press: during((told, m) => told.next(V, m < 40 ? held : { ...env, pointer: { ...held.pointer, down: false } })),
    time: during((told, m) => { q.simRate = m < 80 ? 0.1 : m < 160 ? 1.2 : 0; told.next(); }),
    fast: during((told, m) => { q.simRate = m < 120 ? 30 : 1; told.next(); }),
    back: during((told, m) => told.next({ ...V, backwards: m < 120 })),
  };
  arrive();
  // A drag's own turning is the hand's; what the view does of itself after it is asked.
  for (let m = 0; m < 20; m += 1) step(q, V, { ...env, pointer: { x: 40 + m * 0.5, y: 20, down: true } });
  const told = watch(q);
  for (let m = 0; m < 120; m += 1) told.next(V, m < 3 ? { ...env, pointer: { x: 49.5, y: 20, down: true } } : env);
  parts.drag = told.jump;
  const worst = Math.max(jump, ...Object.values(parts));
  // (LOOK AROUND's own slow turning, 0.05 radians a second, begins in one frame as it always has: 3 radians a second, a second.)
  claim('SMOOTH', jump < EASE + 0.01 && worst < EASE + 3.1 && Math.max(parts.press, parts.time, parts.fast, parts.back) < EASE + 0.01, `setting off and arriving ${jump.toFixed(2)}, ${Object.entries(parts).map(([name, v]) => `${name} ${v.toFixed(2)}`).join(', ')} radians a second, a second (${EASE} allowed)`);

  arrive();
  for (let m = 0; m < 12; m += 1) step(q, V, held);
  for (let m = 0; m < 600; m += 1) step(q, V, { ...env, pointer: { ...held.pointer, down: false } });
  const still = q.visit.heading === q.visit.yaw && q.visit.lean === q.visit.pitch && q.visit.planet === quick.n;
  const after = offEye(q, quick.k, quick.n);
  claim('PRESS', still && after < 75, `ten seconds after a press that turned nothing the view is still kept, ${after.toFixed(0)} degrees from the eye's middle`);

  arrive();
  q.simRate = 30;
  for (let m = 0; m < 60; m += 1) step(q);
  const whirl = watch(q);
  for (let m = 0; m < 300; m += 1) whirl.next();
  // (Come to with TIME already up: how far round from the eye.)
  let dark = 0;
  for (const systems of galaxies) for (const { k, n } of eyesOf(systems)) {
    const f = open(systems, 3);
    F.goTo(f, k, V, n);
    for (let m = 0; m < 900 && f.visit.arrive < 1; m += 1) step(f);
    dark = Math.max(dark, offEye(f, k, n));
  }
  claim('FAST', whirl.fastest <= DAY_TURN + 1e-6 && dark < 65, `at 3 times the speed each is come to ${dark.toFixed(0)} degrees from its eye at the most; at 30 times the speed the view turns ${whirl.fastest.toFixed(3)} radians a second at the most`);
}
process.exit(failed === 0 ? 0 : 1);
