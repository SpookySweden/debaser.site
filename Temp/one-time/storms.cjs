/* eslint-disable */
// WHAT A STORM SHARED BY EVERYBODY WOULD STAND ON (ONE TIME 2): each run of the weather (`climate.ts` RUN) watched from its own beginning by the site's own `watch` (`storms.ts`), no viewer.
//   node Temp/one-time/storms.cjs [--worlds 12] [--from 0] [--runs 4]
// Says: how long storms live; at a run's hand-over, how many of the next run's storms are the same ones (place, birth); how far the wind has carried each one's cloud by then in either;
// how far today two watchers are apart, one from the run's start and one just come; and what a step of the weather costs beside a look at its storms.
'use strict';
const B = require('../soft-landing/lib.cjs'), arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : Number(process.argv[i + 1]); };
const L = B.loader('new', [
  ['climate.ts', 'function newRun(', 'export function newRun('],
  ['storms.ts', 'function watch(', 'export function watch('],
]);
const C = L('starfieldplus/climate.ts'), S = L('starfieldplus/storms.ts'), U = L('starfieldplus/universe.ts');
const at = (l, f) => { const s = [...l].sort((a, b) => a - b); return s.length === 0 ? NaN : s[Math.min(s.length - 1, Math.floor(s.length * f))]; }, pct = (a, b) => `${a} of ${b} (${b ? Math.round((100 * a) / b) : 0} in 100)`;
const { LAT, LON, CLIMATE_DT: DT, RUN } = C, LASTS = 25, LIVE = (s) => !s.over && s.seen >= LASTS;
const between = (a, b) => Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z)));
/** The wind at a storm's middle, as `inside.ts` lays it along the ground (the grid's own frame), and how far it carries the cloud in a step. */
function blow(grid, s) {
  const row = Math.max(0, Math.min(LAT - 1, Math.floor(((Math.asin(s.y) + Math.PI / 2) * LAT) / Math.PI))), col = ((Math.floor((Math.atan2(s.z, s.x) * LON) / (2 * Math.PI)) % LON) + LON) % LON, k = row * LON + col, [e, n] = [grid.east[k], grid.north[k]], v = Math.hypot(e, n);
  if (v < 1e-4) return [0, 0];
  const far = DT * (0.7 + 0.5 * Math.min(1, v / 0.3)); return [(e / v) * far, (n / v) * far];
}
let [climateMs, watchMs, steps] = [0, 0, 0];
/** One run from its beginning to the end of its stretch: its storms at every step. */
function lived(c, n, offset) {
  const run = C.newRun(c, n, offset), g = run.head, st = S.makeStorms(), all = [], kept = new Map(); st.key = c.system * 16 + c.planet; let id = 0;
  for (; g.tick < (n + 1) * RUN.serves;) {
    const a = performance.now(); C.stepClimate(g, c, offset); const b = performance.now(); S.watch(st, g); const d = performance.now(); climateMs += b - a; watchMs += d - b; steps += 1; st.tick = g.tick;
    st.list = st.list.filter((s) => !s.over);
    for (const s of st.list) { if (s.id === undefined) { s.id = id += 1; s.born = g.tick; s.bornAt = [s.x, s.y, s.z]; s.blown = [0, 0]; } const [e, m] = blow(g, s); s.blown[0] += e; s.blown[1] += m; s.last = g.tick; if (!all.includes(s)) all.push(s); }
    if (g.tick === (n + 1) * RUN.serves - RUN.mix / 2 || g.tick === n * RUN.serves - RUN.mix / 2 || g.tick === n * RUN.serves + 300) kept.set(g.tick, { list: st.list.map((s) => ({ id: s.id, x: s.x, y: s.y, z: s.z, size: s.size, top: s.top, seen: s.seen, born: s.born, blown: [...s.blown], over: false })), storm: g.storm.slice() });
  }
  return { all, kept, grids: null };
}
const made = U.makeUniverse(), systems = made.systems ?? made, worlds = [];
for (let k = 0; k < systems.length && worlds.length < arg('--from', 0) + arg('--worlds', 12); k += 1) for (let p = 0; p < systems[k].planets.length; p += 1) { const plain = C.conditionsOf(systems, k, p); if (plain === null) continue; const c = C.ownSeas(plain, { left: 1e9 }); if (c !== null) { worlds.push([c, p]); break; } }
const life = { ground: [], gas: [] }, ever = { ground: 0, gas: 0 }, hand = { ground: [], gas: [] }, calm = { ground: 0, gas: 0 };
for (const [c, p] of worlds.slice(arg('--from', 0))) {
  const kind = c.gas ? 'gas' : 'ground', offset = C.offsetOf(p), many = arg('--runs', 4); let was = null;
  for (let n = 40; n < 40 + many; n += 1) {
    const now = lived(c, n, offset), from = n * RUN.serves;
    for (const s of now.all) if (s.seen >= LASTS && s.last >= from) { life[kind].push(s.last - s.born); if (s.born <= from - RUN.warm + 2 && s.last >= (n + 1) * RUN.serves - 1) ever[kind] += 1; }
    if (!now.all.some((s) => s.seen >= LASTS)) calm[kind] += 1;
    if (was !== null) { const t = from - RUN.mix / 2, [A, N] = [was, now].map((r) => r.kept.get(t).list.filter(LIVE)); for (const a of A) { const b = N.reduce((x, y) => (x === null || between(a, y) < between(a, x) ? y : x), null), off = b === null ? 9 : between(a, b); hand[kind].push({ off, born: b === null ? 9999 : Math.abs(a.born - b.born), age: t - a.born, apart: b === null ? NaN : Math.hypot(a.blown[0] - b.blown[0], a.blown[1] - b.blown[1]), size: a.size }); } }
    was = now;
  }
}
for (const kind of ['ground', 'gas']) {
  const l = life[kind], h = hand[kind], same = h.filter((x) => x.off < 0.2), twin = same.filter((x) => x.born <= 5);
  console.log(`\n${kind}: ${worlds.slice(arg('--from', 0)).filter(([c]) => c.gas === (kind === 'gas')).length} worlds, ${calm[kind]} runs with no storm; ${l.length} storms named, they live ${at(l, 0.1)} / ${at(l, 0.5)} / ${at(l, 0.9)} steps (one in ten, middle, nine in ten), ${ever[kind]} through a whole run (${RUN.warm + RUN.serves} steps)`);
  console.log(`  at a hand-over ${h.length} storms stand: the next run has the same one within 0.2 radians ${pct(same.length, h.length)}; born in the same step or nearly ${pct(twin.length, h.length)}; gap of place, middle ${at(same.map((x) => x.off), 0.5).toFixed(3)}, nine in ten ${at(same.map((x) => x.off), 0.9).toFixed(3)} (a ring is ${at(h.map((x) => x.size), 0.5).toFixed(2)})`);
  console.log(`  their cloud blown apart by then, in the wind's own seconds: twins ${at(twin.map((x) => x.apart), 0.5).toFixed(2)} (nine in ten ${at(twin.map((x) => x.apart), 0.9).toFixed(2)}), older ones ${at(same.filter((x) => x.born > 5).map((x) => x.apart), 0.5).toFixed(2)} (${at(same.filter((x) => x.born > 5).map((x) => x.apart), 0.9).toFixed(2)})`);
  console.log(`JSON ${JSON.stringify({ kind, life: l, hand: h.map((x) => [x.off, x.born, x.age, x.apart].map((v) => +v.toFixed(3))), ever: ever[kind] })}`);
}
console.log(`\na step of the weather ${((1000 * climateMs) / steps).toFixed(0)} us, a look at its storms ${((1000 * watchMs) / steps).toFixed(0)} us more (${steps} steps, this computer's own clock)`);
