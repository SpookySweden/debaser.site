/* The helper's kernel against the sums as written (web-grains.ts), one reading: how many grains are another. node Temp/WEB-DEPTH/alike.cjs 0|1|2 */
'use strict';
const { lib, cloth } = require('./kit.cjs'), G = lib('cyclical/web-grains.ts'), F = lib('cyclical/web-grains-fast.ts'), c = cloth(456, 27), r = G.READINGS[Number(process.argv[2])];
let t = performance.now(); const a = F.grainsOf(c, r), t1 = performance.now() - t; t = performance.now(); const b = G.grainsPlain(c, r), t2 = performance.now() - t;
const sum = (g) => { let s = 0; for (let k = 0; k < g.dense.length; k += 1) for (let i = g.first[k]; i < g.first[k + 1]; i += 1) s += 2 ** (g.much[i] / 16 - 4) * (i < g.first[k] + g.dense[k] ? 1 : (g.haze / g.cube) ** 3); return s; }, some = (l) => l.reduce((p, q) => p + q, 0);
console.log(`reading ${process.argv[2]}: kernel ${F.grainsKernelHere()} ${t1.toFixed(0)} ms, as written ${t2.toFixed(0)} ms; grains ${a.count} and ${b.count}, boxes ${a.dense.length} and ${b.dense.length}, seen from far ${some(a.seen)} and ${some(b.seen)}, all that lies there ${sum(a).toFixed(0)} and ${sum(b).toFixed(0)}`);
