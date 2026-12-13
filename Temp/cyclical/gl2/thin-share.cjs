/*
 * Luke 2026-12-13 (T1): "Big and gassy, thinned (Recommended)": great = 18.5's rule (the lighter at least a spiral, one of
 * the two lit under 10 minutes, plus every B), thinned by one seeded share so no more than about 40 run at once.
 * This finds, over THE SECOND COUNT's 20 cycles at reach 1, each cycle's most great under way at once (unthinned), and what
 * a share does to the worst. Uses count2.cjs's finder (equal to great.ts pair by pair).
 *   node Temp/cyclical/gl2/thin-share.cjs
 */
const C2 = require('./count2.cjs');
const { rails, countCycle, great, STEPS } = C2;

const lotOf = (m, n) => (((m.i * 73856093) ^ (m.j * 19349663) ^ (n * 83492791)) >>> 0) / 4294967296;
const peakOf = (list) => {
  let most = 0;
  let at = 0;
  for (let s = 0; s <= STEPS; s += 1) {
    const f = s / STEPS;
    const on = list.filter((m) => m.start <= f && m.start + m.length > f).length;
    if (on > most) {
      most = on;
      at = f;
    }
  }
  return { most, minute: Math.round(at * 60) };
};
const rows = [];
for (let k = 0; k < 20; k += 1) {
  const n = 7 + 47 * k;
  const done = countCycle(rails.makeCycle(0, n, { detail: 'high' }), [1]).meetings[0].done;
  const gassy = done.filter((m) => great(m, 10));
  rows.push({ n, gassy, peak: peakOf(gassy) });
  process.stderr.write(`cycle ${n}: ${gassy.length} gassy, the most at once ${rows[k].peak.most} at minute ${rows[k].peak.minute}\n`);
}
console.log(`unthinned, the most great under way at once per cycle: ${rows.map((r) => r.peak.most).join(' ')}`);
for (const share of [1, 0.7, 0.5, 0.4, 0.35, 0.3, 0.25, 0.2]) {
  const peaks = rows.map((r) => peakOf(r.gassy.filter((m) => m.tally === 'B' || lotOf(m, r.n) < share)).most);
  const sorted = [...peaks].sort((a, b) => a - b);
  console.log(`share ${share}: worst ${sorted[sorted.length - 1]}, median ${sorted[10]}, mean ${(peaks.reduce((a, b) => a + b, 0) / peaks.length).toFixed(1)}; over 40 in ${peaks.filter((p) => p > 40).length} of 20; great a cycle ${(rows.reduce((a, r) => a + r.gassy.filter((m) => m.tally === 'B' || lotOf(m, r.n) < share).length, 0) / 20).toFixed(0)}`);
}
