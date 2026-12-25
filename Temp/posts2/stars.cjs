/*
 * A GALAXY'S SUNS FROM WITHIN, each one cell, each at one place for good (a bench). Space is laid out in boxes of six sizes, each half the last; a box always holds the same suns, dealt from its own number. In the great boxes lie the few bright
 * suns, seen from afar; in the small ones the many faint ones, seen only from near by. So there are as many round one wherever one stands, they crowd where the galaxy's light is, and none appears at once: each comes up from nothing.
 * Dust in the way takes them out, with an edge.
 */
'use strict';
const LEVELS = [0.32, 0.16, 0.08, 0.04, 0.02, 0.01], SEES = 7, TALL = 0.16, OLD = 0.045, YOUNG = 0.016;
const hash = (a, b, c, d) => { let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b) ^ Math.imul(c, 0xc2b2ae35) ^ Math.imul(d, 0x27d4eb2f); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const stat = { asked: 0, drawn: 0, ms: [], rags: [] };
const crowds = new Map();
function crowdOf(seed, many, tight = 0.075) { const key = `${seed}|${many}|${tight}`; if (!crowds.has(key)) { const out = new Float32Array(many * 5); for (let n = 0; n < many; n += 1) { const a = hash(seed, n, 1, 3), b = hash(seed, n, 2, 5), c = hash(seed, n, 3, 7), r = -Math.log(1 - 0.985 * ((a >>> 8) / 16777216)) * tight, th = ((b >>> 8) / 16777216) * 6.28318, u = ((c >>> 8) / 16777216) * 2 - 1, q = Math.sqrt(1 - u * u); out.set([r * q * Math.cos(th), r * u * 0.62, r * q * Math.sin(th), (a & 255) / 255, b & 255], n * 5); } crowds.set(key, out); } return crowds.get(key); }
/** How much dust lies before a place `d` off, in a line's way: evenly between lines and between the four distances. */
const UP = [0, 0.07, 0.2, 0.5, 1.2];
function before(upto, W, H, u, v, d) { u = Math.max(0, Math.min(W - 1.001, u)); v = Math.max(0, Math.min(H - 1.001, v)); const i = u | 0, j = v | 0, a = u - i, b = v - j, p = (j * W + i) * 4, q = p + W * 4, k = d < 0.07 ? 0 : d < 0.2 ? 1 : d < 0.5 ? 2 : 3, t = Math.min(1, (d - UP[k]) / (UP[k + 1] - UP[k])), at = (n) => (n < 0 ? 0 : (upto[p + n] * (1 - a) + upto[p + 4 + n] * a) * (1 - b) + (upto[q + n] * (1 - a) + upto[q + 4 + n] * a) * b); const lo = at(k - 1); return lo + (at(k) - lo) * t; }
/** `map`: HEARTH's five numbers a place (old suns, a while old, young, births, gas), `box` wide, `side` places. `sky`: four numbers a line of sight, the last one its dust. `inks`: { old: [...], young: [...] } as [r, g, b]. */
function drawStars(px, w, h, cam, unit, { map, side, box, maps, seed, young }, { upto, W, H, by }, inks, o) {
  const t0 = performance.now(), ox = cam.x / unit, oy = cam.y / unit, oz = cam.z / unit, { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = cam, hw = w / 2, hh = h / 2, edge = Math.hypot(hw, hh) / focal, cosIn = 1 / Math.hypot(1, edge); let asked = 0, drawn = 0;
  for (let l = 0; l < LEVELS.length; l += 1) {
    const s = LEVELS[l], far = SEES * s, flat = s >= 0.08, a0 = Math.floor((ox - far) / s), a1 = Math.floor((ox + far) / s), c0 = Math.floor((oz - far) / s), c1 = Math.floor((oz + far) / s), b0 = flat ? 0 : Math.max(Math.floor(-TALL / s), Math.floor((oy - far) / s)), b1 = flat ? 0 : Math.min(Math.floor(TALL / s), Math.floor((oy + far) / s)), round = s * 0.9;
    for (let c = c0; c <= c1; c += 1) for (let a = a0; a <= a1; a += 1) {
      const mx = (a + 0.5) * s, mz = (c + 0.5) * s; if (mx * mx + mz * mz > 1.25) continue;
      const I = Math.min(side - 1, Math.max(0, ((mx / box + 0.5) * side) | 0)), J = Math.min(side - 1, Math.max(0, ((mz / box + 0.5) * side) | 0)), q = (J * side + I) * maps, clump = o.clump ? o.clump(mx, mz) : 1, dOld = (map[q] + (o.arms ?? 0.35) * map[q + 1]) * clump, dYoung = map[q + 2] * young * clump, r2 = mx * mx + mz * mz, crowd = 0;
      for (let b = b0; b <= b1; b += 1) {
        const my = flat ? 0 : (b + 0.5) * s, dx = mx - ox, dy = my - oy, dz = mz - oz, d = Math.sqrt(dx * dx + dy * dy + dz * dz), up = flat ? 0.2 : 0; if (d - round - up > far) continue; if (d > round * 2.2 + up && dx * fx + dy * fy + dz * fz < d * cosIn - (round + up)) continue;
        const h1 = flat ? 1 : Math.exp(-Math.abs(my) / OLD), h2 = flat ? 1 : Math.exp(-Math.abs(my) / YOUNG), hb = flat ? 1 : Math.exp(-Math.abs(my) / 0.06), much = o.many * (o.old * dOld * h1 + crowd * hb), blue = o.many * o.blue * dYoung * h2, all = Math.min(400, (much + blue) * o.level[l]); if (all < 0.03) continue;
        const first = hash(a + 4096, b + 512, c + 4096, seed + l), n = Math.floor(all + (first & 1023) / 1024);
        for (let k = 0; k < n; k += 1) {
          const g = hash(first & 0xffffff, k, l, 77), g2 = hash(g & 0xffffff, k, 5, 13), u = (g & 1023) / 1024, v = ((g >>> 10) & 1023) / 1024, t = ((g >>> 20) & 1023) / 1024; asked += 1; const isBlue = ((g2 >>> 4) & 1023) / 1024 * (much + blue) < blue;
          const knot = isBlue && o.knots > 0 && s <= 0.16, hk = knot ? hash(first & 0xffffff, 991, l, 3) : 0, near3 = (x, m) => { const p = 2 * x - 1; return m + 0.5 * o.knots * p * p * p; }, U = knot ? near3(u, 0.2 + 0.6 * ((hk & 1023) / 1024)) : u, V = knot ? near3(v, 0.2 + 0.6 * (((hk >>> 10) & 1023) / 1024)) : v;
          const X = (a + U) * s, Z = (c + V) * s, Y = flat ? (t < 0.5 ? 1 : -1) * -Math.log(1 - 0.985 * Math.abs(2 * t - 1)) * (isBlue ? YOUNG : OLD) : (b + t) * s, x = X - ox, y = Y - oy, z = Z - oz, z1 = x * fx + y * fy + z * fz; if (z1 < 0.004) continue;
          const sx = hw + ((x * rx + y * ry + z * rz) * focal) / z1, sy = hh - ((x * ux + y * uy + z * uz) * focal) / z1; if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue; const dd = Math.sqrt(x * x + y * y + z * z); if (dd >= far) continue;
          const luck = ((g2 >>> 14) & 1023) / 1024, out = 1 - dd / far; let m = o.bright * (o.least + (1 - o.least) * luck ** o.few) * Math.min(1.7, (3 * s) / dd) * out * Math.min(1, dd / 0.012);
          if (o.veiled) m *= o.veiled(sx, sy, dd); if (m < 0.03) continue; const tau = before(upto, W, H, sx / by - 0.5, sy / by - 0.5, dd); m *= 1 - smooth(o.edge[0], o.edge[1], tau); if (m < 0.03) continue;
          const list = isBlue ? inks.young : inks.old, ink = list[(g2 & 15) % list.length], put = (X2, Y2, p) => { if (X2 < 0 || Y2 < 0 || X2 >= w || Y2 >= h) return; const at = Y2 * w + X2, was = px[at]; px[at] = (0xff000000 | (Math.max((was >>> 16) & 255, Math.min(255, ink[2] * p)) << 16) | (Math.max((was >>> 8) & 255, Math.min(255, ink[1] * p)) << 8) | Math.max(was & 255, Math.min(255, ink[0] * p))) >>> 0; };
          if (o.list) { o.list.dots.push([sx, sy, dd, ink[0], ink[1], ink[2], Math.min(1, m)]); drawn += 1; continue; }
          put(sx | 0, sy | 0, Math.min(1, m)); drawn += 1; if (m > 1.05) for (const [e, f] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put((sx | 0) + e, (sy | 0) + f, 0.42 * (m - 0.6));
        }
      }
    }
  }
  // The heart's own crowd: so many suns for good, thickest at its middle.
  const list0 = crowdOf(seed, o.heart, o.tight), put0 = (X2, Y2, p, ink) => { if (X2 < 0 || Y2 < 0 || X2 >= w || Y2 >= h) return; const at = Y2 * w + X2, was = px[at]; px[at] = (0xff000000 | (Math.max((was >>> 16) & 255, Math.min(255, ink[2] * p)) << 16) | (Math.max((was >>> 8) & 255, Math.min(255, ink[1] * p)) << 8) | Math.max(was & 255, Math.min(255, ink[0] * p))) >>> 0; };
  for (let n = 0; n < list0.length; n += 5) { const x = list0[n] - ox, y = list0[n + 1] - oy, z = list0[n + 2] - oz, z1 = x * fx + y * fy + z * fz; asked += 1; if (z1 < 0.01) continue; const sx = hw + ((x * rx + y * ry + z * rz) * focal) / z1, sy = hh - ((x * ux + y * uy + z * uz) * focal) / z1; if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue; const dd = Math.sqrt(x * x + y * y + z * z), tau = before(upto, W, H, sx / by - 0.5, sy / by - 0.5, dd), m = o.bright * (0.22 + 0.78 * list0[n + 3] ** 3) * Math.min(1.5, 0.75 / dd) * (1 - smooth(o.edge[0], o.edge[1], tau)); if (m < 0.03) continue; const ink0 = inks.old[list0[n + 4] % inks.old.length]; if (o.list) o.list.dots.push([sx, sy, dd, ink0[0], ink0[1], ink0[2], Math.min(1, m)]); else put0(sx | 0, sy | 0, Math.min(1, m), ink0); drawn += 1; }
  stat.asked = asked; stat.drawn = drawn; stat.ms.push(performance.now() - t0);
}
/** Dust with an edge: where a line has more than so much of it, what lies there goes toward black; between lines evenly, so the edge is as sharp as a cell. */
function foldAt(F, x, y, z) { const n = 96, at = (a, b, c) => F[((((c % n) + n) % n) * n + (((b % n) + n) % n)) * n + (((a % n) + n) % n)], X = x * n, Y = y * n, Z = z * n, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z), u = X - i, v = Y - j, w = Z - k, m = (p, q, s) => p + (q - p) * s; return m(m(m(at(i, j, k), at(i + 1, j, k), u), m(at(i, j + 1, k), at(i + 1, j + 1, k), u), v), m(m(at(i, j, k + 1), at(i + 1, j, k + 1), u), m(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), u), v), w) / 255; }
/**
 * The rags of the gas and the dust, at four depths: each depth has two surfaces that stand still in space, the one before it and the one behind; as one comes nearer the one goes and the next comes, evenly. What is painted on them never changes: it
 * grows and slides by. Asked once for four cells and laid evenly between; the edge is cut from that cell by cell, so it is as sharp as a cell. `facing`: which way the surfaces look.
 */
const AT = [0.05, 0.14, 0.36, 0.9], GAP = 0.7, SIZE = [15, 6.5, 3, 1.5];
let HALF = null, facing = null;
const flatAt = (F, u, v, slice) => { const n = 96, X = u * n, Y = v * n, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, i0 = ((i % n) + n) % n, i1 = (i0 + 1) % n, j0 = ((j % n) + n) % n, j1 = (j0 + 1) % n, S = slice * n * n, p = F[S + j0 * n + i0], q = F[S + j0 * n + i1], r = F[S + j1 * n + i0], s = F[S + j1 * n + i1]; return (p + (q - p) * a + (r + (s - r) * a - p - (q - p) * a) * b) / 255; };
function edgeOf(px, w, h, { upto: sky, W, H, by }, ground, [from, to], most, cam, unit, F, rags, { wide = 1, ragsBy = [1, 1, 1, 1], gaps = GAP, layers = null, tears = 2.8, down = 1, above = 0.6, glare = 1.2 } = {}) {
  const ox = cam.x / unit, oy = cam.y / unit, oz = cam.z / unit, one = 1 / cam.focal, t0 = performance.now(), hw = (w >> 1) + 2, hh = (h >> 1) + 2; let asks = 0; if (!HALF || HALF.w !== hw || HALF.h !== hh) HALF = { w: hw, h: hh, own: new Float32Array(hw * hh * 4), g: new Float32Array(hw * hh * 4) }; const { own: OWN, g: G } = HALF;
  if (facing === null) { const yaw = Math.round(Math.atan2(cam.fz, cam.fx) / (Math.PI / 4)) * (Math.PI / 4); facing = [Math.cos(yaw), Math.sin(yaw)]; } const [nx, nz] = facing, eN = ox * nx + oz * nz, eU = -ox * nz + oz * nx;
  const set = AT.map((D, k) => { const gap = D * gaps, s = (eN + D) / gap + 4096, m = Math.floor(s), f = smooth(0, 1, s - m); return [0, 1].map((q) => ({ off: (m + q - 4096) * gap - eN, w: q ? f : 1 - f, slice: hash(m + q, k, 3, 9) % 96, shift: (hash(m + q, k, 5, 1) & 255) / 255, size: SIZE[k] * wide })); }), back = set.map((s) => 1 / Math.hypot(s[0].w, s[1].w));
  for (let y = 0; y < hh; y += 1) { const cy = y * 2, v = Math.max(0, Math.min(H - 1.001, (cy + 0.5) / by - 0.5)), j = v | 0, b = v - j, B = (h / 2 - cy - 0.5) * one; for (let x = 0; x < hw; x += 1) {
    const cx = x * 2, u = Math.max(0, Math.min(W - 1.001, (cx + 0.5) / by - 0.5)), i = u | 0, a = u - i, p = (j * W + i) * 4, q = p + W * 4, at = (y * hw + x) * 4, A = (cx + 0.5 - w / 2) * one, X = cam.fx + A * cam.rx + B * cam.ux, Y = cam.fy + A * cam.ry + B * cam.uy, Z = cam.fz + A * cam.rz + B * cam.uz, dn = Math.max(0.15, X * nx + Z * nz), du = -X * nz + Z * nx; let was = 0;
    for (let k = 0; k < 4; k += 1) { const up = (sky[p + k] * (1 - a) + sky[p + 4 + k] * a) * (1 - b) + (sky[q + k] * (1 - a) + sky[q + 4 + k] * a) * b, o = up - was; was = up; OWN[at + k] = o; if (o < 0.03 || was - o > 3.5) { G[at + k] = 0.55; continue; }
      let g = 0; for (const s of set[k]) { if (s.w < 0.02) continue; const far = s.off / dn, U = eU + far * du, V = oy + far * Y, g1 = flatAt(F, U * s.size + s.shift, V * s.size * 1.7, s.slice), g2 = flatAt(F, U * s.size * 3 + g1 * 0.5 + s.shift, V * s.size * 4.6 - g1 * 0.4, (s.slice + 31) % 96); g += s.w * (0.6 * g1 + 0.4 * g2 - 0.5); asks += 2; } G[at + k] = 0.5 + g * back[k]; } } }
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const hx = x >> 1, hy = y >> 1, a = (x & 1) * 0.5, b = (y & 1) * 0.5, p = (hy * hw + hx) * 4, q = p + hw * 4; let thick = 0, gone = 0, light = 0, all = 0, keep = 1;
    for (let k = 0; k < 4; k += 1) { const o = (OWN[p + k] * (1 - a) + OWN[p + 4 + k] * a) * (1 - b) + (OWN[q + k] * (1 - a) + OWN[q + 4 + k] * a) * b; all += o; if (o < 0.03) continue; const g = (G[p + k] * (1 - a) + G[p + 4 + k] * a) * (1 - b) + (G[q + k] * (1 - a) + G[q + 4 + k] * a) * b, r = g / 0.5; const own = o * Math.max(0, 1 + rags * ragsBy[k] * (g - 0.5) * tears); thick += own; if (layers) keep *= 1 - layers.most[k] * smooth(layers.edge[0], layers.edge[1], own); light += ragsBy[k] * Math.min(1, o * 1.5) * Math.exp(-gone) * (Math.min(1.9, r * r * r) - 1); gone += o; }
    if (all < 0.08) continue; const m = (layers ? 1 - most * (down * (1 - keep) + (1 - down) * above * smooth(from, to, thick)) : 1 - most * smooth(from, to, thick)) * Math.max(0.1, 1 + rags * Math.max(-0.95, Math.min(glare, light))); if (Math.abs(m - 1) < 0.004) continue;
    const n = y * w + x, c = px[n] || ground, to8 = (s) => Math.max(0, Math.min(255, Math.round(((c >>> s) & 255) * m + ((ground >>> s) & 255) * (1 - m)))); px[n] = (0xff000000 | (to8(16) << 16) | (to8(8) << 8) | to8(0)) >>> 0; }
  stat.rags.push([performance.now() - t0, asks]);
}
module.exports = { drawStars, edgeOf, stat };
