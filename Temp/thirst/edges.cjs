// Is a band's edge as steady as any other? The ground cells that change colour from picture to picture, by where they lie: on an edge between two kinds of ground, or not.
const { load, fly } = require('../terrain-readable/lib.cjs'); const { keep, whereIn, far } = require('../terrain-readable/flicker.cjs');
function edges(L, conf) {
  let was = null; const out = { cells: 0, changed: 0, edge: 0, edgeChanged: 0 };
  fly(L, conf, (f) => { const now = keep(f); const { W, H } = f;
    // (An edge: a cell of another colour than one of the four beside it, whatever drew it. Ground that stands still can only change there, as cells pass over the line.)
    if (was !== null) for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x += 1) { const i = y * W + x; if (Number.isNaN(now.P[i * 3])) continue; const j = whereIn(was, now, i); if (j < 0) continue; const p = now.px[i]; const e = [i - 1, i + 1, i - W, i + W].some((k) => far(p, now.px[k]) >= 4); const c = far(p, was.px[j]) >= 4; out.cells += 1; if (c) out.changed += 1; if (e) { out.edge += 1; if (c) out.edgeChanged += 1; } }
    was = now; });
  return { all: (100 * out.changed) / out.cells, edge: (100 * out.edge) / out.cells, onEdge: (100 * out.edgeChanged) / out.edge, off: (100 * (out.changed - out.edgeChanged)) / (out.cells - out.edge), cells: out.cells };
}
module.exports = { edges };
if (require.main === module) { const on = process.argv[2] === 'on'; const L = load(); L.LIFE.GROWN.on = true; L.LIFE.GROWN.thirst.on = on; L.FIN.READ.on = true; const over = { g: [0.3106, -0.376, 0.873], t: [0.7592, 0.6494, 0.044] }; for (const away of [1.02, 1.012]) console.log(on ? 'on ' : 'off', away, JSON.stringify(edges(L, { kind: 'temperate', nth: 28, over, W: 600, H: 240, path: 'drag', away, frames: 40, skip: 40 }), (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v))); }
