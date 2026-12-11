/**
 * R11 CRASH (OMEGA-STRUCTURE CROWD.md, C7): `sb.crash` in app/lib/backdrops/starfieldplus/powers.ts, which lets a galaxy's owner
 * decide what is left when two of its free bodies meet (CROWD's C8 hands it debris.ts's and crowd/wreckage.ts's).
 *   1. no hook (none, null): every crash exactly as it was before there was one: ten scenes, pinned on the code before
 *      it (17052789), bodies, sparks, flashes, systems and how often a random number was drawn. A hook that says no each
 *      time: the same pins;
 *   2. yes: it has done it all. No sparks, no flash, nothing gone or changed but by the hook; the bodies it adds are there
 *      exactly as given, and meet nothing until the next substep;
 *   3. it is asked once for each meeting of two live free bodies, fast or slow (and told which), the heavier named first,
 *      and never for a hole's swallow, a meeting with a system's sun, two systems, or a body already gone;
 *   4. CLEAR keeps it; the cap still holds;
 *   5. with CROWD's own wreckage behind it: twelve lumps and 120 grains, and no mass or momentum goes astray; a slow crash
 *      still merges as it did.
 * POWERS_SRC names another source to test (Temp/omega-crowd/mutate-crowd.cjs crash). Run: node Temp/check-starfieldplus-crash.cjs
 * (`--print` prints the pins.)
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');

const APP = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const REAL = path.join(APP, 'starfieldplus', 'powers.ts');
const P = loadTs(process.env.POWERS_SRC || REAL, REAL);
const U = loadTs(path.join(APP, 'starfieldplus', 'universe.ts'));
const D = loadTs(path.join(APP, 'cyclical', 'debris.ts'));
const W = loadTs(path.join(APP, 'cyclical', 'crowd', 'wreckage.ts'));

const SYSTEMS = U.makeUniverse();
const COUNT = SYSTEMS.length;
const DT = 1 / 60;
/** Far from every system, so nothing but what is put there meets. */
const FAR = { x: 1100, y: 900, z: 1100 };
const still = () => {}; // a stepper that moves nothing: the crash alone

/** A sandbox, a seeded roll that counts itself, and a step. */
function scene(hook) {
  const sb = P.newSandbox();
  if (hook !== undefined) sb.crash = hook;
  const rand = U.seeded(4242);
  const s = { sb, rolls: 0, t: 0 };
  s.roll = () => {
    s.rolls += 1;
    return rand();
  };
  s.add = (kind, x, y, z, vx, vy, vz, m, r) => P.addFree(sb, kind, { x: FAR.x + x, y: FAR.y + y, z: FAR.z + z }, { x: vx, y: vy, z: vz }, m, r, 0.4, 0.7);
  s.step = (n = 1) => {
    for (let k = 0; k < n; k += 1) {
      s.t += DT;
      P.stepSandbox(sb, SYSTEMS, COUNT, 8, s.t, DT, 50, s.roll);
    }
    return s;
  };
  return s;
}
/** A hook: the list of what is left, the smaller gone; null to say no. */
const leaves = (fn) => (sb, big, small, fast) => {
  const left = fn(sb, big, small, fast);
  if (left === null) return false;
  small.alive = false;
  for (const p of left) P.addFree(sb, p.kind, p, { x: p.vx, y: p.vy, z: p.vz }, p.m, p.r, p.tone, p.heat);
  return true;
};
const round = (v) => (Number.isFinite(v) ? Number(v.toPrecision(8)) : String(v));
/** Everything a crash can change, as twelve letters. */
function print(s) {
  const { sb } = s;
  const all = [
    sb.free.map((b) => [b.kind, b.x, b.y, b.z, b.vx, b.vy, b.vz, b.m, b.r, b.tone, b.heat].map(round).concat(b.alive)),
    Array.from(sb.sparks, round),
    sb.sparkNext,
    sb.flashes.map((f) => [f.x, f.y, f.z, f.age, f.size, f.heat].map(round)),
    Array.from(sb.off, round),
    Array.from(sb.vel, round),
    Array.from(sb.how),
    Array.from(sb.grown, round),
    sb.moving,
    s.rolls,
  ];
  return crypto.createHash('sha1').update(JSON.stringify(all)).digest('hex').slice(0, 12);
}
const { SUN, PLANET, HOLE } = P;
const at = (k) => ({ x: SYSTEMS[k].x - FAR.x, y: SYSTEMS[k].y - FAR.y, z: SYSTEMS[k].z - FAR.z });

/** Each way two things can meet. */
const SCENES = {
  'planets, fast': (s) => {
    s.add(PLANET, 0, 0, 0, 20, 0, 0, 0.08, 0.5);
    s.add(PLANET, 0.8, 0.1, 0, -20, 0, 0, 0.05, 0.4);
    s.step(3);
  },
  'planets, slow': (s) => {
    s.add(PLANET, 0, 0, 0, 2, 0, 0, 0.08, 0.5);
    s.add(PLANET, 0.8, 0.1, 0, -2, 0, 1, 0.05, 0.4);
    s.step(3);
  },
  'suns, fast': (s) => {
    s.add(SUN, 0, 0, 0, 30, 0, 0, 1.4, 1);
    s.add(SUN, 1.5, 0, 0.3, -30, 0, 0, 1.6, 1.1);
    s.step(3);
  },
  'three at once': (s) => {
    s.add(PLANET, 0, 0, 0, 20, 0, 0, 0.05, 0.5);
    s.add(PLANET, 0.6, 0, 0, -20, 0, 0, 0.08, 0.5);
    s.add(PLANET, 0.3, 0.4, 0, 0, -20, 0, 0.06, 0.5);
    s.step(3);
  },
  'a hole and a planet': (s) => {
    s.add(HOLE, 0, 0, 0, 0, 0, 0, 40, 1);
    s.add(PLANET, 1.5, 0, 0, -30, 0, 0, 0.08, 0.5);
    s.step(3);
  },
  'two holes': (s) => {
    s.add(HOLE, 0, 0, 0, 0, 0, 0, 40, 1);
    s.add(HOLE, 1.5, 0, 0, -30, 0, 0, 30, 1);
    s.step(3);
  },
  "a planet into a system's sun": (s) => {
    const c = at(5);
    s.add(PLANET, c.x, c.y, c.z, 40, 0, 0, 0.08, 0.5);
    s.step(3);
  },
  "a thrown sun into a system's sun": (s) => {
    const c = at(5);
    s.add(SUN, c.x, c.y, c.z, 40, 0, 0, 1.5, 1);
    s.step(3);
  },
  'two systems': (s) => {
    const { sb } = s;
    for (let c = 0; c < 3; c += 1) sb.off[7 * 3 + c] = SYSTEMS[5]['xyz'[c]] - SYSTEMS[7]['xyz'[c]] + (c === 0 ? 0.5 : 0);
    sb.vel[7 * 3] = -50;
    sb.moving.push(7);
    sb.touched = true;
    s.step(3);
  },
  'a crowd': (s) => {
    const rand = U.seeded(99);
    for (let n = 0; n < 90; n += 1) s.add(n % 9 === 0 ? SUN : n === 40 ? HOLE : PLANET, (rand() - 0.5) * 16, (rand() - 0.5) * 6, (rand() - 0.5) * 16, (rand() - 0.5) * 50, (rand() - 0.5) * 20, (rand() - 0.5) * 50, 0.05 + rand(), 0.3 + rand() * 0.4);
    s.step(40);
  },
};
const PINS = {
  'planets, fast': 'd2d5a6a283ae', // 1 left, 350 rolls, 1 flash
  'planets, slow': '26ca17f42ab3', // 1 left, 120 rolls
  'suns, fast': '8368fc2965af', // 1 left, 1100 rolls, 1 flash
  'three at once': 'f57051e09f9e', // 1 left, 1050 rolls, 3 flashes (one already gone shatters again: STARFIELDPLUS's, kept)
  'a hole and a planet': '823c639ad549', // 1 left, 200 rolls
  'two holes': '43a2ce002108', // 1 left, 200 rolls
  "a planet into a system's sun": '04643f6d2b14', // none left, 150 rolls, 1 flash
  "a thrown sun into a system's sun": '8d19be7f7b66', // 4 left, 3400 rolls, 2 flashes
  'two systems': '609b311905bb', // 4 left, 2100 rolls, 1 flash
  'a crowd': '3769a184bb20', // 58 left, 11950 rolls, 21 flashes
};

if (process.argv.includes('--print')) {
  for (const name of Object.keys(SCENES)) {
    const s = scene();
    SCENES[name](s);
    console.log(`  ${JSON.stringify(name)}: '${print(s)}', // ${s.sb.free.length} left, ${s.rolls} rolls, ${s.sb.flashes.length} flashes`);
  }
  process.exit(0);
}

const sparksLit = (sb) => {
  let n = 0;
  for (let i = 0; i < P.MOST_SPARKS; i += 1) if (sb.sparks[i * 8 + 6] > 0) n += 1;
  return n;
};

// 1. No hook, and a hook that never claims one.
assert.equal(Object.keys(PINS).length, Object.keys(SCENES).length, '1: a pin for each scene');
assert.ok(!P.newSandbox().crash, '1: unset, there is no hook');
for (const name of Object.keys(SCENES)) {
  for (const [what, hook] of [
    ['with none', undefined],
    ['set to null', null],
    ['saying no', () => false],
    ['saying nothing', () => undefined],
  ]) {
    const s = scene(hook);
    SCENES[name](s);
    assert.equal(print(s), PINS[name], `1: ${name}, ${what}: not what it was before there was a hook`);
  }
}

// 2. Yes: the hook's bodies, and nothing of STARFIELDPLUS's own.
for (const speed of [20, 2]) {
  // One that says yes and does nothing: nothing happens.
  const s = scene(() => true);
  s.sb.stepper = still;
  s.add(PLANET, 0, 0, 0, speed, 0, 0, 0.08, 0.5);
  s.add(PLANET, 0.8, 0.1, 0, -speed, 0, 0, 0.05, 0.4);
  const before = JSON.stringify(s.sb.free);
  s.step();
  assert.equal(JSON.stringify(s.sb.free), before, `2: at ${speed}, a hook that did nothing: something happened by itself`);
  assert.equal(s.rolls + sparksLit(s.sb) + s.sb.flashes.length, 0, `2: at ${speed}, a hook that did nothing: sparks or a flash`);
}
for (const speed of [20, 2]) {
  const given = [];
  const s = scene(leaves((sb, big) => {
    big.m -= 0.01;
    big.vx += 1;
    for (let n = 0; n < 3; n += 1) given.push({ kind: PLANET, x: FAR.x + 5 + n, y: FAR.y - n, z: FAR.z + 2, vx: n, vy: 1, vz: -n, m: 0.001 * (n + 1), r: 0.1 + n * 0.01, tone: 0.2 + n * 0.1, heat: 0.3 });
    return given.slice(-3);
  }));
  s.sb.stepper = still;
  const big = s.add(PLANET, 0, 0, 0, speed, 0, 0, 0.08, 0.5);
  const small = s.add(PLANET, 0.8, 0.1, 0, -speed, 0, 0, 0.05, 0.4);
  s.step();
  assert.equal(s.rolls, 0, `2: at ${speed}, STARFIELDPLUS rolled sparks of its own`);
  assert.equal(sparksLit(s.sb), 0, `2: at ${speed}, sparks`);
  assert.equal(s.sb.flashes.length, 0, `2: at ${speed}, a flash`);
  assert.equal(small.alive, false, `2: at ${speed}, the smaller is still there`);
  assert.ok(big.alive && Math.abs(big.m - 0.07) < 1e-12 && Math.abs(big.vx - speed - 1) < 1e-12 && big.r === 0.5, `2: at ${speed}, the bigger is not as the hook left it`);
  assert.equal(s.sb.free.length, 4, `2: at ${speed}, ${s.sb.free.length} bodies, not the bigger and the hook's three`);
  assert.equal(s.sb.free[0], big);
  s.sb.free.slice(1).forEach((b, n) => {
    for (const c of Object.keys(given[n])) assert.equal(b[c], given[n][c], `2: the hook's body ${n}: ${c}`);
    assert.ok(b.alive, '2: alive');
  });
}
{
  // The hook may let neither go on.
  const s = scene(leaves((sb, big) => {
    big.alive = false;
    return [];
  }));
  s.sb.stepper = still;
  s.add(PLANET, 0, 0, 0, 20, 0, 0, 0.08, 0.5);
  s.add(PLANET, 0.5, 0, 0, -20, 0, 0, 0.05, 0.4);
  s.step();
  assert.equal(s.sb.free.length, 0, '2: both gone, when the hook says so');
}
{
  // What it leaves meets nothing until the next substep, even lying on top of everything.
  let asked = 0;
  let sameSubstep = false;
  let substeps = 0;
  let askedIn = -1;
  const s = scene(leaves((sb, big) => {
    if (asked === 1 && substeps === askedIn) sameSubstep = true;
    asked += 1;
    if (asked === 1) askedIn = substeps;
    return asked > 1 ? null : [0, 1].map(() => ({ kind: PLANET, x: big.x, y: big.y, z: big.z, vx: 0, vy: 0, vz: 0, m: 0.01, r: 0.2, tone: 0, heat: 0 }));
  }));
  s.sb.stepper = () => {
    substeps += 1;
  };
  s.add(PLANET, 0, 0, 0, 20, 0, 0, 0.08, 0.5);
  s.add(PLANET, 0.8, 0, 0, -20, 0, 0, 0.05, 0.4);
  s.step();
  assert.ok(asked > 1, '2: what the hook left never met anything');
  assert.ok(!sameSubstep, '2: what the hook left met something in the pass that made it');
}

// 3. Who it is asked about.
{
  const ask = (name, build, steps = 1) => {
    const calls = [];
    const s = scene(leaves((sb, big, small, fast) => {
      calls.push({ big, small, fast, live: big.alive && small.alive, kinds: [big.kind, small.kind], m: [big.m, small.m] });
      return [];
    }));
    s.sb.stepper = still;
    build(s);
    s.step(steps);
    for (const c of calls) {
      assert.ok(c.live, `3: ${name}: asked about a body already gone`);
      assert.ok(c.m[0] >= c.m[1], `3: ${name}: the heavier is not named first`);
      assert.ok(!c.kinds.includes(HOLE), `3: ${name}: asked about a hole's swallow`);
    }
    return calls;
  };
  for (const [va, fast] of [
    [10.9, false],
    [11.1, true],
  ]) {
    for (const flip of [false, true]) {
      const calls = ask('two planets', (s) => {
        s.add(PLANET, 0, 0, 0, va, 0, 0, flip ? 0.05 : 0.08, 0.5);
        s.add(PLANET, 0.8, 0, 0, -va, 0, 0, flip ? 0.08 : 0.05, 0.4);
      });
      assert.equal(calls.length, 1, `3: two planets met once and it was asked ${calls.length} times`);
      assert.equal(calls[0].fast, fast, `3: at ${va * 2} units a second it is told ${calls[0].fast ? 'fast' : 'slow'}`);
    }
  }
  assert.equal(ask('two suns', (s) => {
    s.add(SUN, 0, 0, 0, 30, 0, 0, 1.4, 1);
    s.add(SUN, 1.5, 0, 0, -30, 0, 0, 1.6, 1.1);
  }).length, 1, '3: two free suns');
  assert.equal(ask('passing', (s) => {
    s.add(PLANET, 0, 0, 0, 30, 0, 0, 0.08, 0.5);
    s.add(PLANET, 0.95, 0, 0, -30, 0, 0, 0.05, 0.4);
  }).length, 0, '3: two that miss');
  for (const name of ['a hole and a planet', 'two holes', "a planet into a system's sun", "a thrown sun into a system's sun", 'two systems']) assert.equal(ask(name, (s) => SCENES[name](s)).length, 0, `3: asked about ${name}`);
  for (const name of ['a hole and a planet', 'two holes']) {
    const s = scene(leaves(() => []));
    SCENES[name](s);
    assert.equal(print(s), PINS[name], `3: ${name}, with a hook: not what it was`);
  }
  // The lightest of three in a heap: gone after one meeting, whichever way round they stand.
  for (const ms of [
    [0.05, 0.08, 0.06],
    [0.08, 0.05, 0.06],
    [0.06, 0.08, 0.05],
  ]) {
    const calls = ask('three in a heap', (s) => ms.forEach((m, n) => s.add(PLANET, n * 0.3, 0, 0, n * 30, 0, 0, m, 0.5)));
    assert.equal(calls.length, 2, `3: three in a heap (${ms}): asked ${calls.length} times, not twice`);
  }
  // One a hole has just taken is gone too.
  ask('a hole, its food, and a neighbour', (s) => {
    s.add(PLANET, 1.5, 0, 0, 0, 0, 0, 0.08, 0.5);
    s.add(HOLE, 0, 0, 0, 0, 0, 0, 40, 1);
    s.add(PLANET, 2.1, 0, 0, 40, 0, 0, 0.05, 0.5);
  });
}

// 4. CLEAR keeps it; the cap holds.
{
  const hook = leaves(() => Array.from({ length: 12 }, (_, n) => ({ kind: PLANET, x: FAR.x + 20 + n * 2, y: FAR.y, z: FAR.z, vx: 0, vy: 0, vz: 0, m: 0.001, r: 0.1, tone: 0, heat: 0 })));
  const s = scene(hook);
  s.sb.stepper = still;
  P.clearSandbox(s.sb);
  assert.equal(s.sb.crash, hook, '4: CLEAR took the hook');
  s.sb.mostFree = 8;
  s.add(PLANET, 0, 0, 0, 20, 0, 0, 0.08, 0.5);
  s.add(PLANET, 0.5, 0, 0, -20, 0, 0, 0.05, 0.4);
  s.step();
  assert.ok(s.sb.free.length <= 8, `4: ${s.sb.free.length} bodies past a cap of 8`);
  // A heap of them, past a cap lowered since: the oldest go from under the test of pairs as it runs.
  for (let n = 0; n < 12; n += 1) s.add(PLANET, n * 0.1, 0, 0, n, 0, 0, 0.1 + n, 0.5);
  s.sb.mostFree = 4;
  for (let n = 0; n < 12; n += 1) s.sb.free.push({ ...s.sb.free[0], x: FAR.x + n * 0.1, m: n + 1, alive: true });
  assert.doesNotThrow(() => s.step(5), '4: it went past the end of the list');
  assert.ok(s.sb.free.length <= 4, `4: ${s.sb.free.length} bodies past a cap of 4`);
}

// 5. With CROWD's wreckage behind it, as C8 will hand it over.
{
  const asInit = (b) => ({ kind: b.kind, x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, m: b.m, r: b.r });
  for (const speed of [20, 0.5]) {
    const grains = [];
    const s = scene(leaves((sb, big, small) => {
      const wreck = W.wreckage(D.shed({ a: asInit(big), b: asInit(small) }));
      if (!wreck.fast) return null;
      Object.assign(big, { x: wreck.remnant.x, y: wreck.remnant.y, z: wreck.remnant.z, vx: wreck.remnant.vx, vy: wreck.remnant.vy, vz: wreck.remnant.vz, m: wreck.remnant.m, r: wreck.remnant.r });
      for (let i = 0; i < wreck.grains.count; i += 1) grains.push({ m: wreck.grains.mass[i], vx: wreck.grains.vx[i], vy: wreck.grains.vy[i], vz: wreck.grains.vz[i] });
      return wreck.lumps.map((l) => ({ ...l, tone: small.tone, heat: 0 }));
    }));
    s.sb.stepper = still;
    s.add(PLANET, 0, 0, 0, speed, 0, 0.3, 0.09, 0.5);
    s.add(PLANET, 0.7, 0.2, 0, -speed, 0.1, 0, 0.06, 0.45);
    const sum = (list) => list.reduce((o, b) => ({ m: o.m + b.m, x: o.x + b.m * b.vx, y: o.y + b.m * b.vy, z: o.z + b.m * b.vz }), { m: 0, x: 0, y: 0, z: 0 });
    const before = sum(s.sb.free);
    s.step();
    const after = sum(s.sb.free.concat(grains));
    for (const c of ['m', 'x', 'y', 'z']) assert.ok(Math.abs(after[c] - before[c]) < 1e-12 * (1 + speed), `5: at ${speed}: ${c === 'm' ? 'mass' : 'momentum'} went from ${before[c]} to ${after[c]}`);
    if (speed === 20) assert.deepEqual([s.sb.free.length, grains.length, sparksLit(s.sb)], [13, 120, 0], '5: what is left, twelve lumps and 120 grains');
    else assert.deepEqual([s.sb.free.length, grains.length, s.rolls > 0], [1, 0, true], '5: a slow crash merges as it did');
  }
}

console.log(`check-starfieldplus-crash: OK (${Object.keys(SCENES).length} kinds of crash pinned as they were before the hook)`);
