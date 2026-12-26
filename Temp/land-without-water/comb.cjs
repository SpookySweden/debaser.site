// TEETH ON A BLOCK, as one sees it: each block alone on level ground, made down from level 8 to where one stands, over the drawer's own mesh (its corners, `overBlocks` in squares.ts, two samples and four a step), looked at from eight sides.
// A block is one cut lump: more than one top against the sky is a comb. (In the heights themselves there is none: of 1,186 blocks two had a second top.) `drawn`: such a second top, an eighth of the block's height over the dip.
// node Temp/land-without-water/comb.cjs [how many] [seed]
const HOOK = ['  if (rock !== null) for (let layer = 0; layer < STREWN; layer += 1) {', '  { const o = (globalThis as any).ONE; if (o !== undefined) { const m = bears(o.size, metres) - (was > 0 ? bears(o.size, was) : 0); if (rock !== null && m > 0) stone(o.seed, o.size, m, o.x, o.y, o.z, false); return; } }\n  if (rock !== null) for (let layer = 0; layer < STREWN; layer += 1) {'];
const DIRS = Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 8 + 0.1), Math.sin((k * Math.PI) / 8 + 0.1)]), FINE = 4;
/** The most tops from any side, and how high the mesh stands: `H` n by n corners, faces as the drawer has them. */
function sides(H, n, top) { let tops = 0, peak = 0;
  for (const [c, s] of DIRS) { const sky = new Float32Array(Math.ceil(n * 1.5 * FINE) + 4);
    for (let y = 0; y < (n - 1) * FINE; y += 1) for (let x = 0; x < (n - 1) * FINE; x += 1) { const k = ((y / FINE) | 0) * n + ((x / FINE) | 0), u = (x % FINE) / FINE, v = (y % FINE) / FINE, z = u + v <= 1 ? H[k] * (1 - u - v) + H[k + 1] * u + H[k + n] * v : H[k + n + 1] * (u + v - 1) + H[k + 1] * (1 - v) + H[k + n] * (1 - u); if (z <= 0) continue; const q = Math.round((x - (n * FINE) / 2) * c + (y - (n * FINE) / 2) * s + sky.length / 2); if (z > sky[q]) sky[q] = z; }
    for (let q = 1; q < sky.length - 1; q += 1) if (sky[q] < sky[q - 1] && sky[q] < sky[q + 1]) sky[q] = Math.min(sky[q - 1], sky[q + 1]); // (A column no place fell in.)
    let many = 0, low = 0, high = 0, up = true; const least = top / 8; for (const z of sky) { if (z > peak) peak = z; if (up) { if (z > high) high = z; else if (z < high - least) { if (high > least) many += 1; up = false; low = z; } } else if (z < low) low = z; else if (z > low + least) { up = true; high = z; } }
    if (up && high > least) many += 1; if (many > tops) tops = many; }
  return { tops, peak }; }
/** `Q` squares.ts, `FI` finer.ts of files with HOOK in dead-pock.ts. A row for each block, level and step. */
function measure({ Q, FI }, many = 300, seed = 1, deep = 12) {
  const { SIDE: W, EDGE: E } = Q, N = W * W, rnd = (n, k) => { let v = Math.imul(n * 7919 + k * 104729 + seed * 31337, 0x9e3779b1); v ^= v >>> 15; v = Math.imul(v, 0x85ebca6b); return ((v ^ (v >>> 13)) >>> 0) / 4294967296; }, rows = [];
  for (let n = 0; n < many; n += 1) {
    const all = 4 ** 8, i8 = Math.floor(rnd(n, 1) * all), j8 = Math.floor(rnd(n, 2) * all), f = n % 6, a = -1 + ((i8 + 0.3 + 0.4 * rnd(n, 3)) * 2) / all, b = -1 + ((j8 + 0.3 + 0.4 * rnd(n, 4)) * 2) / all, P = Q.facePoint(f, a, b, [0, 0, 0]);
    // (Sizes evenly by their logarithm, a fist's to a house's. Its ground is called salt, which has no grain to speak of: what stands up is the block.)
    const size = 0.12 * (5.2 / 0.12) ** rnd(n, 5); globalThis.ONE = { seed: Math.floor(rnd(n, 6) * 4e9) | 0, size, x: P[0], y: P[1], z: P[2] };
    let S = { l: 8, f, i: i8, j: j8, h: new Float32Array(N), kind: new Uint8Array(N).fill(12), wet: new Uint8Array(N), cover: new Uint8Array(N), lines: new Float32Array(0), bare: { seed: 5, small: 0 } };
    for (let l = 9; l <= deep; l += 1) {
      const s = 2 / 4 ** l; S = FI.finerOf(S, Math.floor((a + 1) / s), Math.floor((b + 1) / s)); const { h } = S, half = size / ((s * Q.RADIUS) / Q.CORE); if (half < 2.2 || half > 16) continue; let at = 0; for (let k = 0; k < N; k += 1) if (h[k] > h[at]) at = k; const top = h[at], cx = at % W, cy = (at / W) | 0; if (top < 0.05 * size || Math.min(cx, cy) < 26 || Math.max(cx, cy) > W - 27) continue;
      for (const step of [2, 4]) { const c = 24 / step, x0 = E + Math.round((cx - E) / step) * step, y0 = E + Math.round((cy - E) / step) * step, H = []; for (let q = -c; q <= c; q += 1) for (let p = -c; p <= c; p += 1) { const x = x0 + p * step, y = y0 + q * step; H.push(x < E || y < E || x > W - 5 || y > W - 5 ? 0 : Q.overBlocks(h, y * W + x, step)); } const o = sides(H, 2 * c + 1, top); rows.push({ l, step, size, steps: half / step, tops: o.tops, high: o.peak / top }); }
    }
  }
  globalThis.ONE = undefined; return rows;
}
module.exports = { HOOK, measure };
if (require.main === module) { const path = require('node:path'), { makeLoader, TERRAIN } = require('../terrain-bake2/loader.cjs'), fs = require('node:fs'), os = require('node:os'), at = path.join(TERRAIN, 'round/dead-pock.ts'), t = fs.readFileSync(at, 'utf8'), p = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'comb-')), 'p.ts'); if (t.split(HOOK[0]).length !== 2) throw new Error('hook'); fs.writeFileSync(p, t.replace(HOOK[0], () => HOOK[1]));
  const g = makeLoader({ [at]: p }), get = (n) => g(path.join(TERRAIN, n)), rows = measure({ Q: get('round/squares.ts'), FI: get('round/finer.ts') }, +(process.argv[2] ?? 600), +(process.argv[3] ?? 1));
  for (const [a, b] of [[0, 1], [1, 2], [2, 4], [4, 9]]) { const r = rows.filter((o) => o.steps >= a && o.steps < b); console.log(`half as wide as ${a} to ${b} steps: ${r.length} seen, ${r.filter((o) => o.tops > 1).length} with more tops than one, the most ${Math.max(0, ...r.map((o) => o.tops))}; ${(r.reduce((s, o) => s + o.high, 0) / Math.max(1, r.length)).toFixed(2)} as high as it is`); } }
