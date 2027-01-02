/** How long one galaxy takes on a quiet computer, and where the time goes: node Temp/PEOPLES/time.cjs */
const { load } = require('./load.cjs');
const { Session } = require('node:inspector');
const ST = load('app/lib/backdrops/cyclical/structure'), W = load('app/lib/life/galaxy/worlds'), H = load('app/lib/life/galaxy/history');
const list = [['spiral', 16838], ['spiral', 1000], ['giant', 50000], ['dwarf', 90000]].map(([kind, seed]) => [kind, seed, W.galaxyFacts(seed, ST.buildGalaxy(seed, { kind, heart: null }))]);
for (let round = 0; round < 3; round += 1) for (const [kind, seed, g] of list) { const t = performance.now(); H.historyOf(g); console.log(round === 0 ? 'cold' : 'warm', kind, seed, `${(performance.now() - t) | 0} ms`); }
const s = new Session();
s.connect();
s.post('Profiler.enable');
s.post('Profiler.start');
H.historyOf(list[1][2]);
s.post('Profiler.stop', (_, { profile: p }) => {
  const by = new Map(p.nodes.map((n) => [n.id, n])), own = new Map();
  p.samples.forEach((id, i) => { const f = by.get(id).callFrame, k = `${f.functionName}:${f.lineNumber}`; own.set(k, (own.get(k) ?? 0) + p.timeDeltas[i]); });
  for (const [k, v] of [...own].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(`${(v / 1000) | 0} ms ${k}`);
});
