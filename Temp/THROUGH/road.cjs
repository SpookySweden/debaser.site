/* THE CROSSING rolled through as a hand would: stills on the way out, back in and at home, and what a picture costs. node Temp/THROUGH/road.cjs <dir> [1|-1] */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process'), { crossing, png } = require('./kit.cjs');
const out = process.argv[2], line = Number(process.argv[3] ?? 1);
fs.mkdirSync(out, { recursive: true });
const c = crossing({ line }), items = [], name = line < 0 ? 'below' : 'above';
const clock = () => { const s = Math.floor(c.hour().f * 3600); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const shot = (label) => { const px = c.draw(), black = px.reduce((a, v) => a + (v === 0xff000000 ? 1 : 0), 0) / px.length, way = c.way(), file = path.join(out, `${name}-${String(items.length).padStart(2, '0')}.png`); png(file, px, c.w, c.h, 2, 0); items.push(`${label} ${clock()}=${file}`); console.log(label, clock(), way.at, 'q', way.q.toFixed(2), 'half-widths', c.J.radiiAt(way.q).toFixed(2), 'black', (100 * black).toFixed(1), 'inside', way.inside, 'line', c.T.THROUGH.line, c.state.rung); };
c.step(5); c.rest(60); shot('BLACK');
const costs = [];
const timed = (act) => { const t = performance.now(); act(); costs.push(performance.now() - t); };
if (line > 0) {
  for (let k = 1; k <= 27 && c.way().at !== 'past'; k += 1) {
    c.act('wheel-out');
    for (let j = 0; j < 10; j += 1) { c.step(1); timed(() => c.draw()); }
    if ([3, 8, 10, 12, 14, 16, 18, 20, 23].includes(k)) shot(`ROLL ${k}`);
  }
  c.rest(60); shot('AFTER');
} else { c.act('wheel-in'); for (const k of [20, 60, 100, 200, 400]) { c.rest(k); shot('IN'); } }
c.act('survey'); c.step(8); c.draw(); c.step(12); shot('HOME COMES'); c.rest(90); shot('HOME');
costs.sort((a, b) => a - b);
if (costs.length) console.log('a picture on the way out:', costs[costs.length >> 1].toFixed(1), 'ms in the middle,', costs[(costs.length * 0.95) | 0].toFixed(1), 'one in twenty,', costs[costs.length - 1].toFixed(1), 'the worst');
execFileSync('python3', [path.join(__dirname, '..', 'OPENING-INSIDE', 'sheet.py'), path.join(out, `${name}-sheet.png`), '3', '600', ...items], { stdio: 'inherit' });
