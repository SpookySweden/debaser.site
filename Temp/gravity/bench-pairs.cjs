/**
 * Scratch: which all-pairs loop is fastest in this engine (separate arrays, as nbody.ts has them, against one packed
 * array). Prints ms per call for 1,000 bodies, labelled. Stops itself after 60 s. node Temp/gravity/bench-pairs.cjs
 */
const os = require('node:os');
setTimeout(() => process.exit(3), 60_000).unref();
const n = 1000;
const e2 = 0.0025;
let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const x = new Float64Array(n), y = new Float64Array(n), z = new Float64Array(n), m = new Float64Array(n);
for (let i = 0; i < n; i += 1) { x[i] = rnd() * 100; y[i] = rnd() * 100; z[i] = rnd() * 4; m[i] = rnd(); }
const ax = new Float64Array(n), ay = new Float64Array(n), az = new Float64Array(n);

function separate() {
  ax.fill(0); ay.fill(0); az.fill(0);
  for (let i = 0; i < n; i += 1) {
    const xi = x[i], yi = y[i], zi = z[i], mi = m[i];
    let axi = 0, ayi = 0, azi = 0;
    for (let j = i + 1; j < n; j += 1) {
      const dx = x[j] - xi, dy = y[j] - yi, dz = z[j] - zi;
      const r2 = dx * dx + dy * dy + dz * dz + e2;
      const inv = 1 / (r2 * Math.sqrt(r2));
      const fi = m[j] * inv, fj = mi * inv;
      axi += dx * fi; ayi += dy * fi; azi += dz * fi;
      ax[j] -= dx * fj; ay[j] -= dy * fj; az[j] -= dz * fj;
    }
    ax[i] += axi; ay[i] += ayi; az[i] += azi;
  }
}

const P = new Float64Array(n * 4);
const A = new Float64Array(n * 4);
function packed() {
  for (let i = 0; i < n; i += 1) { P[i * 4] = x[i]; P[i * 4 + 1] = y[i]; P[i * 4 + 2] = z[i]; P[i * 4 + 3] = m[i]; }
  A.fill(0);
  for (let i = 0, pi = 0; i < n; i += 1, pi += 4) {
    const xi = P[pi], yi = P[pi + 1], zi = P[pi + 2], mi = P[pi + 3];
    let axi = 0, ayi = 0, azi = 0;
    for (let pj = pi + 4; pj < n * 4; pj += 4) {
      const dx = P[pj] - xi, dy = P[pj + 1] - yi, dz = P[pj + 2] - zi;
      const r2 = dx * dx + dy * dy + dz * dz + e2;
      const inv = 1 / (r2 * Math.sqrt(r2));
      const fi = P[pj + 3] * inv, fj = mi * inv;
      axi += dx * fi; ayi += dy * fi; azi += dz * fi;
      A[pj] -= dx * fj; A[pj + 1] -= dy * fj; A[pj + 2] -= dz * fj;
    }
    A[pi] += axi; A[pi + 1] += ayi; A[pi + 2] += azi;
  }
  for (let i = 0; i < n; i += 1) { ax[i] = A[i * 4]; ay[i] = A[i * 4 + 1]; az[i] = A[i * 4 + 2]; }
}

// Full n² (no writes to j): twice the pairs, but streaming reads only.
function full() {
  for (let i = 0, pi = 0; i < n; i += 1) { P[pi] = x[i]; P[pi + 1] = y[i]; P[pi + 2] = z[i]; P[pi + 3] = m[i]; pi += 4; }
  for (let i = 0, pi = 0; i < n; i += 1, pi += 4) {
    const xi = P[pi], yi = P[pi + 1], zi = P[pi + 2];
    let axi = 0, ayi = 0, azi = 0;
    for (let pj = 0; pj < n * 4; pj += 4) {
      const dx = P[pj] - xi, dy = P[pj + 1] - yi, dz = P[pj + 2] - zi;
      const r2 = dx * dx + dy * dy + dz * dz + e2;
      const f = P[pj + 3] / (r2 * Math.sqrt(r2));
      axi += dx * f; ayi += dy * f; azi += dz * f;
    }
    ax[i] = axi; ay[i] = ayi; az[i] = azi;
  }
}

const time = (fn) => {
  for (let k = 0; k < 50; k += 1) fn();
  const t = [];
  for (let k = 0; k < 200; k += 1) { const s = performance.now(); fn(); t.push(performance.now() - s); }
  t.sort((a, b) => a - b);
  return t[100];
};
console.log(`${os.hostname()} (${os.cpus()[0].model.trim()}): 1,000 bodies, median ms per call`);
for (let round = 0; round < 2; round += 1) console.log(`separate ${time(separate).toFixed(2)}  packed ${time(packed).toFixed(2)}  full ${time(full).toFixed(2)}`);
