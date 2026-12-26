/* One picture against the one before it, that carried by the wheel. */
'use strict';
const grey = (v) => Math.max(0, 0.3 * (v & 255) + 0.59 * ((v >> 8) & 255) + 0.11 * ((v >> 16) & 255) - 5);
const blur = (a, w, h, r) => { const go = (src, n, m, sx, sy) => { const to = new Float32Array(src.length); for (let y = 0; y < m; y += 1) { let s = 0, c = 0; for (let x = 0; x < Math.min(r, n); x += 1) { s += src[y * sy + x * sx]; c += 1; } for (let x = 0; x < n; x += 1) { if (x + r < n) { s += src[y * sy + (x + r) * sx]; c += 1; } if (x - r - 1 >= 0) { s -= src[y * sy + (x - r - 1) * sx]; c -= 1; } to[y * sy + x * sx] = s / c; } } return to; }; return go(go(a, w, h, 1, w), h, w, w, 1); };
/** Threads alone: a little soft, less what lies about them, by the square root of the light. */
const threads = (l, w, h) => { const s = l.map(Math.sqrt), a = blur(s, w, h, 1), b = blur(s, w, h, 9); return a.map((v, i) => v - b[i]); };
function carried(l, w, h, { by, from, to }) { const out = new Float32Array(w * h).fill(NaN); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const u = from.x + (x + 0.5 - to.x) * by - 0.5, v = from.y + (y + 0.5 - to.y) * by - 0.5, a = Math.floor(u), b = Math.floor(v); if (a < 0 || b < 0 || a >= w - 1 || b >= h - 1) continue; const p = u - a, q = v - b, o = b * w + a; out[y * w + x] = (l[o] * (1 - p) + l[o + 1] * p) * (1 - q) + (l[o + w] * (1 - p) + l[o + w + 1] * p) * q; } return out; }
function corr(a, b, cells) { let [n, sa, sb, aa, bb, ab] = [0, 0, 0, 0, 0, 0]; for (const [i, j] of cells) { const [x, y] = [a[i], b[j]]; if (Number.isNaN(x)) continue; n += 1; sa += x; sb += y; aa += x * x; bb += y * y; ab += x * y; } if (n < 40) return null; const va = aa / n - (sa / n) ** 2, vb = bb / n - (sb / n) ** 2; return { r: (ab / n - (sa * sb) / n / n) / Math.sqrt(va * vb + 1e-9), va, vb }; }
/** The galaxy's own mark and the bracket about it aren't web: a small box there is left out. */
function compare(was, now, w, h, how) {
  const a0 = Float32Array.from(was, grey), b0 = Float32Array.from(now, grey), a1 = carried(a0, w, h, how); let [sa, sb, n, lit] = [0, 0, 0, 0]; const out = (i) => Math.abs((i % w) - how.to.x) < 16 && Math.abs(Math.floor(i / w) - how.to.y) < 16;
  for (let i = 0; i < a1.length; i += 1) { if (b0[i] > 12) lit += 1; if (Number.isNaN(a1[i]) || out(i)) continue; sa += a1[i]; sb += b0[i]; n += 1; }
  const light = 100 * (Math.exp(Math.abs(Math.log((sb / n + 0.5) / (sa / n + 0.5)))) - 1);
  const filled = a1.map((v) => (Number.isNaN(v) ? 0 : v)), A = threads(filled, w, h), B = threads(b0, w, h); for (let i = 0; i < A.length; i += 1) if (Number.isNaN(a1[i])) A[i] = NaN;
  const all = []; for (let i = 0; i < A.length; i += 1) if (!out(i)) all.push([i, i]); const same = corr(A, B, all)?.r ?? 1;
  // Tiles: how far each has to be shifted to lie best.
  const T = 32, R = 7, offs = []; for (let y0 = R; y0 + T < h - R; y0 += T) for (let x0 = R; x0 + T < w - R; x0 += T) { const at = (dx, dy) => { const c = []; for (let y = 0; y < T; y += 2) for (let x = 0; x < T; x += 2) c.push([(y0 + y) * w + x0 + x, (y0 + y + dy) * w + x0 + x + dx]); return corr(A, B, c); }; const zero = at(0, 0); if (zero === null || Math.min(zero.va, zero.vb) < 0.35) continue; let best = [zero.r + 0.02, 0]; for (let dy = -R; dy <= R; dy += 1) for (let dx = -R; dx <= R; dx += 1) { const c = at(dx, dy); if (c !== null && c.r > best[0]) best = [c.r, Math.hypot(dx, dy)]; } offs.push(best[1]); }
  offs.sort((p, q) => p - q); return { light, same, off: offs.length < 4 ? 0 : offs[Math.floor(offs.length * 0.9)], mean: sb / n, lit: (100 * lit) / b0.length };
}
/** Two pictures of one place: how far they are the same web, a thread allowed to lie a cell or two beside (the threads run together over three). */
function oneCloth(a, b, w, h, at) { const soft = (px) => { const s = Float32Array.from(px, (v) => Math.sqrt(grey(v))), p = blur(blur(s, w, h, 2), w, h, 2), q = blur(blur(s, w, h, 12), w, h, 12); return p.map((v, i) => v - q[i]); }, A = soft(a), B = soft(b), cells = []; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (Math.abs(x - at.x) > 16 || Math.abs(y - at.y) > 16) cells.push([y * w + x, y * w + x]); return corr(A, B, cells).r; }
module.exports = { compare, oneCloth };
