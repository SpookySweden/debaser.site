// THE SMALL GULLIES (feedback of 07:55Z): how straight the cut samples of a grown piece run, how many dents stand alone, and how much ground is ridge and side valley; and a picture from above.
//   node Temp/land-by-rain/gullies.cjs [--kind temperate --nth 11] [--levels 1,2,3] [--out folder] [--spots 2]
// The water's own way can't tell a scratch from a brook (over three samples any line on a grid lies on one of its eight directions four times in ten), so the ground itself is asked, small waters only (no drawn river within three samples):
// (Low country only: a range has the world's own crags, which are no scratches of ours. RANGES=1: the ranges alone.)
// NOTCH: a sample that lies under the middle of its two neighbours, left and right, up and down or slantwise, by a tenth or more of the fall those three samples may have, and by six tenths of what it lies under the two three samples off (a valley's sides rise on: a third or less there): a bed one sample wide. STRAIGHT: a notch with notches one, two and three
// samples on in one of the grid's eight directions. DENT: a sample lower than the four beside it by half as much: a bed that runs slantwise is a row of them. All in a thousand samples of land. RIDGES: the share of the land that stands out over, or lies under, the mean of the ground four samples round it.
const { load, worldOf, grow, spots } = require('./lib.cjs');
/** What the grown ground `g` of a piece says, over its own ground. */
function gullies(L, land, name) {
  const B = L.ball, N = B.GROWS; land.kept.delete(name); grow(L, land, name); const { g, lines, range } = land.spare.at(-1); const { l } = B.whereIs(name); const lean = [0, 0.03, 0.0125, 0.004][l];
  const notch = new Uint8Array(N * N); const D = [1, N, N + 1, N - 1]; const got = { land: 0, notch: 0, straight: 0, dent: 0, ridges: 0 }; const h = (i) => Math.max(0, g[i]);
  const own = (call) => { for (let y = B.PAD; y < N - B.PAD; y += 1) for (let x = B.PAD; x < N - B.PAD; x += 1) { const i = y * N + x; if (g[i] > 2e-3 && lines.all[i] < -3 && (range === undefined || (process.env.RANGES ? range[i] > 0.5 : range[i] < 0.05))) call(i); } };
  own((i) => { got.land += 1; for (const [k, d] of D.entries()) { const c = (h(i - d) + h(i + d)) / 2 - h(i); if (c > 0.1 * lean * (k < 2 ? 1 : Math.SQRT2) && c > 0.6 * ((h(i - 3 * d) + h(i + 3 * d)) / 2 - h(i))) notch[i] = 1; } let low = Infinity, m = 0; for (const [k, d] of D.entries()) { if (k < 2) low = Math.min(low, h(i + d), h(i - d)); m += h(i + 4 * d) + h(i - 4 * d); } if (low - h(i) > 0.05 * lean) got.dent += 1; if (Math.abs(m / 8 - h(i)) > 0.3 * lean) got.ridges += 1; });
  own((i) => { if (notch[i] === 0) return; got.notch += 1; if (D.some((d) => (notch[i + d] && notch[i + 2 * d] && notch[i + 3 * d]) || (notch[i - d] && notch[i - 2 * d] && notch[i - 3 * d]))) got.straight += 1; });
  return got;
}
module.exports = { gullies };
if (require.main === module) (async () => {
  const path = require('node:path'); const sharp = require('sharp'); const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
  const L = load(); const kind = opt('kind', 'temperate'), nth = +opt('nth', 11); const w = worldOf(L, kind, nth); const land = L.pieces.makeLand(w); land.world = L.pieces.whole(L.pieces.worldSteps(w)); const B = L.ball, N = B.GROWS; const t = spots(L, land, +opt('spots', 1));
  const M = 640, GAP = 8; const levels = opt('levels', '1,2').split(',').map(Number); const px = Buffer.alloc((M + GAP) * levels.length * M * t.length * 3, 8); const W = (M + GAP) * levels.length;
  for (const [k, q] of t.entries()) for (const [c, l] of levels.entries()) {
    const name = B.pieceAt(l, ...q); for (const p of L.pieces.parentsOf(name)) grow(L, land, p); const from = performance.now(); const r = gullies(L, land, name); const ms = performance.now() - from; const { g, lines } = land.spare.at(-1);
    const k1 = (v) => ((1000 * v) / r.land).toFixed(1); console.log(`${kind} ${nth} ${B.NAMES[l].padEnd(8)} notch ${k1(r.notch)} straight ${k1(r.straight)} dent ${k1(r.dent)} ridges ${((100 * r.ridges) / r.land).toFixed(0)}% (${ms.toFixed(0)} ms)`);
    const step = L.rain.RAIN.lean * (B.SIZE[l] / 2.35e-4); const at = (x, y) => Math.max(0, L.grid.read(g, N, x, y));
    for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const u = B.PAD + (x / M) * B.CORE, v = B.PAD + (1 - y / M) * B.CORE; const h = L.grid.read(g, N, u, v); const light = 1 + (0.55 * (at(u + 0.6, v - 0.6) - at(u - 0.6, v + 0.6))) / (1.7 * step); const river = L.grid.read(lines.all, N, u, v) > 0; const s = Math.max(0.3, Math.min(1.45, light)); const col = h <= 0 ? [40, 70, 120] : river ? [90, 160, 205] : [175 * s, 165 * s, 130 * s]; const o = ((y + k * M) * W + x + c * (M + GAP)) * 3; for (let i = 0; i < 3; i += 1) px[o + i] = Math.min(255, col[i]); }
  }
  const out = path.join(opt('out', '/tmp'), `gullies-${kind}-${nth}.png`); await sharp(px, { raw: { width: W, height: M * t.length, channels: 3 } }).png().toFile(out); console.log(out);
})();
