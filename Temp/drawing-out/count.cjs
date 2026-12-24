/* THE DRAWING OUT, counted over 20 universes, switched off and on: how many great meetings a cycle and at most at once after the turn, and how many galaxies are left by minute. node Temp/drawing-out/count.cjs [first] */
'use strict';
const { engine } = require('../THE-VIEW/load.cjs');
const FIRST = Number(process.argv[2] ?? 456);
const run = (on) => {
  const e = engine();
  e.lib('cyclical/drawing-in.ts').MASS.on = on;
  const [R, G] = ['rails', 'great'].map((f) => e.lib(`cyclical/${f}.ts`));
  return Array.from({ length: 20 }, (_, k) => {
    const cycle = R.makeCycle(0, FIRST + k, { detail: 'high' });
    const all = G.meetingsOf(cycle);
    const shown = [...G.keptOf(all)].filter((m) => m.start >= 0.6);
    let most = 0;
    for (let f = 0.6; f < 0.85; f += 0.001) most = Math.max(most, shown.filter((m) => m.start <= f && f < m.start + m.len).length);
    // (Shown and still there: neither of the two taken by then.)
    const left = [42, 44, 46, 48, 50].map((m) => {
      const { matterIn } = R.stateAt(cycle, m / 60);
      return matterIn.reduce((s, v) => s + (v === 1 ? 0 : 1), 0) / cycle.matter.n;
    });
    const edge = cycle.by.reduce((s, v) => s + v, 0) / cycle.matter.n;
    return { all: all.length, after: shown.length, most, left, edge };
  });
};
const [off, on] = [run(false), run(true)];
const mean = (list, pick) => list.reduce((s, v) => s + pick(v), 0) / list.length;
for (const [name, l] of [['off', off], ['on', on]]) console.log(name, 'meetings a cycle', mean(l, (v) => v.all).toFixed(1), 'shown after the turn', mean(l, (v) => v.after).toFixed(1), 'most at once', mean(l, (v) => v.most).toFixed(2), Math.max(...l.map((v) => v.most)), 'left at 42 44 46 48 50:', [0, 1, 2, 3, 4].map((k) => (100 * mean(l, (v) => v.left[k])).toFixed(1)).join(' '), 'taken by the edge', (100 * mean(l, (v) => v.edge)).toFixed(1));
console.log('the same meetings in each universe:', off.every((v, k) => v.all === on[k].all && v.after === on[k].after && v.most === on[k].most));
