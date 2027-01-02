/* One real fall on the live map, moment by moment.   node Temp/TORN/moments.cjs <out.png> [cycle] [which] [disc in cells] [moments...] */
'use strict';
const { open, sheet } = require('./kit.cjs'), [, , out, cycle = 497, which = 0, r = 20, ...ts] = process.argv, O = open(), { L } = O;
const m = O.sky(+cycle, 0.5), t0 = performance.now(), falls = m.falls(); console.log(`${falls.length} falls worked out in ${(performance.now() - t0).toFixed(0)} ms`);
if (which === 'list') { for (const [n, f] of falls.entries()) console.log(n, 'hole', f.hole, 'date', f.date.toFixed(3), 'kind', f.trait & 3, 'size', f.size.toFixed(2), 'left', f.left.toFixed(2), 'burn', f.burn.toFixed(2)); process.exit(0); }
const fall = falls[+which], list = ts.length ? ts.map(Number) : [-34, -10, 10, 17, 24, 28, 33, 37.5, 45, 60, 84, 120, 200, 320, 500, 640], cells = [];
// (TORN=0: the same place and moments with the switch off; HOLES=1: with ONE BLACK HOLE on.)
if (process.env.TORN === '0') O.T.TORN.on = false;
m.at(fall.date - 60 * L.UNIT); m.step(2); const z = m.onHole(fall.hole, +r);
for (const t of list) { m.at(fall.date + (t - O.T.TORN.there) * L.UNIT); m.step(3); m.cam({ x: m.c.rails.holeX[fall.hole], y: m.c.rails.holeY[fall.hole], z }); m.step(1); cells.push(m.draw().slice()); }
console.log(`hole ${fall.hole}, date ${fall.date.toFixed(3)}, kind ${fall.trait & 3}, size ${fall.size.toFixed(2)}, zoom ${z.toFixed(1)}`); sheet(out, cells, 4, O.w, O.h, O.floor); process.exit(0);
