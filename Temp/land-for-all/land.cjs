// A REAL BODY'S LAND LOOKED THROUGH FOR A LANDING, by the ladder alone (nothing drawn, no ball summed): cheap marks for a whole world, dear ones for its best few river stretches. All marks come from the land: how high the tops stand over the middle of the skyline, seen up a river.
const X = require('../metre/lib.cjs'), KM = 1000, DEG = Math.PI / 180, RAD = 6.371e6, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
let L = null; const lib = () => (L ??= X.open());
/** The World as the page makes it: its seas as they stand there (the page's own switch is off; land that keeps an old coast is what one sees from afar today). */
function worldOf(m) { const l = lib(), was = l.SEAS.GROWN.seas; l.SEAS.GROWN.seas = false; try { return l.T.makeWorld(m.body, m.sun, m.seed, m.age); } finally { l.SEAS.GROWN.seas = was; } }
function begin(m) { const l = lib(), w = worldOf(m), land = l.pieces.makeLand(w); land.world = l.pieces.whole(l.pieces.worldSteps(w)); return { w, land }; }
/** East and north at a place, as the drawer has them. */
const frameAt = (q) => { const l = Math.hypot(q[0], q[2]) || 1e-9, e = [q[2] / l, 0, -q[0] / l]; return [e, [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]]]; };
/** The way (radians from east by north) from one place to another. */
const wayTo = (q, p) => { const [e, n] = frameAt(q), d = p.map((v, k) => v - q[k]); return Math.atan2(dot(d, n), dot(d, e)); };
const bilinear = (h, K, x, y) => { const c = Math.min(K - 2, Math.max(0, x | 0)), r = Math.min(K - 2, Math.max(0, y | 0)), s = Math.min(1, Math.max(0, x - c)), t = Math.min(1, Math.max(0, y - r)), k = r * K + c; return (h[k] * (1 - s) + h[k + 1] * s) * (1 - t) + (h[k + K] * (1 - s) + h[k + K + 1] * s) * t; };
/**
 * THE SKYLINE all round a place, a degree each (0: east, on by north): true heights over the sea out of COUNTRY's land (a sample 6 km), from `up` metres over `z`, ground 8 to 95 km off. By FEEDBACK's rule: a landing with a top 2.5 degrees over the middle of a view 60 degrees wide has mountains, about 2 hills, under 1 a plain.
 */
function skyline(l, land, q, z, up = 900) {
  const p = X.growAt(l, land, 2, q), K = l.ball.KEEPS, M = l.DEEP.METRES, [e, n] = frameAt(q), out = new Float32Array(360), [x0, y0] = X.within(l, p.name, q);
  // (The piece's own two ways as they lie here: all rays stay on it, its rim is a hundred kilometres wide.)
  const du = X.within(l, p.name, unit(q.map((v, k) => v + 1e-3 * e[k]))), dv = X.within(l, p.name, unit(q.map((v, k) => v + 1e-3 * n[k]))), ex = (du[0] - x0) / (1e-3 * RAD), ey = (du[1] - y0) / (1e-3 * RAD), nx = (dv[0] - x0) / (1e-3 * RAD), ny = (dv[1] - y0) / (1e-3 * RAD);
  for (let a = 0; a < 360; a += 1) { const c = Math.cos(a * DEG), s = Math.sin(a * DEG); let most = -90; for (let d = 8 * KM; d <= 95 * KM; d += 3 * KM) { const g = bilinear(p.h, K, x0 + d * (c * ex + s * nx), y0 + d * (c * ey + s * ny)) * M, t = Math.atan((Math.max(0, g) - z - up - (d * d) / (2 * RAD)) / d) / DEG; if (t > most) most = t; } out[a] = most; }
  return out;
}
/** The highest top over the middle of a view so many degrees wide. */
function over(sky, yaw, wide = 60) { const a = []; const m = Math.round(yaw / DEG); for (let k = -wide / 2; k <= wide / 2; k += 1) a.push(sky[(((m + k) % 360) + 360) % 360]); const top = Math.max(...a); a.sort((p, q) => p - q); return top - a[a.length >> 1]; }
/** The best window all round. */
const overAll = (sky) => { let b = 0; for (let a = 0; a < 360; a += 6) b = Math.max(b, over(sky, a * DEG)); return b; };
/** The year's warmth at a place so many metres up (degrees). Under WARM a bank is snow, ice or moss: a landing is where something grows. */
const WARM = 5, warmth = (l, w, q, z) => { const S = l.get(require('node:path').join(l.bench.TERRAIN, 'grown', 'rough.ts')); S.skyAt(w, ...q); return S.SKY[0] - (6.5 * Math.max(0, z)) / 1000; };
const seeded = (s) => { s = (s >>> 0) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
/**
 * CHEAP: some 100 river stretches of a world, on so many COUNTRY pieces (a tenth of a second each), the ones first where its coarse land is highest beside water; each with its skyline. `light(q)`: how much of the time it is day there (0: never looked at). The best first.
 */
function stretches(l, land, w, { pieces = 12, light = () => 1 } = {}) {
  const W = land.world, A = RAD * RAD, cells = [], seen = new Map(), tall = new Map(), next = seeded(w.seed);
  // (Where mountains are is told best by the highest crest of a piece: 0.9 of the way, over 70 pieces grown to see.)
  for (let c = 0; c < W.h.length; c += 1) { const name = l.ball.pieceAt(2, W.at[c * 3], W.at[c * 3 + 1], W.at[c * 3 + 2]); tall.set(name, Math.max(tall.get(name) ?? 0, W.crest[c])); }
  for (let c = 0; c < W.h.length; c += 1) { if (!(W.h[c] > 0.004 && W.h[c] < 0.25) || W.area[c] * A < 1.5e9) continue; const q = [W.at[c * 3], W.at[c * 3 + 1], W.at[c * 3 + 2]], day = light(q); if (day <= 0 || warmth(l, w, q, W.h[c] * l.DEEP.METRES) < WARM) continue; cells.push({ q, name: l.ball.pieceAt(2, ...q), h: W.h[c], day, r: next() }); }
  for (const c of cells) { const g = seen.get(c.name) ?? { n: 0, up: tall.get(c.name), day: 0, name: c.name, q: c.q, r: c.r }; g.n += 1; g.day += c.day; seen.set(c.name, g); }
  const order = [...seen.values()].filter((g) => g.n >= 2).sort((a, b) => b.up * (b.day / b.n) - a.up * (a.day / a.n) || a.r - b.r).slice(0, pieces), out = [], K = l.ball.KEEPS;
  for (const g of order) {
    const p = X.growAt(l, land, 2, g.q), r = l.DEEP.riversOf(land, p.name, 12), list = [];
    for (let k = 0; k < r.length; k += 8) { const x = r[k], y = r[k + 1]; if (x < 18 || y < 18 || x > 142 || y > 142 || r[k + 6] < 6e8 || r[k + 6] > 2e10) continue; const h = p.h[Math.round(y) * K + Math.round(x)]; if (h < 0.0015 || h > 0.22) continue; list.push([next(), k, h]); }
    list.sort((a, b) => a[0] - b[0]); for (const [, k, h] of list.slice(0, 40)) { const q = X.placeOf(l, p.name, r[k], r[k + 1]), day = light(q); if (day <= 0) continue; const z = h * l.DEEP.METRES; if (warmth(l, w, q, z) < WARM) continue; const sky = skyline(l, land, q, z), way = wayTo(X.placeOf(l, p.name, r[k + 3], r[k + 4]), q); out.push({ q, z, water: r[k + 6], day, top: Math.max(over(sky, way - 0.5), over(sky, way), over(sky, way + 0.5)), all: overAll(sky) }); }
  }
  return out.sort((a, b) => b.top * b.day - a.top * a.day);
}
/** From COUNTRY down to a bank: small rivers of the valley's size round `q`, those first that look up at the tops; on the best the place to stand (`stand`). The best first. */
function bank(l, land, q, { tries = 5, lo = 1.5e7, hi = 1.5e8 } = {}) {
  const p = X.growAt(l, land, 4, q), K = l.ball.KEEPS, H = l.DEEP.aboveOf(land, p.name).h, r = l.DEEP.riversOf(land, p.name, 4), list = [], eyes = new Map();
  for (let k = 0; k < r.length; k += 8) { const x = Math.round(r[k]), y = Math.round(r[k + 1]); if (r[k + 6] < lo || r[k + 6] > hi || x < 26 || y < 26 || x > 134 || y > 134) continue; const h = H[y * K + x]; if (h < 12) continue; let beside = 0; for (let b = -3; b <= 3; b += 1) for (let a = -3; a <= 3; a += 1) beside = Math.max(beside, H[(y + b) * K + x + a] - h);
    // (Skylines are shared by the few kilometres about a place: they change slowly.)
    const c = `${x >> 3},${y >> 3}`, at = X.placeOf(l, p.name, r[k], r[k + 1]); let s = eyes.get(c); if (!s) eyes.set(c, (s = skyline(l, land, at, h))); const way = wayTo(X.placeOf(l, p.name, r[k + 3], r[k + 4]), at), top = over(s, way); list.push({ k, top, mark: Math.min(3.5, top) + Math.min(1, beside / 400) }); }
  list.sort((a, b) => b.mark - a.mark); const out = [], used = [];
  for (const c of list) { if (used.length >= tries) break; const at0 = X.placeOf(l, p.name, r[c.k], r[c.k + 1]); if (used.some((u) => dot(u, at0) > 1 - (2500 / RAD) ** 2 / 2)) continue; used.push(at0); let at = at0, water = r[c.k + 6], ok = true;
    for (let v = 5; v <= 7 && ok; v += 1) { const f = X.growAt(l, land, v, at), [x, y] = X.within(l, f.name, at), s = l.DEEP.riversOf(land, f.name, 40); let best = -1, far = 1e9; for (let k = 0; k < s.length; k += 8) { const d = Math.hypot(s[k] - x, s[k + 1] - y); if (s[k + 6] > water * 0.6 && d < far && s[k] > 16 && s[k + 1] > 16 && s[k] < 144 && s[k + 1] < 144) { far = d; best = k; } } if (best < 0) ok = false; else { at = X.placeOf(l, f.name, s[best], s[best + 1]); water = s[best + 6]; } }
    if (!ok) continue; const b = stand(l, land, at, water); if (b) out.push(b); }
  return out.sort((a, b) => b.mark - a.mark);
}
/**
 * Along the river through METRE's piece at `q`: where one stands best, by the bench's own rule (world.cjs, river: not high over the water, no tree close before one, grass or gravel underfoot, looking up the river, a little across), and what the skyline has there. Refused is a place that is odd to stand at, however fine its skyline:
 *   channel  another river or brook beside it: any within 20 m of the bank, one of like water (a quarter and more) within four widths. (Two channels side by side stand at two levels: universe 501's first landing had that.)
 *   steep    the water falls more than 2 in 100 there: its face is told a sample at a time, and stands in steps.
 *   snow     a tenth and more of the ground within 60 m is snow or ice, or it is no grass, gravel, sand or soil one stands on.
 *   reeds    the ground before one is so wet that reeds and sedge stand in the picture (things-made.ts: from 0.74 on).
 *   edge     less than 30 m to the rim of its square.
 */
const ON = { GRAVEL: 1, SAND: 3, SOIL: 4, GRASS: 5, DRY: 6, HEATH: 7, SNOW: 10, ICE: 13 }, FIRM = new Set([ON.GRAVEL, ON.GRASS, ON.DRY, ON.SOIL, ON.HEATH, ON.SAND]), WET = 0.74 * 255;
const NO = { channel: 0, steep: 0, snow: 0, reeds: 0, edge: 0, high: 0 };
function stand(l, land, q, water) {
  const id = l.ball.pieceAt(8, ...q), p = X.metre(l, land, id), [x, y] = X.within(l, id, q), A = p.lines, all = [], P0 = X.placeOf(l, id, 80, 80), wideOf = (P) => Math.hypot(...P.map((v, k) => v - P0[k])) * RAD / 40, M = (wideOf(X.placeOf(l, id, 120, 80)) + wideOf(X.placeOf(l, id, 80, 120))) / 2; /* (how wide a sample is there: 1.5 m in the middle of a cube's face, two thirds of that and less toward its corners) */ let near = -1, far = 1e9; for (let c = 0; c < A.length; c += 12) { const d = Math.hypot(A[c] - x, A[c + 1] - y); if (A[c + 7] > water * 0.5 && d < far && A[c + 8] >= 0) { far = d; near = c; } } if (near < 0) return null;
  const line = []; { const up = [], down = []; let k = near; for (let n = 0; n < 400 && k >= 0; n += 1) { up.push(k); k = A[k + 9] < 0 ? -1 : A[k + 9] * 12; } k = A[near + 8] < 0 ? -1 : A[near + 8] * 12; for (let n = 0; n < 400 && k >= 0; n += 1) { down.push(k); k = A[k + 8] < 0 ? -1 : A[k + 8] * 12; } line.push(...down.reverse(), ...up); } /* (from its lower end up) */
  const own = new Set(line), others = []; for (let c = 0; c < A.length; c += 12) if (!own.has(c)) others.push(c);
  const sky = skyline(l, land, q, A[near + 2]), trees = []; for (let t = 0; t < p.trees.length; t += 10) if (!(p.trees[t + 7] > 0)) trees.push([p.trees[t], p.trees[t + 1]]);
  for (let n = 2; n < line.length - 2; n += 1) { const c = line[n]; if (A[c] < 36 || A[c + 1] < 36 || A[c] > 124 || A[c + 1] > 124) { NO.edge += 1; continue; }
    // (Which way it comes from: over 12 m of it, not from one knot to the next.)
    let a = n, b = n; const off = (k) => Math.hypot(A[line[k]] - A[c], A[line[k] + 1] - A[c + 1]) * M; while (a > 0 && off(a) < 6) a -= 1; while (b < line.length - 1 && off(b) < 6) b += 1; let a2 = a, b2 = b; while (a2 > 0 && off(a2) < 35) a2 -= 1; while (b2 < line.length - 1 && off(b2) < 35) b2 += 1;
    if (Math.abs(A[line[b2] + 2] - A[line[a2] + 2]) / Math.max(20, off(a2) + off(b2)) > 0.02) { NO.steep += 1; continue; }
    const at0 = X.placeOf(l, id, A[c], A[c + 1]), t = X.placeOf(l, id, A[line[a]], A[line[a] + 1]), u = X.placeOf(l, id, A[line[b]], A[line[b] + 1]), [e, o] = frameAt(at0), way = wayTo(t, u), half = A[c + 3];
    for (const s of [1, -1]) for (const dry of [2.2, 3.6, 5.2]) { const aside = s * (half + dry), at = unit(at0.map((w, m) => w + (aside * (-Math.sin(way) * e[m] + Math.cos(way) * o[m])) / RAD)), [sx, sy] = X.within(l, id, at), h = l.READ.groundAt(p, sx, sy), over_ = h - A[c + 2], lies = p.lies[Math.round(sy) * 160 + Math.round(sx)] & 127;
      if (A[c + 2] < 3 || over_ < 0.35 || over_ > 3.2) { NO.high += 1; continue; }
      if (others.some((k) => { const d = Math.hypot(A[k] - sx, A[k + 1] - sy) * M - A[k + 3]; return d < 20 || (A[k + 7] > A[c + 7] / 4 && d < half * 8); })) { NO.channel += 1; continue; }
      let white = 0, all60 = 0; for (let v = -39; v <= 39; v += 3) for (let w = -39; w <= 39; w += 3) { const X0 = Math.round(sx + w), Y0 = Math.round(sy + v); if (X0 < 0 || Y0 < 0 || X0 > 159 || Y0 > 159) continue; const z = p.lies[Y0 * 160 + X0] & 127; all60 += 1; if (z === ON.SNOW || z === ON.ICE) white += 1; } if (white > all60 * 0.1 || !FIRM.has(lies) || warmth(l, land.w, at, h) < WARM) { NO.snow += 1; continue; }
      for (const turn of [0.12, 0.3, 0.5]) { const yaw = way - s * turn, ex = Math.cos(yaw), ey = Math.sin(yaw), ahead = unit(at.map((w, m) => w + (10 * (ex * e[m] + ey * o[m])) / RAD)), [ax, ay] = X.within(l, id, ahead), fx = (ax - sx) / 10, fy = (ay - sy) / 10; let shut = 0, reeds = 0;
        // (The page's picture is some 80 degrees wide; what is within three metres is under its lower edge.)
        for (let d = 1.5; d <= 12; d += 1.5) for (let w = -0.8; w <= 0.81; w += 0.2) { const cs = Math.cos(w), sn = Math.sin(w), vx = sx + d * (fx * cs - fy * sn), vy = sy + d * (fx * sn + fy * cs), k = Math.min(159, Math.max(0, Math.round(vy))) * 160 + Math.min(159, Math.max(0, Math.round(vx))); if (l.READ.groundAt(p, Math.min(158, Math.max(0, vx)), Math.min(158, Math.max(0, vy))) < A[c + 2] - 0.05) continue; if (p.wet[k] > WET) reeds += d < 5 ? 2 : 1; }
        for (const [tx, ty] of trees) { const dx = (tx - sx) * M, dy = (ty - sy) * M, r = Math.hypot(dx, dy), on = (dx * fx + dy * fy) / Math.max(1e-6, r * Math.hypot(fx, fy)); if (r < 3.5 || (r < 13 && on > 0.75)) shut += r < 6 ? 3 : 1; else if (r < 60 && on > 0.8) shut -= 0.05; }
        if (reeds > 14) { NO.reeds += 1; continue; }
        const top = over(sky, yaw); all.push({ at, height: h, river: at0, water: A[c + 7], level: A[c + 2], half, yaw, top, lies, reeds, white: white / all60, worse: Math.max(-1.5, shut) * 0.5 + Math.max(0, over_ - 1.6) * 0.5 + Math.max(0, 0.7 - over_) + reeds * 0.08 + (lies === ON.GRASS || lies === ON.GRAVEL ? 0 : 0.5) + (half < 2 ? 1 : 0) + Math.abs(turn - 0.3) * 0.6 }); } } }
  if (all.length === 0) return null; for (const v of all) v.mark = Math.min(4, v.top) - v.worse * 0.6; all.sort((v, w) => w.mark - v.mark); return all[0];
}
/** WHAT STANDS IN SIGHT from the bank itself, an eye of 1.7 m: a ray every two degrees over `wide` degrees, near ground by the finer land, far ground by COUNTRY's. For each: degrees aside, how high it stands, how far off. (Trees don't count.) */
function sight(l, land, b, wide = 72) {
  const [e, n] = frameAt(b.at), out = [], z0 = b.height + 1.7, pieceFor = (d) => (d < 1800 ? 6 : d < 7000 ? 5 : d < 28000 ? 4 : d < 60000 ? 3 : 2);
  for (let a = -wide / 2; a <= wide / 2; a += 2) { const w = b.yaw + a * DEG, c = Math.cos(w), s = Math.sin(w); let most = -90, at = 0; for (let d = 250; d < 95000; d *= 1.09) { const q = unit(b.at.map((v, k) => v + (d * (c * e[k] + s * n[k])) / RAD)), p = X.growAt(l, land, pieceFor(d), q), [x, y] = X.within(l, p.name, q), h = Math.max(0, bilinear(l.DEEP.aboveOf(land, p.name).h, l.ball.KEEPS, x, y)), t = Math.atan((h - z0 - (d * d) / (2 * RAD)) / d) / DEG; if (t > most) { most = t; at = d; } } out.push([a, +most.toFixed(2), Math.round(at)]); }
  const highs = out.map((o) => o[1]).sort((p, q) => p - q); return { top: highs.at(-1), middle: highs[highs.length >> 1], far: Math.max(...out.map((o) => (o[1] > 0.8 ? o[2] : 0))), line: out };
}
module.exports = { NO, X, lib, worldOf, begin, stretches, bank, stand, sight, skyline, over, frameAt, wayTo, DEG, RAD, dot, unit };
