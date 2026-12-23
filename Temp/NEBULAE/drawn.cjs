/*
 * HOW DRAWN OUT a cloud is, found with no eye: whether neighbouring edges in its light run the same way (sheets, threads, sweeps) or every way (lumps side by side).
 *   runs(field, n) -> 0 to 1: at every place, which way the picture changes there and round about (`NEAR` dots, a Gauss), and how far those ways agree; the mean, each place
 *   counted by how much it changes (the structure tensor's coherence). 1: all one way; 0: no way more than another.
 * What the numbers mean, over the ninety star-birth clouds (`straight.cjs` says them): 0.414 with the great eddies' push carried all through, 0.359 with no great eddies
 * at all. So 0.359 is nothing drawn out, not 0. (Tried and not taken: how long against wide a lump's outline is. It barely tells the two apart, 1.83 and 1.74.)
 */
const FINE = 1;
const NEAR = 7;
function blur(a, n, by) {
  const r = Math.ceil(2.5 * by), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * by * by))), all = k.reduce((p, q) => p + q, 0), across = new Float32Array(n * n), out = new Float32Array(n * n);
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { let v = 0; for (let i = Math.max(-r, -x); i <= Math.min(r, n - 1 - x); i += 1) v += k[i + r] * a[y * n + x + i]; across[y * n + x] = v / all; }
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { let v = 0; for (let i = Math.max(-r, -y); i <= Math.min(r, n - 1 - y); i += 1) v += k[i + r] * across[(y + i) * n + x]; out[y * n + x] = v / all; }
  return out;
}
function runs(field, n) {
  const f = blur(field, n, FINE), [xx, yy, xy] = [0, 1, 2].map(() => new Float32Array(n * n));
  for (let y = 1; y < n - 1; y += 1) for (let x = 1; x < n - 1; x += 1) { const o = y * n + x, p = f[o + 1] - f[o - 1], q = f[o + n] - f[o - n]; xx[o] = p * p; yy[o] = q * q; xy[o] = p * q; }
  const [a, b, c] = [xx, yy, xy].map((q) => blur(q, n, NEAR));
  let [one, all] = [0, 0];
  for (let o = 0; o < n * n; o += 1) { one += Math.hypot(a[o] - b[o], 2 * c[o]); all += a[o] + b[o]; }
  return all === 0 ? 0 : one / all;
}
/**
 * HOW MUCH OF THE LIGHT IS IN THREADS: at every place that stands above what is beside it, whether it does so one way only (a thread, a lip, a sheet seen edge on: it falls off across and goes on along) or
 * every way (a lump, a stone); the mean, each place counted by how sharply it stands out. 1: all threads; 0: all round lumps. `by`: how fine a thread is looked for (dots).
 */
function ridges(field, n, by) {
  const f = blur(field, n, by);
  let [one, all] = [0, 0];
  for (let y = 1; y < n - 1; y += 1) for (let x = 1; x < n - 1; x += 1) {
    const o = y * n + x, xx = f[o + 1] + f[o - 1] - 2 * f[o], yy = f[o + n] + f[o - n] - 2 * f[o], xy = (f[o + n + 1] + f[o - n - 1] - f[o + n - 1] - f[o - n + 1]) / 4;
    const mid = (xx + yy) / 2, off = Math.hypot((xx - yy) / 2, xy), most = mid - off, least = mid + off;
    if (most >= 0 || -most < Math.abs(least)) continue;
    one += -most * (1 - Math.abs(least) / -most);
    all += -most;
  }
  return all === 0 ? 0 : one / all;
}
module.exports = { runs, ridges };
