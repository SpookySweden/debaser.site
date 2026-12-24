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
  list.sort((a, b) => b.mark - a.mark); if (what === 'river') { L.strata.GROWN.beds = true; const some = []; for (const p of list) { if (some.every((o) => dot(o.g, p.g) < 0.995)) some.push(p); if (some.length === 8) break; } for (const p of some) { const name = B.pieceAt(2, ...p.g); const o = L.pieces.whole(L.pieces.pieceSteps(land, name)); p.mark = 0; if (o.cut === undefined) continue; const at0 = B.whereIs(name); const P = new Float64Array(3); let best = 0; for (let y = B.EDGE; y < B.KEEPS - B.EDGE; y += 1) for (let x = B.EDGE; x < B.KEEPS - B.EDGE; x += 1) { const k = y * B.KEEPS + x; p.mark += o.cut[k] / 100; if (o.cut[k] > best && o.area[k] > 1e-4) { best = o.cut[k]; L.T.facePoint(at0.f, at0.a0 + ((x - B.EDGE) / B.CORE) * at0.side, at0.b0 + ((y - B.EDGE) / B.CORE) * at0.side, P); p.at = [...P]; p.deep = best; } } if (p.at) { p.t = flatTo(p.at, step(p.at, p.t, 0.1)); p.g = p.at; p.mark = best; } } list.length = 0; list.push(...some.sort((a, b) => b.mark - a.mark)); } const out = []; for (const p of list) { if (out.every((o) => dot(o.g, p.g) < 0.95)) out.push(p); if (out.length === many) break; } return out;
}
/** At the foot of the greatest walls: `back` downhill of one (radians), looking at it a little aside. By the drawn land itself, in the finest pieces of the places that promise most. */
function walls(L, land, many = 1, back = 0.009) {
  const B = L.ball; const { world } = land; const list = []; for (let c = 0; c < world.h.length; c += 1) { const y = world.at[c * 3 + 1]; if (world.open[c] > 0.7 && Math.abs(y) < 0.7) list.push([world.open[c] * Math.min(world.h[c], 0.7) + 0.3 * Math.min(1, world.area[c] / 1e-3), [...world.at.subarray(c * 3, c * 3 + 3)]]); }
  list.sort((a, b) => b[0] - a[0]); const some = []; for (const [, q] of list) { if (some.every((o) => dot(o, q) < 0.99)) some.push(q); if (some.length === 7) break; }
  const out = []; for (const q of some) { growRound(L, land, q, 0.01, 0.3); readBy(L, land); const [e, n] = axes(q); let best = null; for (let k = 0; k < 900; k += 1) { const p = step(step(q, e, ((k % 30) - 15) * 0.0016), n, (Math.floor(k / 30) - 15) * 0.0016); L.ground.groundAt(land, ...p, 1e-4); const U = [...L.TL.UNDER]; const s = Math.hypot(U[1], U[2], U[3]); if (U[0] < 0.08 || s < 60) continue; const up = unit([U[1], U[2], U[3]]); const foot = step(p, up, -back); L.ground.groundAt(land, ...foot, 1e-4); const h0 = L.TL.UNDER[0]; if (h0 <= 0.004) continue; const side = [p[1] * up[2] - p[2] * up[1], p[2] * up[0] - p[0] * up[2], p[0] * up[1] - p[1] * up[0]]; let long = 0; for (const d of [-0.012, -0.008, -0.004, 0.004, 0.008, 0.012]) { L.ground.groundAt(land, ...step(step(p, side, d), up, 0.002), 1e-4); long += Math.max(0, Math.min(0.3, L.TL.UNDER[0] - h0)); } if (best === null || long > best.mark) best = { g: foot, t: flatTo(foot, p), mark: long }; } if (best !== null) out.push(best); }
  return out.sort((a, b) => b.mark - a.mark).slice(0, many);
}
const turned = (g, t, a) => { const s = [g[1] * t[2] - g[2] * t[1], g[2] * t[0] - g[0] * t[2], g[0] * t[1] - g[1] * t[0]]; return t.map((v, i) => v * Math.cos(a) + s[i] * Math.sin(a)); };
module.exports = { site, landOf, readBy, growRound, still, places, walls, turned, step, unit, dot, axes, flatTo, bench, rgb };
