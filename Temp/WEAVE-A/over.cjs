// OVER AND UNDER: slices read from the front to the back, and inked as the originals were (HOW-THE-FALL-WAS-MADE.md).
"use strict";
const THIN = [0, -2.5, -3.0, -3.7, -4.4, -5.0], THICK = [0, 5.6, 5.7, 8.1, 8.6, 8.1], DIM = [1, 1, 1, 1, 0.75, 0.42], SHINE = [0, 0, 0, 0, 0.55, 1.3];
const SCALE = [[88, 65, 168], [136, 69, 169], [191, 76, 161], [232, 86, 136], [255, 128, 110], [255, 240, 0], [250, 248, 242]], GROUND = [3, 7, 5];
const [VIOLET, ROSE, AMBER, PALE, BLUE] = [[177, 73, 170], [255, 92, 122], [255, 147, 104], [250, 248, 242], [126, 166, 255]];
/** Straight between two depths. */
const run = (list, d) => { const k = Math.min(list.length - 2, Math.floor(d)); return list[k] + (list[k + 1] - list[k]) * (d - k); };
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), mixed = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const along = (t) => { const at = clamp(t) * 6, i = Math.min(5, at | 0); return mixed(SCALE[i], SCALE[i + 1], at - i); };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
function soft(a, w, h, r) { let g = a; if (r < 1) return Float32Array.from(a); for (let n = 0; n < 3; n++) for (const flat of [true, false]) { const o = new Float32Array(g.length), L = flat ? w : h, M = flat ? h : w, by = 1 / (2 * r + 1); for (let m = 0; m < M; m++) { const at = (i) => { const q = i < 0 ? 0 : i >= L ? L - 1 : i; return flat ? m * w + q : q * w + m; }; let s = 0; for (let i = -r; i <= r; i++) s += g[at(i)]; for (let i = 0; i < L; i++) { o[at(i)] = s * by; s += g[at(i + r + 1)] - g[at(i - r)]; } } g = o; } return g; }
/**
 * What one sees of each cell. `glow`: a gas's light goes by its thickness squared (two must meet to shine), so by the root of it one thread alone is as bright as its matter, thirty behind one another only as five; 1: the plain sum.
 * `takes`: how much light a slice of the thickness `of` takes from what is behind it. `sheath`: the gas about a thread takes light too, so far round it (cells): that is what parts one thread from the next.
 */
function seen({ w, h, bins, vol }, { glow = 2, takes = 0, of = 8, more = 1, sheath = 0, from = 0, to = 1 } = {}) {
  const cells = w * h, mass = new Float32Array(cells), heat = new Float32Array(cells), left = new Float32Array(cells * bins), a = Math.floor(from * bins), b = Math.ceil(to * bins); let T = new Float32Array(cells).fill(1); const slab = new Float32Array(cells);
  for (let z = a; z < b; z++) {
    for (let i = 0, k = z * 2; i < cells; i++, k += bins * 2) { const m = vol[k], t = T[i]; left[i * bins + z] = t; slab[i] = m; if (m <= 0) continue; const l = t * (glow === 1 ? m : m ** glow); mass[i] += l; heat[i] += (l * vol[k + 1]) / m; }
    if (takes > 0) { const g = sheath > 0 ? soft(slab, w, h, sheath) : slab; for (let i = 0; i < cells; i++) { const m = g[i]; if (m > 0) T[i] *= Math.exp(-takes * (more === 1 ? m / of : (m / of) ** more)); } }
  }
  for (let i = 0; i < cells; i++) if (mass[i] > 0) { heat[i] = Math.max(0, heat[i] / mass[i]); if (glow !== 1) mass[i] = mass[i] ** (1 / glow); }
  return { w, h, mass, heat, left };
}
const at = (list, k) => { const s = Float32Array.from(list).sort(); return k.map((q) => s[Math.min(s.length - 1, Math.floor(q * s.length))]); };
/** A picture's matter and heat inked as the originals were. */
const ink = (depth, p, how = {}) => paint(depth, { gal: [], bins: 1 }, how, { ...p, left: new Float32Array(p.w * p.h).fill(1) });
function paint(depth, slices, how = {}, was = null) {
  const { w, h, mass, heat, left } = was ?? seen(slices, how), cells = w * h, thin = how.thin ?? run(THIN, depth), thick = how.thick ?? run(THICK, depth), px = new Float32Array(cells * 3), by = how.by ?? 1; for (let i = 0; i < cells; i++) mass[i] *= by;
  const dim = run(DIM, depth), shine = depth < 3 ? 0 : run(SHINE, depth), about = soft(mass, w, h, 1), [cold, hot, tops] = how.heats ?? at(heat, [0.25, 0.997, 0.9995]).map((v) => Math.log2(v + 1e-12)), top = 2 ** tops, gas = new Float32Array(cells);
  for (const [a, b, r] of [[0.015, 0.06, 0.0022], [0.06, 0.25, 0.0055], [0.25, 1e9, 0.013]]) { const part = soft(mass.map((m, i) => (heat[i] >= a * top && heat[i] < b * top ? m : 0)), w, h, Math.round(r * w)); for (let i = 0; i < cells; i++) gas[i] += part[i]; }
  for (let i = 0; i < cells; i++) {
    const own = Math.log2(mass[i] + 0.02), t = clamp((own - thin) / (thick - thin)), fine = clamp((own - Math.log2(about[i] + 0.02)) / 3.2), warm = clamp((Math.log2(heat[i] + 1e-12) - cold) / (hot - cold)), skirt = clamp(Math.log2(1 + 1.6 * gas[i]) / 7);
    const ink = along(0.2 * warm + 0.9 * t ** 1.55), part = Math.min(1, 0.055 + 1.02 * t ** 1.6 + (how.fine ?? 0.3) * fine * (1 - t)), glow = (how.skirt ?? 0.78) * skirt ** 1.7 * (1 - 0.7 * part);
    let all = (1 - (1 - part) * (1 - glow)) * dim; const x = i % w, y = (i / w) | 0; all = Math.floor(all * 20 + BAYER[(y & 3) * 4 + (x & 3)]) / 20;
    const c = mixed(GROUND, mixed(ink, mixed(mixed(VIOLET, ROSE, 0.6), AMBER, 0.9 * skirt), glow / Math.max(1e-6, glow + part)), clamp(all)); px[i * 3] = c[0]; px[i * 3 + 1] = c[1]; px[i * 3 + 2] = c[2];
  }
  if (shine > 0) for (let j = 0; j < slices.gal.length; j += 5) { const i = slices.gal[j], T = (how.hide ?? 0) > 0 ? left[i * slices.bins + slices.gal[j + 1]] ** how.hide : 1, lit = clamp(0.1 * (slices.gal[j + 2] + 1e-5) ** -0.8 * shine) * T * slices.gal[j + 4]; if (lit < 0.004) continue; const old = 1 - clamp((how.burns ?? (depth <= 4 ? 0.45 : 0.45 + 0.21 * (depth - 4))) * (0.4 + 1.2 * slices.gal[j + 3]) / 0.9), ink = old < 0.35 ? mixed(BLUE, PALE, old / 0.35) : old < 0.7 ? mixed(PALE, AMBER, (old - 0.35) / 0.35) : mixed(AMBER, ROSE, (old - 0.7) / 0.3); for (let c = 0; c < 3; c++) px[i * 3 + c] = Math.min(255, px[i * 3 + c] + (ink[c] - 0.4 * px[i * 3 + c]) * lit); }
  return { w, h, d: Buffer.from(Uint8Array.from(px, Math.round)), mass, heats: { cold, hot, top: tops } };
}
module.exports = { seen, ink, paint, soft, at };
