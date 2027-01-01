// Where a ride's time goes: the new holes' (or with --old today's) own functions, by themselves, in ms a picture while rolling. node Temp/black-holes/where.cjs <universe> <minute> [--old]
'use strict';
const { Session } = require('node:inspector');
const { page, fold } = require('./kit.cjs');
const [N, M] = process.argv.slice(2, 4).map(Number);
const on = !process.argv.includes('--old');
const p = page(on, N, M - 0.2);
const { cycle, rails } = p.state.cosmos;
p.go(M, null);
let best = [-1, -1];
for (let k = 0; k < cycle.holes.length; k += 1) {
  if (!(rails.holeMass[k] > 1)) continue;
  let fed = 0;
  for (let i = 0; i < cycle.matter.n; i += 1) if (cycle.owner[i] === k && cycle.swallow[i] <= rails.f && cycle.swallow[i] > rails.f - 0.045) fed += 1;
  if (fed > best[1]) best = [k, fed];
}
const k = best[0];
const soft = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };
const HOME = 1 / p.own.spreadAt(M / 60);
const near = (d, span) => d - span * Math.round(d / span);
const rest = () => { for (let q = 0; q < 180; q += 1) p.go(M + q / 600, { x: 0.5, y: 0.25, z: HOME }); };
const ride = process.argv.includes('--rest') ? rest : () => { for (let q = 0; q < 180; q += 1) { const way = soft(q / 180); const by = soft(way * 2.2); p.go(M + q / 600, { x: fold(0.5 + near(rails.holeX[k] - 0.5, 1) * by, 1), y: fold(0.25 + near(rails.holeY[k] - 0.25, 0.5) * by, 0.5), z: HOME * (7 / HOME) ** way }); } };
ride(); ride();
const s = new Session();
s.connect();
const post = (m, a = {}) => new Promise((ok, no) => s.post(m, a, (e, r) => (e ? no(e) : ok(r))));
(async () => {
  await post('Profiler.enable');
  await post('Profiler.setSamplingInterval', { interval: 250 });
  await post('Profiler.start');
  for (let n = 0; n < 4; n += 1) ride();
  const { profile } = await post('Profiler.stop');
  const own = new Map();
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  profile.samples.forEach((id, n) => { const { callFrame: c } = byId.get(id); const name = `${c.functionName || '(nameless)'}:${c.lineNumber}`; own.set(name, (own.get(name) ?? 0) + profile.timeDeltas[n] / 1000); });
  const list = [...own].sort((a, b) => b[1] - a[1]);
  console.log(`COST where ${on ? 'new' : 'old'} ${N} ${M}: all ${(list.reduce((t, [, v]) => t + v, 0) / 720).toFixed(2)} ms a picture; ${list.slice(0, 34).map(([name, v]) => `${name} ${(v / 720).toFixed(2)}`).join(', ')}`);
})();
