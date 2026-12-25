// ONE LAND AT EVERY HEIGHT, a river's wood: how much of the ground along grown rivers is watered as each fineness of the land has it (the whole world's alone, with REGION, with COUNTRY): it should be as much.   node Temp/lands-together/widths.cjs
const B = require('./lib.cjs'); const { places } = require('../land-by-rain/stand.cjs');
/** For each of `names`' worlds and its first `many` great rivers: the share of a square 0.05 wide that is watered (over a half), [WORLD, REGION, COUNTRY]. */
function widths(L, names = ['temperate:16', 'temperate:28', 'desert:1', 'temperate:3'], many = 3) {
  const all = []; const { UNDER } = L.TL;
  for (const name of names) { const W = B.world(L, name); for (const p of places(L, W.land, 'side', many)) { B.grow(L, W.land, p.g, 0.01, 1.2); const full = new Map(W.land.kept); const [e, n] = B.axes(p.g); const share = [0, 1, 2].map((l) => { W.land.kept.clear(); for (const [k, v] of full) if (L.ball.whereIs(k).l <= l) W.land.kept.set(k, v); let on = 0, land = 0; for (let k = 0; k < 4000; k += 1) { const [u, v] = [((k * 0.7548776662) % 1) * 0.05 - 0.025, ((k * 0.5698402909) % 1) * 0.05 - 0.025]; const q = B.unit(p.g.map((c, i) => c + e[i] * u + n[i] * v)); L.TL.landUnder.read(W.w, ...q, 0.001); const [h, off, half] = [UNDER[0], UNDER[4], UNDER[5]]; if (h < 0) continue; land += 1; const w = L.banks.banksAt(W.land, ...q, h, 0.001); if (w.stream > 0.5 || (half > 0 && off < half)) on += 1; } return on / Math.max(1, land); }); W.land.kept.clear(); for (const [k, v] of full) W.land.kept.set(k, v); all.push({ name, share }); } }
  return all;
}
module.exports = { widths };
if (require.main === module) { const L = B.open('rain,life'); const all = widths(L); for (const { name, share } of all) console.log(name.padEnd(13), share.map((v) => `${(100 * v).toFixed(1)}%`).join('  ')); console.log('mean'.padEnd(13), [0, 1, 2].map((l) => `${(100 * all.reduce((s, a) => s + a.share[l], 0) / all.length).toFixed(1)}%`).join('  ')); }
