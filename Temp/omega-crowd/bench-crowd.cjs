// Measures (asserts nothing): what CROWD's LIGHT and PATHS cost a grain. A LIGHT grain's budget is 1 millionth of a second a
// frame (two half steps of about 20 pulls), an asleep grain's 0.2. Run alone, on SERVER, through heavy-step:
// node Temp/omega-crowd/bench-crowd.cjs
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('../cyclical/ts-load.cjs');
setTimeout(() => process.exit(3), 5 * 60_000).unref();

const DIR = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'crowd');
const L = loadTs(path.join(DIR, 'light.ts'));
const P = loadTs(path.join(DIR, 'paths.ts'));
const T = loadTs(path.join(DIR, 'types.ts'));
const U = loadTs(path.join(DIR, '..', '..', 'starfieldplus', 'universe.ts'));
const now = () => Number(process.hrtime.bigint()) / 1000; // millionths of a second
const H = 1 / 120;
const UP = { x: 0, y: 1, z: 0 };

const SUN = { x: 0, y: 0, z: 0, m: 1.5, r: 1 };
const PLANETS = [{ ...U.orbitOf(9, 0.1, UP, SUN.m, U.seeded(3)), radius: 0.6 }];
function grains(seed, n, ring) {
  const rand = U.seeded(seed);
  const g = T.newGrains(n);
  g.count = n;
  for (let i = 0; i < n; i += 1) {
    const round = i < ring;
    const o = U.orbitOf(round ? 0.6 * (1.4 + rand()) : 12 + rand() * 8, rand() * 0.06, U.tipped(UP, 0.05, rand), round ? T.PLANET_PULL * 0.6 : SUN.m, rand);
    g.parent[i] = round ? 0 : -1;
    g.a[i] = o.a;
    g.e[i] = o.e;
    g.plane.set([o.px, o.py, o.pz, o.qx, o.qy, o.qz], i * 6);
    g.m0[i] = o.m0;
    g.n[i] = o.n;
    g.mass[i] = 1e-6;
  }
  return g;
}
/** `n` pullers: the sun, and the rest far enough off to eat nothing. */
function pullersOf(n, wakes = false, off = 60) {
  const rand = U.seeded(8);
  const p = T.newPullers(n);
  T.addPuller(p, 0, 0, 0, SUN.m, 0.01, 7);
  while (p.count < n) T.addPuller(p, off + rand() * 60, (rand() - 0.5) * 60, (rand() - 0.5) * 120, 0.05 + rand(), 0.2, -1, wakes);
  return p;
}
function awake(n, ring, np) {
  const light = L.newLight({ room: 1e6 });
  const home = L.addHome(light, 7, SUN, PLANETS, grains(5, n, ring));
  const p = pullersOf(np);
  const s = seenOf(home, 1);
  home.rank.fill(L.LOOSE, 0, n); // the quick way to wake them all
  home.loose = n;
  while (light.count < n) L.wakeNear(light, [s], p, 1);
  return { light, home, p };
}
function seenOf(home, t) {
  const rows = Int32Array.from({ length: home.grains.count }, (_, i) => i);
  const origins = P.originsOf(home.x, home.y, home.z, home.planets, t, new Float64Array(3));
  const at = new Float64Array(rows.length * 3);
  P.placeRows(home.grains, rows, rows.length, t, origins, at);
  return { home, rows, count: rows.length, at, origins };
}
/** The median and the 95th of `runs` timings of `f`, in millionths of a second. */
function time(f, runs = 300, warm = 100) {
  for (let i = 0; i < warm; i += 1) f(i);
  const all = [];
  for (let i = 0; i < runs; i += 1) {
    const t0 = now();
    f(i);
    all.push(now() - t0);
  }
  all.sort((a, b) => a - b);
  return { mid: all[runs >> 1], high: all[Math.floor(runs * 0.95)] };
}
const line = (what, r, per) => console.log(`${what.padEnd(58)} ${(r.mid / per).toFixed(3).padStart(8)} us each (95th ${(r.high / per).toFixed(3)}); ${(r.mid / 1000).toFixed(3)} ms in all`);

console.log(`machine: ${os.hostname()} ${os.cpus()[0].model} node ${process.version}`);
for (const np of [1, 20, 50, 110]) {
  for (const n of [300, 1000, 4000]) {
    const { light, p } = awake(n, 0, np);
    let t = 1;
    const step = time(() => {
      for (let k = 0; k < 2; k += 1) L.stepLight(light, p, H, (t += H));
    });
    line(`LIGHT, a frame (2 half steps): ${light.count} of ${n} grains, ${np} pulls`, step, n);
  }
}
{
  const { light, p } = awake(1000, 1000, 20);
  let t = 1;
  const step = time(() => {
    for (let k = 0; k < 2; k += 1) L.stepLight(light, p, H, (t += H));
  });
  line(`LIGHT, a frame: ${light.count} of 1000 RING grains, 20 pulls`, step, 1000);
}
for (const n of [300, 1000, 4000]) {
  const { light, p } = awake(n, 0, 20);
  const settle = time(() => {
    light.calm.fill(0);
    L.settleLight(light, p, 1 / 60, 1);
  });
  line(`settle: ${light.count} grains`, settle, n);
}
for (const n of [2000]) {
  const home = L.addHome(L.newLight(), 7, SUN, PLANETS, grains(5, n, 400));
  const s = seenOf(home, 1);
  let t = 5;
  const place = time(() => P.placeRows(home.grains, s.rows, n, (t += 1 / 60), s.origins, s.at), 600, 400);
  line(`asleep: the places of ${n} shown grains (no drawing)`, place, n);
}
{
  const light = L.newLight({ room: 4000 });
  const seen = [0, 1, 2].map((k) => seenOf(L.addHome(light, k + 7, SUN, PLANETS, grains(5 + k, 700, 100)), 1));
  for (const n of [4, 20]) {
    const p = pullersOf(n, true, 90); // near enough to be looked at, not to wake
    line(`wake test: 3 systems, 2,100 shown, ${n - 1} intruders (${light.count} woke)`, time(() => L.wakeNear(light, seen, p, 1)), 1);
  }
  const q = pullersOf(4, true, 25);
  const before = light.count;
  const t0 = now();
  const woke = L.wakeNear(light, seen, q, 1);
  console.log(`  a wave's first frame: ${woke} woke in ${((now() - t0) / 1000).toFixed(3)} ms (${light.count - before})`);
}
for (const n of [300, 1000, 4000]) {
  const { light } = awake(n, 0, 20);
  line(`rewind: one copy, ${n} grains`, time(() => L.copyLight(light)), 1);
}
