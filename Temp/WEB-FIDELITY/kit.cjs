/* What the benches of WEB FIDELITY share: a place, the runs that lead to it, matter dealt out by the picture, its cloth laid down, and its inks. */
'use strict';
const K = require('../WEB-HAIRS/kit.cjs'), { Z, L, C, P, png } = K, { hex } = require('../WEB-HAIRS/inks.cjs');
const BLOCK = [1, 0.5, 0.5], clamp = (v) => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
/** Which dots of a run end near a place, as parents, and into how many each is split: by how thin it lies there and how near the layer one looks at. `far`: the ball (map widths); `slab`: half the layer's own (3); `finest`: dots a picture's width in a hollow; `power`: how much coarser where it lies thick. */
function dealt(run, place, { wide, far, slab, finest, power = 1 / 3, rs = [1, 2, 4, 8, 16, 32], out = 4, plain = false }) {
  const { dots, q, r, d, middle } = run, round = run.above === null, found = [], n = 96, cell = (2 * far) / n, a = new Float32Array(n ** 3), per = BLOCK.map((v) => Math.round(v / d)), to = place.map((v, c) => v - middle[c]);
  for (let i = 0, o = 0; i < q.length; i += 3) for (let z = 0; z < r; z += 1) for (let y = 0; y < r; y += 1) for (let x = 0; x < r; x += 1, o += 4) {
    const v = [dots[o] - to[0], dots[o + 1] - to[1], dots[o + 2] - to[2]], k = [0, 0, 0]; if (round) for (let c = 0; c < 3; c += 1) { k[c] = Math.round(v[c] / BLOCK[c]); v[c] -= k[c] * BLOCK[c]; }
    if (Math.abs(v[0]) >= far || Math.abs(v[1]) >= far || Math.abs(v[2]) >= far) continue;
    const c = v.map((t) => Math.floor((t + far) / cell)); a[(c[2] * n + c[1]) * n + c[0]] += 1; if (Math.hypot(...v) > far) continue;
    found.push([q[i] * r + x - k[0] * per[0], q[i + 1] * r + y - k[1] * per[1], q[i + 2] * r + z - k[2] * per[2], ...v]);
  }
  // (How thick, over a few squares; even matter is 1.)
  const even = (d / cell) ** 3; let s = a; for (let pass = 0; pass < 2; pass += 1) for (const e of [1, n, n * n]) { const t = new Float32Array(s.length); for (let i = e; i < s.length - e; i += 1) t[i] = (s[i - e] + s[i] + s[i + e]) / 3; s = t; }
  const by = new Map(rs.map((v) => [v, []])), mine = finest === 0 ? 0 : (d * finest) / wide;
  for (const f of found) { const c = f.slice(3).map((t) => Math.floor((t + far) / cell)), thick = (s[(c[2] * n + c[1]) * n + c[0]] * even), off = Math.max(...[0, 1, 2].map((k) => Math.abs(f[3 + k]) / slab[k])); const want = plain ? mine : mine * Math.max(1, thick) ** -power * (off > 1 ? Math.max(0.2, 1 - 2.5 * (off - 1)) : 1); let r1 = rs[0]; for (const v of rs) if (Math.log2(want) >= Math.log2(v) - 0.5) r1 = v; if (off > 1.5) r1 = Math.min(r1, out); f.push(off <= 1); by.get(r1).push(f); }
  const split = [], all = []; for (const [r1, list] of by) if (list.length) { list.sort((p, o) => (o[6] ? 1 : 0) - (p[6] ? 1 : 0)); split.push({ n: list.length, r: r1, sure: list.filter((f) => f[6]).length }); for (const f of list) all.push(f[0], f[1], f[2]); }
  return { q: Int32Array.from(all), d, r: 1, middle: place, sure: 0, split };
}
/** The cloth of runs, laid down: three numbers a cell. `half`: how deep the layer is (a share of the width, each way). */
function woven(room, run, { wide, place, turn = 0, tip = 0, w = 384, h = 216, half = 1 / 6, sharp = 1.6, most = 28, lens = 0.42, gap = 0 }) {
  const mark = room.mark(), F = () => new Float32Array(room.memory.buffer), dist = wide / 2 / lens, eye = P.eyeAt(place.map((v, c) => v - run.middle[c]), dist, turn, tip, lens), focal = w / 2 / lens;
  const at = room.take(run.count * 16), e = room.take(64), lit = room.take(w * h * 12), fade = room.take(1024); F().set(run.dots, at / 4); F().fill(0, lit / 4, lit / 4 + w * h * 3);
  F().set([...eye.at, ...eye.right, ...eye.down, ...eye.ahead, focal, dist * 0.2, dist - half * wide, 255 / (2 * half * wide)], e / 4); F().set(Float32Array.from({ length: 256 }, (_, i) => { const t = Math.abs((i / 255 - 0.5) * 2); return 1 - t ** 3; }), fade / 4);
  // (Even matter in the layer is 1.)
  const by = 1 / (1.5 * half * wide), LIST = gap > 0 ? 400000 : 0, stars = room.take(LIST * 16), held = room.take(16); new Int32Array(room.memory.buffer)[held / 4] = 0; let drawn = 0;
  for (const p of run.parts) { const m2 = room.mark(), beside = Z.besideOf(run.q.subarray(p.of * 3, (p.of + p.n) * 3)), b = room.take(beside.length * 4); new Int32Array(room.memory.buffer).set(beside, b / 4); const has = new Uint8Array(p.n), un = room.take(p.n); for (let i = 0; i < p.n; i += 1) for (const k of [0, 1, 2]) { const j = beside[i * 7 + (1 << k) - 1]; if (j >= 0) has[j] |= 1 << k; } new Uint8Array(room.memory.buffer).set(has, un); drawn += room.run.weave(at + p.at * 16, b, un, p.n, p.r, p.d ** 3 * by, e, w, h, lit, fade, most, sharp, gap > 0 ? (p.d / gap) ** 3 : 0, stars, LIST, held, p.at); room.back(m2); }
  const a = F().slice(lit / 4, lit / 4 + w * h * 3); const its = F().slice(stars / 4, stars / 4 + new Int32Array(room.memory.buffer)[held / 4] * 4); room.back(mark); return { w, h, a, drawn, stars: its };
}
/** `a` run together over `r` squares each way, three times. */
function soft(a, w, h, r) {
  let from = a; if (r < 1) return from; const n = 2 * r + 1, X = (x) => Math.max(0, Math.min(w - 1, x)), Y = (y) => Math.max(0, Math.min(h - 1, y));
  for (let pass = 0; pass < 3; pass += 1) { const mid = new Float32Array(w * h), to = new Float32Array(w * h); for (let y = 0; y < h; y += 1) { let s = 0; for (let i = -r; i <= r; i += 1) s += from[y * w + X(i)]; for (let x = 0; x < w; x += 1) { mid[y * w + x] = s / n; s += from[y * w + X(x + r + 1)] - from[y * w + X(x - r)]; } } for (let x = 0; x < w; x += 1) { let s = 0; for (let i = -r; i <= r; i += 1) s += mid[Y(i) * w + x]; for (let y = 0; y < h; y += 1) { to[y * w + x] = s / n; s += mid[Y(y + r + 1) * w + x] - mid[Y(y - r) * w + x]; } } from = to; }
  return from;
}
const DEEP = hex('royal-blue'), VIOLET = hex('orchid'), ROSE = hex('light-red'), GOLD = hex('daffodil'), AMBER = hex('tangerine'), PALE = hex('vellum'), GROUND = [3, 7, 5], BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const SCALE = [mix(DEEP, VIOLET, 0.4), mix(DEEP, VIOLET, 0.72), mix(VIOLET, ROSE, 0.18), mix(VIOLET, ROSE, 0.7), mix(ROSE, AMBER, 0.65), GOLD, PALE], along = (scale, t) => { const x = clamp(t) * (scale.length - 1), k = Math.min(scale.length - 2, Math.floor(x)); return mix(scale[k], scale[k + 1], x - k); };
/** The scale of light by depth, from and to in doublings of the even thickness; how much of the web's own light there is; how bright its galaxies are. Out of the originals. */
const SPAN = [null, [-2.5, 5.6], [-3, 5.7], [-3.7, 8.1], [-4.4, 8.6], [-5, 8.1]], GLOWS = [1, 1, 1, 1, 0.75, 0.42], SHINES = [0, 0, 0, 0, 0.55, 1.3], YOUNG = hex('light-blue');
/** The inks of the originals (`paint.cjs`, `woven`): light by the logarithm of the thickness from the thinnest cell to the thickest, a fine thread lifted out of what is about it, and the hot gas wide about the knots. */
function inked({ w, h, a, stars = [] }, file, { by = 4, tones = 20, low = 0.01, high = 0.9991, glow = 1, skirts = 1, off = 0.02, deep = 0, shine = 0 } = {}) {
  const n = w * h, mass = Float32Array.from({ length: n }, (_, i) => a[i * 3]), heat = Float32Array.from({ length: n }, (_, i) => (a[i * 3] > 0 ? Math.max(0, a[i * 3 + 1] / a[i * 3]) : 0)), order = Float32Array.from(mass).sort(), p = (q) => Math.log2(order[Math.floor(n * q)] + off), hs = Float32Array.from(heat).sort(), hot0 = Math.log2(hs[Math.floor(n * 0.997)] + 1e-12), cold = Math.log2(hs[n >> 2] + 1e-12), [thin, thick] = deep ? SPAN[deep] : [p(low), p(high)];
  const about = soft(mass, w, h, 2), gas = new Float32Array(n), ht = hs[Math.floor(n * 0.9995)]; for (const [least, most, reach] of [[0.015, 0.06, 0.0022], [0.06, 0.25, 0.0055], [0.25, 1e9, 0.013]]) { const s = soft(mass.map((m, i) => (heat[i] >= least * ht && heat[i] < most * ht ? m : 0)), w, h, Math.max(1, Math.round(reach * w))); for (let i = 0; i < n; i += 1) gas[i] += Math.max(0, s[i]); }
  const px = new Uint32Array(n);
  for (let i = 0; i < n; i += 1) {
    const own = Math.log2(mass[i] + off), t = clamp((own - thin) / (thick - thin)), fine = clamp((own - Math.log2(about[i] + off)) / 3.2), warm = clamp((Math.log2(heat[i] + 1e-12) - cold) / (hot0 - cold)), skirt = skirts * clamp(Math.log2(1 + gas[i] * 1.6) / 7);
    const ink = along(SCALE, 0.2 * warm + 0.9 * t ** 1.55), part = Math.min(1, 0.055 + 1.02 * t ** 1.6 + 0.3 * fine * (1 - t)), g = 0.78 * skirt ** 1.7 * (1 - 0.7 * part), all = Math.floor((1 - (1 - part) * (1 - g)) * glow * tones + BAYER[(((i / w) | 0) & 3) * 4 + (i % w & 3)]) / tones;
    const v = mix(GROUND, mix(ink, mix(mix(VIOLET, ROSE, 0.6), AMBER, 0.9 * skirt), g / Math.max(1e-6, g + part)), clamp(all)); px[i] = ((255 << 24) | (Math.round(v[2]) << 16) | (Math.round(v[1]) << 8) | Math.round(v[0])) >>> 0;
  }
  // (Each in one cell, added to what is there, in the ink of its age: few are great, very many faint. In a hollow they are young, in a rope half burnt.)
  if (shine > 0) for (let j = 0; j < stars.length; j += 4) { const i = (stars[j + 1] | 0) * w + (stars[j] | 0), luck = stars[j + 3], lit = clamp(0.1 * (luck + 1e-5) ** -0.8 * shine * (1 - Math.abs(2 * stars[j + 2] - 1) ** 3)), dice = (luck * 7919) % 1, old = clamp(0.1 + 0.42 * clamp((Math.log2(about[i] + 0.02) + 1) / 5) + 0.3 * (dice - 0.5)), ink = old < 0.35 ? mix(YOUNG, PALE, old / 0.35) : old < 0.7 ? mix(PALE, AMBER, (old - 0.35) / 0.35) : mix(AMBER, ROSE, (old - 0.7) / 0.3); let v = 255 << 24; for (let c = 0; c < 3; c += 1) { const was = (px[i] >>> (8 * c)) & 255; v |= Math.max(0, Math.min(255, Math.round(was + (ink[c] - 0.4 * was) * lit))) << (8 * c); } px[i] = v >>> 0; }
  if (file) png(file, px, w, h, by); return { px, says: `mass ${[0.01, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99, 0.9991].map((q) => order[Math.floor(n * q)].toPrecision(2)).join(' ')}` };
}
module.exports = { ...K, N: K.lib('cyclical/web-net.ts'), dealt, woven, soft, inked, mix, clamp, along, SPAN, GLOWS, SHINES, SCALE, GROUND, BAYER };
