// ONE VALLEY, made the quick way: make.cjs' own causes in make.cjs' own order, its long sums done by quick/sums.c. make.cjs says what is done and why; this says it again for speed, and law.cjs asks that the two make the
// same valley to the last bit. Whoever changes one changes the other.
const { sq, rnd, clamp, smooth, lerp, noise, line } = require('../num.cjs'), { ended, evenLevel, bedsOf, soften, pace, WIDE, WD, FINE } = require('../make.cjs'), CODE = require('./sums.wasm.cjs'), { HOME } = require('../worlds.cjs'), other = require('../other.cjs');
const HALF = 512, HD = 24, MID = 1280, MD = 2;
/** The sums, and room to put their numbers in: `at` where a row lies (for them), `a` the row itself (for us). Room is asked for in one go, for a row's own view goes stale when the room grows. */
function sums() {
  const bytes = Uint8Array.from(atob(CODE), (c) => c.charCodeAt(0)), X = new WebAssembly.Instance(new WebAssembly.Module(bytes), {}).exports, first = X.mark(); X.room(560e6); X.back(first);
  const row = (T) => (count) => { const at = X.room(count * T.BYTES_PER_ELEMENT); const a = new T(X.memory.buffer, at, count); a.fill(0); return { at, a }; }, was = X.memory.buffer.byteLength, K = { X, f32: row(Float32Array), f64: row(Float64Array), i32: row(Int32Array), u8: row(Uint8Array), here: () => X.mark(), back: (at) => { X.back(at); if (X.memory.buffer.byteLength !== was) throw new Error('more room was asked for than there is'); } };
  K.put = (A) => { const r = row(A.constructor)(A.length); r.a.set(A); return r; }; return K;
}
function make(seed = 1, say = () => {}, W = HOME) {
  if (W.struck) return ended(other.struck(seed, W, say), W);
  let was = performance.now();
  const took = {}, tick = (name) => { const now = performance.now(); took[name] = Math.round(now - was); say(`${name}: ${took[name]} ms`); was = now; };
  const rock = bedsOf(seed), K = sums(), X = K.X; X.knobs(W.cuts, W.stands);

  // 1. THE WIDE LAND.
  const span = WIDE * WD, n = WIDE, cell = WD, tx = rock.tx, ty = rock.ty, beds = K.put(Float64Array.from(rock.beds.flatMap((b) => [b.from, b.to, b.hard]))), count = rock.beds.length;
  const stoneNet = (N, x0, y0, c) => { const a = K.f64(N * N), b = K.f64(N * N); X.noises(a.at, N, x0, y0, c, 1900, seed + 71, 0, N); X.noises(b.at, N, x0, y0, c, 610, seed + 73, 0, N); return { told: (h, st, wide) => X.told(st ? st.at : 0, wide ? wide.at : 0, h.at, N, x0, y0, c, beds.at, count, tx, ty, a.at, b.at) }; };
  const flowNet = (N) => { const F = { N, order: K.i32(N * N), to: K.i32(N * N), full: K.f64(N * N), seen: K.u8(N * N), heap: K.f64((N * N + 2) * 2), open: K.u8(N * N), area: K.f64(N * N), soft: K.f64(N * N), steep: K.f64(N * N), stone: K.f32(N * N) }; F.table = K.f64(N * N); X.table(F.table.at, N); F.queue = K.i32(N * N); let known = false; const w = [0, 0, 0, 0].map(() => K.f32(N * N)), up = K.f32(N); F.run = (h) => { X.flood(h.at, F.full.at, F.order.at, F.to.at, F.seen.at, F.heap.at, F.open.at, N); known = true; }; F.again = (h) => { if (!known) return F.run(h); if (X.runoff(h.at, F.full.at, F.order.at, F.to.at, F.seen.at, F.queue.at, F.open.at, F.table.at, N) < 0) throw new Error('water runs in a ring'); return 0; }; F.gather = (c, into) => { F.area.a.fill(c * c); if (into) into(F.area.a); X.gather(F.order.at, F.to.at, F.area.at, N * N); }; F.creep = (h, times, rate, c = 0) => X.creep(h.at, F.stone.at, N, times, rate, c, w[0].at, w[1].at, w[2].at, w[3].at, up.at); return F; };
  const keepF = K.here(), F = null, FW = flowNet(n), hW = K.f32(n * n), netW = stoneNet(n, -span / 2, -span / 2, WD); void F; void keepF;
  {
    const from = K.here(), N = HALF, c = HD, F2 = flowNet(N), h = K.f32(N * N), lift = K.f32(N * N), t1 = K.f64(N * N), net = stoneNet(N, -span / 2, -span / 2, c);
    X.manies(t1.at, N, 0, 0, c, 2600, seed + 5, 5); for (let k = 0; k < N * N; k += 1) { const y = ((k / N) | 0) * c; h.a[k] = 12 + y * 0.004 + 14 * t1.a[k]; }
    X.manies(t1.at, N, 0, 0, c, 3400, seed + 9, 3); for (let k = 0; k < N * N; k += 1) { const y = ((k / N) | 0) * c; lift.a[k] = 38 * (1 + 0.75 * t1.a[k]) * smooth((y / span) * 6 + 0.15); }
    F2.open.a.fill(1, 0, N);
    for (let t = 0; t < 90; t += 1) { F2.again(h); F2.gather(c); net.told(h, F2.stone); F2.creep(h, 5, 0.16); X.soften(F2.soft.at, F2.steep.at, F2.area.at, F2.stone.at, N * N, 3e4 * W.sheds, 1.6, 0.6, 0.5); X.wear(F2.order.at, F2.to.at, F2.full.at, h.at, F2.area.at, N, c, 0.12, lift.at, F2.soft.at, F2.steep.at, 0, 0); }
    tick('the wide land, 24 m');
    const liftW = K.f32(n * n), t2 = K.f64(n * n); X.spread(h.at, N, hW.at, n); X.spread(lift.at, N, liftW.at, n); X.manies(t2.at, n, 0, 0, 1, 9, seed + 13, 3); for (let k = 0; k < n * n; k += 1) hW.a[k] += 3 * t2.a[k];
    FW.open.a.fill(1, 0, n);
    for (let t = 0; t < 9; t += 1) { FW.again(hW); FW.gather(WD); netW.told(hW, FW.stone); FW.creep(hW, 14, 0.16); X.soften(FW.soft.at, FW.steep.at, FW.area.at, FW.stone.at, n * n, 3e4 * W.sheds, 1.6, 0.62, 0.9); X.wear(FW.order.at, FW.to.at, FW.full.at, hW.at, FW.area.at, n, WD, 0.1, liftW.at, FW.soft.at, FW.steep.at, 0, 0); }
    K.back(from); void from;
  }
  if (globalThis.TEST) globalThis.TEST('wide', hW.a);
  let h = hW.a; const area = FW.area.a, Fx = { order: FW.order.a, to: FW.to.a };
  FW.run(hW); FW.gather(WD);
  tick('rock and its wearing down, 12 km');

  // 2. WHERE THE VALLEY IS. A river a few metres wide (the rain of 14 to 40 square km), sides that rise on both hands, a hard bed standing out of one of them, a stream coming in, slopes to the sun and from it.
  let best = null;
  for (let j = 170; j < n - 170; j += 1) for (let i = 170; i < n - 170; i += 1) {
    const k = j * n + i, a = area[k];
    if (a < 1.4e7 || a > 4e7) continue;
    let [up, dn] = [k, k];
    for (let s = 0; s < 60; s += 1) dn = Fx.to[dn];
    const way = [(dn % n) - i, ((dn / n) | 0) - j], long = Math.sqrt(way[0] * way[0] + way[1] * way[1]) || 1, side = [-way[1] / long, way[0] / long];
    const rise = [-1, 1].map((s) => { let top = 0; for (let d = 10; d < 70; d += 6) { const z = h[Math.round(j + side[1] * d * s) * n + Math.round(i + side[0] * d * s)] - h[k]; if (z > top) top = z; } return top; });
    let stream = 0;
    for (let b = -50; b <= 50; b += 5) for (let c = -50; c <= 50; c += 5) { const q = area[(j + b) * n + i + c]; if (q > 5e5 && q < 4e6) stream += 1; }
    const mark = Math.min(rise[0], 170) + Math.min(rise[1], 170) - Math.abs(rise[0] + rise[1] - 300) * 0.3 + (Math.abs(way[0]) / long) * 90 + Math.min(stream, 5) * 9 + (rnd(i, j, seed) * 4);
    if (best === null || mark > best.mark) best = { mark, i, j, k, up, a };
  }
  const [ox, oy] = [best.i * WD, best.j * WD]; // (The valley's middle; from here on every place is told from it.)
  tick('finding it');

  // 3. THE RIVERS' LINES, and the floors they have worn wide by wandering: every river of more than 6 square km, wider where its stone is soft.
  const inflow = new Int32Array(n * n).fill(-1);
  for (let o = 0; o < n * n; o += 1) { const k = Fx.order[o], t = Fx.to[k]; if (t !== k && (inflow[t] < 0 || area[k] > area[inflow[t]])) inflow[t] = k; }
  const riverOf = (mouth, least) => { const P = []; for (let k = mouth; k >= 0 && area[k] > least; k = inflow[k]) P.push([(k % n) * WD - ox, ((k / n) | 0) * WD - oy, area[k], h[k]]); return P.reverse(); };
  let foot = best.k; while (Fx.to[foot] !== foot) foot = Fx.to[foot];
  const main = pace(soften(riverOf(foot, 2.5e6), 14), 8);
  const others = [];
  for (let k = 0; k < n * n; k += 1) if (area[k] > 3e6 && inflow[Fx.to[k]] !== k && Fx.to[k] !== k) { const P = riverOf(k, 2.5e6); if (P.length > 12) others.push(pace(soften(P, 14), 8)); }
  for (const P of [main, ...others]) for (let m = P.length - 2; m >= 0; m -= 1) P[m][3] = Math.max(P[m][3], P[m + 1][3] + 0.002 * 8);
  for (let t = 0; t < 40; t += 1) for (let m = 1; m < main.length - 1; m += 1) main[m][3] = (main[m - 1][3] + main[m + 1][3]) / 2; // (A river evens out its fall.)
  const wideAt = (p) => { const s = clamp(rock.hard(p[0] + ox - span / 2, p[1] + oy - span / 2, p[3])); return Math.sqrt(p[2]) * 0.0165 * (1.25 - 0.45 * s) * (1 + 0.55 * noise(p[0] / 420, p[1] / 420, seed + 23)); };
  /** The floor: no higher than the river there and a little rise away from it. */
  const plane = (H, m, c, x0, y0, P, down) => { const from = K.here(), p = K.put(Float64Array.from(P.flatMap((v) => [v[0], v[1], v[3], wideAt(v)]))), low = K.f32(m * m); X.plane(H.at, m, c, x0, y0, p.at, P.length, down, low.at); K.back(from); };
  for (const P of [main, ...others]) plane(hW, n, WD, -ox, -oy, P, 0);
  if (W.frozen) other.trough(hW.a, n, WD, -ox, -oy, [main, ...others], W);
  for (let t = 0; t < 2; t += 1) { FW.again(hW); netW.told(hW, null, FW.soft); for (let k = 0; k < n * n; k += 1) FW.steep.a[k] = 0.62 + 0.8 * W.stands * FW.soft.a[k]; X.wear(FW.order.at, FW.to.at, FW.full.at, hW.at, FW.area.at, n, WD, 0, 0, 0, FW.steep.at, 0, 0); }
  tick('the rivers and their floors');

  // 4. THE VALLEY'S ROCK, 2 m a column: the same land, rougher, worn again where the small waters run; a hard bed stands as a face, soft stone lies back.
  const m = MID, x0 = -FINE / 2, midA = K.f32(m * m), mid = midA.a, FMx = flowNet(m), am = FMx.area.a, FM = { order: FMx.order.a, to: FMx.to.a, full: FMx.full.a }, edge = (k) => { const i = k % m, j = (k / m) | 0; return i === 0 || j === 0 || i === m - 1 || j === m - 1; };
  X.midland(midA.at, m, hW.at, n, x0, ox, oy, WD, MD, seed); const base = mid.slice(); for (let k = 0; k < m * m; k += 1) FMx.open.a[k] = edge(k) ? 1 : 0; const fixedM = K.put(FMx.open.a.slice()), netM = stoneNet(m, x0 + ox - span / 2, x0 + oy - span / 2, MD);
  const inWindow = (p) => Math.abs(p[0]) < FINE / 2 && Math.abs(p[1]) < FINE / 2;
  const reach = main.filter(inWindow);
  // (What the wide land's waters bring in over the hem.)
  const bring = new Map();
  for (let k = 0; k < n * n; k += 1) { const t = Fx.to[k]; const px = (k % n) * WD - ox, py = ((k / n) | 0) * WD - oy, qx = (t % n) * WD - ox, qy = ((t / n) | 0) * WD - oy; const H2 = FINE / 2 - 4; if (Math.max(Math.abs(px), Math.abs(py)) > H2 && Math.max(Math.abs(qx), Math.abs(qy)) <= H2) { const q = Math.round((qy - x0) / MD) * m + Math.round((qx - x0) / MD); bring.set(q, (bring.get(q) ?? 0) + area[k]); } }
  const brought = (a) => { for (const [q, v] of bring) a[q] += v; };
  for (let t = 0; t < 7; t += 1) { if (t < 6) FMx.again(midA); else FMx.run(midA); FMx.gather(MD, brought); netM.told(midA, FMx.stone); X.soften(FMx.soft.at, FMx.steep.at, FMx.area.at, FMx.stone.at, m * m, 5e3 * W.sheds, 2.2, 0, 0); X.wear(FMx.order.at, FMx.to.at, FMx.full.at, midA.at, FMx.area.at, m, MD, 0.06, 0, FMx.soft.at, 0, 1e9, fixedM.at); plane(midA, m, MD, x0, x0, reach, 3.2); FMx.creep(midA, 26, 0.045, MD); }
  for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1) { const k = j * m + i, rim = smooth((Math.min(i, j, m - 1 - i, m - 1 - j) - 4) / 60); mid[k] = lerp(base[k], mid[k], rim); }
  tick('the valley\'s own rock, 2 m');

  // 5. WHAT FALLS: a face steeper than its debris can lie sheds stones; they slide until they lie at their own angle (0.7: 35 degrees), a cone under the face.
  const looseA = K.f32(m * m), loose = looseA.a, steepOf = (H, k) => { const dx = (H[k + 1] - H[k - 1]) / (2 * MD), dy = (H[k + m] - H[k - m]) / (2 * MD); return Math.sqrt(dx * dx + dy * dy); };
  const face = new Uint8Array(m * m);
  for (let j = 2; j < m - 2; j += 1) for (let i = 2; i < m - 2; i += 1) { const k = j * m + i; if (steepOf(mid, k) > 1.05) face[k] = 1; }
  {
    for (let k = 0; k < m * m; k += 1) if (face[k]) loose[k] = 1.5 + 2.2 * rnd(k, seed, 41);
    for (let t = 0; t < 130; t += 1) X.falls(looseA.at, midA.at, FMx.order.at, m, MD, 1); // (A call each: the browser puts its quicker code in place only between two calls.)
  }
  tick('what falls from the faces');

  // 6. THE VALLEY, 1 m a column. R: the top of the rock; G: of the gravel on it; S: of the sand; Z: of the soil, the ground itself.
  const f = FINE, Mem = typeof SharedArrayBuffer !== 'undefined' && (typeof self === 'undefined' || self.crossOriginIsolated) ? SharedArrayBuffer : ArrayBuffer, share = (type, count) => new type(new Mem(count * type.BYTES_PER_ELEMENT)), out = (A) => { const s = share(A.a.constructor, A.a.length); s.set(A.a); return s; };
  const RA = K.f32(f * f), GA = K.f32(f * f), SA = K.f32(f * f), ZA = K.f32(f * f), wornA = K.u8(f * f), wetA = K.u8(f * f), sunA = K.u8(f * f), snowA = K.u8(f * f), [R, G, S, Z, worn, wet, sun, snow] = [RA, GA, SA, ZA, wornA, wetA, sunA, snowA].map((v) => v.a); for (const v of [worn, wet, sun, snow]) v.fill(0);
  X.fine(midA.at, looseA.at, m, RA.at, GA.at, SA.at, ZA.at, f);
  // THE RIVER WANDERS on the floor it has worn: it eats its outer bank and leaves gravel at the inner one; in flood it lays sand by its side and mud farther off.
  const levelA = K.f32(f * f), level = levelA.a, farA = K.f32(f * f), listA = K.i32(f * f), WIDEH = Math.max(3.6, Math.sqrt(best.a) * 0.00088); // (Half its width, bank to bank: by the root of its water.)
  let line0 = pace(reach.map((p) => p.slice()), 6);
  level.fill(-1e9); { const from = K.here(), p = K.put(Float64Array.from(line0.flatMap((v) => [v[0], v[1], v[3], wideAt(v)]))); X.levels(levelA.at, farA.at, f, x0, p.at, line0.length); K.back(from); } farA.a.fill(1e9);
  evenLevel(level, f);
  const HB = 1.35; // (How deep its bed is cut into the floor: from low water to the brim.)
  const inside = (i, j) => i > 1 && j > 1 && i < f - 2 && j < f - 2;
  // (First what older rivers left: gravel over the rock floor, then sand and mud, uneven.)
  X.olden(GA.at, SA.at, ZA.at, wornA.at, levelA.at, f, x0, seed); const bank = K.f64(6 * 4000);
  let P = line0.map((p) => ({ x: p[0], y: p[1] })), bends = [];
  const STEPS = 460;
  const measure = () => { // (How sharply it bends, felt some way downstream of where it does.)
    let felt = 0; bends = P.map((p, q) => { if (q === 0 || q === P.length - 1) return 0; const a = P[q - 1], b = P[q + 1], ux = p.x - a.x, uy = p.y - a.y, vx = b.x - p.x, vy = b.y - p.y, L = Math.sqrt((ux * ux + uy * uy) * (vx * vx + vy * vy)) || 1, c = (ux * vy - uy * vx) / L / 6; felt = felt * 0.82 + c * 0.18; return felt * 2.4 - c; });
  };
  const levelAt = (x, y) => level[clamp(Math.round(y - x0), 0, f - 1) * f + clamp(Math.round(x - x0), 0, f - 1)];
  let old = P.map((p) => ({ ...p })); // (where a cut-off arm was left)
  const arms = [];
  for (let t = 0; t < STEPS; t += 1) {
    measure();
    const Q = P.map((p, q) => {
      if (q < 6 || q > P.length - 7) return p;
      const a = P[q - 1], b = P[q + 1], L = Math.sqrt(sq(b.x - a.x) + sq(b.y - a.y)) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
      // (Turning left it moves right, and the other way about; a high or a rocky bank hardly gives.)
      const way = bends[q] > 0 ? -1 : 1, ex = p.x + nx * way * (WIDEH + 2), ey = p.y + ny * way * (WIDEH + 2), k = clamp(Math.round(ey - x0), 1, f - 2) * f + clamp(Math.round(ex - x0), 1, f - 2), lv = levelAt(p.x, p.y);
      const high = Z[k] - lv, stone = R[k] - lv, give = level[k] < -1e8 ? 0 : 1 / (1 + Math.max(0, high - 1.4) * 2.5 + Math.max(0, stone + 0.5) * 9), ends = smooth((Math.min(q, P.length - 1 - q) - 6) / 14);
      const go = clamp(-bends[q] * 17 * give * ends, -0.55, 0.55) + 0.04 * ends * noise(q / 9 + t * 0.02, t / 60, seed + 61);
      return { x: p.x + nx * go, y: p.y + ny * go };
    });
    P = pace(soften(Q.map((p) => [p.x, p.y]), t % 3 === 0 ? 1 : 0), 6).map((p) => ({ x: p[0], y: p[1] }));
    { const e = Q[Q.length - 1], l = P[P.length - 1]; if (sq(e.x - l.x) + sq(e.y - l.y) > 9) P.push({ ...e }); else P[P.length - 1] = { ...e }; }
    // (Where two bends meet the river takes the short way.)
    for (let a = 0; a < P.length; a += 1) for (let b = P.length - 1; b > a + 6; b -= 1) if (sq(P[a].x - P[b].x) + sq(P[a].y - P[b].y) < sq(WIDEH * 1.5)) { arms.push({ t, P: P.slice(a, b + 1) }); P.splice(a + 1, b - a - 1); break; }
    measure();
    // It cuts and lays down.
    const done = t === STEPS - 1;
    if (P.length > 4000) throw new Error('the river is too long');
    for (let q = 0; q < P.length; q += 1) { const p = P[q], o = q * 6; bank.a[o] = p.x; bank.a[o + 1] = p.y; if (q === 0 || q === P.length - 1) continue; const a = P[q - 1], b = P[q + 1], L = Math.sqrt(sq(b.x - a.x) + sq(b.y - a.y)) || 1; bank.a[o + 2] = (b.x - a.x) / L; bank.a[o + 3] = (b.y - a.y) / L; bank.a[o + 4] = clamp(-bends[q] * 34, -1, 1); bank.a[o + 5] = levelAt(p.x, p.y); }
    X.cut(RA.at, GA.at, SA.at, ZA.at, wornA.at, f, x0, WIDEH, bank.at + 48, P.length - 2, done ? 1 : 0);
    if (t % 6 === 5 && !done) X.floods(SA.at, ZA.at, wornA.at, levelA.at, farA.at, listA.at, f, x0, WIDEH, HB, bank.at, P.length, seed); // Floods, and what they leave.
  }
  // (Its banks as they stand now are cut to the hand's breadth when they are asked for (land.cjs): the columns under them get back the layers that lie just behind, or they would be missing where the edge runs through a column.)
  measure();
  {
    const old = [R, G, S, Z].map((A) => A.slice()), done = new Map();
    for (let q = 2; q < P.length - 2; q += 1) {
      const p = P[q], a = P[q - 1], b = P[q + 1], L = Math.sqrt(sq(b.x - a.x) + sq(b.y - a.y)) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L, turn = clamp(-bends[q] * 34, -1, 1), r = Math.ceil(WIDEH + 3), ci = Math.round(p.x - x0), cj = Math.round(p.y - x0);
      for (let j = cj - r; j <= cj + r; j += 1) for (let i = ci - r; i <= ci + r; i += 1) {
        if (!inside(i, j)) continue;
        const dx = x0 + i - p.x, dy = x0 + j - p.y, n = dx * nx + dy * ny, along = dy * nx - dx * ny, side = n > 0 ? 1 : -1, outer = turn < 0 ? -1 : 1, k = j * f + i, d = Math.abs(n);
        if (Math.abs(along) > 3.4 || d < WIDEH * 0.45 || d > WIDEH + 1.6 || (side !== outer && Math.abs(turn) > 0.25)) continue;
        if (done.has(k) && done.get(k) <= Math.abs(along)) continue;
        done.set(k, Math.abs(along)); const go = (WIDEH + 2.3 - d) * side, X = i + nx * go, Y = j + ny * go; [R, G, S, Z].forEach((A, m) => { A[k] = line(old[m], f, X, Y); }); worn[k] = 255;
      }
    }
  }
  tick('the river wandering, cutting and laying down');

  // 7. The river as it runs now: its line a metre a step, its bends, how deep, and how high its water stands. A shallow holds the pool above it up.
  measure();
  const reaches = [];
  {
    const bent = P.map((p, q) => [p.x, p.y, clamp(-bends[q] * 34, -1, 1), Math.max(levelAt(p.x, p.y), -1e8)]);
    for (let t = 0; t < 3; t += 1) for (let q = 1; q < bent.length - 1; q += 1) bent[q][2] = (bent[q - 1][2] + 2 * bent[q][2] + bent[q + 1][2]) / 4;
    for (let t = 0; t < 30; t += 1) for (let q = 1; q < bent.length - 1; q += 1) bent[q][3] = (bent[q - 1][3] + bent[q + 1][3]) / 2;
    const C = pace(bent, 1), bed = C.map((c, q) => { const pool = smooth((Math.abs(c[2]) - 0.12) / 0.6); return { ...{ x: c[0], y: c[1], turn: c[2] }, bed: c[3] - 0.26 - 1.35 * pool + 0.1 * noise(q / 17, 0.5, seed + 65) }; });
    let ws = bed[bed.length - 1].bed + 0.4;
    for (let q = bed.length - 1; q >= 0; q -= 1) { ws = Math.max(ws + 0.0004, bed[q].bed + 0.24); bed[q].ws = ws; }
    for (let t = 0; t < 4; t += 1) for (let q = 1; q < bed.length - 1; q += 1) bed[q].ws = (bed[q - 1].ws + 2 * bed[q].ws + bed[q + 1].ws) / 4;
    reaches.push({ name: 'river', half: WIDEH, P: bed.map((c, q) => ({ x: c.x, y: c.y, turn: c.turn, ws: c.ws, deep: Math.max(0.2, c.ws - c.bed), fall: q > 2 && q < bed.length - 3 ? clamp((bed[q - 3].ws - bed[q + 3].ws) / 6, 0, 0.2) : 0 })) });
  }
  // THE SIDE STREAMS: from where a gully of the valley's own holds water enough, down over the ground as it lies now, to the river.
  {
    const gA = K.f32(m * m), g = gA.a;
    for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1) g[j * m + i] = Z[Math.min(f - 1, j * 2) * f + Math.min(f - 1, i * 2)];
    const isRiver = new Uint8Array(m * m);
    for (const c of reaches[0].P) { const q = clamp(Math.round((c.y - x0) / 2), 0, m - 1) * m + clamp(Math.round((c.x - x0) / 2), 0, m - 1); g[q] = Math.min(g[q], c.ws - 0.6); isRiver[q] = 1; }
    for (let k = 0; k < m * m; k += 1) FMx.open.a[k] = isRiver[k] === 1 || edge(k) ? 1 : 0; FMx.run(gA); FMx.gather(MD, (a) => { for (const [q, v] of bring) if (v < 8e6) a[q] += v; });
    const tops = [], big = new Int32Array(m * m).fill(-1);
    for (let o = 0; o < m * m; o += 1) { const k = FM.order[o], t = FM.to[k]; if (t !== k && am[k] > 1.6e5 && (big[t] < 0 || am[k] > am[big[t]])) big[t] = k; }
    for (let k = 0; k < m * m; k += 1) if (isRiver[k] && big[k] >= 0 && !isRiver[big[k]]) tops.push(big[k]);
    tops.sort((a, b) => am[b] - am[a]);
    for (const top of tops.slice(0, 6)) {
      const Q = []; for (let k = top; k >= 0; k = big[k]) Q.push([x0 + (k % m) * 2, x0 + ((k / m) | 0) * 2, FM.full[k], am[k]]);
      if (Q.length < 40) continue;
      Q.reverse(); Q.push([x0 + (FM.to[top] % m) * 2, x0 + ((FM.to[top] / m) | 0) * 2, g[FM.to[top]] + 0.6, am[top]]);
      for (let t = 0; t < 12; t += 1) for (let q = 1; q < Q.length - 1; q += 1) for (let c = 0; c < 3; c += 1) Q[q][c] = (Q[q - 1][c] + 2 * Q[q][c] + Q[q + 1][c]) / 4;
      const half = clamp(Math.sqrt(Q[Q.length - 1][3]) * 0.0009, 0.35, 1.6), C = pace(Q, 1);
      let ws = C[C.length - 1][2];
      const W = C.map(() => 0); for (let q = C.length - 1; q >= 0; q -= 1) { ws = Math.max(ws + 0.0005, C[q][2] - 0.28 - half * 0.12); W[q] = q > C.length - 6 ? C[C.length - 1][2] : ws; }
      reaches.push({ name: 'stream', half, P: C.map((c, q) => ({ x: c[0], y: c[1], turn: 0.25 * noise(q / 11, half, seed + 67), ws: W[q], deep: 0.1 + half * 0.13 + 0.08 * noise(q / 5, half, seed + 68), fall: q > 2 && q < C.length - 3 ? clamp((W[q - 3] - W[q + 3]) / 6, 0, 0.6) : 0 })) });
    }
    // The other rivers of the wide land, and this one beyond its valley: their lines alone.
    const outer = (P, name) => { const C = pace(soften(P.map((p) => p.slice()), 6), 4); if (C.length > 20) reaches.push({ name, half: clamp(Math.sqrt(C[C.length >> 1][2]) * 0.00088, 1.5, 9), P: C.map((c, q) => ({ x: c[0] + (q > 8 && q < C.length - 9 ? 26 * noise(q / 22, 3.5, seed + 69) : 0), y: c[1] + (q > 8 && q < C.length - 9 ? 26 * noise(q / 22, 9.5, seed + 69) : 0), turn: 0, ws: c[3], deep: 0.7, fall: 0.01 })) }); };
    const first = main.findIndex(inWindow), last = main.length - 1 - main.slice().reverse().findIndex(inWindow);
    outer(main.slice(0, first + 1), 'above'); outer(main.slice(last), 'below');
    for (const P of others) if (!P.some(inWindow)) outer(P, 'other');
  }
  tick('the river as it is, and the streams');

  // 8. SOIL, where it can lie: thick in hollows and on gentle ground, none on faces; the older the ground the more. WET: by how much ground drains through a place and how flat it is, and how near the water it lies.
  {
    const gA = K.f32(m * m), g = gA.a, soil = K.f32(m * m), sunM = K.f32(m * m), wetM = K.f32(m * m), blur = K.f32(m * m), b = K.f32(m * m); for (const v of [soil, sunM, wetM]) v.a.fill(0);
    for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1) g[j * m + i] = Z[Math.min(f - 1, j * 2) * f + Math.min(f - 1, i * 2)];
    other.rills(am, g, m, R, G, S, Z, W); for (let j = 0; j < m; j += 1) for (let i = 0; i < m; i += 1) g[j * m + i] = Z[Math.min(f - 1, j * 2) * f + Math.min(f - 1, i * 2)];
    X.skinM(gA.at, blur.at, b.at, looseA.at, FMx.area.at, soil.at, sunM.at, wetM.at, m); X.skin(ZA.at, levelA.at, wornA.at, wetA.at, sunA.at, snowA.at, soil.at, sunM.at, wetM.at, blur.at, gA.at, f, m, x0, best.a > 0 ? line0[0][3] : 0, seed);
    // (A cut-off arm lies low and wet.)
    for (const a of arms) for (const p of a.P) for (let dj = -6; dj <= 6; dj += 1) for (let di = -6; di <= 6; di += 1) { const i = Math.round(p.x - x0) + di, j = Math.round(p.y - x0) + dj; if (inside(i, j) && di * di + dj * dj < 34) wet[j * f + i] = Math.max(wet[j * f + i], 215); }
  }
  tick('soil, wetness, sun');

  // 9. STONES THAT ROLLED: single great ones broken from the faces, down the steepest way until the ground is too flat to keep them going; the bigger the farther.
  const rolled = [];
  {
    const from = []; for (let k = 0; k < m * m; k += 1) if (face[k] && rnd(k, seed, 91) < 0.35) from.push(k);
    for (let q = 0; q < Math.min(5200, from.length); q += 1) {
      const k = from[Math.floor(rnd(q, seed, 92) * from.length)], a = rnd(q, seed, 93), size = (0.45 + 2.3 * a * a * a * a) * W.blocks;
      let x = x0 + (k % m) * 2 + rnd(q, seed, 94) * 2, y = x0 + ((k / m) | 0) * 2 + rnd(q, seed, 95) * 2, vx = 0, vy = 0;
      for (let t = 0; t < 600; t += 1) {
        const u = clamp((x - x0), 3, f - 4), v = clamp((y - x0), 3, f - 4), gx = (line(Z, f, u + 1.5, v) - line(Z, f, u - 1.5, v)) / 3, gy = (line(Z, f, u, v + 1.5) - line(Z, f, u, v - 1.5)) / 3;
        const drag = 0.5 / (0.6 + 0.4 * size) + 0.12 * rnd(q, t, 96);
        vx += -gx * 1.2 + (rnd(q, t, 97) - 0.5) * 0.35; vy += -gy * 1.2 + (rnd(q, t, 98) - 0.5) * 0.35;
        const V = Math.sqrt(vx * vx + vy * vy) || 1, W = clamp(V - drag, 0, 5); vx *= W / V; vy *= W / V; x += vx * 0.5; y += vy * 0.5;
        if (W === 0 && t > 3) break;
      }
      if (Math.abs(x) < FINE / 2 - 4 && Math.abs(y) < FINE / 2 - 4) rolled.push(x, y, size, q);
    }
  }
  tick('stones that rolled');

  // 10. THE WIDE LAND'S SKIN, by the same causes, coarser: how much soil, how wet, how much sun.
  const wide = { Z: share(Float32Array, n * n), soil: share(Uint8Array, n * n), wet: share(Uint8Array, n * n), sun: share(Uint8Array, n * n), snow: share(Uint8Array, n * n) };
  wide.Z.set(h);
  for (let j = 1; j < n - 1; j += 1) for (let i = 1; i < n - 1; i += 1) {
    const k = j * n + i, dx = (h[k + 1] - h[k - 1]) / (2 * WD), dy = (h[k + n] - h[k - n]) / (2 * WD), s = Math.sqrt(dx * dx + dy * dy), L = Math.sqrt(1 + s * s), su = clamp(((1 + dy * 1.15) / L) * 0.5);
    wide.soil[k] = Math.round(255 * clamp(1.3 - s / 0.8) * 0.6); wide.sun[k] = Math.round(255 * su); wide.wet[k] = Math.round(255 * clamp(clamp((Math.sqrt(area[k]) / (12 + 500 * s)) * 1.1) * 0.6 + 0.34 - (su - 0.42) * 1.15));
    wide.snow[k] = Math.round(100 * clamp((h[k] - line0[0][3] - 215) / 90 + (0.42 - su) * 2.2 - 1.1, 0, 1.5));
  }
  tick('the wide land\'s skin');
  // (Its greatest face, for the checks: where the most rock stands steep.)
  let front = [0, 0, 0]; for (let j = 200; j < m - 200; j += 10) for (let i = 200; i < m - 200; i += 10) { let s = 0; for (let b = -12; b <= 12; b += 3) for (let a = -12; a <= 12; a += 3) s += face[(j + b) * m + i + a]; if (s > front[0]) front = [s, x0 + i * 2, x0 + j * 2]; }
  const L = other.after({ face: [front[1], front[2]], seed, ox, oy, span, R: out(RA), G: out(GA), S: out(SA), Z: out(ZA), worn: out(wornA), wet: out(wetA), sun: out(sunA), snow: out(snowA), wide, reaches, rolled: Float64Array.from(rolled), arms: arms.length, took, water: best.a, floorZ: line0[line0.length >> 1][3], main }, W); tick('what came over it');
  return ended(L, W);
}
module.exports = { make };
