/*
 * HOW DRAWN OUT A CLOUD'S GAS IS, asked of the gas itself and not of a picture of it. (A picture adds up everything on a line of sight, and its light has rims, shadows and folds of its own: since the hollows
 * were filled with folds, a picture of a cloud with no great eddies at all scored the same as a real one's, 0.347 against 0.352: `drawn.cjs`, `../NEBULA-LIGHT/threads.cjs`.)
 *   stretched(gas, n, near) -> 0 to 1: at every place with gas, how the logarithm of the gas changes there and round about (`near` samples), each way by itself; and how much less it does so the way it
 *   does least than it would if all three ways were alike. A thread or a sheet hardly changes along itself: near 1. A stone changes every way alike: near 0. Each place counted by how much the gas changes.
 */
const LEAST = 0.03;
/** Evened out over `r` samples either side, three times along each way: as good as a Gauss. */
function even(a, n, r) {
  const line = new Float64Array(n + 1);
  for (let turn = 0; turn < 2; turn += 1) for (const step of [1, n, n * n]) for (let q = 0; q < n * n; q += 1) {
    const from = step === 1 ? q * n : step === n ? Math.floor(q / n) * n * n + (q % n) : q;
    for (let i = 0; i < n; i += 1) line[i + 1] = line[i] + a[from + i * step];
    for (let i = 0; i < n; i += 1) a[from + i * step] = (line[Math.min(n, i + r + 1)] - line[Math.max(0, i - r)]) / (2 * r + 1);
  }
  return a;
}
function stretched(gas, n, near = 2) {
  const all = n ** 3, log = Float32Array.from(gas, (g) => Math.log(Math.max(g, 1e-3))), t = Array.from({ length: 6 }, () => new Float32Array(all)), far = n * n;
  for (let k = 1; k < n - 1; k += 1) for (let j = 1; j < n - 1; j += 1) for (let i = 1; i < n - 1; i += 1) {
    const o = (k * n + j) * n + i;
    if (Math.min(gas[o], gas[o - 1], gas[o + 1], gas[o - n], gas[o + n], gas[o - far], gas[o + far]) < LEAST) continue;
    const [x, y, z] = [log[o + 1] - log[o - 1], log[o + n] - log[o - n], log[o + far] - log[o - far]];
    [x * x, y * y, z * z, x * y, x * z, y * z].forEach((v, c) => (t[c][o] = v));
  }
  for (const q of t) even(q, n, near);
  let [one, sum] = [0, 0];
  for (let o = 0; o < all; o += 1) {
    const [a, b, c, d, e, f] = t.map((q) => q[o]), trace = a + b + c;
    if (trace < 1e-6 || gas[o] < LEAST) continue;
    // (The least of its three: the least root of a cube, as `makers.ts` `narrowest` has it.)
    const mid = trace / 3, [p, q, r] = [a - mid, b - mid, c - mid], wide = Math.sqrt((p * p + q * q + r * r + 2 * (d * d + e * e + f * f)) / 6);
    const least = wide < 1e-9 ? mid : mid + 2 * wide * Math.cos((Math.acos(Math.max(-1, Math.min(1, (p * (q * r - f * f) - d * (d * r - f * e) + e * (d * f - q * e)) / (2 * wide ** 3)))) + 2 * Math.PI) / 3);
    one += trace * (1 - Math.max(0, least) / mid);
    sum += trace;
  }
  return sum === 0 ? 0 : one / sum;
}
module.exports = { stretched };
