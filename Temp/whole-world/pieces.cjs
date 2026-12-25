// The finer land as separate PIECES of 128 samples (176 grown, 24 thrown away all round), as LAND BY RAIN has them: how long one takes, and how well two that know nothing of each other agree where they meet.
// node Temp/whole-world/pieces.cjs --spot x/y/z --river x,y
const fs = require('node:fs'), path = require('node:path'), T = require('./ladder.cjs'); const OUT = path.join(__dirname, '..', 'paper-fits', 'out'); fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, q0 = opt('spot').split('/').map(Number), [rx, ry] = opt('river').split(',').map(Number);
const B = T.base('temperate', 11, q0); B.rivers = T.countryRivers(B, 1200000, Number(opt('from', 4)) * 3.86e7); const N = 176, CORE = 128, PAD = 24, BAND = 10, out = [];
let P = T.finer(B, { name: '768 m', n: 768, cell: 768, cx: 0, cy: 0, seed: 501, least: Number(opt('from', 4)) * 768 * 768 });
const STEPS = [[96, 502, Number(opt('from', 4)) * 96 * 96], [12, 503, 1e5]]; const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
// (First the 768 m step itself in pieces out of the ball, then each finer one out of a wide window of the one before.)
const test = (parent, cell, seed, least, cx, cy, wide) => {
  const side = CORE * cell, i0 = Math.floor(cx / side), j0 = Math.floor(cy / side), got = new Map(), took = [];
  for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) { const X = T.finer(parent, { name: `${cell}`, n: N, cell, cx: (i0 + i + 0.5) * side, cy: (j0 + j + 0.5) * side, seed, least }); took.push(X.took); got.set(`${i},${j}`, X); }
  // Along every joint: both pieces' heights within the band, and the light they would throw: how much their slopes differ; and every river that crosses, does it go on.
  const off = [], slope = [], at = (X, x, y) => T.readZ(X, x, y); let [cross, broken, bigCross, bigBroken] = [0, 0, 0, 0];
  const joint = (U, V, along) => { for (let s = 0; s < CORE; s += 1) for (let b = -BAND; b <= BAND; b += 5) { const x = along ? U.x0 + (PAD + CORE + b) * cell : U.x0 + (PAD + s) * cell, y = along ? U.y0 + (PAD + s) * cell : U.y0 + (PAD + CORE + b) * cell; off.push(Math.abs(at(U, x, y) - at(V, x, y))); slope.push(Math.abs((at(U, x + cell, y) - at(U, x - cell, y) - at(V, x + cell, y) + at(V, x - cell, y)) / (2 * cell))); }
    for (let s = 2; s < CORE - 2; s += 1) { const k = along ? (PAD + s) * N + PAD + CORE : (PAD + CORE) * N + PAD + s, w = U.area[k]; if (w < 60 * cell * cell || U.Z[k] <= 0) continue; const mine = [-1, 1].every((d) => U.area[along ? k + d * N : k + d] <= w); if (!mine) continue; const big = w > 1500 * cell * cell; cross += 1; if (big) bigCross += 1; const x = U.x0 + (k % N) * cell, y = U.y0 + ((k / N) | 0) * cell, i = Math.round((x - V.x0) / cell), j = Math.round((y - V.y0) / cell); let ok = false; for (let b = -3; b <= 3; b += 1) for (let a = -3; a <= 3; a += 1) if (V.area[(j + b) * N + i + a] > w * 0.5) ok = true; if (!ok) { broken += 1; if (big) bigBroken += 1; } } };
  for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 0; i += 1) { joint(got.get(`${i},${j}`), got.get(`${i + 1},${j}`), true); joint(got.get(`${j},${i}`), got.get(`${j},${i + 1}`), false); }
  off.sort((a, b) => a - b); slope.sort((a, b) => a - b); const r = (v) => Math.round(v * 1000) / 1000;
  const o = { sample_m: cell, a_piece_ms: { middle: med(took), slowest: Math.max(...took) }, joint: { off_m: { middle: r(off[off.length >> 1]), one_in_20: r(off[Math.floor(off.length * 0.95)]) }, slope: { middle: r(slope[slope.length >> 1]), one_in_20: r(slope[Math.floor(slope.length * 0.95)]) } }, waters_across: cross, not_found_beyond: broken, great_ones: bigCross, great_not_found: bigBroken }; console.log(JSON.stringify(o)); out.push(o); void wide;
};
test(B, 768, 501, 2.4e7, rx, ry); for (const [cell, seed, least] of STEPS) { test(P, cell, seed, least, rx, ry); if (cell === 96) P = T.finer(P, { name: '96 m', n: 768, cell, cx: rx, cy: ry, seed, least }); }
fs.writeFileSync(path.join(OUT, `pieces-${opt('from', 4)}.json`), JSON.stringify(out, null, 1));
