// WORLDS BY THEIR SUN: the worlds its stills and its check look at, by what they are and how hot their sun is.
//   node Temp/by-sun/worlds.cjs            lists, for each band of suns, how many worlds of each kind there are
const { load } = require('../terrain-readable/lib.cjs');
const BANDS = [['RED SUN', 0, 0.1], ['ORANGE SUN', 0.1, 0.22], ['SUN LIKE OURS', 0.35, 0.45], ['HOT SUN', 0.7, 1.01]];
/** Every rocky world: its id, kind, sun's heat, sea. */
function worldsOf(L) {
  const out = [];
  const all = L.Bo.makeBodies(L.systems);
  for (let k = 0; k < all.length; k += 1) for (const b of all[k].bodies) {
    if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue;
    const h = L.PLANET.hueWorldOf(b, all[k].suns[0]);
    out.push({ id: b.id, kind: h.kind, heat: all[k].suns[0].heat, water: h.water, thick: h.thick, light: L.PLANET.lightOf(all[k].suns[0].heat, b.starDistance), look: L.HUE.hueOf(h).look, hw: h, tone: L.systems[k].planets[b.planet].tone });
  }
  return out;
}
/** The first `many` worlds of a kind in each band, those in their natural colours first. */
function picked(L, kind, many = 1) {
  const all = worldsOf(L);
  return BANDS.flatMap(([words, lo, hi]) => all.filter((w) => w.kind === kind && w.heat >= lo && w.heat < hi && (kind !== 'temperate' || (w.water > 0.3 && w.water < 0.7))).sort((a, b) => ['not', 'graded', 'fully'].indexOf(a.look) - ['not', 'graded', 'fully'].indexOf(b.look)).slice(0, many).map((w) => ({ ...w, words })));
}
module.exports = { BANDS, worldsOf, picked };
if (require.main === module) {
  const all = worldsOf(load());
  for (const [words, lo, hi] of BANDS) { const n = {}; for (const w of all) if (w.heat >= lo && w.heat < hi) n[`${w.kind}/${w.look}`] = (n[`${w.kind}/${w.look}`] ?? 0) + 1; console.log(words, JSON.stringify(n)); }
}
