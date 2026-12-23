// Do two pieces grown apart meet? node Temp/living-ground/seam.cjs
// RUNNING causes (rain): both children start from the same coarser parent, take the water that enters over their rim from the parent, and are grown with a
// margin. LOCAL causes (thirst): the same start by place, and a margin. What is told: how far the two versions lie apart on the line where they are joined.
const G = require('./grid.cjs');
const C = require('./causes.cjs');
const { fbm, resize, flow, blur, smooth, clamp } = G;
const N = 512, HALF = 256;
const map = (n, m, f) => { const out = new Float32Array(n * m); for (let y = 0; y < m; y += 1) for (let x = 0; x < n; x += 1) out[y * n + x] = f(x, y); return out; };
const RULE = { lift: 0.0135, cut: 0.42, least: 260, lean: 0.0105, creep: 0.35, salt: 3 };
// The parent: the whole land at half the fineness.
let parent = map(N / 2, N / 2, (x, y) => 0.2 + 0.05 * fbm(x / 40, y / 40, 3, 3));
C.rain(parent, N / 2, { ...RULE, rounds: 60, dx: 2 });
const pf = flow(parent, N / 2, { salt: 3 });
const up = resize(parent, N / 2, N);
const start = up.map((h, i) => h + 0.0015 * fbm((i % N) / 6, ((i / N) | 0) / 6, 70, 2));
const cut = (g, x0, M) => { const out = new Float32Array(M * M); for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) out[y * M + x] = g[(y + 96) * N + x + x0]; return out; };
const say = (name, a, b, M, xa, xb, at, scale) => {
  let worst = 0, sum = 0, n = 0, step = 0, m = 0;
  for (let y = 40; y < M - 40; y += 1) { const p = a[y * M + at - xa], q = b[y * M + at - xb]; const d = Math.abs(p - q); worst = Math.max(worst, d); sum += d; n += 1; step += Math.abs(a[y * M + at - xa] - a[y * M + at - xa - 1]); m += 1; }
  console.log(`${name}: apart on the line: mean ${(sum / n).toFixed(4)}, worst ${worst.toFixed(4)} (${scale}); one sample's own change ${(step / m).toFixed(4)}`);
  return { mean: sum / n, worst };
};
for (const margin of [16, 32, 64]) for (const rounds of [6, 14]) {
  const M = 192 + margin; const xa = HALF - 192, xb = HALF - margin;
  const grown = [xa, xb].map((x0) => {
    const h = cut(start, x0, M);
    // What the parent says runs in over the rim (counted in the child's own samples), and the rim's heights stay the parent's.
    const inflow = new Float32Array(M * M);
    const own = flow(h, M, { salt: 3 });
    for (let y = 0; y < M; y += 1) for (const x of [0, M - 1]) inflow[y * M + x] = 0;
    for (let k = 0; k < M; k += 1) for (const [x, y] of [[1, k], [M - 2, k], [k, 1], [k, M - 2]]) { const i = y * M + x; const X = Math.min(N / 2 - 1, (x + x0) >> 1), Y = (y + 96) >> 1; const there = pf.area[Y * (N / 2) + X] * 4; if (there > own.area[i] * 1.5 && there > 300) inflow[i] = Math.max(inflow[i], there - own.area[i]); }
    C.rain(h, M, { ...RULE, rounds, lift: 0.0135, inflow });
    return h;
  });
  say(`rain, margin ${margin}, ${rounds} rounds`, grown[0], grown[1], M, xa, xb, HALF, 'a sheet is 0.1');
}
for (const margin of [16, 32, 48, 64]) {
  const M = 192 + margin; const xa = HALF - 192, xb = HALF - margin;
  const grown = [xa, xb].map((x0) => {
    const begin = map(M, M, (x, y) => clamp(0.5 + 1.3 * fbm((x + x0) / 10, (y + 96) / 10, 93, 2), 0, 1));
    const wet = map(M, M, (x, y) => 0.62 - 0.3 * ((x + x0) / N));
    const sx = map(M, M, (x, y) => 0.7 * fbm((x + x0) / 150, (y + 96) / 150, 5, 1)), sy = map(M, M, (x, y) => 0.7 * fbm((x + x0) / 150, (y + 96) / 150, 6, 1));
    return C.thirst(M, { wet, sx, sy, near: 4, far: 11, rounds: 80, start: begin });
  });
  let wrong = 0, n = 0; for (let y = 40; y < M - 40; y += 1) { n += 1; if (grown[0][y * M + HALF - xa] > 0.5 !== grown[1][y * M + HALF - xb] > 0.5) wrong += 1; }
  console.log(`thirst, margin ${margin}: ${((100 * wrong) / n).toFixed(1)}% of the line covered on one side and bare on the other`);
}
