/*
 * THE SMALL LIT BLOCK, measured before anything is built on it: (1) how long the helper takes to make one round the eye: for each knot its light in three colours and its dust, by the engine's own look at a short piece of gas there; (2) how long the page takes to walk through it in one picture:
 * a line for every 8 x 8 cells, 14 steps out to `reach`, then laid soft between the lines and scattered by dots; (3) how far what it says is from the look itself, with knots so far apart.
 *   node Temp/nebula-near/block.cjs [knots=64] [reach=0.33] [cell=8] [steps=14]
 */
const { ROOT, loader, cloudOf, inksOf, norm } = require('./cloud.cjs'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const N = Number(opt.knots ?? 64), reach = Number(opt.reach ?? 0.33), cell = Number(opt.cell ?? 8), STEPS = Number(opt.steps ?? 14);
// (Every bit of gas counted whole, wherever the line begins: how near it is to the eye is the page's to reckon as it walks.)
const L = loader(ROOT, [['nebula/march.ts', 'counts = (s * s) / (s * s + close_ * close_);', 'counts = (globalThis as any).__whole === true ? 1 : (s * s) / (s * s + close_ * close_);']]), R = L.of('starfieldplus/nebula/march.ts'), Y = L.of('seeing/layers.ts'), { v, on } = cloudOf(L), inks = inksOf(L), out = R.newTold(), seen = Y.newSeen();
const now = () => Number(process.hrtime.bigint()) / 1e6, mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], at = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)];
const eye = [0.1, 0.08, 0.1], wide = reach * 1.25, step = (2 * wide) / (N - 1), block = new Float32Array(N ** 3 * 4), way = norm([-0.3, -0.08, -0.35]);
const how = { near: 1, inside: 1, pixel: step, cell: 1 / 290, to: step };
globalThis.__whole = true;
let t = now();
for (let k = 0, o = 0; k < N; k += 1) for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, o += 4) {
  const [x, y, z] = [eye[0] - wide + i * step, eye[1] - wide + j * step, eye[2] - wide + k * step];
  R.look(v, on, x - way[0] * step / 2, y - way[1] * step / 2, z - way[2] * step / 2, ...way, 0.5, out, 1, how);
  let [r, g, b, pass] = [0, 0, 0, 1];
  for (let q = out.n - 1; q >= 0; q -= 1) { Y.see(out.slab[q], inks.eye, seen); r = r * seen.passR + seen.r; g = g * seen.passG + seen.g; b = b * seen.passB + seen.b; pass *= seen.passG; }
  block[o] = r / step; block[o + 1] = g / step; block[o + 2] = b / step; block[o + 3] = -Math.log(Math.max(1e-6, pass)) / step;
}
console.log(`(1) the block, ${N} knots a side, ${step.toFixed(4)} apart: ${((now() - t) / 1000).toFixed(1)} s for the helper, ${(block.byteLength / 1e6).toFixed(1)} MB`);
globalThis.__whole = false;
// The page's walk.
const near2 = R.NEARER.close ** 2;
function walk(W, H, ex, ey, ez, f, r, u, focal, lines) {
  const [nx, ny] = [Math.ceil(W / cell) + 1, Math.ceil(H / cell) + 1], ds = reach / STEPS, by = 1 / step, ox = eye[0] - wide, oy = eye[1] - wide, oz = eye[2] - wide, row = N * 4, page = N * N * 4, last = N - 1.001;
  for (let j = 0, o = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1, o += 4) {
    const a = (i * cell - W / 2) / focal, b = (H / 2 - j * cell) / focal, q = 1 / Math.sqrt(1 + a * a + b * b), dx = (f[0] + r[0] * a + u[0] * b) * q, dy = (f[1] + r[1] * a + u[1] * b) * q, dz = (f[2] + r[2] * a + u[2] * b) * q;
    let r1 = 0, g1 = 0, b1 = 0, pass = 1;
    for (let s = ds * 0.5; s < reach; s += ds) {
      let x = (ex + dx * s - ox) * by, y = (ey + dy * s - oy) * by, z = (ez + dz * s - oz) * by;
      x = x < 0 ? 0 : x > last ? last : x; y = y < 0 ? 0 : y > last ? last : y; z = z < 0 ? 0 : z > last ? last : z;
      const ix = x | 0, iy = y | 0, iz = z | 0, fx = x - ix, fy = y - iy, fz = z - iz, p = iz * page + iy * row + ix * 4, w1 = (1 - fx) * (1 - fy), w2 = fx * (1 - fy), w3 = (1 - fx) * fy, w4 = fx * fy, gz = 1 - fz, m = (s * s) / (s * s + near2) * ds;
      const p2 = p + page;
      const c0 = (block[p] * w1 + block[p + 4] * w2 + block[p + row] * w3 + block[p + row + 4] * w4) * gz + (block[p2] * w1 + block[p2 + 4] * w2 + block[p2 + row] * w3 + block[p2 + row + 4] * w4) * fz;
      const c1 = (block[p + 1] * w1 + block[p + 5] * w2 + block[p + row + 1] * w3 + block[p + row + 5] * w4) * gz + (block[p2 + 1] * w1 + block[p2 + 5] * w2 + block[p2 + row + 1] * w3 + block[p2 + row + 5] * w4) * fz;
      const c2 = (block[p + 2] * w1 + block[p + 6] * w2 + block[p + row + 2] * w3 + block[p + row + 6] * w4) * gz + (block[p2 + 2] * w1 + block[p2 + 6] * w2 + block[p2 + row + 2] * w3 + block[p2 + row + 6] * w4) * fz;
      const c3 = (block[p + 3] * w1 + block[p + 7] * w2 + block[p + row + 3] * w3 + block[p + row + 7] * w4) * gz + (block[p2 + 3] * w1 + block[p2 + 7] * w2 + block[p2 + row + 3] * w3 + block[p2 + row + 7] * w4) * fz;
      r1 += c0 * pass * m; g1 += c1 * pass * m; b1 += c2 * pass * m;
      const e = c3 * m; pass *= 1 / (1 + e + e * e * 0.5);
    }
    lines[o] = r1; lines[o + 1] = g1; lines[o + 2] = b1; lines[o + 3] = pass;
  }
}
const DITHER = Float32Array.from({ length: 4096 }, (_, n) => ((n * 2654435761) >>> 0) / 4294967296);
/** Soft between the lines, over what the farther shells left, scattered by dots. */
function laid(W, H, lines, px) {
  const nx = Math.ceil(W / cell) + 1;
  for (let j = 0, o = 0; j < H; j += 1) { const y = (j / cell) | 0, fy = j / cell - y, top = y * nx * 4;
    for (let i0 = 0, k = top; i0 < W; i0 += cell, k += 4) { const m = k + nx * 4; let r = lines[k] + (lines[m] - lines[k]) * fy, g = lines[k + 1] + (lines[m + 1] - lines[k + 1]) * fy, b = lines[k + 2] + (lines[m + 2] - lines[k + 2]) * fy, p = lines[k + 3] + (lines[m + 3] - lines[k + 3]) * fy; const q = 1 / cell, dr = (lines[k + 4] + (lines[m + 4] - lines[k + 4]) * fy - r) * q, dg = (lines[k + 5] + (lines[m + 5] - lines[k + 5]) * fy - g) * q, db = (lines[k + 6] + (lines[m + 6] - lines[k + 6]) * fy - b) * q, dp = (lines[k + 7] + (lines[m + 7] - lines[k + 7]) * fy - p) * q, end = Math.min(W, i0 + cell);
      for (let i = i0; i < end; i += 1, o += 1) { const c = px[o], d = DITHER[((j & 63) << 6) + (i & 63)] * 12; const x = ((c & 255) * p + r * 90 + d) | 0, z = (((c >>> 8) & 255) * p + g * 90 + d) | 0, s = (((c >>> 16) & 255) * p + b * 90 + d) | 0; px[o] = (x > 255 ? 255 : x) | ((z > 255 ? 255 : z) << 8) | ((s > 255 ? 255 : s) << 16); r += dr; g += dg; b += db; p += dp; } } }
}
for (const [W, H] of [[384, 216], [480, 258], [600, 323]]) {
  const focal = 0.9 * H, lines = new Float32Array((Math.ceil(W / cell) + 1) * (Math.ceil(H / cell) + 2) * 4 + 16), px = new Int32Array(W * H).fill(0x203040), walks = [], lays = [];
  for (let n = 0; n < 200; n += 1) { const a = n * 0.01, f = norm([-Math.sin(a + 0.7), -0.1, -Math.cos(a + 0.7)]), r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]]; let q = now(); walk(W, H, eye[0] + n * 0.0002, eye[1], eye[2], f, r, u, focal, lines); walks.push(now() - q); q = now(); laid(W, H, lines, px); lays.push(now() - q); }
  console.log(`(2) ${W} x ${H}: walked in ${mid(walks.slice(50)).toFixed(1)} ms, laid soft in ${mid(lays.slice(50)).toFixed(1)}; one in twenty ${at(walks.slice(50), 0.95).toFixed(1)} and ${at(lays.slice(50), 0.95).toFixed(1)}`);
}
// How true it is: the same lines looked along by the engine, near part only, from the middle and from a tenth of the cloud on.
for (const [what, from] of [['where it was made', eye], ['a tenth of the cloud on', [eye[0] - 0.06, eye[1] - 0.02, eye[2] - 0.077]]]) {
  const f = way, r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], [W, H] = [600, 323], focal = 0.9 * H, nx = Math.ceil(W / cell) + 1, ny = Math.ceil(H / cell) + 1, lines = new Float32Array(nx * ny * 4);
  walk(W, H, ...from, f, r, u, focal, lines);
  let [apart, all, pa] = [0, 0, 0], n = 0;
  for (let j = 0; j < ny; j += 2) for (let i = 0; i < nx; i += 2) { const a = (i * cell - W / 2) / focal, b = (H / 2 - j * cell) / focal, q = 1 / Math.sqrt(1 + a * a + b * b); R.look(v, on, ...from, (f[0] + r[0] * a + u[0] * b) * q, (f[1] + r[1] * a + u[1] * b) * q, (f[2] + r[2] * a + u[2] * b) * q, 0.5, out, 1, { near: 1, inside: 1, pixel: cell / focal, cell: 1 / focal, to: reach }); let [g, pass] = [0, 1]; for (let k = out.n - 1; k >= 0; k -= 1) { Y.see(out.slab[k], inks.eye, seen); g = g * seen.passG + seen.r + seen.g + seen.b; pass *= seen.passG; } const o = (j * nx + i) * 4; apart += Math.abs(lines[o] + lines[o + 1] + lines[o + 2] - g); all += g; pa += Math.abs(lines[o + 3] - pass); n += 1; }
  console.log(`(3) ${what}: its light is ${((100 * apart) / all).toFixed(0)}% other than the look itself, what it lets through ${((100 * pa) / n).toFixed(0)} in 100`);
}
