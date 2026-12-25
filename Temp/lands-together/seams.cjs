// THE SEAMS OF WHO LIVES WHERE: how much of the land lies in small patches (under 4 samples) where many tiles are laid together, a patch over a joint counted too. (The measure, and the cure it is of:
// Temp/living-ground/seams.cjs on claude/laughing-tesla-a81b0e.)   node Temp/lands-together/seams.cjs [rain,life | life ...]
const B = require('./lib.cjs'); const S = 17;
/** One world's ground, `level` deep, laid together: { land, bad (samples in small patches), lone (of those, with no other life beside them: among water, rock and snow), unlike of shared samples, asked, tiles }. */
function measure(L, name, level, { faces = 6, wide = level === 3 ? 8 : 4 } = {}) {
  const CRUMB = L.LIFE.CRUMB; const K = L.T.BIOME; const living = new Set([K.GRASS, K.SAVANNA, K.HOT_DESERT, K.COLD_DESERT, K.FOREST, K.BOREAL, K.JUNGLE, K.WETLAND, K.TUNDRA, ...L.G_BELTS.map(([k]) => k)]);
  const W = B.world(L, name); const { w, land } = W; let net = null; if (land === null) { net = L.T.makeRivers(w); L.T.bakeRiversSome(net, Infinity); }
  const { grower } = require('../who-lives-where/measure.cjs'); const G = grower(L, w, net); const n = 1 << level, i0 = level === 3 ? 0 : (n >> 1) - 2, j0 = level === 3 ? 0 : n >> 2, N = wide * 16 + 1; const sum = { land: 0, bad: 0, lone: 0, unlike: 0, shared: 0 }; const P = new Float64Array(3);
  for (let f = 0; f < faces; f += 1) {
    if (land !== null && level > 4) { L.TL.facePoint(f, ((i0 + wide / 2) / n) * 2 - 1, ((j0 + wide / 2) / n) * 2 - 1, P); B.grow(L, land, [...P], 0.1, (wide / n) * 1.6 / 0.1 + 0.3); }
    const pic = new Uint8Array(N * N); const tiles = []; for (let j = 0; j < wide; j += 1) for (let i = 0; i < wide; i += 1) { const t = G.tile(f, level, i0 + i, j0 + j).biome; tiles.push(t); for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) pic[(j * 16 + y) * N + i * 16 + x] = t[y * S + x]; }
    for (let j = 0; j < wide; j += 1) for (let i = 0; i + 1 < wide; i += 1) for (let y = 0; y < S; y += 1) { sum.shared += 2; if (tiles[j * wide + i][y * S + 16] !== tiles[j * wide + i + 1][y * S]) sum.unlike += 1; if (tiles[i * wide + j][16 * S + y] !== tiles[(i + 1) * wide + j][y]) sum.unlike += 1; }
    const seen = new Uint8Array(N * N);
    for (let s = 0; s < N * N; s += 1) { if (!L.T.isSea(pic[s])) sum.land += 1; if (seen[s] === 1 || !living.has(pic[s])) continue; seen[s] = 1; const p = [s]; let edge = false, life = false; for (let k = 0; k < p.length; k += 1) { const x = p[k] % N, y = (p[k] / N) | 0; if (!x || !y || x === N - 1 || y === N - 1) edge = true; for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { if (x + dx < 0 || y + dy < 0 || x + dx >= N || y + dy >= N) continue; const c = (y + dy) * N + x + dx; if (pic[c] !== pic[s]) { if (living.has(pic[c])) life = true; continue; } if (seen[c] === 1) continue; seen[c] = 1; p.push(c); } } if (!edge && p.length < CRUMB) { sum.bad += p.length; if (!life) sum.lone += p.length; } }
  }
  return sum;
}
module.exports = { measure };
if (require.main === module) { const L = B.open(process.argv[2] ?? 'rain,life'); for (const level of [3, 5, 7]) { const all = { land: 0, bad: 0, lone: 0, unlike: 0, shared: 0 }; for (const name of ['temperate:0', 'temperate:1', 'ocean:0']) for (const [k, v] of Object.entries(measure(L, name, level, { faces: 3 }))) all[k] += v; console.log(`${process.argv[2] ?? 'rain,life'}: tiles ${level} deep: ${(100 * all.bad / all.land).toFixed(2)}% of ${all.land} in small patches, ${(100 * (all.bad - all.lone) / all.land).toFixed(2)}% without those alone among water, rock and snow; unlike on ${all.unlike} of ${all.shared} shared samples`); } }
