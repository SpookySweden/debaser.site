/*
 * The fall's stills painted: node Temp/WHOLE/stills.cjs <fall folder> <look> <out folder> [cells across] [by] [dots|smooth]
 * From a billion light-years down the fabric's own glow thins (one looks through less and less of it) and the galaxies it was made of stand out, each a dot.
 */
'use strict';
const fs = require('node:fs');
const { png } = require('../THE-VIEW/load.cjs');
const P = require('./paint.cjs');
const [, , from, look, out, cells = '384', by = '4', how = 'dots'] = process.argv;
fs.mkdirSync(out, { recursive: true });
const dealt = fs.existsSync(`${from}/dealt.json`) ? JSON.parse(fs.readFileSync(`${from}/dealt.json`, 'utf8')) : { spans: [] };
const mixed = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), clamp = (v) => Math.max(0, Math.min(1, v));
const YOUNG = P.hex('light-blue'), WHITE = P.hex('vellum'), GOLD = P.hex('tangerine'), OLD = P.hex('light-red');
for (let k = 1; k <= 8; k += 1) {
  const file = `${from}/fall-${k}.map.gz`;
  if (!fs.existsSync(file)) continue;
  const m = P.read(file); if (look === 'woven') { m.gas = P.skirts(m, k > 1).gas; m.about = P.soft(m.mass, m.w, m.h, Math.round(m.w * 0.0045), k > 1); }
  const c = P.cellsOf(m, Number(cells), Math.round((Number(cells) * m.h) / m.w)), seen = dealt.spans.find((s) => s.still === k), glow = !seen ? 1 : seen.span > 0.01 ? 0.75 : seen.span > 0.002 ? 0.42 : 0.2;
  const px = P.paint(c, look, P.GROUNDS.signal, { smooth: how === 'smooth', glow });
  if (seen) for (const [x, y, luck, left, light, turn] of seen.list) {
    // Few are great, most are small: each one's light by its own number; its colour by how much it has left to burn.
    const great = luck ** -0.8, lit = clamp(0.1 * great * (seen.span > 0.01 ? 0.55 : seen.span > 0.002 ? 1.3 : 2.6)), old = 1 - clamp(left / 0.9), ink = old < 0.35 ? mixed(YOUNG, WHITE, old / 0.35) : old < 0.7 ? mixed(WHITE, GOLD, (old - 0.35) / 0.35) : mixed(GOLD, OLD, (old - 0.7) / 0.3);
    const put = (u, v, part) => { if (u < 0 || v < 0 || u >= c.w || v >= c.h || part <= 0) return; const i = v * c.w + u, was = [px[i] & 255, (px[i] >>> 8) & 255, (px[i] >>> 16) & 255], now = was.map((a, q) => Math.min(255, Math.round(a + (ink[q] - a * 0.4) * clamp(part)))); px[i] = ((255 << 24) | (now[2] << 16) | (now[1] << 8) | now[0]) >>> 0; };
    const u = Math.floor(x * c.w), v = Math.floor(y * c.h), size = seen.span < 0.002 ? clamp((great - 4) / 10) : 0;
    put(u, v, lit);
    if (size > 0) { const a = (turn / 997) * Math.PI, R = 1 + 2.4 * size; for (let j = -4; j <= 4; j += 1) for (let i = -4; i <= 4; i += 1) if (i || j) { const p = (i * Math.cos(a) + j * Math.sin(a)) / R, q = (-i * Math.sin(a) + j * Math.cos(a)) / (R * (0.35 + 0.6 * ((turn * 7) % 100) / 100)); put(u + i, v + j, lit * 0.9 * Math.exp(-2.2 * (p * p + q * q))); } }
    void light;
  }
  png(`${out}/still-${k}.png`, px, c.w, c.h, Number(by));
}
