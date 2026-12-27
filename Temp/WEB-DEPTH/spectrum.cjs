/* How strong each wave of the site's own blocks is against the bare law `power(k) / k`, counted over cycles: what `MORE` in `web-ripples.ts` holds. node Temp/WEB-DEPTH/spectrum.cjs [--from 456 --count 8] */
'use strict';
const { lib } = require('../THE-VIEW/load.cjs');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : Number(process.argv[i + 1]); };
const R = lib('cyclical/rails.ts'), BF = lib('cyclical/block-fields.ts');
const got = [], many = [], from = opt('from', 456), count = opt('count', 8);
for (let n = from; n < from + count; n += 1) {
  const t = performance.now(), cycle = R.makeCycle(0, n), t1 = performance.now(), F = BF.makeFields(cycle), t2 = performance.now(), { nx, ny, nz } = F, N = nx * ny * nz, T = [new Float64Array(N), new Float64Array(N)];
  const K = (i, m, s) => (2 * Math.PI * (i < m / 2 ? i : i - m)) / s; let far = 0;
  for (let i = 0; i < N; i += 1) far = Math.max(far, Math.hypot(F.at[i * 9], F.at[i * 9 + 1], F.at[i * 9 + 2]));
  // Thickness of the push: minus (xx + yy + zz).
  const re = new Float64Array(N), im = new Float64Array(N); let s2 = 0; for (let i = 0; i < N; i += 1) { re[i] = F.at[i * 9 + 3] + F.at[i * 9 + 4] + F.at[i * 9 + 5]; s2 += re[i] ** 2; }
  BF.fft3(re, im, nx, ny, nz, false);
  for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 1) { const k = Math.hypot(K(x, nx, 1), K(y, ny, 0.5), K(z, nz, 0.5)); if (k === 0) continue; const b = Math.round(Math.log2(k / (2 * Math.PI)) * 2); many[b] = (many[b] ?? 0) + 1; got[b] = (got[b] ?? 0) + ((re[i] ** 2 + im[i] ** 2) / N / N * 0.25) / (R.power(k) / k); }
  console.log(n, `cycle ${(t1 - t) | 0} ms, fields ${(t2 - t1) | 0} ms, longest push ${(far * F.amp).toFixed(3)}, amp ${F.amp.toFixed(3)}, spread of thickness ${Math.sqrt(s2 / N).toFixed(3)}`);
}
// (Strength a wave, times the box: the same number for a box of any size.)
got.forEach((v, b) => console.log(`k ${(2 ** (b / 2)).toFixed(2)} waves a map: ${(v / many[b]).toExponential(3)}  (${many[b]})`));
