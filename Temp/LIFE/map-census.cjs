/*
 * LIFE on the whole map: for galaxies taken evenly from a cycle's map, how many of their worlds are green at each moment, by the one law (life/worlds.ts) and each galaxy's own book, and what it costs to know. Without entering one.
 *   node Temp/LIFE/map-census.cjs --n 60 --part 1/4 --many 320 --out Temp/shots/map.json
 */
const fs = require('node:fs');
const { story } = require('../THE-DEVICE/bench.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const N = Number(opt('n', '60')), many = Number(opt('many', '320')), [part, parts] = opt('part', '1/1').split('/').map(Number);
const s = story({ w: 320, h: 180, N });
const lib = (name) => s.lib(`${name}.ts`);
const [O, G, BH, B, C, LY, P, H, F, W, SN, SF] = ['cyclical/dive', 'cyclical/galaxies', 'cyclical/book-held', 'cyclical/book', 'cyclical/cosmology', 'starfieldplus/layers', 'starfieldplus/terrain/planet', 'cyclical/home-arrival', 'cyclical/fate', '../life/worlds', 'starfieldplus/sun-now', 'cyclical/sun-fate'].map(lib);
const state = s.begin(0.4), { cosmos } = state, { cycle } = cosmos, n = cycle.matter.n;
/** Thousand million years since a galaxy lit. */
const SINCE = [0, 0.1, 0.15, 0.2, 0.3, 0.4, 0.6, 0.8, 1, 1.5, 2, 3, 4, 6, 8, 10, 13, 16, 20, 25, 30, 40, 50, 60];
const moments = Array.from({ length: 28 }, (_, i) => 0.24 + i * 0.022), ms = () => Number(process.hrtime.bigint()) / 1e6, rows = [];
for (let i = part - 1; i < many; i += parts) {
  const dot = Math.floor(((i + 0.5) / many) * n), life = O.lifeOf(cosmos, dot), fate = life?.fate ? F.fateOf(life.fate) : null, seed = G.galaxySeed(cosmos.u, cosmos.n, cycle.matter, dot);
  if (fate === null || !(fate.ignite < 0.85)) { rows.push({ dot, never: true }); continue; }
  const spec = G.specOfDot ? G.specOfDot(cycle, cycle.matter, dot, seed) : null;
  if (spec) G.rememberGalaxy(seed, spec);
  const t0 = ms(), made = G.enterGalaxy(seed), t1 = ms(), book = B.bookOf(BH.bookInput(made.systems, made.portrait.field, seed, fate)), t2 = ms();
  const greens = [];
  let worlds = 0;
  for (const sys of LY.bodiesOf(made.systems)) {
    const sun = sys.suns[0];
    if (!sun) continue;
    for (const body of sys.bodies) {
      if (body.moon !== -1 || body.planet < 0) continue;
      worlds += 1;
      const first = P.worldBasics(body, sun), k = body.system, born = book.born[k] ?? -1;
      const lit = born < 0 ? null : C.yearsAt(born / B.STEPS), dies = book.dies[k], out = born < 0 || book.end[k] === SF.END.outlives ? null : C.yearsAt(Math.max(born, dies - SN.swellsFor(dies - born, book.mass[k] >= B.HEAVY * 1000)) / B.STEPS);
      const one = W.livingWorld({ id: body.id, system: k, planet: body.planet, kind: first.kind, seed: first.seed, water: first.water, air: first.thick, living: H.LIVING[first.kind] ?? 0, light: first.light, moons: 0, suns: sys.suns.length, litAt: lit, outAt: out });
      if (one.greenAt !== null) greens.push([one.greenAt, one.endsAt]);
    }
  }
  const t3 = ms();
  G.leaveGalaxy(seed);
  // (None is green after its galaxy has been swallowed.)
  const counts = moments.map((f) => (f >= fate.swallow ? 0 : greens.filter(([a, b]) => a <= C.yearsAt(f) && (b === null || b > C.yearsAt(f))).length));
  // (...and by how long ago it lit, which is what the map goes by: `life/galaxies.ts`.)
  const lit0 = C.yearsAt(fate.ignite), end0 = C.yearsAt(fate.swallow), since = SINCE.map((y) => (lit0 + y * 1e9 >= end0 ? null : greens.filter(([a, b]) => a <= lit0 + y * 1e9 && (b === null || b > lit0 + y * 1e9)).length));
  rows.push({ dot, since, kind: spec?.kind ?? '?', ignite: fate.ignite, tau: fate.tau, swallow: fate.swallow, suns: made.systems.length, worlds, can: greens.length, first: greens.length ? Math.min(...greens.map(([a]) => a)) : null, counts, ms: [t1 - t0, t2 - t1, t3 - t2].map((v) => Math.round(v * 10) / 10) });
}
const mid = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], lit = rows.filter((r) => !r.never);
for (const kind of ['dwarf', 'spiral', 'giant']) console.log(`SINCE ${kind} ${SINCE.map((y, i) => { const of = rows.filter((r) => r.kind === kind && r.since[i] !== null).map((r) => r.since[i]); return of.length < 3 ? '-' : (of.reduce((a, b) => a + b, 0) / of.length).toFixed(1); }).join(' ')}`);
console.log(`universe ${N}, ${lit.length} of ${rows.length} galaxies light; to know one (middle): dealt ${mid(lit.map((r) => r.ms[0]))} ms, its book ${mid(lit.map((r) => r.ms[1]))}, its worlds ${mid(lit.map((r) => r.ms[2]))}`);
for (const kind of [...new Set(lit.map((r) => r.kind))]) { const of = lit.filter((r) => r.kind === kind); console.log(`  ${kind}: ${of.length}; suns ${mid(of.map((r) => r.suns))}, worlds ${mid(of.map((r) => r.worlds))}, can live ${mid(of.map((r) => r.can))} (${Math.min(...of.map((r) => r.can))} to ${Math.max(...of.map((r) => r.can))})`); }
moments.forEach((f, i) => { const alight = lit.filter((r) => r.ignite <= f && f < r.swallow); if (i % 3 === 0 && alight.length) console.log(`  minute ${(f * 10).toFixed(2)}: ${alight.length} alight, ${alight.filter((r) => r.counts[i] === 0).length} silent, green worlds in the middle one ${mid(alight.map((r) => r.counts[i]))}`); });
fs.mkdirSync(require('node:path').dirname(opt('out', 'Temp/shots/map.json')), { recursive: true });
fs.writeFileSync(opt('out', 'Temp/shots/map.json'), JSON.stringify({ N, moments, rows }));
