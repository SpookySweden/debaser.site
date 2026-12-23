// Is a band's edge as steady as any other? The ground cells that change colour from picture to picture, by where they lie: on an edge between two kinds of ground, or not.
const { load, fly } = require('../terrain-readable/lib.cjs'); const { keep, whereIn, far } = require('../terrain-readable/flicker.cjs');
function edges(L, conf) {
  let was = null; const out = { cells: 0, changed: 0, edge: 0, edgeChanged: 0 };
  fly(L, conf, (f) => { const now = keep(f); const { sBiome, PROBE_AT: at } = f.probe; const kind = new Uint8Array(f.W * f.H); for (let y = 0; y < f.H; y += 1) for (let x = 0; x < f.W; x += 1) kind[y * f.W + x] = sBiome[Math.round(y / at.SN) * at.GW + Math.round(x / at.SN)] % 27; now.kind = kind;
    // (An edge: another kind within the stride of the picture's own samples.)
    const R = at.SN; if (was !== null) for (let y = R; y < f.H - R; y += 1) for (let x = R; x < f.W - R; x += 1) { const i = y * f.W + x; if (Number.isNaN(now.P[i * 3])) continue; const j = whereIn(was, now, i); if (j < 0) continue; const k = kind[i]; const e = kind[i - R] !== k || kind[i + R] !== k || kind[i - R * f.W] !== k || kind[i + R * f.W] !== k; const c = far(now.px[i], was.px[j]) >= 4; out.cells += 1; if (c) out.changed += 1; if (e) { out.edge += 1; if (c) out.edgeChanged += 1; } }
    was = now; });
  return { all: (100 * out.changed) / out.cells, edge: (100 * out.edge) / out.cells, onEdge: (100 * out.edgeChanged) / out.edge, off: (100 * (out.changed - out.edgeChanged)) / (out.cells - out.edge), cells: out.cells };
}
module.exports = { edges };
if (require.main === module) { const on = process.argv[2] === 'on'; const L = load(); L.LIFE.GROWN.on = true; L.LIFE.GROWN.thirst.on = on; L.FIN.READ.on = true; const over = { g: [0.9434, 0.1748, 0.2795], t: [-0.1308, -0.7001, 0.7019] }; for (const away of [1.02, 1.012]) console.log(on ? 'on ' : 'off', away, JSON.stringify(edges(L, { kind: 'temperate', nth: 16, over, W: 320, H: 180, path: 'drag', away, frames: 40, skip: 40 }), (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v))); }
