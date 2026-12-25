// HOW MUCH OF A COARSE SAMPLE WILL BE STEEP once it is grown: counted level by level, a sample's slope against the slopes of its sixteen, then carried down to the finest. node Temp/land-record/steep.cjs <folder of .raw> ...   (136 or 164 samples a side)
const fs = require('node:fs'), path = require('node:path'), R = 6371000; const BINS = 16, LO = Math.log(0.002), HI = Math.log(2.5), binOf = (g) => Math.min(BINS - 1, Math.max(0, ((Math.log(Math.max(1e-6, g)) - LO) / (HI - LO)) * (BINS - 1)));
const rawOf = (f, SIDE) => { const b = fs.readFileSync(f), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); return new Float32Array(a, 0, SIDE * SIDE); };
/** Per level 2 to 6: from which bin of slope into which. `dirs`: [[folder, side], ...] */
function count(dirs) {
  const T = Array.from({ length: 8 }, () => new Float64Array(BINS * BINS));
  for (const [dir, SIDE] of dirs) { const EDGE = (SIDE - 128) / 2, had = new Map(), get = (n) => { if (!had.has(n)) { const f = path.join(dir, `${n}.raw`); had.set(n, fs.existsSync(f) ? rawOf(f, SIDE) : null); } return had.get(n); };
    for (const f of fs.readdirSync(dir)) { const m = /^(\d)-(\d)-(\d+)-(\d+)\.raw$/.exec(f); if (!m || +m[1] < 3 || +m[1] > 7) continue; const [, l, ff, i, j] = m.map(Number), P = get(`${l - 1}-${ff}-${i >> 2}-${j >> 2}`), S = get(`${l}-${ff}-${i}-${j}`); if (!P || !S) continue; const step = (2 * R) / 4 ** l / 128;
      const g = (h, x, y, s) => { const k = (y + EDGE) * SIDE + x + EDGE; return Math.hypot(h[k + 1] - h[k - 1], h[k + SIDE] - h[k - SIDE]) / (2 * s); };
      for (let y = 1; y < 31; y += 1) for (let x = 1; x < 31; x += 1) { const X = (i & 3) * 32 + x, Y = (j & 3) * 32 + y; if (P[(Y + EDGE) * SIDE + X + EDGE] <= 0) continue; const a = binOf(g(P, X, Y, step * 4)), a0 = Math.floor(a), t = a - a0; for (let v = -2; v < 2; v += 1) for (let u = -2; u < 2; u += 1) { const b = Math.round(binOf(g(S, x * 4 + u, y * 4 + v, step))); T[l - 1][a0 * BINS + b] += 1 - t; if (a0 + 1 < BINS) T[l - 1][(a0 + 1) * BINS + b] += t; } } } }
  return T;
}
/** Carried down: P[l][bin], how much of a sample of that slope is steeper than soil can lie on, at the finest. */
function carried(T, last) { const P = []; P[7] = Array.from({ length: BINS }, (_, b) => last(Math.exp(LO + (b / (BINS - 1)) * (HI - LO)))); for (let l = 6; l >= 2; l -= 1) { P[l] = P[l + 1].map((_, a) => { let s = 0, n = 0; for (let b = 0; b < BINS; b += 1) { const w = T[l][a * BINS + b]; s += w * P[l + 1][b]; n += w; } return n > 40 ? s / n : -1; }); for (let a = 1; a < BINS; a += 1) P[l][a] = Math.max(P[l][a], P[l][a - 1]); for (let a = BINS - 1; a >= 0; a -= 1) if (P[l][a] < 0) P[l][a] = 0; } return P; }
module.exports = { count, carried, BINS, LO, HI, binOf };
if (require.main === module && process.argv.length > 2) { const T = count(process.argv.slice(2).map((d) => [d, 136])), P = carried(T, (g) => 1 / (1 + Math.exp(-(g - 0.62) / 0.05))); for (let l = 2; l <= 7; l += 1) console.log(l, T[l].reduce((a, b) => a + b, 0) | 0, P[l].map((v) => v.toFixed(4)).join(' ')); console.log(Array.from({ length: BINS }, (_, b) => Math.exp(LO + (b / (BINS - 1)) * (HI - LO)).toFixed(3)).join(' ')); }
