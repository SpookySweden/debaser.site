// ONE LAND AT EVERY HEIGHT (Luke, 2026-12-23: "when zooming in a lot of structure changes and pops in"). Coming down, every piece of one kind that is large enough to see (60 cells) is looked for in the picture
// taken from half as high: its cells' own places on the land, and whether the same kind lies there, give or take a cell. A piece is LOST when under half of it is; KEPT is the share of all their cells. Walls apart:
// a wall's cell is kept when a wall stands within four cells of its place (the wall is twice as tall by then); one hidden behind a hill counts as gone, so read those as "at most".
// (PAPER STEADY's kept.cjs, for THE NEW GROUND's net. ONE LAND's limits are a gate from piece C on; here it is counted.)
//   node Temp/new-ground/kept.cjs outdir kind:nth[,kind:nth...] [plant]
const { load, fly } = require('../terrain-readable/lib.cjs');
const { whereIn, seenIn, OUT } = require('./meter.cjs');
const fs = require('node:fs');
const [out, worlds] = process.argv.slice(2), name = 'net';
const [W, H] = [480, 270], LEAST = 60;
const L = load({ plants: require('./plants.cjs')[process.argv[4]] ?? [] });
L.FIN.READ.on = true; L.GROUND.on = true; L.G.NOTED.on = true;
const places = () => { const P = new Float32Array(W * H * 3).fill(NaN), at = [0, 0, 0]; for (let i = 0; i < W * H; i += 1) if (L.NET.placeOf(i, at)) { P[i * 3] = at[0]; P[i * 3 + 1] = at[1]; P[i * 3 + 2] = at[2]; } return P; };
const NAMES = Object.fromEntries(Object.entries(L.G_BIOME).map(([k, v]) => [v, k.toLowerCase()]));
const say = (l) => (l === 100 ? 'water' : l === 200 ? 'wall' : NAMES[l] ?? 'kind ' + l);
/** The same kind; from orbit (a cell over 0.002 radii of ground: GLOBE in BRIEF.md, part 2) the same family: woods, open land, bare, cold. */
const FAMILY_OF = require('./families.cjs')(L.G_BIOME);
const like = (a, b, high) => a === b || (high / (W * 0.55) > 0.00125 && a < 100 && b < 100 && FAMILY_OF[a] !== undefined && FAMILY_OF[a] === FAMILY_OF[b]);
fs.mkdirSync(out, { recursive: true });
/** The pieces of a picture: cells side by side with one label. */
function pieces(lb) {
  const of = new Int32Array(W * H), list = [null], pile = [];
  for (let i = 0; i < W * H; i += 1) {
    if (lb[i] === 255 || of[i] !== 0) continue;
    const n = list.length, cells = [];
    pile.push(i); of[i] = n;
    while (pile.length) { const c = pile.pop(), x = c % W; cells.push(c); for (const o of [x > 0 ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W]) if (o >= 0 && o < W * H && of[o] === 0 && lb[o] === lb[i]) { of[o] = n; pile.push(o); } }
    list.push({ label: lb[i], cells });
  }
  return list.slice(1);
}
const rows = [], lost = [];
for (const world of worlds.split(',')) {
  const [kind, nth] = world.split(':');
  const keep = [];
  fly(L, { kind, nth: Number(nth), path: 'down', away: 1.006, frames: 240, every: 2, W, H, sunHigh: 0.62, clouds: false }, (f) => {
    const high = Math.hypot(f.probe.CE[0], f.probe.CE[1], f.probe.CE[2]) - 1;
    const last = keep[keep.length - 1];
    if (last && Math.log2(last.high / high) < 0.5) return;
    keep.push({ high, px: f.px.slice(), lb: L.NET.LAID.what.slice(0, W * H), P: places(), C: Float64Array.from(f.probe.CE), at: { ...f.probe.PROBE_AT }, W, H });
  });
  for (let a = 0; a + 2 < keep.length; a += 1) {
    const A = keep[a], B = keep[a + 2], by = {};
    const wallNear = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i += 1) if (B.lb[i] === 200) { const x = i % W, y = (i / W) | 0; for (let q = Math.max(0, y - 4); q <= Math.min(H - 1, y + 4); q += 1) for (let p = Math.max(0, x - 4); p <= Math.min(W - 1, x + 4); p += 1) wallNear[q * W + p] = 1; }
    for (const piece of pieces(A.lb)) {
      if (piece.cells.length < LEAST) continue;
      let there = 0, same = 0; const now = {};
      for (const i of piece.cells) {
        if (piece.label === 200) {
          if (Number.isNaN(A.P[i * 3]) || !seenIn(B, A.P[i * 3], A.P[i * 3 + 1], A.P[i * 3 + 2])) continue;
          const x = Math.round(OUT[0]), y = Math.round(OUT[1]);
          if (x < 5 || y < 5 || x >= W - 5 || y >= H - 5) continue;
          there += 1; if (wallNear[y * W + x]) same += 1; else now[B.lb[y * W + x]] = (now[B.lb[y * W + x]] ?? 0) + 1;
          continue;
        }
        const j = whereIn(B, A, i);
        if (j < 0 || B.lb[j] === 255 || B.lb[j] === 200) continue;
        there += 1;
        let ok = false;
        for (let b = -W; b <= W && !ok; b += W) for (let d = -1; d <= 1; d += 1) if (like(B.lb[j + b + d], piece.label, A.high)) { ok = true; break; }
        if (ok) same += 1; else now[B.lb[j]] = (now[B.lb[j]] ?? 0) + 1;
      }
      if (there < LEAST / 2) continue;
      const k = piece.label === 200 ? 'wall' : piece.label === 100 ? 'water' : 'land', r = (by[k] ??= { pieces: 0, lost: 0, there: 0, same: 0 });
      r.pieces += 1; r.there += there; r.same += same;
      if (same < there / 2) { r.lost += 1; const to = Object.entries(now).sort((p, q) => q[1] - p[1])[0]; const m = piece.cells[piece.cells.length >> 1]; lost.push({ world, from: +A.high.toFixed(4), to: +B.high.toFixed(4), what: say(piece.label), cells: piece.cells.length, 'still so, %': Math.round((100 * same) / there), 'now mostly': to ? say(Number(to[0])) : '-', x: m % W, y: (m / W) | 0, a }); }
    }
    const s = (k) => (by[k] ? `${by[k].lost} of ${by[k].pieces} lost, ${((100 * by[k].same) / by[k].there).toFixed(1)}% kept` : '-');
    // THE OTHER WAY: what is large below (four times 60 cells) would have been 60 from twice as high. It CAME from nowhere if under a tenth of it was of its kind there.
    const come = {};
    for (const piece of pieces(B.lb)) {
      if (piece.label === 200 || piece.cells.length < LEAST * 4) continue;
      let there = 0, same = 0;
      for (const i of piece.cells) { const j = whereIn(A, B, i); if (j < 0 || A.lb[j] === 255 || A.lb[j] === 200) continue; there += 1; for (let b = -W, ok = false; b <= W && !ok; b += W) for (let d = -1; d <= 1; d += 1) if (like(A.lb[j + b + d], piece.label, A.high)) { ok = true; same += 1; break; } }
      if (there < LEAST) continue;
      const k = piece.label === 100 ? 'water' : 'land', r = (come[k] ??= { pieces: 0, came: 0 });
      r.pieces += 1;
      if (same < there / 10) { r.came += 1; const m = piece.cells[piece.cells.length >> 1]; lost.push({ world, from: +A.high.toFixed(4), to: +B.high.toFixed(4), what: 'CAME: ' + say(piece.label), cells: piece.cells.length, 'still so, %': Math.round((100 * same) / there), 'now mostly': '-', x: m % W, y: (m / W) | 0, a: a + 2 }); }
    }
    const c = (k) => (come[k] ? `${come[k].came} of ${come[k].pieces}` : '-');
    rows.push({ 'land come from nowhere': c('land'), 'water come from nowhere': c('water'), world, from: +A.high.toFixed(4), 'to half as high': +B.high.toFixed(4), land: s('land'), water: s('water'), walls: s('wall') });
  }
  fs.appendFileSync(out + '/keep-' + name + '-' + kind + '.rgba', Buffer.concat(keep.map((k) => Buffer.from(k.px.buffer))));
}
console.table(rows);
console.table(lost.sort((p, q) => q.cells - p.cells).slice(0, 24));
