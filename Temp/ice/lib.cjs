// ICE: what its check, its pictures and its stopwatches share. The site's own ground code with the switch thrown, a land grown, and a still of it in the site's own drawing.
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp');
const V = require('../land-by-rain/view.cjs'); const S = require('../land-by-rain/stand.cjs'); const { bench } = V; const { step, flatTo } = S; const TERRAIN = bench.TERRAIN;
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }; const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** The site's code for drawing, ice on or off. */
function withIce(on = true, opts) { const L = V.withLand(opts); L.ice = L.get(path.join(TERRAIN, 'grown', 'ice.ts')); L.lines = L.get(path.join(TERRAIN, 'grown', 'lines.ts')); L.ice.GROWN.ice = on; L.FIN.READ.on = true; return L; }
/** The tiles read this land from now on (null: today's ground). */
function readBy(L, land) { V.readBy(L, land); L.TL.landUnder.ice = land === null ? null : { kind: L.ice.iceKind, frozen: L.ice.lakeFrozen }; }
const landOf = (L, w) => { const land = L.pieces.makeLand(w); land.world = L.pieces.whole(L.pieces.worldSteps(w)); return land; };
const grow = (L, land, n) => L.pieces.whole(L.pieces.pieceSteps(land, n));
/** One still, raw: `over` { g, t } where and which way, `away` how far from the world's middle (radii). */
function still(L, land, { kind, nth, over, away, W = 480, H = 270, sunHigh = 0.5, clouds = false }) { if (land !== null) for (const n of L.live.wantedAt(over.g, away - 1, 1.6)) grow(L, land, n); readBy(L, land); let last = null; bench.fly(L, { kind, nth, path: 'still', frames: 1, away, over, clouds, W, H, sunHigh }, (f) => { last = f; }); return last.px; }
/** Stills laid out in a sheet: rows of raw pictures (null: left out). */
async function sheet(file, rows, { W = 480, H = 270, scale = 2, words = [] } = {}) {
  const w = W * scale, h = H * scale, gap = 8, top = words.length ? 40 : 0, cols = Math.max(...rows.map((r) => r.length)); const parts = [];
  for (const [r, row] of rows.entries()) for (const [c, px] of row.entries()) if (px) parts.push({ input: V.rgb(px, W, H, scale), raw: { width: w, height: h, channels: 3 }, left: c * (w + gap), top: top + r * (h + gap) });
  for (const [c, t] of words.entries()) parts.push({ input: Buffer.from(`<svg width="400" height="40"><text x="12" y="28" fill="#fff" font-size="24" font-family="monospace">${t}</text></svg>`), left: c * (w + gap), top: 0 });
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); await sharp({ create: { width: cols * (w + gap) - gap, height: rows.length * (h + gap) - gap + top, channels: 3, background: '#000' } }).composite(parts).png({ palette: true }).toFile(file); console.log(file);
}
module.exports = { ...V, ...S, TERRAIN, withIce, readBy, landOf, grow, still, sheet, unit, dot };
/** Where a tongue ends on dry land (`snout`: one stands a little below it, looking up it), where old ice left a long lake (`lake`: at its lower end, looking along it), where a dome's edge meets bare ground (`edge`): the best, well apart: [{ g, t, mark }]. */
function icePlaces(L, land, what, many = 1) {
  const { world } = land, B = L.ball, K = B.KEEPS; const list = []; const P = new Float64Array(3); const put = (name, k) => { const o = B.whereIs(name); L.TL.facePoint(o.f, o.a0 + (((k % K) - B.EDGE) / B.CORE) * o.side, o.b0 + ((((k / K) | 0) - B.EDGE) / B.CORE) * o.side, P); return [...P]; };
  const next = (p, k) => { const d = p.rec[k]; if (d === 8) return -1; const x = (k % K) + L.grid.DX[d], y = ((k / K) | 0) + L.grid.DY[d]; return x < 0 || y < 0 || x >= K || y >= K ? -1 : y * K + x; }; const inner = (k) => { const x = k % K, y = (k / K) | 0; return Math.min(x, y, K - 1 - x, K - 1 - y); };
  const names = new Map(); for (let c = 0; c < world.h.length; c += 1) { if (world.h[c] <= 0.02 || Math.abs(world.at[c * 3 + 1]) > 0.8) continue; const q = [...world.at.subarray(c * 3, c * 3 + 3)]; const n = B.pieceAt(1, ...q); const j = world.rec[c]; const v = what === 'lake' ? (world.iceWas[c] > 5e-5 && world.bal[c] < -0.02 ? 1 : 0) : j >= 0 && world.h[j] > 0 && world.iceQ[c] > 2e-5 && world.iceQ[j] < world.iceQ[c] * 0.7 ? Math.sqrt(world.iceQ[c] * 1e4) : 0; names.set(n, (names.get(n) ?? 0) + v); }
  for (const [name] of [...names].sort((a, b) => b[1] - a[1]).slice(0, 10)) {
    const p = grow(L, land, name); if (p.top === undefined) continue;
    if (what === 'lake') { if (p.level === undefined) continue; const by = new Map(); for (let k = 0; k < K * K; k += 1) if (p.level[k] > 0 && inner(k) >= B.EDGE) { if (!by.has(p.level[k])) by.set(p.level[k], []); by.get(p.level[k]).push(k); } for (const l of by.values()) { const all = l.map((k) => put(name, k)); let far = 0, a = null, b = null; for (const u of all) for (const v of all) { const d = 1 - dot(u, v); if (d > far) { far = d; a = u; b = v; } } if (a === null) continue; const h = (q) => { const [u, v] = [B.onFace(B.whereIs(name).f, ...q), 0]; void u; void v; return 0; }; void h; const long = Math.sqrt(2 * far); const end = step(a, flatTo(a, b), -0.006); list.push({ g: end, t: flatTo(end, b), mark: long * 40 + Math.min(1, l.length / 60), long }); } continue; }
    for (let k = 0; k < K * K; k += 1) { if (inner(k) < B.EDGE || !(p.ice[k] > 0.012) || p.bal[k] > 0) continue; const j = next(p, k); if (j < 0 || p.ice[j] > 0.004 || p.h[j] <= 0.02) continue; let e = j; for (let n = 0; n < (what === 'edge' ? 3 : 4); n += 1) { const m = next(p, e); if (m < 0 || p.h[m] <= 0.01) break; e = m; } let high = 0; for (let v = -24; v <= 24; v += 4) for (let u = -24; u <= 24; u += 4) { const x = (k % K) + u, y = ((k / K) | 0) + v; if (x >= 0 && y >= 0 && x < K && y < K) high = Math.max(high, p.top[y * K + x]); } let lies = 0, all = 0; for (let v = -9; v <= 9; v += 1) for (let u = -9; u <= 9; u += 1) { const x = (e % K) + u, y = ((e / K) | 0) + v; if (x < 0 || y < 0 || x >= K || y >= K) continue; all += 1; if (p.ice[y * K + x] > 0.004 || p.bal[y * K + x] > 0) lies += 1; } const g = put(name, e); list.push({ g, t: flatTo(g, put(name, k)), mark: Math.min(1.2, Math.sqrt(p.iceQ[k] * 1e4)) + Math.min(1, high) - Math.abs(lies / all - 0.3) * 3 }); }
  }
  list.sort((a, b) => b.mark - a.mark); const out = []; for (const p of list) { if (out.every((o) => dot(o.g, p.g) < 0.995)) out.push(p); if (out.length === many) break; } return out;
}
const allPlaces = (L, land, what, many) => (['snout', 'lake', 'edge'].includes(what) ? icePlaces(L, land, what, many) : S.places(L, land, what, many));
Object.assign(module.exports, { places: allPlaces });
