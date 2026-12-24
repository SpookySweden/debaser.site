/* THE LOOKS: eight ways to colour the same light (`light.cjs`), in the site's dyes and dots. Each gives a dot its colour; what is a sun of its own is put on after. */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { REPO, random } = require('../THE-VIEW/load.cjs');
const css = fs.readFileSync(path.join(REPO, 'app', 'theme', 'tokens.css'), 'utf8');
const dye = (name) => { const m = new RegExp(`--dye-${name}:\\s*#([0-9a-fA-F]{6})`).exec(css)[1]; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16) / 255); };
const GROUND = [3 / 255, 7 / 255, 5 / 255], BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const along = (scale, t) => { const at = clamp(t) * (scale.length - 1), i = Math.min(scale.length - 2, Math.floor(at)); return mix(scale[i], scale[i + 1], at - i); };
/** Many lights together: each `[dye, how much]`; drawn in as an eye does, so that the faint still shows and the bright keeps its colour. */
const sum = (list, gain, bright = 1) => { const c = [0, 0, 0]; for (const [d, m] of list) for (let k = 0; k < 3; k += 1) c[k] += d[k] * m; const i = (c[0] * 0.35 + c[1] * 0.45 + c[2] * 0.2) || 1e-9, s = (Math.asinh(i * gain) / Math.asinh(12 * gain) / i) * bright; return c.map((v) => v * s); };
const D = Object.fromEntries(['royal-blue', 'daffodil', 'brilliant-pink', 'rose', 'white', 'carnation', 'salmon', 'coral', 'tangerine', 'orchid', 'ash', 'deep-red', 'light-red', 'light-blue', 'vellum', 'moon-ink', 'peach', 'nectar', 'apricot', 'burnt-orange', 'rust', 'amber', 'gold', 'butter', 'cyan', 'nigrosine', 'observatory-line', 'observatory-quiet', 'mint', 'lilac-white', 'cream'].map((n) => [n.replace(/-(\w)/g, (_, c) => c.toUpperCase()), dye(n)]));
const violet = mix(D.royalBlue, D.orchid, 0.62), deep = mix(D.royalBlue, D.orchid, 0.25);
/** The hair at a dot, about none: -1 to 1. */
const strand = (s, i) => clamp((s.hair[i] - 0.045) / 0.075) * 2 - 1;

const BLUE = mix(D.royalBlue, D.lightBlue, 0.8), PALE = mix(D.butter, D.vellum, 0.6), BIRTH = mix(D.rose, D.lightRed, 0.55), warm = (s, i) => [[OLD.ink, s.old[i]], [mix(D.gold, PALE, clamp((s.bulge[i] - 4) / 14)), s.bulge[i]]], OLD = { ink: D.apricot }, birth = (s, i) => s.spark[i] ** 1.7;

const LOOKS = {
  // Light in layers, as a deep photograph has it.
  photograph: { name: 'PHOTOGRAPH', of: (s, i) => sum([[OLD.ink, 0.42 * s.old[i]], [mix(D.butter, D.vellum, clamp((s.bulge[i] - 3) / 12)), 0.85 * s.bulge[i]], [D.cream, 0.2 * s.mid[i]], [D.lightBlue, 0.6 * s.blue[i]], [BIRTH, 0.05 * birth(s, i)]], 1.0, 1.25), suns: 0.5, grains: 900 },
  // The same cloth as the fabric of the whole: the gas's own paths as hair, violet where it is thin and cold, gold where it burns.
  silk: { name: 'SILK', of: (s, i) => {
    const hair = strand(s, i), far = 1 / (1 + 0.12 * s.gas[i]), body = Math.log2(1 + (2.0 * s.gas[i] + 0.35 * s.blueRaw[i]) * far + 0.12 * s.oldRaw[i]) / 5, heart = clamp(Math.log2(1 + 1.6 * s.bulge[i]) / 4), t = clamp(body * (1 + 0.75 * hair) + heart * (0.9 + 0.12 * hair)), hot = clamp(Math.log2(1 + (1.2 * s.blueRaw[i] + 0.6 * s.sparkRaw[i]) * far + 1.1 * s.bulge[i]) / 6);
    const ink = along([deep, violet, mix(violet, D.lightRed, 0.45), mix(D.lightRed, D.tangerine, 0.5), D.gold, D.butter, D.vellum], 0.4 * t + 0.75 * hot), p = 0.02 * ease(0, 0.6, s.oldRaw[i]) + 1.15 * t ** 1.25 + 0.35 * hot * hot;
    return ink.map((v) => v * Math.min(1.05, p));
  }, suns: 0, grains: 0 },
  // Few inks and strong shapes.
  print: { name: 'PRINT', flat: true, of: (s, i, q) => {
    const lane = s.tau[i] > 1.15 + 0.5 * q, warm = s.old[i] * 0.9 + s.bulge[i];
    if (s.spark[i] > 5 + 5 * q) return D.vellum; if (s.blue[i] > 1.7 + 1.6 * q && !(lane && s.blue[i] < 4)) return D.lightBlue;
    if (warm > 9 + 7 * q) return D.vellum; if (warm > 3.6 + 1.6 * q && !lane) return D.daffodil; if (lane) return GROUND; if (warm > 1.25 + 0.7 * q) return D.lightRed; if (s.old[i] + 0.4 * s.blue[i] > 0.24 + 0.4 * q) return D.royalBlue; return GROUND;
  }, suns: 0, grains: 0 },
  // To travel by: the arms as swept mist, the great suns named, the roads between them.
  roads: { name: 'ROADS', of: (s, i) => sum([[D.royalBlue, 0.55 * s.oldRaw[i] + 0.55 * s.blueRaw[i] + 0.25 * s.gas[i]], [D.lightBlue, 0.06 * s.blueRaw[i]], [D.amber, 0.2 * s.bulge[i]]], 0.8, 0.6), suns: 2, grains: 0, roads: true },
  // How long ago the suns were born, and nothing else.
  years: { name: 'YEARS', of: (s, i) => { const y = 0.85 * s.blueRaw[i] + 0.35 * s.sparkRaw[i], m = 0.5 * s.mid[i], o = 1.1 * s.oldRaw[i] + 0.9 * s.bulge[i], all = y + m + o || 1e-6, t = (0 * o + 0.5 * m + 1 * y) / all; return along([mix(D.deepRed, D.lightRed, clamp(0.12 * o)), D.lightRed, D.tangerine, D.gold, D.vellum, D.lightBlue, D.cyan], t).map((v) => (v * Math.asinh(1.7 * all)) / Math.asinh(15)); }, suns: 0, grains: 0 },
  // Dark first: a cloud shows only where a sun lights it, and stands black before what is lit.
  lanterns: { name: 'LANTERNS', of: (s, i) => { const lit = Math.min(9, s.gas[i]) * s.blue[i]; return sum([[BIRTH, 0.03 * lit + 0.09 * birth(s, i)], [D.observatoryQuiet, 0.12 * s.blue[i] ** 1.5], [D.rust, 0.05 * s.old[i]], [D.apricot, 0.3 * s.bulge[i] ** 1.2]], 0.7, 1.3).map((v) => v * 1.05); }, suns: 0.7, grains: 200 },
  // No mist at all: suns, each a dot, as many as today and where the gas has put them.
  suns: { name: 'ONLY SUNS', of: () => [0, 0, 0], suns: 1, grains: 9500, bold: true },
  // The one I believe in: the truth of the photograph, the cloth's own colours, its hair in the dark gas, its fire where suns are born.
  hearth: { name: 'HEARTH', of: (s, i) => {
    // Before the lit gas the lanes stand black; between the arms the cold gas shows as the fabric's own violet hair; the heart and the births are the only fires.
    const hair = strand(s, i), black = 1 - 0.62 * clamp(s.tau[i] / 2.4), cold = Math.min(1.6, s.gas[i]) ** 0.75 * (0.8 + 0.75 * hair) * (0.55 + 0.45 * black);
    const heart = s.bulge[i], fire = birth(s, i);
    const c = sum([[mix(OLD.ink, D.lightRed, 0.35), 0.27 * s.old[i] * black], [heart < 2.5 ? mix(D.apricot, D.amber, clamp(heart / 2.5)) : mix(D.amber, PALE, clamp((heart - 2.5) / 9)), 1.1 * heart * (0.5 + 0.5 * black)], [BLUE, 0.5 * s.blue[i] * (0.45 + 0.55 * black)], [D.vellum, 0.1 * s.mid[i] * black + 0.035 * s.blue[i] ** 1.8], [BIRTH, 0.11 * fire], [D.vellum, 0.004 * fire ** 1.5]], 1.0, 1.36);
    return c.map((v, k) => v + (violet[k] * 0.62 + deep[k] * 0.2) * 0.42 * cold * (1 - clamp(v * 1.2)));
  }, suns: 0.8, grains: 700 },
};
/** Suns of no name, thick where the maps are thick: each has its place in the galaxy for good. */
function strew(g, m, many, near) {
  const rnd = random((g.seed ^ 0x77a1) | 0), M = m.M, kinds = [['old', 0.42, 0.04], ['mid', 0.2, 0.02], ['blue', 0.38, 0.011]], out = [];
  for (const [name, share, high] of kinds) {
    const a = m[name], add = new Float64Array(M * M); let s = 0; for (let i = 0; i < a.length; i += 1) { s += name === 'blue' ? a[i] ** 0.8 : a[i]; add[i] = s; }
    if (!(s > 0)) continue;
    for (let n = 0; n < many * share; n += 1) { const v = rnd() * s; let lo = 0, hi = add.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (add[mid] < v) lo = mid + 1; else hi = mid; } out.push({ x: ((lo % M) + rnd()) / M * m.box - m.box / 2, z: (Math.floor(lo / M) + rnd()) / M * m.box - m.box / 2, y: high * (rnd() + rnd() + rnd() - 1.5) * 1.2, kind: name, luck: rnd() }); }
  }
  return out;
}
const HEAT = [D.lightRed, D.tangerine, D.gold, D.vellum, D.lilacWhite, D.lightBlue];
/** One picture: `s` from `see`, in look `key`. `built`: the galaxy's own suns and roads. Gives cells for `png`. */
/** Near by one looks along the disc through all its suns: the eye closes, or the haze would drown the dark. */
function closed(s, how = 1) { const t = { ...s }, by = (a, f) => a.map((v) => v * (1 + (f - 1) * how)); t.old = by(s.old, 0.2); t.oldRaw = by(s.oldRaw, 0.25); t.mid = by(s.mid, 0.3); t.midRaw = t.mid; t.blue = by(s.blue, 0.72); t.blueRaw = by(s.blueRaw, 0.4); t.spark = by(s.spark, 0.64); t.gas = by(s.gas, 0.24); t.bulge = by(s.bulge, 1.15); return t; }
function paint(g, m, s0, key, built, { tones = 20, light = 1, near = false, eye = near ? 1 : 0, dots = 1, over = null, age = undefined, after = null, look = null } = {}) {
  OLD.ink = g.kind === 'dwarf' ? mix(D.lightBlue, D.cream, 0.55) : g.kind === 'giant' ? mix(D.apricot, D.lightRed, 0.35) : D.apricot;
  if (age !== undefined) OLD.ink = along([mix(D.lightBlue, D.cream, 0.5), D.cream, D.apricot, D.tangerine, mix(D.tangerine, D.lightRed, 0.6)], age);
  const s = eye > 0 && g.kind !== 'giant' && !(look ?? LOOKS[key]).flat ? closed(s0, eye) : s0;
  const L = look ?? LOOKS[key], { w, h } = s, rgb = new Float32Array(w * h * 3), px = new Uint32Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    const q = BAYER[(((i / w) | 0) & 3) * 4 + ((i % w) & 3)]; let c = L.of(s, i, q); if (eye > 0 && !L.flat) c = c.map((v) => v + (1.45 * v ** 1.5 - v) * eye);
    if (!L.flat) { c = c.map((v) => v * light); const p = Math.max(...c, 1e-6), over = Math.max(0, p - 1), ink = c.map((v) => v / p).map((v) => v + (1 - v) * clamp(over * 0.8)), part = Math.min(1, Math.floor(Math.min(1, p) * tones + q) / tones); c = mix(over ? [over[i] & 255, (over[i] >>> 8) & 255, (over[i] >>> 16) & 255].map((v) => (v / 255) * Math.exp(-0.7 * s.tau[i])) : GROUND, ink, part); }
    rgb.set(c, i * 3);
  }
  const put = (x, y, c, p) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 3; for (let k = 0; k < 3; k += 1) rgb[i + k] = Math.max(rgb[i + k], rgb[i + k] + (c[k] - rgb[i + k]) * clamp(p)); };
  const RU = g.kind === 'dwarf' ? require('./gas.cjs').unitOf('dwarf') : built.portrait.radius;
  if (L.grains) for (const v of strew(g, m, Math.round(L.grains + (Math.max(L.grains * 2, 6000) - L.grains) * eye))) { const at = s.at(v.x, v.y, v.z); if (!at || at.x < 0 || at.y < 0 || at.x >= w || at.y >= h) continue; const close = clamp(0.4 / at.d), p = (L.bold ? (v.luck > 0.985 ? 1 : v.luck > 0.85 ? 0.85 : v.luck > 0.5 ? 0.6 : 0.4) : 0.25 + 0.5 * v.luck ** 3) * s.through(v.x, v.y, v.z) * (1 + ((L.bold ? 0.6 : 0.2) + 1.3 * close - 1) * eye) * dots; const c = v.kind === 'old' ? mix(D.tangerine, D.butter, v.luck) : v.kind === 'mid' ? D.vellum : mix(D.lightBlue, D.lilacWhite, v.luck ** 2); put(at.x, at.y, c, p); if (L.bold && v.luck > 0.993) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(at.x + a, at.y + b, c, 0.4); }
  if (g.kind === 'giant' && dots > 0) { const q = built.portrait.grains, every = L.bold ? 4 : 14; for (let n = 0; n < q.n; n += every) { const at = s.at(q.x[n] / RU, q.y[n] / RU, q.z[n] / RU); if (at) put(at.x, at.y, along(HEAT, q.heat[n] / 255), L.flat || key === 'silk' ? 0 : [0.3, 0.45, 0.65, 0.95][q.light[n]]); } }
  const core = built.structure.chart, systems = built.systems;
  if (L.roads) {
    const line = (a, b, trunk) => { const p = s.at(a.x / RU, a.y / RU, a.z / RU), q = s.at(b.x / RU, b.y / RU, b.z / RU); if (!p || !q) return; const n = Math.ceil(Math.hypot(p.x - q.x, p.y - q.y)); if (n > 600) return; for (let k = 0; k <= n; k += 1) if (k % (trunk ? 2 : 4) === 0) put(p.x + ((q.x - p.x) * k) / n, p.y + ((q.y - p.y) * k) / n, trunk ? D.gold : D.observatoryQuiet, trunk ? 0.8 : 0.34); };
    for (let k = 0; k < core.a.length; k += 1) if (core.a[k] < core.core && core.b[k] < core.core && core.kind[k] !== 2) line(systems[core.a[k]], systems[core.b[k]], core.kind[k] === 0);
  }
  if (L.suns) systems.slice(0, core.core).forEach((v, n) => {
    const at = s.at(v.x / RU, v.y / RU, v.z / RU); if (Math.hypot(v.x, v.y, v.z) > 1.02 * RU || !at || at.x < 1 || at.y < 1 || at.x >= w - 1 || at.y >= h - 1) return;
    const great = L.roads ? core.tier[n] <= 1 : v.mass > 1.6 || n % 9 === 0, c = along(HEAT, v.heat), near = clamp(0.5 / at.d), p = (great ? 1 : 0.55) * (0.35 + 0.65 * s.through(v.x / RU, v.y / RU, v.z / RU)) * Math.min(1, 0.6 * L.suns + 0.4 * near) * dots; put(at.x, at.y, mix(c, D.white, great ? 0.45 : 0), p);
    if (great && (L.suns >= 0.7 || near > 0.6) && dots > 0.3) { const R = L.roads ? (core.tier[n] === 0 ? 4 : 2) : near > 0.75 ? 2 : 1; for (let j = -R; j <= R; j += 1) for (let i = -R; i <= R; i += 1) { const d = Math.hypot(i, j); if (d > 0 && d <= R + 0.2) put(at.x + i, at.y + j, c, p * (L.roads ? 0.95 : 0.62) * Math.exp(-d * (L.roads ? 0.55 : 0.75))); } }
  });
  if (after) after({ rgb, w, h, put, s, built, RU, g });
  for (let i = 0; i < w * h; i += 1) { const v = [0, 1, 2].map((k) => Math.round(255 * clamp(rgb[i * 3 + k]))); px[i] = ((255 << 24) | (v[2] << 16) | (v[1] << 8) | v[0]) >>> 0; }
  return px;
}

module.exports = { strew, mix, clamp, ease, along, sum, strand, BAYER, violet, deep, HEAT, OLD, LOOKS, paint, dye, D, GROUND };
