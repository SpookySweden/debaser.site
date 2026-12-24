/*
 * THE MAP GATHERS GENTLY: how many great meetings an hour shows, today and gathering gently, by the thinning (`great.ts`).
 *   node Temp/gentle-map/meetings.cjs [--share 0.2] [--from 420] [--cycles 10] [--thins 0.2,0.1,0.08]
 * Shown: what `keptOf` keeps; ON THE MAP: those the map can draw (their two near enough: `pair-map.ts` MEET.within); MOST: at once.
 */
'use strict';
const { side } = require('./sides.cjs');
const arg = (n, or) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : or);
const [share, from, count] = [Number(arg('--share', 0.2)), Number(arg('--from', 420)), Number(arg('--cycles', 10))];
const rows = new Map();
for (let k = 0; k < count; k += 1) {
  const n = from + 7 * k;
  const s = side({ n, share, from: 0.3, view: 'rest' });
  const G = s.e.lib('cyclical/great.ts');
  const cycle = s.state.cosmos.cycle;
  const all = G.meetingsOf(cycle);
  for (const thin of arg('--thins', share === 0 ? '0.2' : '0.2,0.12,0.1,0.08').split(',').map(Number)) {
    G.GREAT.thin = thin;
    G.GREAT.thinGentle = thin;
    const kept = G.keptOf(all, 'gassy', thin);
    let most = 0;
    for (let q = 0; q <= 240; q += 1) most = Math.max(most, kept.filter((m) => m.start <= q / 240 && m.end > q / 240).length);
    if (!rows.has(thin)) rows.set(thin, []);
    rows.get(thin).push([all.length, all.filter((m) => m.tally === 'B').length, kept.length, most, Math.min(...kept.map((m) => m.start)) * 60, [...kept].map((m) => m.start * 60).sort((a, b) => a - b)[kept.length >> 1]]);
  }
}
for (const [thin, list] of rows) {
  const mean = (j) => (list.reduce((a, r) => a + r[j], 0) / list.length).toFixed(1);
  console.log(`share ${share} thin ${thin}: all ${mean(0)} (B ${mean(1)}), shown ${mean(2)} [${list.map((r) => r[2])}], most at once ${mean(3)} [${list.map((r) => r[3])}], first at minute ${mean(4)}, middle one ${mean(5)}`);
}
