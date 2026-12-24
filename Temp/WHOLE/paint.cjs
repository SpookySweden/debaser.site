/*
 * THE WHOLE, a bench: colours the maps `make.cjs` kept, in the site's own dyes and dots.
 *   node Temp/WHOLE/paint.cjs <file.map.gz> <out.png> [--look fabric|today|deep] [--cells 432] [--by 4] [--ground signal|brown] [--box x:y:w:h (shares)] [--smooth]
 * One brightness, one colour: how much there is (added up over the square), and how warm it is (how unlike the speeds in it are).
 */
'use strict';
const fs = require('node:fs');
const zlib = require('node:zlib');
const path = require('node:path');
const { REPO, png } = require('../THE-VIEW/load.cjs');
const css = fs.readFileSync(path.join(REPO, 'app', 'theme', 'tokens.css'), 'utf8');
const hex = (name) => { const m = new RegExp(`--dye-${name}:\\s*#([0-9a-fA-F]{6})`).exec(css)[1]; return [0, 2, 4].map((k) => parseInt(m.slice(k, k + 2), 16)); };
const GROUNDS = { signal: [3, 7, 5], black: [0, 0, 0], brown: [42, 26, 14] };

function read(file) {
  const b = zlib.gunzipSync(fs.readFileSync(file)), w = b.readUInt32LE(0), h = b.readUInt32LE(4), map = { w, h };
  ['mass', 'heat', 'light', 'left'].forEach((k, q) => { const a = (map[k] = new Float32Array(w * h)); for (let i = 0; i < a.length; i += 1) { const v = b.readUInt16LE(8 + (q * a.length + i) * 2); a[i] = v === 0 ? 0 : 2 ** (v / 1638 - 20); } });
  return map;
}
/** The map in cells: what lies in a cell, added up (its heat by weight). */
function cellsOf(map, cw, ch, box = [0, 0, 1, 1]) {
  const out = { w: cw, h: ch, mass: new Float32Array(cw * ch), heat: new Float32Array(cw * ch), light: new Float32Array(cw * ch), left: new Float32Array(cw * ch), ...(map.gas ? { gas: new Float32Array(cw * ch), about: new Float32Array(cw * ch) } : {}) };
  const [bx, by, bw, bh] = box, sx = (bw * map.w) / cw, sy = (bh * map.h) / ch;
  for (let y = 0; y < ch; y += 1) for (let x = 0; x < cw; x += 1) {
    const x0 = bx * map.w + x * sx, y0 = by * map.h + y * sy;
    let area = 0, m = 0, q = 0, l = 0, p = 0;
    for (let v = Math.floor(y0); v < y0 + sy; v += 1) for (let u = Math.floor(x0); u < x0 + sx; u += 1) {
      const part = (Math.min(u + 1, x0 + sx) - Math.max(u, x0)) * (Math.min(v + 1, y0 + sy) - Math.max(v, y0));
      if (part <= 0) continue;
      const i = (((v % map.h) + map.h) % map.h) * map.w + (((u % map.w) + map.w) % map.w), g = map.mass[i] * part;
      area += part; m += g; q += g * map.heat[i]; l += part * map.light[i]; p += part * map.left[i];
    }
    const i = y * cw + x;
    if (map.gas) { const k = Math.min(map.h - 1, Math.floor((y + 0.5) * sy + by * map.h)) * map.w + Math.min(map.w - 1, Math.floor((x + 0.5) * sx + bx * map.w)); out.gas[i] = map.gas[k]; out.about[i] = map.about[k]; }
    out.mass[i] = m / area; out.heat[i] = m > 0 ? q / m : 0; out.light[i] = l / area; out.left[i] = p / area;
  }
  return out;
}
/** Several depths seen through one another: `[map, share, moved across]` each; brightness adds, the heat by weight. */
function through(list) {
  const { w, h } = list[0][0], n = w * h, out = { w, h, mass: new Float32Array(n), heat: new Float32Array(n), light: new Float32Array(n), left: new Float32Array(n) };
  for (const [map, share, across = 0] of list) for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const i = y * w + x, j = y * w + ((x + Math.round(across * w)) % w), g = share * map.mass[j];
    out.mass[i] += g; out.heat[i] += g * map.heat[j]; out.light[i] += share * map.light[j]; out.left[i] += share * map.left[j];
  }
  for (let i = 0; i < n; i += 1) if (out.mass[i] > 0) out.heat[i] /= out.mass[i];
  return out;
}
/** `a` (`w` by `h`, going round) run together over `r` squares each way, three times over: near enough a round soft spot. */
function soft(a, w, h, r, open = false) {
  const X = open ? (x) => Math.max(0, Math.min(w - 1, x)) : (x) => ((x % w) + w) % w, Y = open ? (y) => Math.max(0, Math.min(h - 1, y)) : (y) => ((y % h) + h) % h;
  let from = Float32Array.from(a);
  if (r < 1) return from;
  for (let pass = 0; pass < 3; pass += 1) {
    const mid = new Float32Array(w * h), to = new Float32Array(w * h), n = 2 * r + 1;
    for (let y = 0; y < h; y += 1) { let s = 0; for (let i = -r; i <= r; i += 1) s += from[y * w + X(i)]; for (let x = 0; x < w; x += 1) { mid[y * w + x] = s / n; s += from[y * w + X(x + r + 1)] - from[y * w + X(x - r)]; } }
    for (let x = 0; x < w; x += 1) { let s = 0; for (let i = -r; i <= r; i += 1) s += mid[Y(i) * w + x]; for (let y = 0; y < h; y += 1) { to[y * w + x] = s / n; s += mid[Y(y + r + 1) * w + x] - mid[Y(y - r) * w + x]; } }
    from = to;
  }
  return from;
}
/**
 * THE GAS'S SKIRT. Ordinary matter falls in with the dark and is heated where it stops; hot gas can't stay as close as the dark does. So what fell in hard stands wide about a
 * knot and what fell in softly hardly leaves its thread: the reach goes by the speed lost (the root of the heat). Few great skirts and many small, by the knots themselves.
 */
function skirts(map, open = false) {
  const { w, h, mass, heat } = map, out = new Float32Array(w * h), warm = new Float32Array(w * h), sorted = Float32Array.from(heat).sort(), top = sorted[Math.floor(sorted.length * 0.9995)];
  for (const [least, most, reach] of [[0.015, 0.06, 0.0022], [0.06, 0.25, 0.0055], [0.25, 1e9, 0.013]]) {
    const part = Float32Array.from(mass, (m, i) => (heat[i] >= least * top && heat[i] < most * top ? m : 0)), wide = soft(part, w, h, Math.round(reach * w), open), hot = soft(part.map((m, i) => m * Math.min(1, heat[i] / top)), w, h, Math.round(reach * w), open);
    for (let i = 0; i < out.length; i += 1) { out[i] += wide[i]; warm[i] += hot[i]; }
  }
  return { gas: out, warm };
}
const mixed = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const along = (scale, t) => { const at = Math.max(0, Math.min(1, t)) * (scale.length - 1), i = Math.min(scale.length - 2, Math.floor(at)); return mixed(scale[i], scale[i + 1], at - i); };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const clamp = (v) => Math.max(0, Math.min(1, v));

/** The looks. Each gives a colour (0 to 255, three) for a cell; `at`: how the scale is set for this map. */
const DEEP = hex('royal-blue'), VIOLET = hex('orchid'), ROSE = hex('light-red'), GOLD = hex('daffodil'), AMBER = hex('tangerine'), PALE = hex('vellum');
const LOOKS = {
  // Nearest the pictures of the web that simulators make: violet where it is cold, rose, gold where it is hot, brightest where most lies.
  fabric: (c, i, at) => {
    const t = clamp((Math.log2(c.mass[i] + 0.02) - at.thin) / (at.thick - at.thin)), warm = clamp((Math.log2(c.heat[i] + 1e-12) - at.cold) / (at.hot - at.cold));
    const ink = along([mixed(DEEP, VIOLET, 0.35), mixed(DEEP, VIOLET, 0.7), mixed(VIOLET, ROSE, 0.55), mixed(ROSE, AMBER, 0.6), mixed(AMBER, GOLD, 0.7), PALE], 0.42 * warm + 0.58 * t ** 1.35);
    return [ink, Math.min(1, 1.08 * t ** 1.3)];
  },
  // The web with its hairs picked out of the hollows, a thread dense in its middle, and the hot gas standing wide and faint about the knots.
  woven: (c, i, at) => {
    const own = Math.log2(c.mass[i] + 0.02), t = clamp((own - at.thin) / (at.thick - at.thin)), fine = clamp((own - Math.log2(c.about[i] + 0.02)) / 3.2), warm = clamp((Math.log2(c.heat[i] + 1e-12) - at.cold) / (at.hot - at.cold));
    const skirt = clamp(Math.log2(1 + c.gas[i] * 1.6) / 7), ink = along([mixed(DEEP, VIOLET, 0.4), mixed(DEEP, VIOLET, 0.72), mixed(VIOLET, ROSE, 0.18), mixed(VIOLET, ROSE, 0.7), mixed(ROSE, AMBER, 0.65), GOLD, PALE], 0.2 * warm + 0.9 * t ** 1.55);
    const body = 0.055 + 1.02 * t ** 1.6 + 0.3 * fine * (1 - t), part = Math.min(1, body);
    const glow = 0.78 * skirt ** 1.7 * (1 - 0.7 * part), all = 1 - (1 - part) * (1 - glow);
    return [mixed(ink, mixed(mixed(VIOLET, ROSE, 0.6), AMBER, 0.9 * skirt), glow / Math.max(1e-6, glow + part)), all];
  },
  // The weave by its own light as well: cold and dim before any sun, lit where they burn, red as they go out.
  lived: (c, i, at) => {
    const [ink, part] = LOOKS.woven(c, i, at), lit = clamp(Math.log2(1 + 6 * c.light[i]) / 5), old = c.mass[i] > 0 ? 1 - clamp(c.left[i] / c.mass[i] / 0.8) : 0;
    const cold = mixed(ink, mixed(DEEP, VIOLET, 0.8), 0.42), fire = along([mixed(GOLD, PALE, 0.7), GOLD, AMBER, ROSE, mixed(ROSE, hex('deep-red'), 0.5)], old * 1.05);
    return [mixed(mixed(cold, ink, clamp(lit * 1.6)), fire, clamp(1.25 * lit) * (0.25 + 0.75 * part) * (1 - 0.8 * clamp((part - 0.88) / 0.12))), Math.min(1, part * (0.84 + 0.5 * lit))];
  },
  // As `lived`, its fire by the rule "colour is what is left, brightness what is happening now": blue while nearly all is left, then white, gold, and red as it runs out.
  left: (c, i, at) => {
    const [ink, part] = LOOKS.woven(c, i, at), lit = clamp(Math.log2(1 + 6 * c.light[i]) / 5), old = c.mass[i] > 0 ? 1 - clamp(c.left[i] / c.mass[i]) : 0;
    const cold = mixed(ink, mixed(DEEP, VIOLET, 0.8), 0.42), fire = along([hex('light-blue'), mixed(hex('light-blue'), PALE, 0.5), mixed(GOLD, PALE, 0.25), mixed(GOLD, AMBER, 0.3), AMBER, ROSE, mixed(ROSE, hex('deep-red'), 0.5)], old * 1.02);
    return [mixed(mixed(cold, ink, clamp(lit * 1.6)), fire, clamp(1.25 * lit) * (0.25 + 0.75 * part) * (1 - 0.8 * clamp((part - 0.88) / 0.12))), Math.min(1, part * (0.84 + 0.5 * lit))];
  },
  // The same fabric by its own light as well: the cold of it only just shows, and where suns burn it is lit; an old one glows low and red.
  living: (c, i, at) => {
    const t = clamp((Math.log2(c.mass[i] + 0.02) - at.thin) / (at.thick - at.thin)), warm = clamp((Math.log2(c.heat[i] + 1e-12) - at.cold) / (at.hot - at.cold));
    const lit = clamp(Math.log2(1 + 6 * c.light[i]) / 6), old = c.mass[i] > 0 ? 1 - clamp(c.left[i] / c.mass[i] / 0.8) : 0;
    const cold = along([mixed(DEEP, VIOLET, 0.2), mixed(DEEP, VIOLET, 0.6), mixed(VIOLET, ROSE, 0.5), mixed(ROSE, AMBER, 0.55)], 0.55 * warm + 0.45 * t);
    const fire = along([mixed(GOLD, PALE, 0.55), GOLD, AMBER, ROSE], old * 1.1), part = clamp(1.5 * lit) * t;
    return [mixed(cold, fire, part), Math.min(1, 1.15 * t ** 1.3 * (0.66 + 0.7 * lit))];
  },
};
/** The scale read from a map (once for an hour of a cycle, so that a picture can be darker than the one after it). */
function scaleOf(c) {
  if (c.gas) { const s = Float32Array.from(c.mass).sort(), p = (q) => Math.log2(s[Math.floor(s.length * q)] + 0.02), q = Float32Array.from(c.heat).sort(); return { long: true, thin: p(0.01), even: p(0.5), thick: p(0.9991), cold: Math.log2(q[q.length >> 2] + 1e-12), hot: Math.log2(q[Math.floor(q.length * 0.997)] + 1e-12) }; }
  const sorted = (a) => Float32Array.from(a).sort(), m = sorted(c.mass), q = sorted(c.heat), pick = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
  const at = { thin: Math.log2(pick(m, 0.02) + 0.02), thick: Math.log2(pick(m, 0.996) + 0.02), cold: Math.log2(pick(q, 0.25) + 1e-12), hot: Math.log2(pick(q, 0.995) + 1e-12) };
  return at;
}
function paint(c, look, ground, { tones = 20, smooth = false, at = scaleOf(c), glow = 1 } = {}) {
  const px = new Uint32Array(c.w * c.h);
  for (let i = 0; i < px.length; i += 1) {
    let [ink, part] = LOOKS[look](c, i, at);
    part *= glow;
    // (As one looks through less and less of it, what is left is the dark of it: violet and rose. The gold was the suns', and those are dots by now.)
    if (glow < 1) ink = mixed(ink, mixed(VIOLET, ROSE, 0.45), Math.min(0.85, 1.7 * (1 - glow)));
    if (!smooth) part = Math.floor(part * tones + BAYER[(((i / c.w) | 0) & 3) * 4 + ((i % c.w) & 3)]) / tones;
    const [r, g, b] = mixed(ground, ink, clamp(part)).map(Math.round);
    px[i] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  }
  return px;
}
module.exports = { soft, skirts, through, scaleOf, read, cellsOf, paint, LOOKS, GROUNDS, hex };
if (require.main === module) {
  const woven = (m) => { if (process.argv.includes('woven')) { m.gas = skirts(m).gas; m.about = soft(m.mass, m.w, m.h, Math.max(1, Math.round(m.w * 0.0045))); } return m; };
  const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
  const [, , from, to] = process.argv, map = woven(read(from)), box = opt('box', '0:0:1:1').split(':').map(Number);
  const cw = Number(opt('cells', 432)), ch = Math.round((cw * box[3] * map.h) / (box[2] * map.w)), ground = GROUNDS[opt('ground', 'signal')];
  png(to, paint(cellsOf(map, cw, ch, box), opt('look', 'fabric'), ground, { smooth: process.argv.includes('--smooth') }), cw, ch, Number(opt('by', 4)));
}
