// STILLS FROM WHERE ONE STANDS: today's ground (BEFORE) beside the grown land (NEW), from standing height and from low flight, on the readable ground, in the site's own drawing.
//   node Temp/land-by-rain/stand.cjs out.png --kind temperate --nth 3 [--at range|valley|side] [--spot 0] [--aways 1.0125,1.003] [--turn 0] [--only new] [--clouds] [--scale 2] [--words: BEFORE and NEW over them]
// `range`: at the foot of a range, looking to its peaks; `valley`: in a river's valley among mountains, looking up it; `side`: beside a great river, looking across at the ground a side valley comes out of.
// The places are found by the world's own coarse land and the grown water, never by hand.
const path = require('node:path'); const fs = require('node:fs'); const sharp = require('sharp'); const { withLand, readBy, bench, rgb } = require('./view.cjs');
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }; const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const axes = (q) => { const e = unit([q[2], 0, -q[0]]); return [e, [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]]]; };
const step = (q, t, d) => unit(q.map((v, i) => v + t[i] * d)); const flatTo = (q, p) => { const t = p.map((v, i) => v - q[i]); const d = dot(t, q); return unit(t.map((v, i) => v - d * q[i])); };
/** The best places of a kind, well apart: [{ g, t, mark }]. */
function places(L, land, what, many = 1) {
  const { world, w } = land; const { own, area, rec, at, h } = world; const B = L.ball; const list = []; const at3 = (c) => [...at.subarray(c * 3, c * 3 + 3)];
  const ownAt = (q) => { B.netAt(...q); return B.onNet(own); };
  const feeds = new Int32Array(h.length).fill(-1); for (let d = 0; d < h.length; d += 1) if (rec[d] >= 0 && (feeds[rec[d]] < 0 || area[d] > area[feeds[rec[d]]])) feeds[rec[d]] = d;
  for (let c = 0; c < h.length; c += 1) {
    if (h[c] <= 0.03 || Math.abs(at[c * 3 + 1]) > 0.62) continue; const q = at3(c); const [e, n] = axes(q);
    if (what === 'range') {
      if (own[c] > 0.3) continue; let best = null;
      for (let a = 0; a < 16; a += 1) { const t = e.map((v, i) => v * Math.cos((a * Math.PI) / 8) + n[i] * Math.sin((a * Math.PI) / 8)); const o = e.map((v, i) => -v * Math.sin((a * Math.PI) / 8) + n[i] * Math.cos((a * Math.PI) / 8)); let sum = 0; for (const d of [0.06, 0.085, 0.11]) for (const s of [-0.045, -0.02, 0, 0.02, 0.045]) sum += Math.min(1.2, ownAt(step(step(q, t, d), o, s))); if (best === null || sum > best.mark) best = { g: q, t, mark: sum }; }
      list.push(best);
    } else {
      if (rec[c] < 0 || area[c] < (what === 'side' ? 3e-3 : 5e-4) || (what === 'valley' && own[c] < 0.12)) continue; let sum = 0; for (let a = 0; a < 12; a += 1) for (const d of [0.02, 0.035]) { const p = step(q, e.map((v, i) => v * Math.cos((a * Math.PI) / 6) + n[i] * Math.sin((a * Math.PI) / 6)), d); sum += Math.min(0.8, Math.max(0, ownAt(p) - h[c])); }
      const up = feeds[c]; if (up < 0) continue; list.push({ g: q, t: flatTo(q, at3(up)), mark: sum });
    }
  }
  list.sort((a, b) => b.mark - a.mark); const out = []; for (const p of list) { if (out.every((o) => dot(o.g, p.g) < 0.95)) out.push(p); if (out.length === many) break; }
  // (To the river itself: where the finest land's water is greatest near by, so that one stands in the valley's floor and not beside it.)
  if (what !== 'range') for (const p of out) { { const name = B.pieceAt(2, ...p.g); const o = L.pieces.whole(L.pieces.pieceSteps(land, name)); const here = B.whereIs(name); let best = 0; const P = new Float64Array(3); for (let y = B.EDGE; y < B.KEEPS - B.EDGE; y += 1) for (let x = B.EDGE; x < B.KEEPS - B.EDGE; x += 1) { const k = y * B.KEEPS + x; if (o.area[k] <= best || o.h[k] <= 0.01) continue; L.T.facePoint(here.f, here.a0 + ((x - B.EDGE) / B.CORE) * here.side, here.b0 + ((y - B.EDGE) / B.CORE) * here.side, P); if (dot([...P], p.g) < 1 - 0.0004) continue; best = o.area[k]; p.at = [...P]; } if (p.at) { p.t = flatTo(p.at, step(p.at, p.t, 0.1)); p.g = p.at; } } }
  void w; return out;
}
const turned = (g, t, a) => { const s = [g[1] * t[2] - g[2] * t[1], g[2] * t[0] - g[0] * t[2], g[0] * t[1] - g[1] * t[0]]; return t.map((v, i) => v * Math.cos(a) + s[i] * Math.sin(a)); };
/** One still, raw. */
function still(L, land, who, { kind, nth, over, away, clouds = false, W = 480, H = 270, sunHigh = 0.5 }) {
  if (who === 'new') for (const n of L.live.wantedAt(over.g, away - 1, 1.6)) L.pieces.whole(L.pieces.pieceSteps(land, n)); readBy(L, who === 'new' ? land : null); let last = null; bench.fly(L, { kind, nth, path: 'still', frames: 1, away, over, clouds, W, H, sunHigh }, (f) => { last = f; }); return last.px;
}
module.exports = { places, still, turned, step, unit, flatTo };
if (require.main === module) (async () => {
  const args = process.argv.slice(2); const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }; const kind = opt('kind', 'temperate'), nth = +opt('nth', 3), S = +opt('scale', 2), W = 480, H = 270;
  const L = withLand(); L.FIN.READ.on = true; const { w } = bench.worldOf(L, kind, nth); const land = L.pieces.makeLand(w); land.world = L.pieces.whole(L.pieces.worldSteps(w)); const spots = opt('spots', opt('spot', '0')).split(',').map(Number); const found = places(L, land, opt('at', 'range'), Math.max(...spots) + 1);
  const cols = opt('only', '') === '' ? ['old', 'new'] : [opt('only')]; const rows = []; for (const s of spots) for (const away of opt('aways', '1.0125,1.003').split(',').map(Number)) for (const turn of opt('turn', '0').split(',').map(Number)) rows.push({ s, away, turn }); const parts = [];
  for (const [r, { s, away, turn }] of rows.entries()) for (const [c, who] of cols.entries()) { const p = found[s]; if (p === undefined) continue; const over = { g: p.g, t: turned(p.g, p.t, turn) }; const px = still(L, land, who, { kind, nth, over, away, clouds: args.includes('--clouds') }); parts.push({ input: await sharp(rgb(px, W, H, S), { raw: { width: W * S, height: H * S, channels: 3 } }).png().toBuffer(), left: c * (W * S + 8), top: r * (H * S + 8) + (args.includes('--words') ? 40 : 0) }); }
  const more = args.includes('--words') ? 40 : 0; if (more > 0) for (const [c, who] of cols.entries()) parts.push({ input: Buffer.from(`<svg width="200" height="40"><text x="12" y="28" fill="#fff" font-size="24" font-family="monospace">${who === 'old' ? 'BEFORE' : 'NEW'}</text></svg>`), left: c * (W * S + 8), top: 0 });
  fs.mkdirSync(path.dirname(path.resolve(args[0])), { recursive: true }); await sharp({ create: { width: cols.length * (W * S + 8) - 8, height: rows.length * (H * S + 8) - 8 + more, channels: 3, background: '#000' } }).composite(parts).png({ palette: true }).toFile(args[0]); console.log(args[0], found.map((p) => p.mark.toFixed(2)).join(' '));
})();
