// Which step of the new holes costs what, rolling: each timed by itself in every picture of `cost.cjs`'s ride; the middle picture, the dearest twentieth, and by how near one is. node Temp/black-holes/steps.cjs <universe:minute> [...] [--anew]
'use strict';
process.env.WATCH ??= 'real';
const { page, fold } = require('./kit.cjs');
const now = () => Number(process.hrtime.bigint()) / 1e6;
const mean = (v) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
const soft = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };
const near = (d, span) => d - span * Math.round(d / span);
const rows = { old: [], new: [] };
const rest = { old: [], new: [] };
const steps = new Map();
const counts = [];
/** A function of a file, timed: what it calls of the others here is not counted twice. */
let inside = [];
function timed(module, name, as = name) {
  const real = module[name];
  if (typeof real !== 'function') throw new Error(`no ${name}`);
  module[name] = (...a) => {
    const t = now();
    inside.push(0);
    try { return real(...a); } finally {
      const all = now() - t;
      const others = inside.pop();
      if (inside.length > 0) inside[inside.length - 1] += all;
      steps.set(as, (steps.get(as) ?? 0) + all - others);
    }
  };
}
const ANEW = process.argv.includes('--anew');
for (const which of process.argv.slice(2).filter((v) => /^\d+:/.test(v))) {
  const [N, M] = which.split(':').map(Number);
  const sides = [false, true].map((on) => page(on, N, M - 0.2));
  // (--anew: every tiny ring worked out anew in every picture of a roll, as it was before they were carried along.)
  if (ANEW) sides[1].own.lib('cyclical/one-hole-map.ts').TINY.rolls = false;
  sides.forEach((p) => p.go(M, null));
  const { cycle, rails } = sides[1].state.cosmos;
  let best = [-1, -1];
  for (let k = 0; k < cycle.holes.length; k += 1) {
    if (!(rails.holeMass[k] > 1)) continue;
    let fed = 0;
    for (let i = 0; i < cycle.matter.n; i += 1) if (cycle.owner[i] === k && cycle.swallow[i] <= rails.f && cycle.swallow[i] > rails.f - 0.045) fed += 1;
    if (fed > best[1]) best = [k, fed];
  }
  const k = best[0];
  const HOME = 1 / sides[1].own.spreadAt(M / 60);
  const { own } = sides[1];
  const [MAP, DEEP] = [own.lib('cyclical/one-hole-map.ts'), own.lib('cyclical/one-hole-deep.ts')];
  const ride = (p, keep) => {
    const { rails: r } = p.state.cosmos;
    for (let q = 0; q < 420; q += 1) {
      const s = q / 60;
      const way = s < 1 ? 0 : s < 4 ? soft((s - 1) / 3) : s < 5.5 ? 1 : 1 - soft((s - 5.5) / 1.5);
      const by = soft(way * 2.2);
      const cam = { x: fold(0.5 + near(r.holeX[k] - 0.5, 1) * by, 1), y: fold(0.25 + near(r.holeY[k] - 0.25, 0.5) * by, 0.5), z: HOME * (7 / HOME) ** way };
      steps.clear();
      const t = now();
      p.go(M + s / 10, cam);
      const ms = now() - t;
      if (q >= 6 && keep !== null && s < 1) rest[keep === rows.old ? 'old' : 'new'].push({ ms, z: cam.z, s, steps: Object.fromEntries(steps) });
      if (q >= 6 && keep === rows.new && s < 1) { const { shown } = MAP.LAST; counts.push([MAP.tiniesWorked(cycle), shown.filter((o) => o.then !== undefined).length, shown.filter((o) => o.then === undefined).length]); }
      if (q >= 6 && keep !== null && !(s < 1) && !(s >= 4.1 && s < 5.5)) keep.push({ ms, z: cam.z, s, steps: Object.fromEntries(steps) });
    }
  };
  ride(sides[0], null);
  ride(sides[1], null);
  for (const name of ['shownNow', 'behindsOf', 'gatherBehind', 'glassesInto', 'givingWay', 'fallingAt', 'bendRound', 'layBehinds', 'drawBodies', 'bodiesAhead']) timed(MAP, name);
  timed(DEEP, 'layHeld', 'layHeld (galaxies near by, each bent by itself)');
  // (--fine: what the rings' own step is made of. Each call is timed, so go by the shares.)
  if (process.argv.includes('--fine')) {
    const [ONE, FAST] = [own.lib('cyclical/one-hole.ts'), own.lib('cyclical/one-hole-fast.ts')];
    for (const name of ['onlySeen', 'layList', 'layDots', 'layDiscs']) timed(ONE, name);
    for (const name of ['begin', 'lay', 'done']) timed(FAST, name, `kernel ${name}`);
  }
  for (let n = 0; n < 2; n += 1) for (const q of n === 0 ? [0, 1] : [1, 0]) ride(sides[q], rows[q === 0 ? 'old' : 'new']);
}
const at = (list, u) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(u * list.length))];
const say = (name, from, was) => {
  const names = [...new Set(from.flatMap((r) => Object.keys(r.steps)))];
  const list = names.map((n) => [n, mean(from.map((r) => r.steps[n] ?? 0))]).sort((a, b) => b[1] - a[1]);
  const all = list.reduce((sum, [, v]) => sum + v, 0);
  console.log(`STEPS ${name}: ${from.length} pictures, ${mean(from.map((r) => r.ms)).toFixed(2)} ms (old holes ${mean(was.map((r) => r.ms)).toFixed(2)}); the new steps together ${all.toFixed(2)}: ${list.filter(([, v]) => v >= 0.02).map(([n, v]) => `${n} ${v.toFixed(2)}`).join(', ')}`);
};
const ms = (list) => list.map((r) => r.ms);
const [oldTop, newTop] = [at(ms(rows.old), 0.95), at(ms(rows.new), 0.95)];
console.log(`STEPS rolling${ANEW ? ' (every ring anew)' : ''}: in the middle old ${at(ms(rows.old), 0.5).toFixed(2)}, new ${at(ms(rows.new), 0.5).toFixed(2)}; one in twenty old ${oldTop.toFixed(2)}, new ${newTop.toFixed(2)}`);
say('the map at rest', rest.new, rest.old);
console.log(`STEPS the map at rest: ${[0, 1, 2].map((n) => mean(counts.map((c) => c[n])).toFixed(1)).join(', ')}: small rings worked out in a picture, small rings there are, large ones`);
say('the map at rest, its dearest twentieth', rest.new.filter((r) => r.ms >= at(ms(rest.new), 0.95)), rest.old.filter((r) => r.ms >= at(ms(rest.old), 0.95)));
console.log(`STEPS the map at rest: in the middle old ${at(ms(rest.old), 0.5).toFixed(2)}, new ${at(ms(rest.new), 0.5).toFixed(2)}; one in twenty old ${at(ms(rest.old), 0.95).toFixed(2)}, new ${at(ms(rest.new), 0.95).toFixed(2)}`);
say('all rolling pictures', rows.new, rows.old);
say('the dearest twentieth', rows.new.filter((r) => r.ms >= newTop), rows.old.filter((r) => r.ms >= oldTop));
for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5.5], [5.5, 9]]) {
  const pick = (list) => list.filter((r) => r.z >= a && r.z < b);
  if (pick(rows.new).length > 10) say(`zoom ${a} to ${b}`, pick(rows.new), pick(rows.old));
}
const top = [...rows.new].sort((a, b) => b.ms - a.ms).slice(0, Math.ceil(rows.new.length / 20));
const spread = new Map();
for (const r of top) { const z = r.z < 1 ? 'under 1' : r.z < 2 ? '1-2' : r.z < 3 ? '2-3' : r.z < 4 ? '3-4' : r.z < 5.5 ? '4-5.5' : 'over 5.5'; spread.set(z, (spread.get(z) ?? 0) + 1); }
console.log(`STEPS where the dearest twentieth stand: ${[...spread].map(([z, n]) => `zoom ${z}: ${n}`).join(', ')}`);
