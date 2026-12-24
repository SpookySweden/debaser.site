/*
 * THE WHOLE as a room and not a skin: one cloth with depth, seen three ways, at one or more minutes.
 *   node Temp/WHOLE/room.cjs <out folder> --minutes 27,42,46 [--views cut,room,open,shape] [--w 384] [--by 4] [--turn 0,2,4 (degrees)] [--n 456] [--N 256] [--set gain=1.2,...]
 * cut: a thin slice through the centre (the chart). room: seen into from a place within it, near web in front of far. open: the same with a wedge taken out down to the centre.
 * Where the dots lie: "what meets, sticks", in one step, as `hull.cjs` of the branch claude/think-fast-1224-e6a391 does it on the flat, here in all three ways.
 * The centre: the knot most threads lead to, in the cloth without any (`docs/cosmology.md`, The centre); from 20:00 on a mass gathers there.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { lib, random, png } = require('../THE-VIEW/load.cjs'), B = require('./fabric.cjs'), P = require('./paint.cjs'), Far = require('./far.cjs'), BF = lib('cyclical/block-fields.ts'), { R } = B;
const opt = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i === -1 ? or : process.argv[i + 1]; };
const SET = { side: 3, grow: 1, hair: 2, mass: 0.007, soft: 0.07, open: 0.5, wide: 0.5, gain: 1.7, thick: 0.8, fog: 1.2, eye: 0.76, look: 0.38, haze: 0.7, wedge: 42, top: 0.2, floor: 0.1, back: 1.1, tilt: 34, lens: 0.5, skin: 0.03, far: 1.35, off: 1.7, frame: 0.42, size: 0.41, soft2: 0.12, veil: 0.55, lift: 1.4, steep: 2.1, bright: 2.4, bloom: 0.5, gild: 1, mist: 0.05, seen: 0.36, calm: 0, wall: 0.02, knot: 3, layers: 18, fold: 0.4, strokes: 90000, stars: 1, open2: 4200, long: 5, cover: 0.9, much: 3.7, over: 2, deep: 0.2, tone: 1, crowd: 0, knots: 0, heap: 3.4, gone: 0.72 };
Object.assign(SET, Object.fromEntries(opt('set', '').split(',').filter(Boolean).map((q) => q.split('=')).map(([k, v]) => [k, Number(v)])));
const out = process.argv[2], N = Number(opt('N', 256)), N3 = N ** 3, L = SET.side, cell = L / N, cycle = R.makeCycle(0, Number(opt('n', 456))), amp = R.AMP.base * cycle.constants.gravity, t0 = Date.now(), say = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s  ${s}`);
fs.mkdirSync(out, { recursive: true });

/* ------------------------------------------------------------------ what meets, sticks: in one step */
function lineOf(f, n, res, at, from) {
  let k = 0; at[0] = 0; from[0] = -1e30; from[1] = 1e30;
  for (let q = 1; q < n; q += 1) { const fq = f[q] + 0.5 * q * q; let s; for (;;) { const p = at[k]; s = (fq - f[p] - 0.5 * p * p) / (q - p); if (s > from[k] || k === 0) break; k -= 1; } if (s <= from[k]) { at[k] = q; from[k + 1] = 1e30; continue; } k += 1; at[k] = q; from[k] = s; from[k + 1] = 1e30; }
  k = 0; for (let x = 0; x < n; x += 1) { while (from[k + 1] < x) k += 1; const p = at[k], d = x - p; res[x] = f[p] + 0.5 * d * d; }
}
/** Least over all places, one way after another, in place; it goes round. */
function least(a, reach = 48) {
  const long = N + 2 * reach, f = new Float64Array(long), g = new Float64Array(long), at = new Int32Array(long + 1), from = new Float64Array(long + 2), box = new Float64Array(16 * N);
  const one = (o) => { for (let q = 0; q < N; q += 1) f[q + reach] = box[o + q]; for (let i = 0; i < reach; i += 1) { f[i] = box[o + N - reach + i]; f[N + reach + i] = box[o + i]; } lineOf(f, long, g, at, from); for (let q = 0; q < N; q += 1) box[o + q] = g[q + reach]; };
  for (let r = 0; r < N3; r += N) { for (let q = 0; q < N; q += 1) box[q] = a[r + q]; one(0); for (let q = 0; q < N; q += 1) a[r + q] = box[q]; }
  for (const [step, other] of [[N, N * N], [N * N, N]]) for (let v = 0; v < N; v += 1) for (let x = 0; x < N; x += 16) { const o = v * other + x; for (let q = 0; q < N; q += 1) for (let b = 0; b < 16; b += 1) box[b * N + q] = a[o + q * step + b]; for (let b = 0; b < 16; b += 1) one(b * N); for (let q = 0; q < N; q += 1) for (let b = 0; b < 16; b += 1) a[o + q * step + b] = box[b * N + q]; }
  return a;
}
const id = (x, y, z) => (((z + N) % N) * N + ((y + N) % N)) * N + ((x + N) % N);
/** Where each dot lies off its own place, in squares, and how far it was stopped short (its heat). */
function gathered(T) {
  const up = least(new Float64Array(T)); for (let i = 0; i < N3; i += 1) up[i] = -up[i]; least(up);
  const d = [new Float32Array(N3), new Float32Array(N3), new Float32Array(N3)], hot = new Float32Array(N3), KEEP = 0.12;
  for (let z = 0, i = 0; z < N; z += 1) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1, i += 1) {
    const off = T[i] + up[i], free = off < 0.02 ? 1 - off * 50 : 0, k = free + (1 - free) * KEEP, e = [[id(x + 1, y, z), id(x - 1, y, z)], [id(x, y + 1, z), id(x, y - 1, z)], [id(x, y, z + 1), id(x, y, z - 1)]];
    for (let q = 0; q < 3; q += 1) { const a = 0.5 * (T[e[q][0]] - T[e[q][1]]), b = -0.5 * (up[e[q][0]] - up[e[q][1]]); d[q][i] = b + (a - b) * k; hot[i] += (a - b) ** 2; }
  }
  return { d, hot };
}
/* ------------------------------------------------------------------ the ripples: the map's law, in three ways */
const T1 = (() => {
  const re = new Float64Array(N3), im = new Float64Array(N3), r = random(R.hash(R.CYCLICAL_SEED, 47, cycle.n)), smooth = R.SPECTRUM.smooth / R.GW, K = Float64Array.from({ length: N }, (_, i) => (2 * Math.PI * (i < N / 2 ? i : i - N)) / L);
  for (let i = 0; i < N3; i += 1) re[i] = Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(2 * Math.PI * r());
  BF.fft3(re, im, N, N, N, false);
  const g = new Float64Array(N3); let sum = 0;
  for (let z = 0, i = 0; z < N; z += 1) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1, i += 1) { const k2 = K[x] ** 2 + K[y] ** 2 + K[z] ** 2; if (i === 0 || x === N / 2 || y === N / 2 || z === N / 2) continue; const k = Math.sqrt(k2), p = R.power(k) / k; sum += p * Math.exp(-k2 * smooth * smooth * 4); g[i] = Math.sqrt(p * (1 + SET.hair * (k / (2 * Math.PI * 25)) ** 2)) * Math.exp((-k2 * (cell * cell + SET.calm * SET.calm)) / 2) / k2; }
  const by = (1.35 * Math.sqrt(N3)) / Math.sqrt(sum); for (let i = 0; i < N3; i += 1) { re[i] *= g[i] * by; im[i] *= g[i] * by; }
  BF.fft3(re, im, N, N, N, true); return re; // (its slope is the push for a growth of 1, over `amp`)
})();
say('the ripples');
const grownAt = (m) => SET.grow * Far.grownAt(m), strengthAt = (m) => (m <= 20 ? 0 : m <= 27 ? ((m - 20) / 7) * SET.seen : Math.min(1, SET.seen + ((m - 27) / 9) * (1 - SET.seen))), near = (d) => d - L * Math.round(d / L);
/** The cloth at a minute: places in map widths from the corner of the room, heat; `centre` null: without one. */
function clothAt(m, centre) {
  const by = (grownAt(m) * amp) / (cell * cell), s = centre ? strengthAt(m) : 0, T = new Float64Array(N3); for (let i = 0; i < N3; i += 1) T[i] = T1[i] * by;
  if (s > 0) { const o = centre.from, M = (SET.mass * s) / (cell * cell); for (let z = 0, i = 0; z < N; z += 1) { const Z = near((z + 0.5) * cell - o[2]) ** 2; for (let y = 0; y < N; y += 1) { const Y = near((y + 0.5) * cell - o[1]) ** 2 + Z; for (let x = 0; x < N; x += 1, i += 1) { const q = near((x + 0.5) * cell - o[0]) ** 2 + Y; T[i] += (M / Math.sqrt(q + SET.soft ** 2)) * Math.exp(-q / 0.5); } } } }
  return gathered(T);
}
/** How much lies in each square. */
function liesOf(c) { const a = new Float32Array(N3); for (let z = 0, i = 0; z < N; z += 1) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1, i += 1) { const u = x + c.d[0][i], v = y + c.d[1][i], w = z + c.d[2][i], a0 = Math.floor(u), b0 = Math.floor(v), c0 = Math.floor(w), fu = u - a0, fv = v - b0, fw = w - c0; for (let q = 0; q < 8; q += 1) a[id(a0 + (q & 1), b0 + ((q >> 1) & 1), c0 + (q >> 2))] += (q & 1 ? fu : 1 - fu) * ((q >> 1) & 1 ? fv : 1 - fv) * (q >> 2 ? fw : 1 - fw); } return a; }
/**
 * How many of a dot's three directions have fallen in, softly: `[thread, knot]` (two of them, all three; a wall has only one). The cloth's own stretch there: a direction that has fallen in is pressed to nearly nothing.
 */
function foldsOf(c) {
  const two = new Float32Array(N3), three = new Float32Array(N3), [X, Y, Z] = c.d, soft = (v) => 1 - Far.ease((v - 0.12) / SET.fold);
  for (let z = 0, i = 0; z < N; z += 1) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1, i += 1) {
    const xa = id(x + 1, y, z), xb = id(x - 1, y, z), ya = id(x, y + 1, z), yb = id(x, y - 1, z), za = id(x, y, z + 1), zb = id(x, y, z - 1);
    const a = 1 + 0.5 * (X[xa] - X[xb]), d = 1 + 0.5 * (Y[ya] - Y[yb]), f = 1 + 0.5 * (Z[za] - Z[zb]), b = 0.25 * (X[ya] - X[yb] + Y[xa] - Y[xb]), e = 0.25 * (X[za] - X[zb] + Z[xa] - Z[xb]), g = 0.25 * (Y[za] - Y[zb] + Z[ya] - Z[yb]);
    // (The three stretches of an even pull, the usual sum for a square of three.)
    const q = (a + d + f) / 3, p1 = b * b + e * e + g * g, p2 = (a - q) ** 2 + (d - q) ** 2 + (f - q) ** 2 + 2 * p1, p = Math.sqrt(p2 / 6) + 1e-9, A = (a - q) / p, D = (d - q) / p, F = (f - q) / p, bb = b / p, ee = e / p, gg = g / p, det = (A * (D * F - gg * gg) - bb * (bb * F - gg * ee) + ee * (bb * gg - D * ee)) / 2, t = Math.acos(Math.max(-1, Math.min(1, det))) / 3, most = q + 2 * p * Math.cos(t), least3 = q + 2 * p * Math.cos(t + (2 * Math.PI) / 3), middle = 3 * q - most - least3;
    two[i] = soft(middle); three[i] = soft(most);
  }
  return { two, three };
}
/** The knot most threads lead to: round each of the heaviest, on balls of growing size, how many separate thick places there are; the farther the ball the more it counts. */
function chooseCentre() {
  const c = clothAt(27, null), a = liesOf(c), peaks = [];
  const run = new Float32Array(a), tmp = new Float32Array(N3); for (const s of [1, N, N * N]) { for (let i = 0; i < N3; i += 1) { let v = 0; for (let q = -2; q <= 2; q += 1) v += run[(((i + q * s) % N3) + N3) % N3]; tmp[i] = v / 5; } run.set(tmp); }
  for (let z = 0; z < N; z += 1) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const v = run[id(x, y, z)]; if (v < 4) continue; let top = true; for (let q = 0; q < 343 && top; q += 1) if (run[id(x + (q % 7) - 3, y + (((q / 7) | 0) % 7) - 3, z + ((q / 49) | 0) - 3)] > v) top = false; if (top) peaks.push({ x, y, z, v }); }
  peaks.sort((p, q) => q.v - p.v); const list = peaks.slice(0, 80), dirs = Array.from({ length: 700 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 700, s = Math.sqrt(1 - y * y), t = i * 2.399963; return [s * Math.cos(t), y, s * Math.sin(t)]; }), close = dirs.map((p) => dirs.map((q, j) => [j, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]]).filter(([, v]) => v > 0.975).map(([j]) => j));
  for (const k of list) { k.rings = [0.07, 0.11, 0.16, 0.22].map((r) => { const on = dirs.map((d) => run[id(Math.round(k.x + (d[0] * r) / cell), Math.round(k.y + (d[1] * r) / cell), Math.round(k.z + (d[2] * r) / cell))] > 3), seen = new Uint8Array(700); let many = 0; for (let i = 0; i < 700; i += 1) if (on[i] && !seen[i]) { many += 1; const todo = [i]; seen[i] = 1; while (todo.length) for (const j of close[todo.pop()]) if (on[j] && !seen[j]) { seen[j] = 1; todo.push(j); } } return many; }); k.score = k.rings.reduce((s, v, i) => s + v * [0.07, 0.11, 0.16, 0.22][i], 0); }
  list.sort((p, q) => q.score - p.score); const best = list.filter((k) => k.score >= 0.95 * list[0].score).sort((p, q) => q.v - p.v)[0];
  say(`of ${peaks.length} knots, ${list.length} asked; threads on four balls: ${list.slice(0, 4).map((k) => `[${k.rings.join(' ')}] ${k.score.toFixed(2)}`).join('  ')} ... middle one ${list[list.length >> 1].score.toFixed(2)}`);
  const from = [0, 0, 0], place = [best.x, best.y, best.z].map((v) => (v + 0.5) * cell); let n = 0;
  for (let z = 0, i = 0; z < N; z += 1) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1, i += 1) { const dx = x + c.d[0][i] - best.x, dy = y + c.d[1][i] - best.y, dz = z + c.d[2][i] - best.z; if (dx * dx + dy * dy + dz * dz < 9) { from[0] -= c.d[0][i]; from[1] -= c.d[1][i]; from[2] -= c.d[2][i]; n += 1; } }
  return { place, from: from.map((v, q) => place[q] + (v / n) * cell) };
}
/* ------------------------------------------------------------------ the ending: everything falls to the centre, the dark has what is near first (the law of the drawing in, whole = 6.5 of its widths) */
const RU = 6.5, LAST = 14.7, TU = LAST / 0.74, MC = 0.02, FAR = SET.far * L, FALLS = (() => { const n = 4000, a = new Float64Array(n + 1); let e = 0; for (let k = 0; k <= n; k += 1) { const want = (Math.PI * k) / n; while (e < Math.PI && e + Math.sin(e) < want) e += 0.0002; a[k] = (1 + Math.cos(Math.min(Math.PI, e))) / 2; } return a; })();
const fallen = (r, t) => { if (t <= 0) return r; const u = t / (TU * (r / RU) ** 1.5); if (u >= 1) return 0; const x = u * 4000, k = Math.floor(x); return r * (FALLS[k] + (FALLS[k + 1] - FALLS[k]) * (x - k)); }, massIn = (r) => MC + (1 - MC) * (Math.min(r, RU) / RU) ** 3, KAPPA = fallen(RU, LAST) / massIn(RU), shellAt = (t) => { if (t < 0) return 0; let r = 0.002; while (r < RU + 0.004 && fallen(r, t) <= KAPPA * massIn(r) + 1e-9) r += 0.002; return r; };
/* ------------------------------------------------------------------ seeing it */
const w = Number(opt('w', 384)), h = Math.round((w * 9) / 16), FINE = 2, W = w * FINE, H = h * FINE, by = Number(opt('by', 4)), ground = P.GROUNDS.signal, clamp = (v) => Math.max(0, Math.min(1, v)), hex = P.hex;
const DEEP = hex('royal-blue'), VIOLET = hex('orchid'), ROSE = hex('light-red'), GOLD = hex('daffodil'), AMBER = hex('tangerine'), PALE = hex('vellum'), RED = hex('deep-red'), mixed = (a, b, t) => a.map((v, q) => v + (b[q] - v) * t), INKS = [mixed(DEEP, VIOLET, 0.45), mixed(DEEP, VIOLET, 0.8), mixed(VIOLET, ROSE, 0.4), mixed(ROSE, AMBER, 0.45), mixed(AMBER, GOLD, 0.7), mixed(GOLD, PALE, 0.4), PALE];
const inkOf = (t) => { const x = clamp(t) * (INKS.length - 1), i = Math.min(INKS.length - 2, Math.floor(x)); return mixed(INKS[i], INKS[i + 1], x - i); }, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/**
 * The cloth from the centre, each dot moved by what the minute does to it; `put(x, y, z, much, heat, red)` for many places on it, more where it is drawn wide.
 * The room goes on past its own sides: round it lie its copies, 27 in all, made from the cloth without a centre (there is one centre and no more).
 */
function walk(both, centre, m, put, often, flat = false) {
  const s = strengthAt(m), t = m - 36, shell = shellAt(t), unit = RU / FAR, o = [new Float32Array(N3), new Float32Array(N3), new Float32Array(N3)], own = new Float32Array(N3), red = new Float32Array(N3), J = [0, 1, N, N + 1, N * N, N * N + 1, N * N + N, N * N + N + 1];
  for (let copy = 0; copy < 27; copy += 1) {
    const ox = ((copy % 3) - 1) * L, oy = (((copy / 3) | 0) % 3 - 1) * L, oz = (((copy / 9) | 0) - 1) * L, c = copy === 13 ? both.with : both.without; if (flat && oz !== 0) continue;
    let any = false; for (let q = 0; q < 125 && !any; q += 1) { const X = ox + ((q % 5) / 4 - 0.5) * L, Y = oy + ((((q / 5) | 0) % 5) / 4 - 0.5) * L, Z = oz + (((q / 25) | 0) / 4 - 0.5) * L, R0 = Math.hypot(X, Y, Z) + 1e-9, k = t > 0 ? fallen(R0 * unit, t) / unit / R0 : 1; if (often(X * k, Y * k, Z * k, 0.01) > 0) any = true; } if (!any) continue;
    for (let z = 0, i = 0; z < N; z += 1) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1, i += 1) {
      const X = near((x + 0.5 + c.d[0][i]) * cell - centre.place[0]) + ox, Y = near((y + 0.5 + c.d[1][i]) * cell - centre.place[1]) + oy, Z = near((z + 0.5 + c.d[2][i]) * cell - centre.place[2]) + oz, r = Math.sqrt(X * X + Y * Y + Z * Z) + 1e-9;
      const k = r < 3 * SET.wide ? s * Math.exp(-((r / SET.wide) ** 2)) : 0, open = 1 + SET.open * k; let to = r * open; own[i] = open ** 3 * (1 + 0.8 * k) * (1 - 0.35 * k); red[i] = 0;
      if (t > 0) { const q = to * unit; if (q <= shell || q > RU) own[i] = 0; else { const f = fallen(q, t); red[i] = clamp(1.3 * (1 - f / q)); to = f / unit; } }
      const b = to / r; o[0][i] = X * b; o[1][i] = Y * b; o[2][i] = Z * b;
    }
    const rnd = random(7 + copy);
    for (let z = 0; z < N; z += 1) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
      const i = (z * N + y) * N + x; if (own[i] === 0) continue; const X = o[0][i], Y = o[1][i], Z = o[2][i], edge = x === N - 1 || y === N - 1 || z === N - 1, e = edge ? id(x + 1, y + 1, z + 1) : i + J[7], big = Math.abs(o[0][e] - X) + Math.abs(o[1][e] - Y) + Math.abs(o[2][e] - Z); if (own[e] === 0 || big > 0.5) continue;
      const many = often(X, Y, Z, big, i); if (many === 0) continue;
      const js = edge ? [i, id(x + 1, y, z), id(x, y + 1, z), id(x + 1, y + 1, z), id(x, y, z + 1), id(x + 1, y, z + 1), id(x, y + 1, z + 1), e] : null; let whole = true; for (let q = 1; q < 7; q += 1) { const j = js ? js[q] : i + J[q]; if (own[j] === 0 || Math.abs(o[0][j] - X) > 0.4 || Math.abs(o[1][j] - Y) > 0.4 || Math.abs(o[2][j] - Z) > 0.4) { whole = false; break; } } if (!whole) continue;
      const heat = c.hot[i], much = own[i] / many;
      for (let n = 0; n < many; n += 1) { const u = rnd(), v = rnd(), k = rnd(); let a = 0, b = 0, d = 0; for (let q = 0; q < 8; q += 1) { const g = (q & 1 ? u : 1 - u) * ((q >> 1) & 1 ? v : 1 - v) * (q >> 2 ? k : 1 - k), j = js ? js[q] : i + J[q]; a += g * o[0][j]; b += g * o[1][j]; d += g * o[2][j]; } put(a, b, d, much, heat, red[i], i); }
    }
  }
  return t > 0 ? (KAPPA * massIn(shell)) / unit : 0;
}
const soften = (a, r) => P.soft(a, W, H, r, true);
/** A thin slice, through the centre. */
function cutOf(c, centre, m) {
  const mass = new Float32Array(W * H), reds = new Float32Array(W * H), hot = new Float32Array(W * H), half = 0.03 * L, wide = 0.98 * L, s = W / wide;
  const dark = walk(c, centre, m, (x, y, z, much, heat, red) => { if (Math.abs(z) > half) return; const u = Math.floor(x * s + W / 2), v = Math.floor(y * s + H / 2); if (u < 0 || v < 0 || u >= W || v >= H) return; const i = v * W + u, e = much * (1 - Math.abs(z) / half); mass[i] += e; hot[i] += e * heat; reds[i] += e * red; }, (x, y, z, big) => (Math.abs(z) > half + 0.05 ? 0 : Math.min(40, 6 + Math.ceil(big * s * 1.2))), true);
  const even = (half * wide * wide * (H / W)) / cell ** 3 / (W * H); return painted([{ mass, hot, reds, even: even, fade: 1 }], () => Infinity, dark * s, 1);
}
/** Into the room: slabs from near to far, what is near in front of what is far. */
/**
 * (Opened: cut flat a little above the centre, a wedge taken out of it down to a floor a little below, looked down into: one sees mostly the skin of what is left.)
 */
/** The whole as a shape in black: how much of a place is drawn, by its distance from the middle and an uneven measure over the directions: no rim, no line. */
const shown = (x, y, z) => { const r = Math.hypot(x, y, z) + 1e-9, a = x / r, b = y / r, d = z / r, edge = SET.size * L * (1 + 0.06 * Math.sin(2.1 * a + 3.3 * b + 1.2) + 0.05 * Math.sin(4.3 * d - 2.7 * a + 0.4) + 0.05 * Math.sin(5.1 * b + 3.9 * d)); return Far.ease((edge - r) / (SET.soft2 * L)); };
function roomOf(c, centre, m, open, turn = 0, shape = false) {
  if (shape && !c.folds) c.folds = foldsOf(c.with);
  const SLABS = shape ? SET.layers : 44, folds = c.folds;
  const eye = (shape ? SET.off : open ? SET.back : SET.eye) * L, first = shape ? eye - 0.56 * L : open ? 0.12 * L : 0.07 * L, last = eye + (shape ? 0.56 : open ? 1.1 : 0.5) * L, focal = W / 2 / (shape ? SET.frame : open ? SET.lens : SET.look), slabs = Array.from({ length: SLABS }, () => ({ mass: new Float32Array(W * H), hot: new Float32Array(W * H), reds: new Float32Array(W * H) })), depth = (k) => first * (last / first) ** (k / SLABS), at = (d) => Math.floor((SLABS * Math.log(d / first)) / Math.log(last / first)), ca = Math.cos((turn * Math.PI) / 180), sa = Math.sin((turn * Math.PI) / 180), tan = Math.tan((SET.wedge * Math.PI) / 180), cos = Math.cos((SET.wedge * Math.PI) / 180), ct = open ? Math.cos((SET.tilt * Math.PI) / 180) : 1, st = open ? Math.sin((SET.tilt * Math.PI) / 180) : 0, top = SET.top * L, floor = SET.floor * L, skin = SET.skin * L;
  /** How much of a place is left once it is opened: nothing in what was taken out, most at the skin, a little deeper in. */
  const left = (x, y, z) => { if (y < -top) return 0; const side = (Math.abs(x) + z * tan) * cos, inside = z < 0 && side < 0; if (inside && y < floor) return 0; const a = 0.5 * Math.exp(-(y + top) / skin), b = inside ? 0.55 * Math.exp(-(y - floor) / skin) : y < floor ? Math.exp(-(z < 0 ? side : Math.max(side, Math.hypot(x, z) * 0.6)) / skin) : 0; return 2.6 * Math.max(a, b) + 0.05; };
  const dark = walk(c, centre, m, (x0, y, z0, much, heat, red, dot) => {
    const x = x0 * ca + z0 * sa, z = -x0 * sa + z0 * ca, d = z * ct + y * st + eye, Y = y * ct - z * st; if (d <= first || d >= last) return;
    const face = shape ? shown(x0, y, z0) : open ? left(x, y, z) : 1; if (face <= 0.002) return;
    const t = focal / d, u = x * t + W / 2, v = Y * t + H / 2, k = at(d); if (u < 0 || v < 0 || u >= W || v >= H) return;
    const three = shape ? folds.three[dot] : 0, lit = shape ? SET.wall + folds.two[dot] + SET.knot * three : 1, a = slabs[k], i = Math.floor(v) * W + Math.floor(u), e = much * face * lit; a.mass[i] += e; a.hot[i] += e * (shape ? three : heat); a.reds[i] += e * red;
  }, (x0, y, z0, big) => { const x = x0 * ca + z0 * sa, z = -x0 * sa + z0 * ca, d = z * ct + y * st + eye, Y = y * ct - z * st, slack = big > 0.0101 || big < 0.0099 ? 0.05 : 0.14 * L; if (d <= first * 0.8 - slack || d >= last + slack) return 0; const t = focal / Math.max(first, d); if (Math.abs(x) - slack > (W * 0.53) / t || Math.abs(Y) - slack > (H * 0.55) / t) return 0; if (shape && x0 * x0 + y * y + z0 * z0 > (0.62 * L + slack) ** 2) return 0; if (open && slack === 0.05) { if (y < -top - 0.05) return 0; const q = left(x, y, z); if (q < 0.06 && y > -top + 3 * skin && z < 0 && Math.abs(x) + z * tan > 0.3 * L) return 1; } return Math.min(90, 1 + Math.ceil((big * t) ** 1.5 * 0.08)); });
  slabs.forEach((a, k) => { const d0 = depth(k), d1 = depth(k + 1), mid = (d0 + d1) / 2, in2 = clamp((mid - 0.3 * eye) / (0.7 * eye)); a.even = (((mid / focal) ** 2) * (d1 - d0)) / cell ** 3; a.fade = shape ? 1 - 0.45 * clamp((mid - first) / (last - first)) : open ? Math.exp(-0.5 * Math.max(0, mid - eye) / L) : Math.exp((-SET.fog * Math.max(0, mid - 0.25 * eye)) / L); a.d = mid; a.dim = open ? 0 : shape ? 0.2 * Far.ease((mid - first) / (0.5 * (last - first))) : 0.3 * in2; a.lift = shape ? SET.lift : 0; a.cap = shape ? 1 - 0.45 * Far.ease((mid - first) / (0.45 * (last - first))) : 1; a.veil = shape ? SET.veil : SET.thick; a.near = !open && !shape && mid < 0.6 * eye ? clamp((mid - first) / (0.35 * eye)) : 1; a.blur = shape ? 1 : Math.max(1, Math.round((focal / mid) * cell * 0.26 + (open || shape ? 0 : SET.haze * in2 ** 2))); });
  // Where a line of sight meets the dark: a ball round the centre.
  const hits = (u, v) => { const X = (u - W / 2) / focal, Y = (v - H / 2) / focal, a = X * X + Y * Y + 1, b = -2 * eye, q = eye * eye - dark * dark, D = b * b - 4 * a * q; return dark > 0 && D > 0 ? (-b - Math.sqrt(D)) / (2 * a) : Infinity; };
  // The edges of what was cut, as dotted lines.
  const lines = []; if (open) { const line = (a, b) => { for (let q = 0; q <= 90; q += 1) { const f = q / 90, P3 = a.map((v, g) => v + (b[g] - v) * f), d = P3[2] * ct + P3[1] * st + eye, Y = P3[1] * ct - P3[2] * st; if (d <= first) continue; const u = P3[0] * (focal / d) + W / 2, v = Y * (focal / d) + H / 2; if (d < hits(u, v)) lines.push([u / FINE, v / FINE]); } }, far = 0.8 * L, sx = far * Math.sin((SET.wedge * Math.PI) / 180), sz = -far * Math.cos((SET.wedge * Math.PI) / 180); for (const y of [-top, floor]) for (const g of [-1, 1]) line([0, y, 0], [g * sx, y, sz]); line([0, -top, 0], [0, floor, 0]); }
  return painted(slabs, hits, 0, SET.gain, open, lines);
}
function painted(slabs, hits, disc, gain, open = false, lines = []) {
  const col = new Float32Array(W * H * 3), left = new Float32Array(W * H).fill(1), alone = slabs.length === 1, bare = alone || open;
  for (const a of slabs) {
    const r = a.blur ?? 1, m = soften(a.mass, Math.min(9, r)), hot = soften(a.hot, Math.min(9, r)), red = soften(a.reds, Math.min(9, r)), glow = soften(a.lift ? a.hot : a.mass, Math.min(24, (a.lift ? 3 : 4) * r)), k = 1 / a.even;
    // (What lies thin between the threads, as a mist one hardly sees: by it the whole is round.)
    const mist = a.lift ? soften(a.mass, 16) : null, misty = mixed(DEEP, VIOLET, 0.45); if (mist) for (let i = 0; i < m.length; i += 1) { const e = SET.mist * clamp(Math.log2(1 + 6 * mist[i] * k) / 4) * left[i] * (a.fade ?? 1); for (let g = 0; g < 3; g += 1) col[i * 3 + g] += e * misty[g]; }
    for (let i = 0; i < m.length; i += 1) {
      if (left[i] < 0.02 || (a.d !== undefined && a.d > hits(i % W, (i / W) | 0))) continue;
      const v = m[i] * k; if (v < (bare || a.lift ? 0.1 : 0.4) && glow[i] * k < 0.6) continue;
      // (Deep in, the brightest is a glow and no body: there is too much before it.)
      const t = Math.min(a.cap ?? 1, 1 - 1.35 * (a.dim ?? 0), clamp(bare ? (Math.log2(v + 0.02) + 1.4) / 7 : (Math.log2(v + 0.02) - 0.4 + (a.lift ?? 0)) / 6.2) * (1 - (a.dim ?? 0))), warm = m[i] > 0 ? clamp(Math.log2(1 + hot[i] / m[i]) / 9) : 0, soft = clamp(Math.log2(1 + glow[i] * k) / 7), part = clamp(1.1 * (a.lift ? SET.bright : 1) * t ** (a.lift ? SET.steep : bare ? 1.35 : 1.7) + (a.lift ? SET.bloom : 0.3) * soft ** 2.4) * (a.near ?? 1), lost = m[i] > 0 ? clamp(red[i] / m[i]) : 0;
      let ink = inkOf(a.lift ? 0.04 + 0.5 * t ** 1.5 + SET.gild * clamp(1.3 * hot[i] / (m[i] + 1e-9)) * t ** 0.8 : 0.24 * warm + 0.88 * t ** 1.3); if (lost > 0) ink = mixed(ink, mixed(RED, ROSE, 0.35 * t), Math.min(0.92, 1.2 * lost)); const e = part * gain * (a.fade ?? 1) * left[i] * (1 - 0.45 * lost);
      col[i * 3] += e * ink[0]; col[i * 3 + 1] += e * ink[1]; col[i * 3 + 2] += e * ink[2]; if (!alone) left[i] *= 1 - (a.veil ?? SET.thick) * part;
    }
  }
  const px = new Uint32Array(w * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const s = [0, 0, 0]; for (let q = 0; q < FINE * FINE; q += 1) { const i = (y * FINE + ((q / FINE) | 0)) * W + x * FINE + (q % FINE); if (disc > 0 && Math.hypot((i % W) - W / 2, ((i / W) | 0) - H / 2) < disc) continue; for (let g = 0; g < 3; g += 1) s[g] += col[i * 3 + g] / (FINE * FINE); } const top = Math.max(...s, 1), roll = (255 * (1 - Math.exp(-top / 170))) / top, tone = BAYER[(y & 3) * 4 + (x & 3)]; let v = 0; for (let g = 0; g < 3; g += 1) { const c = s[g] * roll, dithered = Math.floor((c / 255) * 22 + tone) / 22; v |= Math.min(255, Math.round(ground[g] + dithered * (255 - ground[g]))) << (g * 8); } px[y * w + x] = ((255 << 24) | v) >>> 0; }
  for (const [u, v] of lines) { const x = Math.floor(u), y = Math.floor(v); if (x < 0 || y < 0 || x >= w || y >= h || (x + y) % 3) continue; px[y * w + x] = ((255 << 24) | (150 << 16) | (170 << 8) | 175) >>> 0; }
  return px;
}
/* ------------------------------------------------------------------ THE MAP'S HAND: marks, not light. One mark is one cell wide, however near. A thread is short strokes lying along it, each of one ink out of a few; a galaxy is one cell; the rest is black. */
const THREAD_INKS = ['royal-blue', 'royal-blue', 'light-blue', 'royal-blue', 'orchid', 'light-blue', 'orchid', 'mint', 'royal-blue', 'coral'].map(hex), STAR_INKS = ['daffodil', 'tangerine', 'daffodil', 'light-blue', 'vellum', 'coral', 'tangerine', 'light-blue', 'light-red', 'vellum'].map(hex), WARM_INKS = ['orchid', 'orchid', 'light-red', 'royal-blue', 'orchid', 'coral', 'light-red', 'royal-blue', 'tangerine', 'orchid'].map(hex);
const luma3 = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], CAP = luma3(mixed([0, 0, 0], hex('light-blue'), 0.62)) - luma3(ground);
/** A dye mixed up from the ground until it is so much lighter than it, in six steps, as the live map holds its threads under half a young galaxy's light. */
const lifted = (c, much) => { const room = luma3(c) - luma3(ground), step = Math.max(1, Math.min(6, Math.round(much * 6))) / 6; return mixed(ground, c, Math.min(0.9, (CAP * step) / Math.max(8, room))); };
function crisp(c, centre, m, turn, view, warm) {
  if (!c.folds) c.folds = foldsOf(c.with); const { two, three } = c.folds, shape = view === 'shape', eye = (shape ? SET.off : SET.eye) * L, first = shape ? eye - 0.56 * L : 0.05 * L, last = shape ? eye + 0.56 * L : eye + SET.deep * L, focal = w / 2 / (shape ? SET.frame : SET.look), ca = Math.cos((turn * Math.PI) / 180), sa = Math.sin((turn * Math.PI) / 180), rnd = random(23), marks = [], base = focal / (1.7 * 2), vol = cell ** 3, d3 = c.with.d;
  // How much lies where a dot has come to (run together over three squares): marks go where much lies, so that a great thread is nearly filled and a hair is nothing.
  if (!c.thick) { const a = liesOf(c.with), t = new Float32Array(N3); for (const q of [1, N, N * N]) { for (let i = 0; i < N3; i += 1) t[i] = (a[(i + q) % N3] + a[i] + a[(i - q + N3) % N3]) / 3; a.set(t); } const o = new Float32Array(N3), k = new Float32Array(N3); for (let z = 0, i = 0; z < N; z += 1) for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1, i += 1) { const lies = Math.log2(a[id(Math.floor(x + d3[0][i] + 0.5), Math.floor(y + d3[1][i] + 0.5), Math.floor(z + d3[2][i] + 0.5))] + 0.01) - SET.much; o[i] = Far.ease(lies / SET.over); k[i] = Far.ease((lies - SET.heap) / 1.8); } c.thick = o; c.heap = k; }
  const thick = c.thick, heap = c.heap, seen = (x0, z0) => [x0 * ca + z0 * sa, -x0 * sa + z0 * ca];
  /** How a thread lies at a dot: the way the cloth is pressed least, three numbers (a few turns of the usual trick for the longest of three axes). */
  const along = (i) => { const x = i % N, y = ((i / N) | 0) % N, z = (i / N / N) | 0, e = [[id(x + 3, y, z), id(x - 3, y, z)], [id(x, y + 3, z), id(x, y - 3, z)], [id(x, y, z + 3), id(x, y, z - 3)]], J = [0, 1, 2].map((q) => [0, 1, 2].map((k) => (1 / 6) * (d3[q][e[k][0]] - d3[q][e[k][1]]) + (q === k ? 1 : 0))); let v = [0.61, 0.53, 0.59]; for (let t = 0; t < 9; t += 1) { const n = [0, 1, 2].map((q) => v.reduce((a, b, k) => a + ((J[q][k] + J[k][q]) / 2 + (q === k ? 0.3 : 0)) * b, 0)), l = Math.hypot(...n) + 1e-9; v = n.map((a) => a / l); } return v; };
  const often = (x0, y, z0, big, i) => {
    const [x, z] = seen(x0, z0), d = z + eye; if (i === undefined) return d > first * 0.5 && d < last + 0.2 ? 1 : 0; if (d <= first || d >= last) return 0; const t = focal / d; if (Math.abs(x * t) > w * 0.52 || Math.abs(y * t) > h * 0.52) return 0; const f = shape ? shown(x0, y, z0) : 1; if (f <= 0.01) return 0;
    const near2 = (t / base) ** 2, line = SET.strokes * vol * near2 * thick[i] * f, star = SET.stars * (cell * 96) ** 3 * Math.min(1, (t / SET.open2) ** 2 * (1 - 0.85 * SET.crowd + 6 * SET.crowd * thick[i] + SET.knots * heap[i])) * f, all = line + star; return Math.min(12, Math.floor(all) + (rnd() < all % 1 ? 1 : 0));
  };
  const dark = walk(c, centre, m, (x0, y, z0, much, heat, red, i) => {
    const [x, z] = seen(x0, z0), d = z + eye; if (d <= first || d >= last) return; const t = focal / d, near2 = (t / base) ** 2, line = SET.strokes * vol * near2 * thick[i], star = SET.stars * (cell * 96) ** 3 * Math.min(1, (t / SET.open2) ** 2 * (1 - 0.85 * SET.crowd + 6 * SET.crowd * thick[i] + SET.knots * heap[i])), isStar = rnd() * (line + star) < star; marks.push([d, x * t + w / 2, y * t + h / 2, i, isStar ? 1 : 0, x0, y, z0, rnd(), rnd(), three[i]]);
  }, often);
  marks.sort((a, b) => a[0] - b[0]);
  // From near to far: what is near keeps its cells, and where much lies before it the far shows less and less.
  const px = new Uint32Array(w * h), cover = new Float32Array(w * h), G = ((255 << 24) | (ground[2] << 16) | (ground[1] << 8) | ground[0]) >>> 0; px.fill(G); let drawn = [0, 0]; const deep0 = marks.length ? marks[0][0] : 0, span = Math.max(1e-6, last - deep0);
  const setAt = (u, v, ink) => { if (u < 0 || v < 0 || u >= w || v >= h) return false; const q = v * w + u; if (px[q] !== G) return false; px[q] = ((255 << 24) | (Math.round(ink[2]) << 16) | (Math.round(ink[1]) << 8) | Math.round(ink[0])) >>> 0; return true; };
  const lay = (u, v, much) => { for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) if (u + a >= 0 && v + b >= 0 && u + a < w && v + b < h) cover[(v + b) * w + u + a] += much; };
  // The galaxies first of all (none of the threads comes on one, as on the map), then the strokes.
  for (const pass of [1, 0]) for (const [d, U, V, i, star, , , , luck, ink, knot] of marks) {
    if (star !== pass) continue; const u = Math.floor(U), v = Math.floor(V); if (u < 0 || v < 0 || u >= w || v >= h) continue; const far = clamp((d - deep0) / span), hid = Math.exp(-SET.cover * cover[v * w + u]); if (!star && luck > hid) continue;
    if (star) { const k = SET.knots ? heap[i] : 0, c3 = k * 1.15 > ink ? hex(luck > 0.45 ? 'vellum' : 'daffodil') : STAR_INKS[Math.floor(ink * 10)], light = (0.4 + 0.6 * luck ** (1.5 - 1.1 * k)) * (1 - (0.7 - 0.3 * k) * far) * (knot > 0.4 ? 1.25 : 1); if (setAt(u, v, mixed(ground, c3, clamp(light)))) drawn[1] += 1; continue; }
    const way = along(i), [ax, az] = seen(way[0], way[2]), t = focal / d, sx = ax * t - ((U - w / 2) / d) * az, sy = way[1] * t - ((V - h / 2) / d) * az, l = Math.hypot(sx, sy) + 1e-9, flat = Math.min(1, l / t), long = Math.max(1, Math.round((1.5 + SET.long * luck) * flat)), dx = sx / l, dy = sy / l, set = warm ? WARM_INKS : THREAD_INKS, own = knot > 0.5 && warm ? mixed(hex('daffodil'), hex('vellum'), luck) : knot > 0.6 && ink > 0.6 ? hex('coral') : set[Math.floor(ink * 10)], c3 = lifted(mixed(own, hex('royal-blue'), 0.45 * far), SET.tone * (warm ? (knot > 0.5 ? 1.5 : 0.95) : 0.85) * (1 - SET.gone * far) * (0.6 + 0.55 * luck));
    for (let k = 0; k < long; k += 1) { const q = k - (long - 1) / 2; if (setAt(Math.floor(U + dx * q), Math.floor(V + dy * q), c3)) drawn[0] += 1; } lay(u, v, 0.12 * long);
  }
  let lit = 0; for (const q of px) if (q !== G) lit += 1; say(`${view} in marks: ${marks.length} of them, ${drawn[0]} cells of thread and ${drawn[1]} galaxies; ${((100 * lit) / px.length).toFixed(1)} in 100 cells lit`); void dark;
  return px;
}
module.exports = {};
const centre = chooseCentre(); say(`the centre: ${centre.place.map((v) => v.toFixed(3)).join(' ')}, begun at ${centre.from.map((v) => v.toFixed(3)).join(' ')}`);
for (const m of opt('minutes', '27').split(',').map(Number)) {
  const c = { with: clothAt(Math.min(m, 36), centre), without: clothAt(Math.min(m, 36), null) }; say(`${m}:00 gathered`); const views = opt('views', 'cut,room,open').split(','), name = (v, t) => path.join(out, `${v}-${String(m).replace('.', '_')}${t === undefined ? '' : `-${String(t).padStart(3, '0')}`}.png`);
  if (process.argv.includes('--folds')) { const w = c.without; say(`BENCH N ${N} side ${SET.side} grow ${SET.grow}: walls, threads, knots in 100: ${require('./folds.cjs').sharesOf((i, q) => w.d[q][i], [N, N, N]).join(' ')}`); continue; }
  if (views.includes('cut')) { png(name('cut'), cutOf(c, centre, m), w, h, by); say('cut'); }
  for (const [v, view, warm] of [['shapeC', 'shape', false], ['roomC', 'room', false], ['shapeW', 'shape', true], ['roomW', 'room', true]]) if (views.includes(v)) for (const t of (opt('turn', '') || '0').split(',')) png(name(v, String(Math.round(Number(t) * 100) + 5000)), crisp(c, centre, m, Number(t), view, warm), w, h, by);
  for (const v of ['room', 'open', 'shape']) if (views.includes(v)) { const turns = opt('turn', ''); if (turns === '') png(name(v), roomOf(c, centre, m, v === 'open', 0, v === 'shape'), w, h, by); else turns.split(',').forEach((t) => png(name(v, String(Math.round(Number(t) * 100) + 5000)), roomOf(c, centre, m, v === 'open', Number(t), v === 'shape'), w, h, by)); say(v); }
}
