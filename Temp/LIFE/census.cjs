/*
 * LIFE: which worlds of one galaxy can bear it, and from when to when, by the law as it is written (app/lib/life/where.ts) and the suns' own books. Nothing drawn, nothing changed.
 *   node Temp/LIFE/census.cjs [--universes 60,61,62]
 */
const { story } = require('../THE-DEVICE/bench.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const mid = (list) => { const s = [...list].sort((a, b) => a - b); return s.length === 0 ? null : s[s.length >> 1]; };
const by = (y) => (y === null ? '-' : `${(y / 1e9).toFixed(2)}`);
for (const N of opt('--universes', '60,61,62').split(',').map(Number)) {
  const s = story({ w: 320, h: 180, N });
  const [W, H, C, LY, P] = ['life/where', 'backdrops/cyclical/home-arrival', 'backdrops/cyclical/cosmology', 'backdrops/starfieldplus/layers', 'backdrops/starfieldplus/terrain/planet'].map((name) => s.lib(name.startsWith('life') ? '../life/where.ts' : `${name.replace('backdrops/', '')}.ts`));
  const { state, said } = s.sealed(0.4);
  if (state.galaxy === null || !said?.device) { console.log(`universe ${N}: no galaxy found`); continue; }
  const g = state.galaxy, { book } = s.M.livedBy(g), STEPS = 1200;
  const out = { worlds: 0, gas: 0, noAir: 0, airDry: 0, notMild: 0, tooShort: 0, green: [], kinds: {}, greenKinds: {} };
  const suns = { all: 0, withGreen: new Set() };
  LY.bodiesOf(g.systems).forEach((sys, k) => {
    const sun = sys.suns[0];
    if (sun === undefined || g.systems[k] === undefined) return;
    suns.all += 1;
    // Its sun's quiet life, read step by step out of its book.
    let [lit, out_] = [null, null];
    for (let at = 0; at <= STEPS; at += 1) { const is = s.M.sunNow(book, k, at / STEPS, s.M.newSunNow()).state; if (is === 'shining' && lit === null) lit = at; if (lit !== null && is !== 'shining') { out_ = at; break; } }
    const litAt = lit === null ? null : C.yearsAt(lit / STEPS), outAt = out_ === null ? null : C.yearsAt(out_ / STEPS);
    for (const body of sys.bodies) {
      if (body.moon !== -1 || body.kind === 'moon') continue;
      out.worlds += 1;
      if (body.kind === 'gas' || body.kind === 'anomaly') { out.gas += 1; continue; }
      const basics = P.worldBasics(body, sun, state.seed), facts = { seed: basics.seed, litAt, outAt, water: basics.water, living: H.LIVING[basics.kind] ?? 0, thick: basics.thick > 0, locked: basics.kind === 'eye' };
      out.kinds[basics.kind] = (out.kinds[basics.kind] ?? 0) + 1;
      if (!facts.thick) { out.noAir += 1; continue; }
      if (litAt === null) { out.tooShort += 1; continue; }
      const at = W.greenAt(facts);
      if (facts.water <= 0) { out.airDry += 1; continue; }
      if (W.habitability(facts, litAt + 1) < W.HABIT.line) { out.notMild += 1; continue; }
      if (outAt !== null && at >= outAt) { out.tooShort += 1; continue; }
      out.green.push({ k, kind: basics.kind, from: at, to: outAt });
      out.greenKinds[basics.kind] = (out.greenKinds[basics.kind] ?? 0) + 1;
      suns.withGreen.add(k);
    }
  });
  const from = out.green.map((one) => one.from), ends = out.green.filter((one) => one.to !== null), spans = ends.map((one) => one.to - one.from);
  console.log(`\nuniverse ${N}, galaxy ${state.seed}: ${suns.all} suns, ${out.worlds} worlds (planets); ${out.gas} with no ground, ${out.noAir} no air, ${out.airDry} no water, ${out.notMild} too little of it mild, ${out.tooShort} whose sun never lit or went too soon; ${out.green.length} can go green, round ${suns.withGreen.size} suns`);
  console.log('  kinds', JSON.stringify(out.kinds), '| green', JSON.stringify(out.greenKinds));
  console.log(`  first green at ${by(Math.min(...from))}, middle ${by(mid(from))}, last ${by(Math.max(...from))} thousand million years; ${ends.length} end with their sun, standing ${by(mid(spans))} in the middle (${by(Math.min(...spans))} to ${by(Math.max(...spans))}); ${out.green.length - ends.length} outlive the universe`);
  for (const minute of [2.5, 2.6, 2.8, 3, 3.5, 4, 5, 6, 7, 8]) { const y = C.yearsAt(minute / 10); console.log(`  minute ${minute}: ${by(y)} | green ${out.green.filter((one) => one.from <= y && (one.to === null || one.to > y)).length}, not yet ${out.green.filter((one) => one.from > y).length}, over ${out.green.filter((one) => one.to !== null && one.to <= y).length}`); }
}
