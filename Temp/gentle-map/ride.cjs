/*
 * THE MAP GATHERS GENTLY: the meetings the map can draw, and three of them ridden, at three moments each, today and new.
 *   node Temp/gentle-map/ride.cjs <folder> [--n 460] [--share 1]
 */
'use strict';
const path = require('node:path');
const { side, w, h } = require('./sides.cjs');
const { png } = require('../THE-VIEW/load.cjs');
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const [n, share] = [Number(arg('--n', 460)), Number(arg('--share', 1))];
const first = side({ n, share, view: 'rest', from: 50.9 / 60 });
first.at(50.9 / 60);
const M = first.e.lib('cyclical/pair-map.ts');
const list = M.pairsAt(first.state.cosmos)?.list ?? [];
console.log(`share ${share}: the map can draw ${list.length} meetings of cycle ${n}; their gaps as they begin, in the host's half lengths: ${list.map((m) => m.gap.toFixed(0)).sort((a, b) => a - b).join(' ')}`);
const out = new Uint32Array(3 * w * 3 * h);
const starts = [0.2, 0.5, 0.8].map((q) => list[Math.floor(q * list.length)]).filter(Boolean).map(({ m }) => m);
starts.forEach((m, row) => {
  const s = side({ n, share, view: 'rest', from: m.start + 0.12 * m.len });
  const P = s.e.lib('cyclical/pair-map.ts');
  s.at(m.start + 0.12 * m.len, 30);
  const cosmos = s.state.cosmos;
  const meet = P.pairsAt(cosmos).list.find((one) => one.m.i === m.i && one.m.j === m.j);
  P.rideArm(cosmos, meet);
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground: s.GROUND };
  const took = P.rideTake(cosmos, true, env);
  [0.3, 0.55, 0.97].forEach((f, col) => {
    const px = s.at(m.start + f * m.len, 330);
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) out[(row * h + y) * 3 * w + col * w + x] = x === 0 || y === 0 ? 0xff5a5a5a : px[y * w + x] || s.GROUND;
  });
  console.log(`   ride from minute ${(m.start * 60).toFixed(1)}: taken ${took}, still on it at the end ${P.riding(cosmos)?.m.start === m.start}`);
});
png(path.join(arg('--out', process.argv[2]), `rides-${n}-${share === 0 ? 'today' : 'new'}.png`), out, 3 * w, 3 * h, 1);
