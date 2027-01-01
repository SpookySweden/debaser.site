/*
 * LOOK BACK, a sum only (nothing built): how many of the directions behind the map shine now, and how many would if our galaxies lit when suns are measured to have been born, thickest at about 3.5 billion years.
 * Measured: Madau and Dickinson 2014 (ARA&A 52, 415), eq. 15: births a year go as (1+z)^2.7 / (1 + ((1+z)/2.9)^5.6). Each galaxy keeps its place in the order (knots first, hollows last), its hole and the day that takes it; only
 * its first suns' date is dealt anew, from 100 million years to today. (That is when SUNS were born; a galaxy's FIRST suns came earlier still, so that is the least it would be. The other bound, `early`: every galaxy's first suns between 100 million and a billion years, evenly.)
 *   node Temp/look-back/births.cjs
 */
const path = require('node:path'), { loader } = require('../SPLIT-OMEGA/same-sky.cjs'), L = loader(path.join(__dirname, '..', '..'));
const [K, R, N, C] = ['cyclical/looking-back.ts', 'cyclical/rails.ts', 'cyclical/nightmap.ts', 'cyclical/cosmology.ts'].map(L.of);
const n = 4000, from = 1e8, step = (K.TODAY_YEARS - from) / n, sum = [0];
let [most, peak] = [0, 0];
for (let k = 0; k < n; k += 1) { const t = from + (k + 0.5) * step, a = 1 / K.sizeAt(t), b = a ** 2.7 / (1 + (a / 2.9) ** 5.6); if (b > most) [most, peak] = [b, t]; sum.push(sum[k] + b); }
const born = (u) => { let [lo, hi] = [0, n]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (sum[m] <= u * sum[n]) lo = m; else hi = m; } return C.fOfYears(from + lo * step); };
console.log(`births thickest at ${(peak / 1e9).toFixed(2)} billion years`);
const minutes = [17, 19, 23.2], all = { now: [0, 0, 0], measured: [0, 0, 0], early: [0, 0, 0], of: 0 };
for (let c = 0; c < 3; c += 1) {
  const cycle = R.makeCycle(R.CYCLICAL_SEED, 500 + c, 'high'), lives = R.patchRailsOf(cycle);
  const order = Array.from(lives.ignite, (v, i) => [v, i]).filter(([v]) => v < 1).sort((a, b) => a[0] - b[0]), ignite = new Float32Array(lives.ignite.length).fill(Infinity), early = ignite.slice();
  order.forEach(([, i], k) => { ignite[i] = born((k + 0.5) / order.length); early[i] = C.fOfYears(1e8 + (9e8 * (k + 0.5)) / order.length); });
  if (c === 0) for (const [name, of] of [['now', lives.ignite], ['measured', ignite]]) { const s = Array.from(of).filter((v) => v < 1).sort((a, b) => a - b); console.log(`${name}: a tenth lit by ${(C.yearsAt(s[s.length * 0.1 | 0]) / 1e9).toFixed(1)}, half by ${(C.yearsAt(s[s.length >> 1]) / 1e9).toFixed(1)}, nine tenths by ${(C.yearsAt(s[s.length * 0.9 | 0]) / 1e9).toFixed(1)} billion years`); }
  for (let s = 0; s < 4; s += 1) {
    const list = K.behindOf(cycle, 1000 + s * 77);
    all.of += list.length;
    minutes.forEach((m, q) => { for (const b of list) { const then = K.thenOf(m / 60, b.off); if (then === null || K.redOf(m / 60, then) >= 5.8) continue; for (const [name, of] of [['now', lives.ignite], ['measured', ignite], ['early', early]]) if (N.alight({ ignite: of, swallow: lives.swallow }, b.patch, then) > 0.05) all[name][q] += 1; } });
  }
}
console.log(`of ${(all.of / 12).toFixed(0)} directions (mean of 12 skies)`);
minutes.forEach((m, q) => console.log(`${m === 23.2 ? '23:12' : `${m}:00`}  now ${(all.now[q] / 12).toFixed(0)} (${(100 * all.now[q] / all.of).toFixed(0)} in 100), as measured ${(all.measured[q] / 12).toFixed(0)} (${(100 * all.measured[q] / all.of).toFixed(0)} in 100), all lit within a billion years ${(all.early[q] / 12).toFixed(0)} (${(100 * all.early[q] / all.of).toFixed(0)} in 100)`));
