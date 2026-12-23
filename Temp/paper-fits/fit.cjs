// PAPER FITS: one place drawn two ways from one camera: PAPER LAND as it is today, and the ground as this design asks for it.
//   node Temp/paper-fits/fit.cjs --name low --away 1.012 [--sun 0.62] [--clouds] [--today] [--grown] [--marks people,hand,herd] --out Temp/paper-fits/out
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp');
const args = process.argv.slice(2); const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; }; const has = (n) => args.includes('--' + n);
const { load, fly } = require('../terrain-readable/lib.cjs'); const { rgb } = require('../terrain-readable/film.cjs');
const { terrain, spotOf } = require('../living-ground/round-world.cjs'); const { smooth, clamp } = require('../living-ground/grid.cjs');
const { chain, landOf } = require('./land.cjs'); const { INKS, BEDS, lit } = require('./inks.cjs'); const { marks } = require('./marks.cjs');
const OUT = path.resolve(opt('out', 'Temp/paper-fits/out')); const NAME = opt('name', 'one'), AWAY = Number(opt('away', 1.012)), SUN = Number(opt('sun', 0.62)), SS = Number(opt('ss', 2));
const W = 480, H = 270, CLASS = ['SOIL', 'CRUST', 'MOSS', 'GRASS', 'NEEDLE', 'BROADLEAF', 'MARSH', 'SNOW', 'ROCK', 'WATER', 'SEA', 'DEEP', 'FIELD', 'FIELD2', 'PATH', 'NEW', 'SHALLOW'];
const id = Object.fromEntries(CLASS.map((n, i) => [n, i])); const isWet = (k) => (k >= id.WATER && k <= id.DEEP) || k === id.SHALLOW; const WALL = 32, BED = 64, NONE = 255;
/** How thick each sheet lies on what is under it (heights): this is what stands up near the ground. */
const THICK = [0, 0.003, 0.004, 0.008, 0.038, 0.044, 0.01, 0.016, 0, 0, 0, 0, 0.01, 0.01, 0.002];
const TALL = 0.0012 * 5 * 1.6; // (Radii a height: as tall as today's PAPER LAND stands.)
const t0 = Date.now(); const say = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`, ...a);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };

const own = terrain(); const w0 = own.worldOf(); const R = chain()(own, w0); const land = landOf(R, own, w0);
// The spot: a great river under high ground, then the river's own bed as the finest piece has it.
let spot = (() => { const c = spotOf(R); let q = [R.world.at[c * 3], R.world.at[c * 3 + 1], R.world.at[c * 3 + 2]]; let water = R.world.area[c]; for (let l = 1; l <= 3; l += 1) { const p = R.pieceOf(l, q); const [x0, y0] = R.inPiece(p, q); let best = -1, top = Infinity; const r = 16; for (let y = Math.max(1, Math.round(y0) - r); y <= Math.min(R.N - 2, Math.round(y0) + r); y += 1) for (let x = Math.max(1, Math.round(x0) - r); x <= Math.min(R.N - 2, Math.round(x0) + r); x += 1) { const i = y * R.N + x, d = (x - x0) ** 2 + (y - y0) ** 2; if (p.area[i] > water * 0.5 && p.h[i] > 0 && d < top) { top = d; best = i; } } if (best >= 0) { q = R.point(p.f, p.a0 + ((best % R.N) - R.PAD) / R.CORE * p.side, p.b0 + (((best / R.N) | 0) - R.PAD) / R.CORE * p.side); water = p.area[best]; } } return q; })();
const el = Math.hypot(spot[2], spot[0]); const E = [spot[2] / el, 0, -spot[0] / el], U = [spot[1] * E[2], spot[2] * E[0] - spot[0] * E[2], -spot[1] * E[0]];
let ahead = E, top = -1; for (let k = 0; k < 24; k += 1) { const a = (k * Math.PI) / 12; const d = E.map((e, i) => e * Math.cos(a) + U[i] * Math.sin(a)); let s = 0; for (const r of [0.04, 0.07, 0.1]) s += R.worldAt(R.world.h, norm(spot.map((v, i) => v + d[i] * r))); if (s > top) { top = s; ahead = d; } }
const g = norm(spot.map((v, i) => v - ahead[i] * (AWAY < 1.1 ? (AWAY - 1) * 1.6 : AWAY < 1.6 ? 0.2 : 0))); const kd = dot(ahead, g); const t = norm(ahead.map((v, i) => v - kd * g[i]));
const MARK = has('marks') ? marks(land, spot, ahead, id, opt('marks', '')) : null; if (MARK !== null) { say('marks', JSON.stringify(MARK.NAME)); const was = land.h; land.h = (q, wide) => MARK.h(q, was(q, wide)); }
say('grown to the spot', R.count(), 'pieces');

/** PAPER FITS' own picture. `v` the camera and the light as the site hands them; `px` the picture with the sky in it. */
function draw(v, px, sky) {
  const c = v.camera, C = [c.px, c.py, c.pz], f = [c.fx, c.fy, c.fz], r = [c.rx, c.ry, c.rz], d = [c.dx, c.dy, c.dz], k = Math.tan(v.fovHalf), sun = [v.lx, v.ly, v.lz]; const pitch = k / v.r;
  const w = W * SS, h = H * SS; const kind = new Uint8Array(w * h).fill(NONE), shadeOf = new Uint8Array(w * h), far = new Float32Array(w * h).fill(1e9), dark = new Uint8Array(w * h);
  const eye = Math.hypot(...C) - 1; const near = eye < 0.12;
  const mu0 = dot(sun, norm(C)); const night = smooth(0.0, -0.12, mu0);
  // By day the light is the sun's own; shape is told by its way over the land, never from higher than 40 degrees, so that noon has shape too. By night, the sky's: no way, no shade.
  const tall = (fp) => TALL * (1 + 5 * smooth(4e-4, 4e-3, fp)); // (From far the lie of the land is drawn steeper, as every map does.)
  const q = [0, 0, 0], q2 = [0, 0, 0];
  /** What lies there and how high its top is. */
  const P = { kind: 0, top: 0, h: 0, bed: -1, rise: 0 };
  function place(q, fp, slant) {
    const wide = fp * 1.3, over = wide * slant ** 0.8; let y = land.h(q, wide); P.h = y; P.bed = -1; P.rise = 0;
    if (y <= 0) { P.kind = y > -0.014 ? id.SHALLOW : y > -0.24 ? id.SEA : id.DEEP; P.top = 0; return; }
    const river = fp > 0.002 ? land.main(q, wide) : fp > 0.0004 ? land.great(q, wide) : land.line(q, wide);
    if (MARK !== null && MARK.NAME.dam !== undefined) { const k = MARK.kind(q, y, land.slope(q, 8e-4), fp, slant, 0, true); if (k >= 0) { P.kind = k; P.top = k === id.WATER ? MARK.NAME.level : y; return; } }
    if (river > -Math.max(0, (fp > 0.002 ? 0.6 : 0.95) * fp * slant)) { P.kind = id.WATER; P.top = y - (near ? 0.004 : 0); return; }
    let m = land.kind(q, over); const st = land.slope(q, Math.max(wide * 2, 8e-4));
    if (m !== id.ROCK && m !== id.SNOW && st > 30) m = id.ROCK;
    if (MARK !== null) { const k = MARK.kind(q, y, st, fp, slant, m, false); if (k >= 0) { P.kind = k; P.top = y + (THICK[k] ?? 0) * smooth(0.6, 1.6, ((THICK[k] ?? 0) * TALL) / fp); return; } }
    P.kind = m; const thick = THICK[m] ?? 0; P.top = y + thick * smooth(0.6, 1.6, (thick * TALL) / fp);
    if (has('steps') && near && m !== id.ROCK && m !== id.SNOW) {
      // (The other way: a few thick level steps on open slopes too, near the ground only.)
      let s = 0.1; while (s < 0.8 && (s * TALL) / fp < 5) s *= 2; const calm = land.h(q, Math.max(wide * 3, 5e-4)); const x = calm / s, n = Math.floor(x), up = smooth(0.8, 0.93, x - n); const a = smooth(2.5, 6, st) * (s < 0.5 ? 1 : 0); P.top += ((n + up) * s - y) * a; P.rise = up > 0.02 && up < 0.98 ? a : 0; P.bed = -2;
    }
    if (m === id.ROCK && near) {
      // Rock that lies bare is cut in its beds, as thick as the picture can hold: a flat shelf, then a sheer face.
      let s = 0.06; while (s < 0.8 && (s * TALL) / fp < 9) s *= 2; const calm = land.h(q, Math.max(wide * 3, 5e-4)); const y0 = y; y = calm;
      const fold = 0.03 * Math.sin(q[0] * 9 + q[2] * 13); const x = (y + fold) / s, n = Math.floor(x), part = x - n; const up = smooth(0.62, 0.9, part);
      const cut = (s * TALL) / fp < 9 || s > 0.13 ? 0 : smooth(12, 22, st); P.top = y0 + ((n + up) * s - fold - y0) * cut; P.rise = up > 0.02 && up < 0.98 ? cut : 0; P.bed = ((n % BEDS.length) + BEDS.length) % BEDS.length;
    }
  }
  const way = [0, 0, 0], Ea = [0, 0, 0], Na = [0, 0, 0];
  function frameAt(q) { const l = Math.hypot(q[0], q[2]) || 1; Ea[0] = q[2] / l; Ea[1] = 0; Ea[2] = -q[0] / l; Na[0] = q[1] * Ea[2]; Na[1] = q[2] * Ea[0] - q[0] * Ea[2]; Na[2] = -q[1] * Ea[0]; }
  const by = (q, a, b, o) => { for (let i = 0; i < 3; i += 1) o[i] = q[i] + Ea[i] * a + Na[i] * b; const l = Math.hypot(...o); o[0] /= l; o[1] /= l; o[2] /= l; return o; };
  function lightAt(q, fp, topHere, water) {
    const mu = dot(q, sun); if (mu < 0.0) return 1;
    frameAt(q); const flat = Math.sqrt(Math.max(1e-6, 1 - mu * mu)); const sx = dot(sun, Ea) / flat, sy = dot(sun, Na) / flat;
    if (!water) {
      const e = Math.max(fp * (near ? 5 : 7), 3.6e-4); const T = tall(fp);
      const gx = ((land.h(by(q, e, 0, q2), e * 1.6) - land.h(by(q, -e, 0, q2), e * 1.6)) / (2 * e)) * T, gy = ((land.h(by(q, 0, e, q2), e * 1.6) - land.h(by(q, 0, -e, q2), e * 1.6)) / (2 * e)) * T;
      const m = Math.min(mu, 0.64), fl = Math.sqrt(1 - m * m); const n = (m - (gx * sx + gy * sy) * fl) / Math.sqrt(1 + gx * gx + gy * gy) / m;
      if (n < 0.68) return 0; if (n > 1.17) { if (!near) return 2; } else if (!near) return 1;
      if (near && shadowed(q, fp, topHere, mu, flat, sx, sy)) return 0; return n > 1.17 ? 2 : 1;
    }
    return near && shadowed(q, fp, topHere, mu, flat, sx, sy) ? 0 : 1;
  }
  const o = [0, 0, 0];
  function shadowed(q, fp, topHere, mu, flat, sx, sy) {
    if (mu < 0.03) return false; const climb = mu / flat / TALL; let s = fp * 2.5;
    for (let n = 0; n < 30; n += 1) { const want = topHere + 0.5 * fp / TALL + s * climb; if (want > 1.5) return false; for (let i = 0; i < 3; i += 1) o[i] = q[i] + (Ea[i] * sx + Na[i] * sy) * s; const l = Math.hypot(...o); o[0] /= l; o[1] /= l; o[2] /= l; const kept = { ...P }; place(o, Math.max(fp, s * 0.06), 1); const over = P.top; Object.assign(P, kept); if (over > want) return true; s *= 1.22; } return false;
  }
  const put = (i, kindIs, light, dist) => { kind[i] = kindIs; shadeOf[i] = light; far[i] = dist; dark[i] = Math.round(6 * smooth(0.05, -0.12, dot(q, sun))); };
  if (!near) {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const u = (((x + 0.5) / SS - v.cx) / v.r) * k, vv = (((y + 0.5) / SS - v.cy) / v.r) * k; const D = [f[0] + u * r[0] + vv * d[0], f[1] + u * r[1] + vv * d[1], f[2] + u * r[2] + vv * d[2]]; const l = Math.hypot(...D);
      const b = dot(C, D) / l, disc = b * b - (dot(C, C) - 1); if (disc < 0) continue; const s = -b - Math.sqrt(disc); if (s < 0) continue;
      for (let i = 0; i < 3; i += 1) q[i] = C[i] + (D[i] / l) * s; const face = -(q[0] * D[0] + q[1] * D[1] + q[2] * D[2]) / l; const fp = s * pitch / Math.max(0.3, Math.sqrt(face));
      place(q, fp, 1); const kk = P.kind; put(y * w + x, kk, lightAt(q, fp, P.top, isWet(kk)), s);
    }
  } else {
    // A column of the picture at a time, walked over the land from near to far: what is nearer hides what is behind it; a step up is a wall.
    const R0 = Math.hypot(...C);
    for (let x = 0; x < w; x += 1) {
      const u = (((x + 0.5) / SS - v.cx) / v.r) * k; const A = [f[0] + u * r[0], f[1] + u * r[1], f[2] + u * r[2]], al = Math.hypot(...A), An = A.map((z) => z / al);
      // The plane of A and down: its circle on the ball, from under the eye outward.
      const nn = [An[1] * d[2] - An[2] * d[1], An[2] * d[0] - An[0] * d[2], An[0] * d[1] - An[1] * d[0]]; const off = dot(C, nn); const mid = nn.map((z) => z * off), rho = Math.sqrt(1 - off * off);
      const up0 = norm(C.map((z, i) => z - mid[i])); const on = norm(An.map((z) => z - 0)); const kk = dot(on, up0); const fw = norm(on.map((z, i) => z - kk * up0[i])); const rise = Math.hypot(C[0] - mid[0], C[1] - mid[1], C[2] - mid[2]);
      const rowOf = (q, rad) => { const X = q[0] * rad - C[0], Y = q[1] * rad - C[1], Z = q[2] * rad - C[2]; const z = X * f[0] + Y * f[1] + Z * f[2]; if (z <= 1e-7) return h + 1e6; return (((X * d[0] + Y * d[1] + Z * d[2]) / z / k) * v.r + v.cy) * SS; };
      let a = -0.6 * eye, last = h, prev = -1, was = 0;
      for (let n = 0; n < 6000 && last > 0; n += 1) {
        const ca = Math.cos(a), sa = Math.sin(a); for (let i = 0; i < 3; i += 1) q[i] = mid[i] + rho * (up0[i] * ca + fw[i] * sa);
        const dist = Math.hypot(q[0] - C[0], q[1] - C[1], q[2] - C[2]); const fp = dist * pitch; const sinus = Math.max(0.02, (dot(C, q) - 1) / dist); const slant = Math.min(3.4, Math.max(1, 0.6 / sinus));
        const row0 = rowOf(q, 1 + 0.9 * TALL); if (row0 > last && dist > eye * 3 && dot(C, q) < 1) break;
        place(q, fp, slant); const kin = P.kind, tp = P.top, bed = P.bed, rs = P.rise, hh = P.h; const rad = 1 + tp * TALL; const yr = rowOf(q, rad);
        if (yr < last - 0.5 && yr < h) {
          const from = Math.min(h - 1, Math.ceil(last - 0.5) - 1), to = Math.max(0, Math.ceil(yr - 0.5));
          if (from >= to) {
            const water = isWet(kin); const L = lightAt(q, fp, tp, water);
            // A step up: from the last top to this one more than the lie of the land gives: the cut side of a sheet.
            const step = prev >= 0 ? tp - was : 0; const lie = prev >= 0 ? Math.max(0, hh - P0.h) : 0; const wall = step - lie > 0.35 * (THICK[kin] ?? 0) && (THICK[kin] ?? 0) * TALL > 0.9 * fp && !water;
            const cutRow = wall ? rowOf(q, 1 + was * TALL) : -1;
            for (let y = from; y >= to; y -= 1) put(y * w + x, wall && y < cutRow ? kin | WALL : rs > 0.4 && bed >= 0 ? BED + bed : rs > 0.4 && bed === -2 ? kin | WALL : kin, wall && y < cutRow ? (L === 0 ? 0 : 1) : L, dist);
          }
          last = Math.min(last, yr);
        }
        prev = kin; was = tp; P0.h = hh;
        a += Math.max(fp * 0.3, Math.min(fp * 0.5 / sinus, fp * 6)) ;
        void R0; void rise;
      }
    }
  }
  // (Lamps: a warm square of two cells each, by night; from far one speck for the village.)
  const lamps = []; if (MARK !== null && night > 0.5) for (const p of MARK.lamps) { const y = land.h(p, 1e-4); const X = p.map((c, i) => c * (1 + y * TALL) - C[i]); const z = dot(X, f); lamps.push([Math.round((dot(X, r) / z / k) * v.r + v.cx), Math.round((dot(X, d) / z / k) * v.r + v.cy)]); }
  return { kind, shadeOf, far, w, h, mu0, night, near, lamps, dark };
}
const P0 = { h: 0 };
/** Two by two to a cell, the most of them; then pieces too small to be anything take what lies round them. */
function cells(o) {
  const K = new Int32Array(W * H), F = new Float32Array(W * H); const n = new Map();
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { n.clear(); let far = 0; for (let b = 0; b < SS; b += 1) for (let a = 0; a < SS; a += 1) { const i = (y * SS + b) * o.w + x * SS + a; const c = o.kind[i] === NONE ? -1 : o.kind[i] * 4 + o.shadeOf[i]; n.set(c, (n.get(c) ?? 0) + 1); far += o.far[i]; } let best = -2, m = 0; for (const [c, k] of n) if (k > m) { m = k; best = c; } K[y * W + x] = best; F[y * W + x] = far / SS / SS; }
  const kept = (c) => c >= 0 && [id.WATER, id.PATH, id.NEW, id.FIELD, id.FIELD2].includes(c >> 2);
  // (Spikes: a cell with two or fewer of its eight neighbours like it takes the ink most of them have; what is a line is left.)
  for (let r = 0; r < 3; r += 1) { const was = K.slice(); for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x += 1) { const i = y * W + x; if (was[i] < 0 || kept(was[i])) continue; n.clear(); let own = -1; for (let b = -1; b < 2; b += 1) for (let a = -1; a < 2; a += 1) { const c = was[i + b * W + a]; if (c === was[i]) own += 1; else if (c >= 0) n.set(c, (n.get(c) ?? 0) + 1); } if (own > 3) continue; let m = own + 1, to = K[i]; for (const [c, k] of n) if (k > m && !kept(c)) { m = k; to = c; } K[i] = to; } }
  for (const least of [6, o.near ? 16 : 14]) crumbs(K, least, 1); crumbs(K, 60, 2); crumbs(K, 16, 1);
  return { K, F };
}
/** `deep` 1: ink and light together; 2: the light alone (a speck of shade goes, a small lake stays). */
function crumbs(K, least, deep) {
  const same = (a, b) => a === b || (deep === 3 && a >> 2 === b >> 2 && (a & 3) > 0 && (b & 3) > 0); const seen = new Uint8Array(W * H), st = [];
  for (let s = 0; s < W * H; s += 1) {
    if (seen[s] || K[s] < 0) continue; const v = K[s], mine = [], round = new Map(); st.length = 0; st.push(s); seen[s] = 1;
    while (st.length) { const i = st.pop(); mine.push(i); const x = i % W, y = (i / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (same(K[j], v)) { if (!seen[j]) { seen[j] = 1; st.push(j); } } else if (K[j] >= 0) round.set(K[j], (round.get(K[j]) ?? 0) + 1); } }
    if (mine.length >= least || round.size === 0) continue;
    let to = null, m = 0; for (const [c, k] of round) { if (deep === 2 && c >> 2 !== v >> 2) continue; if (k > m) { m = k; to = c; } } if (to !== null) for (const i of mine) K[i] = to;
  }
}
function paint(o, px, sky) {
  const { K, F } = cells(o); const dim = (i) => o.dark[((i / W) | 0) * SS * o.w + (i % W) * SS]; const out = Uint32Array.from(px); const how = { sun: o.mu0, night: o.night }; const memo = new Map();
  // (The sky where today's hills stood and these don't: the same row's own dots, or the lowest row that is all sky.)
  let open = 0; for (let y = 0; y < H; y += 1) { let all = true; for (let x = 0; x < W; x += 1) if (!sky[y * W + x]) { all = false; break; } if (!all) break; open = y; }
  const skyAt = (x, y) => { for (let s = 0; s < W; s += 4) for (const X of [x - s, x + s]) if (X >= 0 && X < W && sky[y * W + X]) return px[y * W + X]; const y2 = open - ((open - y) & 3); return px[Math.max(0, y2) * W + x]; };
  const seaRow = new Uint32Array(1);
  void seaRow;
  const haze = [], mean = [0, 0, 0]; let nn = 0; for (let x = 0; x < W; x += 1) for (let y = Math.max(0, open - 7); y <= open; y += 1) { const p = px[y * W + x]; mean[0] += p & 255; mean[1] += (p >>> 8) & 255; mean[2] += (p >>> 16) & 255; nn += 1; } for (let i = 0; i < 3; i += 1) haze[i] = mean[i] / Math.max(1, nn);
  const horizon = Math.sqrt(AWAY * AWAY - 1);
  for (let i = 0; i < W * H; i += 1) {
    if (K[i] < 0) { if (!sky[i]) out[i] = skyAt(i % W, (i / W) | 0); continue; }
    let step = o.near ? Math.max(0, Math.min(4, Math.floor(((F[i] / horizon) - 0.3) * 7))) : 0; const dk = dim(i), key = (K[i] * 8 + step) * 8 + dk; how.night = dk / 6; let c = memo.get(key);
    if (c === undefined) {
      const kin = K[i] >> 2, l = K[i] & 3; let base;
      if (kin >= BED) base = lit(BEDS[kin - BED], l, how); else if (kin >= WALL) base = lit(INKS[CLASS[kin - WALL]].map((z) => z * 0.74), l === 2 ? 2 : l, how); else base = lit(INKS[CLASS[kin]], l, { ...how, wet: isWet(kin) });
      base = base.map((z, n) => Math.round(z + (haze[n] - z) * step * 0.085)); c = (255 << 24 | base[2] << 16 | base[1] << 8 | base[0]) >>> 0; memo.set(key, c);
    }
    out[i] = c;
  }
  for (const [x, y] of o.lamps) for (let b = 0; b < 2; b += 1) for (let a = 0; a < 2; a += 1) if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < H) out[(y + b) * W + x + a] = (255 << 24 | INKS.LAMP[2] << 16 | INKS.LAMP[1] << 8 | INKS.LAMP[0]) >>> 0;
  return out;
}
/** Today's paper on the same grown land: its tiles read the land and what lives on it from here. */
const PLANTS = [['tiles.ts', '      const h = sample(w, P[0], P[1], P[2], fp, true);\n      const k = sj * TILE + si;', '      let h = sample(w, P[0], P[1], P[2], fp, true);\n      const grown = (globalThis as unknown as { GROWN: ((p: Float64Array, fp: number, out: Float64Array) => [number, number]) }).GROWN(P, fp, OUT);\n      h = grown[0];\n      const k = sj * TILE + si;'], ['tiles.ts', '      let biome = biomeAt(w, P[0], P[1], P[2], h, bs, jitter);', '      let biome = biomeAt(w, P[0], P[1], P[2], h, bs, jitter);\n      biome = grown[1];'], ['tiles.ts', 'const wet = net !== null && net.baked && net.active;', 'const wet = false as boolean && net !== null;']];
function grown(L) {
  const B = L.G_BIOME; const as = [B.COLD_DESERT, B.SAVANNA, B.TUNDRA, B.GRASS, B.BOREAL, B.FOREST, B.WETLAND, B.SNOW, B.ROCK];
  return (p, fp, out) => { const q = [p[0], p[1], p[2]]; const h = land.h(q, fp); const e = Math.max(fp, 1e-4); const a = [0, 0, 0]; const l = Math.hypot(q[0], q[2]) || 1; const X = [q[2] / l, 0, -q[0] / l], Y = [q[1] * X[2], q[2] * X[0] - q[0] * X[2], -q[1] * X[0]]; const at = (u, v) => land.h(norm(q.map((c, i) => c + X[i] * u + Y[i] * v)), fp); const gx = (at(e, 0) - at(-e, 0)) / 2 / e, gy = (at(0, e) - at(0, -e)) / 2 / e; for (let i = 0; i < 3; i += 1) out[i + 1] = X[i] * gx + Y[i] * gy; void a;
    if (h <= 0) return [h, h > -0.05 ? B.SHELF : h > -0.22 ? B.SEA : B.DEEP]; const r = fp > 0.0004 ? land.great(q, fp) : land.line(q, fp); if (r > -0.5 * fp) return [h, B.SHELF]; return [h, as[land.kind(q, fp)]]; };
}
module.exports = { land, R, spot, ahead };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const save = (px, name) => { const o = Uint32Array.from(px); for (let i = 0; i < o.length; i += 1) if (o[i] === 0) o[i] = 0xff000000; return sharp(rgb(o, W, H, 2), { raw: { width: W * 2, height: H * 2, channels: 3 } }).png().toFile(path.join(OUT, `${name}.png`)); };
  const L = load({ bare: true, plants: has('grown') ? PLANTS : [] }); if (has('grown')) globalThis.GROWN = grown(L); L.FIN.READ.on = true; L.PAPER.on = true; const site = L.T.terrainDraw; const jobs = [];
  let view = null; const T = { ...L.T, terrainDraw: (ts, w, px, pw, ph, v) => { view = { ...v, camera: { ...v.camera } }; return site(ts, w, px, pw, ph, v); } };
  fly({ ...L, T }, { kind: 'temperate', nth: 11, path: 'still', frames: 1, W, H, away: AWAY, clouds: has('clouds'), lights: SUN < 0.1, sunHigh: SUN, over: { g, t } }, (fr) => {
    const px = fr.px.slice(); jobs.push(save(px, `${NAME}-${has('grown') ? 'grown' : 'today'}`)); say('today drawn');
    if (has('grown')) return;
    // (Which cells are sky: no ray of theirs meets the ball, nor today's hills.)
    const { sHit, PROBE_AT } = fr.probe; void PROBE_AT; const sky = new Uint8Array(W * H); const c = view.camera, k = Math.tan(view.fovHalf);
    for (let i = 0; i < W * H; i += 1) { const u = (((i % W) + 0.5 - view.cx) / view.r) * k, y = ((((i / W) | 0) + 0.5 - view.cy) / view.r) * k; const D = [c.fx + u * c.rx + y * c.dx, c.fy + u * c.ry + y * c.dy, c.fz + u * c.rz + y * c.dz]; const l = Math.hypot(...D), b = (c.px * D[0] + c.py * D[1] + c.pz * D[2]) / l; const disc = b * b - (c.px ** 2 + c.py ** 2 + c.pz ** 2 - (AWAY < 1.12 ? 1.006 ** 2 : 1)); sky[i] = disc < 0 || b > 0 ? 1 : 0; } void sHit;
    const o = draw(view, px, sky); say('walked', R.count(), 'pieces'); jobs.push(save(paint(o, px, sky), `${NAME}-fits`)); say('painted');
  });
  await Promise.all(jobs);
})().catch((e) => { console.error(e); process.exit(1); });
