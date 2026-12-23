// CRUMBS ON THE SEAMS of WHO LIVES WHERE: what a sweep would leave that looks a little past a tile's edge, only for the small patches that touch it.
//   node Temp/living-ground/seams.cjs <a checkout of claude/who-lives-where-2> [--out folder]
const path = require('node:path'), fs = require('node:fs'); const ROOT = path.resolve(process.argv[2]); const at = process.argv.indexOf('--out'); const OUT = path.resolve(at < 0 ? 'Temp/living-ground/out/pan' : process.argv[at + 1]); fs.mkdirSync(OUT, { recursive: true });
const { load, worldOf } = require(path.join(ROOT, 'Temp/terrain-readable/lib.cjs')), { grower } = require(path.join(ROOT, 'Temp/who-lives-where/measure.cjs')); const lines = []; const say = (t) => { console.log(t); lines.push(t); fs.writeFileSync(path.join(OUT, 'seams.txt'), lines.join('\n')); };
const SWEEP = 'if (w.grown) tidy(t.biome, TILE, LIVING);'; const make = (plants) => { const L = load({ plants }); L.LIFE.GROWN.on = true; return L; }; const NOW = make([]), RAW = make([['tiles.ts', SWEEP, '']]);
const B = NOW.T.BIOME, living = new Set([B.GRASS, B.SAVANNA, B.HOT_DESERT, B.COLD_DESERT, B.FOREST, B.BOREAL, B.JUNGLE, B.WETLAND, B.TUNDRA]); const S = 17, CRUMB = 4;
/** One tile swept: `inside` its 17 x 17 unswept kinds, `out(x, y)` the unswept kind at a sample past its edge (null: past the face). Every patch is judged on the UNSWEPT kinds, never on what another patch has just become: so whoever judges it judges alike. */
function sweep(inside, out, ask) {
  const to = Uint8Array.from(inside), seen = new Uint8Array(S * S); const kind = (x, y) => { if (x >= 0 && y >= 0 && x < S && y < S) return inside[y * S + x]; const k = `${x},${y}`; if (!ask.has(k)) ask.set(k, out(x, y)); return ask.get(k); };
  for (let s = 0; s < S * S; s += 1) {
    const own = inside[s]; if (seen[s] || !living.has(own)) continue; seen[s] = 1; const p = [[s % S, (s / S) | 0]]; let small = true, blind = false; const has = new Set([`${p[0][0]},${p[0][1]}`]);
    // First within the tile: most patches are large, and nothing outside is asked for them.
    for (let n = 0; n < p.length; n += 1) for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { const x = p[n][0] + dx, y = p[n][1] + dy; if (x < 0 || y < 0 || x >= S || y >= S || seen[y * S + x] || inside[y * S + x] !== own) continue; seen[y * S + x] = 1; p.push([x, y]); has.add(`${x},${y}`); }
    if (p.length >= CRUMB) continue; const mine = p.slice();
    for (let n = 0; n < p.length && small; n += 1) for (let dy = -1; dy <= 1 && small; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { const x = p[n][0] + dx, y = p[n][1] + dy, k = `${x},${y}`; if (has.has(k)) continue; const v = kind(x, y); if (v === null) { blind = true; continue; } if (v !== own) continue; has.add(k); p.push([x, y]); if (p.length >= CRUMB) { small = false; break; } }
    if (!small || blind) continue; const round = new Map(); let best = -1, most = 0; p.sort((a, b) => a[1] - b[1] || a[0] - b[0]); for (const [px, py] of p) for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { const x = px + dx, y = py + dy; if (has.has(`${x},${y}`)) continue; const v = kind(x, y); if (v === null || !living.has(v)) continue; round.set(v, (round.get(v) ?? 0) + 1); } for (const [v, m] of round) if (m > most || (m === most && v < best)) { most = m; best = v; }
    if (best >= 0) for (const [x, y] of mine) to[y * S + x] = best;
  }
  return to;
}
const crumbs = (kinds, n) => { const seen = new Uint8Array(n * n); let land = 0, bad = 0, lone = 0; for (let s = 0; s < n * n; s += 1) { if (!NOW.T.isSea(kinds[s])) land += 1; if (seen[s] || !living.has(kinds[s])) continue; seen[s] = 1; const p = [s]; let edge = false, life = false; for (let k = 0; k < p.length; k += 1) { const x = p[k] % n, y = (p[k] / n) | 0; if (!x || !y || x === n - 1 || y === n - 1) edge = true; for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { if (x + dx < 0 || y + dy < 0 || x + dx >= n || y + dy >= n) continue; const c = (y + dy) * n + x + dx; if (kinds[c] !== kinds[s]) { if (living.has(kinds[c])) life = true; continue; } if (seen[c]) continue; seen[c] = 1; p.push(c); } } if (!edge && p.length < CRUMB) { bad += p.length; if (!life) lone += p.length; } } return { land, bad, lone }; };
const total = {};
for (const [level, i0of, j0of, side] of [[3, () => 0, () => 0, 8], [5, (n) => (n >> 1) - 2, (n) => n >> 2, 4], [7, (n) => (n >> 1) - 2, (n) => n >> 2, 4]]) {
  const sum = { raw: [0, 0, 0], now: [0, 0, 0], cure: [0, 0, 0] }; let asked = 0, tiles = 0, most = 0, unlike = 0, shared = 0;
  for (const [kind, nth] of [['temperate', 0], ['temperate', 1], ['ocean', 0]]) {
    const G = [NOW, RAW].map((L) => { const { w } = worldOf(L, kind, nth); const net = L.T.makeRivers(w); L.T.bakeRiversSome(net, Infinity); return grower(L, w, net); }); const n = 1 << level, i0 = i0of(n), j0 = j0of(n), N = side * 16 + 1;
    for (let f = 0; f < 6; f += 1) { const pic = { raw: new Uint8Array(N * N), now: new Uint8Array(N * N), cure: new Uint8Array(N * N) }; const swept = [];
      for (let j = 0; j < side; j += 1) for (let i = 0; i < side; i += 1) { const raw = G[1].tile(f, level, i0 + i, j0 + j).biome.slice(), now = G[0].tile(f, level, i0 + i, j0 + j).biome.slice(); const out = (x, y) => { const gx = (i0 + i) * 16 + x, gy = (j0 + j) * 16 + y; if (gx < 0 || gy < 0 || gx > n * 16 || gy > n * 16) return null; const a = Math.min(n - 1, Math.floor(gx / 16)), b = Math.min(n - 1, Math.floor(gy / 16)); return G[1].tile(f, level, a, b).biome[(gy - b * 16) * S + gx - a * 16]; }; const ask = new Map(); const cure = sweep(raw, out, ask); swept.push(cure); asked += ask.size; most = Math.max(most, ask.size); tiles += 1;
        for (const [k, t] of [['raw', raw], ['now', now], ['cure', cure]]) for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) pic[k][(j * 16 + y) * N + i * 16 + x] = t[y * S + x]; }
      for (let j = 0; j < side; j += 1) for (let i = 0; i + 1 < side; i += 1) for (let y = 0; y < S; y += 1) { shared += 2; if (swept[j * side + i][y * S + 16] !== swept[j * side + i + 1][y * S]) unlike += 1; if (swept[i * side + j][16 * S + y] !== swept[(i + 1) * side + j][y]) unlike += 1; }
      for (const k of ['raw', 'now', 'cure']) { const c = crumbs(pic[k], N); sum[k][0] += c.land; sum[k][1] += c.bad; sum[k][2] += c.lone; } } }
  const pc = (k) => `${((100 * sum[k][1]) / sum[k][0]).toFixed(2)}% (${((100 * sum[k][2]) / sum[k][0]).toFixed(2)}% with no other life beside them)`;
  say(`tiles ${level} deep, laid together: unswept ${pc('raw')}; as it is ${pc('now')}; looking past the edge ${pc('cure')}; samples asked for outside, a tile: ${(asked / tiles).toFixed(1)} of its 289, the most ${most}; two neighbours unlike on ${unlike} of ${shared} shared samples`);
}
