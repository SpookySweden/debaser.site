const path = require('path');
const C = path.join(__dirname, 'out/backdrops/cyclical');
const rails = require(path.join(C, 'rails.js'));
const sur = require(path.join(C, 'surroundings.js'));
sur.SURROUND.ref = 1e6;
const q = (a, k) => { const b = [...a].sort((x, y) => x - y); return b.length ? +b[Math.floor(k * (b.length - 1))].toPrecision(3) : NaN; };
for (const n of [5, 350, 900]) {
  const cycle = rails.makeCycle(0, n, { detail: 'low' });
  const pr = rails.patchRailsOf(cycle);
  for (const f of [0.1, 0.3, 0.5, 0.65]) {
    const raws = []; const from = {};
    for (let p = 0; p < pr.n; p += 23) {
      const s = sur.surroundingsOf(cycle, f, p);
      if (s.gone || !s.pull) continue;
      raws.push(-Math.log(1 - s.pull.strength) * 1e6);
      from[s.pull.from] = (from[s.pull.from] || 0) + 1;
    }
    console.log(`n=${n} f=${f} raw p10 ${q(raws, .1)} p40 ${q(raws, .4)} p50 ${q(raws, .5)} p80 ${q(raws, .8)} p95 ${q(raws, .95)} from ${JSON.stringify(from)}`);
  }
}
