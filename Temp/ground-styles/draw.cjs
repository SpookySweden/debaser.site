// GROUND STYLES: draws looks. One process a view: the ground is baked once, then every look asked for is drawn over it.
// `--fault`: the meter's own proof, a pattern fixed to the screen. `--where`: a picture of the cells that changed.
//   node Temp/ground-styles/draw.cjs --looks 1,2 [--views green-low,sand-orbit] [--out folder] [--most 4] [--meter] [--scale 2]
// Pictures: <out>/<view>-<look>.png at 480 x 270 cells (`--scale` cells to dots). `--meter`: also a slow drag, the share of the ground that changes.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { load, fly } = require('../terrain-readable/lib.cjs');
/** How far two inks stand apart, 0 to 255 (as Temp/terrain-readable/flicker.cjs has it). */
const far = (a, b) => (Math.abs((a & 255) - (b & 255)) + Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)) + Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255))) / 3;
/** Cells to dots, each S wide. */
const rgb = (px, w, h, S) => {
  const out = Buffer.alloc(w * S * h * S * 3);
  for (let y = 0; y < h * S; y += 1) for (let x = 0; x < w * S; x += 1) {
    const c = px[((y / S) | 0) * w + ((x / S) | 0)];
    const o = (y * w * S + x) * 3;
    out[o] = c & 255;
    out[o + 1] = (c >>> 8) & 255;
    out[o + 2] = (c >>> 16) & 255;
  }
  return out;
};
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const has = (n) => args.includes('--' + n);
const [W, H] = [480, 270];
const WARM = 40;
/** How many pictures apart the two compared stand: far enough that the ground has gone by a cell or more (low down one picture moves it by half of one, and nothing could be seen to flicker). */
const GAP = (name) => (name.endsWith('orbit') ? 4 : 6);
const VIEWS = {
  'green-orbit': { kind: 'temperate', nth: 0, away: 2.2, pace: 2 },
  'green-high': { kind: 'temperate', nth: 0, away: 1.05 },
  'green-low': { kind: 'temperate', nth: 0, away: 1.006 },
  // (Standing: a person's height over the ground, `along` that far on toward where the low view looks.)
  'stand-a': { kind: 'temperate', nth: 0, away: 1.0009, along: 0.0065 },
  'stand-b': { kind: 'temperate', nth: 0, away: 1.0009, along: 0.0095 },
  'stand-c': { kind: 'temperate', nth: 0, away: 1.0009, along: 0.0125 },
  'stand-d': { kind: 'temperate', nth: 0, away: 1.0016, along: 0.0165 },
  'sand-orbit': { kind: 'desert', nth: 4, away: 2.2, pace: 2 },
  'ice-low': { kind: 'ice', nth: 2, away: 1.006 },
  'ice-high': { kind: 'ice', nth: 2, away: 1.05 },
  'ice-orbit': { kind: 'ice', nth: 2, away: 2.2, pace: 2 },
  'sand-high': { kind: 'desert', nth: 4, away: 1.05 },
  'sand-low': { kind: 'desert', nth: 4, away: 1.006 },
};
// `fall-0` to `fall-11`: one place, from orbit to a person's height, each 1.94 times as near the ground as the one before.
for (let k = 0; k < 12; k += 1) VIEWS[`fall-${k}`] = { kind: 'temperate', nth: 0, away: 1 + 1.35 * (0.0009 / 1.35) ** (k / 11) };
/** A view's baked ground, kept from run to run (it is the dear part, and no look changes it). */
const KEEP = path.join(require('node:os').tmpdir(), 'ground-styles-tiles');
const every = (wt) => { const all = []; const walk = (t) => { all.push(t); t.children.forEach((c) => c && !c.asked && walk(c)); }; wt.roots.forEach(walk); return all; };
function restore(L, w, wt, file) {
  if (!fs.existsSync(file)) return;
  const at = new Map(wt.roots.map((t) => [`${t.face}:0:0:0`, t]));
  for (const s of require('node:v8').deserialize(fs.readFileSync(file))) {
    const key = `${s.face}:${s.level}:${s.i}:${s.j}`;
    if (at.has(key)) continue;
    const parent = at.get(`${s.face}:${s.level - 1}:${s.i >> 1}:${s.j >> 1}`);
    if (!parent) continue;
    const t = L.TL.makeTile(s.face, s.level, s.i, s.j, parent, w.eight);
    for (const f of ['height', 'slope', 'raw', 'biome', 'biomeSlope']) t[f] = s[f];
    t.born = 0;
    parent.children[(s.i & 1) + (s.j & 1) * 2] = t;
    wt.count += 1;
    at.set(key, t);
  }
}
function save(wt, file) {
  fs.mkdirSync(KEEP, { recursive: true });
  const all = every(wt).map(({ face, level, i, j, height, slope, raw, biome, biomeSlope }) => ({ face, level, i, j, height, slope, raw, biome, biomeSlope }));
  fs.writeFileSync(file + '.part', require('node:v8').serialize(all));
  fs.renameSync(file + '.part', file);
}
const OUT = path.resolve(opt('out', 'Temp/ground-styles/out'));
const looks = String(opt('looks', '1')).split(',').map(Number);

async function one(name) {
  if (opt('suns')) {
    const { execFileSync } = require('node:child_process');
    const rest = args.filter((a, i) => a !== '--suns' && args[i - 1] !== '--suns' && a !== '--one' && args[i - 1] !== '--one' && a !== '--out' && args[i - 1] !== '--out');
    for (const s of opt('suns').split(',')) execFileSync(process.execPath, [__filename, ...rest, '--one', name, '--sun', s, '--out', path.join(OUT, `sun${s}`)], { stdio: 'inherit' });
    return;
  }
  const sharp = require('sharp');
  const started = Date.now();
  const L = load({ plants: [['tiles.ts', 'const MOST_TILES = 900;', 'const MOST_TILES = 9000;']] });
  const { STYLE, P } = L.style;
  const S = Number(opt('scale', 2));
  const draw = L.T.terrainDraw;
  const got = {};
  const was = new Map();
  // (`--before`: the engine's own PAPER LAND, as its films have it, saved as look 0. A world keeps the switch it was made with: a run of its own.)
  L.FIN.READ.on = true;
  if (has('before')) L.PAPER.on = true;
  const file = path.join(KEEP, `${name}${has('before') ? '-before' : ''}.bin`);
  let mine0 = null;
  // `--down`: the way down from orbit in four seconds; at each of these pictures it and the next are laid against each other.
  const DOWN = [30, 70, 110, 140, 165, 185, 205, 225];
  const coming = (nth, stats, ts, w, px, pw, ph, v) => {
    const first = DOWN.includes(nth);
    if (!first && !DOWN.includes(nth - 1)) return stats();
    for (const n of looks) {
      STYLE.n = n;
      const mine = new Uint32Array(px.length);
      draw(ts, w, mine, pw, ph, v);
      const frame = { px: mine, t: P.t.slice(), C: P.C.slice(), cam: { ...v.camera }, k: Math.tan(v.fovHalf), r: v.r, cx: v.cx, cy: v.cy };
      const g = (got[n] ??= { ms: [0], onward: [], moved: [], pops: [], px: mine });
      if (first) was.set(n, frame);
      else { const m = meter(was.get(n), frame); g.onward.push(+m[0].toFixed(2)); g.pops.push(+m[2].toFixed(2)); }
    }
    STYLE.n = 0;
    return stats();
  };
  // (Every picture is drawn by the same call the sky makes; for each that counts, not the ones that bake the ground, it is drawn again in every look.)
  const T = { ...L.T, terrainDraw: (ts, w, px, pw, ph, v) => {
    if (mine0 === null) {
      draw(ts, w, px, pw, ph, v);
      mine0 = ts.seen.get(w.key).tiles;
      restore(L, w, mine0, file);
    }
    const stats = draw(ts, w, px, pw, ph, v);
    // (The still is the first picture that counts. The meter's pictures come after WARM of the drag: it starts on a spring, and a view that hardly moves
    // makes anything look steady.)
    const nth = Math.round((v.clock - 1030) * 60);
    if (has('down')) return coming(nth, () => stats, ts, w, px, pw, ph, v);
    if (nth !== 1 && !(has('meter') && (nth === WARM + 1 || nth === WARM + 2 || nth === WARM + 1 + GAP(name)))) return stats;
    if (process.env.TIMES) console.error(name, 'baked', Date.now() - started, 'tiles', mine0.count);
    if (has('before')) {
      (got[0] ??= { ms: [0], onward: [], moved: [], pops: [], px: px.slice() });
      return stats;
    }
    for (const n of looks) {
      STYLE.n = n;
      const at = Date.now();
      const mine = new Uint32Array(px.length);
      draw(ts, w, mine, pw, ph, v);
      const ms = Date.now() - at;
      // (`--tell x,y;x,y`: what the look makes of these cells, number by number.)
      if (opt('tell') && nth === 1) for (const spot of opt('tell').split(';')) {
        const [x, y] = spot.split(',').map(Number), i = y * W + x;
        const says = Number.isNaN(P.t[i]) ? 'sky' : L.looks[n - 1].tell(Float64Array.of(P.qx[i], P.qy[i], P.qz[i]), P.t[i] / (W * 0.55));
        console.log('TELL', spot, P.t[i].toExponential(2), JSON.stringify(says, (k, v) => (typeof v === 'number' ? +v.toPrecision(3) : v)));
      }
      // (`--fault`: a pattern fixed to the screen laid over the ground, as the meter's own proof: it must come out far over 5%.)
      if (has('fault')) for (let i = 0; i < mine.length; i += 1) if (!Number.isNaN(P.t[i]) && (Math.imul(i, 2654435761) >>> 13) & 1) mine[i] = 0xff000000;
      if (process.env.TIMES) console.error(name, n, ms, 'ms, tiles', mine0.count);
      const g = (got[n] ??= { ms: [], onward: [], moved: [], pops: [], px: mine });
      g.ms.push(ms);
      if (nth === 1) continue;
      const frame = { px: mine, t: P.t.slice(), C: P.C.slice(), cam: { ...v.camera }, k: Math.tan(v.fovHalf), r: v.r, cx: v.cx, cy: v.cy };
      if (was.has(n)) { const m = meter(was.get(n), frame); if (nth === WARM + 2) { g.onward.push(m[0]); g.pops.push(m[2]); } else g.moved.push(m[1]); }
      if (has('where') && frame.where) g.where = frame.where;
      if (!was.has(n)) was.set(n, frame);
    }
    STYLE.n = 0;
    return stats;
  } };
  // (`--moon`: the ground lit by a moon that high, the sun well down.)
  STYLE.moon = Number(opt('moon', 0));
  let over = null;
  if (VIEWS[name].along) {
    const { w } = require('../terrain-readable/lib.cjs').worldOf(L, VIEWS[name].kind, VIEWS[name].nth);
    const { g, t } = require('../terrain-readable/lib.cjs').placeOf(L, w);
    const [x, y] = [Math.cos(VIEWS[name].along), Math.sin(VIEWS[name].along)];
    over = { g: g.map((v, i) => v * x + t[i] * y), t: t.map((v, i) => v * x - g[i] * y) };
  }
  fly({ ...L, T }, { over, ...VIEWS[name], path: has('down') ? 'down' : 'drag', frames: has('down') ? 240 : has('meter') ? 1 + GAP(name) : 1, skip: has('meter') ? WARM : 0, W, H, clouds: !has('no-clouds') && (name.endsWith('low') || name.startsWith('stand')), sunHigh: Number(opt('sun', 0.62)) }, () => {});
  save(mine0, file);
  fs.mkdirSync(OUT, { recursive: true });
  for (const n of has('before') ? [0] : looks) {
    if (!got[n]) continue;
    await sharp(rgb(got[n].px, W, H, S), { raw: { width: W * S, height: H * S, channels: 3 } }).png().toFile(path.join(OUT, `${name}-${n}.png`));
    if (got[n].where) await sharp(rgb(got[n].where, W, H, S), { raw: { width: W * S, height: H * S, channels: 3 } }).png().toFile(path.join(OUT, `${name}-${n}-where.png`));
    const mean = (a) => (a.length === 0 ? null : +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2));
    const line = has('down') ? JSON.stringify({ view: name, look: n, down: got[n].onward, pop: got[n].pops }) : JSON.stringify({ view: name, look: n, ms: Math.round(mean(got[n].ms)), next: mean(got[n].onward), moved: mean(got[n].moved), pop: mean(got[n].pops) });
    console.log(line);
    if (has('meter') || has('down')) fs.writeFileSync(path.join(OUT, `${name}-${n}.json`), line);
  }
  console.error(`${name}: ${((Date.now() - started) / 1000).toFixed(0)} s`);
}
/** STEADY, as flicker.cjs has it, for the looks' own rays: of the cells whose ground stood square on a cell a picture ago, how many are another colour. */
function meter(a, b) {
  const at = (f, x, y, z) => {
    const c = f.cam;
    const dx = x - f.C[0], dy = y - f.C[1], dz = z - f.C[2];
    const d = dx * c.fx + dy * c.fy + dz * c.fz;
    return [((dx * c.rx + dy * c.ry + dz * c.rz) / d / f.k) * f.r + f.cx - 0.5, ((dx * c.dx + dy * c.dy + dz * c.dz) / d / f.k) * f.r + f.cy - 0.5, d];
  };
  // (A cell's place is where its own ray met the ground: on a sheer face the height under it is not the height it was met at.)
  const place = (f, i) => {
    const c = f.cam;
    const u = (((i % W) + 0.5 - f.cx) / f.r) * f.k, v = ((((i / W) | 0) + 0.5 - f.cy) / f.r) * f.k;
    const d = [c.fx + u * c.rx + v * c.dx, c.fy + u * c.ry + v * c.dy, c.fz + u * c.rz + v * c.dz];
    const n = f.t[i] / Math.hypot(...d);
    return [f.C[0] + d[0] * n, f.C[1] + d[1] * n, f.C[2] + d[2] * n];
  };
  // [0] `next`, STEADY's way: every cell, one picture to the next. [1] `moved`, stricter: across GAP pictures, only ground that has gone by a cell or more
  // (what stands still under the view cannot be seen to flicker).
  // [2] POP, as Temp/paper-steady/meter.cjs has it: this ink stood nowhere within a cell of where its land was a picture ago (an edge that goes along with the
  // land by a cell is no fault). Every cell of land counts there, not only those square on a cell.
  let all = 0, popped = 0;
  let cells = 0, changed = 0, went = 0, wrong = 0;
  b.where = new Uint32Array(b.px.length);
  for (let i = 0; i < b.px.length; i += 1) {
    if (Number.isNaN(b.t[i])) continue;
    const [x, y, z] = place(b, i);
    const [ax, ay, ad] = at(a, x, y, z);
    if (!(ad > 0)) continue;
    const cx = Math.round(ax), cy = Math.round(ay);
    if (cx > 0 && cy > 0 && cx < W - 1 && cy < H - 1) {
      let seen = false;
      for (let dy = -1; dy <= 1 && !seen; dy += 1) for (let dx = -1; dx <= 1 && !seen; dx += 1) seen = far(a.px[(cy + dy) * W + cx + dx], b.px[i]) < 4;
      all += 1;
      if (!seen) popped += 1;
    }
    if (Math.abs(ax - cx) > 0.15 || Math.abs(ay - cy) > 0.15 || cx < 0 || cy < 0 || cx >= W || cy >= H) continue;
    const j = cy * W + cx;
    if (Number.isNaN(a.t[j]) || Math.abs(a.t[j] - Math.hypot(x - a.C[0], y - a.C[1], z - a.C[2])) > a.t[j] * 0.03) continue;
    const by = far(a.px[j], b.px[i]);
    b.where[i] = by >= 4 ? 0xff0000ff : 0xff505050;
    cells += 1;
    if (by >= 4) changed += 1;
    if (j !== i) { went += 1; if (by >= 4) wrong += 1; }
  }
  if (process.env.TIMES) console.error('cells compared', went);
  return [(100 * changed) / Math.max(1, cells), (100 * wrong) / Math.max(1, went), (100 * popped) / Math.max(1, all)];
}
module.exports = { VIEWS };
if (require.main === module) {
  if (opt('one')) one(opt('one')).catch((e) => { console.error(e); process.exit(1); });
  else {
    const views = opt('views', Object.keys(VIEWS).join(',')).split(',');
    let next = 0;
    let bad = 0;
    const run = () => new Promise((done) => {
      if (next >= views.length) return done();
      const v = views[next++];
      const p = spawn(process.execPath, [__filename, ...args, '--one', v], { stdio: 'inherit' });
      p.on('close', (code) => { if (code !== 0) bad += 1; run().then(done); });
    });
    Promise.all(Array.from({ length: Number(opt('most', 4)) }, run)).then(() => process.exit(bad));
  }
}
