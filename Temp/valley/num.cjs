// ONE VALLEY: the sums everything that decides a place is made of. Only + - * / and the square root, which every machine works out alike (no sine, no power, no exponential, no `**`).
/** A whole number stirred out of three: the same everywhere. */
function hash(a, b, c) {
  let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13) ^ (b | 0), 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 16) ^ Math.imul(c | 0, 0x27d4eb2f), 0x165667b1);
  return (h ^ (h >>> 15)) >>> 0;
}
const sq = (v) => v * v;
const rnd = (a, b, c) => hash(a, b, c) / 4294967296;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const lerp = (a, b, t) => a + (b - a) * t;
/** Sixteen ways of unit length, as fractions of whole numbers (3-4-5, 5-12-13, 8-15-17), so no angle is ever asked for. */
const WX = Float64Array.from([1, 12 / 13, 4 / 5, 8 / 17, 0, -8 / 17, -4 / 5, -12 / 13, -1, -12 / 13, -4 / 5, -8 / 17, 0, 8 / 17, 4 / 5, 12 / 13]);
const WY = Float64Array.from([0, 5 / 13, 3 / 5, 15 / 17, 1, 15 / 17, 3 / 5, 5 / 13, 0, -5 / 13, -3 / 5, -15 / 17, -1, -15 / 17, -3 / 5, -5 / 13]);
/** Even noise of slopes, about -1 to 1. */
function noise(x, y, seed) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = hash(i, j, seed) & 15, b = hash(i + 1, j, seed) & 15, c = hash(i, j + 1, seed) & 15, d = hash(i + 1, j + 1, seed) & 15;
  const p = u * u * u * (u * (u * 6 - 15) + 10), q = v * v * v * (v * (v * 6 - 15) + 10);
  const n0 = WX[a] * u + WY[a] * v, n1 = WX[b] * (u - 1) + WY[b] * v, n2 = WX[c] * u + WY[c] * (v - 1), n3 = WX[d] * (u - 1) + WY[d] * (v - 1);
  const m0 = n0 + (n1 - n0) * p, m1 = n2 + (n3 - n2) * p;
  return (m0 + (m1 - m0) * q) * 1.5;
}
/** ...of several sizes, each half the last. */
function many(x, y, seed, sizes) {
  let [s, a, t] = [0, 1, 0];
  for (let n = 0; n < sizes; n += 1) { s += noise(x, y, seed + n * 101) * a; t += a; a *= 0.5; x = x * 2 + 17.3; y = y * 2 - 9.1; }
  return s / t;
}
/** What lies between four samples of a grid, evenly. */
function line(A, n, x, y) {
  x = x < 0 ? 0 : x > n - 1.001 ? n - 1.001 : x; y = y < 0 ? 0 : y > n - 1.001 ? n - 1.001 : y;
  const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * n + i;
  const a = A[k] + (A[k + 1] - A[k]) * u, b = A[k + n] + (A[k + n + 1] - A[k + n]) * u;
  return a + (b - a) * v;
}
/** ...and bent, through sixteen (Catmull and Rom's curve). */
function curve(A, n, x, y) {
  x = x < 1 ? 1 : x > n - 2.001 ? n - 2.001 : x; y = y < 1 ? 1 : y > n - 2.001 ? n - 2.001 : y;
  const i = x | 0, j = y | 0, u = x - i, v = y - j;
  const a0 = u * (-0.5 + u * (1 - 0.5 * u)), a1 = 1 + u * u * (1.5 * u - 2.5), a2 = u * (0.5 + u * (2 - 1.5 * u)), a3 = u * u * (0.5 * u - 0.5);
  const b0 = v * (-0.5 + v * (1 - 0.5 * v)), b1 = 1 + v * v * (1.5 * v - 2.5), b2 = v * (0.5 + v * (2 - 1.5 * v)), b3 = v * v * (0.5 * v - 0.5);
  let k = (j - 1) * n + i - 1;
  let s = b0 * (A[k] * a0 + A[k + 1] * a1 + A[k + 2] * a2 + A[k + 3] * a3); k += n;
  s += b1 * (A[k] * a0 + A[k + 1] * a1 + A[k + 2] * a2 + A[k + 3] * a3); k += n;
  s += b2 * (A[k] * a0 + A[k + 1] * a1 + A[k + 2] * a2 + A[k + 3] * a3); k += n;
  return s + b3 * (A[k] * a0 + A[k + 1] * a1 + A[k + 2] * a2 + A[k + 3] * a3);
}
module.exports = { sq, hash, rnd, clamp, smooth, lerp, noise, many, line, curve };
