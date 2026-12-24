// Where to look: places by the law's own numbers. `horns`: many horned dunes round it and a sea ahead; the way to look goes across the wind a little toward the sun's far side.
const B = require('./lib.cjs');
function find(L, w, { dir, lat = [0, 0.8], want = 'horns', n = 6000, many = 1 }) {
  const { N } = L; const out = [];
  // (Clear of lakes and rivers all round, so that the sand is what one sees.)
  const net = L.R.makeRivers(w); L.R.bakeRiversSome(net, Infinity); const ro = L.R.makeRiverOut(); const wet = (p) => { if (L.T.sample(w, ...p, 0.004, false) < 0.004) return true; if (!net.active) return false; L.R.riverAt(net, ...p, 1e-3, ro); return ro.lake > 0.5 || ro.river > 0.3; };
  for (const q of B.spread(L, n)) {
    if (Math.abs(q[1]) < lat[0] || Math.abs(q[1]) > lat[1]) continue;
    const W = B.windWay(L, w, q); if (dir !== undefined && Math.sign(W.dir) !== dir) continue; if (Math.abs(W.dir) < 0.99) continue; if (wet(q)) continue;
    if (B.sandAt(L, w, q) < 0.95 || (w.kind === 'desert' && L.T.sample(w, ...q, 0.004, false) < 0.08)) continue;
    // Horned: sand in lone lumps within 0.012, bare for the rest; a sea within 0.05 one way.
    for (let a = 0; a < 6; a += 1) { const t = B.fine(W.along.map((v, i) => v * Math.cos(a * Math.PI / 3 + 0.4) + W.across[i] * Math.sin(a * Math.PI / 3 + 0.4)));
      const right = B.fine(B.cross(t, q)); let lumps = 0, sea = 0, low = 1; for (let k = 0; k < 60; k += 1) { const far = 0.003 + 0.012 * Math.sqrt(k / 60), side = ((k * 0.618) % 1 - 0.5) * 0.9 * far; const p = B.fine(q.map((v, i) => v + t[i] * far + right[i] * side)); N.combedAt(w, ...p, 2e-5, 1); if (N.COVER[0] > 0.5) lumps += 1; } for (let k = 0; k < 12; k += 1) { const p = B.fine(q.map((v, i) => v + t[i] * (0.02 + k * 0.003))); if (wet(p) || wet(B.fine(q.map((v, i) => v + t[i] * (0.002 + k * 0.002) + right[i] * (k % 3 - 1) * 0.004)))) low = 0; const s = L.T.sample(w, ...p, 0.004, false) < 0.075 ? 0 : B.sandAt(L, w, p); low = Math.min(low, s); N.combedAt(w, ...p, 2e-5, 1); if (N.COVER[0] > 0.5) sea += 1; }
      const share = lumps / 60; const mark = want === 'horns' ? (low < 0.8 ? 0 : 1) * (1 - Math.abs(share - 0.33) * 3) * (0.4 + sea / 20) : (low < 0.8 ? 0 : 1) * share * sea / 12;
      out.push({ mark, g: q, t, share, sea }); }
  }
  return out.sort((x, y) => y.mark - x.mark).slice(0, many);
}
module.exports = { find };
