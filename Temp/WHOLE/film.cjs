/*
 * THE WHOLE, a bench: the fall as a film, from everything to one galaxy without a cut. A part of its pictures, one cell a dot:
 *   node Temp/WHOLE/film.cjs <out folder> --part 0 --parts 16 [--patch 4261] [--deep 9] [--M 512] [--steps 32] [--only 0,100,200]
 * Every part gathers the same dots first (the same sums give the same dots), then draws its own pictures.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { png } = require('../THE-VIEW/load.cjs');
const B = require('./fabric.cjs');
const P = require('./paint.cjs');
const { gatherAt, middle } = require('./nested.cjs');
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };

/**
 * The way down, 24 pictures a second. THE WHOLE, a chart (to `whole`); nearer, until only what can be seen from one place is left (to `sight`); that ball (to `out`); into it at true widths to the map's
 * own (to `near`: `film-out.cjs`), its dots coming out of the cloth on the last of the way (to `map`); the map as it is on opening (to `still`); then every second the same share nearer, until
 * the site's own engine takes over (`film-inside.cjs`). The map's own pictures: `film-map.cjs`; they are put together in `film-all.cjs` by `lightsAt`.
 */
const FILM = { fps: 24, whole: 60, sight: 156, out: 192, near: 324, map: 336, still: 372, fall: 804, last: 864, ly: 2e9, from: 8 / 9, to: 1.2e-3, w: 384, h: 216, minute: 20, patch: 7682 };
const spanAt = (k) => FILM.from * (FILM.to / FILM.from) ** Math.max(0, Math.min(1, (k - FILM.still) / (FILM.fall - 1 - FILM.still)));
const ease = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };
/**
 * THE HAND-OVER between the weave and the map, by the width alone once one moves: how much of each one sees. The map stands alone from the whole width to a third of it (five rolls),
 * and its dots, each one galaxy, stay on top to the end while the weave comes up beneath, where the map grows empty.
 */
const between = (span, from, to) => ease((Math.log(from) - Math.log(span)) / (Math.log(from) - Math.log(to)));
function lightsAt(k) {
  if (k < FILM.still) { const t = (k - FILM.near + 24) / (FILM.map - FILM.near + 24); return { weave: 1 - ease(t), map: ease(t / 0.7) }; }
  const span = spanAt(k); return { weave: between(span, 0.42, 0.13), map: 1 };
}
/** Two pictures as one: the weave dimmed towards the page, the map's dots over it. */
function together(weave, map, { weave: a, map: b }, ground = [3, 7, 5]) {
  const out = Buffer.alloc(weave.length);
  for (let i = 0; i < out.length; i += 3) for (let q = 0; q < 3; q += 1) { const g = ground[q], low = g + (weave[i + q] - g) * a; out[i + q] = Math.max(0, Math.min(255, Math.round(Math.max(low, map === null ? 0 : g + (map[i + q] - g) * b)))); }
  return out;
}
module.exports = { FILM, spanAt, ease, lightsAt, together, between };
if (require.main !== module) return; // (its times and widths alone, for the others)

const out = process.argv[2], part = Number(opt('part', 0)), parts = Number(opt('parts', 1)), n = 456, f = FILM.minute / 60, patch0 = Number(opt('patch', FILM.patch));
fs.mkdirSync(out, { recursive: true });
const t0 = Date.now(), say = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s  ${s}`);
const cycle = B.R.makeCycle(0, n), place = { x: ((patch0 % 190) + 0.5) / 190, y: ((Math.floor(patch0 / 190) + 0.5) / 95) * 0.5 };
const M = Number(opt('M', 512)), NX = Number(opt('dots', 1024)), deep = Number(opt('deep', 5));
const only = opt('only', ''), wanted = only ? only.split(',').map(Number) : Array.from({ length: FILM.fall }, (_, k) => k).filter((k) => k >= FILM.still && Math.floor(((k - FILM.still) * parts) / (FILM.fall - FILM.still)) === part);
gatherAt(cycle, { place, NX, M, deep, share: 2, wide: 2, steps: Number(opt('steps', 32)), when: [0.2 * (0.4 + 0.6 * B.C.growthAt(f))], stick: Number(opt('stick', 3)), hairs: { more: Number(opt('more', 1.9)), from: 25 } }, (_, levels) => {
  say('gathered');
  const last = levels[levels.length - 1], what = B.carried(cycle, f, NX, NX / 2);
  const says = levels.map((l) => {
    const N = l.x.length, a = { there: new Float32Array(N), light: new Float32Array(N), left: new Float32Array(N) };
    for (let i = 0; i < N; i += 1) {
      const c = i % l.NX, r = (i / l.NX) | 0, u = Math.floor(B.fold(l.qx0 + ((c + 0.5) / l.NX) * l.side, 1) * NX), v = Math.min(NX / 2 - 1, Math.floor((B.fold(l.qy0 + ((r + 0.5) / l.NY) * l.sideY, 0.5) / 0.5) * (NX / 2))), k = v * NX + Math.min(NX - 1, u), e = (r + 1) % l.NY, d = (c + 1) % l.NX;
      a.there[i] = l.skip[i] && l.skip[r * l.NX + d] && l.skip[e * l.NX + c] && l.skip[e * l.NX + d] ? 0 : what.there[k]; a.light[i] = what.light[k]; a.left[i] = what.left[k];
    }
    return a;
  });
  // The goal: the thickest place that holds together near where the patch's own middle has come to.
  const mid = middle(last), G = 512, half = mid.reach * 1.5, grid = new Float32Array(G * G), mine = (last.NY / 2) * last.NX + last.NX / 2;
  for (let i = 0; i < last.x.length; i += 1) { const u = Math.floor(((last.x[i] - mid.x) / half / 2 + 0.5) * G), v = Math.floor(((last.y[i] - mid.y) / half / 2 + 0.5) * G); if (u >= 0 && v >= 0 && u < G && v < G) grid[v * G + u] += 1; }
  const even = P.soft(grid, G, G, 3, true); let best = 0, most = -1;
  for (let i = 0; i < even.length; i += 1) { const x = mid.x + (((i % G) + 0.5) / G - 0.5) * 2 * half, y = mid.y + ((((i / G) | 0) + 0.5) / G - 0.5) * 2 * half, v = even[i] / (1 + (Math.hypot(x - last.x[mine], y - last.y[mine]) / last.side) ** 2); if (v > most) { most = v; best = i; } }
  const goal = { x: mid.x + (((best % G) + 0.5) / G - 0.5) * 2 * half, y: mid.y + ((((best / G) | 0) + 0.5) / G - 0.5) * 2 * half };
  goal.x = last.x[mine]; goal.y = last.y[mine];
  // One goes to ONE galaxy: of those about the place the map's own galaxy has come to, one that stands by itself (none within a million light-years and a half) at the edge of the crowd.
  const crowd = []; { const G2 = (12e6 / FILM.ly) ** 2, reach = 90e6 / FILM.ly; levels.forEach((l, k) => { const each = l.area / G2, open = k > 0 ? 1 : 0; for (let r = 0; r < l.NY - open; r += 1) for (let c = 0; c < l.NX - open; c += 1) { const a = r * l.NX + c; if (says[k].there[a] <= 0 || l.skip[a] || Math.abs(B.near(l.x[a] - goal.x, 1)) > reach || Math.abs(B.near(l.y[a] - goal.y, 0.5)) > reach) continue; const h1 = B.R.hash(7, k, a), many = Math.min(60, Math.floor(each) + ((h1 % 65536) / 65536 < each % 1 ? 1 : 0)); for (let g = 0; g < many; g += 1) crowd.push(l.x[a], l.y[a]); } }); }
  const ly = FILM.ly, box = 1.6e6 / ly, boxes = new Map(), keyOf = (x, y) => Math.floor(x / box) * 1e6 + Math.floor(y / box); for (let i = 0; i < crowd.length; i += 2) { const k = keyOf(crowd[i], crowd[i + 1]); if (!boxes.has(k)) boxes.set(k, []); boxes.get(k).push(i); }
  const about = (x, y, d) => { const n = Math.ceil(d / 1.6e6); let c = 0; for (let j = -n; j <= n; j += 1) for (let q = -n; q <= n; q += 1) { const b = boxes.get(keyOf(x + q * box, y + j * box)); if (!b) continue; if (n > 2) { c += b.length; continue; } for (const i of b) if (Math.hypot(crowd[i] - x, crowd[i + 1] - y) * ly < d) c += 1; } return c; };
  say(`${crowd.length / 2} galaxies about it`); const stride = 2 * Math.max(1, Math.ceil(crowd.length / 2 / 40000));
  let pick = null; for (let i = 0; i < crowd.length; i += stride) { const x = crowd[i], y = crowd[i + 1], close = about(x, y, 1.6e6) - 1, group = about(x, y, 9e6), score = group / (1 + (group / 14) ** 2) / (1 + 6 * close) / (1 + (Math.hypot(B.near(x - goal.x, 1), B.near(y - goal.y, 0.5)) * ly) / 40e6); if (pick === null || score > pick.score) pick = { x, y, score, close, group }; }
  say(`the patch's middle: ${goal.x.toFixed(7)}, ${goal.y.toFixed(7)}`); void pick; // (since a dot is one galaxy, one goes to the dot itself)
  say(`the goal: ${goal.x.toFixed(7)}, ${goal.y.toFixed(7)}: ${pick.close} within 1.6 million light-years, ${pick.group} within 9`);

  /** Where the middle of the picture is: the goal stays under the hand, and comes to the middle over the first third of the way. */
  const viewAt = (k) => { const span = spanAt(k), t = (k - FILM.still) / (FILM.fall - FILM.still), stays = (span / FILM.from) * (1 - ease(t / 0.42)); return { span, cx: goal.x + B.near(0.5 - goal.x, 1) * stays, cy: goal.y + B.near(0.25 - goal.y, 0.5) * stays }; };
  if (part === 0) fs.writeFileSync(path.join(out, 'views.json'), JSON.stringify({ patch: patch0, middle: { x: B.fold(last.x[mine], 1), y: B.fold(last.y[mine], 0.5) }, goal, views: Array.from({ length: FILM.fall - FILM.still }, (_, i) => viewAt(FILM.still + i)) }));
  if (process.argv.includes('--views')) return;
  const { w, h } = FILM, FINE = 2;
  function mapAt({ span, cx, cy }) {
    const W = w * FINE, H = h * FINE, m = { w: W, h: H, mass: new Float32Array(W * H), heat: new Float32Array(W * H), light: new Float32Array(W * H), left: new Float32Array(W * H) };
    levels.forEach((l, k) => {
      // (A patch far smaller than a cell adds nothing one could see; the coarse dots under it are still there then.)
      const one = B.lay(l, says[k], W, H, { cx, cy, span, side: l.side, sideY: l.sideY, open: k > 0 });
      for (let i = 0; i < m.mass.length; i += 1) { const a = m.mass[i], b = one.mass[i]; if (b > 0) m.heat[i] = (m.heat[i] * a + one.heat[i] * b) / (a + b); m.mass[i] += b; m.light[i] += one.light[i]; m.left[i] += one.left[i]; }
    });
    m.gas = P.skirts(m, true).gas; m.about = P.soft(m.mass, W, H, Math.max(1, Math.round(W * 0.0045)), true);
    return P.cellsOf(m, w, h);
  }
  // The scale of light, read at fixed widths on the way and run between them: every part of the film sees the same, and the light never pumps.
  const KEYS = 14, keyAt = (j) => FILM.still + (j / (KEYS - 1)) * (FILM.fall - 1 - FILM.still), scales = new Map();
  const scaleKey = (j) => { if (!scales.has(j)) scales.set(j, P.scaleOf(mapAt(viewAt(keyAt(j))))); return scales.get(j); };
  const scaleFor = (k) => { const q = Math.max(0, Math.min(KEYS - 1.0001, ((k - FILM.still) / (FILM.fall - 1 - FILM.still)) * (KEYS - 1))), j = Math.floor(q), a = scaleKey(j), b = scaleKey(j + 1), t = q - j, o = { long: true }; for (const key of ['thin', 'even', 'thick', 'cold', 'hot']) o[key] = a[key] + (b[key] - a[key]) * t; return o; };

  const mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), clamp = (v) => Math.max(0, Math.min(1, v));
  const YOUNG = P.hex('light-blue'), WHITE = P.hex('vellum'), GOLD = P.hex('tangerine'), OLD = P.hex('light-red'), GAP2 = (12e6 / FILM.ly) ** 2;
  /** A number between the marks given, over the logarithm of the width. */
  const along = (span, marks) => { const x = Math.log(span); for (let i = 1; i < marks.length; i += 1) if (span >= marks[i][0] || i === marks.length - 1) { const [s0, v0] = marks[i - 1], [s1, v1] = marks[i]; return v0 + (v1 - v0) * clamp((Math.log(s0) - x) / (Math.log(s0) - Math.log(s1))); } return marks[0][1]; };
  const seen = path.join(__dirname, 'stamps.cells'), all = new Uint32Array(fs.readFileSync(seen).buffer.slice(0)), S = 60, WIDE = 27;
  /** One of the site's own galaxies (`which`), `k` times as large as its engine draws it where it takes over, added to what is there. */
  function stampOn(px, which, gx, gy, k, light, turn = 0) {
    const r = Math.ceil((S / 2) * k), from = which * S * S, step = Math.min(1, 0.5 / k), sum = [0, 0, 0], up = Math.min(2.4, 1 / Math.sqrt(k)) * light, U = Math.floor(gx), V = Math.floor(gy);
    for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) {
      const u = U + i, v = V + j; if (u < 0 || v < 0 || u >= w || v >= h) continue;
      sum[0] = sum[1] = sum[2] = 0; let c = 0;
      for (let y = (j - 0.5) / k + step / 2; y < (j + 0.5) / k; y += step) for (let x = (i - 0.5) / k + step / 2; x < (i + 0.5) / k; x += step) { c += 1; const a = turn & 1 ? -x : x, b = turn & 2 ? -y : y, X = Math.floor((turn & 4 ? b : a) + S / 2 + 0.5), Y = Math.floor((turn & 4 ? a : b) + S / 2 + 0.5); if (X < 0 || Y < 0 || X >= S || Y >= S) continue; const p = all[from + Y * S + X]; sum[0] += p & 255; sum[1] += (p >>> 8) & 255; sum[2] += (p >>> 16) & 255; }
      if (sum[0] + sum[1] + sum[2] === 0) continue;
      const q = v * w + u; px[q] = ((255 << 24) | [2, 1, 0].reduce((o, z) => o | (Math.min(255, Math.round(Math.max((px[q] >>> (z * 8)) & 255, (sum[z] / c) * up))) << (z * 8)), 0)) >>> 0;
    }
  }
  const EYE = { is: 1 };
  const first = new Uint32Array(fs.readFileSync(path.join(__dirname, 'goal.cells')).buffer.slice(0));
  /** The site's own first picture of the goal, its neighbours with it, `k` times as large: so from far they are one point, and it comes apart into them. */
  function firstOn(px, gx, gy, k, light) {
    const ru = Math.ceil((w / 2) * k), rv = Math.ceil((h / 2) * k), step = Math.min(1, 0.5 / k), up = Math.min(2.6, 1 / Math.sqrt(k)) * light, U = Math.floor(gx), V = Math.floor(gy), sum = [0, 0, 0];
    for (let j = -rv; j <= rv; j += 1) for (let i = -ru; i <= ru; i += 1) {
      const u = U + i, v = V + j; if (u < 0 || v < 0 || u >= w || v >= h) continue;
      sum[0] = sum[1] = sum[2] = 0; let n = 0, most = 0;
      for (let y = (j - 0.5) / k + step / 2; y < (j + 0.5) / k; y += step) for (let x = (i - 0.5) / k + step / 2; x < (i + 0.5) / k; x += step) { n += 1; const X = Math.floor(x + w / 2 + 0.5), Y = Math.floor(y + h / 2 + 0.5); if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const p = first[Y * w + X]; sum[0] += p & 255; sum[1] += (p >>> 8) & 255; sum[2] += (p >>> 16) & 255; }
      most = Math.max(...sum); if (most === 0) continue;
      const q = v * w + u; px[q] = ((255 << 24) | [2, 1, 0].reduce((o, z) => o | (Math.min(255, Math.round(Math.max((px[q] >>> (z * 8)) & 255, (sum[z] / n) * up))) << (z * 8)), 0)) >>> 0;
    }
  }
  /** The small galaxies: many more than the bright ones, seen only from near: one for every four million light-years square. */
  function small(px, { span, cx, cy }) {
    const lit = along(span, [[0.09, 0], [0.03, 0.5], [0.01, 0.95], [1e-4, 1.1]]); if (lit <= 0) return;
    const G = (4e6 / FILM.ly) ** 2;
    levels.forEach((l, k) => { const each = l.area / G, open = k > 0 ? 1 : 0; for (let r = 0; r < l.NY - open; r += 1) for (let c = 0; c < l.NX - open; c += 1) {
      const a = r * l.NX + c; if (says[k].there[a] <= 0 || l.skip[a]) continue;
      const dx = B.near(l.x[a] - cx, 1) / span, dy = B.near(l.y[a] - cy, 0.5) / span; if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) continue;
      const h1 = B.R.hash(17, k, a), many = Math.min(80, Math.floor(each) + ((h1 % 65536) / 65536 < each % 1 ? 1 : 0)); if (!many) continue;
      const b = a + (c + 1 < l.NX ? 1 : 1 - l.NX), d = ((r + 1) % l.NY) * l.NX + c, X = B.near(l.x[b] - l.x[a], 1), Y = B.near(l.y[b] - l.y[a], 0.5), X2 = B.near(l.x[d] - l.x[a], 1), Y2 = B.near(l.y[d] - l.y[a], 0.5);
      for (let g = 0; g < many; g += 1) {
        const h2 = B.R.hash(18, k, a, g), h3 = B.R.hash(19, k, a, g), u = (h2 % 4096) / 4096, v = ((h2 >>> 12) % 4096) / 4096, sx = (dx + (X * u + X2 * v) / span + 0.5) * w, sy = (dy + (Y * u + Y2 * v) / span) * w + h / 2; if (sx < -4 || sy < -4 || sx >= w + 4 || sy >= h + 4) continue;
        const own = ((7e3 + 7e3 * ((h3 >>> 8) % 256) / 256) / (span * FILM.ly)) * w, bright = clamp(lit * (0.34 + 0.6 * ((h3 % 256) / 256) ** 2)), ink = mixed(YOUNG, h3 & 65536 ? GOLD : WHITE, 0.25 + 0.5 * ((h3 >>> 20) % 64) / 64), R = Math.max(0.35, own), reach = Math.ceil(R * 1.6), U = Math.floor(sx), V = Math.floor(sy);
        for (let j = -reach; j <= reach; j += 1) for (let i = -reach; i <= reach; i += 1) { if (U + i < 0 || V + j < 0 || U + i >= w || V + j >= h) continue; const m = bright * Math.exp(-1.8 * (i * i + j * j) / (R * R)); if (m < 0.03 || ((B.R.hash(U + i, V + j, h3) % 100) / 100 > 0.35 + m)) continue; const q = (V + j) * w + U + i; px[q] = ((255 << 24) | [2, 1, 0].reduce((o, z) => o | (Math.min(255, Math.round(Math.max((px[q] >>> (z * 8)) & 255, ink[z] * m))) << (z * 8)), 0)) >>> 0; }
      }
    } });
  }
  function galaxies(px, { span, cx, cy }) {
    let seenNow = 0;
    const lit = EYE.is * along(span, [[0.032, 0], [0.0156, 0.5], [0.0039, 1.3], [0.00098, 2.4], [1e-5, 3]]);
    if (lit <= 0) return;
    const put = (u, v, ink, p) => { if (u < 0 || v < 0 || u >= w || v >= h || p <= 0.012) return; const i = v * w + u, was = [px[i] & 255, (px[i] >>> 8) & 255, (px[i] >>> 16) & 255], now = was.map((a, q) => Math.min(255, Math.round(a + (ink[q] - a * 0.4) * clamp(p)))); px[i] = ((255 << 24) | (now[2] << 16) | (now[1] << 8) | now[0]) >>> 0; };
    levels.forEach((l, k) => {
      const each = l.area / GAP2, open = k > 0 ? 1 : 0;
      for (let r = 0; r < l.NY - open; r += 1) for (let c = 0; c < l.NX - open; c += 1) {
        const a = r * l.NX + c; if (says[k].there[a] <= 0 || l.skip[a]) continue;
        const dx = B.near(l.x[a] - cx, 1) / span, dy = B.near(l.y[a] - cy, 0.5) / span; if (Math.abs(dx) > 3 || Math.abs(dy) > 3) continue;
        const h1 = B.R.hash(7, k, a), many = Math.min(60, Math.floor(each) + ((h1 % 65536) / 65536 < each % 1 ? 1 : 0)); if (!many) continue;
        const b = r * l.NX + ((c + 1) % l.NX), d = ((r + 1) % l.NY) * l.NX + c, e = ((r + 1) % l.NY) * l.NX + ((c + 1) % l.NX);
        const X = B.near(l.x[b] - l.x[a], 1), Y = B.near(l.y[b] - l.y[a], 0.5), X2 = B.near(l.x[d] - l.x[a], 1), Y2 = B.near(l.y[d] - l.y[a], 0.5), X3 = B.near(l.x[e] - l.x[a], 1), Y3 = B.near(l.y[e] - l.y[a], 0.5);
        for (let g = 0; g < many; g += 1) {
          const h2 = B.R.hash(8, k, a, g), h3 = B.R.hash(9, k, a, g), u = (h2 % 4096) / 4096, v = ((h2 >>> 12) % 4096) / 4096;
          const sx = (dx + (X * u * (1 - v) + X2 * (1 - u) * v + X3 * u * v) / span + 0.5) * w, sy = ((dy + (Y * u * (1 - v) + Y2 * (1 - u) * v + Y3 * u * v) / span)) * w + h / 2;
          if (sx >= 0 && sy >= 0 && sx < w && sy < h) seenNow += 1;
          if (sx < -24 || sy < -24 || sx >= w + 24 || sy >= h + 24) continue;
          const luck = ((h3 % 65536) + 1) / 65537, great = luck ** -0.8, bright = clamp(0.1 * great * lit), old = 1 - clamp(says[k].left[a] / 0.9), ink = old < 0.35 ? mixed(YOUNG, WHITE, old / 0.35) : old < 0.7 ? mixed(WHITE, GOLD, (old - 0.35) / 0.35) : mixed(GOLD, OLD, (old - 0.7) / 0.3), turn = (h3 >>> 16) % 997;
          // Its true width, once that is more than a dot; until then a dot, the greatest with a little glow.
          const own = ((20e3 * Math.min(2.4, great ** 0.4)) / (span * FILM.ly)) * w, R = Math.max(clamp((great - 4) / 10) * 2 * clamp(lit - 1) * clamp(1.6 - own), Math.min(own, 1.4)), at = [Math.floor(sx), Math.floor(sy)];
          if (Math.hypot(B.near(l.x[a] - goal.x, 1), B.near(l.y[a] - goal.y, 0.5)) * FILM.ly < 3e4) continue; // (that is the one one goes to)
          if (own > 1.1) { stampOn(px, 1 + (turn % 6), sx, sy, (2 * own) / WIDE, clamp((own - 1.1) / 0.5), turn >> 3); if (own > 1.6) continue; }
          put(at[0], at[1], ink, bright);
          if (R < 0.7) continue;
          const A = (turn / 997) * Math.PI, ca = Math.cos(A), sa = Math.sin(A), flat = 0.35 + (0.6 * ((turn * 7) % 100)) / 100, reach = Math.ceil(R * 2);
          for (let j = -reach; j <= reach; j += 1) for (let i = -reach; i <= reach; i += 1) { if (!i && !j) continue; const p = (i * ca + j * sa) / R, q = (-i * sa + j * ca) / (R * flat); put(at[0] + i, at[1] + j, ink, bright * 0.85 * Math.exp(-2.2 * (p * p + q * q))); }
        }
      }
    });
    return seenNow;
  }
  /** Drawn twice at a first look, to know how many there are; the eye goes by that. */
  function galaxiesSeen(px, view) { EYE.is = 1; const copy = px.slice(), n = galaxies(copy, view) ?? 0; EYE.is = Math.min(1, (2600 / Math.max(1, n)) ** 0.55); galaxies(px, view); }
  // The galaxy one falls to: smaller than where the site's engine takes it over by as much as one is further off; from far a point that never goes out.
  function goalOn(px, { span, cx, cy }) {
    if (span > 0.02) return;
    const k = FILM.to / span, gx = (B.near(goal.x - cx, 1) / span + 0.5) * w, gy = (B.near(goal.y - cy, 0.5) / span) * w + h / 2, spark = clamp((0.02 - span) / 0.006) * (1 - ease((k - 0.06) / 0.3));
    if (k > 0.01) firstOn(px, gx, gy, k, clamp((k - 0.01) / 0.02));
    const add = (u, v, m) => { if (u < 0 || v < 0 || u >= w || v >= h) return; const q = v * w + u; px[q] = ((255 << 24) | [2, 1, 0].reduce((o, z) => o | (Math.min(255, Math.round(Math.max((px[q] >>> (z * 8)) & 255, WHITE[z] * m))) << (z * 8)), 0)) >>> 0; };
    const U = Math.floor(gx), V = Math.floor(gy); add(U, V, spark); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) add(U + i, V + j, spark * 0.42);
  }
  for (const k of wanted) {
    const view = viewAt(k), cells = mapAt(view), px = P.paint(cells, 'left', P.GROUNDS.signal, { at: scaleFor(k), glow: along(view.span, [[0.06, 1], [0.03, 0.88], [0.012, 0.6], [0.006, 0.3], [0.0028, 0.06], [0.0018, 0]]) });
    small(px, view); void goalOn; // (`galaxiesSeen` dealt bright ones when a dot was a crowd: the map's own dots are the bright ones now)
    // Where he points: four corners round the goal, before one sets off.
    const mark = 0;
    if (mark > 0) { const gx = Math.round((B.near(goal.x - view.cx, 1) / view.span + 0.5) * w), gy = Math.round((B.near(goal.y - view.cy, 0.5) / view.span) * w + h / 2), R = 9; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 4; i += 1) for (const [u, v] of [[gx + a * (R - i), gy + b * R], [gx + a * R, gy + b * (R - i)]]) if (u >= 0 && v >= 0 && u < w && v < h) { const q = v * w + u, m = [0, 8, 16].map((s) => Math.round(((px[q] >>> s) & 255) * (1 - mark) + 245 * mark)); px[q] = ((255 << 24) | (m[2] << 16) | (m[1] << 8) | m[0]) >>> 0; } }
    png(path.join(out, `f-${String(k).padStart(4, '0')}.png`), px, w, h, 1);
    if (wanted.indexOf(k) % 10 === 0) say(`picture ${k}, ${(view.span * FILM.ly).toExponential(2)} light-years`);
  }
  say('done');
});
