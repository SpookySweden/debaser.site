/**
 * TERRAIN's clouds (app/lib/backdrops/starfieldplus/terrain/clouds.ts, "PORTABLE: CLOUDS"), held from what the functions compute:
 *   SEED     the same seed gives the same clouds; two seeds differ; a call leaves no trace on the next
 *   PURE     inputs are never mutated (the grid object is frozen, its arrays and the field are compared before and after);
 *            Math.random is made to throw for the whole run
 *   GRID     over a patch of the sphere the share of points in cloud is within 0.1 of the grid's cloud (0.75 north, 0.25 south)
 *   STAY     (B2) in 1/60 s no point's cover changes by more than BOUND
 *   WIND     over 60 s a cloud moves with the wind: east wind, north wind, and the zonal bands with no winds (trades go west
 *            at the equator); never against it
 *   SEAM     no step across longitude +-pi, across the grid's own wrap, or at the poles (a pair across differs no more than
 *            neighbours elsewhere at the same spacing)
 *   BLOCKY   of the cloud-edge crossings on a fine raster over a checkerboard grid, under 40% lie on the grid's cell lines
 *   SHADOW   cloudShadow correlates better with cover read sunward than anti-sunward (sun at 30 degrees); clear sky is 1
 *   RAIN     rain is 0 wherever storm is 0 and under every clear point; storm is 0 where there is no cloud
 *   DENSITY  0 above the top and below the base, and no step in h between
 *   SPEED    20,000 cloudAt and 20,000 cloudShadow calls timed (machine labelled; nothing asserted)
 * The module is transpiled in memory. CLOUDS_SRC names another source to test (the mutate script's plants).
 * Run: node Temp/check-terrain-clouds.cjs   (through heavy-step: it needs the typescript package)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain');
const SRC = process.env.CLOUDS_SRC || path.join(DIR, 'clouds.ts');
const quiet = process.env.CLOUDS_QUIET === '1';
const say = (...a) => { if (!quiet) console.log(...a); };

function loadTs(file, requires) {
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (r) => requires[r]);
  return mod.exports;
}
const noise = loadTs(path.join(DIR, 'noise.ts'), {});
const C = loadTs(SRC, { './noise': noise });

const realRandom = Math.random;
Math.random = () => { throw new Error('Math.random was called: the clouds must be seeded'); };

const ROWS = 16;
const COLS = 32;
const OUT = { cover: 0, storm: 0, base: 0, top: 0 };
const DEG = Math.PI / 180;
const unit = (lat, lon) => [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
const fib = (n, i) => unit(Math.asin(1 - (2 * (i + 0.5)) / n), i * 2.399963229728653);
const cover = (F, G, lat, lon, t) => { const p = unit(lat, lon); C.cloudAt(F, G, p[0], p[1], p[2], t, OUT); return OUT.cover; };

/** A grid: cloud/storm/east/north as functions of (row, col, lat in radians). */
function mkGrid(o) {
  const mk = (f) => { const a = new Float32Array(ROWS * COLS); for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) a[r * COLS + c] = f(r, c, (90 - ((r + 0.5) * 180) / ROWS) * DEG); return a; };
  const g = { cloud: mk(o.cloud), storm: mk(o.storm || (() => 0)), rows: ROWS, cols: COLS, sunAt: o.sunAt || 0 };
  if (o.east) g.east = mk(o.east);
  if (o.north) g.north = mk(o.north);
  if (o.sunLon !== undefined) g.sunLon = o.sunLon;
  return g;
}
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// SEED
{
  const G = mkGrid({ cloud: () => 0.5 });
  const a = C.makeClouds(1234);
  const b = C.makeClouds(1234);
  const c = C.makeClouds(98765);
  let same = 0;
  let diff = 0;
  const N = 600;
  for (let i = 0; i < N; i += 1) {
    const p = fib(N, i);
    C.cloudAt(a, G, p[0], p[1], p[2], 10, OUT);
    const va = OUT.cover;
    C.cloudAt(b, G, p[0], p[1], p[2], 10, OUT);
    if (OUT.cover === va) same += 1;
    C.cloudAt(c, G, p[0], p[1], p[2], 10, OUT);
    if ((OUT.cover > 0) !== (va > 0)) diff += 1;
    C.cloudAt(a, G, p[0], p[1], p[2], 10, OUT);
    assert.equal(OUT.cover, va, 'SEED: a call leaves no trace on the next (same field, same point, same cover)');
  }
  say(`SEED  same seed identical ${same}/${N}; another seed differs in cloud/clear at ${((100 * diff) / N).toFixed(0)}% of points`);
  assert.equal(same, N, 'SEED: the same seed gives the same cover everywhere');
  assert.ok(diff / N > 0.3, `SEED: two seeds make different clouds (differ at ${((100 * diff) / N).toFixed(0)}%, need over 30%)`);
}

// PURE: inputs not mutated
{
  const G = mkGrid({ cloud: (r, c) => 0.3 + 0.4 * Math.sin(r + c), storm: (r) => (r < 8 ? 0.6 : 0), east: () => 0.3, north: () => -0.1 });
  const F = C.makeClouds(5);
  Object.freeze(G);
  Object.freeze(F);
  const snap = {
    cloud: Float32Array.from(G.cloud), storm: Float32Array.from(G.storm), east: Float32Array.from(G.east), north: Float32Array.from(G.north),
    perm: Uint8Array.from(F.shape.perm), grad: Uint8Array.from(F.shape.grad), warp: Uint8Array.from(F.warp.perm), layer: Uint8Array.from(F.layer.perm), veil: Uint8Array.from(F.veil.perm),
  };
  const keys = JSON.stringify(Object.keys(F));
  for (let i = 0; i < 300; i += 1) {
    const p = fib(300, i);
    C.cloudAt(F, G, p[0], p[1], p[2], i, OUT);
    C.cloudDensity(F, G, p[0], p[1], p[2], 0.006, i);
    C.cloudShadow(F, G, p[0], p[1], p[2], 0.5, 0.5, 0.7071, i);
    C.rainAt(F, G, p[0], p[1], p[2], i);
  }
  assert.deepEqual(Array.from(G.cloud), Array.from(snap.cloud), 'PURE: the grid\'s cloud array was changed');
  assert.deepEqual(Array.from(G.storm), Array.from(snap.storm), 'PURE: the grid\'s storm array was changed');
  assert.deepEqual(Array.from(G.east), Array.from(snap.east), 'PURE: the grid\'s east array was changed');
  assert.deepEqual(Array.from(G.north), Array.from(snap.north), 'PURE: the grid\'s north array was changed');
  assert.deepEqual(Array.from(F.shape.perm), Array.from(snap.perm), 'PURE: the field\'s noise was changed');
  assert.deepEqual(Array.from(F.shape.grad), Array.from(snap.grad), 'PURE: the field\'s noise gradients were changed');
  assert.deepEqual(Array.from(F.warp.perm), Array.from(snap.warp), 'PURE: the warp noise was changed');
  assert.deepEqual(Array.from(F.layer.perm), Array.from(snap.layer), 'PURE: the layer noise was changed');
  assert.deepEqual(Array.from(F.veil.perm), Array.from(snap.veil), 'PURE: the veil noise was changed');
  assert.equal(JSON.stringify(Object.keys(F)), keys, 'PURE: the field gained or lost a key');
  assert.equal(JSON.stringify(Object.keys(G)), JSON.stringify(Object.keys(mkGrid({ cloud: () => 0, east: () => 0, north: () => 0 }))), 'PURE: the grid gained or lost a key');
  say('PURE  frozen grid and field, 1200 calls: nothing changed; Math.random never called');
}

// GRID: the share in cloud follows the grid
{
  const G = mkGrid({ cloud: (r) => (r < ROWS / 2 ? 0.75 : 0.25) });
  const worst = [];
  for (const seed of [11, 4242]) {
    const F = C.makeClouds(seed);
    for (const t of [3, 777.5]) {
      let nN = 0, cN = 0, nS = 0, cS = 0;
      const N = 12000;
      for (let i = 0; i < N; i += 1) {
        const p = fib(N, i);
        const lat = Math.asin(p[1]);
        if (Math.abs(lat) < 25 * DEG) continue;
        C.cloudAt(F, G, p[0], p[1], p[2], t, OUT);
        if (lat > 0) { nN += 1; if (OUT.cover > 0) cN += 1; } else { nS += 1; if (OUT.cover > 0) cS += 1; }
      }
      const sN = cN / nN;
      const sS = cS / nS;
      say(`GRID  seed ${seed} t ${t}: north share ${sN.toFixed(3)} (grid 0.75), south ${sS.toFixed(3)} (grid 0.25)`);
      worst.push(Math.abs(sN - 0.75), Math.abs(sS - 0.25));
      assert.ok(Math.abs(sN - 0.75) <= 0.1, `GRID: north patch cloud share ${sN.toFixed(3)} is not within 0.1 of the grid's 0.75`);
      assert.ok(Math.abs(sS - 0.25) <= 0.1, `GRID: south patch cloud share ${sS.toFixed(3)} is not within 0.1 of the grid's 0.25`);
    }
  }
  say(`GRID  worst error ${Math.max(...worst).toFixed(3)}`);
}

// STAY (B2) and WIND
{
  const BOUND = 0.05;
  const G = mkGrid({ cloud: () => 0.5, east: () => 0.6, north: () => 0.2 });
  const F = C.makeClouds(77);
  let worst = 0;
  const N = 800;
  for (let i = 0; i < N; i += 1) {
    const p = fib(N, i);
    for (const t of [0, 13.37, 29.9, 61.1]) {
      C.cloudAt(F, G, p[0], p[1], p[2], t, OUT);
      const a = OUT.cover;
      C.cloudAt(F, G, p[0], p[1], p[2], t + 1 / 60, OUT);
      const d = Math.abs(OUT.cover - a);
      if (d > worst) worst = d;
    }
  }
  say(`STAY  largest change of cover in 1/60 s over ${N * 4} samples: ${worst.toFixed(4)} (bound ${BOUND})`);
  assert.ok(worst <= BOUND, `STAY: a point's cover changed by ${worst.toFixed(4)} in 1/60 s, over the bound ${BOUND}`);

  /** The shift (in samples) that best lines up B[i] with A[i - s], summed over several starts. */
  const shiftOf = (F2, G2, line, n, span, maxShift, circular) => {
    const sums = new Float64Array(2 * maxShift + 1);
    for (const t0 of [5, 53, 101]) {
      const A = new Float64Array(n);
      const B = new Float64Array(n);
      for (let i = 0; i < n; i += 1) { A[i] = cover(F2, G2, ...line(i), t0); B[i] = cover(F2, G2, ...line(i), t0 + span); }
      for (let s = -maxShift; s <= maxShift; s += 1) {
        let e = 0;
        let m = 0;
        for (let i = 0; i < n; i += 1) {
          let j = i - s;
          if (circular) j = ((j % n) + n) % n; else if (j < 0 || j >= n) continue;
          const d = B[i] - A[j];
          e += d * d;
          m += 1;
        }
        sums[s + maxShift] += e / m;
      }
    }
    let best = 0;
    for (let k = 1; k < sums.length; k += 1) if (sums[k] < sums[best]) best = k;
    return best - maxShift;
  };
  const N1 = 1440;
  const eastLine = (i) => [20 * DEG, (i / N1) * Math.PI * 2];
  const sE = shiftOf(F, mkGrid({ cloud: () => 0.5, east: () => 0.6 }), eastLine, N1, 60, 80, true);
  say(`WIND  east wind 0.6: the clouds shifted ${sE} samples (0.25 deg of longitude each) east in 60 s (the wind carries about 16)`);
  assert.ok(sE >= 6 && sE <= 40, `WIND: with an east wind the clouds shifted ${sE} samples east in 60 s (need 6 to 40, never against it)`);
  const N2 = 400;
  const northLine = (i) => [(-50 + (i / N2) * 100) * DEG, 0.4];
  const sN = shiftOf(F, mkGrid({ cloud: () => 0.5, north: () => 0.6 }), northLine, N2, 60, 60, false);
  say(`WIND  north wind 0.6: the clouds shifted ${sN} samples (0.25 deg of latitude each) north in 60 s (the wind carries about 13)`);
  assert.ok(sN >= 5 && sN <= 35, `WIND: with a north wind the clouds shifted ${sN} samples north in 60 s (need 5 to 35, never against it)`);
  const eqLine = (i) => [0, (i / N1) * Math.PI * 2];
  const sZ = shiftOf(F, mkGrid({ cloud: () => 0.5 }), eqLine, N1, 60, 80, true);
  say(`WIND  no winds, equator: the clouds shifted ${sZ} samples (the trades carry them about 7 west)`);
  assert.ok(sZ <= -2, `WIND: with no winds the trades should carry the equator's clouds west; they shifted ${sZ}`);
}

// SEAM
{
  const eps = 1e-4;
  for (const [name, G] of [
    ['sunAt 0', mkGrid({ cloud: (r, c) => 0.15 + 0.7 * ((c * 7 + r * 3) % 11) / 10, storm: (r, c) => (c % 5) / 6, east: (r, c) => (c % 3) - 1, north: (r, c) => ((c + r) % 4) / 4 - 0.4 })],
    ['sunAt 1.3 sunLon 0.4', mkGrid({ cloud: (r, c) => 0.15 + 0.7 * ((c * 7 + r * 3) % 11) / 10, storm: (r, c) => (c % 5) / 6, sunAt: 1.3, sunLon: 0.4 })],
  ]) {
    const F = C.makeClouds(31);
    const t = 91.7;
    let elseMax = 0;
    const R = rng(3);
    for (let i = 0; i < 4000; i += 1) {
      const lat = (R() * 170 - 85) * DEG;
      const lon = R() * Math.PI * 2 - Math.PI;
      const d = Math.abs(cover(F, G, lat, lon, t) - cover(F, G, lat, lon + 2 * eps / Math.cos(lat), t));
      if (d > elseMax) elseMax = d;
    }
    const sunLon = G.sunLon || 0;
    // the date line and the grid's own wrap (where its column index goes round)
    let seamMax = 0;
    for (const centre of [Math.PI, sunLon - G.sunAt, sunLon - G.sunAt + (0.5 * Math.PI * 2) / COLS]) {
      for (let i = 0; i < 300; i += 1) {
        const lat = (-85 + (170 * i) / 299) * DEG;
        const k = 2 * eps / Math.cos(lat);
        const d = Math.abs(cover(F, G, lat, centre - k / 2, t) - cover(F, G, lat, centre + k / 2, t));
        if (d > seamMax) seamMax = d;
      }
    }
    // the poles: two points a hair from the pole, opposite each other
    let poleMax = 0;
    for (const sign of [1, -1]) {
      for (let i = 0; i < 40; i += 1) {
        const lon = (i / 40) * Math.PI * 2;
        const lat = sign * (90 * DEG - eps);
        const d = Math.abs(cover(F, G, lat, lon, t) - cover(F, G, lat, lon + Math.PI, t));
        if (d > poleMax) poleMax = d;
      }
    }
    say(`SEAM  ${name}: neighbours elsewhere differ by up to ${elseMax.toFixed(5)}; across the date line and the grid's wrap up to ${seamMax.toFixed(5)}; across the poles up to ${poleMax.toFixed(5)}`);
    assert.ok(seamMax <= 2 * elseMax + 1e-3, `SEAM (${name}): a step of ${seamMax.toFixed(5)} across a longitude seam (neighbours elsewhere: ${elseMax.toFixed(5)})`);
    assert.ok(poleMax <= 2 * elseMax + 1e-3, `SEAM (${name}): a step of ${poleMax.toFixed(5)} across a pole (neighbours elsewhere: ${elseMax.toFixed(5)})`);
  }
}

// BLOCKY
{
  const G = mkGrid({ cloud: (r, c) => ((r + c) % 2 === 0 ? 0.88 : 0.12) });
  const F = C.makeClouds(8);
  const t = 20;
  const lineLon = (k) => (k * Math.PI * 2) / COLS; // sunAt 0: the cell edges in longitude
  const lineLat = (k) => 90 * DEG - (k * Math.PI) / ROWS;
  const nearLine = (v, lineOf, count) => { let m = 1e9; for (let k = 0; k <= count; k += 1) m = Math.min(m, Math.abs(v - lineOf(k))); return m; };
  let total = 0;
  let onLine = 0;
  const tol = 0.2 * DEG;
  // along longitude at fixed latitudes (the longitude's cell edges), then along latitude at fixed longitudes
  for (let la = 5; la < 65; la += 0.5) {
    let prev = cover(F, G, la * DEG, -Math.PI, t);
    for (let lo = -179.9; lo <= 180; lo += 0.1) {
      const cur = cover(F, G, la * DEG, lo * DEG, t);
      if ((cur > 0) !== (prev > 0)) {
        total += 1;
        const mid = (lo - 0.05) * DEG;
        const m = nearLine(((mid % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), lineLon, COLS);
        if (m <= tol) onLine += 1;
      }
      prev = cur;
    }
  }
  for (let lo = -180; lo < 180; lo += 0.5) {
    let prev = cover(F, G, 5 * DEG, lo * DEG, t);
    for (let la = 5.1; la <= 65; la += 0.1) {
      const cur = cover(F, G, la * DEG, lo * DEG, t);
      if ((cur > 0) !== (prev > 0)) {
        total += 1;
        const m = nearLine((la - 0.05) * DEG, lineLat, ROWS);
        if (m <= tol) onLine += 1;
      }
      prev = cur;
    }
  }
  say(`BLOCKY ${total} cloud-edge crossings on a 0.1 degree raster over a checkerboard grid; ${onLine} (${((100 * onLine) / total).toFixed(1)}%) on the grid's cell lines`);
  assert.ok(total > 500, `BLOCKY: only ${total} crossings found (the raster tests nothing)`);
  assert.ok(onLine / total < 0.4, `BLOCKY: ${((100 * onLine) / total).toFixed(1)}% of cloud edges lie on the grid's own cell lines (need under 40%)`);
}

// SHADOW
{
  const G = mkGrid({ cloud: () => 0.5 });
  const F = C.makeClouds(19);
  const t = 40;
  const ev = Math.sin(30 * DEG);
  const eh = Math.cos(30 * DEG);
  const sh = [];
  const cs = [];
  const ca = [];
  const R = rng(12);
  for (let i = 0; i < 1500; i += 1) {
    const lat = (R() * 100 - 50) * DEG;
    const lon = R() * Math.PI * 2;
    const p = unit(lat, lon);
    const cc = Math.cos(lat);
    const E = [-p[2] / cc, 0, p[0] / cc];
    const l = [ev * p[0] + eh * E[0], ev * p[1] + eh * E[1], ev * p[2] + eh * E[2]];
    C.cloudAt(F, G, p[0], p[1], p[2], t, OUT);
    const mid = 0.5 * (OUT.base + OUT.top);
    const off = mid / ev;
    const read = (sg) => {
      const q = [p[0] + sg * l[0] * off, p[1] + sg * l[1] * off, p[2] + sg * l[2] * off];
      const len = Math.hypot(q[0], q[1], q[2]);
      C.cloudAt(F, G, q[0] / len, q[1] / len, q[2] / len, t, OUT);
      return OUT.cover;
    };
    const s = C.cloudShadow(F, G, p[0], p[1], p[2], l[0], l[1], l[2], t);
    assert.ok(s >= 0 && s <= 1, `SHADOW: ${s} is outside 0..1`);
    sh.push(1 - s);
    cs.push(read(1));
    ca.push(read(-1));
  }
  const corr = (a, b) => {
    const n = a.length;
    const ma = a.reduce((s, v) => s + v, 0) / n;
    const mb = b.reduce((s, v) => s + v, 0) / n;
    let sab = 0, saa = 0, sbb = 0;
    for (let i = 0; i < n; i += 1) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; }
    return sab / Math.sqrt(saa * sbb);
  };
  const clamp = (v) => Math.min(1, Math.max(-0.1, v));
  const rs = corr(sh, cs.map(clamp));
  const ra = corr(sh, ca.map(clamp));
  say(`SHADOW shade vs cover read sunward ${rs.toFixed(3)}, anti-sunward ${ra.toFixed(3)} (sun 30 degrees up)`);
  assert.ok(rs > ra + 0.03, `SHADOW: shade correlates ${rs.toFixed(3)} with sunward cover and ${ra.toFixed(3)} with anti-sunward: it must be better sunward`);
  assert.ok(rs > 0.85, `SHADOW: shade correlates only ${rs.toFixed(3)} with the cover where the sun's ray crosses the layer`);
  const clear = mkGrid({ cloud: () => 0 });
  let minClear = 1;
  for (let i = 0; i < 200; i += 1) {
    const p = fib(200, i);
    minClear = Math.min(minClear, C.cloudShadow(F, clear, p[0], p[1], p[2], p[0], p[1], p[2], t));
  }
  assert.ok(minClear > 0.99, `SHADOW: clear sky still casts shade (lightest ${minClear.toFixed(3)} of 1)`);
  const dark = mkGrid({ cloud: () => 1 });
  let maxDark = 0;
  for (let i = 0; i < 200; i += 1) {
    const p = fib(200, i);
    maxDark = Math.max(maxDark, C.cloudShadow(F, dark, p[0], p[1], p[2], p[0], p[1], p[2], t));
  }
  assert.ok(maxDark < 0.5, `SHADOW: a full overcast under a high sun still lets ${maxDark.toFixed(3)} through at its brightest point`);
}

// RAIN and STORM
{
  const G = mkGrid({ cloud: () => 0.6, storm: (r) => (r < ROWS / 2 ? 0.9 : 0) });
  const F = C.makeClouds(23);
  let wet = 0;
  let stormy = 0;
  const N = 5000;
  for (let i = 0; i < N; i += 1) {
    const p = fib(N, i);
    C.cloudAt(F, G, p[0], p[1], p[2], 33, OUT);
    const rain = C.rainAt(F, G, p[0], p[1], p[2], 33);
    assert.ok(rain >= 0 && rain <= 1, `RAIN: ${rain} is outside 0..1`);
    assert.ok(OUT.storm >= 0 && OUT.storm <= 1, `RAIN: storm ${OUT.storm} is outside 0..1`);
    if (OUT.cover <= 0) assert.equal(OUT.storm, 0, `RAIN: storm ${OUT.storm} in clear sky (cover ${OUT.cover.toFixed(2)})`);
    if (OUT.storm === 0) assert.equal(rain, 0, `RAIN: rain ${rain} where storm is 0`);
    if (OUT.cover <= 0) assert.equal(rain, 0, `RAIN: rain ${rain} under a clear sky`);
    if (p[1] < -0.16) assert.equal(rain, 0, `RAIN: rain ${rain} on the stormless half`);
    if (OUT.storm > 0.3) stormy += 1;
    if (rain > 0.1) wet += 1;
  }
  say(`RAIN  ${N} points: ${stormy} stormy, ${wet} with rain over 0.1; none anywhere storm or cloud is 0`);
  assert.ok(stormy > 300 && wet > 100, `RAIN: the stormy half has too little storm (${stormy}) or rain (${wet})`);
}

// DENSITY
{
  const G = mkGrid({ cloud: () => 0.6, storm: (r) => (r < ROWS / 2 ? 0.6 : 0) });
  const F = C.makeClouds(41);
  let inside = 0;
  let maxStep = 0;
  for (let i = 0; i < 400; i += 1) {
    const p = fib(400, i);
    C.cloudAt(F, G, p[0], p[1], p[2], 5, OUT);
    const base = OUT.base;
    const top = OUT.top;
    const cov = OUT.cover;
    assert.ok(base > 0 && top > base, `DENSITY: base ${base}, top ${top}: the layer has no height`);
    for (const h of [0, base * 0.5, base - 1e-9, base]) assert.equal(C.cloudDensity(F, G, p[0], p[1], p[2], h, 5), 0, `DENSITY: ${h} at or below the base ${base} is not 0`);
    for (const h of [top, top + 1e-9, top * 1.5, top + 0.05, 1]) assert.equal(C.cloudDensity(F, G, p[0], p[1], p[2], h, 5), 0, `DENSITY: ${h} at or above the top ${top} is not 0`);
    if (cov <= 0) { assert.equal(C.cloudDensity(F, G, p[0], p[1], p[2], 0.5 * (base + top), 5), 0, 'DENSITY: density in clear sky'); continue; }
    let prev = 0;
    let mx = 0;
    for (let k = 0; k <= 400; k += 1) {
      const d = C.cloudDensity(F, G, p[0], p[1], p[2], base + ((top - base) * k) / 400, 5);
      assert.ok(d >= 0 && d <= 1, `DENSITY: ${d} is outside 0..1`);
      if (d > mx) mx = d;
      if (k > 0) maxStep = Math.max(maxStep, Math.abs(d - prev));
      prev = d;
    }
    if (cov > 1.2 && mx > 0.3) inside += 1;
  }
  say(`DENSITY 0 at and beyond base and top at 400 points; the largest step between neighbours in 400 slices of the layer ${maxStep.toFixed(4)}; ${inside} points have a body`);
  assert.ok(inside > 50, `DENSITY: only ${inside} cloud points have any body`);
  assert.ok(maxStep < 0.06, `DENSITY: density steps by ${maxStep.toFixed(4)} between neighbouring heights (need under 0.06)`);
}

// SPEED
{
  const G = mkGrid({ cloud: () => 0.5, storm: () => 0.3, east: () => 0.3, north: () => 0.1 });
  const F = C.makeClouds(2);
  const pts = [];
  for (let i = 0; i < 20000; i += 1) pts.push(fib(20000, i));
  for (let i = 0; i < 2000; i += 1) C.cloudAt(F, G, pts[i][0], pts[i][1], pts[i][2], 1, OUT);
  let t0 = process.hrtime.bigint();
  for (let i = 0; i < 20000; i += 1) C.cloudAt(F, G, pts[i][0], pts[i][1], pts[i][2], 1 + i * 1e-3, OUT);
  const aMs = Number(process.hrtime.bigint() - t0) / 1e6;
  t0 = process.hrtime.bigint();
  let sum = 0;
  for (let i = 0; i < 20000; i += 1) sum += C.cloudShadow(F, G, pts[i][0], pts[i][1], pts[i][2], 0.5, 0.5, 0.7071, 1 + i * 1e-3);
  const sMs = Number(process.hrtime.bigint() - t0) / 1e6;
  say(`SPEED on ${os.hostname()} (${os.cpus()[0].model.trim()}, node ${process.version}): 20,000 cloudAt ${aMs.toFixed(1)} ms (${((aMs * 1000) / 20000).toFixed(2)} us each); 20,000 cloudShadow ${sMs.toFixed(1)} ms (${((sMs * 1000) / 20000).toFixed(2)} us each) [${sum > 0 ? 'ok' : '?'}]`);
}

Math.random = realRandom;
say('check-terrain-clouds: all claims held');
