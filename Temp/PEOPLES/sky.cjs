/**
 * GALAXIES OF THE REAL SKY, each with its own suns' dates: patches of one cycle's map, their suns' births and ends out of the galaxy's own book (`cyclical/book.ts`), at a minute of the hour.
 *   const { skyGalaxies } = require('./sky.cjs');  skyGalaxies({ cycle: 420, count: 60, minutes: [2.6, 3, 4, 5, 6] })  ->  [{ kind, seed, patch, minute, from, galaxy }]
 *   node Temp/PEOPLES/sky.cjs [count]      says what it found: how many worlds are green in each, at its minute
 * The hour's clock is the map's (f from 0 to 1 is 0 to 10 of the minutes people speak of: f = minute / 10).
 */
const { load } = require('./load.cjs');
const CY = 'app/lib/backdrops/cyclical/';
const R = load(`${CY}rails`), P = load(`${CY}places`), B = load(`${CY}book`), ST = load(`${CY}structure`), LY = load(`${CY}layout`), FI = load(`${CY}field`), CO = load(`${CY}cosmology`), SF = load(`${CY}sun-fate`);
const U = load('app/lib/backdrops/starfieldplus/universe'), SN = load('app/lib/backdrops/starfieldplus/sun-now');
const W = load('app/lib/life/galaxy/worlds'), RE = load('app/lib/life/galaxy/realm');

function skyGalaxies({ cycle = 420, count = 60, minutes = [2.6, 3, 4, 5, 6], part = 1, parts = 1 } = {}) {
  const sky = R.makeCycle(0, cycle, { detail: 'low' });
  const rails = R.patchRailsOf(sky), places = P.placesOf(sky);
  const all = places.kind.length, out = [];
  // (Patches by a stride that shares nothing with the map's width, so they lie all over it.)
  for (let n = 0, seen = 0; n < all && seen < count; n += 1) {
    const patch = (n * 2_654_435 + 97) % all;
    const kind = P.KIND_IDS[places.kind[patch]];
    if (kind === undefined || !(rails.ignite[patch] > 0 && rails.ignite[patch] < 0.85)) continue;
    const minute = minutes[seen % minutes.length];
    seen += 1;
    if ((seen - 1) % parts !== part - 1) continue;
    const seed = R.hash(1205, 12, 0, cycle, patch % 190, Math.floor(patch / 190));
    const built = ST.buildGalaxy(seed, { kind, heart: P.heartOf(kind, seed) });
    const field = FI.fieldFor(kind, seed, LY.RADIUS[kind], 'young');
    const deal = U.seeded(R.hash(1205, 77, cycle, patch))();
    const tau = P.PLACE_IDS[places.place[patch]] === 'void' ? 0.12 + 0.08 * deal : 0.035 + 0.025 * deal;
    const book = B.bookOf({ seed, suns: built.systems, gas: (s) => field.at(s.x, s.y, s.z).gas, from: rails.ignite[patch], tau, until: Math.min(rails.swallow[patch], 0.85) });
    const lit = (k) => {
      const born = book.born[k] ?? -1;
      if (born < 0) return { from: null, to: null };
      const from = CO.yearsAt(born / B.STEPS);
      if (book.end[k] === SF.END.outlives) return { from, to: null };
      const dies = book.dies[k];
      return { from, to: CO.yearsAt(Math.max(born, dies - SN.swellsFor(dies - born, book.mass[k] >= B.HEAVY * 1000)) / B.STEPS) };
    };
    out.push({ kind, seed, patch, minute, lights: rails.ignite[patch] * 10, from: Math.round(CO.yearsAt(minute / 10)), galaxy: W.galaxyFacts(seed, built, lit) });
  }
  return out;
}
module.exports = { skyGalaxies };
if (require.main === module) {
  for (const g of skyGalaxies({ count: Number(process.argv[2] ?? 20) })) {
    const realm = RE.realmOf(g.galaxy, g.from);
    console.log(`${g.kind} ${g.seed} patch ${g.patch}: lights at minute ${g.lights.toFixed(2)}, looked at in minute ${g.minute} (${(g.from / 1e9).toFixed(2)} billion years): ${realm.places.filter((p) => p.green > 0).length} green of ${realm.places.length} suns, ready ${realm.places.reduce((a, p) => a + p.ready, 0).toFixed(1)}`);
  }
}
