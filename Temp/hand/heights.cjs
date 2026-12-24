// ONE LAND AT EVERY HEIGHT: a lake and a dam of his, from 1.16 radii down to the ground, beside the same picture without them.
//   node Temp/hand/heights.cjs [--w 384 --h 216] [--png out.png]
const { open, overCell } = require('./scene.cjs');
/** `make(S, q)` shapes the land about place q; back: per height, the cells that differ about it, how far their middle lies from it (places), how strong they are, how many are the full ink of water. */
function heights({ plants = [], W = 384, H = 216, make, from = 0.16, to = 0.0045, steps = 14, keep = null }) {
  const S = open({ nth: 10, W, H, plants }); S.air = 1000; const way = overCell(S, 5212, 1.0045).t; S.whole();
  const q = S.under(W * 0.5, H * 0.6); make(S, q); S.tell(true); S.settleList(); S.draw();
  const { shown, L } = S, lookers = L.TL.handOn, rows = []; const before = lookers.before, came = lookers.came;
  const cam = { ...S.cam };
  // The same world with nothing of his on it: its tiles as they were baked.
  const bare = (f) => { const all = []; const walk = (t) => { if (t.bare !== null) { all.push([t, t.height, t.slope, t.raw, t.biome]); Object.assign(t, { height: t.bare.height, slope: t.bare.slope, raw: t.bare.raw, biome: t.bare.biome, kinds: null }); } t.children.forEach((c) => c !== null && walk(c)); }; [...S.ts.seen.values()][0].tiles.roots.forEach(walk); lookers.before = null; f(); lookers.before = before; for (const [t, height, slope, raw, biome] of all) Object.assign(t, { height, slope, raw, biome, kinds: null }); };
  for (let n = 0; n < steps; n += 1) {
    const away = 1 + from * (to / from) ** (n / (steps - 1));
    // The place in the middle of the view, whatever the height.
    const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }; const t = unit(way.map((v, i) => v - way.reduce((x, c, k) => x + c * q.at[k], 0) * q.at[i])); S.look(unit(q.at.map((v, i) => v - t[i] * (away - 1) * 2.2)), t, away); S.whole();
    const now = S.px.slice(); let was = null; S.clock += 0.0001; bare(() => { S.draw(); was = S.px.slice(); }); S.clock += 0.0001; S.draw();
    const tiles = [...S.ts.seen.values()][0].tiles; void tiles;
    let cells = 0, sx = 0, sy = 0, sum = 0; now.forEach((c, i) => { const d = Math.abs((c & 255) - (was[i] & 255)) + Math.abs(((c >> 8) & 255) - ((was[i] >> 8) & 255)) + Math.abs(((c >> 16) & 255) - ((was[i] >> 16) & 255)); if (d < 12) return; cells += 1; sum += d; sx += (i % W) * d; sy += Math.floor(i / W) * d; });
    const at = cells === 0 ? null : S.under(sx / sum, sy / sum), off = at === null ? 0 : Math.hypot(...at.at.map((v, i) => v - q.at[i])) / 6.1e-5;
    // One cell, in places: how large a thing has to be to be seen there.
    const cell = ((away - 1) * Math.tan(S.fov) * 2) / H / 6.1e-5;
    rows.push({ away, cells, off, sum: sum / Math.max(1, cells), cell }); keep?.(now, was, away);
  }
  void came; void cam; void shown; return rows;
}
const lake = (S, q) => { S.run(70, () => S.hand('lower', q, 34)); S.run(240, () => S.hand('rain', q, 28)); S.run(600); };
const dam = (S, q) => { for (let k = -5; k <= 5; k += 1) { const p = { ...q, x: q.x, y: q.y }; let [x, y] = [S.H.places.iIn(q.key) * 16 + q.x + k * 9, S.H.places.jIn(q.key) * 16 + q.y]; p.key = S.H.places.keyOf(S.H.places.faceIn(q.key), x >> 4, y >> 4); p.x = x & 15; p.y = y & 15; S.run(90, () => S.hand('raise', p, 13)); } S.run(900); };
module.exports = { heights, lake, dam };
if (require.main === module) {
  const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }; const shots = [];
  const [W, H] = [+opt('w', 384), +opt('h', 216)];
  for (const r of heights({ W, H, make: args.includes('--dam') ? dam : lake, plants: args.includes('--no-tint') ? [['hand/tint.ts', 'export const TINT = 0.1249;', 'export const TINT = 9;']] : [], keep: (now) => shots.push(now) })) console.log(`${r.away.toFixed(4)} radii, a cell ${r.cell.toFixed(1)} places: ${String(r.cells).padStart(5)} cells differ, ${r.off.toFixed(0)} places off, ${r.sum.toFixed(0)} strong`);
  if (opt('png', null)) {
    const cols = 3, rows = Math.ceil(shots.length / cols), px = Buffer.alloc(W * cols * H * rows * 3);
    shots.forEach((s, n) => { const [ox, oy] = [(n % cols) * W, Math.floor(n / cols) * H]; s.forEach((c, i) => { const o = ((oy + Math.floor(i / W)) * W * cols + ox + (i % W)) * 3; px[o] = c & 255; px[o + 1] = (c >> 8) & 255; px[o + 2] = (c >> 16) & 255; }); });
    require('sharp')(px, { raw: { width: W * cols, height: H * rows, channels: 3 } }).png().toFile(opt('png'));
  }
}
