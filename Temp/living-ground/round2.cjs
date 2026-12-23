// (Made by make2.cjs out of round.cjs.) THE SECOND CHAIN: the same land at far less work. Three finenesses; rain solved to its end and not rained out; water that
// leaves by the true fall and not by the net's eight ways; a flood without a heap; a narrower margin.
// A WHOLE ROUND WORLD, grown only where one looks. Four finenesses: WORLD (once, coarse, all of it), then REGION, COUNTRY and VALLEY pieces, each begun from its
// parent's land, given the water that its parent says runs in over its rim, sharpened by a few rounds of the same causes, and blended with its neighbours over
// a narrow band. A piece reads its parent, its place and the world's seed, and nothing else: so it comes out the same whoever asks, and in whatever order.
const G = require('./grid.cjs');
const C = require('./causes.cjs');
const L = require('./life.cjs');
const { smooth, clamp, blur, flow, tidy, rivers } = G;

/** The world's coarse net, a face's side; a piece's samples, its margin; how much of the margin is blended. */
const { flood, solve, settleMean, beds } = require('./steady.cjs');
/** What is tried (the settings a run asks for): margin, solves, lift left to the finer pieces, how many old rounds a solve is worth, how wide the land is let down. */
const TRY = { pad: 32, solves: 2, left: 0.35, worth: 9, wide: 6, ...(process.env.V ? JSON.parse(process.env.V) : {}) };
const WN = 96, CORE = 128, PAD = TRY.pad, N = CORE + 2 * PAD, BAND = 10;
/** Pieces along a face's side at each fineness (0 is the whole world's net). */
const ACROSS = [1, 4, 16];
const NAMES = ['WORLD', 'REGION', 'COUNTRY'];
const ROUNDS = [8, TRY.solves, TRY.solves];
/** How much of the long rain one solve is worth (rounds of the old one), and how much of the lift the finer pieces have. */
const WORTH = [6, TRY.worth, TRY.worth], LEFT = TRY.left;
/** The samples the causes' numbers were found at (radians). */
const FINE = 2.35e-4;
const SPACING = [2 / WN, ...ACROSS.slice(1).map((t) => 2 / t / CORE)];
const RAIN = { cut: 0.42, least: 260, lean: 0.0105, creep: 0.35, sea: 0 };
const LIFT = 0.0125;

/** `T` the site's own terrain code (loaded), `w` one of its worlds. */
function makeRound(T, w) {
  const V = new Float64Array(3);
  // Each face's outward, right and up, from the site's own way of laying a cube round a ball.
  const FACE = Array.from({ length: 6 }, (_, f) => { const at = (a, b) => { T.facePoint(f, a, b, V); return [V[0], V[1], V[2]]; }; const n = at(0, 0); const u = at(1, 0).map((x, i) => x * Math.SQRT2 - n[i]), v = at(0, 1).map((x, i) => x * Math.SQRT2 - n[i]); return { n, u, v }; });
  const point = (f, a, b) => { const { n, u, v } = FACE[f]; const x = n[0] + a * u[0] + b * v[0], y = n[1] + a * u[1] + b * v[1], z = n[2] + a * u[2] + b * v[2]; const l = Math.sqrt(x * x + y * y + z * z); return [x / l, y / l, z / l]; };
  /** Where a place lies on a face's own plane, though it be past that face's edge. */
  const on = (f, q) => { const { n, u, v } = FACE[f]; const d = q[0] * n[0] + q[1] * n[1] + q[2] * n[2]; return [(q[0] * u[0] + q[1] * u[1] + q[2] * u[2]) / d, (q[0] * v[0] + q[1] * v[1] + q[2] * v[2]) / d]; };
  const faceOf = (q) => { T.faceOf(q[0], q[1], q[2]); return [T.FA[0], T.FA[1], T.FA[2]]; };
  const lattice = (x) => clamp(Math.floor(x), 0, WN - 1);

  /* ---- 0. the whole world, coarse */
  const cells = 6 * WN * WN;
  const world = (() => {
    const at = new Float64Array(cells * 3), nbr = new Int32Array(cells * 8), far = new Float32Array(cells * 8), size = new Float32Array(cells);
    for (let f = 0; f < 6; f += 1) for (let j = 0; j < WN; j += 1) for (let i = 0; i < WN; i += 1) { const c = (f * WN + j) * WN + i; const a = ((i + 0.5) / WN) * 2 - 1, b = ((j + 0.5) / WN) * 2 - 1; at.set(point(f, a, b), c * 3); const m = 1 + a * a + b * b; size[c] = 1 / (m * Math.sqrt(m)); }
    for (let f = 0; f < 6; f += 1) for (let j = 0; j < WN; j += 1) for (let i = 0; i < WN; i += 1) {
      const c = (f * WN + j) * WN + i;
      for (let d = 0; d < 8; d += 1) { const q = point(f, ((i + G.DX[d] + 0.5) / WN) * 2 - 1, ((j + G.DY[d] + 0.5) / WN) * 2 - 1); const [g, a, b] = faceOf(q); const k = (g * WN + lattice(((b + 1) / 2) * WN)) * WN + lattice(((a + 1) / 2) * WN); nbr[c * 8 + d] = k === c ? -1 : k; far[c * 8 + d] = k === c ? 1 : Math.sqrt((at[c * 3] - at[k * 3]) ** 2 + (at[c * 3 + 1] - at[k * 3 + 1]) ** 2 + (at[c * 3 + 2] - at[k * 3 + 2]) ** 2) / SPACING[0]; }
    }
    const own = new Float32Array(cells), wet = new Float32Array(cells);
    for (let c = 0; c < cells; c += 1) { own[c] = T.sample(w, at[c * 3], at[c * 3 + 1], at[c * 3 + 2], 0.03, false); T.climateAt(w, at[c * 3], at[c * 3 + 1], at[c * 3 + 2], 0); wet[c] = T.CLIMATE[1]; }
    const h = Float32Array.from(own);
    const lift = own.map((v) => LIFT * clamp(v / 0.36, 0.12, 2));
    const dx = SPACING[0] / FINE;
    let f = null;
    const go = () => {
      const filled = new Float32Array(cells), rec = new Int32Array(cells).fill(-1), order = [], done = new Uint8Array(cells), place = new Int32Array(cells), area = new Float64Array(cells);
      // (Lowest first, by a heap; as grid.cjs flow, on a net that goes all the way round.)
      const heap = []; const push = (c) => { let k = heap.length; heap.push(c); while (k > 0) { const p = (k - 1) >> 1; if (filled[heap[p]] <= filled[c]) break; heap[k] = heap[p]; k = p; } heap[k] = c; };
      const pop = () => { const top = heap[0], c = heap.pop(); if (heap.length > 0) { let k = 0; for (;;) { let m = 2 * k + 1; if (m >= heap.length) break; if (m + 1 < heap.length && filled[heap[m + 1]] < filled[heap[m]]) m += 1; if (filled[heap[m]] >= filled[c]) break; heap[k] = heap[m]; k = m; } heap[k] = c; } return top; };
      for (let c = 0; c < cells; c += 1) if (h[c] <= 0) { done[c] = 1; filled[c] = h[c]; push(c); }
      while (heap.length > 0) { const c = pop(); place[c] = order.length; order.push(c); for (let d = 0; d < 8; d += 1) { const k = nbr[c * 8 + d]; if (k < 0 || done[k]) continue; done[k] = 1; rec[k] = c; filled[k] = Math.max(h[k], filled[c] + 1e-6); push(k); } }
      for (const c of order) { if (rec[c] < 0 || h[c] < filled[c]) continue; let best = 0; for (let d = 0; d < 8; d += 1) { const k = nbr[c * 8 + d]; if (k < 0 || place[k] >= place[c]) continue; const s = ((filled[c] - filled[k]) / far[c * 8 + d]) * (1 + 0.35 * (G.hash(c, d, 3) - 0.5)); if (s > best) { best = s; rec[c] = k; } } }
      for (let c = 0; c < cells; c += 1) area[c] = size[c] * (0.08 + wet[c]);
      for (let k = order.length - 1; k >= 0; k -= 1) { const c = order[k]; if (rec[c] >= 0) area[rec[c]] += area[c]; }
      return { filled, rec, order, area };
    };
    for (let r = 0; r < ROUNDS[0]; r += 1) {
      f = go();
      for (const c of f.order) { const k = f.rec[c]; if (k < 0) continue; const F = WORTH[0] * RAIN.cut * Math.sqrt(Math.max(0, f.area[c] * dx * dx - RAIN.least)) / dx; h[c] = (Math.max(h[c], Math.min(f.filled[c], h[c] + 0.02)) + WORTH[0] * lift[c] + F * h[k]) / (1 + F); }
      const was = Float32Array.from(h);
      for (let c = 0; c < cells; c += 1) { if (h[c] <= 0) continue; let s = 0, n = 0; for (let d = 0; d < 8; d += 2) { const k = nbr[c * 8 + d]; if (k >= 0) { s += was[k]; n += 1; } } h[c] += 0.12 * (s / n - was[c]); }
    }
    f = go();
    // How far a place stands over its water, and whether water is near: what the finer pieces take at their rims.
    const up = new Float32Array(cells), to = new Float32Array(cells);
    for (const c of f.order) { to[c] = f.rec[c] < 0 || f.area[c] > 5 ? h[c] : to[f.rec[c]]; up[c] = Math.max(0, h[c] - to[c]); }
    // (Its water in radians of ground squared, times rain: a measure that means the same at every fineness.)
    return { h, own, wet, up, lift, at, rec: f.rec, area: f.area.map((v) => v * SPACING[0] * SPACING[0]), order: f.order, size };
  })();
  /** The coarse net read smoothly at a place. */
  const four = [0, 0, 0, 0], share = [0, 0, 0, 0];
  function seekWorld(q) {
    const [f, a, b] = faceOf(q);
    const u = ((a + 1) / 2) * WN - 0.5, v = ((b + 1) / 2) * WN - 0.5, i = Math.floor(u), j = Math.floor(v);
    for (let k = 0; k < 4; k += 1) {
      const x = i + (k & 1), y = j + (k >> 1);
      let c;
      if (x >= 0 && y >= 0 && x < WN && y < WN) c = (f * WN + y) * WN + x;
      else { const [g, p, r] = faceOf(point(f, ((x + 0.5) / WN) * 2 - 1, ((y + 0.5) / WN) * 2 - 1)); c = (g * WN + lattice(((r + 1) / 2) * WN)) * WN + lattice(((p + 1) / 2) * WN); }
      four[k] = c; share[k] = (k & 1 ? u - i : 1 - u + i) * (k >> 1 ? v - j : 1 - v + j);
    }
  }
  const worldAt = (g, q) => { seekWorld(q); return g[four[0]] * share[0] + g[four[1]] * share[1] + g[four[2]] * share[2] + g[four[3]] * share[3]; };
  const cellAt = (q) => { const [f, a, b] = faceOf(q); return (f * WN + lattice(((b + 1) / 2) * WN)) * WN + lattice(((a + 1) / 2) * WN); };

  /* ---- 1 to 3. pieces */
  const kept = new Map();
  const parts = {};
  let mark = 0n;
  const lap = (name) => { const t = process.hrtime.bigint(); if (name !== null) parts[name] = (parts[name] ?? 0) + Number(t - mark) / 1e6; mark = t; };
  let made = 0, spent = 0;
  const pieceOf = (l, q) => { const [f, a, b] = faceOf(q); const t = ACROSS[l]; return piece(l, f, Math.min(t - 1, Math.floor(((a + 1) / 2) * t)), Math.min(t - 1, Math.floor(((b + 1) / 2) * t))); };
  /** Where a place lies in a piece (samples). */
  const inPiece = (p, q) => { const [a, b] = on(p.f, q); return [((a - p.a0) / p.side) * CORE + PAD, ((b - p.b0) / p.side) * CORE + PAD]; };
  /** The pieces that have a say at a place, and how much: one, but near a joint two, at a corner four. */
  function sayAt(l, q) {
    const p = pieceOf(l, q);
    const [x, y] = inPiece(p, q);
    const out = [[p, x, y, 1]];
    const step = p.side * 0.02;
    const [a, b] = on(p.f, q);
    const dx = x < PAD + BAND ? -1 : x > N - PAD - BAND ? 1 : 0, dy = y < PAD + BAND ? -1 : y > N - PAD - BAND ? 1 : 0;
    if (dx === 0 && dy === 0) return out;
    const inX = dx === 0 ? 1 : smooth(-BAND, BAND, dx < 0 ? x - PAD : N - PAD - x), inY = dy === 0 ? 1 : smooth(-BAND, BAND, dy < 0 ? y - PAD : N - PAD - y);
    out[0][3] = inX * inY;
    const ask = (mx, my, k) => { if (k <= 0) return; const to = point(p.f, mx === 0 ? a : mx < 0 ? p.a0 - step : p.a0 + p.side + step, my === 0 ? b : my < 0 ? p.b0 - step : p.b0 + p.side + step); const o = pieceOf(l, to); if (o === p) { out[0][3] += k; return; } const [ox, oy] = inPiece(o, q); if (ox < 0 || oy < 0 || ox > N - 1 || oy > N - 1) { out[0][3] += k; return; } out.push([o, ox, oy, k]); };
    if (dx !== 0) ask(dx, 0, (1 - inX) * inY);
    if (dy !== 0) ask(0, dy, inX * (1 - inY));
    if (dx !== 0 && dy !== 0) ask(dx, dy, (1 - inX) * (1 - inY));
    return out;
  }
  const mixed = (say, name) => { let s = 0; for (const [p, x, y, k] of say) s += k * G.read(p[name], N, x, y); return s; };

  function piece(l, f, i, j) {
    const key = ((l * 6 + f) * 64 + i) * 64 + j;
    const had = kept.get(key);
    if (had !== undefined) return had;
    const t0 = process.hrtime.bigint(); const before = spent;
    const side = 2 / ACROSS[l], a0 = -1 + i * side, b0 = -1 + j * side, s = SPACING[l], dx = s / FINE;
    const p = { l, f, i, j, a0, b0, side };
    const Q = new Float64Array(N * N * 3);
    const h = new Float32Array(N * N), wet = new Float32Array(N * N), heat0 = new Float32Array(N * N), lift = new Float32Array(N * N), upP = new Float32Array(N * N);
    const mid = 1 + (a0 + side / 2) ** 2 + (b0 + side / 2) ** 2, unit = 1 / Math.sqrt(mid * Math.sqrt(mid));
    // (Where no joint of the parent's is near, its samples lie in straight rows under ours: read so, without asking who has a say.)
    const over = l === 1 ? null : pieceOf(l - 1, point(f, a0 + side / 2, b0 + side / 2));
    const rowAt = (v, o) => ((v - o) / (2 / ACROSS[l - 1])) * CORE + PAD;
    if (l > 1) for (const [u, v] of [[-PAD, -PAD], [CORE + PAD - 1, -PAD], [-PAD, CORE + PAD - 1], [CORE + PAD - 1, CORE + PAD - 1]]) sayAt(l - 1, point(f, a0 + (u / CORE) * side, b0 + (v / CORE) * side));
    lap(null);
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
      const c = y * N + x; const q = point(f, a0 + ((x - PAD) / CORE) * side, b0 + ((y - PAD) / CORE) * side);
      Q[c * 3] = q[0]; Q[c * 3 + 1] = q[1]; Q[c * 3 + 2] = q[2];
      if (l === 1) { seekWorld(q); let a = 0, b = 0; for (let k = 0; k < 4; k += 1) { a += world.h[four[k]] * share[k]; b += world.up[four[k]] * share[k]; } h[c] = a; upP[c] = b; }
      else {
        const u = rowAt(a0 + ((x - PAD) / CORE) * side, over.a0), v = rowAt(b0 + ((y - PAD) / CORE) * side, over.b0);
        if (u > PAD + BAND && v > PAD + BAND && u < N - PAD - BAND && v < N - PAD - BAND) { h[c] = G.read(over.h, N, u, v); upP[c] = G.read(over.up, N, u, v); continue; }
        const say = sayAt(l - 1, q); h[c] = mixed(say, 'h'); upP[c] = mixed(say, 'up'); }
    }
    lap('parent');
    // Warmth and rain change slowly: asked for every eighth sample.
    const E = 8, M = Math.ceil((N - 1) / E) + 1, ca = new Float32Array(M * M), cb = new Float32Array(M * M), cl = new Float32Array(M * M);
    for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const q = point(f, a0 + ((x * E - PAD) / CORE) * side, b0 + ((y * E - PAD) / CORE) * side); T.climateAt(w, q[0], q[1], q[2], 0); ca[y * M + x] = T.CLIMATE[0]; cb[y * M + x] = T.CLIMATE[1]; cl[y * M + x] = worldAt(world.lift, q); }
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const c = y * N + x; heat0[c] = G.read(ca, M, x / E, y / E); wet[c] = 0.08 + G.read(cb, M, x / E, y / E); lift[c] = LEFT * G.read(cl, M, x / E, y / E); }
    lap('climate');
    let g = blur(h, N, 2, 1);
    // What the coarser land could not show: near the sea the world's own bays, elsewhere a little roughness, both fixed to the place.
    // (Enough to turn water on an even slope: that is what makes twigs and not scratches.)
    const rough = [0, 0.0055, 0.0075][l] * Math.sqrt(dx);
    const parentLand = Float32Array.from(g);
    // (Asked for at every second sample and read smoothly between: its waves are seven samples long.)
    const H = N / 2 + 1, half = new Float32Array(H * H);
    for (let v = 0; v < H; v += 1) for (let u = 0; u < H; u += 1) {
      const c = Math.min(N - 1, v * 2) * N + Math.min(N - 1, u * 2); const x = Q[c * 3], y = Q[c * 3 + 1], z = Q[c * 3 + 2];
      half[v * H + u] = Math.abs(g[c]) < 0.03 + 0.02 * l ? T.sample(w, x, y, z, s, false) - T.sample(w, x, y, z, SPACING[l - 1], false) : rough * T.snoise(w.hillNoise, x / (s * 7), y / (s * 7), z / (s * 7));
    }
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) g[y * N + x] += G.read(half, H, x / 2, y / 2);
    lap('roughness');
    // Every sample's own number, the same in every piece of this face that holds it.
    const id = new Int32Array(N * N); for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) id[y * N + x] = Math.imul(i * CORE + x + 4096, 73856093) ^ Math.imul(j * CORE + y + 4096, 19349663) ^ (f * 7 + l);
    // The water that comes in: where the parent's rivers cross the rim inward, each once, at the lowest sample of the crossing.
    const rs = s * unit, cellRad = rs * rs;
    const inflow = new Float32Array(N * N), outlet = new Uint8Array(N * N);
    for (let k = 0; k < N; k += 1) for (const c of [k, (N - 1) * N + k, k * N, k * N + N - 1]) outlet[c] = 1;
    const doors = new Map();
    const inner = (x, y) => Math.min(x, y, N - 1 - x, N - 1 - y);
    for (let k = 1; k < N - 1; k += 1) for (const [x, y] of [[k, 1], [k, N - 2], [1, k], [N - 2, k]]) {
      const c = y * N + x; const q = [Q[c * 3], Q[c * 3 + 1], Q[c * 3 + 2]];
      let name, amount, next;
      if (l === 1) { const v = cellAt(q); name = v; amount = world.area[v]; let o = v; for (let m = 0; m < 2 && world.rec[o] >= 0; m += 1) o = world.rec[o]; next = world.at.subarray(o * 3, o * 3 + 3); if (world.h[v] <= 0) continue; }
      else { const o = pieceOf(l - 1, q); const [ox, oy] = inPiece(o, q); const v = Math.round(oy) * N + Math.round(ox); name = `${o.f}:${o.i}:${o.j}:${v}`; amount = o.area[v]; let e = v; for (let m = 0; m < 4 && o.rec[e] >= 0; m += 1) e = o.rec[e]; next = point(o.f, o.a0 + (((e % N) - PAD) / CORE) * o.side, o.b0 + ((((e / N) | 0) - PAD) / CORE) * o.side); if (o.h[v] <= 0) continue; }
      if (amount < 40 * cellRad) continue;
      const [nx, ny] = inPiece(p, next);
      if (inner(nx, ny) <= inner(x, y) + 0.5) continue;
      const door = doors.get(name);
      if (door === undefined || g[c] < g[door.c]) doors.set(name, { c, amount });
    }
    // (Two samples of one river side by side at the rim are one door: the greater.)
    const list = [...doors.values()].sort((a, b) => b.amount - a.amount || a.c - b.c), open = [];
    for (const d of list) { const x = d.c % N, y = (d.c / N) | 0; if (open.some((o) => Math.max(Math.abs(o.x - x), Math.abs(o.y - y)) < 7)) continue; open.push({ x, y, c: d.c, amount: d.amount }); inflow[d.c] = d.amount / cellRad; for (let b = -3; b <= 3; b += 1) for (let a = -3; a <= 3; a += 1) { const e = clamp(y + b, 0, N - 1) * N + clamp(x + a, 0, N - 1); outlet[e] = 0; } }
    lap('doors');
    beds(g, N, p, l, { world, pieceOf, inPiece, point, CORE, PAD });
    let fl = null;
    for (let k = 0; k < ROUNDS[l]; k += 1) { fl = flood(g, N, { outlet, inflow, rain: wet, id, salt: 3 }); solve(g, N, fl, { lift, dx, worth: WORTH[l], ...RAIN }); }
    settleMean(g, parentLand, N, fl, TRY.wide);
    lap('rain');
    // Life.
    // (The way the water ran in the last solve is the way it runs: not looked for again.)
    const least = ([0, 7, 2.5][l] * 1300) / dx / dx, stream = Math.max(6, (390 / dx / dx) * (l === 1 ? 3 : 1));
    const up = new Float32Array(N * N), to = new Float32Array(N * N), away = new Float32Array(N * N), fed = new Float32Array(N * N);
    for (const c of fl.order) {
      const r = fl.rec[c];
      const isStream = g[c] <= 0 || fl.area[c] >= stream;
      if (isStream) { to[c] = Math.max(0, g[c]); away[c] = 0; fed[c] = g[c] <= 0 ? 1 : smooth(0.1, 0.32, wet[c] + (fl.area[c] > least * 20 ? 0.25 : 0)); }
      else if (r < 0) { to[c] = g[c] - upP[c]; away[c] = 60; fed[c] = 0; } // (The rim is no water unless the parent says so.)
      else { to[c] = to[r]; away[c] = away[r] + 1; fed[c] = fed[r]; }
      up[c] = Math.max(0, g[c] - to[c]);
    }
    const slope = new Float32Array(N * N);
    const calm = blur(g, N, 1, 1);
    for (let y = 1; y < N - 1; y += 1) for (let x = 1; x < N - 1; x += 1) { const c = y * N + x; const ax = (calm[c + 1] - calm[c - 1]) / 2, ay = (calm[c + N] - calm[c - N]) / 2; slope[c] = Math.sqrt(ax * ax + ay * ay) / dx; }
    const heat = new Float32Array(N * N); for (let c = 0; c < N * N; c += 1) heat[c] = heat0[c] - 32 * Math.max(0, calm[c]);
    const reach = 24 / Math.sqrt(dx) + 2;
    const near = blur(away.map((d, c) => smooth(reach, reach * 0.3, d) * fed[c]), N, 2, 1);
    lap('water');
    const life = L.settle(N, { heat, rain: wet.map((v) => clamp((v - 0.08) * 1.25, 0, 1)), up: blur(up, N, 1, 1), slope: blur(slope, N, 1, 1), h: g, rounds: 3, dx, near, ox: i * CORE, oy: j * CORE });
    lap('contest');
    const cover = new Uint8Array(N * N);
    for (let c = 0; c < N * N; c += 1) cover[c] = g[c] <= 0 ? 0 : heat[c] < -4 && slope[c] < 0.02 ? 7 : life.kind[c] === 0 ? (slope[c] > 0.009 ? 9 : 0) : life.kind[c];
    tidy(cover, N, 24);
    lap('tidy');
    const r = rivers(fl, N, { least, width: 0.75, classes: [1, 8], most: 2.6, until: g.map((v) => (v <= 0 ? 1 : 0)), smoothBy: 4, ox: i * CORE, oy: j * CORE, bend: 2.2 });
    const area = new Float64Array(N * N); for (let c = 0; c < N * N; c += 1) area[c] = fl.area[c] * cellRad;
    Object.assign(p, { h: g, soft: blur(g, N, 1, 2), up, area, rec: fl.rec, slope: blur(slope.map((v) => v / FINE), N, 2, 2), cover, line: r.fields[0], great: r.fields[1], open: open.length, rad: rs });
    lap('lines and keeping');
    kept.set(key, p);
    made += 1;
    // (Its own time, without the parents it had to ask for.)
    p.ms = Number(process.hrtime.bigint() - t0) / 1e6 - (spent - before); spent += p.ms;
    return p;
  }
  return { w, world, parts, piece, pieceOf, inPiece, sayAt, mixed, worldAt, cellAt, point, on, faceOf, kept, count: () => made, SPACING, NAMES, ACROSS, N, PAD, CORE, BAND, FINE };
}
module.exports = { makeRound: makeRound };
