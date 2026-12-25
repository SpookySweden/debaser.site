/*
 * A GALAXY'S SUNS FROM WITHIN, each one cell, each at one place for good (a bench). Space is laid out in boxes of six sizes, each half the last; a box always holds the same suns, dealt from its own number. In the great boxes lie the few bright
 * suns, seen from afar; in the small ones the many faint ones, seen only from near by. So there are as many round one wherever one stands, they crowd where the galaxy's light is, and none appears at once: each comes up from nothing.
 * Dust in the way takes them out, with an edge.
 */
'use strict';
const LEVELS = [0.32, 0.16, 0.08, 0.04, 0.02, 0.01], SEES = 7, TALL = 0.16, OLD = 0.045, YOUNG = 0.016;
const hash = (a, b, c, d) => { let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b) ^ Math.imul(c, 0xc2b2ae35) ^ Math.imul(d, 0x27d4eb2f); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const stat = { asked: 0, drawn: 0, ms: [] };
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
      const I = Math.min(side - 1, Math.max(0, ((mx / box + 0.5) * side) | 0)), J = Math.min(side - 1, Math.max(0, ((mz / box + 0.5) * side) | 0)), q = (J * side + I) * maps, dOld = map[q] + 0.35 * map[q + 1], dYoung = map[q + 2] * young, r2 = mx * mx + mz * mz, crowd = o.heart * Math.exp(-Math.sqrt(r2) / 0.085);
      for (let b = b0; b <= b1; b += 1) {
        const my = flat ? 0 : (b + 0.5) * s, dx = mx - ox, dy = my - oy, dz = mz - oz, d = Math.sqrt(dx * dx + dy * dy + dz * dz), up = flat ? 0.2 : 0; if (d - round - up > far) continue; if (d > round * 2.2 + up && dx * fx + dy * fy + dz * fz < d * cosIn - (round + up)) continue;
        const h1 = flat ? 1 : Math.exp(-Math.abs(my) / OLD), h2 = flat ? 1 : Math.exp(-Math.abs(my) / YOUNG), hb = flat ? 1 : Math.exp(-Math.abs(my) / 0.06), much = o.many * (o.old * dOld * h1 + crowd * hb), blue = o.many * o.blue * dYoung * h2, all = Math.min(400, much + blue); if (all < 0.03) continue;
        const first = hash(a + 4096, b + 512, c + 4096, seed + l), n = Math.floor(all + (first & 1023) / 1024);
        for (let k = 0; k < n; k += 1) {
          const g = hash(first & 0xffffff, k, l, 77), g2 = hash(g & 0xffffff, k, 5, 13), u = (g & 1023) / 1024, v = ((g >>> 10) & 1023) / 1024, t = ((g >>> 20) & 1023) / 1024; asked += 1; const isBlue = ((g2 >>> 4) & 1023) / 1024 * all < blue;
          const X = (a + u) * s, Z = (c + v) * s, Y = flat ? (t < 0.5 ? 1 : -1) * -Math.log(1 - 0.985 * Math.abs(2 * t - 1)) * (isBlue ? YOUNG : OLD) : (b + t) * s, x = X - ox, y = Y - oy, z = Z - oz, z1 = x * fx + y * fy + z * fz; if (z1 < 0.004) continue;
          const sx = hw + ((x * rx + y * ry + z * rz) * focal) / z1, sy = hh - ((x * ux + y * uy + z * uz) * focal) / z1; if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue; const dd = Math.sqrt(x * x + y * y + z * z); if (dd >= far) continue;
          const luck = ((g2 >>> 14) & 1023) / 1024, out = 1 - dd / far; let m = o.bright * (o.least + (1 - o.least) * luck ** o.few) * Math.min(1.7, (3 * s) / dd) * out * Math.min(1, dd / 0.012);
          if (m < 0.03) continue; const tau = before(upto, W, H, sx / by - 0.5, sy / by - 0.5, dd); m *= 1 - smooth(o.edge[0], o.edge[1], tau); if (m < 0.03) continue;
          const list = isBlue ? inks.young : inks.old, ink = list[(g2 & 15) % list.length], put = (X2, Y2, p) => { if (X2 < 0 || Y2 < 0 || X2 >= w || Y2 >= h) return; const at = Y2 * w + X2, was = px[at]; px[at] = (0xff000000 | (Math.max((was >>> 16) & 255, Math.min(255, ink[2] * p)) << 16) | (Math.max((was >>> 8) & 255, Math.min(255, ink[1] * p)) << 8) | Math.max(was & 255, Math.min(255, ink[0] * p))) >>> 0; };
          put(sx | 0, sy | 0, Math.min(1, m)); drawn += 1; if (m > 1.05) for (const [e, f] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put((sx | 0) + e, (sy | 0) + f, 0.42 * (m - 0.6));
        }
      }
    }
  }
  stat.asked = asked; stat.drawn = drawn; stat.ms.push(performance.now() - t0);
}
/** Dust with an edge: where a line has more than so much of it, what lies there goes toward black; between lines evenly, so the edge is as sharp as a cell. */
function edgeOf(px, w, h, { upto: sky, W, H, by }, ground, [from, to], most) {
  for (let y = 0; y < h; y += 1) { const v = Math.max(0, Math.min(H - 1.001, (y + 0.5) / by - 0.5)), j = v | 0, b = v - j; for (let x = 0; x < w; x += 1) { const u = Math.max(0, Math.min(W - 1.001, (x + 0.5) / by - 0.5)), i = u | 0, a = u - i, p = (j * W + i) * 4 + 2, q = p + W * 4, t = (sky[p] * (1 - a) + sky[p + 4] * a) * (1 - b) + (sky[q] * (1 - a) + sky[q + 4] * a) * b, m = 1 - most * smooth(from, to, t); if (m > 0.999) continue; const n = y * w + x, c = px[n] || ground; px[n] = (0xff000000 | (Math.round(((c >>> 16) & 255) * m + ((ground >>> 16) & 255) * (1 - m)) << 16) | (Math.round(((c >>> 8) & 255) * m + ((ground >>> 8) & 255) * (1 - m)) << 8) | Math.round((c & 255) * m + (ground & 255) * (1 - m))) >>> 0; } }
}
module.exports = { drawStars, edgeOf, stat };
