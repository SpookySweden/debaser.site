/** RED GLOW: the meetings after the turn, and which would still have a galaxy left to light. */
const { load } = require('./kit.cjs');
const { R, G, P } = load(undefined, 'now');
for (let n = 420; n < 424; n += 1) {
  const c = R.makeCycle(0, n, { detail: 'high' });
  const all = G.meetingsOf(c);
  const kept = G.keptOf(all);
  const late = all.filter((m) => m.start >= 0.6);
  const by = (list) => [0.28, 0.4, 0.5, 0.6, 0.7, 0.8].map((a, i, l) => list.filter((m) => m.start >= a && m.start < (l[i + 1] ?? 1)).length).join('/');
  console.log(n, 'all', all.length, by(all), 'kept', kept.length, by(kept), 'late both lit', late.filter((m) => m.tally === 'A').length, 'late lighter>=spiral', late.filter((m) => m.lighter >= 1).length, 'late major', late.filter((m) => m.major).length);
}
