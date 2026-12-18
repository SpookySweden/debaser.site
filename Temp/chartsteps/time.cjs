/**
 * M4d proof 3: how long each piece of the chart's work takes (the time between two pauses of `chartSteps`), on the hook-up check's 21
 * galaxies. Run alone, nothing beside it (heavy-step --alone / --worker-only), after the hook-up check's compile line:
 *   npx tsc app/lib/backdrops/cyclical/structure.ts app/lib/backdrops/cyclical/chart.ts app/lib/backdrops/cyclical/skeleton.ts --outDir Temp/chart-hookup-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/chartsteps/time.cjs
 * Printed, with the verdict on the bound (R12): any one piece at most 5 ms at the worst and 3 ms on average; stage two of a spiral: aim 1.5 ms on
 * average and 3 ms at the worst (printed; missing the aim lands if the piece rule holds). Two figures: "first" (the first walk of each galaxy, the
 * page's own order, JIT cold for the first few) and "warm" (the least of 7 walks of each piece).
 */
const path = require('node:path');
const OUT = process.env.CHART_HOOKUP_OUT || path.join(__dirname, '..', 'chart-hookup-out');
const ST = require(path.join(OUT, 'cyclical', 'structure.js'));
const SK = require(path.join(OUT, 'cyclical', 'skeleton.js'));
const LY = require(path.join(OUT, 'cyclical', 'layout.js'));
const SE = require(path.join(OUT, 'cyclical', 'seats.js'));
const C = require(path.join(OUT, 'cyclical', 'chart.js'));

const jobs = [];
for (let i = 0; i < 10; i += 1) jobs.push(['spiral', 1000 + 7919 * i]);
for (let i = 0; i < 5; i += 1) jobs.push(['giant', 50000 + 104729 * i]);
for (let i = 0; i < 5; i += 1) jobs.push(['dwarf', 90000 + 1299709 * i]);
jobs.push(['spiral', 1998, { kind: 'spiral', heart: { r: 10, suns: 4000000 }, home: true, tilt: 0 }]);

const REPEAT = 7;
const inputs = jobs.map(([kind, seed, own]) => {
  const spec = own ?? { kind, heart: null };
  const built = ST.finishBuild(ST.buildSteps(seed, spec));
  const heartR = kind === 'dwarf' ? 0 : spec.heart ? spec.heart.r : LY.heartRadius(kind, seed);
  const skeleton = SK.skeletonOf(kind, seed, LY.RADIUS[kind], heartR);
  const sys = built.systems;
  const places = SE.seatPlaces(skeleton, spec.home === true ? sys.length : Math.min(sys.length, LY.COUNTS[kind]));
  const skIn = { seats: skeleton.seats, trunks: skeleton.edges.map(([a, b]) => [a, b]), roughAt: skeleton.roughAt };
  const core = built.structure.chart.core;
  const charted = (list) => Uint8Array.from(list, (s) => (skeleton.roughAt(s.x, s.y, s.z) < 0.5 ? 1 : 0));
  const ownIn = { kind, systems: sys.slice(0, core), holes: built.holes, seats: places, charted: charted(sys.slice(0, core)) };
  const fullIn = { ...ownIn, systems: sys, charted: charted(sys), core };
  return { name: `${kind[0]}${seed}${own ? 'H' : ''}`, kind, skIn, ownIn, fullIn };
});

/** The seconds of each piece of one walk. */
const walk = (input, skIn) => {
  const pieces = [];
  const steps = C.chartSteps(input, skIn);
  for (;;) {
    const t0 = performance.now();
    const step = steps.next();
    pieces.push(performance.now() - t0);
    if (step.done) return pieces;
  }
};
const total = (input, skIn) => {
  const t0 = performance.now();
  C.chartOf(input, skIn);
  return performance.now() - t0;
};

const first = inputs.map((x) => walk(x.fullIn, x.skIn));
const warm = inputs.map((x) => {
  let best = null;
  for (let r = 0; r < REPEAT; r += 1) {
    const w = walk(x.fullIn, x.skIn);
    best = best === null ? w : best.map((v, i) => Math.min(v, w[i]));
  }
  return best;
});
const mean = (xs) => xs.reduce((p, q) => p + q, 0) / Math.max(1, xs.length);
const f = (v) => v.toFixed(2);
for (const [label, rows] of [['first', first], ['warm', warm]]) {
  const all = rows.flat();
  console.log(`${label}: ${all.length} pieces over ${rows.length} galaxies; largest ${f(Math.max(...all))} ms, mean piece ${f(mean(all))} ms; the largest piece of each galaxy: ${rows.map((r) => f(Math.max(...r))).join(' ')}`);
}
const names = ['search', 'trunks+lanes', 'traces', 'extras 1-16 (+ more)...'];
for (const [i, row] of warm.entries()) console.log(`  ${inputs[i].name}: ${row.map(f).join(' ')} (${names.slice(0, 3).join(' | ')} | stage-two pieces | the last: extras + arrays + tiers)`);
// Stage two in all: the chart of every laid sun less the chart of the galaxy's own suns alone (the same stage one), a spiral's 96 extras.
const two = inputs.map((x, i) => {
  let own = Infinity;
  let full = Infinity;
  for (let r = 0; r < REPEAT; r += 1) {
    own = Math.min(own, total(x.ownIn, x.skIn));
    full = Math.min(full, total(x.fullIn, x.skIn));
  }
  return { name: x.name, kind: x.kind, own, full, extra: full - own };
});
for (const t of two) console.log(`  ${t.name}: whole chart ${f(t.full)} ms, own suns alone ${f(t.own)} ms, stage two ${f(t.extra)} ms`);
const sp = two.filter((t) => t.kind === 'spiral' && !t.name.endsWith('H'));
console.log(`stage two, a dealt spiral (warm): mean ${f(mean(sp.map((t) => t.extra)))} ms, worst ${f(Math.max(...sp.map((t) => t.extra)))} ms (aim 1.5 / 3)`);
console.log(`the whole chart (printed, not judged): mean ${f(mean(two.map((t) => t.full)))} ms, worst ${f(Math.max(...two.map((t) => t.full)))} ms (warm)`);
const ok = [first, warm].map((rows) => {
  const all = rows.flat();
  return Math.max(...all) <= 5 && mean(all) <= 3;
});
console.log(`the bound (largest piece at most 5 ms, mean piece at most 3 ms): first ${ok[0] ? 'INSIDE' : 'OVER'}, warm ${ok[1] ? 'INSIDE' : 'OVER'}`);
process.exit(ok[1] ? 0 : 1);
