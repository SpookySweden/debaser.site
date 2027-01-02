/*
 * LEVEL STRIPES ACROSS A WALL where one stands within a cloud: of every picture for so many seconds how much a row differs from the two beside it, where those two agree, block by block of 24 cells, over the same from column to column (1: as rough both ways). Said: the blocks over 2, of all that have anything in them.
 *   node Temp/nebulae-live/stripes.cjs [galaxy=0] [law=now|was (every row as it is laid)] [at=0.62,0.3] [seconds=10] [out=<the worst picture>]
 */
const { ride } = require('../nebula-near/ride.cjs'), { png } = require('../NEBULAE/png.cjs'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), [W, H, B] = [600, 323, 24];
const swaps = opt.law === 'was' ? [['starfieldplus/nebula/live.ts', 'putSheet(pixels, held.whole ?? sheet);', 'putSheet(pixels, sheet);']] : [], places = (opt.at ?? '0.62,0.3').split(',').map(Number), told = [], lum = new Float32Array(W * H);
let next = 0, worst = [-1, null];
const stripes = (px) => {
  for (let k = 0; k < lum.length; k += 1) { const q = px[k]; lum[k] = 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255); }
  let [bad, all] = [0, 0];
  for (let y0 = 1; y0 + B < H; y0 += B) for (let x0 = 1; x0 + B < W; x0 += B) {
    let [rows, cols, light] = [0, 0, 0];
    // (A row's whole piece at once, so the dots of a dither, which go by turns, are evened out.)
    const row = Array.from({ length: B }, (_, j) => { let s = 0; for (let i = 0; i < B; i += 1) s += lum[(y0 + j) * W + x0 + i]; return s / B; }), col = Array.from({ length: B }, (_, i) => { let s = 0; for (let j = 0; j < B; j += 1) s += lum[(y0 + j) * W + x0 + i]; return s / B; });
    for (let n = 1; n + 1 < B; n += 1) { light += row[n]; rows += Math.max(0, Math.abs(row[n] - (row[n - 1] + row[n + 1]) / 2) - Math.abs(row[n - 1] - row[n + 1]) / 2); cols += Math.max(0, Math.abs(col[n] - (col[n - 1] + col[n + 1]) / 2) - Math.abs(col[n - 1] - col[n + 1]) / 2); }
    if (light / (B - 2) < 12) continue;
    all += 1;
    if (rows > 2 * cols + 0.15 * B) bad += 1;
  }
  return [bad, all];
};
ride({ told: '0', galaxy: opt.galaxy ?? '0', every: 34, rest: 0, stop: 0.01, past: 999, rolls: 90, thin: 7, met: 'near,inside', dark: '1', road: '1', swaps }, (p, i) => {
  while (next + 1 < places.length && i.off <= places[next + 1]) next += 1;
  if (next >= places.length || i.off > places[next]) return;
  for (let k = 0; k < Number(opt.seconds ?? 10) * 60; k += 1) { p.frame(); if (k < 60) continue; const [bad, all] = stripes(p.px); told.push([bad, all]); if (bad > worst[0]) worst = [bad, Uint32Array.from(p.px), k / 60, next]; }
  next += 1;
  if (next >= places.length) { said(); process.exit(0); }
});
said();
function said() {
  const bad = told.map((q) => q[0]).sort((a, b) => a - b);
  console.log(`STRIPES cloud ${opt.galaxy ?? 0} ${opt.law ?? 'now'}: of ${told.length} pictures ${bad.filter((q) => q >= 4).length} with stripes in four blocks or more; in the middle one ${bad[bad.length >> 1]}, one in twenty ${bad[Math.floor(bad.length * 0.95)]}, the worst ${worst[0]} of ${told[0]?.[1]} blocks, ${worst[2]?.toFixed(1)} s after the stop at ${places[worst[3]]}`);
  if (opt.out !== undefined && worst[1] !== null) png(opt.out, [worst[1]], 1, W, H, 2);
}
