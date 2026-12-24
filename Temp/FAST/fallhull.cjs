/*
 * PROOF 3, the fall: THE WHOLE's nested gravity run (`fall.cjs`, 100 to 130 s) against one hull for each width, each worked out by itself. The ripples are the very same, dealt
 * by the same numbers; the only thing that differs is how they gather. For a window one asks first (coarsely) which piece of the sheet ends up in it, and then lays a fine
 * lattice over that piece alone: so a thick place gets as many dots as a thin one, and no width waits for another.
 *   node Temp/FAST/fallhull.cjs <out folder> [--patch 4261] [--deep 5] [--share 4] [--dots 1024] [--w 768] [--goal x:y] [--soft 1.2]
 * Writes the same `fall-*.map.gz` as `fall.cjs`, for `Temp/WHOLE/stills.cjs`.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const B = require('../WHOLE/fabric.cjs'), { random } = require('../THE-VIEW/load.cjs');
const { lineOf } = require('./hull.cjs');
const opt = (k, or) => { const i = process.argv.indexOf(`--${k}`); return i === -1 ? or : process.argv[i + 1]; }, now = () => performance.now();
const { R, C, W, H } = B, wave = (i, n, span) => (2 * Math.PI * (i < n / 2 ? i : i - n)) / span, gauss = (r) => Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(2 * Math.PI * r());

/** The ripples' potential on every lattice, as the weights of a smooth cubic (so that its slope has no kinks to gather on). The same spectra as `nested.cjs`. */
function ripplesOf(cycle, place, { NX = 1024, M = 512, deep = 5, share = 4, more = 1.8 }) {
  const NY = NX / 2, hairs = { more, from: 25 }, out = [], weights = (re, im, w, h, sx, sy) => {
    for (let y = 0; y < h; y += 1) { const ky = wave(y, h, sy), by = (2 + Math.cos((ky * sy) / h)) / 3; for (let x = 0; x < w; x += 1) { const kx = wave(x, w, sx), k2 = kx * kx + ky * ky, i = y * w + x, q = k2 === 0 || x === w / 2 || y === h / 2 ? 0 : 1 / (k2 * by * ((2 + Math.cos((kx * sx) / w)) / 3)); re[i] *= q; im[i] *= q; } }
    B.fft(re, im, w, h, true); return Float32Array.from(re); };
  const L0 = B.finerRipples(cycle, NX, NY, hairs); out.push({ a: weights(L0.re, L0.im, NX, NY, W, H), w: NX, h: NY, sx: W, sy: H, x0: 0, y0: 0 });
  const smooth = R.SPECTRUM.smooth / R.GW, n0 = R.GW * R.GH, k1 = 2 * Math.PI * hairs.from; let sum = 0;
  for (let iy = 0; iy < R.GH; iy += 1) for (let ix = 0; ix < R.GW; ix += 1) { const kx = wave(ix, R.GW, W), ky = wave(iy, R.GH, H), k2 = kx * kx + ky * ky; if (k2 > 0) sum += R.power(Math.sqrt(k2)) * Math.exp(-k2 * smooth * smooth); }
  for (let k = 1; k <= deep; k += 1) {
    const side = W / share ** k, over = k === 1 ? (Math.PI * NX) / W : (Math.PI * M) / (side * share), n = M * M, re = new Float64Array(n), im = new Float64Array(n), r = random(R.hash(R.CYCLICAL_SEED, 42, cycle.u, cycle.n, k, Math.floor(place.x * 4096), Math.floor(place.y * 4096)));
    for (let i = 0; i < n; i += 1) re[i] = gauss(r); B.fft(re, im, M, M); const by = Math.sqrt(((n0 / sum) * (n / n0)) * ((W * H) / (side * side)));
    for (let iy = 0; iy < M; iy += 1) for (let ix = 0; ix < M; ix += 1) { const kx = wave(ix, M, side), ky = wave(iy, M, side), i = iy * M + ix, kk = Math.hypot(kx, ky), g = Math.abs(kx) < over && Math.abs(ky) < over ? 0 : by * Math.sqrt(R.power(kk) * (1 + (kk / k1) ** 2) ** (more / 2)); re[i] *= g; im[i] *= g; }
    out.push({ a: weights(re, im, M, M, side, side), w: M, h: M, sx: side, sy: side, x0: place.x - side / 2, y0: place.y - side / 2 });
  }
  return out;
}
/** The potential on a lattice of `w` by `h` over the piece of sheet that begins at `x0`, `y0`, a square `d` wide: rows, then columns, four weights each. Ripples finer than the lattice are left out. */
function potentialOn(levels, by, x0, y0, d, w, h) {
  const T = new Float64Array(w * h), take = (u) => { const i = Math.floor(u), f = u - i, g = 1 - f; return [i, (g * g * g) / 6, (3 * f * f * f - 6 * f * f + 4) / 6, (3 * g * g * g - 6 * g * g + 4) / 6, (f * f * f) / 6]; };
  for (const l of levels) {
    const cell = l.sx / l.w; if (l !== levels[0] && cell < d * 0.45) continue;
    const X = Array.from({ length: w }, (_, i) => take((x0 + i * d - l.x0) / cell - 0.5)), Y = Array.from({ length: h }, (_, i) => take((y0 + i * d - l.y0) / cell - 0.5)), from = Y[0][0] - 1, rows = Y[h - 1][0] + 2 - from + 1, side = new Float32Array(rows * w), ix = new Int32Array(w * 4), wx = new Float32Array(w * 4);
    for (let i = 0; i < w; i += 1) for (let q = 0; q < 4; q += 1) { ix[i * 4 + q] = (((X[i][0] - 1 + q) % l.w) + l.w) % l.w; wx[i * 4 + q] = X[i][1 + q]; }
    for (let r = 0; r < rows; r += 1) { const o = ((((from + r) % l.h) + l.h) % l.h) * l.w; for (let i = 0, k = 0; i < w; i += 1, k += 4) side[r * w + i] = l.a[o + ix[k]] * wx[k] + l.a[o + ix[k + 1]] * wx[k + 1] + l.a[o + ix[k + 2]] * wx[k + 2] + l.a[o + ix[k + 3]] * wx[k + 3]; }
    for (let j = 0; j < h; j += 1) { const o = (Y[j][0] - 1 - from) * w, a = by * Y[j][1], b = by * Y[j][2], c = by * Y[j][3], e = by * Y[j][4], t = j * w; for (let i = 0; i < w; i += 1) T[t + i] += side[o + i] * a + side[o + w + i] * b + side[o + 2 * w + i] * c + side[o + 3 * w + i] * e; }
  }
  return T;
}
/** `f` on places `q0 + j dq` to the least over them of f + (x - q)²/2 at the places `x0 + i dx`. (The walk of `hull.cjs`, for two lattices of different coarseness.) */
function across(f, n, q0, dq, out, m, x0, dx, at, from) {
  const s = 1 / (dq * dq); for (let i = 0; i < n; i += 1) f[i] *= s;
  let k = 0; at[0] = 0; from[0] = -1e30; from[1] = 1e30;
  for (let q = 1; q < n; q += 1) { const fq = f[q] + 0.5 * q * q; let z; for (;;) { const p = at[k]; z = (fq - f[p] - 0.5 * p * p) / (q - p); if (z > from[k] || k === 0) break; k -= 1; } if (z <= from[k]) { at[k] = q; from[k + 1] = 1e30; continue; } k += 1; at[k] = q; from[k] = z; from[k + 1] = 1e30; }
  k = 0; const u0 = (x0 - q0) / dq, du = dx / dq, back = dq * dq; for (let i = 0; i < m; i += 1) { const u = u0 + i * du; while (from[k + 1] < u) k += 1; const p = at[k], d = u - p; out[i] = back * (f[p] + 0.5 * d * d); }
}
function both(a, w, h, q, dq, W2, H2, x, dx) {
  const long = Math.max(w, h, W2, H2) + 2, f = new Float64Array(long), g = new Float64Array(long), at = new Int32Array(long), from = new Float64Array(long + 1), mid = new Float64Array(W2 * h), out = new Float64Array(W2 * H2);
  for (let y = 0; y < h; y += 1) { for (let i = 0; i < w; i += 1) f[i] = a[y * w + i]; across(f, w, q[0], dq, g, W2, x[0], dx, at, from); for (let i = 0; i < W2; i += 1) mid[y * W2 + i] = g[i]; }
  const K = 16, box = new Float64Array(K * h), put = new Float64Array(K * H2);
  for (let c = 0; c < W2; c += K) { const e = Math.min(K, W2 - c); for (let y = 0; y < h; y += 1) for (let b = 0; b < e; b += 1) box[b * h + y] = mid[y * W2 + c + b]; for (let b = 0; b < e; b += 1) { for (let y = 0; y < h; y += 1) f[y] = box[b * h + y]; across(f, h, q[1], dq, g, H2, x[1], dx, at, from); for (let y = 0; y < H2; y += 1) put[b * H2 + y] = g[y]; } for (let y = 0; y < H2; y += 1) for (let b = 0; b < e; b += 1) out[y * W2 + c + b] = put[b * H2 + y]; }
  return out;
}
/** The piece of sheet from `q` on (a square `dq`), and where each of its dots lies: exact for those that end up within `x` on (a square `dx`, `W2` by `H2`). */
function gatherPiece(levels, by, q, dq, w, h, x, dx, W2, H2, soft) {
  const T = potentialOn(levels, by, q[0], q[1], dq, w, h), up = both(T, w, h, q, dq, W2, H2, x, dx), down = up.map((v) => -v), hull = both(down, W2, H2, x, dx, w, h, q, dq);
  const X = new Float64Array(w * h), Y = new Float64Array(w * h), hot = new Float32Array(w * h), half = 0.5 / dq;
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) {
    const k = j * w + i, a = k + (i < w - 1 ? 1 : 0), b = k - (i > 0 ? 1 : 0), c = k + (j < h - 1 ? w : 0), d = k - (j > 0 ? w : 0), ax = (T[a] - T[b]) * half, ay = (T[c] - T[d]) * half, bx = -(hull[a] - hull[b]) * half, by2 = -(hull[c] - hull[d]) * half, off = T[k] + hull[k], ox = ax - bx, oy = ay - by2, long = Math.sqrt(ox * ox + oy * oy);
    // Free where the hull touches it; else held to its thread, a little to its own side of it.
    const free = Math.max(0, 1 - off / (0.03 * dx * dx)), keep = free + ((1 - free) * soft * dx) / (soft * dx + long); X[k] = q[0] + i * dq + bx + ox * keep; Y[k] = q[1] + j * dq + by2 + oy * keep; hot[k] = ox * ox + oy * oy;
  }
  return { x: X, y: Y, hot, w, h };
}
module.exports = { ripplesOf, potentialOn, both, gatherPiece };
if (require.main !== module) return;
const out = process.argv[2], n = 456, f = 27 / 60, cycle = R.makeCycle(0, n), patch = Number(opt('patch', 4261)), place = { x: ((patch % 190) + 0.5) / 190, y: ((Math.floor(patch / 190) + 0.5) / 95) * 0.5 };
const amp = R.AMP.base * cycle.constants.gravity, g = Number(opt('gain', 0.2)) * C.growthAt(f), by = g * amp, w = Number(opt('w', 768)), D = Number(opt('dots', 1024)), soft = Number(opt('soft', 1.2));
fs.mkdirSync(out, { recursive: true });
let t = now(); const levels = ripplesOf(cycle, place, { deep: Number(opt('deep', 5)), share: Number(opt('share', 4)), more: Number(opt('more', 1.8)) }); console.log(`the ripples of ${levels.length} lattices: ${(now() - t).toFixed(0)} ms, once`);
const NX = 1024, NY = 512, what = B.carried(cycle, f, NX, NY), spans = opt('spans', '1,0.25,0.0625,0.0156,0.0039,0.00098,0.00049').split(',').map(Number);
let goal = opt('goal', '') ? { x: +opt('goal', '').split(':')[0], y: +opt('goal', '').split(':')[1] } : null, q0 = [-0.06, -0.06], size = [1.12, 0.62];
spans.forEach((span, k) => {
  const whole = span === 1, hh = whole ? w / 2 : Math.round((w * 9) / 16), cx = whole ? 0.5 : goal.x, cy = whole ? 0.25 : goal.y; t = now(); let dq, wq, hq, r, sheet = 0;
  // Which piece of sheet comes here: asked coarsely, twice (each time from the piece before), then laid finely.
  const wide = span * (whole ? 1.1 : 1.16), high = (span * hh) / w * (whole ? 1.1 : 1.16), x0 = [cx - wide / 2, cy - high / 2];
  for (const [dots, last] of whole ? [[D, true]] : [[256, false], [256, false], [D, true]]) {
    dq = Math.max(size[0], size[1]) / dots; wq = Math.max(8, Math.ceil(size[0] / dq)); hq = Math.max(8, Math.ceil(size[1] / dq)); const dx = last ? (span / w) * 0.75 : wide / 192, W2 = Math.ceil(wide / dx), H2 = Math.ceil(high / dx);
    r = gatherPiece(levels, by, q0, dq, wq, hq, x0, dx, W2, H2, last ? soft : 0.5); if (last) break;
    let a = wq, b = -1, c = hq, d = -1; for (let j = 0; j < hq; j += 1) for (let i = 0; i < wq; i += 1) { const o = j * wq + i; if (r.x[o] > x0[0] && r.x[o] < x0[0] + wide && r.y[o] > x0[1] && r.y[o] < x0[1] + high) { if (i < a) a = i; if (i > b) b = i; if (j < c) c = j; if (j > d) d = j; } }
    if (b < 0) { console.log(`still ${k + 1}: nothing comes here`); return; }
    q0 = [q0[0] + (a - 3) * dq, q0[1] + (c - 3) * dq]; size = [(b - a + 6) * dq, (d - c + 6) * dq];
  }
  const found = now() - t; t = now();
  const N = wq * hq, says = { there: new Float32Array(N), light: new Float32Array(N), left: new Float32Array(N) }; for (let j = 0; j < hq; j += 1) for (let i = 0; i < wq; i += 1) { const u = Math.floor(B.fold(q0[0] + i * dq, 1) * NX), v = Math.min(NY - 1, Math.floor((B.fold(q0[1] + j * dq, 0.5) / 0.5) * NY)), o = v * NX + u, z = j * wq + i; says.there[z] = what.there[o]; says.light[z] = what.light[o]; says.left[z] = what.left[o]; }
  const zero = new Float32Array(N), m = B.lay({ NX: wq, NY: hq, x: r.x, y: r.y, vx: zero, vy: zero, hot: r.hot.map((v) => v / (g * g)) }, says, w, hh, { cx, cy, span, side: wq * dq, sideY: hq * dq, open: true, flat: true }); sheet = now() - t;
  const all = Buffer.alloc(8 + w * hh * 8); all.writeUInt32LE(w, 0); all.writeUInt32LE(hh, 4); ['mass', 'heat', 'light', 'left'].forEach((key, z) => { const a = m[key]; for (let i = 0; i < a.length; i += 1) all.writeUInt16LE(a[i] <= 0 ? 0 : Math.max(1, Math.min(65535, Math.round((Math.log2(a[i]) + 20) * 1638))), 8 + (z * a.length + i) * 2); }); fs.writeFileSync(path.join(out, `fall-${k + 1}.map.gz`), zlib.gzipSync(all, { level: 5 }));
  console.log(`still ${k + 1}, ${span} of the width: places ${found.toFixed(0)} ms, laid ${sheet.toFixed(0)} ms; a piece ${(size[0] / span).toFixed(1)} by ${(size[1] / high).toFixed(1)} windows, ${wq} x ${hq} dots`);
  if (whole && !goal) { const i = Math.round((place.x - q0[0]) / dq), j = Math.round((place.y - q0[1]) / dq); goal = { x: r.x[j * wq + i], y: r.y[j * wq + i] }; }
  // Nearer each time, one looks again at where the thick of it is: the next width is centred on the thickest place in the middle of this one.
  if (!whole && !opt('goal', '')) { let best = -1, at = 0; for (let v = Math.round(hh * 0.3); v < hh * 0.7; v += 1) for (let u = Math.round(w * 0.35); u < w * 0.65; u += 1) { let s = 0; for (let y = -3; y <= 3; y += 1) for (let x = -3; x <= 3; x += 1) s += m.mass[(v + y) * w + u + x]; if (s > best) { best = s; at = v * w + u; } } goal = { x: goal.x + (((at % w) + 0.5) / w - 0.5) * span, y: goal.y + ((Math.floor(at / w) + 0.5) / hh - 0.5) * ((span * hh) / w) }; }
});
fs.writeFileSync(path.join(out, 'fall.json'), JSON.stringify({ n, goal, spans }));
void lineOf;
