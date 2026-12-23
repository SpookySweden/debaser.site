// Stripes over a joint: node Temp/living-ground/seam-thirst.cjs . Two squares grown apart from the same start, blended over a band BEFORE the pattern is made
// sharp. Told: how much of the band is neither cover nor bare (mush, where the two patterns fight), beside the same in open ground.
const G = require('./grid.cjs');
const C = require('./causes.cjs');
const { fbm, clamp, smooth } = G;
const map = (M, f) => { const out = new Float32Array(M * M); for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) out[y * M + x] = f(x, y); return out; };
const run = (x0, M, rounds, seed) => C.thirst(M, { wet: map(M, (x) => 0.62 - 0.3 * ((x + x0) / 512)), sx: map(M, (x, y) => 0.7 * fbm((x + x0) / 150, y / 150, 5, 1)), sy: map(M, (x, y) => 0.7 * fbm((x + x0) / 150, y / 150, 6, 1)), near: 4, far: 11, rounds, start: map(M, (x, y) => clamp(0.5 + 1.3 * fbm((x + x0) / 10, y / 10, seed, 2), 0, 1)) });
const JOIN = 256, BAND = 12;
const test = (name, margin, rounds, other = 93) => {
  const M = 192 + margin; const xa = JOIN - 192, xb = JOIN - margin;
  const a = run(xa, M, rounds, 93), b = run(xb, M, rounds, other);
  let mush = 0, n = 0, own = 0, m = 0, apart = 0;
  for (let y = 48; y < M - 48; y += 1) for (let x = JOIN - BAND; x < JOIN + BAND; x += 1) {
    const t = smooth(JOIN - BAND, JOIN + BAND, x); const p = a[y * M + x - xa], q = b[y * M + x - xb]; const v = p + (q - p) * t;
    n += 1; if (v > 0.3 && v < 0.7) mush += 1; if (p > 0.5 !== q > 0.5) apart += 1;
    const o = a[y * M + x - xa - 80]; m += 1; if (o > 0.3 && o < 0.7) own += 1;
  }
  console.log(`${name}: margin ${margin}, ${rounds} rounds: the two differ on ${((100 * apart) / n).toFixed(1)}% of the band; neither one nor the other ${((100 * mush) / n).toFixed(1)}%, in open ground ${((100 * own) / m).toFixed(1)}%`);
};
test('same start', 32, 24); test('same start', 48, 24); test('same start', 48, 40); test('same start', 64, 40);
test('PLANT, another start', 48, 24, 94);
