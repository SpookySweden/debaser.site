/*
 * PROOF 3b, the fall as A WEB OF WEBS. One hull leaves nothing inside a rope (`fallhull.cjs`: a bare line from a sixteenth of the width on). So each width gathers what the width
 * before it left: what lies in the window (its thickness, softly between the coarser dots) is spread as a sheet again, and that sheet is gathered by ripples of ITS size, dealt by
 * place and depth, and drawn a little toward what is thick already. A rope comes apart into hairs, a knot into ropes, a hollow into a finer web; every width costs the same, and
 * the ripples can be asked for anywhere and at any depth (one block of them a depth, that repeats far outside the window).
 *   node Temp/FAST/cascade.cjs <out folder> [--patch 4261] [--w 768] [--power 1] [--lean 0.5] [--goal x:y]
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const B = require('../WHOLE/fabric.cjs'), { random } = require('../THE-VIEW/load.cjs'), { least } = require('./hull.cjs'), { ripplesOf, gatherPiece } = require('./fallhull.cjs');
const opt = (k, or) => { const i = process.argv.indexOf(`--${k}`); return i === -1 ? or : process.argv[i + 1]; }, now = () => performance.now();
const TILE = 512, wave = (i, n) => (2 * Math.PI * (i < n / 2 ? i : i - n)) / n, gauss = (r) => Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(2 * Math.PI * r());

/** One depth's ripples, as a potential in squares² on a block that goes round: waves from `longest` squares down to `least` of them, as strong at every length as the web's own are. */
function blockOf(cycle, depth, { longest = 96, shortest = 5, tilt = 1.1 } = {}) {
  const n = TILE * TILE, re = new Float64Array(n), im = new Float64Array(n), r = random(B.R.hash(B.R.CYCLICAL_SEED, 77, cycle.u, cycle.n, depth)); for (let i = 0; i < n; i += 1) re[i] = gauss(r);
  B.fft(re, im, TILE, TILE); const k0 = (2 * Math.PI) / longest, k1 = (2 * Math.PI) / shortest;
  for (let y = 0; y < TILE; y += 1) for (let x = 0; x < TILE; x += 1) { const kx = wave(x, TILE), ky = wave(y, TILE), k = Math.hypot(kx, ky), i = y * TILE + x, q = k === 0 ? 0 : (k ** (-3 + tilt * 0.5) * Math.exp(-((k / k1) ** 2)) * (1 - Math.exp(-((k / k0) ** 4)))); re[i] *= q; im[i] *= q; }
  B.fft(re, im, TILE, TILE, true); let s = 0; for (let y = 0; y < TILE; y += 1) for (let x = 0; x < TILE; x += 1) { const i = y * TILE + x, a = re[y * TILE + ((x + 1) % TILE)] - re[i]; s += a * a; } const by = 1 / Math.sqrt(s / n); return Float32Array.from(re, (v) => v * by);
}
const cubic = (f) => { const g = 1 - f; return [(g * g * g) / 6, (3 * f * f * f - 6 * f * f + 4) / 6, (3 * g * g * g - 6 * g * g + 4) / 6, (f * f * f) / 6]; };
/** `a` (`w` by `h`; round or held at its edges) read on a lattice of `W` by `H` that begins at `u0`, `v0` and goes `d` squares a step, softly. */
function read(a, w, h, u0, v0, d, W, H, round) {
  const out = new Float64Array(W * H), side = new Float64Array(W * 4), on = (i, n) => (round ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))), X = Array.from({ length: W }, (_, i) => { const u = u0 + i * d, k = Math.floor(u); return [on(k - 1, w), on(k, w), on(k + 1, w), on(k + 2, w), ...cubic(u - k)]; }), kept = [NaN, NaN, NaN, NaN];
  for (let j = 0; j < H; j += 1) { const v = v0 + j * d, k = Math.floor(v), q = cubic(v - k); for (let r = 0; r < 4; r += 1) { const row = k - 1 + r, at = ((row % 4) + 4) % 4; if (kept[at] !== row) { kept[at] = row; const o = on(row, h) * w, t = at * W; for (let i = 0; i < W; i += 1) { const c = X[i]; side[t + i] = a[o + c[0]] * c[4] + a[o + c[1]] * c[5] + a[o + c[2]] * c[6] + a[o + c[3]] * c[7]; } } const t = at * W, z = j * W, g = q[r]; for (let i = 0; i < W; i += 1) out[z + i] += g * side[t + i]; } }
  return out;
}
/** What a sheet of thickness `m` becomes once each of its squares has gone `dx`, `dy`: every square laid as four bits between the places its corners come to. */
function laid(m, more, dx, dy, W, H) {
  const out = new Float32Array(W * H), hot = new Float32Array(W * H);
  for (let y = 0; y < H - 1; y += 1) for (let x = 0; x < W - 1; x += 1) {
    const a = y * W + x, b = a + 1, c = a + W, e = c + 1, each = m[a] / 4, warm = more[a]; if (each <= 0) continue;
    for (let q = 0; q < 4; q += 1) { const u = q & 1 ? 0.75 : 0.25, v = q >> 1 ? 0.75 : 0.25, wa = (1 - u) * (1 - v), wb = u * (1 - v), wc = (1 - u) * v, we = u * v, X = x + u + dx[a] * wa + dx[b] * wb + dx[c] * wc + dx[e] * we, Y = y + v + dy[a] * wa + dy[b] * wb + dy[c] * wc + dy[e] * we, ix = Math.floor(X), iy = Math.floor(Y); if (ix < 0 || iy < 0 || ix >= W - 1 || iy >= H - 1) continue; const p = X - ix, r = Y - iy, k = iy * W + ix, w0 = each * (1 - p) * (1 - r), w1 = each * p * (1 - r), w2 = each * (1 - p) * r, w3 = each * p * r; out[k] += w0; out[k + 1] += w1; out[k + W] += w2; out[k + W + 1] += w3; hot[k] += w0 * warm; hot[k + 1] += w1 * warm; hot[k + W] += w2 * warm; hot[k + W + 1] += w3 * warm; }
  }
  return [out, hot];
}
/**
 * One width nearer: `from` is `{ mass, heat, light, left, w, h, cx, cy, span }`; the window a `by`-th as wide about `cx`, `cy`. `power`: how strongly this depth's ripples gather (their
 * usual step a square, in squares); `lean`: how much it is drawn toward what is thick; `soft`: how much of its own place a dot keeps past its thread.
 */
function nearer(from, block, { cx, cy, by = 4, power = 5, lean = 6, soft = 0.7, R = 40 }) {
  const { w, h } = from, span = from.span / by, m = 32, W = w + 2 * m, H = h + 2 * m, d = 1 / by, u0 = ((cx - from.cx) / from.span + 0.5) * w - 0.5 + (0.5 - w / 2 - m) * d, v0 = ((cy - from.cy) / from.span) * w + h / 2 - 0.5 + (0.5 - h / 2 - m) * d;
  const part = (a) => read(a, w, h, u0, v0, d, W, H, false), mass = part(from.mass), warm = part(from.heat), light = part(from.light), left = part(from.left);
  // This depth's own ripples, by the place itself (not by the window): squares of the block are squares of this width, counted from the universe's corner.
  const side = span / w, T = read(block, TILE, TILE, (cx / side) % TILE - w / 2 - m, (cy / side) % TILE - h / 2 - m, 1, W, H, true), n = W * H;
  for (let i = 0; i < n; i += 1) T[i] = power * T[i] - lean * Math.log(0.05 + mass[i]);
  const up = least(T, W, H, 0, false), down = up.map((v) => -v), hull = least(down, W, H, 0, false), dx = new Float32Array(n), dy = new Float32Array(n), heat = new Float32Array(n);
  for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x += 1) { const i = y * W + x, ax = 0.5 * (T[i + 1] - T[i - 1]), ay = 0.5 * (T[i + W] - T[i - W]), bx = -0.5 * (hull[i + 1] - hull[i - 1]), b2 = -0.5 * (hull[i + W] - hull[i - W]), ox = ax - bx, oy = ay - b2, long = Math.sqrt(ox * ox + oy * oy), off = T[i] + hull[i], free = off < 0.02 ? 1 - off * 50 : 0, k = free + ((1 - free) * soft) / (soft + long); dx[i] = bx + ox * k; dy[i] = b2 + oy * k; heat[i] = warm[i] + (long * long) * HEAT * warm[i]; }
  void R; const [out, hot] = laid(mass, heat, dx, dy, W, H), [lit] = laid(light, heat, dx, dy, W, H), [rest] = laid(left, heat, dx, dy, W, H), cut = (a) => { const o = new Float32Array(w * h); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) o[y * w + x] = a[(y + m) * W + x + m]; return o; };
  for (let i = 0; i < n; i += 1) if (out[i] > 1e-9) hot[i] /= out[i];
  return { mass: cut(out), heat: cut(hot), light: cut(lit), left: cut(rest), w, h, cx, cy, span };
}
const HEAT = 0.02;
module.exports = { blockOf, nearer, read, laid, TILE };
if (require.main !== module) return;
const out = process.argv[2], n = 456, f = 27 / 60, cycle = B.R.makeCycle(0, n), patch = Number(opt('patch', 4261)), place = { x: ((patch % 190) + 0.5) / 190, y: ((Math.floor(patch / 190) + 0.5) / 95) * 0.5 }, w = Number(opt('w', 768)), h = Math.round((w * 9) / 16), g = 0.2 * B.C.growthAt(f), by = g * B.R.AMP.base * cycle.constants.gravity;
fs.mkdirSync(out, { recursive: true });
const keep = (k, m) => { const all = Buffer.alloc(8 + m.w * m.h * 8); all.writeUInt32LE(m.w, 0); all.writeUInt32LE(m.h, 4); ['mass', 'heat', 'light', 'left'].forEach((key, z) => { const a = m[key]; for (let i = 0; i < a.length; i += 1) all.writeUInt16LE(a[i] <= 0 ? 0 : Math.max(1, Math.min(65535, Math.round((Math.log2(a[i]) + 20) * 1638))), 8 + (z * a.length + i) * 2); }); fs.writeFileSync(path.join(out, `fall-${k}.map.gz`), zlib.gzipSync(all, { level: 5 })); };
// The first window (a quarter of the width) is the true hull of the whole's own ripples, as before; from there on webs of webs.
let t = now(); const levels = ripplesOf(cycle, place, { deep: 1 }); console.log(`the ripples: ${(now() - t).toFixed(0)} ms, once`);
const goal0 = opt('goal', '0.41428:0.15601').split(':').map(Number); let at = { x: goal0[0], y: goal0[1] };
t = now(); const span = 0.25, high = (span * h) / w, D = 1024, box = [span * 1.35, high * 1.6], q0 = [at.x - box[0] / 2, at.y - box[1] / 2], dq = box[0] / D, hq = Math.ceil(box[1] / dq), dx = (span / w) * 0.75, x0 = [at.x - span * 0.58, at.y - high * 0.58], r = gatherPiece(levels, by, q0, dq, D, hq, x0, dx, Math.ceil((span * 1.16) / dx), Math.ceil((high * 1.16) / dx), 1.2);
const NX = 1024, NY = 512, what = B.carried(cycle, f, NX, NY), N = D * hq, says = { there: new Float32Array(N), light: new Float32Array(N), left: new Float32Array(N) }; for (let j = 0; j < hq; j += 1) for (let i = 0; i < D; i += 1) { const u = Math.floor(B.fold(q0[0] + i * dq, 1) * NX), v = Math.min(NY - 1, Math.floor((B.fold(q0[1] + j * dq, 0.5) / 0.5) * NY)), o = v * NX + u, z = j * D + i; says.there[z] = what.there[o]; says.light[z] = what.light[o]; says.left[z] = what.left[o]; }
const zero = new Float32Array(N), one = B.lay({ NX: D, NY: hq, x: r.x, y: r.y, vx: zero, vy: zero, hot: r.hot.map((v) => v / (g * g)) }, says, w, h, { cx: at.x, cy: at.y, span, side: D * dq, sideY: hq * dq, open: true, flat: true });
let now_ = { mass: one.mass, heat: one.heat, light: one.light, left: one.left, w, h, cx: at.x, cy: at.y, span }; console.log(`width 1/4: ${(now() - t).toFixed(0)} ms`); keep(2, now_);
const thickest = (m, part) => { let best = -1, k = 0; for (let v = Math.round(m.h * (0.5 - part)); v < m.h * (0.5 + part); v += 1) for (let u = Math.round(m.w * (0.5 - part)); u < m.w * (0.5 + part); u += 1) { let s = 0; for (let y = -3; y <= 3; y += 1) for (let x = -3; x <= 3; x += 1) s += m.mass[(v + y) * m.w + u + x]; if (s > best) { best = s; k = v * m.w + u; } } return { x: m.cx + (((k % m.w) + 0.5) / m.w - 0.5) * m.span, y: m.cy + ((Math.floor(k / m.w) + 0.5 - m.h / 2) / m.w) * m.span }; };
const opts = { power: Number(opt('power', 5)), lean: Number(opt('lean', 6)), soft: Number(opt('soft', 0.7)) };
for (let k = 3; k <= Number(opt('to', 8)); k += 1) { t = now(); const block = blockOf(cycle, k); const dealt = now() - t; at = thickest(now_, 0.12); t = now(); now_ = nearer(now_, block, { ...opts, cx: at.x, cy: at.y }); console.log(`width 1/${4 ** (k - 1)}: ${(now() - t).toFixed(0)} ms, its block of ripples ${dealt.toFixed(0)} ms once a cycle`); keep(k, now_); }
// Painted in the same go, as `Temp/WHOLE/stills.cjs` paints.
process.argv = [process.argv[0], 'stills', out, 'woven', out, '384', '2']; require('../WHOLE/stills.cjs'); for (const f_ of fs.readdirSync(out)) if (f_.endsWith('.gz')) fs.rmSync(path.join(out, f_));
