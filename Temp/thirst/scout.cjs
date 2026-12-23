// The best way to fly for the film: by world, the straight strip over which the pattern changes most ground (cool ground: only there do grass and bare ground have inks of their own).
const { load, worldOf } = require('../terrain-readable/lib.cjs'); const { belts } = require('./map.cjs'); const [from, to] = process.argv.slice(2).map(Number);
const L = load(); const G = L.LIFE.GROWN; G.on = true; const DRY = { stream: 0, lake: 0, sea: 0, up: 1, run: () => 1, fp: 0.0004 };
for (let nth = from; nth < to; nth += 1) {
  let w; G.thirst.on = true; try { w = worldOf(L, 'temperate', nth).w; } catch { break; } const off = { ...w, thirst: false }; const net = L.T.makeRivers(w); L.T.bakeRiversSome(net, Infinity); let best = [0];
  for (const p of belts(L, off, { many: 12, apart: 0.15 })) for (let k = 0; k < 8; k += 1) {
    let e = [p[2], 0, -p[0]]; const l = Math.hypot(...e); e = e.map((v) => v / l); const n = [p[1] * e[2], p[2] * e[0] - p[0] * e[2], -p[1] * e[0]]; const a = (k * Math.PI) / 4, t = e.map((v, i) => v * Math.cos(a) + n[i] * Math.sin(a)), r = e.map((v, i) => -v * Math.sin(a) + n[i] * Math.cos(a)); let hit = 0;
    for (let s = -4; s <= 14; s += 1) for (let c = -3; c <= 3; c += 1) { const q = p.map((v, i) => v + t[i] * s * 0.008 + r[i] * c * 0.008), m = Math.hypot(...q), u = q.map((v) => v / m); const h = L.T.sample(w, ...u, 0.004, true); if (h < 0) continue; const sl = L.T.slopeOfOut() * 3; const x = L.T.biomeAt(w, ...u, h, sl, 0.5, DRY); const near = net.away[L.R.cellAt(net, ...u)]; if (near < 1) hit -= 1.5; if (L.T.CLIMATE[0] < 20 && x !== L.T.biomeAt(off, ...u, h, sl, 0.5, DRY)) hit += 1; }
    if (hit > best[0]) best = [hit, nth, p.map((v) => +v.toFixed(4)), t.map((v) => +v.toFixed(4))];
  }
  if (best[0]) console.log(JSON.stringify([...best, L.HUE?.hueOf ? L.HUE.hueOf(w).look : '']));
}
