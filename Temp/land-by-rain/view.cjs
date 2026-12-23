// Stills of the grown land in the site's own picture (terrain-readable's bench: terrainDraw, its weather, his canvas), today's ground beside it.
//   node Temp/land-by-rain/view.cjs out.png [--kind temperate --nth 11] [--aways 3,1.4,1.1,1.03,1.014] [--read 1] [--spot 0 | --place '[[x,y,z],[heading]]'] [--only new] [--no-clouds]
// Every row a height; left today's ground, right the grown land. All the pieces a fall to there would have asked for are grown first.
const path = require('node:path'); const sharp = require('sharp');
const bench = require('../terrain-readable/lib.cjs'); const { rgb } = require('../terrain-readable/film.cjs');
const { TERRAIN } = bench;
/** The bench's own site code with the grown land's beside it, in one set of files. */
function withLand(opts) { const L = bench.load(opts); const of = (n) => L.get(path.join(TERRAIN, 'grown', `${n}.ts`)); for (const n of ['switch', 'ball', 'grid', 'pieces', 'ask', 'ground', 'live', 'helper']) L[n] = of(n); L.T.facePoint = L.TL.facePoint; return L; }
/** The land read by the tiles from now on: `land` as far as it is grown. */
const readBy = (L, land) => { L.switch.GROWN.rain = land !== null; L.switch.landHand.asked = true; L.TL.landUnder.read = land === null ? null : (w, x, y, z, wide) => L.ground.groundAt(land, x, y, z, wide); };
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
/** A river to look along: the place and the way ahead (up its valley, a little across). */
function alongRiver(L, land, nth = 0) {
  const { spots } = require('./lib.cjs'); const q = spots(L, land, nth + 1)[nth]; const { world } = land; let c = L.ball.cellAt(...q); let e = c; for (let k = 0; k < 3 && world.rec[e] >= 0; k += 1) e = world.rec[e];
  const to = [...world.at.subarray(e * 3, e * 3 + 3)]; let t = q.map((v, i) => v - to[i]); const d = t[0] * q[0] + t[1] * q[1] + t[2] * q[2]; t = unit(t.map((v, i) => v - d * q[i])); return { g: q, t };
}
module.exports = { withLand, readBy, alongRiver, bench, rgb };
if (require.main === module) (async () => {
  const args = process.argv.slice(2); const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }; const kind = opt('kind', 'temperate'), nth = +opt('nth', 11);
  const L = withLand(); L.FIN.READ.on = opt('read', '1') === '1'; const { w } = bench.worldOf(L, kind, nth); const land = L.pieces.makeLand(w); land.world = L.pieces.whole(L.pieces.worldSteps(w));
  const over = opt('place', '') === '' ? alongRiver(L, land, +opt('spot', 0)) : (([g, t]) => ({ g: unit(g), t: unit(t) }))(JSON.parse(opt('place'))); const W = 480, H = 270, S = 2; const only = opt('only', ''); const cols = only === '' ? ['old', 'new'] : [only]; const rows = opt('aways', '3,1.4,1.1,1.03,1.014').split(',').map(Number); const parts = [];
  for (const [r, away] of rows.entries()) for (const [c, who] of cols.entries()) {
    const from = performance.now(); if (who === 'new') for (const n of L.live.wantedAt(over.g, away - 1, 1.6)) L.pieces.whole(L.pieces.pieceSteps(land, n)); const grown = performance.now() - from; readBy(L, who === 'new' ? land : null);
    let last = null; bench.fly(L, { kind, nth, path: 'still', frames: 1, away, over, clouds: !args.includes('--no-clouds') }, (f) => { last = f; });
    console.log(`${who} ${away}: ${land.kept.size} pieces (${grown.toFixed(0)} ms), ${last.stats.tiles} tiles, deepest ${last.stats.deepest}, ${(performance.now() - from).toFixed(0)} ms`);
    parts.push({ input: await sharp(rgb(last.px, W, H, S), { raw: { width: W * S, height: H * S, channels: 3 } }).png().toBuffer(), left: c * (W * S + 8), top: r * (H * S + 8) });
  }
  await sharp({ create: { width: cols.length * (W * S + 8) - 8, height: rows.length * (H * S + 8) - 8, channels: 3, background: '#000' } }).composite(parts).png().toFile(args[0]);
})();
