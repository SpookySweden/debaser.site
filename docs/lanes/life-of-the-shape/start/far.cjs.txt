/*
 * FURTHER OUT THAN THE MAP: one set of ripples, the map's own in the middle, the same law going on round it, at true widths (map widths: 1 is the map).
 *   node Temp/WHOLE/far.cjs out <folder> --spans 46.5,20,8,3,1.8 [--minute 27] [--cells 600]             from the ball of sight in to the map
 * Coarse lattices for the wide pictures, finer ones for the near, each with the waves of the one before and its own finer ones; the map's own push stands in the middle of all.
 */
'use strict';
const fs = require('node:fs');
const { png } = require('../THE-VIEW/load.cjs');
const { random } = require('../THE-VIEW/load.cjs');
const B = require('./fabric.cjs'), P = require('./paint.cjs'), F = require('../THE-VIEW/load.cjs').lib('cyclical/fate.ts');
const { R, C } = B, { GW, GH } = R, TILE = 512;
const gauss = (r) => Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(2 * Math.PI * r());
const wave = (i, n, side) => (2 * Math.PI * (i < n / 2 ? i : i - n)) / side, smooth = R.SPECTRUM.smooth / GW, ease = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };
/** A field on a lattice `w` by `h` between its squares; it goes round. */
const at = (a, w, h, u, v) => { const ix = Math.floor(u), iy = Math.floor(v), fx = u - ix, fy = v - iy, xa = ((ix % w) + w) % w, xb = (xa + 1) % w, ya = (((iy % h) + h) % h) * w, yb = ((((iy + 1) % h) + h) % h) * w; return (a[ya + xa] * (1 - fx) + a[ya + xb] * fx) * (1 - fy) + (a[yb + xa] * (1 - fx) + a[yb + xb] * fx) * fy; };
let norm2 = 0; { let sum = 0; for (let y = 0; y < GH; y += 1) for (let x = 0; x < GW; x += 1) { const kx = wave(x, GW, 1), ky = wave(y, GH, 0.5), k2 = kx * kx + ky * ky; if (k2 > 0) sum += R.power(Math.sqrt(k2)) * Math.exp(-k2 * smooth * smooth); } norm2 = (GW * GH) / sum; }
/** How much more of each wave the site's universes hold than the bare law (the old holes' marks): counted over cycles 445 to 456, four steps to each doubling from one wave a map: so the cloth outside the map is of one piece with it. */
const MORE = [2.3, 2.3, 2.3, 2.3, 2.3, 2.35, 1.89, 1.66, 2.67, 2.12, 2.54, 2, 2.14, 2.36, 2.08, 1.77, 1.65, 1.43, 1.23, 1.31, 1.41, 1.41, 1.41, 1.41], more = (k) => { const t = Math.min(22.999, Math.max(0, Math.log2(k / (2 * Math.PI)) * 4)), i = Math.floor(t); return MORE[i] + (MORE[i + 1] - MORE[i]) * (t - i); };
/** The push of the waves `re`, `im` over `side` by half of it. */
function pull(re, im, w, h, side) { const a = new Float64Array(w * h), b = new Float64Array(w * h); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { if (y === h / 2 || x === w / 2 || x + y === 0) continue; const kx = wave(x, w, side), ky = wave(y, h, side / 2), k2 = kx * kx + ky * ky, i = y * w + x; a[i] = (-kx * im[i] - ky * re[i]) / k2; b[i] = (kx * re[i] - ky * im[i]) / k2; } B.fft(a, b, w, h, true); return [a, b]; }
/** The map's own push, on its own grid. */
function mapPush(cycle) { const re = new Float64Array(cycle.ripples), im = new Float64Array(GW * GH); B.fft(re, im, GW, GH); return pull(re, im, GW, GH, 1); }
/** One lattice's push: its own waves (finer than `above`'s could be), `above`'s, and in the middle the map's. Squares `w` by `w / 2` over `side`, its middle at the map's. */
function push(cycle, side, w, seed, above, map, marked = true) {
  const h = w / 2, n = w * h, re = new Float64Array(n), im = new Float64Array(n), r = random(R.hash(R.CYCLICAL_SEED, 43, cycle.u, cycle.n, seed)), over = above ? (Math.PI * above.w) / above.side : 0, by = Math.sqrt((norm2 * n * 0.5) / (GW * GH) / ((side * side) / 2));
  for (let i = 0; i < n; i += 1) re[i] = gauss(r); B.fft(re, im, w, h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const kx = wave(x, w, side), ky = wave(y, h, side / 2), k2 = kx * kx + ky * ky, i = y * w + x, g = k2 === 0 || (Math.abs(kx) < over && Math.abs(ky) < over) ? 0 : by * Math.sqrt(R.power(Math.sqrt(k2)) * (marked ? more(Math.sqrt(k2)) : 1.15)) * Math.exp((-k2 * smooth * smooth) / 2); re[i] *= g; im[i] *= g; }
  const [px, py] = pull(re, im, w, h, side);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const i = y * w + x, X = (x / w - 0.5) * side, Y = (y / h - 0.5) * (side / 2);
    if (above) { const u = (X / above.side + 0.5) * above.w, v = (Y / (above.side / 2) + 0.5) * above.h; px[i] += at(above.px, above.w, above.h, u, v); py[i] += at(above.py, above.w, above.h, u, v); }
    if (map) { const off = Math.max(Math.abs(X) - 0.5, (Math.abs(Y) - 0.25), 0), k = 1 - ease(off / 0.14); if (k > 0) { const u = (X + 0.5) * GW, v = ((Y + 0.25) / 0.5) * GH; px[i] += (at(map[0], GW, GH, u, v) - px[i]) * k; py[i] += (at(map[1], GW, GH, u, v) - py[i]) * k; } }
  }
  return { side, w, h, px, py };
}
/** Dots carried by a push, by the map's law (each stops where its patch first folds, slides, stops again), after the finest ripples have gathered them (`fine`, one map's, laid over and over). */
function carry(cycle, p, each, g, fine, grow) {
  const { side, w, h, px, py } = p, NX = Math.round(side * each), NY = NX / 2, N = NX * NY, amp = R.AMP.base * cycle.constants.gravity, cell = side / w, D = (a, dx, dy) => { const o = new Float32Array(w * h); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) o[y * w + x] = (a[((y + dy) % h) * w + ((x + dx) % w)] - a[((y - dy + h) % h) * w + ((x - dx + w) % w)]) / (2 * cell); return o; };
  const A = D(px, 1, 0), M = D(px, 0, 1), E = D(py, 0, 1), d = { NX, NY, x: new Float64Array(N), y: new Float64Array(N), vx: new Float32Array(N), vy: new Float32Array(N), hot: new Float32Array(N) };
  const skip = fine ? fine.NX / each : 1;
  for (let i = 0; i < N; i += 1) {
    const c = i % NX, r = (i / NX) | 0; let X = ((c + 0.5) / NX - 0.5) * side, Y = ((r + 0.5) / NY - 0.5) * (side / 2);
    if (fine) { const a = Math.floor((X + 0.5 + 64) * each) % each, b = Math.floor((Y + 0.25 + 64) * each) % (each / 2), j = Math.floor(b * skip) * fine.NX + Math.floor(a * skip); X += B.near(fine.x[j] - (Math.floor(a * skip) + 0.5) / fine.NX, 1); Y += B.near(fine.y[j] - ((Math.floor(b * skip) + 0.5) / fine.NY) * 0.5, 0.5); }
    const u = (X / side + 0.5) * w, v = (Y / (side / 2) + 0.5) * h, G = g * (grow ? grow(X, Y) : 1), vx = amp * at(px, w, h, u, v), vy = amp * at(py, w, h, u, v), a = amp * at(A, w, h, u, v), b = amp * at(M, w, h, u, v), e = amp * at(E, w, h, u, v);
    const mean = (a + e) / 2, q = Math.sqrt(((a - e) / 2) ** 2 + b * b), l1 = mean - q, l2 = mean + q; let ex = b, ey = l2 - a; const len = Math.hypot(ex, ey); if (len > 1e-12) { ex /= len; ey /= len; } else { ex = a >= e ? 1 : 0; ey = 1 - ex; }
    const d1 = l1 < 0 ? -1 / l1 : Infinity, d2 = l2 < 0 ? -1 / l2 : Infinity, s = vx * ex + vy * ey;
    if (G <= d1) { d.x[i] = X + G * vx; d.y[i] = Y + G * vy; d.vx[i] = vx; d.vy[i] = vy; continue; }
    const t = (Math.min(G, d2) - d1) * s; d.x[i] = X + d1 * vx + t * ex; d.y[i] = Y + d1 * vy + t * ey; d.hot[i] = vx * vx + vy * vy - s * s; if (G < d2) { d.vx[i] = s * ex; d.vy[i] = s * ey; } else d.hot[i] += s * s;
  }
  return d;
}
/** Threads draw together, as on the map, for a lattice `side` wide. */
function draw(d, side, grid, reach) { const x = Float32Array.from(d.x, (v) => B.fold(v / side + 0.5, 1)), y = Float32Array.from(d.y, (v) => B.fold(v / side + 0.25, 0.5)), was = [Float32Array.from(x), Float32Array.from(y)]; B.drawTogether({ x, y, hot: d.hot }, { ...B.DRAW, grid, reach }); for (let i = 0; i < x.length; i += 1) { d.x[i] += B.near(x[i] - was[0][i], 1) * side; d.y[i] += B.near(y[i] - was[1][i], 0.5) * side; } return d; }
/** What burns on a dot's own patch at a minute, and what is left there; the map's own, laid over and over (nothing that is taken: the end is not drawn here). */
function carried(cycle, d, side, minute, grow) {
  const f = minute / 60, { cols, rows } = cycle.matter, burn = B.reader(Float32Array.from(cycle.ignite, (v, i) => (f > v ? (F.burnAt((f - v) / cycle.tau[i]) * 0.05) / cycle.tau[i] : 0)), cols, rows), left = B.reader(Float32Array.from(cycle.ignite, (v, i) => (f > v ? F.leftAt((f - v) / cycle.tau[i]) : 1)), cols, rows), N = d.x.length, o = { there: new Float32Array(N).fill(1), light: new Float32Array(N), left: new Float32Array(N) };
  for (let i = 0; i < N; i += 1) { const X = (((i % d.NX) + 0.5) / d.NX - 0.5) * side, Y = ((((i / d.NX) | 0) + 0.5) / d.NY - 0.5) * (side / 2), u = B.fold(X + 0.5, 1), v = B.fold(Y + 0.25, 0.5) / 0.5, k = grow ? grow(X, Y) : 1; o.there[i] = k; o.light[i] = burn(u, v) * k; o.left[i] = left(u, v) * (1 - 0.12 * Math.min(1, k - 1)); }
  return o;
}
const grownAt = (minute) => 0.2 * (0.4 + 0.6 * C.growthAt(minute / 60));
const dressed = (m) => { m.gas = P.skirts(m, true).gas; m.about = P.soft(m.mass, m.w, m.h, Math.max(1, Math.round(m.w * 0.0045)), true); return m; };
/** The lattices from all that can be seen to the map; `see(span, cx, cy, w, h)` gives the cloth in cells (places from the map's middle). */
function outward(cycle, minute) {
  const map = mapPush(cycle), g = grownAt(minute), a = push(cycle, 128, 2048, 1, null, map), b = push(cycle, 16, 1024, 2, a, map), c = push(cycle, 4, 1024, 3, b, map);
  B.KNOT.on = false; let fine = null; B.gather(cycle, { NX: TILE, steps: 16, when: [0.18], hairs: { only: true, more: 2.2, from: 25 }, stick: 8 }, (_, d) => { fine = { NX: TILE, NY: TILE / 2, x: Float32Array.from(d.x), y: Float32Array.from(d.y) }; });
  const levels = [[a, 16, null, null], [b, 64, null, [512, [1]]], [c, TILE, fine, [1024, [5, 3, 3, 2]]]].map(([p, each, f, pulls]) => { const d = carry(cycle, p, each, g, f); if (pulls) draw(d, p.side, pulls[0], pulls[1]); return { side: p.side, d, what: carried(cycle, d, p.side, minute) }; });
  const one = (l, span, cx, cy, w, h) => P.cellsOf(dressed(B.lay(l.d, l.what, w * 2, h * 2, { cx, cy, span, side: l.side, sideY: l.side / 2, open: true, flat: true })), w, h);
  // (From one lattice to the next where both can be seen: 9 to 7 and 3.4 to 2.8 map widths.)
  return { see(span, cx, cy, w, h) { const mix = (x, y, t) => { for (const k of ['mass', 'heat', 'light', 'left', 'gas', 'about']) for (let i = 0; i < x[k].length; i += 1) x[k][i] += (y[k][i] - x[k][i]) * t; return x; }; if (span >= 9) return one(levels[0], span, cx, cy, w, h); if (span > 7) return mix(one(levels[0], span, cx, cy, w, h), one(levels[1], span, cx, cy, w, h), ease((9 - span) / 2)); if (span >= 3.4) return one(levels[1], span, cx, cy, w, h); if (span > 2.8) return mix(one(levels[1], span, cx, cy, w, h), one(levels[2], span, cx, cy, w, h), ease((3.4 - span) / 0.6)); return one(levels[2], span, cx, cy, w, h); } };
}
/** The scale of light at a width, read at fixed widths and run between them; from far a little calmer, for from far it is cloth. */
function scales(o, w, h) {
  const spans = [92, 46, 20, 8, 3.4, 1.8, 0.889], kept = new Map(), key = (j) => { if (!kept.has(j)) { const at2 = P.scaleOf(o.see(spans[j], 0, 0, w, h)), calm = ease((Math.log(spans[j]) - Math.log(4)) / Math.log(8)); at2.thin -= 0.1 * calm; at2.thick += 0.2 * calm; kept.set(j, at2); } return kept.get(j); };
  return (span) => { let j = 0; while (j < spans.length - 2 && span < spans[j + 1]) j += 1; const t = Math.max(0, Math.min(1, Math.log(spans[j] / span) / Math.log(spans[j] / spans[j + 1]))), a = key(j), b = key(j + 1), out = { long: true }; for (const k of ['thin', 'even', 'thick', 'cold', 'hot']) out[k] = a[k] + (b[k] - a[k]) * t; return out; };
}
/** THE EDGE OF SIGHT: a ball 46.5 maps wide round the map: as much of it as one looks through, the least of it at the rim, and there the last of the first glow. */
const SIGHT = 46.5;
function ball(px, span, cx, cy, w, h, ground, dark = 1) {
  const glow = P.hex('light-red'), r0 = SIGHT / 2;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const r = Math.hypot(((x + 0.5) / w - 0.5) * span + cx, (((y + 0.5) - h / 2) / w) * span + cy) / r0, i = y * w + x, through = r < 1 ? Math.sqrt(1 - r * r) ** 1.1 : 0, k = 1 - dark * (1 - through), rim = dark * (r < 1 ? 0.55 : 0), dots = ((Math.imul(x + 1, 0x9e3779b1) ^ Math.imul(y + 7, 0x85ebca6b)) >>> 8) % 256 / 256 + (r < 0.9 ? 9 : 0); let v = 0; for (let q = 0; q < 3; q += 1) { const was = (px[i] >>> (q * 8)) & 255; v |= Math.min(255, Math.round(ground[q] + (was - ground[q]) * k + (dots < 0.5 * Math.exp((r - 1) / 0.02) ? glow[q] * rim : 0))) << (q * 8); } px[i] = ((255 << 24) | v) >>> 0; }
  return px;
}
module.exports = { scales, outward, ball, dressed, SIGHT, ease, push, carry, draw, carried, at, grownAt, TILE };
if (require.main !== module) return;
const opt = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i === -1 ? or : process.argv[i + 1]; };
const [, , what, out] = process.argv, minute = Number(opt('minute', 27)), w = Number(opt('cells', 600)), h = Math.round((w * 9) / 16), cycle = R.makeCycle(0, Number(opt('n', 456))), look = opt('look', 'left'), by = Number(opt('by', 3)), ground = P.GROUNDS.signal;
if (what === 'out') {
  fs.mkdirSync(out, { recursive: true }); const o = outward(cycle, minute), scale = scales(o, w, h);
  for (const span of opt('spans', '46.5').split(',').map(Number)) { const cells = o.see(span, 0, 0, w, h), px = P.paint(cells, look, ground, { at: scale(span) }); if (span > 20) ball(px, span * 1, 0, 0, w, h, ground); png(`${out}/out-${String(span).replace('.', '_')}.png`, px, w, h, by);  }
}
console.log('done');
