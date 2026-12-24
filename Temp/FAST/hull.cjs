/*
 * THE WEB WITHOUT GRAVITY STEPS. "What meets, sticks" is the adhesion model (Burgers' equation with a vanishing friction), and that has a closed form: with T the
 * push's own potential (push = slope of T) and g the growth, the place x of the sheet's point q is the slope of the CONVEX HULL of q²/2 + g T(q). A hull of a whole
 * grid is two runs of "least of T(q) + (x - q)²/2", and that splits into rows and then columns; along one line it is the lower envelope of parabolas, found in one
 * walk (Felzenszwalb and Huttenlocher). So: no steps, a fixed small number of sums a dot, and only + - x / and "is it less": the same on every machine.
 */
'use strict';

/** `f` along one line of `n`: out[x] = least over q of f[q] + (x - q)²/2. `at`, `from`: room for the walk. */
function lineOf(f, n, out, at, from) {
  let k = 0;
  at[0] = 0; from[0] = -1e30; from[1] = 1e30;
  for (let q = 1; q < n; q += 1) {
    const fq = f[q] + 0.5 * q * q;
    let s;
    for (;;) { const p = at[k]; s = (fq - f[p] - 0.5 * p * p) / (q - p); if (s > from[k] || k === 0) break; k -= 1; }
    if (s <= from[k]) { at[k] = q; from[k + 1] = 1e30; continue; }
    k += 1; at[k] = q; from[k] = s; from[k + 1] = 1e30;
  }
  k = 0;
  for (let x = 0; x < n; x += 1) { while (from[k + 1] < x) k += 1; const p = at[k], d = x - p; out[x] = f[p] + 0.5 * d * d; }
}
/** Both ways over a grid that goes round (`round`) or not. `R`: no dot goes further than this many squares. */
function least(a, w, h, R, round = true) {
  const long = Math.max(w, h) + 2 * R, f = new Float64Array(long), g = new Float64Array(long), at = new Int32Array(long + 1), from = new Float64Array(long + 2), out = new Float64Array(w * h);
  for (let y = 0; y < h; y += 1) {
    const o = y * w;
    for (let x = 0; x < w; x += 1) f[x + R] = a[o + x];
    for (let i = 0; i < R; i += 1) { f[i] = round ? a[o + w - R + i] : a[o]; f[w + R + i] = round ? a[o + i] : a[o + w - 1]; }
    lineOf(f, w + 2 * R, g, at, from);
    for (let x = 0; x < w; x += 1) out[o + x] = g[x + R];
  }
  // (Columns, sixteen at a time: a column by itself misses the fast memory at every step.)
  const B = 16, box = new Float64Array(B * h);
  for (let x = 0; x < w; x += B) {
    for (let y = 0; y < h; y += 1) for (let b = 0; b < B; b += 1) box[b * h + y] = out[y * w + x + b];
    for (let b = 0; b < B; b += 1) {
      const o = b * h;
      for (let y = 0; y < h; y += 1) f[y + R] = box[o + y];
      for (let i = 0; i < R; i += 1) { f[i] = round ? box[o + h - R + i] : box[o]; f[h + R + i] = round ? box[o + i] : box[o + h - 1]; }
      lineOf(f, h + 2 * R, g, at, from);
      for (let y = 0; y < h; y += 1) box[o + y] = g[y + R];
    }
    for (let y = 0; y < h; y += 1) for (let b = 0; b < B; b += 1) out[y * w + x + b] = box[b * h + y];
  }
  return out;
}
/**
 * Where every point of the sheet lies. `T`: g times the push's potential, in squares² (its slope a square is the way in squares). `keep`: how much of the way past its
 * thread a point still goes (0: threads as thin as a hair). Hands places in squares off their own (`dx`, `dy`), and `hot`: what of its way it gave up, squared.
 */
function gatherAtOnce(T0, w, h, { R = 48, keep = 0, round = true } = {}) {
  // (Two browsers, or Windows and Linux, differ in the last digit of what comes in: seen, 24 December. So it is rounded once, to a 65,536th of a square².)
  const T = Float64Array.from(T0, (v) => Math.round(v * 65536) / 65536), n = w * h, up = least(T, w, h, R, round), down = new Float64Array(n);
  for (let i = 0; i < n; i += 1) down[i] = -up[i];
  const hull = least(down, w, h, R, round);
  const dx = new Float32Array(n), dy = new Float32Array(n), hot = new Float32Array(n);
  const X = round ? (x) => (x + w) % w : (x) => Math.max(0, Math.min(w - 1, x)), Y = round ? (y) => ((y + h) % h) * w : (y) => Math.max(0, Math.min(h - 1, y)) * w;
  for (let y = 0; y < h; y += 1) {
    const u = Y(y + 1), d = Y(y - 1), r = y * w;
    for (let x = 0; x < w; x += 1) {
      const i = r + x, e = X(x + 1), l = X(x - 1);
      // Its own way, were nothing in it; and the hull's.
      const ax = 0.5 * (T[r + e] - T[r + l]), ay = 0.5 * (T[u + x] - T[d + x]), bx = -0.5 * (hull[r + e] - hull[r + l]), by = -0.5 * (hull[u + x] - hull[d + x]);
      const off = T[i] + hull[i], free = off < 0.02 ? 1 - off * 50 : 0, k = free + (1 - free) * keep;
      dx[i] = bx + (ax - bx) * k; dy[i] = by + (ay - by) * k;
      hot[i] = (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
    }
  }
  return { dx, dy, hot };
}
module.exports = { least, lineOf, gatherAtOnce };
