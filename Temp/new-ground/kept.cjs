// ONE LAND AT EVERY HEIGHT (Luke, 2026-12-23: "when zooming in a lot of structure changes and pops in"). Coming down, every piece of one kind that is large enough to see (60 cells) is looked for in the picture
// taken from half as high: its cells' own places on the land, and whether the same kind lies there, give or take a cell. A piece is LOST when under half of it is; KEPT is the share of all their cells. Walls apart:
// a wall's cell is kept when a wall stands within four cells of its place (the wall is twice as tall by then); one hidden behind a hill counts as gone, so read those as "at most".
// A piece whose kind lies within four cells (two of the picture from higher up) of more than half of its places has MOVED its border, as a finer map may; it is not lost. Only ground both pictures show is asked, and only what is over three cells wide both ways.
// (PAPER STEADY's kept.cjs, for THE NEW GROUND's net. ONE LAND's limits are a gate from piece C on; here it is counted.)
//   node Temp/new-ground/kept.cjs outdir kind:nth[,kind:nth...] [plant]
const { load, fly } = require('../terrain-readable/lib.cjs');
const { whereIn, seenIn, OUT } = require('./meter.cjs');
const fs = require('node:fs');
const [out, worlds] = process.argv.slice(2), name = 'net';
const [W, H] = [480, 270], LEAST = 60;
const L = load({ plants: [...(require('./plants.cjs')[process.argv[4]] ?? []), ...JSON.parse(process.env.PLANT ?? '[]')] });
L.FIN.READ.on = true; L.GROUND.on = true; L.G.NOTED.on = true;
const FLAT = 0.08;
/** Whether a kind lies within so many cells of cell j. */
const about = (lb, j, r, is) => { const x = j % W, y = (j / W) | 0; for (let q = Math.max(0, y - r); q <= Math.min(H - 1, y + r); q += 1) for (let p = Math.max(0, x - r); p <= Math.min(W - 1, x + r); p += 1) if (is(lb[q * W + p])) return true; return false; };

/** The cell of picture `was` that shows the very place cell i of `now` shows, or -1. (The meter's own answer takes ground up to eight cells off for it: a lake gone behind the ball's rim, or behind a hill, was counted as the ground before it. Here the place lies between the nearest and the farthest of the nine cells there, or it is hidden.) */
function shownIn(was, now, i) {
  const x = now.P[i * 3], y = now.P[i * 3 + 1], z = now.P[i * 3 + 2];
  // (Nor ground past the ball's rim, or seen flatter than FLAT in either: there one cell is a dozen cells of land.)
  for (const { C } of [was, now]) { const a = C[0] - x, b = C[1] - y, c = C[2] - z; if (!(a * x + b * y + c * z > FLAT * Math.hypot(a, b, c))) return -1; }
  const j = whereIn(was, now, i);
  if (j < 0) return -1;
  seenIn(was, now.P[i * 3], now.P[i * 3 + 1], now.P[i * 3 + 2]);
  const d = OUT[2], cell = (2 * d * was.at.k) / was.at.r;
  // (Right there, no more than three cells of the ground as it is seen: else it is the far side of a wall's edge.)
  { const a = was.C[0] - x, b = was.C[1] - y, c = was.C[2] - z, flat = (a * x + b * y + c * z) / Math.hypot(a, b, c); seenIn(was, was.P[j * 3], was.P[j * 3 + 1], was.P[j * 3 + 2]); if (d - OUT[2] > (1.5 * cell) / flat) return -1; }
  let near = Infinity, far = 0;
  for (let b = -W; b <= W; b += W) for (let a = -1; a <= 1; a += 1) { const k = (j + b + a) * 3; if (Number.isNaN(was.P[k])) return -1; seenIn(was, was.P[k], was.P[k + 1], was.P[k + 2]); if (OUT[2] < near) near = OUT[2]; if (OUT[2] > far) far = OUT[2]; }
  return d > near - cell && d < far + cell ? j : -1;
}
const places = () => { const P = new Float32Array(W * H * 3).fill(NaN), at = [0, 0, 0]; for (let i = 0; i < W * H; i += 1) if (L.NET.placeOf(i, at)) { P[i * 3] = at[0]; P[i * 3 + 1] = at[1]; P[i * 3 + 2] = at[2]; } return P; };
const NAMES = Object.fromEntries(Object.entries(L.G_BIOME).map(([k, v]) => [v, k.toLowerCase()]));
const say = (l) => (l === 100 ? 'water' : l === 200 ? 'wall' : NAMES[l] ?? 'kind ' + l);
/** The same kind; from orbit (a cell over 0.002 radii of ground: GLOBE in BRIEF.md, part 2) the same family: woods, open land, bare, cold. */
const FAMILY_OF = require('./families.cjs')(L.G_BIOME);
const like = (a, b, high) => a === b || (high / (W * 0.55) > 0.002 && a < 100 && b < 100 && FAMILY_OF[a] !== undefined && FAMILY_OF[a] === FAMILY_OF[b]);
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
      let there = 0, same = 0, close = 0; const now = {}, thick = new Map();
      for (const i of piece.cells) {
        if (piece.label === 200) {
          if (Number.isNaN(A.P[i * 3]) || !seenIn(B, A.P[i * 3], A.P[i * 3 + 1], A.P[i * 3 + 2])) continue;
          const x = Math.round(OUT[0]), y = Math.round(OUT[1]);
          if (x < 5 || y < 5 || x >= W - 5 || y >= H - 5) continue;
          there += 1; if (wallNear[y * W + x]) same += 1; else now[B.lb[y * W + x]] = (now[B.lb[y * W + x]] ?? 0) + 1;
          continue;
        }
        const j = shownIn(B, A, i);
        if (j < 0 || B.lb[j] === 255 || B.lb[j] === 200) continue;
        there += 1;
        { const x = j % W, y = (j / W) | 0, t = thick.get(x); if (t === undefined) thick.set(x, [y, y]); else { if (y < t[0]) t[0] = y; if (y > t[1]) t[1] = y; } }
        let ok = false;
        for (let b = -W; b <= W && !ok; b += W) for (let d = -1; d <= 1; d += 1) if (like(B.lb[j + b + d], piece.label, A.high)) { ok = true; break; }
        if (ok || about(B.lb, j, 4, (l) => like(l, piece.label, A.high))) close += 1;
        if (ok) same += 1; else now[B.lb[j]] = (now[B.lb[j]] ?? 0) + 1;
      }
      if (there < LEAST / 2) continue;
      // (Only what is over three cells wide both ways in the lower picture too: far off, land lies flatter to the eye the lower it goes, and a lake becomes a line.)
      if (piece.label !== 200 && (thick.size <= 3 || [...thick.values()].map(([p, q]) => q - p + 1).sort((p, q) => p - q)[thick.size >> 1] <= 3)) continue;
      const k = piece.label === 200 ? 'wall' : piece.label === 100 ? 'water' : 'land', r = (by[k] ??= { pieces: 0, lost: 0, there: 0, same: 0 });
      r.pieces += 1; r.there += there; r.same += same;
      if (piece.label !== 200 && same < there / 2 && close >= there / 2) r.moved = (r.moved ?? 0) + 1;
      else if (same < there / 2) { r.lost += 1; const to = Object.entries(now).sort((p, q) => q[1] - p[1])[0]; const m = piece.cells[piece.cells.length >> 1]; lost.push({ world, from: +A.high.toFixed(4), to: +B.high.toFixed(4), what: say(piece.label), cells: piece.cells.length, 'still so, %': Math.round((100 * same) / there), 'now mostly': to ? say(Number(to[0])) : '-', x: m % W, y: (m / W) | 0, a }); }
    }
    const s = (k) => (by[k] ? `${by[k].lost} of ${by[k].pieces} lost, ${((100 * by[k].same) / by[k].there).toFixed(1)}% kept${by[k].moved ? `, ${by[k].moved} moved` : ''}` : '-');
    // THE OTHER WAY: what is large below (four times 60 cells) would have been 60 from twice as high. It CAME from nowhere if under a tenth of it was of its kind there.
    const come = {};
    for (const piece of pieces(B.lb)) {
      if (piece.label === 200 || piece.cells.length < LEAST * 4) continue;
      let there = 0, same = 0;
      for (const i of piece.cells) { const j = shownIn(A, B, i); if (j < 0 || A.lb[j] === 255 || A.lb[j] === 200) continue; there += 1; if (about(A.lb, j, 2, (l) => like(l, piece.label, A.high))) same += 1; }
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
