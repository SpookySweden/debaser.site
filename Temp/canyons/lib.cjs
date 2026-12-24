// CANYONS IN BEDS: what its check, its pictures and its stopwatches share. The site's own code in Node (land-by-rain/view.cjs, terrain-readable/lib.cjs), a world's land with the beds and without.
const path = require('node:path'); const view = require('../land-by-rain/view.cjs'); const { bench, withLand, rgb } = view; const { TERRAIN } = bench;
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }; const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const axes = (q) => { const e = unit([q[2], 0, -q[0]]); return [e, [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]]]; };
const step = (q, t, d) => unit(q.map((v, i) => v + t[i] * d)); const flatTo = (q, p) => { const t = p.map((v, i) => v - q[i]); const d = dot(t, q); return unit(t.map((v, i) => v - d * q[i])); };
function site(opts) { const L = withLand(opts); L.strata = L.get(path.join(TERRAIN, 'grown', 'strata.ts')); L.FIN.READ.on = true; return L; }
/** A world's land, with its beds or without: made with the switch so, and read with it so. */
function landOf(L, w, beds) { const was = L.strata.GROWN.beds; L.strata.GROWN.beds = beds; const land = L.pieces.makeLand(w); land.world = L.pieces.whole(L.pieces.worldSteps(w)); L.strata.GROWN.beds = was; land.beds = beds; return land; }
/** The tiles read this land from now on (null: today's). */
function readBy(L, land) { L.strata.GROWN.beds = land !== null && land.beds; view.readBy(L, land); }
/** Every piece a camera there would have asked for. */
function growRound(L, land, q, high, round = 1.6) { const was = L.strata.GROWN.beds; L.strata.GROWN.beds = land.beds; for (const n of L.live.wantedAt(q, high, round)) L.pieces.whole(L.pieces.pieceSteps(land, n)); L.strata.GROWN.beds = was; }
/** One still, raw. */
function still(L, land, { kind, nth, over, away, clouds = false, W = 480, H = 270, sunHigh = 0.5 }) { if (land !== null) growRound(L, land, over.g, away - 1); readBy(L, land); let last = null; bench.fly(L, { kind, nth, path: 'still', frames: 1, away, over, clouds, W, H, sunHigh }, (f) => { last = f; }); return last.px; }
/** The best places on a world, well apart: `mesa` where the beds stand out most; `river` where the deepest cut lies. [{ g, t, mark }] */
function places(L, land, what, many = 1) {
  const { world } = land; const { at, h, rec, area } = world; const list = []; const B = L.ball; const at3 = (c) => [...at.subarray(c * 3, c * 3 + 3)]; const feeds = new Int32Array(h.length).fill(-1); for (let d = 0; d < h.length; d += 1) if (rec[d] >= 0 && (feeds[rec[d]] < 0 || area[d] > area[feeds[rec[d]]])) feeds[rec[d]] = d;
  const read = (g, q) => { B.netAt(...q); return B.onNet(g); };
  for (let c = 0; c < h.length; c += 1) {
    const q = at3(c); if (h[c] <= 0.02 || Math.abs(q[1]) > 0.7) continue; const [e, n] = axes(q);
    if (what === 'mesa') { if (world.bare[c] < 0.8) continue; for (let a = 0; a < 8; a += 1) { const t = e.map((v, i) => v * Math.cos((a * Math.PI) / 4) + n[i] * Math.sin((a * Math.PI) / 4)); let sum = 0; for (const d of [0.03, 0.05, 0.07]) sum += read(world.open, step(q, t, d)) * (0.4 + Math.min(0.6, read(h, step(q, t, d)) - h[c])); list.push({ g: q, t, mark: sum - read(world.open, q) }); } }
    else { if (rec[c] < 0 || world.bare[c] < 0.8 || area[c] < 3e-4 || feeds[c] < 0) continue; list.push({ g: q, t: flatTo(q, at3(feeds[c])), mark: Math.min(h[c], 0.6) * 1.2 + 0.12 * Math.log(area[c] / 3e-4) }); }
  }
  list.sort((a, b) => b.mark - a.mark); const out = []; for (const p of list) { if (out.every((o) => dot(o.g, p.g) < 0.95)) out.push(p); if (out.length === many) break; } return out;
}
const turned = (g, t, a) => { const s = [g[1] * t[2] - g[2] * t[1], g[2] * t[0] - g[0] * t[2], g[0] * t[1] - g[1] * t[0]]; return t.map((v, i) => v * Math.cos(a) + s[i] * Math.sin(a)); };
module.exports = { site, landOf, readBy, growRound, still, places, turned, step, unit, dot, axes, flatTo, bench, rgb };
