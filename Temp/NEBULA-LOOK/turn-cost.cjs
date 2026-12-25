/* WHAT TURNING A SKY TO ITS NEXT LIGHT COSTS THE PAGE: 54 tiles of so many dots, eight ticks in 1,440 pictures (some three seconds a tick), in level runs (as till 2026-12-25) and dot by dot.   node Temp/NEBULA-LOOK/turn-cost.cjs */
'use strict';
const { loader } = require('../NEBULAE/loader.cjs'), { ROOT } = require('../NEBULAE/fly.cjs'), K = loader(ROOT).of('starfieldplus/nebula/kept.ts'), rnd = (n) => Int32Array.from({ length: n }, (_, k) => (0xff << 24) | (((k * 7919) & 127) << 16) | (((k * 104729) & 127) << 8) | ((k * 1299709) & 255));
for (const w of [40, 64, 152]) for (const finer of [0, 4, 0, 4]) { K.COARSE.finer = finer; const mk = () => Array.from({ length: 54 }, () => ({ w, h: w, under: rnd(w * w), over: rnd(w * w) })), a = mk(), b = mk().map((t) => ({ ...t, over: t.over.map((c) => c ^ 0x3f3f3f), under: t.under.map((c) => c ^ 0x1f1f1f) })), took = []; let at = 0;
  for (let n = 1; n <= 1440; n += 1) { const to = n / 1440, t = process.hrtime.bigint(); a.forEach((q, k) => K.turnSlowly(q, b[k], 8, at, to, 0)); took.push(Number(process.hrtime.bigint() - t) / 1e6); at = to; }
  took.sort((x, y) => x - y); console.log(`TURN ${w} dots a tile, ${finer === 0 ? 'in runs' : 'dot by dot'}: ${took[720].toFixed(3)} ms a picture in the middle, one in twenty over ${took[1368].toFixed(3)}, the longest ${took[1439].toFixed(2)}`); }
process.exit(0);
