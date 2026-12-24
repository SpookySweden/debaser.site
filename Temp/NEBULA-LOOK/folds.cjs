/* A slice and a sum through the folds (`folds.ts`): node Temp/NEBULA-LOOK/folds.cjs <out.png> */
const path = require('node:path'), { loader } = require('../NEBULAE/loader.cjs'), { png } = require('../NEBULAE/png.cjs');
const F = loader(path.join(__dirname, '..', '..')).of('starfieldplus/nebula/folds.ts');
const t0 = process.hrtime.bigint(), t = F.foldsTable(); console.log('made in', Number(process.hrtime.bigint() - t0) / 1e6);
const n = 256, grey = (v) => { const c = Math.max(0, Math.min(255, Math.round(v * 255))); return (0xff000000 | (c * 0x10101)) >>> 0; };
const a = new Uint32Array(n * n), b = new Uint32Array(n * n);
for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { a[y * n + x] = grey(F.foldsAt(t, x / n, y / n, 0.3)); let s = 0; for (let k = 0; k < 24; k += 1) s += Math.exp(4 * (F.foldsAt(t, x / n, y / n, k / 60) - 0.9)) / 24; b[y * n + x] = grey(s * 1.2); }
png(process.argv[2], [a, b], 2, n, n, 3);
