/* The map's own 18,050 dots where the fabric carries them, in the colours of their lives: node Temp/WHOLE/ride.cjs <choose.json> <out.png> [cells] [by] [minute] */
'use strict';
const fs = require('node:fs');
const { lib, png } = require('../THE-VIEW/load.cjs');
const { hex, GROUNDS } = require('./paint.cjs');
const F = lib('cyclical/fate.ts');
const [, , from, out, cells = '600', by = '3', minute = '27'] = process.argv, w = Number(cells), h = w / 2, f = Number(minute) / 60;
const px = new Uint32Array(w * h), ink = (rgb) => ((255 << 24) | (rgb[2] << 16) | (rgb[1] << 8) | rgb[0]) >>> 0, mixed = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
const young = hex('light-blue'), mid = hex('vellum'), gold = hex('tangerine'), old = hex('light-red'), g0 = GROUNDS.signal;
for (const g of JSON.parse(fs.readFileSync(from, 'utf8'))) {
  const age = (f - g.ignite) / g.tau; if (!(age > 0)) continue;
  const left = F.leftAt(age), burn = F.burnAt(age), c = left > 0.75 ? mixed(mid, young, (left - 0.75) * 4) : left > 0.4 ? mixed(gold, mid, (left - 0.4) / 0.35) : mixed(old, gold, left / 0.4), at = Math.min(h - 1, Math.floor(g.y * w)) * w + Math.min(w - 1, Math.floor(g.x * w));
  const p = mixed(g0, c, Math.min(1, 0.35 + 0.6 * burn)); if (px[at] === 0 || (px[at] & 255) < p[0]) px[at] = ink(p);
}
png(out, px, w, h, Number(by), ink(g0));
