/**
 * API-HEARTSEED's check: `starfieldplus/heartseed.ts` (`seedHeart`), the heart veils' starting state, already streaming. Pure
 * arithmetic, no browser. `HEARTSEED_SRC` points it at a planted copy (Temp/starfield/mutate-heartseed.cjs: every plant must go red).
 *  1. Deterministic: the same seed and inputs give the same state, byte for byte; another seed gives another (rho, phi, rise and
 *     the wisps' places in the slots differ); whole, fractional, negative, huge and NaN seeds never throw. No clock, no Math.random.
 *  2. Inputs untouched: a frozen list, heart, normal and params go in and come out equal (a write would throw or show).
 *  3. Statistics against a long run of heartgas.ts from today's (empty) start, 300 s, sampled after it has settled:
 *       - the distance from the heart (by Kolmogorov distance of the two share-curves, 300 seeds pooled against the long run): at most TOL_KS;
 *       - the angle round the heart: every one of 12 equal sectors holds n/12 of the places, give or take one (per seed, every seed);
 *         the long run's own sectors are even to within TOL_SECTOR of that (the premise);
 *       - the height over the plane stays within the deal's own share and spreads over both sides (not a flat sheet);
 *       - how many go down into the disc a second (the steady rate, measured off the long run).
 *  4. The first seconds: every slot is full from the first frame and drawn at its wisp's own light (nothing fades in), its light never
 *     dims in 3 s (nothing fades out), and the number going down into the disc in a window of seconds is at most the steady rate's
 *     (per seed, with TAKE_SLACK whole ones over; the mean over seeds within TOL_RATE of the steady rate): no mass vanishing.
 *  5. Takes: the nearest lit wisps within the reach hold the slots (not the unlit, not the far), at most `most` x `share`, fewer when
 *     fewer wisps are there, none when none are lit or the share is 0; `stillOff` is the lit wisps within the reach; every slot is at
 *     a legal place (out of the disc, inside the reach, a unit way, a whole run of 2 to 6, a heat of 0 to 1).
 *  6. Both ways round and any plane: the state turns the heart's own way when stepped on, 5 s, both `way`s.
 * TOLERANCES are named below and printed.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
const SEED_SRC = process.env.HEARTSEED_SRC || path.join(DIR, 'heartseed.ts');

const TOL_KS = 0.02; // largest gap between the seeded and the long-run share-curves of the distance from the heart
const TOL_SECTOR = 0.5; // the long run's sector count may differ this far from n/12 on average (the premise)
const TOL_RATE = 0.35; // the seeded fall rate may differ from the steady rate by this share, on the mean over seeds
const TAKE_SLACK = 3; // whole streamers over the steady rate a window may lose (a window is short: the count is whole)

const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (id) => (id.startsWith('.') ? load(path.resolve(DIR, id) + '.ts') : require(id));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const bare = (file) => fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
assert.ok(!/Math\.random|performance\.now|Date\.now|new Date\(/.test(bare(SEED_SRC)), 'heartseed.ts reads no clock and draws no random');

const G = load(path.join(DIR, 'heartgas.ts'));
const S = load(SEED_SRC);
const { HEARTGAS: H, newHeartGas, stepHeartGas, edgeOf } = G;
const { seedHeart } = S;
assert.equal(typeof seedHeart, 'function', 'heartseed.ts exports seedHeart');

let fail = 0;
const must = (ok, what) => { if (!ok) { fail += 1; console.error('FAIL: ' + what); } };
const say = (s) => console.log(s);

const heart = { x: 1000, y: 0, z: -500, r: 10 };
const gulf = 240;
const reach = H.reach * gulf;
const edge = edgeOf(heart.r, gulf);
const nrm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const normal = nrm([0.3, 0.9, 0.1]);

function makeList(nLit = 70, nFar = 30, light = 0.3) {
  const list = [];
  for (let i = 0; i < nLit + nFar; i += 1) {
    const d = i < nLit ? 300 + G.hash01(i, 1) * 400 : 800 + G.hash01(i, 2) * 600;
    const a = G.hash01(i, 3) * 6.283;
    const b = (G.hash01(i, 4) - 0.5) * 200;
    list.push({ x: heart.x + d * Math.cos(a), y: heart.y + b, z: heart.z + d * Math.sin(a), size: 100 + i, light: i % 10 === 9 && i < nLit ? 0 : light + (i % 3) * 0.05, ink: i });
  }
  return list;
}
const base = (list, over = {}) => ({ heart, gulf, normal, way: 1, share: 1, list, ...over });
const slots = (g) => { const out = []; for (let k = 0; k < H.most; k += 1) if (g.id[k] >= 0) out.push(k); return out; };
const copyOf = (g) => JSON.stringify(Object.fromEntries(Object.entries(g).map(([k, v]) => [k, ArrayBuffer.isView(v) ? Array.from(v) : v])));
const list = makeList();

// ---- the long run, from today's start
const LONG_DT = 1 / 30;
const longRho = [];
const longSector = new Array(12).fill(0);
let longSamples = 0;
let steadyRate;
{
  const g = newHeartGas(list.length);
  let t = 0;
  let mark = null;
  const BURN = 200;
  const END = 800;
  const input = base(list, { dt: LONG_DT });
  for (let i = 0; t < END; i += 1) {
    stepHeartGas(g, input);
    t += LONG_DT;
    if (t >= BURN && mark === null) mark = { t, fallen: g.fallen };
    if (t >= BURN && i % 15 === 0) {
      longSamples += 1;
      for (const k of slots(g)) {
        longRho.push((g.rho[k] - edge) / (reach - edge));
        longSector[Math.min(11, Math.floor(((g.phi[k] % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 6)))] += 1;
      }
    }
  }
  steadyRate = (g.fallen - mark.fallen) / (t - mark.t);
}
say(`long run: ${longRho.length} places sampled over ${longSamples} looks, steady fall rate ${steadyRate.toFixed(3)} a second`);
must(steadyRate > 0.5 && steadyRate < 4, `the premise: the long run's fall rate is about a second (${steadyRate.toFixed(3)})`);
{
  const avg = longSector.map((c) => c / longSamples);
  const want = H.most / 12;
  must(avg.every((a) => Math.abs(a - want) <= TOL_SECTOR), `the premise: the long run's sectors are even (${avg.map((a) => a.toFixed(2)).join(' ')})`);
}

// ---- 1. deterministic
const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7 + 1);
{
  const a = seedHeart(42, base(list));
  const b = seedHeart(42, base(list));
  must(copyOf(a) === copyOf(b), 'the same seed and inputs give the same state');
  const c = seedHeart(43, base(list));
  const differ = (arr) => { let n = 0; for (let k = 0; k < H.most; k += 1) if (a[arr][k] !== c[arr][k]) n += 1; return n; };
  must(differ('rho') >= 20 && differ('phi') >= 20 && differ('rise') >= 20, `another seed gives another state (rho ${differ('rho')}, phi ${differ('phi')}, rise ${differ('rise')} of ${H.most} differ)`);
  let sameCount = 0;
  for (let s = 1; s < 40; s += 1) if (copyOf(seedHeart(s, base(list))) === copyOf(a)) sameCount += 1;
  must(sameCount === 0, 'no other seed in 40 gives the same state');
  for (const odd of [0, -5, 1.5, 0.25, 2 ** 40, -(2 ** 33), NaN, Infinity]) {
    let ok = true;
    try { const g = seedHeart(odd, base(list)); ok = g.drawn >= 0 && Array.from(g.rho).every(Number.isFinite); } catch { ok = false; }
    must(ok, `seed ${odd} is harmless`);
  }
  must(copyOf(seedHeart(0.25, base(list))) !== copyOf(seedHeart(0.75, base(list))), 'fractional seeds differ');
}

// ---- 2. inputs untouched
{
  const deep = (o) => { Object.values(o).forEach((v) => { if (v && typeof v === 'object') deep(v); }); return Object.freeze(o); };
  const params = deep({ heart: { ...heart }, gulf, normal: [...normal], way: 1, share: 1, list: list.map((w) => ({ ...w })) });
  const before = JSON.stringify(params);
  let threw = null;
  try { seedHeart(5, params); } catch (e) { threw = e; }
  must(threw === null, 'frozen inputs are accepted' + (threw ? ` (${threw.message})` : ''));
  must(JSON.stringify(params) === before, 'inputs are equal after seeding');
}

// ---- 3. statistics
{
  const seeded = [];
  let sectorWorst = 0;
  let riseMax = 0;
  let riseMin = 0;
  for (const seed of SEEDS) {
    const g = seedHeart(seed, base(list));
    const sec = new Array(12).fill(0);
    const ks = slots(g);
    for (const k of ks) {
      seeded.push((g.rho[k] - edge) / (reach - edge));
      sec[Math.min(11, Math.floor(((g.phi[k] % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 6)))] += 1;
      riseMax = Math.max(riseMax, g.rise[k]);
      riseMin = Math.min(riseMin, g.rise[k]);
    }
    for (const c of sec) sectorWorst = Math.max(sectorWorst, Math.abs(c - ks.length / 12));
  }
  must(sectorWorst <= 1, `every sector holds n/12 within one, on every seed (worst ${sectorWorst.toFixed(2)})`);
  seeded.sort((a, b) => a - b);
  longRho.sort((a, b) => a - b);
  let ks = 0;
  let [i, j] = [0, 0];
  while (i < seeded.length && j < longRho.length) {
    if (seeded[i] <= longRho[j]) i += 1; else j += 1;
    ks = Math.max(ks, Math.abs(i / seeded.length - j / longRho.length));
  }
  say(`distance share-curves: Kolmogorov gap ${ks.toFixed(4)} (tolerance ${TOL_KS}) over ${seeded.length} seeded and ${longRho.length} long-run places`);
  must(ks <= TOL_KS, `the seeded distances follow the long run's (gap ${ks.toFixed(4)} > ${TOL_KS})`);
  // The thirds of the orbit, a coarse look the plants of a flat or edge-heavy kind cannot hide from.
  const share = (arr, lo, hi) => arr.filter((v) => v >= lo && v < hi).length / arr.length;
  for (const [lo, hi] of [[0, 1 / 3], [1 / 3, 2 / 3], [2 / 3, 1.0001]]) {
    const a = share(seeded, lo, hi);
    const b = share(longRho, lo, hi);
    must(Math.abs(a - b) <= 0.03, `share of places in the ${lo.toFixed(2)}-${Math.min(1, hi).toFixed(2)} stretch of the orbit: seeded ${a.toFixed(3)}, long run ${b.toFixed(3)}`);
  }
  must(riseMax > 0.6 * H.height && riseMin < -0.6 * H.height && riseMax <= H.height && riseMin >= -H.height, `the height spreads over both sides inside the deal's own share (${riseMin.toFixed(3)} to ${riseMax.toFixed(3)})`);
}

// ---- 4. the first seconds
{
  let meanFall = 0;
  let worstOver = -Infinity;
  let worstWindow = 0;
  let dimmed = 0;
  let notFull = 0;
  let emptyStart = 0;
  const T = 3;
  const WINDOW = 1; // seconds
  for (const seed of SEEDS.slice(0, 120)) {
    const g = seedHeart(seed, base(list));
    const full = slots(g).length;
    if (g.drawn !== Math.min(H.most, list.filter((w, i) => w.light > 0 && Math.hypot(w.x - heart.x, w.y - heart.y, w.z - heart.z) < reach).length)) emptyStart += 1;
    const lights = Array.from(g.light);
    for (const k of slots(g)) if (Math.abs(g.light[k] - list[g.id[k]].light) > 1e-6) notFull += 1;
    let t = 0;
    let at = g.fallen;
    let fellInWindow = 0;
    const input = base(list, { dt: 1 / 60 });
    for (let f = 0; t < T - 1e-9; f += 1) {
      stepHeartGas(g, input);
      t += 1 / 60;
      for (let k = 0; k < H.most; k += 1) if (g.id[k] >= 0 && g.light[k] < lights[k] - 1e-6) dimmed += 1;
      if (slots(g).length < full) dimmed += 1;
      if (Math.abs(t - Math.round(t / WINDOW) * WINDOW) < 1e-6 || f === 0) {
        // windows of one second: fallen in each
      }
    }
    // windows of one second again, from a fresh seed state, for the worst one a window can hold
    const h = seedHeart(seed, base(list));
    let last = h.fallen;
    for (let w = 0; w < T; w += 1) {
      for (let f = 0; f < 60; f += 1) stepHeartGas(h, input);
      worstWindow = Math.max(worstWindow, h.fallen - last);
      last = h.fallen;
    }
    meanFall += (g.fallen - at) / T;
    worstOver = Math.max(worstOver, g.fallen - at - steadyRate * T);
  }
  meanFall /= 120;
  say(`first ${T} s: mean fall rate ${meanFall.toFixed(3)} a second (steady ${steadyRate.toFixed(3)}), worst ${T} s over the steady count by ${worstOver.toFixed(2)}, worst second ${worstWindow}`);
  must(emptyStart === 0, 'every seed starts with all its places drawn from the first frame');
  must(notFull === 0, 'every place is at its wisp\'s own full light at the start (none fades in)');
  must(dimmed === 0, 'no place dims or goes in the first 3 s (a veil only goes by falling into the disc, and is dealt again)');
  must(Math.abs(meanFall - steadyRate) <= TOL_RATE * steadyRate, `the mean fall rate in the first seconds is the steady one (${meanFall.toFixed(3)} vs ${steadyRate.toFixed(3)}, tolerance ${TOL_RATE * 100}%)`);
  must(worstOver <= TAKE_SLACK, `no seed loses more than the steady count plus ${TAKE_SLACK} in ${T} s (worst over by ${worstOver.toFixed(2)})`);
  must(worstWindow <= Math.ceil(steadyRate * WINDOW) + TAKE_SLACK, `no second takes more than a few (worst second: ${worstWindow})`);
}

// ---- 5. takes and legal places
{
  const g = seedHeart(9, base(list));
  const lit = list.map((w, i) => [i, Math.hypot(w.x - heart.x, w.y - heart.y, w.z - heart.z), w.light]).filter(([, d, l]) => l > 0 && d < reach).sort((a, b) => a[1] - b[1]);
  const want = lit.slice(0, H.most).map(([i]) => i);
  must(JSON.stringify(slots(g).map((k) => g.id[k])) === JSON.stringify(want), 'the slots hold the nearest lit wisps in the reach, nearest first');
  must(lit.length > H.most, 'the test world has more lit wisps than slots');
  const stillOn = Array.from(g.stillOff).map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
  must(JSON.stringify(stillOn) === JSON.stringify(lit.map(([i]) => i).sort((a, b) => a - b)), 'stillOff is the lit wisps within the reach, and no other');
  for (const k of slots(g)) {
    const rho = Math.hypot(g.x[k] - heart.x, g.y[k] - heart.y, g.z[k] - heart.z) / Math.sqrt(1 + g.rise[k] ** 2);
    must(rho > edge && rho <= reach + 1e-3, `slot ${k} lies out of the disc and inside the reach (${rho.toFixed(1)})`);
    must(Math.abs(Math.hypot(g.tx[k], g.ty[k], g.tz[k]) - 1) < 1e-4, `slot ${k} runs a unit way`);
    must(Number.isInteger(g.run[k]) && g.run[k] >= 2 && g.run[k] <= 6, `slot ${k} has a run of 2 to 6 whole cells (${g.run[k]})`);
    must(g.heat[k] >= 0 && g.heat[k] <= 1, `slot ${k} heat 0 to 1`);
    must(g.cycle[k] >= 1, `slot ${k} has been dealt at least once`);
  }
  must(g.fallen === 0, 'nothing has gone down into the disc at the start');
  const half = seedHeart(9, base(list, { share: 0.5 }));
  must(slots(half).length === 12 && half.drawn === 12, 'half the share, half the places');
  must(slots(seedHeart(9, base(list, { share: 0 }))).length === 0, 'no share, none');
  const few = list.map((w, i) => (i < 5 ? w : { ...w, light: 0 }));
  must(slots(seedHeart(9, base(few))).length === few.filter((w, i) => w.light > 0 && Math.hypot(w.x - heart.x, w.y - heart.y, w.z - heart.z) < reach).length, 'fewer lit wisps, fewer places (none invented)');
  const dark = seedHeart(9, base(list.map((w) => ({ ...w, light: 0 }))));
  must(slots(dark).length === 0 && dark.drawn === 0, 'no wisp lit, nothing drawn and nothing breaks');
  must(slots(seedHeart(9, base([]))).length === 0, 'no wisps at all');
  const wide = seedHeart(9, base(list, { heart: { ...heart, r: 5000 } }));
  must(Array.from(wide.rho).every(Number.isFinite), 'a huge heart (edge held inside the reach) is harmless');
}

// ---- 6. stepped on, both ways round
for (const way of [1, -1]) {
  const g = seedHeart(77, base(list, { way }));
  const before = slots(g).map((k) => ({ k, phi: g.phi[k], rho: g.rho[k], cycle: g.cycle[k] }));
  for (let f = 0; f < 300; f += 1) stepHeartGas(g, base(list, { way, dt: 1 / 60 }));
  let wrong = 0;
  for (const b of before) {
    if (g.cycle[b.k] !== b.cycle) continue; // dealt again: skip
    const turned = (g.phi[b.k] - b.phi) * way;
    if (!(turned > 0)) wrong += 1;
  }
  must(wrong === 0, `way ${way}: every seeded streamer turns the heart's own way when stepped on`);
}

say(`tolerances: KS ${TOL_KS}, sector premise ${TOL_SECTOR}, rate ${TOL_RATE * 100}%, slack ${TAKE_SLACK} whole`);
if (fail) {
  console.error(`${fail} claim(s) failed`);
  process.exit(1);
}
say('heartseed check: green');
