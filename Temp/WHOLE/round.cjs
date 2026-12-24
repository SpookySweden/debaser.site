/*
 * THE WHOLE, truly round: the web on a space that closes on itself evenly (the skin of a ball one dimension up), so that the point farthest from the centre is one place,
 * and an even shell when the drawing is made round the centre. (A box that goes round has corners there: eight patches.)
 *   node Temp/WHOLE/round.cjs <out folder> [--left 0.62,... ] [--ways 0,0.2,0.38,0.55,0.75,1] [--way 0.35:-0.18:-0.92] [--w 384] [--N 256] [--chart 0.62] [--set round=1,...]
 * The web: ripples even in four directions, read on the skin (so they are even there and nothing repeats); gathered in one step (`hull3`'s way) on a chart that keeps angles (seen from
 * the far point; its scale changes slowly, so the push is only scaled with it).
 * The drawing: a true map of the whole ROUND A PLACE: every other place in its own direction and at its own distance. The place moves from the centre to the far point as one comes in.
 * The dark lies on every side of the last place, so also between it and anyone outside: the eye goes in through the shell first, while the shell is still all round, and then the rest closes behind it.
 * `--left`: how wide the last lit place still is (radius, as an angle; pi is all), for each picture: it closes while one comes in. `--way`: from which side one comes in. The web is one and the same in all pictures.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { lib, random, png } = require('../THE-VIEW/load.cjs'), B = require('./fabric.cjs'), P = require('./paint.cjs'), Far = require('./far.cjs'), { R } = B;
void lib;
const opt = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i === -1 ? or : process.argv[i + 1]; };
const SET = { round: 1, box: 2.4, tile: 0.6, grow: 1.05, hair: 1.6, keep: 0.14, pull: 1.5, reach: 0.09, inside: 1.5, strokes: 420000, much: 3.9, over: 2.3, open2: 3400, long: 5, cover: 1.2, dots: 96, part: 5, veil: 0.72, bright: 5, steep: 2.1, lift: 1, most: 160, blur: 0.8, stand: 0.86 };
Object.assign(SET, Object.fromEntries(opt('set', '').split(',').filter(Boolean).map((q) => q.split('=')).map(([k, v]) => [k, Number(v)])));
const out = process.argv[2], N = Number(opt('N', 256)), N3 = N ** 3, Y = Number(opt('chart', 0.62)), cell = (2 * Y) / N, M = 64, M4 = M ** 4, cycle = R.makeCycle(0, Number(opt('n', 456))), t0 = Date.now(), say = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s  ${s}`), clamp = (v) => Math.max(0, Math.min(1, v));
fs.mkdirSync(out, { recursive: true });

/* ------------------------------------------------------------------ ripples in four directions, 64 a side */
const TURN = (() => { const c = new Float64Array(32), s = new Float64Array(32), rev = new Uint8Array(64); for (let i = 0; i < 32; i += 1) { c[i] = Math.cos((Math.PI * i) / 32); s[i] = Math.sin((Math.PI * i) / 32); } for (let i = 0; i < 64; i += 1) { let r = 0; for (let b = 0; b < 6; b += 1) if (i & (1 << b)) r |= 32 >> b; rev[i] = r; } return { c, s, rev }; })();
function line64(a, b) { const { c, s, rev } = TURN; for (let i = 0; i < 64; i += 1) { const j = rev[i]; if (i < j) { let t = a[i]; a[i] = a[j]; a[j] = t; t = b[i]; b[i] = b[j]; b[j] = t; } } for (let size = 2; size <= 64; size <<= 1) { const h = size >> 1, step = 64 / size; for (let o = 0; o < 64; o += size) for (let k = 0; k < h; k += 1) { const C = c[k * step], S = s[k * step], u = o + k, v = u + h, x = a[v] * C - b[v] * S, y = a[v] * S + b[v] * C; a[v] = a[u] - x; b[v] = b[u] - y; a[u] += x; b[u] += y; } } }
const smooth = R.SPECTRUM.smooth / R.GW;
/** The potential of the push on a lattice `side` wide that goes round, waves finer than `over` alone (`over` 0: all). `sum`: what the law's strength comes to, for one measure over both. */
function ripples(side, over, seed) {
  const re = new Float32Array(M4), im = new Float32Array(M4), r = random(R.hash(R.CYCLICAL_SEED, 61, cycle.n, seed)), K = Float64Array.from({ length: M }, (_, i) => (2 * Math.PI * (i < M / 2 ? i : i - M)) / side); let sum = 0;
  for (let d = 0, i = 0; d < M; d += 1) for (let z = 0; z < M; z += 1) for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1, i += 1) {
    const k2 = K[x] ** 2 + K[y] ** 2 + K[z] ** 2 + K[d] ** 2, k = Math.sqrt(k2), edge = (Math.PI * M) / side, u = Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))), t = 2 * Math.PI * r(); if (i === 0 || k <= over || k >= edge * 0.98) continue;
    // (One wave stands for its share of all waves: a finer lattice's are farther apart.)
    const p = (R.power(k) / k2) * (1 + SET.hair * (k / (2 * Math.PI * 25)) ** 2) / side ** 4; if (k < Math.PI * R.GW) sum += p * Math.exp(-k2 * smooth * smooth * 4); const g = Math.sqrt(p) / k2; re[i] = g * u * Math.cos(t); im[i] = g * u * Math.sin(t);
  }
  const a = new Float64Array(64), b = new Float64Array(64);
  for (const step of [1, M, M * M, M * M * M]) for (let o = 0; o < M4; o += 1) { if (((o / step) | 0) % M !== 0) continue; for (let q = 0; q < 64; q += 1) { a[q] = re[o + q * step]; b[q] = im[o + q * step]; } line64(a, b); for (let q = 0; q < 64; q += 1) { re[o + q * step] = a[q]; im[o + q * step] = b[q]; } }
  return { side, a: re, sum };
}
function read4(f, x, y, z, d) { const s = M / f.side, m = M - 1; let v = 0; const u = [x * s, y * s, z * s, d * s], o = u.map(Math.floor), w = u.map((q, i) => { const g = q - o[i]; return g * g * (3 - 2 * g); }); for (let q = 0; q < 16; q += 1) { const X = (o[0] + (q & 1)) & m, Yy = (o[1] + ((q >> 1) & 1)) & m, Z = (o[2] + ((q >> 2) & 1)) & m, D = (o[3] + (q >> 3)) & m; v += f.a[((D * M + Z) * M + Yy) * M + X] * (q & 1 ? w[0] : 1 - w[0]) * ((q >> 1) & 1 ? w[1] : 1 - w[1]) * ((q >> 2) & 1 ? w[2] : 1 - w[2]) * (q >> 3 ? w[3] : 1 - w[3]); } return v; }
const wide = ripples(SET.box, 0, 1), fine = ripples(SET.tile, (Math.PI * M * 0.6) / SET.box, 2);
// (Real parts of waves with free phases: half their strength. On the skin only what of a wave lies along it counts: 0.625 of its bending.)
const amp = (R.AMP.base * cycle.constants.gravity * 1.35 * Math.SQRT2) / Math.sqrt(0.625 * (wide.sum + fine.sum)), GROWN = SET.grow * Far.grownAt(36);
say(`the ripples, in four directions (${wide.sum.toExponential(2)} and ${fine.sum.toExponential(2)})`);

/* ------------------------------------------------------------------ what meets, sticks: on a chart round the far point */
function lineOf(f, n, res, at, from) { let k = 0; at[0] = 0; from[0] = -1e30; from[1] = 1e30; for (let q = 1; q < n; q += 1) { const fq = f[q] + 0.5 * q * q; let s; for (;;) { const p = at[k]; s = (fq - f[p] - 0.5 * p * p) / (q - p); if (s > from[k] || k === 0) break; k -= 1; } if (s <= from[k]) { at[k] = q; from[k + 1] = 1e30; continue; } k += 1; at[k] = q; from[k] = s; from[k + 1] = 1e30; } k = 0; for (let x = 0; x < n; x += 1) { while (from[k + 1] < x) k += 1; const p = at[k], d = x - p; res[x] = f[p] + 0.5 * d * d; } }
function least(a) { const f = new Float64Array(N), g = new Float64Array(N), at = new Int32Array(N + 1), from = new Float64Array(N + 2), box = new Float64Array(16 * N), one = (o) => { for (let q = 0; q < N; q += 1) f[q] = box[o + q]; lineOf(f, N, g, at, from); for (let q = 0; q < N; q += 1) box[o + q] = g[q]; }; for (let r = 0; r < N3; r += N) { for (let q = 0; q < N; q += 1) box[q] = a[r + q]; one(0); for (let q = 0; q < N; q += 1) a[r + q] = box[q]; } for (const [step, other] of [[N, N * N], [N * N, N]]) for (let v = 0; v < N; v += 1) for (let x = 0; x < N; x += 16) { const o = v * other + x; for (let q = 0; q < N; q += 1) for (let b = 0; b < 16; b += 1) box[b * N + q] = a[o + q * step + b]; for (let b = 0; b < 16; b += 1) one(b * N); for (let q = 0; q < N; q += 1) for (let b = 0; b < 16; b += 1) a[o + q * step + b] = box[b * N + q]; } return a; }
const T = new Float64Array(N3);
for (let z = 0, i = 0; z < N; z += 1) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1, i += 1) { const a = (x + 0.5) * cell - Y, b = (y + 0.5) * cell - Y, c = (z + 0.5) * cell - Y, q = a * a + b * b + c * c, s = 2 / (1 + q), A = SET.round, X = a * s * A, V = b * s * A, Z = c * s * A, D = -((1 - q) / (1 + q)) * A; T[i] = ((read4(wide, X, V, Z, D) + read4(fine, X, V, Z, D)) * amp * GROWN) / (A * s) ** 2 / cell ** 2; }
say('read on the skin');
const at = [new Float32Array(N3), new Float32Array(N3), new Float32Array(N3)], hot = new Float32Array(N3);
{ const up = least(new Float64Array(T)); for (let i = 0; i < N3; i += 1) up[i] = -up[i]; least(up); let far = 0; for (let z = 1; z < N - 1; z += 1) for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) { const i = (z * N + y) * N + x, off = T[i] + up[i], free = off < 0.02 ? 1 - off * 50 : 0, k = free + (1 - free) * SET.keep, own = [x, y, z]; [1, N, N * N].forEach((s, q) => { const a = 0.5 * (T[i + s] - T[i - s]), b = -0.5 * (up[i + s] - up[i - s]); at[q][i] = (own[q] + 0.5 + b + (a - b) * k) * cell - Y; hot[i] += (a - b) ** 2; far = Math.max(far, Math.abs(a)); }); } say(`gathered; the longest way ${far.toFixed(0)} squares of ${N}`); }

/* ------------------------------------------------------------------ the drawing */
const w = Number(opt('w', 384)), h = Math.round((w * 9) / 16), FINE = 2, W = w * FINE, H = h * FINE, SLABS = 40, lefts = opt('left', '0.62,0.62,0.62,0.55,0.42,0.27').split(',').map(Number), ground = P.GROUNDS.signal, hex = P.hex, mixed = (a, b, t) => a.map((v, q) => v + (b[q] - v) * t), DEEP = hex('royal-blue'), VIOLET = hex('orchid'), ROSE = hex('light-red'), GOLD = hex('daffodil'), AMBER = hex('tangerine'), PALE = hex('vellum'), RED = hex('deep-red');
const INKS = [mixed(DEEP, VIOLET, 0.35), mixed(DEEP, VIOLET, 0.7), mixed(VIOLET, ROSE, 0.35), mixed(ROSE, AMBER, 0.45), mixed(AMBER, GOLD, 0.7), mixed(GOLD, PALE, 0.4), PALE], inkOf = (t) => { const x = clamp(t) * (INKS.length - 1), i = Math.min(INKS.length - 2, Math.floor(x)); return mixed(INKS[i], INKS[i + 1], x - i); }, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16), ease = Far.ease;
const way = opt('way', '0.35:-0.18:-0.92').split(':').map(Number), wl = Math.hypot(...way), E = way.map((v) => v / wl), side = [E[2], 0, -E[0]], sl = Math.hypot(...side), E2 = side.map((v) => v / sl), E3 = [E[1] * E2[2] - E[2] * E2[1], E[2] * E2[0] - E[0] * E2[2], E[0] * E2[1] - E[1] * E2[0]];
/** A picture on the way in, `way` 0 (outside, all of it) to 1 (in the last lit place): the one number that says how near the eye is AND where the drawing's middle lies. */
function picture(z, LEFT, marked = false) {
  const slide = ease((z - 0.36) / 0.6), th = slide * Math.PI, ct = Math.cos(th), st = Math.sin(th), far0 = 3.2 * Math.PI, d1 = SET.stand * LEFT, off = Math.exp(Math.log(far0) + (Math.log(d1) - Math.log(far0)) * ease(z / 0.42)), stands = (1 - slide) * Math.PI + off, focus = E.map((v) => v * stands), open = 0.5 + 0.8 * ease((z - 0.25) / 0.6), focal = W / 2 / open, first = Math.max(0.03, stands - Math.PI * 1.02), last = stands + Math.PI * 1.02, slabs = Array.from({ length: SLABS }, () => ({ mass: new Float32Array(W * H), hot: new Float32Array(W * H), rim: new Float32Array(W * H) })), depth = (k) => first * (last / first) ** (k / SLABS), slabOf = (d) => Math.floor((SLABS * Math.log(d / first)) / Math.log(last / first));
  // (The eye stands on the side one came from and looks through the last lit place, towards the drawing's middle: right, up, ahead.)
  const ahead = E.map((v) => -v), right = E2, up = E3, eye = 0;
  /** Where a place of the skin (four numbers, the last towards the centre) stands in the drawing. */
  const put = [0, 0, 0, 0], draw = (x, y, z, c) => { const e = x * E[0] + y * E[1] + z * E[2], a = x * E2[0] + y * E2[1] + z * E2[2], b = x * E3[0] + y * E3[1] + z * E3[2], along = c * ct + e * st, out1 = -c * st + e * ct, r = Math.sqrt(out1 * out1 + a * a + b * b) + 1e-12, far = Math.atan2(r, along), k = far / r; put[0] = k * a; put[1] = k * b; put[2] = stands - k * out1; put[3] = k; };
  const rnd = random(11), J = [0, 1, N, N + 1, N * N, N * N + 1, N * N + N, N * N + N + 1], reach = SET.reach * Math.min(1, 0.25 + LEFT / 0.6); let drawn = 0;
  /** From the chart onto the skin, moved by the dark's pull: what is near its edge is drawn out towards it; what is past it is gone. Gives how near the edge, 0 at it. */
  const on = [0, 0, 0, 0], place = (a, b, c) => { const q = a * a + b * b + c * c, r = Math.sqrt(q) + 1e-12, g = 2 * Math.atan(r), to = g + SET.pull * reach * Math.exp(-(LEFT - g) / reach); if (to >= LEFT) return -1; const s = Math.sin(to) / r; on[0] = a * s; on[1] = b * s; on[2] = c * s; on[3] = -Math.cos(to); return LEFT - to; };
  if (marked) return marksOf({ place, draw, put, on, first, last, focal, LEFT, reach, slide, stands, ct, st, z });
  for (let z = 2; z < N - 3; z += 1) for (let y = 2; y < N - 3; y += 1) for (let x = 2; x < N - 3; x += 1) {
    const i = (z * N + y) * N + x, a0 = at[0][i], b0 = at[1][i], c0 = at[2][i]; if (place(a0, b0, c0) < 0 && 2 * Math.atan(Math.hypot(a0, b0, c0)) > LEFT + 0.03) continue; if (place(a0, b0, c0) < 0) continue; draw(on[0], on[1], on[2], on[3]); const X0 = put[0], Y0 = put[1], Z0 = put[2], e = i + J[7]; if (place(at[0][e], at[1][e], at[2][e]) < 0) continue; draw(on[0], on[1], on[2], on[3]); const big = Math.min(2.5, Math.abs(put[0] - X0) + Math.abs(put[1] - Y0) + Math.abs(put[2] - Z0)), d0 = Math.max(first, Z0), t0 = focal / d0; if (Z0 + big < first) continue; if (Math.abs(X0 * t0) > W * 0.5 + big * t0 || Math.abs(Y0 * t0) > H * 0.5 + big * t0) continue;
    const many = Math.min(SET.most, 1 + Math.ceil((big * t0) ** 1.6 * 0.12)), stretch0 = cell * SET.round, own = (2 / (1 + a0 * a0 + b0 * b0 + c0 * c0)) ** 3; void stretch0;
    for (let n = 0; n < many; n += 1) { const u = rnd(), v = rnd(), k = rnd(); let a = 0, b = 0, c = 0; for (let q = 0; q < 8; q += 1) { const g = (q & 1 ? u : 1 - u) * ((q >> 1) & 1 ? v : 1 - v) * (q >> 2 ? k : 1 - k), j = i + J[q]; a += g * at[0][j]; b += g * at[1][j]; c += g * at[2][j]; } const gap = place(a, b, c); if (gap < 0) continue; draw(on[0], on[1], on[2], on[3]); const d = put[2] + eye; if (d <= first || d >= last) continue; const t = focal / d, U = Math.floor(put[0] * t + W / 2), V = Math.floor(put[1] * t + H / 2); if (U < 0 || V < 0 || U >= W || V >= H) continue; const s = slabs[Math.min(SLABS - 1, slabOf(d))], I = V * W + U, m = (own * Math.min(60, put[3] * put[3])) / many; s.mass[I] += m; s.hot[I] += m * hot[i]; s.rim[I] += m * Math.min(1, gap / (2.2 * reach)); drawn += 1; }
  }
  // From near to far. The dark is a body: where the line of sight comes into it nothing behind is seen. It has no light and no line.
  const col = new Float32Array(W * H * 3), left = new Float32Array(W * H).fill(1), cosEdge = Math.cos(Math.PI - LEFT);
  slabs.forEach((s, k) => {
    const mid = (depth(k) + depth(k + 1)) / 2, thick = depth(k + 1) - depth(k), nearby = z < 0.3 ? 1 : ease((mid - 0.3 * LEFT) / (0.55 * LEFT)), even = (((mid / focal) ** 2) * thick) / cell ** 3, r = Math.max(1, Math.min(9, Math.round(((focal / mid) * cell * 2 * SET.blur) / 1.4))), m = P.soft(s.mass, W, H, r, true), q = P.soft(s.hot, W, H, r, true), rim = P.soft(s.rim, W, H, r, true);
    for (let i = 0; i < m.length; i += 1) {
      if (left[i] < 0.02) continue; const u = i % W, v = (i / W) | 0, X = ((u + 0.5 - W / 2) * mid) / focal, Yy = ((v + 0.5 - H / 2) * mid) / focal, Z = stands - mid, far = Math.hypot(X, Yy, Z);
      if (far < Math.PI) { const e = Z / (far + 1e-9), toCentre = Math.cos(far) * ct - Math.sin(far) * e * st; if (toCentre > cosEdge) { left[i] = 0; continue; } }
      const V = m[i] / even; if (V < 0.08) continue; const t = clamp((Math.log2(V + 0.02) - 0.4 + SET.lift) / 6.2), part = clamp((SET.bright + (SET.inside - SET.bright) * ease((z - 0.22) / 0.2)) * t ** SET.steep) * nearby, warm = clamp(Math.log2(1 + q[i] / m[i]) / 9), gap = clamp(rim[i] / m[i]);
      // Calm and cool in the middle; towards the dark pressed together and gold, then red, then gone.
      let ink = inkOf((0.12 * warm + 1.0 * t ** 1.3) * (0.55 + 0.45 * nearby)); const gold = ease((1 - gap) / 0.55), red = ease((0.42 - gap) / 0.3); ink = mixed(mixed(ink, mixed(AMBER, GOLD, 0.6 * t * nearby), 0.72 * gold), mixed(RED, ROSE, 0.4 * t), 0.9 * red); const e = part * left[i] * (0.35 + 0.65 * ease(gap / 0.12)) * (1 + 0.35 * gold);
      for (let g = 0; g < 3; g += 1) col[i * 3 + g] += e * ink[g]; left[i] *= 1 - SET.veil * part;
    }
  });
  const px = new Uint32Array(w * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const s = [0, 0, 0]; for (let q = 0; q < FINE * FINE; q += 1) { const i = (y * FINE + ((q / FINE) | 0)) * W + x * FINE + (q % FINE); for (let g = 0; g < 3; g += 1) s[g] += col[i * 3 + g] / (FINE * FINE); } const top = Math.max(...s, 1), roll = (255 * (1 - Math.exp(-top / 170))) / top, tone = BAYER[(y & 3) * 4 + (x & 3)]; let v = 0; for (let g = 0; g < 3; g += 1) v |= Math.min(255, Math.round(ground[g] + (Math.floor(((s[g] * roll) / 255) * 22 + tone) / 22) * (255 - ground[g]))) << (g * 8); px[y * w + x] = ((255 << 24) | v) >>> 0; }
  void focus; void ahead; void right; void up; say(`way ${z}: the middle ${(slide * 180).toFixed(0)} degrees from the centre, the eye ${off.toFixed(2)} from the far point; ${(drawn / 1e6).toFixed(1)} million places`);
  return px;
}
/* ------------------------------------------------------------------ THE MAP'S HAND: marks and not light (as in `room.cjs`, `crisp`): one cell wide however near; a thread is short strokes lying along it, a galaxy one cell, the rest black. */
const THREAD_INKS = ['royal-blue', 'royal-blue', 'light-blue', 'royal-blue', 'orchid', 'light-blue', 'orchid', 'mint', 'royal-blue', 'coral'].map(hex), STAR_INKS = ['daffodil', 'tangerine', 'coral', 'tangerine', 'vellum', 'coral', 'tangerine', 'light-red', 'light-red', 'vellum'].map(hex), PRESSED = ['tangerine', 'daffodil', 'coral', 'tangerine'].map(hex), GOING = ['light-red', 'deep-red', 'light-red', 'deep-red'].map(hex);
const luma3 = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], CAP = luma3(mixed([0, 0, 0], hex('light-blue'), 0.62)) - luma3(ground), lifted = (c, much) => { const step = Math.max(1, Math.min(6, Math.round(much * 6))) / 6; return mixed(ground, c, Math.min(0.92, (CAP * step) / Math.max(8, luma3(c) - luma3(ground)))); };
let THICK = null;
/** How much lies where each dot has come to (0 a hollow, 1 a great thread). */
function thickness() {
  if (THICK) return THICK; const a = new Float32Array(N3), t = new Float32Array(N3), o = new Float32Array(N3), to = (v) => Math.max(0, Math.min(N - 1, Math.floor((v + Y) / cell))); for (let i = 0; i < N3; i += 1) if (at[0][i] || at[1][i]) a[(to(at[2][i]) * N + to(at[1][i])) * N + to(at[0][i])] += 1;
  for (const q of [1, N, N * N]) { for (let i = 0; i < N3; i += 1) t[i] = (a[(i + q) % N3] + a[i] + a[(i - q + N3) % N3]) / 3; a.set(t); } for (let i = 0; i < N3; i += 1) o[i] = ease((Math.log2(a[(to(at[2][i]) * N + to(at[1][i])) * N + to(at[0][i])] + 0.01) - SET.much) / SET.over); return (THICK = o);
}
function marksOf({ place, draw, put, on, first, last, focal, LEFT, reach, slide, stands, ct, st, z: way }) {
  const thick = thickness(), rnd = random(31), marks = [], f2 = focal / FINE, vol = cell ** 3 * SET.round ** 3, base = 190, inside = way > 0.3, reachFar = Math.max(0.2, LEFT);
  // (Near by a thread comes apart: its strokes give way to its galaxies, `part` is how many cells wide a piece of the cloth is when half of them have.)
  /** Where a place of the chart is on the screen: cells and distance; and how near the dark. Null: gone, or out of sight. */
  const see = (a, b, c) => { const gap = place(a, b, c); if (gap < 0) return null; draw(on[0], on[1], on[2], on[3]); const d = put[2]; if (d <= first || d >= last) return null; const t = f2 / d; return [put[0] * t + w / 2, put[1] * t + h / 2, d, gap, put[3]]; };
  for (let z = 3; z < N - 4; z += 1) for (let y = 3; y < N - 4; y += 1) for (let x = 3; x < N - 4; x += 1) {
    const i = (z * N + y) * N + x, a0 = at[0][i], b0 = at[1][i], c0 = at[2][i], g = 2 * Math.atan(Math.hypot(a0, b0, c0)); if (g > LEFT + 0.02) continue; const s0 = see(a0, b0, c0); if (!s0 || s0[0] < -w * 0.1 || s0[1] < -h * 0.1 || s0[0] > w * 1.1 || s0[1] > h * 1.1) continue;
    const t = f2 / s0[2], own = (2 / (1 + a0 * a0 + b0 * b0 + c0 * c0)) ** 3, wide = Math.min(9, s0[4]), near2 = (t / base) ** 2 * wide * wide, big = t * wide * cell * Math.cbrt(own), apart = 1 / (1 + (big / SET.part) ** 2.5), line0 = SET.strokes * vol * own * near2 * thick[i], line = line0 * apart, star = (Math.cbrt(vol * own) * SET.dots) ** 3 * Math.min(1, ((t * wide) / SET.open2) ** 2 * (0.25 + 5 * thick[i])) + (1 - apart) * Math.min(1.6, 0.4 * line0) * thick[i], all = line + star, many = Math.min(14, Math.floor(all) + (rnd() < all % 1 ? 1 : 0));
    for (let n = 0; n < many; n += 1) { const j = i + 1 + N + N * N, u = [rnd(), rnd(), rnd()], q = [0, 1, 2].map((k) => at[k][i] + (u[0] * (at[k][i + 1] - at[k][i]) + u[1] * (at[k][i + N] - at[k][i]) + u[2] * (at[k][i + N * N] - at[k][i]))); void j; const m = see(q[0], q[1], q[2]); if (!m) continue; marks.push([m[2], m[0], m[1], i, rnd() * all < star ? 1 : 0, m[3], rnd(), rnd(), q]); }
  }
  marks.sort((a, b) => a[0] - b[0]); const px = new Uint32Array(w * h), cover = new Float32Array(w * h), G = ((255 << 24) | (ground[2] << 16) | (ground[1] << 8) | ground[0]) >>> 0; px.fill(G);
  // (The dark is a body: what lies behind it is not seen. Asked for each mark along its own line of sight.)
  const cosEdge = Math.cos(Math.PI - LEFT), hidden = (U, V, d) => { const X = (U - w / 2) / f2, Yy = (V - h / 2) / f2; for (let k = 1; k <= 28; k += 1) { const e = first + ((d - first) * (k - 0.5)) / 28, Z = stands - e, far = Math.hypot(X * e, Yy * e, Z); if (far < Math.PI && Math.cos(far) * ct - Math.sin(far) * (Z / (far + 1e-9)) * st > cosEdge + 0.004) return true; } return false; };
  const setAt = (u, v, ink) => { if (u < 0 || v < 0 || u >= w || v >= h) return 0; const q = v * w + u; if (px[q] !== G) return 0; px[q] = ((255 << 24) | (Math.round(ink[2]) << 16) | (Math.round(ink[1]) << 8) | Math.round(ink[0])) >>> 0; return 1; };
  const d0 = marks.length ? marks[0][0] : 0, span = inside ? 2.1 * reachFar : 2 * Math.PI; let [threads, stars] = [0, 0];
  const along = (i) => { const e = [1, N, N * N], J = [0, 1, 2].map((q) => [0, 1, 2].map((k) => (at[q][i + 3 * e[k]] - at[q][i - 3 * e[k]]) / (6 * cell))); let v = [0.61, 0.53, 0.59]; for (let t = 0; t < 9; t += 1) { const n = [0, 1, 2].map((q) => v.reduce((a, b, k) => a + ((J[q][k] + J[k][q]) / 2 + (q === k ? 0.3 : 0)) * b, 0)), l = Math.hypot(...n) + 1e-9; v = n.map((a) => a / l); } return v; };
  for (const pass of [1, 0]) for (const [d, U, V, i, star, gap, luck, ink, q] of marks) {
    if (star !== pass) continue; const u = Math.floor(U), v = Math.floor(V); if (u < 0 || v < 0 || u >= w || v >= h) continue; if (!star && luck > Math.exp(-SET.cover * cover[v * w + u])) continue; if (hidden(U, V, d)) continue;
    // Calm in the middle; near the dark pressed together and gold, then red, then gone.
    const far = clamp((d - d0) / span), edge = gap / (2.2 * reach), gold = edge < 1 && rnd() < 1.15 - edge, red = edge < 0.42 && rnd() < 1.2 - edge / 0.42, dim = 0.3 + 0.7 * ease(edge / 0.16), k4 = Math.floor(ink * 4);
    if (star) { stars += setAt(u, v, mixed(ground, red ? GOING[k4] : gold ? PRESSED[k4] : STAR_INKS[Math.floor(ink * 10)], clamp((0.42 + 0.58 * luck ** 1.4) * (1 - 0.65 * far) * dim))); continue; }
    const e = along(i), a = see(q[0] + e[0] * cell, q[1] + e[1] * cell, q[2] + e[2] * cell); let [dx, dy] = a ? [a[0] - U, a[1] - V] : [1, 0]; const l = Math.hypot(dx, dy) + 1e-9, flat = Math.min(1, l / ((f2 / d) * cell * 0.9)); dx /= l; dy /= l; const long = Math.max(1, Math.round((1.5 + SET.long * luck * (1 + 0.8 * (1 - clamp(edge)))) * flat));
    const c3 = red ? lifted(GOING[k4], 1.15 * dim * (1 - 0.6 * far)) : gold ? lifted(PRESSED[k4], 1.35 * dim * (1 - 0.6 * far)) : lifted(mixed(THREAD_INKS[Math.floor(ink * 10)], hex('royal-blue'), 0.4 * far), 0.9 * (1 - 0.75 * far) * (0.6 + 0.55 * luck));
    for (let k = 0; k < long; k += 1) { const m = k - (long - 1) / 2; threads += setAt(Math.floor(U + dx * m), Math.floor(V + dy * m), c3); } for (let b = -2; b <= 2; b += 1) for (let c = -2; c <= 2; c += 1) if (u + c >= 0 && v + b >= 0 && u + c < w && v + b < h) cover[(v + b) * w + u + c] += 0.12 * long;
  }
  void slide; let lit = 0; for (const q of px) if (q !== G) lit += 1; say(`in marks, way ${way}: ${marks.length}, ${threads} cells of thread, ${stars} galaxies, ${((100 * lit) / px.length).toFixed(1)} in 100 lit`); return px;
}
for (const [i, s] of opt('ways', '0,0.2,0.36,0.54,0.76,1').split(',').map(Number).entries()) png(path.join(out, `way-${String(Math.round(s * 100)).padStart(3, '0')}.png`), picture(s, lefts[Math.min(lefts.length - 1, i)], process.argv.includes('--marks')), w, h, Number(opt('by', 4)));
