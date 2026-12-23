// Which part of the picture changes from one to the next, today's and this, by rows: `node Temp/storm-inside/where.cjs <place> <wait> <ride> <on|off>`.
const path = require('node:path');
const B = require('./bench.cjs');
const OUT = path.join(B.ROOT, 'Temp/storm-inside/out/tree/backdrops');
const { INSIDE } = require(path.join(OUT, 'starfieldplus/inside.js'));
const [place, wait, ride, on] = process.argv.slice(2);
Object.assign(INSIDE, { on: on === 'on', falls: false, flashes: false });
const k = B.open(OUT, place.split(',').map(Number));
k.run(Number(wait));
const s = k.s.galaxy.storms.list.filter((o) => !o.over && o.light >= 1).sort((a, b) => b.top - a.top)[0];
k.act(`storm:${s.name}`); k.run(Number(ride));
for (let n = 0; n < 40; n += 1) { k.run(1); k.draw(); }
let was = null; const rows = new Float64Array(8); const each = [];
for (let n = 0; n < 60; n += 1) {
  k.run(1); k.draw();
  if (was) { let c = 0; for (let i = 0; i < was.length; i += 1) { const [a, b] = [was[i], k.pixels[i]]; if (Math.abs((a & 255) - (b & 255)) > 12 || Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) > 12 || Math.abs(((a >> 16) & 255) - ((b >> 16) & 255)) > 12) { c += 1; rows[Math.min(7, ((i / 600 / 323) * 8) | 0)] += 1; } } each.push(c / was.length); }
  was = k.pixels.slice();
}
console.log(place, ride, on, 'mean', (each.reduce((a, b) => a + b) / each.length * 100).toFixed(1), 'most', (Math.max(...each) * 100).toFixed(1), 'by eighths down', [...rows].map((r) => ((r * 8) / (59 * 193800) * 100).toFixed(0)).join(' '));
