/**
 * SUNS IN MOTION, the measure: does each layer of the picture move as its true place and the eye's true step demand? Nothing of the engine's own projection is used: `see` below is its own, from the sun flown to, the way's own light-years and the angle of view.
 *   node Temp/suns-motion/measure.cjs [middle] [--plant crowd | body | clouds]
 * The road is the film's (`Temp/every-speck/road.cjs`): 720 pictures, 6,000 light-years to the sun's system. At twelve moments a picture is set beside a later one. For each layer, drawn alone on black: where would its things stand in the
 * later picture if they were `a` times as far off as they are? The `a` that meets the most lit dots is how far off the layer moves as if it were (1: as it is).
 * Plants: one layer's eye goes 1.25 times the true way from each moment on, as if it were 0.8 times as far off; or the label is read wrong.
 */
const fs = require('node:fs'), path = require('node:path'), { stand, W, H, LY } = require('../every-speck/kit.cjs'), { way, N } = require('../every-speck/road.cjs');
const which = ['young', 'middle', 'old'].find((w) => process.argv.includes(w)) ?? 'middle', plant = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : '', OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const LAY = [['starfieldplus/nebula/live.ts', '  const standing = source(thread);\n', '  const standing = source(thread);\n  (globalThis as any).__clouds = standing;\n', '  for (const stood of standing.clouds) {\n', '  for (const stood of standing.clouds) {\n    if ((globalThis as any).__just !== undefined && Math.abs(Math.hypot(stood.x - camera.x, stood.y - camera.y, stood.z - camera.z) * 23 - (globalThis as any).__just) > 6000) continue;\n']];
// (`--just 42000`: only clouds about so far off at the moment are drawn, for two that lie over each other are not told apart.)
if (process.argv.includes('--just')) globalThis.__just = Number(process.argv[process.argv.indexOf('--just') + 1]);
const T = stand(which, { on: true, lay: LAY, dials: { afterglow: 0 } }), law = T.K.at('cyclical/suns-by-address'), body = T.K.at('starfieldplus/body'), live = T.K.at('starfieldplus/nebula/live'), tables = T.A.tablesFor(T.g.portrait.field);
const sun = [T.sun.x * LY, T.sun.y * LY, T.sun.z * LY], to = T.far(), q3 = (v) => [v.x * LY, v.y * LY, v.z * LY], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* ---- its own way of seeing: an eye in light-years, looking at the sun flown to, upright */
let side = 1; // (which way is right: told once by the first picture, a mirror and no more)
const looksAt = (eye) => { const f = unit(sub(sun, eye)), r = unit(cross([0, 1, 0], f)).map((v) => v * side), u0 = cross(f, r), u = u0[1] < 0 ? u0.map((v) => -v) : u0; return { eye, f, r, u }; };
const see = (c, focal, p) => { const d = sub(p, c.eye), z = dot(d, c.f); return z <= 0 ? [NaN, NaN, z] : [W / 2 + (dot(d, c.r) * focal) / z, H / 2 - (dot(d, c.u) * focal) / z, z]; };
const inside = (p, m = 0) => p[0] >= m && p[0] < W - m && p[1] >= m && p[1] < H - m;
/* ---- each layer alone */
let want = false, shift = null; const got = { crowd: null, grains: null, full: null, clouds: null };
const moved = (c) => (shift === null ? c : Object.assign({}, c, { x: c.x + (c.x - shift.x) * 0.25, y: c.y + (c.y - shift.y) * 0.25, z: c.z + (c.z - shift.z) * 0.25 }));
{ const draw = T.A.drawCrowd; T.A.drawCrowd = (state, pixels, w, h, cam, ...rest) => { const c = plant === 'crowd' ? moved(cam) : cam; if (want) { got.crowd = new Uint32Array(W * H); draw(state, got.crowd, w, h, c, ...rest); } draw(state, pixels, w, h, c, ...rest); }; }
{ const draw = body.drawBody; body.drawBody = (pixels, w, h, cam, portrait, view) => { const c = plant === 'body' ? moved(cam) : cam; if (want) { got.view = { count: view.count }; got.grainsOf = portrait.grains; got.grains = new Uint32Array(W * H); draw(got.grains, w, h, c, portrait, { ...view, haze: 0 }); got.full = new Uint32Array(W * H); draw(got.full, w, h, c, portrait, view); } return draw(pixels, w, h, c, portrait, view); }; }
{ const draw = live.drawNebulae; live.drawNebulae = (sky, pixels, w, h, cam, ...rest) => { const was = want ? pixels.slice() : null, r = draw(sky, pixels, w, h, plant === 'clouds' ? moved(cam) : cam, ...rest); if (was !== null) { got.clouds = new Uint32Array(W * H); for (let i = 0; i < was.length; i += 1) if (pixels[i] !== was[i]) got.clouds[i] = pixels[i]; } return r; }; }
/* ---- the eye, found again from a picture alone: where must one stand for these suns (true places) to lie at these dots? (Gauss and Newton, six numbers and the angle of view, begun 7 in 100 wrong) */
function solve(places, dots, c0, focal0) {
  let R = [c0.r, c0.u, c0.f], t = c0.eye.map((v, n) => v + [0.05, -0.04, 0.03][n] * len(sub(c0.eye, sun))), focal = focal0 * 1.07, rms = 0;
  for (let it = 0; it < 25; it += 1) {
    const A = Array.from({ length: 7 }, () => new Float64Array(8)); let s = 0, m = 0;
    for (let n = 0; n < places.length; n += 1) { const d = sub(places[n], t), x = dot(d, R[0]), y = dot(d, R[1]), z = dot(d, R[2]); if (z <= 1) continue; const ex = W / 2 + (focal * x) / z - dots[n][0], ey = H / 2 - (focal * y) / z - dots[n][1]; const wt = 1 / (1 + (it < 8 ? (ex * ex + ey * ey) / 400 : (ex * ex + ey * ey) / 1)); s += wt * (ex * ex + ey * ey); m += wt;
      // turned by w (about the eye's own axes) and stepped by v: how the dot moves
      const P = [x, y, z], J = [[], []], rows = (dx, dy, dz) => [(focal * (dx - (x / z) * dz)) / z, (-focal * (dy - (y / z) * dz)) / z];
      for (const e of [[0, P[2], -P[1]], [-P[2], 0, P[0]], [P[1], -P[0], 0]]) { const [a, b] = rows(e[0], e[1], e[2]); J[0].push(a); J[1].push(b); }
      for (let k = 0; k < 3; k += 1) { const e = [0, 1, 2].map((a) => -R[a][k]); const [a, b] = rows(e[0], e[1], e[2]); J[0].push(a); J[1].push(b); }
      J[0].push(x / z); J[1].push(-y / z);
      for (const [j, e] of [[J[0], ex], [J[1], ey]]) for (let a = 0; a < 7; a += 1) { for (let b = 0; b < 7; b += 1) A[a][b] += wt * j[a] * j[b]; A[a][7] -= wt * j[a] * e; } }
    const scale = A.map((r, a) => Math.sqrt(r[a]) || 1); for (let a = 0; a < 7; a += 1) { for (let b = 0; b < 7; b += 1) A[a][b] /= scale[a] * scale[b]; A[a][7] /= scale[a]; A[a][a] += 1e-12; }
    for (let a = 0; a < 7; a += 1) { let p = a; for (let r = a + 1; r < 7; r += 1) if (Math.abs(A[r][a]) > Math.abs(A[p][a])) p = r; [A[a], A[p]] = [A[p], A[a]]; const s0 = A[a][a]; for (let b = a; b < 8; b += 1) A[a][b] /= s0; for (let r = 0; r < 7; r += 1) if (r !== a) { const k = A[r][a]; for (let b = a; b < 8; b += 1) A[r][b] -= k * A[a][b]; } }
    const v = A.map((r, a) => r[7] / scale[a]); rms = Math.sqrt(s / m);
    const w = v.slice(0, 3); R = R.map((_, a) => _); const [x, y, z] = R; const turn = [[1, w[2], -w[1]], [-w[2], 1, w[0]], [w[1], -w[0], 1]]; R = turn.map((r) => [0, 1, 2].map((k) => r[0] * x[k] + r[1] * y[k] + r[2] * z[k])); const f = unit(R[2]), r = unit(sub(R[0], f.map((q) => q * dot(R[0], f)))), u = sub(sub(R[1], f.map((q) => q * dot(R[1], f))), r.map((q) => q * dot(R[1], r))); R = [r, unit(u), f];
    t = t.map((q, k) => q + v[3 + k]); focal += v[6];
  }
  return { eye: t, focal, rms, r: R[0], u: R[1], f: R[2] };
}
/* ---- what a layer alone says: of `things` (true places), which are met in the later picture if they moved as if `a` times as far off */
const AS = [0.25, 0.35, 0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.17, 1.25, 1.33, 1.5, 1.7, 2, 3, 4, 1e9];
function farAs(things, from, then, focal, picture) {
  const use = things.filter((p) => { const a = see(from, focal, p), b = see(then, focal, p), d = Math.hypot(a[0] - b[0], a[1] - b[1]); return inside(a, 2) && inside(b, 8) && d >= 4 && d <= 90; }), on = (x, y) => (x >= 0 && y >= 0 && x < W && y < H && picture[Math.floor(y) * W + Math.floor(x)] !== 0 ? 1 : 0);
  if (use.length < 25) return { many: use.length };
  const rows = AS.map((a) => { let h = 0, c = 0; for (const p of use) { const e = from.eye, P = p.map((v, k) => e[k] + (v - e[k]) * a), s = see(then, focal, P); h += on(s[0], s[1]); c += (on(s[0] + 9, s[1] + 6) + on(s[0] - 7, s[1] + 8) + on(s[0] + 5, s[1] - 10) + on(s[0] - 9, s[1] - 7)) / 4; } return [a, h / use.length, c / use.length]; });
  const best = rows.reduce((m, r) => (r[1] - r[2] > m[1] - m[2] ? r : m)); return { many: use.length, as: best[0], met: best[1], chance: best[2], rows };
}
/* ---- a soft layer (clouds, the haze): how far a patch of it went, by laying one picture on the other */
const grey = (p) => { const L = new Float32Array(W * H); for (let i = 0; i < L.length; i += 1) { const v = p[i]; L[i] = v === 0 ? 0 : 0.3 * (v & 255) + 0.5 * ((v >>> 8) & 255) + 0.2 * ((v >>> 16) & 255); } return L; };
const soft = (L, r) => { let a = L; for (let pass = 0; pass < 2; pass += 1) { const b = new Float32Array(W * H), c = new Float32Array(W * H); for (let y = 0; y < H; y += 1) { let s = 0; for (let x = -r; x < W; x += 1) { if (x + r < W) s += a[y * W + x + r]; if (x - r - 1 >= 0) s -= a[y * W + x - r - 1]; if (x >= 0) b[y * W + x] = s; } } for (let x = 0; x < W; x += 1) { let s = 0; for (let y = -r; y < H; y += 1) { if (y + r < H) s += b[(y + r) * W + x]; if (y - r - 1 >= 0) s -= b[(y - r - 1) * W + x]; if (y >= 0) c[y * W + x] = s / (2 * r + 1) ** 2; } } a = c; } return a; };
/** Lays the patch round (x, y), `half` wide, grown by `by`, on the later picture at every step near by; the best one, to parts of a dot. */
function laid(A, B, x, y, half, by, gx, gy, reach) {
  const at = (L, u, v) => { const i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return NaN; const a = u - i, b = v - j, k = j * W + i; return (L[k] * (1 - a) + L[k + 1] * a) * (1 - b) + (L[k + W] * (1 - a) + L[k + W + 1] * a) * b; };
  const pts = []; const st = Math.max(1, Math.floor(half / 14)); for (let v = -half; v <= half; v += st) for (let u = -half; u <= half; u += st) { const p = at(A, x + u, y + v); if (!Number.isNaN(p)) pts.push([u * by, v * by, p]); } if (pts.length < 60) return null;
  const score = (sx, sy) => { let n = 0, a = 0, b = 0, aa = 0, bb = 0, ab = 0; for (const [u, v, p] of pts) { const q = at(B, x + sx + u, y + sy + v); if (Number.isNaN(q)) continue; n += 1; a += p; b += q; aa += p * p; bb += q * q; ab += p * q; } if (n < pts.length * 0.6) return -1; const d = Math.sqrt((aa - (a * a) / n) * (bb - (b * b) / n)); return d > 1e-6 ? (ab - (a * b) / n) / d : -1; };
  let best = [-2, 0, 0]; for (let sy = -reach; sy <= reach; sy += 1) for (let sx = -reach; sx <= reach; sx += 1) { const s = score(gx + sx, gy + sy); if (s > best[0]) best = [s, gx + sx, gy + sy]; } for (const st2 of [0.5, 0.25, 0.1]) for (let again = 0; again < 3; again += 1) { const [, x0, y0] = best; for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) { const s = score(x0 + i * st2, y0 + j * st2); if (s > best[0]) best = [s, x0 + i * st2, y0 + j * st2]; } }
  return { like: best[0], dx: best[1], dy: best[2] };
}
const median = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
/** Of pairs (should have gone, went): how many times the true step it went, along the true way; by least squares, and the middle distance from it. */
const ratio = (l) => { let a = 0, b = 0; for (const [tx, ty, gx, gy] of l) { a += tx * gx + ty * gy; b += tx * tx + ty * ty; } return { many: l.length, times: a / b, off: median(l.map(([tx, ty, gx, gy]) => Math.hypot(gx - tx, gy - ty))), should: median(l.map(([tx, ty]) => Math.hypot(tx, ty))) }; };
/* ---- the ride */
T.off(way(0, to), 150);
const MOMENTS = Array.from({ length: 12 }, (_, k) => 30 + 60 * k), rows = [], stepped = new Map(); let open = null, label = 0, straight = 0;
const start = (T.Wh.galaxyCameraOf(T.g)); const line = unit(sub(q3(start), sun));
for (let n = 0; n < N; n += 1) {
  const ly = way(n, to), at = MOMENTS.includes(n); T.hold(ly); T.step();
  if (at) { const s = T.Wh.galaxyCameraOf(T.g); shift = { x: s.x, y: s.y, z: s.z }; }
  want = at || (open !== null && (n === open.n + 1 || open.at.includes(n))); T.draw();
  const e = T.Wh.galaxyCameraOf(T.g), off = len(sub(q3(e), sun)); label = Math.max(label, Math.abs(off / (plant === 'label' ? ly * 1.02 : ly) - 1)); straight = Math.max(straight, len(sub(q3(e), sun.map((v, k) => v + line[k] * off))) / off);
  if (!want) continue;
  const fromWay = looksAt(sun.map((v, k) => v + line[k] * ly)), s = T.A.crowdSeen(), final = grey(T.pixels), suns = s.many > 0 ? Array.from({ length: s.many }, (_, i) => { const p = law.sunAt(tables, s.address[i]); return { p: [p.x, p.y, p.z], sx: s.x[i], sy: s.y[i], far: s.far[i], light: s.light[i], name: s.address[i] }; }) : [];
  if (rows.length === 0) { const r = looksAt(q3(e)); if (dot(r.r, [e.rx, e.ry, e.rz]) < 0) side = -1; }
  let cam = looksAt(sun.map((v, k) => v + line[k] * ly));
  // (The engine looks a hair beside the sun, 2 dots of 600, always the same: which way it looks is found from every other sun of this very picture; where it stands is the way's own light-years.)
  // (1) every drawn sun's dot beside where its true place asks it to be
  const some = suns.filter((_, i) => i % Math.ceil(suns.length / 3000) === 0), found = suns.length > 50 ? solve(some.map((a) => a.p), some.map((a) => [a.sx, a.sy]), cam, e.focal) : null, aimed = Math.acos(Math.min(1, dot(found.f, cam.f))) * 57.29578; cam = { eye: cam.eye, r: found.r, u: found.u, f: found.f };
  const gaps = suns.map((a) => { const b = see(cam, e.focal, a.p); return Math.hypot(a.sx - b[0], a.sy - b[1]); });
  const note = { n, ly, suns: suns.length, focal: e.focal, aimed, gap: [median(gaps), Math.max(...gaps)], eye: found && { off: len(sub(found.eye, sun)), from: len(sub(found.eye, fromWay.eye)), focal: found.focal, rms: found.rms } };
  const clouds = (globalThis.__clouds?.clouds ?? []).map((c) => ({ name: c.name, p: [c.x * LY, c.y * LY, c.z * LY], r: c.size * LY }));
  const here = { n, ly, cam, suns, by: new Map(suns.map((a) => [a.name, a])), clouds, pic: { ...got }, final, soft: { clouds: got.clouds && soft(grey(got.clouds), 2), full: got.full && soft(grey(got.full), 7) } };
  if (at) { open = { n, at: [5, 10, 20, 40].map((m) => n + m).filter((m) => m < N), from: here, row: { ...note, later: [] } }; rows.push(open.row); console.log(`MOMENT ${n} ${JSON.stringify(note)}`); continue; }
  const F = open.from, focal = e.focal;
  if (n === open.n + 1) {
    // (2) from one picture to the next: each sun's step beside the step its place demands
    const steps = []; for (const a of suns) { const b = F.by.get(a.name); if (b === undefined) continue; const t0 = see(F.cam, focal, a.p), t1 = see(cam, focal, a.p); steps.push([t1[0] - t0[0], t1[1] - t0[1], a.sx - b.sx, a.sy - b.sy, a.far]); }
    const bins = [300, 1000, 3000, 1e9].map((top, k, all) => { const l = steps.filter((v) => v[4] < top && v[4] >= (all[k - 1] ?? 0)); return [top, l.length, l.length ? median(l.map((v) => Math.hypot(v[0], v[1]))) : 0, l.length ? median(l.map((v) => Math.hypot(v[2], v[3]))) : 0, l.length ? Math.max(...l.map((v) => Math.hypot(v[0] - v[2], v[1] - v[3]))) : 0]; });
    Object.assign(open.row, { step: { ...ratio(steps), bins }, pace: (F.ly - ly) * 60 }); console.log(`STEP ${open.n} ${JSON.stringify(open.row.step)} ${open.row.pace.toFixed(1)} ly a second`); continue;
  }
  const m = n - open.n, row = { m, ly };
  row.crowd = farAs(F.suns.filter((a) => a.light > 0.25).map((a) => a.p), F.cam, cam, focal, got.crowd ?? new Uint32Array(W * H));
  if (F.pic.grains) { const g = F.pic.grainsOf, L = [], near = Math.max(5750, 0.4 * F.ly); for (let i = 0; i < Math.min(g.n, F.pic.view.count); i += 1) { const p = [g.x[i] * LY, g.y[i] * LY, g.z[i] * LY], a = see(F.cam, focal, p); if (!inside(a) || len(sub(p, F.cam.eye)) < near * 1.3 || F.pic.grains[Math.floor(a[1]) * W + Math.floor(a[0])] === 0) continue; L.push(p); } row.grains = farAs(L, F.cam, cam, focal, got.grains);
    // the haze: patches of it, beside the step of the grains that make it
    const H2 = []; for (let y = 50; y < H - 40; y += 45) for (let x = 45; x < W - 40; x += 50) { const t = L.filter((_, i) => i % 3 === 0).map((p) => [see(F.cam, focal, p), see(cam, focal, p)]).filter(([a]) => Math.abs(a[0] - x) < 32 && Math.abs(a[1] - y) < 32); if (t.length < 25) continue; const tx = median(t.map(([a, b]) => b[0] - a[0])), ty = median(t.map(([a, b]) => b[1] - a[1])), r = laid(F.soft.full, here.soft.full, x, y, 32, 1, Math.round(tx), Math.round(ty), 7); if (r !== null && r.like > 0.8 && Math.hypot(tx, ty) > 1) H2.push([tx, ty, r.dx, r.dy]); } if (H2.length > 3) row.haze = ratio(H2); }
  { const L = []; for (const c of F.clouds) { const a = see(F.cam, focal, c.p), b = see(cam, focal, c.p), r = (c.r * focal) / a[2]; if (!inside(a, 6) || !inside(b, 6) || r < 6 || a[2] < c.r * 2) continue; const half = Math.min(50, Math.max(7, Math.round(r * 0.9))), got2 = laid(F.soft.clouds, here.soft.clouds, a[0], a[1], half, a[2] / b[2], Math.round(b[0] - a[0]), Math.round(b[1] - a[1]), 9); if (got2 !== null && got2.like > 0.8) L.push([b[0] - a[0], b[1] - a[1], got2.dx, got2.dy, Math.round(a[2]), Math.round(a[0]), Math.round(a[1]), Math.round(r), got2.like]); } row.clouds = { ...ratio(L.filter((v) => Math.hypot(v[0], v[1]) >= 1)), each: L.slice(0, 12).map((v) => v.map((q) => Math.round(q * 10) / 10)) }; }
  // today's suns and the heart, in the whole picture: the brightest dot by where each should be, in both pictures
  const spot = (L, x, y, r) => { let b = [-1, 0, 0]; for (let j = Math.floor(y) - r; j <= Math.floor(y) + r; j += 1) for (let i = Math.floor(x) - r; i <= Math.floor(x) + r; i += 1) if (i >= 0 && j >= 0 && i < W && j < H) { const v = L[j * W + i] - 0.01 * Math.hypot(i + 0.5 - x, j + 0.5 - y); if (v > b[0]) b = [v, i + 0.5, j + 0.5]; } return b; };
  { const L = []; T.g.systems.forEach((v, k) => { if (k === T.who.sun) return; const o = T.g.sb.off, p = [(v.x + o[k * 3]) * LY, (v.y + o[k * 3 + 1]) * LY, (v.z + o[k * 3 + 2]) * LY], a = see(F.cam, focal, p), b = see(cam, focal, p); if (!inside(a, 5) || !inside(b, 5)) return; const p0 = spot(F.final, a[0], a[1], 1), p1 = spot(final, b[0], b[1], 4); if (p0[0] < 60 || Math.abs(p1[0] - p0[0]) > 40) return; const went = Math.hypot(b[0] - a[0], b[1] - a[1]); if (went >= 4) L.push([b[0] - a[0], b[1] - a[1], p1[1] - p0[1], p1[2] - p0[2]]); }); row.today = L.length >= 3 ? ratio(L) : { many: L.length };
    const hole = T.g.holes.find((v) => v.giant === true), p = [hole.x * LY, hole.y * LY, hole.z * LY], a = see(F.cam, focal, p), b = see(cam, focal, p), B0 = soft(F.final, 2), B1 = soft(final, 2), h0 = spot(B0, a[0], a[1], 8), h1 = spot(B1, b[0], b[1], 8); row.heart = { off: Math.round(len(sub(p, cam.eye))), should: [b[0] - a[0], b[1] - a[1]], went: [h1[1] - h0[1], h1[2] - h0[2]], at: [a[0], a[1]], found: [h0[1], h0[2]] }; }
  open.row.later.push(row); const say = (r) => (r === undefined ? '-' : r.as !== undefined ? `as if ${r.as > 1e8 ? 'endless' : r.as} (${(100 * r.met).toFixed(0)}% met, ${(100 * r.chance).toFixed(0)}% by chance, ${r.many})` : r.times !== undefined ? `went ${r.times.toFixed(3)} of its step (${r.many}; step ${r.should?.toFixed(1)}, off ${r.off?.toFixed(2)})` : `too few (${r.many})`);
  console.log(`LATER ${open.n}+${m}: crowd ${say(row.crowd)} | grains ${say(row.grains)} | haze ${say(row.haze)} | clouds ${say(row.clouds)} | today's suns ${say(row.today)} | heart should ${row.heart.should.map((v) => v.toFixed(1))} went ${row.heart.went.map((v) => v.toFixed(1))}`);
}
console.log(`LABEL: the light-years said and the eye's true way to the sun differ by at most ${(100 * label).toFixed(4)} in 100; the way is straight to ${(100 * straight).toFixed(5)} in 100`);
fs.writeFileSync(path.join(OUT, `measure-${which}${plant ? `-plant-${plant}` : ''}${process.argv.includes('--just') ? '-just' : ''}.json`), JSON.stringify(rows));
