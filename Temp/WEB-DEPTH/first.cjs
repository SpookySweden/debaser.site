/* The first web in plain node: times, how far dots go, and how far the three lattices agree. node Temp/WEB-DEPTH/first.cjs [--n 456] [--minute 27] */
'use strict';
const { lib } = require('../THE-VIEW/load.cjs');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : Number(process.argv[i + 1]); };
const R = lib('cyclical/rails.ts'), C = lib('cyclical/cycle.ts'), W = lib('cyclical/web-ripples.ts'), H = lib('cyclical/web-hull.ts');
let t = performance.now(); const mark = (s) => { console.log(`${(performance.now() - t).toFixed(0).padStart(6)} ms  ${s}`); t = performance.now(); };
const cycle = R.makeCycle(0, opt('n', 456)); mark('cycle');
const r = W.makeRipples(cycle); mark('ripples');
const g = 0.2 * (0.4 + 0.6 * C.growthAt(opt('minute', 27) / 60)); console.log('growth', g.toFixed(4));
W.LATTICES.forEach((l, k) => { const T = r.at[k]; let lo = 1e9, hi = -1e9; for (const v of T) { lo = Math.min(lo, v); hi = Math.max(hi, v); } const got = H.gatherAtOnce(T, (g * r.amp) / l.cell ** 2, l, l.reach, 0.12); mark(`${l.name}: potential ${(lo * g * r.amp / l.cell ** 2).toFixed(1)} to ${(hi * g * r.amp / l.cell ** 2).toFixed(1)} squares², farthest ${got.far.toFixed(1)} of ${l.reach} squares`); });
console.log(process.memoryUsage());
