// M4d scratch: one-off edit of the hook-up check (run once, then kept for the record).
const fs = require('node:fs');
const f = 'Temp/check-omega-chart-hookup.cjs';
let t = fs.readFileSync(f, 'utf8');
const swap = (from, to) => {
  if (!t.includes(from)) throw new Error(`not found: ${from.slice(0, 60)}`);
  t = t.replace(from, () => to);
};
// proof 1 (M4d): chartSteps to its end, taken a step at a time with another galaxy's walk, and chartOf: the same bytes.
swap(`  const wantCore = spec.home === true`, `  // M4d 1. The chart from chartSteps driven to its end, driven one step at a time (taking turns with the walk of the galaxy before, so a walk that
  // leaves anything behind between pauses shows), and from chartOf are the same bytes; the number of pauses is the one R12 names.
  {
    const sameChart = (x, y) => ['a', 'b', 'kind', 'length', 'seconds', 'first', 'link', 'tier'].every((f) => x[f].length === y[f].length && x[f].every((v, i) => v === y[f][i])) && x.anchors.join() === y.anchors.join() && x.hidden.join() === y.hidden.join() && x.core === y.core && x.pushed.farther === y.pushed.farther && x.pushed.toTrace === y.pushed.toTrace;
    const toEnd = C.chartSteps(fullIn, skIn);
    let ended = toEnd.next();
    while (!ended.done) ended = toEnd.next();
    const mine = C.chartSteps(fullIn, skIn);
    const other = lastWalk === null ? null : C.chartSteps(lastWalk.input, lastWalk.skIn);
    let [a, b, pauses] = [mine.next(), other === null ? { done: true, value: null } : other.next(), 0];
    while (!a.done || !b.done) {
      if (!a.done) {
        pauses += 1;
        a = mine.next();
      }
      if (!b.done) b = other.next();
    }
    pauses -= 0;
    const wantPauses = 3 + (sys.length > core ? Math.floor((sys.length - core - 1) / C.EXTRAS_PER_PIECE) : 0);
    if (!sameChart(ended.value, refull) || !sameChart(a.value, refull) || (lastWalk !== null && !sameChart(b.value, lastWalk.chart))) note('M4d 1: chartSteps to its end, one step at a time, and chartOf are the same bytes', at);
    if (pauses !== wantPauses) note('M4d 1: the chart pauses after the search, the lanes, the traces and every 16 extra suns', \`\${at} (\${pauses}, wanted \${wantPauses})\`);
    lastWalk = { input: fullIn, skIn, chart: refull };
  }
  const wantCore = spec.home === true`);
swap(`const first = {};`, `const first = {};
let lastWalk = null;`);
// proof 4 (R10 / M4d repair 2): the stops, not only the seconds.
swap(`(r1 !== null && (Math.abs(r1.seconds - r2.seconds) > 1e-9 || r2.stops.some((s) => s >= core)))) different += 1; // equal-time ties (the court's ring) may be ridden the other way round`, `(r1 !== null && (Math.abs(r1.seconds - r2.seconds) > 1e-9 || r1.stops.join() !== r2.stops.join()))) different += 1; // M4d repair 2: equal times are broken by fewer stops, then the lower list place: the same stops`);
// proof 6 (M4d repair 1): a galaxy with lines and no charted anchor or seat has PLACEs (its largest group).
swap(`  // 3. (a) A dwarf with no charted sun`, `  // M4d repair 1. No charted anchor and no charted seat, but lines: the largest group of suns joined by lanes starts the chart, so there are PLACEs.
  {
    const seatCharted = Array.from(places).some((k) => k >= 0 && k < core && charted(k));
    const own = Array.from(chart.tier).slice(0, core);
    if (chart.anchors.length === 0 && !seatCharted && chart.count > 0) {
      facts.noStart.push(\`\${at}: \${own.filter((t) => t === TIER.place).length}P/\${own.filter((t) => t === TIER.outlier).length}O of \${own.length}\`);
      if (!own.includes(TIER.place)) note('M4d 6: a galaxy with lines and no charted anchor or seat has PLACEs (its largest group is the start)', at);
    }
  }
  // 3. (a) A dwarf with no charted sun`);
swap(`ms1: [] };`, `ms1: [], noStart: [] };`);
swap(`  '4: routeOf between the galaxy\\'s own suns is the same with and without the extras',`, `  '4: routeOf between the galaxy\\'s own suns is the same with and without the extras',
  'M4d 1: chartSteps to its end, one step at a time, and chartOf are the same bytes',
  'M4d 1: the chart pauses after the search, the lanes, the traces and every 16 extra suns',
  'M4d 6: a galaxy with lines and no charted anchor or seat has PLACEs (its largest group is the start)',`);
swap(`console.log(\`  lane crossing shares`, `console.log(\`  M4d repair 1, galaxies with lines and no charted anchor or seat (own suns): \${facts.noStart.join('; ') || 'none'}\`);
console.log(\`  lane crossing shares`);
fs.writeFileSync(f, t);
console.log('patched');
