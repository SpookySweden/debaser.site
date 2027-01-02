/* THE CROSSING rolled through as a hand would: stills on the way out, back in and at home, and what a picture costs. node Temp/THROUGH/road.cjs <dir> [1|-1] */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process'), { crossing, png } = require('./kit.cjs');
const out = process.argv[2], line = Number(process.argv[3] ?? 1);
fs.mkdirSync(out, { recursive: true });
/** Only what it costs: no pictures, no sheet. */
const PARTS = process.argv.includes('--quick');
const c = crossing({ line }), items = [], name = line < 0 ? 'below' : 'above';
const clock = () => { const s = Math.floor(c.hour().f * 3600); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const shot = (label) => { if (PARTS) return; const px = c.draw(), black = px.reduce((a, v) => a + (v === 0xff000000 ? 1 : 0), 0) / px.length, way = c.way(), file = path.join(out, `${name}-${String(items.length).padStart(2, '0')}.png`); png(file, px, c.w, c.h, 2, 0); items.push(`${label} ${clock()}=${file}`); console.log(label, clock(), way.at, 'q', way.q.toFixed(2), 'half-widths', c.J.radiiAt(way.q).toFixed(2), 'black', (100 * black).toFixed(1), 'inside', way.inside, 'line', c.T.THROUGH.line, c.state.rung); };
c.step(5); c.rest(60); shot('BLACK');
const costs = [];
const ms = () => Number(process.hrtime.bigint()) / 1e6;
const timed = (act) => { const t = ms(); act(); costs.push([c.way().q, ms() - t]); };
if (line > 0) {
  let held = false;
  for (let k = 1; k <= 30 && c.way().at !== 'past'; k += 1) {
    c.act('wheel-out');
    for (let j = 0; j < 10; j += 1) { c.step(1); timed(() => c.draw()); }
    // (Standing still with the ball in sight.)
    if (PARTS && !held && c.way().q > 11.5) { held = true; c.step(40); const still = []; for (let j = 0; j < 60; j += 1) { c.step(1); const t = ms(); c.draw(); still.push(ms() - t); } still.sort((a, b) => a - b); console.log('standing still, the ball in sight:', still[30].toFixed(1), 'ms in the middle,', still[57].toFixed(1), 'one in twenty'); }
    if (!PARTS && [1, 3, 6, 9, 11, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24].includes(k)) shot(`ROLL ${k}`);
  }
  c.rest(60); shot('AFTER');
  const after = [];
  for (let k = 0; k < 40; k += 1) { c.step(1); const t = ms(); c.draw(); after.push(ms() - t); }
  after.sort((a, b) => a - b);
  console.log('without the ball:', after[20].toFixed(1), 'ms in the middle,', after[38].toFixed(1), 'one in twenty');
  for (const [a, b] of [[0, 4], [4, 8], [8, 10], [10, 12], [12, 16]]) { const some = costs.filter(([q]) => q >= a && q < b).map(([, t]) => t).sort((x, y) => x - y); if (some.length) console.log('distance', a, 'to', b, ':', some[some.length >> 1].toFixed(1), 'ms in the middle,', some[(some.length * 0.95) | 0].toFixed(1), 'one in twenty, of', some.length); }
} else { c.act('wheel-in'); for (const k of [20, 60, 100, 200, 400]) { c.rest(k); shot('IN'); } }
c.act('survey'); c.step(8); c.draw(); c.step(12); shot('HOME COMES'); c.rest(90); shot('HOME');
if (!PARTS) execFileSync('python3', [path.join(__dirname, '..', 'OPENING-INSIDE', 'sheet.py'), path.join(out, `${name}-sheet.png`), '3', '600', ...items], { stdio: 'inherit' });
