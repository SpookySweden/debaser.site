// LAND LOOKS: the near pictures of the target. One eye, one record, one sun, two hands: what is nearer than some hundred metres by the valley's own maker and drawer
// with trees grown branch by branch, what is farther by the target's drawer (draw2.cjs). The near one's brightness is matched to the far one's where they meet.
//   node Temp/land-looks/near.cjs <views> [--place town] [--name n1] [--ss 2] [--meet 700] [--sun degrees,high]      into Temp/one-land/out/posts/
// The record must stand: Temp/one-land/go.cjs makes it (Temp/paper-fits/out/<place>).
const fs = require('node:fs'), path = require('node:path'), trees = require('../valley/trees.cjs');
// FORTY-EIGHT TREES are grown; each stands in many places. (Put in before the drawer takes hold of `grow`.)
const growOne = trees.grow, shapes = new Map();
trees.grow = (t) => { if (t.shape === undefined) return growOne(t); let g = shapes.get(t.shape); if (!g) { g = growOne(t.model); shapes.set(t.shape, g); } return g; };
const makeGround = require('../whole-world/ground.cjs'), makeLand = require('../valley/land.cjs'), drawer = require('../metre/draw.cjs'), PLAN = require('../one-land/plan.cjs'), { view, placeOf } = require('../one-land/posts2.cjs'), { draw } = require('../one-land/draw2.cjs'), W0 = require('../round-ground/world.cjs'), { png } = require('../world-ladder/lib.cjs'), { rnd, noise, clamp, smooth } = require('../valley/num.cjs');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, D = Math.PI / 180, [W, H] = [600, 323], ss = Number(opt('ss', 2)), MEET = Number(opt('meet', 700)), name = opt('name', 'n1'), OUT = path.join(__dirname, '..', 'one-land', 'out', 'posts');
fs.mkdirSync(OUT, { recursive: true }); const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), 's', ...a);
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, out = (y) => Math.round(255 * clamp(y <= 0.0031308 ? y * 12.92 : 1.055 * y ** (1 / 2.4) - 0.055));

(async () => {
  const dir = path.join(__dirname, '..', 'paper-fits', 'out', opt('place', 'town')), rec = PLAN.open(dir), C = W0.code(), q = placeOf(rec); q.sun = opt('sun') ? opt('sun').split(',').map(Number) : [q.yaw / D + 60, 15]; say('the record', JSON.stringify({ height: Math.round(q.height), yaw: Math.round(q.yaw / D), sun: q.sun.map(Math.round) }));

  // THE LAND at 12 m for the valley's maker: the record's heights, its rivers' own heights cut in, and what comes in over the rim.
  const n = 1024, cell = 12, x0 = (-(n - 1) / 2) * cell, Z = new Float32Array(n * n), L6 = rec.L.find((l) => l.level === 6), Q = L6.lines; for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) { const p = rec.back(x0 + i * cell, x0 + j * cell); Z[j * n + i] = rec.height(p[0], p[1], p[2], 12); }
  const at = (x, y) => { const i = Math.round((x - x0) / cell), j = Math.round((y - x0) / cell); return i < 1 || j < 1 || i > n - 2 || j > n - 2 ? -1 : j * n + i; }, enter = new Map(), E = cell * (n / 2 - 7); let best = 0;
  for (let m = 0; m < Q.length; m += 10) { const [ax, ay, az, bx, by, bz, water] = Q.subarray(m, m + 7), l = Math.hypot(bx - ax, by - ay); if (water < 4e5) continue; for (let s = 0; s <= l; s += 5) { const u = l ? s / l : 0, k = at(ax + (bx - ax) * u, ay + (by - ay) * u); if (k >= 0) Z[k] = Math.min(Z[k], az + (bz - az) * u - 0.02); } if (Math.max(Math.abs(ax), Math.abs(ay)) > E && Math.max(Math.abs(bx), Math.abs(by)) <= E) { const k = at(bx, by); if (k >= 0) enter.set(k, Math.max(enter.get(k) ?? 0, water)); } if (Math.hypot(ax, ay) < 1500 && water > best) best = water; }
  let k0 = -1, near = 1e9; for (let m = 0; m < Q.length; m += 10) { const d = Math.hypot(Q[m], Q[m + 1]); if (Q[m + 6] > best * 0.6 && d < near) { near = d; k0 = at(Q[m], Q[m + 1]); } } say('the river', (best / 1e6).toFixed(0), 'km2,', near.toFixed(0), 'm from the place;', enter.size, 'waters come in');
  const G = makeGround({ n, cell, x0, y0: x0, Z }, k0, enter, 7, () => {}), land = makeLand(G.L), river = G.L.reaches[0]; say('the valley stands; its river is', (river.half * 2).toFixed(0), 'm wide,', river.P.length, 'm of it');

  // WHO STANDS WHERE: the record's own shares of wood; a glade is where it has a glade.
  const models = Array.from({ length: 48 }, (_, k) => { const kind = k < 28 ? 0 : k < 40 ? 2 : 3, a = rnd(k, 5, 61), years = 19 + Math.floor(26 * a), high = kind === 3 ? 2.2 + 2.4 * a : kind === 2 ? 12 + 10 * a : 9 + 9 * a; return { x: 0, y: 0, z: 0, years, high, wide: high * [0.36, 0, 0.25, 0.55][kind] + 0.35, no: 7919 * (k + 3), dead: 0, wet: 0.9, kind }; });
  const BROAD = rec.KIND.indexOf('BROAD'), NEEDLE = rec.KIND.indexOf('NEEDLE'), WETS = ['SEA', 'LAKE', 'RIVER', 'BAR'].map((s) => rec.KIND.indexOf(s)).filter((s) => s >= 0), GRID = 7, FAR = MEET * 1.15;
  const forest = (ex, ey, yaw) => { const all = [], r = Math.ceil(FAR / GRID), i0 = Math.round(ex / GRID), j0 = Math.round(ey / GRID);
    for (let j = j0 - r; j <= j0 + r; j += 1) for (let i = i0 - r; i <= i0 + r; i += 1) {
      const x = (i + 0.1 + 0.8 * rnd(i, j, 71)) * GRID, y = (j + 0.1 + 0.8 * rnd(i, j, 72)) * GRID, d = Math.hypot(x - ex, y - ey); if (d > FAR || d < 4) continue; if (d > 60) { let a = Math.atan2(y - ey, x - ex) - yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > 45 * D) continue; }
      const p = rec.back(x + G.x, y + G.y); rec.shares(p[0], p[1], p[2], 6); const S = rec.S, b = S[BROAD], nd = S[NEEDLE], wood = b + nd, wet = WETS.reduce((s, c) => s + S[c], 0), dice = rnd(i, j, 76); if (wet > 0.25 || land.channel(x, y).reach >= 0) continue;
      const share = smooth((wood - 0.32) / 0.3) * 0.8; if (dice > Math.max(share, 0.012)) continue; const pick = rnd(i, j, 77), needle = wood > 0.05 && pick < nd / wood, bush = !needle && wood < 0.75 && pick > 0.7, one = rnd(i, j, 78), shape = needle ? 28 + Math.floor(12 * one) : bush ? 40 + Math.floor(8 * one) : Math.floor(28 * one), m = models[shape];
      all.push({ x, y, z: land.ground(x, y).z, shape, model: m, wide: m.wide, high: m.high, dead: 0, kind: m.kind }); } return all; };

  let mid = 0, d0 = 1e9; river.P.forEach((p, k) => { const e = Math.hypot(p.x, p.y); if (e < d0) { d0 = e; mid = k; } }); const beside = (k, side) => { k = clamp(k, 6, river.P.length - 7); const a = river.P[k - 6], b = river.P[k + 6], l = Math.hypot(b.x - a.x, b.y - a.y); return [river.P[k].x - ((b.y - a.y) / l) * side, river.P[k].y + ((b.x - a.x) / l) * side, Math.atan2(a.y - b.y, a.x - b.x)]; };
  const h = river.half, VIEWS = { valley: { from: 250, side: h + 90, up: 150, pitch: -9 }, valley2: { from: 250, side: -h - 90, up: 90, pitch: -6 }, crowns: { from: 100, side: h + 70, up: 19, pitch: -5 }, crowns2: { from: 100, side: -h - 70, up: 15, pitch: -3 }, bank: { from: 20, side: h + 5, up: 1.75, pitch: -5 }, bank2: { from: 20, side: -h - 5, up: 1.75, pitch: -5 } };
  const TREES = [], NEAR = drawer(land, W, H, ss, TREES), more = JSON.parse(opt('set', '{}'));
  for (const v of args[0].split(',')) {
    const S = { ...VIEWS[v], ...(more[v] ?? {}) }, [x, y, along] = beside(mid + S.from, S.side), yaw = along + (S.turn ?? 0) * D, z = Math.max(land.ground(x, y).z, river.P[clamp(mid + S.from, 0, river.P.length - 1)].ws) + S.up, a = q.sun[0] * D, e = q.sun[1] * D, sun = [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)];
    // THE FAR HAND, from the very same eye.
    const spot = rec.back(x + G.x, y + G.y), under = rec.height(spot[0], spot[1], spot[2], 2), up = Math.max(1.5, z + G.down - under), post = S.up > 60 ? 'valley' : 'crowns', far = await draw({ ...view(C, rec, { ...q, yaw }, post, { up, pitch: S.pitch, back: 0, shift: [x + G.x, y + G.y], v: S.v }), ss: Math.max(2, ss) }, dir, 4); say(v, 'the far hand; the eye', up.toFixed(1), 'm over the record');
    TREES.length = 0; for (const t of forest(x, y, yaw)) TREES.push(t); const f = NEAR.draw({ x, y, z, yaw, pitch: S.pitch * D, wide: 74 }, sun, 0, { calm: true, far: 40000 }); say(v, TREES.length, 'trees; the near hand');
    // WHICH HAND HAS THE CELL: by how far off it is; never half of both.
    const mine = new Uint8Array(W * H), deep = new Float32Array(W * H); for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { let hit = 0, sum = 0; for (let b = 0; b < ss; b += 1) for (let c = 0; c < ss; c += 1) { const k = (j * ss + b) * f.SW + i * ss + c, zb = Math.max(f.ZB[k], f.WB[k]); if (zb > 1 / MEET) { hit += 1; sum += 1 / zb; } } if (hit * 2 >= ss * ss) { mine[j * W + i] = 1; deep[j * W + i] = sum / hit; } }
    const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b; let mineSum = 0, farSum = 0, many = 0; for (let k = 0; k < W * H; k += 1) if (mine[k] && deep[k] > MEET * 0.25) { const p = f.px[k]; mineSum += lum(lin(p & 255), lin((p >> 8) & 255), lin((p >> 16) & 255)); farSum += lum(lin(far.px[k * 3]), lin(far.px[k * 3 + 1]), lin(far.px[k * 3 + 2])); many += 1; }
    const gain = opt('gain') ? Number(opt('gain')) : many > 300 ? clamp(farSum / mineSum, 0.6, 4) : 2.5; say(v, 'the near hand is made', gain.toFixed(2), 'times as bright, by', many, 'cells');
    const px = Uint8Array.from(far.px), own = new Uint8Array(W * H * 3); for (let k = 0; k < W * H; k += 1) { const p = f.px[k], c = [p & 255, (p >> 8) & 255, (p >> 16) & 255].map((s) => lin(s) * gain), m = Math.max(...c), hold = m > 0.5 ? (0.5 + 0.5 * (1 - Math.exp(-(m - 0.5) / 0.5))) / m : 1; for (let b = 0; b < 3; b += 1) { own[k * 3 + b] = out(c[b] * hold); if (mine[k]) px[k * 3 + b] = own[k * 3 + b]; } }
    png(path.join(OUT, `${name}-${v}.png`), px, W, H); png(path.join(OUT, `${name}-${v}-near.png`), own, W, H); png(path.join(OUT, `${name}-${v}-far.png`), Uint8Array.from(far.px), W, H); say(v, 'drawn');
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
