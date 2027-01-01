/** Water in crumbs: of a world seen from orbit (240 cells, no cloud), how many pieces of water it shows and how many are smaller than some 12 cells (a sample is two cells wide, so three samples). node Temp/worlds-2/crumbs.cjs [ids by commas] */
const { load, fly } = require('../terrain-readable/lib.cjs');
/** [pieces, crumbs, cells of water in crumbs, those of them over the sea's height] */
function crumbs(L, id) {
  const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }; const g = unit([0.62, 0.34, 0.71]), t = unit([g[2], 0, -g[0]]); const B = L.get('biome.ts'); let out;
  fly(L, { id, path: 'still', away: 1.75, frames: 1, W: 240, H: 240, over: { g, t }, sunHigh: 0.74, clouds: false }, (f) => { const q = f.probe; const W = q.PROBE_AT.GW; const wet = (s) => q.sHit[s] === 1 && B.isSea(q.sBiome[s] % B.BIOMES) && !B.isSeaIce(q.sBiome[s] % B.BIOMES); const seen = new Set(); let [pieces, small, cells, over] = [0, 0, 0, 0]; const N = Math.floor(q.sHit.length / W) * W;
    for (let s = 0; s < N; s += 1) { if (seen.has(s) || !wet(s)) continue; const mine = [s]; seen.add(s); for (let k = 0; k < mine.length; k += 1) { const x = mine[k] % W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const o = mine[k] + dx + dy * W; if (x + dx < 0 || x + dx >= W || o < 0 || o >= N || seen.has(o) || !wet(o)) continue; seen.add(o); mine.push(o); } } pieces += 1; if (mine.length < 3) { small += 1; cells += mine.length; for (const c of mine) if (L.PLANET.sample(f.w, q.sQx[c], q.sQy[c], q.sQz[c], 0.02, false) >= 0) over += 1; } }
    out = [pieces, small, cells, over]; });
  return out;
}
module.exports = { crumbs };
if (require.main === module) { const L = load(); const F = L.get('climate-first.ts').CLIMATE_FIRST; for (const k of ['on', 'seas', 'winds', 'storm', 'ice']) F[k] = true; const P = L.get('past.ts').PASTS; P.on = P.wet = true; const sum = [0, 0, 0, 0]; for (const id of (process.argv[2] ?? 's64p0,s73p1,s123p1,s128p1,s141p1,s171p0,s214p1,s245p1,s266p1,s316p0').split(',')) { const r = crumbs(L, id); r.forEach((v, k) => { sum[k] += v; }); console.log(id, r.join(' ')); } console.log('pieces, crumbs, cells in crumbs, of them over the sea\'s height:', sum.join(' ')); }
