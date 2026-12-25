// THE TARGET'S BENCH: one land, the way of drawing chosen by the post. Every cell asks WHAT lies there and only then takes its ink; never a blend of two inks. No care for time.
//   node Temp/one-land/draw.cjs --land <squares folder> --view <view.json> --out x.png [--ss 3] [--parts 4]
// A view: { eye, way: 'ball'|'map'|'country'|'valley', sun: [x,y,z], place, ...knobs }
const fs = require('node:fs'), path = require('node:path'), { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads'), LAND = require('./land.cjs'), { R, SIDE, EDGE, CORE, FACES, SIZE0 } = LAND;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
/* ---- inks: what lies there, the same meaning at every post (PAPER FITS' table; near inks are its children) */
const INK = { GRASS: [112, 158, 66], STRAW: [168, 156, 78], MOSS: [140, 142, 100], MARSH: [104, 118, 44], BROAD: [50, 110, 52], NEEDLE: [26, 68, 64], CRUST: [196, 176, 116], SOIL: [146, 98, 72], ROCK: [112, 104, 112], SAND: [226, 203, 157], SNOW: [214, 220, 234], ICE: [140, 180, 214], SALT: [242, 230, 222], FRESH: [58, 118, 178], SHALLOWS: [112, 174, 208], SEA: [34, 70, 136], DEEP: [22, 42, 92], GRAVEL: [168, 162, 150], SCREE: [134, 126, 130], HEATH: [150, 140, 84], SEDGE: [96, 128, 52], REED: [122, 128, 62] };
const NAMES = ['GRASS', 'STRAW', 'MOSS', 'MARSH', 'BROAD', 'NEEDLE', 'CRUST', 'SOIL', 'ROCK', 'SAND', 'SNOW', 'ICE', 'SALT', 'FRESH', 'SHALLOWS', 'SEA', 'DEEP', 'GRAVEL', 'SCREE', 'HEATH', 'SEDGE', 'REED'], K = Object.fromEntries(NAMES.map((n, k) => [n, k])), TABLE = NAMES.map((n) => INK[n]);
/* ---- even draws fixed to the ground */
const hash = (x, y, s) => { let h = Math.imul((x | 0) ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13) ^ (y | 0), 0xc2b2ae35); h = Math.imul(h ^ (h >>> 16) ^ Math.imul(s, 0x27d4eb2f), 0x165667b1); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
/** Patches of every size from `from` metres down to `to`, 0 to 1, about even; `P`: the face place in metres. */
const patches = (px, py, from, to, s) => { let sum = 0, all = 0, amp = 1, w = from; for (let o = 0; o < 12 && w > to; o += 1) { sum += amp * noise(px / w + 17.3 * o, py / w - 9.1 * o, s + o); all += amp; amp *= 0.62; w *= 0.5; } return all === 0 ? 0.5 : clamp((sum / all - 0.5) * 1.7 + 0.5, 0, 1); };

/* ---- clouds: heaps on a floor, their tops by the same patches at every height, their shade on the land */
const hash3 = (x, y, z, s) => hash(x + Math.imul(z, 7919), y + Math.imul(z, 104729), s), noise3 = (x, y, z, s) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const l = (a, b, q) => a + (b - a) * q, p = (c) => l(l(hash3(i, j, k + c, s), hash3(i + 1, j, k + c, s), u), l(hash3(i, j + 1, k + c, s), hash3(i + 1, j + 1, k + c, s), u), v); return l(p(0), p(1), w); };
const fbm3 = (x, y, z, from, to, s) => { let sum = 0, all = 0, amp = 1, w = from; for (let o = 0; o < 14 && w > to; o += 1) { sum += amp * noise3((x * R) / w + 5.1 * o, (y * R) / w, (z * R) / w - 3.3 * o, s + o); all += amp; amp *= 0.6; w *= 0.45; } return all === 0 ? 0.5 : (sum / all - 0.5) * 1.8 + 0.5; };
function clouds(C) { if (!C) return null; const { base, thick, cover, heap = 5200, system = 900000 } = C; return { base, top: base + thick, /** How high its heap stands over its floor at a way, metres; 0: open sky. */ at(x, y, z, mpx) { const big = fbm3(x, y, z, system, Math.max(mpx * 2, 45000), 900); const m = cover + (big - 0.5) * (C.wide ?? 1.1); if (m <= 0.02) return 0; const v = fbm3(x, y, z, heap, Math.max(mpx * 1.6, 60), 930) - (1 - m); return v <= 0 ? 0 : thick * Math.min(1, 0.16 + v * 2.1); } }; }
function drawer(V, land) {
  const { eye, way } = V, sun = unit(V.sun), W = eye.w, H = eye.h, SS = V.ss ?? 3, tall = eye.tall, E = eye.at, cell = eye.cell, top = (V.top ?? 14000) * tall, h3 = [0, 0, 0], O = LAND.OUT, SQ = V.fine ?? 0.7;
  const H0 = (x, y, z, want) => land.height(x, y, z, want);
  /* Woods stand up: a crown's shape where a crown is some cells wide, a sheet with a grained top where it isn't. */
  const crownsOn = V.crowns ?? 0; // (metres of a cell under which single crowns are drawn)
  const TREE = 11; // metres from one tree to the next
  function wooded(px, py, S, near) { const c = land.Q; const x = Math.round(c.x) + EDGE, y = Math.round(c.y) + EDGE; void near; return (S.cover[y * SIDE + x] & 127) / 127; }
  /** How much wood at a face place (bilinear), 0 to 1, and whether it is needle wood. */
  const WOOD = { much: 0, needle: false };
  function wood(want) { const l = Math.min(7, Math.max(0, Math.ceil(Math.log2(SIZE0 / Math.max(want, 1)) / 2))), S = land.best(l); WOOD.much = 0; if (S === null) return 0; const x = land.Q.x + EDGE, y = land.Q.y + EDGE, i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * SIDE + i, C = S.cover, g = (q) => { const kd = S.kind[q]; return kd >= 13 && kd <= 16 ? 0 : (C[q] & 127) / 127; }; WOOD.much = (g(k) * (1 - u) + g(k + 1) * u) * (1 - v) + (g(k + SIDE) * (1 - u) + g(k + SIDE + 1) * u) * v; WOOD.needle = C[(v > 0.5 ? k + SIDE : k) + (u > 0.5 ? 1 : 0)] >= 128; return WOOD.much; }
  const isWood = (px, py, much, mpx) => much > 0.02 && much + (patches(px, py, 1600, Math.max(mpx * 2, 14), 301) - 0.5) * 0.95 > 0.5;
  const CROWN = { h: 0, id: 0, needle: false };
  /** The height of the wood over a place, metres, and which tree. */
  function canopy(mpx) {
    const f = O.f, px = O.a * 2 * R, py = O.b * 2 * R; CROWN.h = 0; const much = wood(24); if (much <= 0.02) return 0; const needle = WOOD.needle;
    if (mpx > crownsOn) { if (!isWood(px, py, much, mpx)) return 0; CROWN.needle = needle; CROWN.h = (V.sheet ?? 17) * (0.75 + 0.5 * patches(px, py, 160, Math.max(mpx * 1.5, 12), 77)); return CROWN.h; }
    const gi = Math.floor(px / TREE), gj = Math.floor(py / TREE); let best = 0; void f;
    for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) {
      const i = gi + a, j = gj + b, cx = (i + 0.5 + (hash(i, j, 1) - 0.5) * 0.8) * TREE, cy = (j + 0.5 + (hash(i, j, 2) - 0.5) * 0.8) * TREE, dense = much + (patches(cx, cy, 1600, 14, 301) - 0.5) * 0.95; if (dense < 0.5 && !(hash(i, j, 3) < 0.05 * smooth(0.1, 0.5, dense))) continue;
      const size = 0.65 + 0.7 * hash(i, j, 4) * smooth(0.45, 0.7, dense) + 0.1, r = (needle ? 3.6 : 6.2) * size, tallT = (needle ? 21 : 15) * size, dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy); if (d > r) continue;
      const w = d / r, ang = Math.atan2(dy, dx), lob = needle ? 0 : 0.16 * Math.sin(ang * (3 + Math.floor(hash(i, j, 5) * 3)) + 6.28 * hash(i, j, 6)) * w, hh = needle ? tallT * (1 - 0.86 * w) + 0.9 * (((1 - w) * 6) % 1) : tallT * (0.42 + 0.58 * Math.sqrt(Math.max(0, 1 - (w + lob) ** 2)));
      if (hh > best) { best = hh; CROWN.id = hash(i, j, 7); CROWN.needle = needle; }
    }
    CROWN.h = best; return best;
  }
  const surf = (x, y, z, mpx) => { const h = Math.max(0, H0(x, y, z, Math.max(mpx * SQ, 1.6))); return h; };
  /** The ground's (or the wood's) height over the sea at a way, drawn metres. */
  const field = (x, y, z, mpx, alt) => { const h = surf(x, y, z, mpx) * tall; if (V.woods === false || h <= 0 || alt > h + 45 * (V.woodTall ?? 1)) return h; land.face(x, y, z); return h + canopy(mpx) * (V.woodTall ?? 1); };
  function hit(dx, dy, dz) {
    const rE = Math.hypot(...E), b = E[0] * dx + E[1] * dy + E[2] * dz; let t = V.near ?? 0.5; const shell = R + top; if (rE > shell) { const c = rE * rE - shell * shell, q = b * b - c; if (q < 0) return -1; t = -b - Math.sqrt(q); if (t < 0) return -1; }
    let was = t, over = 1e9;
    for (let n = 0; n < 900; n += 1) {
      const x = E[0] + dx * t, y = E[1] + dy * t, z = E[2] + dz * t, r = Math.hypot(x, y, z), alt = r - R; if (alt > top && x * dx + y * dy + z * dz > 0) return -1; const mpx = cell * t, g = alt - field(x / r, y / r, z / r, mpx, alt);
      if (g < 0) { let a = was, c = t; for (let k = 0; k < 9; k += 1) { const m = (a + c) / 2, X = E[0] + dx * m, Y = E[1] + dy * m, Z = E[2] + dz * m, r2 = Math.hypot(X, Y, Z); if (r2 - R - field(X / r2, Y / r2, Z / r2, cell * m, r2 - R) < 0) c = m; else a = m; } return (a + c) / 2; }
      was = t; over = g; t += Math.max(mpx * 0.6, g * 0.4); if (t > 3e7) return -1;
    }
    void over; return -1;
  }
  const CL = clouds(V.clouds), TALLC = V.cloudTall ?? 1;
  /** Where a way meets a cloud before `far`, or -1. */
  function cloud(dx, dy, dz, far) {
    if (CL === null) return -1; const lo = R + CL.base * TALLC, hi = R + CL.top * TALLC, b = E[0] * dx + E[1] * dy + E[2] * dz, c0 = E[0] * E[0] + E[1] * E[1] + E[2] * E[2], span = (r) => { const q = b * b - (c0 - r * r); return q < 0 ? null : [-b - Math.sqrt(q), -b + Math.sqrt(q)]; }, H1 = span(hi); if (H1 === null || H1[1] < 0) return -1; const L1 = span(lo); let t = Math.max(0.5, H1[0]), end = Math.min(H1[1], far); if (c0 < lo * lo) t = Math.max(t, L1[1]); 
    for (let n = 0; n < 260 && t < end; n += 1) { const x = E[0] + dx * t, y = E[1] + dy * t, z = E[2] + dz * t, r = Math.hypot(x, y, z), alt = (r - R) / TALLC - CL.base, mpx = cell * t; if (alt < 0 && L1 !== null && t < L1[1] && t > L1[0]) { t = L1[1]; continue; } const top1 = CL.at(x / r, y / r, z / r, mpx); if (alt >= 0 && alt < top1) return t; t += Math.max(mpx * 0.7, (alt - top1) * 0.35 * TALLC, CL.top * 0.012); } return -1;
  }
  const cloudShade = (x, y, z, h, mpx) => { if (CL === null) return false; const s = Math.max(0.06, x * sun[0] + y * sun[1] + z * sun[2]), d = ((CL.base + 200) * TALLC - h) / s; if (d < 0) return false; const X = x * (R + h) + sun[0] * d, Y = y * (R + h) + sun[1] * d, Z = z * (R + h) + sun[2] * d, r = Math.hypot(X, Y, Z); return CL.at(X / r, Y / r, Z / r, Math.max(mpx, 80)) > CL.top * 0.03; };
  /** Is a place in the shadow of something? From `h` drawn metres. */
  function shaded(x, y, z, h, mpx, long = 1) {
    const s0 = dot([x, y, z], sun); if (s0 < -0.05) return true; const r0 = R + h + mpx * 0.7, px = x * r0, py = y * r0, pz = z * r0; let t = mpx * 1.2; const far = (V.shadowFar ?? 60000) * tall;
    for (let n = 0; n < 160 && t < far; n += 1) { const X = px + sun[0] * t, Y = py + sun[1] * t, Z = pz + sun[2] * t, r = Math.hypot(X, Y, Z), alt = r - R; if (alt > top) return false; const want = Math.max(mpx, t * 0.02), g = alt - field(X / r, Y / r, Z / r, want, alt); if (g < 0) return true; t += Math.max(want * 0.8, g * 0.6); } void long; return false;
  }
  /* The slope of the ground at a fineness: metres up to a metre along the face's two ways made level. Returns the ground's own normal in the world, drawn `up` times too tall. */
  const NM = [0, 0, 0];
  function normal(x, y, z, s, up, withWood) {
    const l = Math.hypot(x, z) || 1e-9, e = [z / l, 0, -x / l], n = [y * e[2], z * e[0] - x * e[2], -y * e[0]], q = s / R; const at = (v, k) => { const X = x + v[0] * q * k, Y = y + v[1] * q * k, Z = z + v[2] * q * k, r = Math.hypot(X, Y, Z); let h = Math.max(0, H0(X / r, Y / r, Z / r, s)) * up; if (withWood) { land.face(X / r, Y / r, Z / r); h += canopy(s) * (V.woodTall ?? 1); } return h; };
    const gx = (at(e, 1) - at(e, -1)) / (2 * s), gy = (at(n, 1) - at(n, -1)) / (2 * s); let a = x - e[0] * gx - n[0] * gy, b = y - e[1] * gx - n[1] * gy, c = z - e[2] * gx - n[2] * gy; const m = Math.hypot(a, b, c); NM[0] = a / m; NM[1] = b / m; NM[2] = c / m; return Math.hypot(gx, gy);
  }
  /* FACETS: the land's great forms as few faces. A net fixed to the ground, its corners moved onto ridges, rims and valley floors; one light to a face. */
  const corners = new Map();
  function corner(f, i, j, G) { const key = ((f * 8 + Math.log2(G)) * 4194304 + j) * 4194304 + i; let c = corners.get(key); if (c) return c; let best = -1; c = { x: 0, y: 0, h: 0 }; const F = FACES[f], P = (px, py) => { const a = px / R - 1, b = py / R - 1, v = [F[0] + a * F[3] + b * F[6], F[1] + a * F[4] + b * F[7], F[2] + a * F[5] + b * F[8]], l = Math.hypot(...v); return Math.max(0, H0(v[0] / l, v[1] / l, v[2] / l, G * 0.25)); };
    for (let v = 0; v < 3; v += 1) for (let u = 0; u < 3; u += 1) { const px = (i + 0.2 + u * 0.3) * G, py = (j + 0.2 + v * 0.3) * G, h = P(px, py), q = G * 0.35, bend = Math.abs(P(px + q, py) + P(px - q, py) + P(px, py + q) + P(px, py - q) - 4 * h) + hash(i * 3 + u, j * 3 + v, 9) * G * 0.004; if (bend > best) { best = bend; c.x = px; c.y = py; c.h = h; } } corners.set(key, c); return c; }
  function facet(x, y, z, G, up) {
    land.face(x, y, z); const f = O.f, px = O.a * 2 * R, py = O.b * 2 * R, i = Math.floor(px / G), j = Math.floor(py / G); G = 2 ** Math.round(Math.log2(G)); void i; void j; const I = Math.floor(px / G), J = Math.floor(py / G);
    for (let b = -1; b <= 0; b += 1) for (let a = -1; a <= 0; a += 1) for (let half = 0; half < 2; half += 1) {
      const A = corner(f, I + a, J + b, G), B = corner(f, I + a + 1, J + b, G), C = corner(f, I + a, J + b + 1, G), D = corner(f, I + a + 1, J + b + 1, G), T = half === 0 ? [A, B, C] : [B, D, C], d = (T[1].y - T[2].y) * (T[0].x - T[2].x) + (T[2].x - T[1].x) * (T[0].y - T[2].y), u = ((T[1].y - T[2].y) * (px - T[2].x) + (T[2].x - T[1].x) * (py - T[2].y)) / d, v = ((T[2].y - T[0].y) * (px - T[2].x) + (T[0].x - T[2].x) * (py - T[2].y)) / d; if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue;
      const F = FACES[f], ab = [O.a * 2 - 1, O.b * 2 - 1]; void ab; const W3 = (c) => { const a1 = c.x / R - 1, b1 = c.y / R - 1, w = [F[0] + a1 * F[3] + b1 * F[6], F[1] + a1 * F[4] + b1 * F[7], F[2] + a1 * F[5] + b1 * F[8]], l = Math.hypot(...w), r = R + c.h * up; return w.map((q) => (q / l) * r); }, p = T.map(W3), e1 = p[1].map((q, k) => q - p[0][k]), e2 = p[2].map((q, k) => q - p[0][k]); let n = unit([e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]); if (dot(n, [x, y, z]) < 0) n = n.map((q) => -q); return n;
    } return [x, y, z];
  }
  /* WHAT LIES THERE. Between samples the kinds are weighed against each other with patches fixed to the ground, so an edge is torn and has islands and stands still. */
  const weigh = new Float64Array(24), seen = [];
  function what(x, y, z, mpx) {
    land.face(x, y, z); const l = Math.min(7, Math.max(0, Math.ceil(Math.log2(SIZE0 / Math.max(mpx * 1.6, 1)) / 2 - 0.15))), S = land.best(l); if (S === null) return K.SEA; const px = O.a * 2 * R, py = O.b * 2 * R, qx = land.Q.x + EDGE, qy = land.Q.y + EDGE, i = qx | 0, j = qy | 0, u = qx - i, v = qy - j, k = j * SIDE + i, step = S.step; seen.length = 0;
    for (const [q, w] of [[k, (1 - u) * (1 - v)], [k + 1, u * (1 - v)], [k + SIDE, (1 - u) * v], [k + SIDE + 1, u * v]]) { const n = S.kind[q]; if (weigh[n] === 0) seen.push(n); weigh[n] += w + 1e-9; }
    let best = seen[0], topW = -1; for (const n of seen) { const w = weigh[n] + (seen.length > 1 ? (patches(px, py, step * 2.4, mpx * 1.6, 500 + n * 13) - 0.5) * 0.8 : 0); if (w > topW) { topW = w; best = n; } weigh[n] = 0; } return best;
  }
  /** Is there a river here? By nearness alone which are drawn; how wide by its water. Returns how far inside its edge in cells (under 0: outside), its water in RW. */
  const RW = { water: 0 };
  function river(x, y, z, mpx) {
    land.face(x, y, z); const l = Math.min(7, Math.max(0, Math.ceil(Math.log2(SIZE0 / Math.max(mpx * 1.3, 1)) / 2))), S = land.best(l); RW.water = 0; if (S === null) return -9; const X = land.Q.x, Y = land.Q.y, N = S.near[clamp(Y >> 3, 0, 15) * 16 + clamp(X >> 3, 0, 15)], L = S.lines, least = V.riverLeast ?? 30; let best = -9;
    for (const c of N) { const across = Math.sqrt(L[c + 5]) / mpx; if (across < least) continue; const dx = L[c + 2] - L[c], dy = L[c + 3] - L[c + 1], m = Math.max(1e-6, dx * dx + dy * dy), s = clamp(((X - L[c]) * dx + (Y - L[c + 1]) * dy) / m, 0, 1), d = (Math.hypot(X - L[c] - s * dx, Y - L[c + 1] - s * dy) * S.step) / mpx, half = Math.max(L[c + 4] / mpx, (V.riverThin ?? 0.35) + 0.32 * Math.log2(across / least)), in_ = half - d; if (in_ > best) { best = in_; RW.water = L[c + 5]; } } return best;
  }
  /* THE LIGHTS: warm where the sun falls, cool in the shade. */
  const WARM = V.warm ?? [1.12, 1.05, 0.9], COOL = V.cool ?? [0.5, 0.56, 0.72];
  const flat = Math.max(0.05, V.sunUp ?? 0.4);
  /* ONE LAW OF LIGHT (LIGHT's own sums, light-for.cjs) from the country down: how high the shade stands, how much sky a place sees, what the air does. */
  const LT = V.law ? require('./light-for.cjs').lightFor({ height: (x, y, z, want) => { const h = Math.max(0, H0(x, y, z, Math.max(want, 6))); if (h <= 0 || V.woods === false) return h; land.face(x, y, z); const px = O.a * 2 * R, py = O.b * 2 * R, much = wood(Math.max(24, want)); return h + (want > 120 ? 15 * much : isWood(px, py, much, want) ? 15 : 0) * (V.woodTall ?? 1); }, at: V.place, sun, R, tall, finest: V.law.finest, reach: V.law.reach, n: V.law.n ?? 512 }) : null;
  const LIN = TABLE.map((c) => c.map((v) => (v / 255) ** 2.2)), STEP = V.law?.step ?? 0.2;
  /** One look: [kind key, r, g, b, distance, height]. */
  function look(sx, sy, out) {
    const a = (sx - W / 2) * cell, b = (sy - H / 2) * cell; let dx = eye.ahead[0] + a * eye.right[0] + b * eye.down[0], dy = eye.ahead[1] + a * eye.right[1] + b * eye.down[1], dz = eye.ahead[2] + a * eye.right[2] + b * eye.down[2]; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; const t = hit(dx, dy, dz); out.d = t; const tc = cloud(dx, dy, dz, t < 0 ? 1e9 : t); if (tc > 0) { const X = E[0] + dx * tc, Y = E[1] + dy * tc, Z = E[2] + dz * tc, r = Math.hypot(X, Y, Z), x = X / r, y = Y / r, z = Z / r, mpx = cell * tc, alt = (r - R) / TALLC - CL.base, q = Math.max(mpx * 1.5, 120) / R; const l2 = Math.hypot(x, z) || 1e-9, e = [z / l2, 0, -x / l2], n2 = [y * e[2], z * e[0] - x * e[2], -y * e[0]], hh = (v, k) => { const a1 = x + v[0] * q * k, b1 = y + v[1] * q * k, c1 = z + v[2] * q * k, m = Math.hypot(a1, b1, c1); return CL.at(a1 / m, b1 / m, c1 / m, mpx); }, gx = (hh(e, 1) - hh(e, -1)) / (2 * q * R), gy = (hh(n2, 1) - hh(n2, -1)) / (2 * q * R), under = dx * x + dy * y + dz * z > 0, nn = unit([x - e[0] * gx - n2[0] * gy, y - e[1] * gx - n2[1] * gy, z - e[2] * gx - n2[2] * gy]), f = dot(nn, sun), day = x * sun[0] + y * sun[1] + z * sun[2]; const deep = CL.at(unit([x + sun[0] * 0.00012, y + sun[1] * 0.00012, z + sun[2] * 0.00012])[0], y, z, mpx); void deep; void alt; const li = under ? 0 : f > 0.42 ? 2 : f > 0.12 ? 1 : 0, c = [[150, 162, 190], [206, 212, 226], [250, 246, 236]][li], nk = 0.08 + 0.92 * smooth(-0.06, 0.12, day); if (LT !== null) { const q3 = [0.42, 0.8, 1.35][li], l3 = LT.on([x, y, z], [x, y, z], 1e7); out.d = tc; out.key = 400 + li; out.h = (CL.base + 300) / tall; out.r = 0.8 * q3 * l3[0]; out.g = 0.82 * q3 * l3[1]; out.b = 0.86 * q3 * l3[2]; return; } out.d = tc; out.key = 400 + li; out.h = (CL.base + 300) / tall; out.r = c[0] * nk; out.g = c[1] * nk; out.b = c[2] * nk; return; } if (t < 0) { out.key = -1; return; }
    const X = E[0] + dx * t, Y = E[1] + dy * t, Z = E[2] + dz * t, r = Math.hypot(X, Y, Z), x = X / r, y = Y / r, z = Z / r, mpx = cell * t, h = H0(x, y, z, Math.max(mpx * SQ, 1.6)); let kind = what(x, y, z, mpx), sheet = 0, crown = false; out.h = h;
    if (h <= 0 && kind !== K.FRESH) kind = K.SEA; if (kind === K.SEA) { const deep = -H0(x, y, z, Math.max(mpx * 3, 1.6)); kind = deep < (V.shelf ?? 260) ? K.SHALLOWS : deep < 3400 ? K.SEA : K.DEEP; }
    const water = kind >= 13 && kind <= 16; const alt = r - R; if (!water) { land.face(x, y, z); const px = O.a * 2 * R, py = O.b * 2 * R; if (V.woods === false) { if (isWood(px, py, wood(Math.max(24, mpx)), mpx)) kind = WOOD.needle ? K.NEEDLE : K.BROAD; } else { const over = alt - Math.max(0, h) * tall; canopy(mpx); if (CROWN.h > 0 && over > CROWN.h * (V.woodTall ?? 1) * 0.12) { kind = CROWN.needle ? K.NEEDLE : K.BROAD; crown = true; sheet = CROWN.id; } } }
    if (!water && !crown) { const in_ = river(x, y, z, mpx); if (in_ > 0) kind = K.FRESH; else if (V.banks && in_ > -V.banks && RW.water > 2e6) kind = in_ > -V.banks * 0.45 ? K.GRAVEL : K.SAND; }
    let own = 1; if (!crown && V.opens && (kind === K.GRASS || kind === K.STRAW)) { land.face(x, y, z); const px = O.a * 2 * R, py = O.b * 2 * R, sl = normal(x, y, z, Math.max(mpx * 2, 24), 1, false), warmSide = NM[0] * sun[0] + NM[1] * sun[1] + NM[2] * sun[2] - (x * sun[0] + y * sun[1] + z * sun[2]); land.face(x, y, z); const S = land.best(Math.min(7, Math.ceil(Math.log2(SIZE0 / Math.max(mpx * 1.6, 6)) / 2))), wetN = S ? S.wet[(Math.round(land.Q.y) + EDGE) * SIDE + Math.round(land.Q.x) + EDGE] / 255 : 0.5, p1 = patches(px, py, 420, Math.max(mpx * 3, 1), 611) - 0.5; const dry = 1.5 * Math.max(0, sl - 0.12) + 1.1 * warmSide - 0.9 * (wetN - 0.45) + 0.5 * p1; if (dry > 0.34) kind = K.STRAW; else if (dry > 0.16) kind = K.HEATH; else if (dry < -0.34) kind = K.SEDGE; else kind = K.GRASS; }
    if (kind === K.ROCK && V.beds) { const thick = V.beds, seen = (thick / mpx) * 1; if (seen > 1.5) { const i = Math.floor(h / thick + 0.3 * noise(h * 0.004, 3, 8)); own = 0.82 + 0.36 * hash(i, 7, 61); } } else if (kind === K.ROCK) own = 1;
    const wet = kind >= 13 && kind <= 16; let lit = 1; // 2 sunlit, 1 plain, 0 shade
    const broad = Math.max(mpx * (V.broad ?? 3), 3); let facing = flat; const day = x * sun[0] + y * sun[1] + z * sun[2];
    if (!wet) { let n; if (way === 'country' && !crown) n = facet(x, y, z, mpx * (V.facet ?? 9), tall); else { normal(x, y, z, crown ? Math.max(mpx * 0.8, 0.8) : broad, (V.steeper ?? 1) * tall, crown); n = NM; } facing = dot(n, sun); }
    if (LT !== null && day > -0.1) {
      const u = [x, y, z]; let n; if (wet) n = u; else n = way === 'country' && !crown ? facet(x, y, z, mpx * (V.facet ?? 9), tall) : NM.slice(); const low = dot(n, u), nn = wet ? u : n; void low; const dark = (crownsOn > 0 && mpx < crownsOn && shaded(x, y, z, alt, mpx, 1)) || cloudShade(x, y, z, alt, mpx) || LT.lit(u, crown ? alt / tall : undefined) < 0.5;
      const l = LT.on(u, nn, dark ? -1e7 : 1e7), lum = 0.21 * l[0] + 0.72 * l[1] + 0.07 * l[2], st = Math.round(Math.log2(Math.max(lum, 1e-4)) / STEP), k2 = 2 ** (st * STEP) / Math.max(lum, 1e-4), c = LIN[kind], g2 = own * (crown ? 0.88 + 0.26 * sheet : 1); out.key = kind * 4 + ((st % 97) + 200) * 1000; out.r = c[0] * l[0] * k2 * g2; out.g = c[1] * l[1] * k2 * g2; out.b = c[2] * l[2] * k2 * g2; return; }
    const rel = facing / Math.max(0.12, V.byPlace === false ? flat : Math.max(0.12, day)); const cast = (V.shadows === false ? false : shaded(x, y, z, alt, mpx)) || cloudShade(x, y, z, alt, mpx); const ink = TABLE[kind]; let k;
    if (day < 0.02) { lit = 0; k = 0; } else if (cast || rel < (V.dark ?? 0.62)) { lit = 0; k = 0; } else if (rel > (V.light ?? 1.22) && !wet) { lit = 2; k = 1; } else k = 0.5;
    // (Steps of light: three from high up; more where the picture is nearer.)
    let mul; if (lit === 0) mul = COOL; else { const steps = V.steps ?? 3, s = steps <= 3 ? (lit === 2 ? 1.22 : 1) : clamp(Math.round(rel * steps) / steps, 0.7, 1.3); mul = [s * WARM[0], s * WARM[1], s * WARM[2]]; if (kind === K.SNOW || kind === K.SALT) mul = mul.map((v) => Math.min(v, 1.07)); } void k;
    let g = own; if (crown) g = 0.9 + 0.22 * sheet; const night = smooth(-0.02, 0.12, day); out.key = kind * 4 + lit; out.r = ink[0] * mul[0] * g; out.g = ink[1] * mul[1] * g; out.b = ink[2] * mul[2] * g; const nk = 0.1 + 0.9 * night; out.r *= nk; out.g *= nk; out.b *= 0.15 + 0.85 * night;
  }
  return { look, SS, H0, light: LT };
}
/** AIR: how much of it stands before a thing, and its own tone; a sky where there is nothing. */
function air(V) { const { eye } = V, A = V.air ?? { clear: 90000, high: 8000, ink: [150, 178, 214], zenith: [52, 84, 150] }; const up = unit(eye.at), hE = Math.hypot(...eye.at) - R, sun = unit(V.sun);
  return { over(d, h) { const a = Math.max(0, hE), b = Math.max(0, h * eye.tall), m = Math.abs(a - b) < 1 ? Math.exp(-a / A.high) : (A.high * (Math.exp(-Math.min(a, b) / A.high) - Math.exp(-Math.max(a, b) / A.high))) / Math.abs(a - b); return 1 - Math.exp((-d * m) / A.clear); }, ink: A.ink,
    sky(d) { const s = dot(d, up); const rE = R + hE, b = dot(eye.at, d), near = Math.sqrt(Math.max(0, rE * rE - b * b)) - R; if (hE > 60000 || b < 0) { /* past the rim */ const k = Math.exp(-Math.max(0, near) / (A.high * (V.rim ?? 1.6))) * (b < 0 ? 1 : 0); const day = smooth(-0.15, 0.25, dot(unit(eye.at.map((v, i) => v - b * d[i])), sun)); if (hE > 60000) return A.ink.map((v, i) => (v * k * 1.1 * day) * 1 + 4 * (i === 2 ? 1 : 0)); } const t = smooth(-0.02, 0.42, s), thin = Math.exp(-hE / 16000); return A.ink.map((v, i) => (v + (A.zenith[i] - v) * t) * (0.12 + 0.88 * thin)); } }; }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const fresh = (k) => k >= 0 && ((k % 1000) >> 2) === K.FRESH;
function rows(V, land, y0, y1, D) {
  const { eye } = V, A = air(V), W = eye.w, SS = D.SS, px = new Uint8Array(W * (y1 - y0) * 3), Hs = new Float32Array(W * (y1 - y0)), Ks = new Int16Array(W * (y1 - y0)), o = { key: 0, r: 0, g: 0, b: 0, d: 0, h: 0 }, keys = [], sums = [];
  for (let y = y0; y < y1; y += 1) for (let x = 0; x < W; x += 1) {
    keys.length = 0; sums.length = 0; for (let j = 0; j < SS; j += 1) for (let i = 0; i < SS; i += 1) { D.look(x + (i + 0.5) / SS, y + (j + 0.5) / SS, o); let n = keys.indexOf(o.key); if (n < 0) { n = keys.length; keys.push(o.key); sums.push([0, 0, 0, 0, 0, 0]); } const s = sums[n]; s[0] += 1; if (o.key >= 0) { s[1] += o.r; s[2] += o.g; s[3] += o.b; s[4] += o.d; s[5] += o.h; } }
    // A cell is ONE thing: the one most of its looks saw. A river wins from a third on, or it breaks.
    let best = 0; keys.forEach((k, n) => { const w = sums[n][0] * (fresh(k) ? 1.9 : 1), b = sums[best][0] * (fresh(keys[best]) ? 1.9 : 1); if (w > b) best = n; }); const s = sums[best], q = (y - y0) * W + x; let c; const bay = BAYER[(y & 3) * 4 + (x & 3)];
    if (D.light !== null) { const a = (x + 0.5 - W / 2) * eye.cell, b = (y + 0.5 - eye.h / 2) * eye.cell, d = unit([0, 1, 2].map((i) => eye.ahead[i] + a * eye.right[i] + b * eye.down[i])), n = s[0]; let tone; const how = { dust: V.law.dust ?? 0.03, wet: V.law.wet ?? 1300, jitter: bay, looks: 20, ...(V.law.mist ? { mist: V.law.mist, floor: () => V.law.floor, deep: V.law.deep ?? 90 } : {}) };
      if (keys[best] < 0) { const far = 400000, up2 = dot(eye.at, d), hE = Math.hypot(...eye.at) - R; tone = D.light.behind(d); if (hE > 2000) { const thin = Math.exp(-hE / 14000); void far; void up2; tone = tone.map((v) => v * (0.25 + 0.75 * thin)); } } else { const cl = 1 - (V.law.clear ?? 1); tone = D.light.air(eye.at.map((v, i) => v + ((d[i] * s[4]) / n) * cl), eye.at.map((v, i) => v + (d[i] * s[4]) / n), [s[1] / n, s[2] / n, s[3] / n], how); }
      c = D.light.shown(tone).map((v) => (keys[best] < 0 ? Math.floor(v / 9 + bay) * 9 : v)); Ks[q] = keys[best] < 0 ? -1 : keys[best] % 1000; Hs[q] = keys[best] < 0 ? NaN : s[5] / n; }
    else if (keys[best] < 0) { const a = (x + 0.5 - W / 2) * eye.cell, b = (y + 0.5 - eye.h / 2) * eye.cell; c = A.sky(unit([0, 1, 2].map((i) => eye.ahead[i] + a * eye.right[i] + b * eye.down[i]))).map((v) => Math.floor(v / 14 + bay) * 14); Ks[q] = -1; Hs[q] = NaN; }
    else { const n = s[0], d = s[4] / n, h = s[5] / n, veil = clamp(A.over(d, h), 0, 0.92), sheets = V.sheets ?? 0; const v2 = sheets > 0 ? Math.floor(veil * sheets + bay * 0.999) / sheets : veil; c = [1, 2, 3].map((k) => (s[k] / n) * (1 - v2) + A.ink[k - 1] * v2); Ks[q] = keys[best]; Hs[q] = h; }
    for (let k = 0; k < 3; k += 1) px[q * 3 + k] = clamp(Math.round(c[k]), 0, 255);
  }
  return { px, Hs, Ks };
}
if (!isMainThread) { const { V, dir } = workerData, land = LAND.open(dir, { most: V.most ?? 7 }), D = drawer(V, land); parentPort.on('message', (m) => { if (m === null) { process.exit(0); } const r = rows(V, land, m[0], m[1], D); parentPort.postMessage({ m, ...r }); }); parentPort.postMessage({ m: null }); }
/** A whole picture: { px, Hs, Ks }. */
function draw(V, dir, parts = 4) { const { w, h } = V.eye, px = new Uint8Array(w * h * 3), Hs = new Float32Array(w * h), Ks = new Int16Array(w * h), jobs = []; for (let y = 0; y < h; y += 4) jobs.push([y, Math.min(h, y + 4)]); let left = jobs.length; return new Promise((ok, no) => { for (let k = 0; k < parts; k += 1) { const W = new Worker(__filename, { workerData: { V, dir }, resourceLimits: { maxOldGenerationSizeMb: 3400 } }); W.on('error', no); W.on('message', ({ m, ...r }) => { if (m) { px.set(r.px, m[0] * w * 3); Hs.set(r.Hs, m[0] * w); Ks.set(r.Ks, m[0] * w); left -= 1; if (left === 0) ok(finish(V, { px, Hs, Ks })); } const j = jobs.shift(); W.postMessage(j ?? null); }); } }); }
/** What belongs to the picture and not to a look: the map's lines, one for every step of height, and the pale line of a coast. */
function finish(V, P) {
  const { w, h } = V.eye, { px, Hs, Ks } = P; if (V.lines) { const every = V.lines, was = px.slice(); const water = (q) => { const k = Ks[q] >> 2; return Ks[q] < 0 || k > 30 || (k >= 13 && k <= 16); }; for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) { const q = y * w + x; if (water(q)) continue; const n = Math.floor(Hs[q] / every); let on = false; for (const d of [1, w]) if (!water(q + d) && Math.floor(Hs[q + d] / every) !== n) on = true; if (!on) continue; const steep = Math.max(Math.abs(Hs[q + 1] - Hs[q - 1]), Math.abs(Hs[q + w] - Hs[q - w])) / 2; if (steep > every / (V.lineRoom ?? 3.2)) continue; const k = Math.floor(Math.max(Hs[q], Hs[q + 1], Hs[q + w]) / every) % 5 === 0 ? 0.52 : 0.72; for (let c = 0; c < 3; c += 1) px[q * 3 + c] = was[q * 3 + c] * k; } }
  return P;
}
module.exports = { draw, INK, NAMES, K };
if (isMainThread && require.main === module) (async () => { const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; }, V = JSON.parse(fs.readFileSync(opt('view'))), t = Date.now(); if (opt('ss')) V.ss = +opt('ss'); const P = await draw(V, opt('land'), +opt('parts', 4)); require('../world-ladder/lib.cjs').png(opt('out'), P.px, V.eye.w, V.eye.h); console.log(opt('out'), Date.now() - t, 'ms'); process.exit(0); })();
