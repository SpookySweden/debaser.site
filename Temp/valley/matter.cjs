// ONE VALLEY: IT IS MATTER. A ditch dug from the river into the meadow. Columns a fifth of a metre each: firm ground as it lay (its layers are the valley's own), loose earth on it, water, and how wet the ground is.
// - What is dug out is not gone: it lies beside the ditch, as loose earth.   - A bank steeper than its earth can stand breaks and slides, wet earth sooner than dry.
// - Water goes from high to low between columns (Mei, Decaudin and Hu's "virtual pipes", the plain form), out of the river, whose level stays.   - Fast water carries loose earth along.   - From water the ground beside it gets wet, by and by.
// - Fast water makes mud of what it carries, which goes with it and settles where it stands.   - Grass goes down with the bank it stood on, and lies there as it fell.
// Two ways to ask for it: the ditch of the film ({ q, side, end }: from the river into the meadow), or a plot of 40 by 40 m anywhere ({ free: [x, y] }), dug by orders: { t, x, y, wide, deep, way }, each a spade's
// work of a second. The same orders give the same ground to everybody, so orders are all that need be told or kept.
// Steps of a fixed length, in a fixed order, only + - * / and the root: the same for everybody.
const { rnd, clamp, smooth, lerp, noise } = require('./num.cjs');
const H = 0.2, STEP = 0.025;
module.exports = function matter(land, { q = 0, side = 1, end = 0, free = null, orders = [] }, dry = '') { // (`dry`: banks that never get wet, to compare with.)
  const [NU, NV, U0] = free ? [200, 200, -20] : [190, 100, 1];
  if (free) { let near = 1e9; land.L.reaches[0].P.forEach((p, k) => { const d = (p.x - free[0]) * (p.x - free[0]) + (p.y - free[1]) * (p.y - free[1]); if (d < near && k > 2 && k < land.L.reaches[0].P.length - 3) { near = d; q = k; } }); }
  const r = land.L.reaches[0].P, a = r[q - 2], b = r[q + 2], l = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y)), nx = free ? 1 : (-(b.y - a.y) / l) * side, ny = free ? 0 : ((b.x - a.x) / l) * side, ox = free ? Math.round(free[0] / H) * H : r[q].x, oy = free ? Math.round(free[1] / H) * H : r[q].y, ws = r[q].ws, seed = land.seed, N = NU * NV;
  /** `u` metres from the river's middle into the meadow, `v` across. */
  const place = (u, v) => [ox + nx * u - ny * v, oy + ny * u + nx * v], V0 = (-NV * H) / 2;
  const Z0 = new Float64Array(N), firm = new Float64Array(N), loose = new Float64Array(N), water = new Float64Array(N), damp = new Float64Array(N), river = new Uint8Array(N), fu = new Float64Array(N), fv = new Float64Array(N), goal = new Float64Array(N).fill(1e9), mud = new Float64Array(N), turf = new Float64Array(N);
  const half = 0.95, mouth = land.L.reaches[0].half;
  for (let j = 0; j < NV; j += 1) for (let i = 0; i < NU; i += 1) {
    const k = j * NU + i, u = U0 + i * H, v = V0 + j * H, [x, y] = place(u, v), g = land.ground(x, y);
    Z0[k] = firm[k] = g.z; const deep = land.wetAt(x, y); if (deep > 0) { river[k] = 1; water[k] = Math.max(0, ws - g.z); }
    if (free) continue;
    // (The ditch as it is meant: a channel that bends a little, and a shallow pan at its end.)
    const mid = 0.9 * noise(u / 9, 0.5, seed + 901), d = Math.abs(v - mid - 0.12 * noise(u / 1.1, v > mid ? 3.5 : 7.5, seed + 902)), pan = Math.sqrt((u - end) * (u - end) * 0.7 + (v - mid) * (v - mid));
    let z = 1e9; if (u < end && d < half) z = ws - 0.8 + 0.07 * noise(u / 1.3, v / 0.7, seed + 903) + 0.004 * u; if (pan < 1.9) z = Math.min(z, ws - 0.5 + 0.14 * (pan / 1.9) * (pan / 1.9) * (pan / 1.9) + 0.06 * noise(u / 0.9, v / 0.9, seed + 904));
    goal[k] = u > 3 ? z : 1e9;
  }
  const heapAt = (i, j) => { const u = U0 + i * H, wide = Math.abs(u - end) < 3 ? 2.2 : 0, v = 2.7 + wide + 1.5 * rnd(i, j, seed + 905); return clamp(Math.round((v - V0) / H), 2, NV - 3) * NU + (U0 + i * H > mouth + 3 ? i : Math.round((mouth + 3 + 7 * rnd(i, j, seed + 908) - U0) / H)); }; // (Never into the river.)
  const S = { now: 0, version: 0, dugOut: 0, slid: 0 }, last = end + 2.8, START = 3, DIG = 28; // (It is dug from the meadow's end toward the river, in 28 seconds of the valley's; the river's bank goes last.)
  const spare = new Float64Array(N);
  function step(n) {
    const t = n * STEP, front = last - ((t - START) / DIG) * (last - 3);
    // THE SPADE, by order: a round hole goes down a second long; what comes out is thrown to the side it was told.
    if (free && n % 2 === 0) for (const o of orders) {
      if (t < o.t || t >= o.t + 1) continue; const ci = ((o.x - ox) * nx + (o.y - oy) * ny - U0) / H, cj = ((o.y - oy) * nx - (o.x - ox) * ny - V0) / H, R = o.wide / H, [wx, wy] = o.way;
      for (let j = Math.max(2, Math.floor(cj - R)); j <= Math.min(NV - 3, cj + R); j += 1) for (let i = Math.max(2, Math.floor(ci - R)); i <= Math.min(NU - 3, ci + R); i += 1) {
        const d = ((i - ci) * (i - ci) + (j - cj) * (j - cj)) / (R * R); if (d > 1) continue; const k = j * NU + i, take = (o.deep / 20) * (1 - d * d) * (0.8 + 0.4 * rnd(i, j, seed + 911)), m = Math.min(loose[k], take), far = (o.wide + 0.7 + 1.1 * rnd(i, j, seed + 909) + 0.5 * rnd(n, k, seed + 910)) / H, off = (rnd(k, n, seed + 912) - 0.5) * 2.4 * R;
        const a2 = clamp(Math.round(ci + wx * far - wy * off), 2, NU - 3), b2 = clamp(Math.round(cj + wy * far + wx * off), 2, NV - 3), h2 = b2 * NU + a2; loose[k] -= m; firm[k] -= take - m; loose[h2] += take; S.dugOut += take; turf[k] = 0;
      }
    }
    // ...and of the ditch: a column is taken down to its goal within a second or so of the front reaching it.
    if (!free && n % 2 === 0 && t > START) { const from = Math.max(0, Math.floor((front - U0) / H)), to = Math.min(NU - 1, from + 16); if (front > 2) for (let i = from; i <= to; i += 1) for (let j = 0; j < NV; j += 1) { const k = j * NU + i; if (goal[k] > 1e8) continue; const over = firm[k] + loose[k] - goal[k]; if (over <= 0) continue; const take = Math.min(over, 0.09); let m = Math.min(loose[k], take); loose[k] -= m; firm[k] -= take - m; loose[heapAt(i, j)] += take; S.dugOut += take; } }
    // THE BANKS.
    if (n % 2 === 0) for (let j = 1; j < NV - 1; j += 1) for (let i = 1; i < NU - 1; i += 1) {
      const k = j * NU + i, z = firm[k] + loose[k]; if (river[k] && loose[k] <= 0) continue;
      let [to, top] = [-1, 0]; for (const o of [1, -1, NU, -NU]) { const s = (z - firm[k + o] - loose[k + o]) / H; if (s > top) { top = s; to = k + o; } }
      if (to < 0) continue;
      const w = dry ? 0 : Math.max(damp[k], damp[to]) * (free ? 1 : smooth((ws + 0.8 - z) / 0.5)), ledge = 0.35 * noise(i / 6, j / 6, seed + 906);
      const holds = loose[k] > 0.01 ? lerp(0.78, 0.5, w) : lerp(5.6, 1.7, smooth((w - 0.25) / 0.5)) * (1 + ledge);
      if (top <= holds) continue;
      const untouched = firm[k] === Z0[k] && firm[to] === Z0[to] && loose[k] === 0 && loose[to] === 0; if (untouched) continue; // (What stood so before anybody came goes on standing.)
      const go = Math.min(((top - holds) * H) / 2, loose[k] > 0.01 ? loose[k] : 0.05) * 0.5, m = Math.min(loose[k], go); if (firm[k] > Z0[k] - 0.02 && loose[k] < 0.02) { turf[to] = 1; } else if (turf[k] > 0 && turf[to] < turf[k]) turf[to] = turf[k] * 0.98; loose[k] -= m; firm[k] -= go - m; loose[to] += go; S.slid += go - m;
    }
    // THE WATER.
    const G = 9.81, hold = 0.985;
    for (let j = 0; j < NV; j += 1) for (let i = 0; i < NU; i += 1) {
      const k = j * NU + i, s = firm[k] + loose[k] + water[k];
      if (i < NU - 1) { const p = k + 1, sp = firm[p] + loose[p] + water[p], d = Math.max(water[k], water[p]); fu[k] = d < 0.002 ? 0 : (fu[k] * hold + STEP * G * d * ((s - sp) / H)); }
      if (j < NV - 1) { const p = k + NU, sp = firm[p] + loose[p] + water[p], d = Math.max(water[k], water[p]); fv[k] = d < 0.002 ? 0 : (fv[k] * hold + STEP * G * d * ((s - sp) / H)); }
    }
    // (Nobody gives more than they have.)
    for (let j = 0; j < NV; j += 1) for (let i = 0; i < NU; i += 1) { const k = j * NU + i, out = Math.max(0, fu[k]) + Math.max(0, fv[k]) + (i > 0 ? Math.max(0, -fu[k - 1]) : 0) + (j > 0 ? Math.max(0, -fv[k - NU]) : 0); spare[k] = out > 0 ? Math.min(1, (water[k] * H) / (out * STEP)) : 1; }
    const D = STEP / H;
    for (let j = 0; j < NV; j += 1) for (let i = 0; i < NU; i += 1) { const k = j * NU + i; if (i < NU - 1) { const go = fu[k] * (fu[k] > 0 ? spare[k] : spare[k + 1]), p = go > 0 ? k : k + 1, to = go > 0 ? k + 1 : k, w = go > 0 ? go * D : -go * D, c = mud[p]; fu[k] = go; if (c > 0 || mud[to] > 0) mud[to] += (c - mud[to]) * Math.min(1, w / Math.max(0.01, water[to] + w)); water[k] -= go * D; water[k + 1] += go * D; } if (j < NV - 1) { const go = fv[k] * (fv[k] > 0 ? spare[k] : spare[k + NU]), p = go > 0 ? k : k + NU, to = go > 0 ? k + NU : k, w = go > 0 ? go * D : -go * D, c = mud[p]; fv[k] = go; if (c > 0 || mud[to] > 0) mud[to] += (c - mud[to]) * Math.min(1, w / Math.max(0.01, water[to] + w)); water[k] -= go * D; water[k + NU] += go * D; } }
    for (let k = 0; k < N; k += 1) { if (river[k]) { water[k] = Math.max(0, ws - firm[k] - loose[k]); mud[k] *= 0.97; } else if (water[k] < 0) water[k] = 0; if (mud[k] > 0) mud[k] = mud[k] < 0.004 ? 0 : mud[k] * 0.9994; }
    // (By the river the gravel under the meadow is full of water too: a hole deeper than that fills, slowly, though no ditch leads to it.)
    if (free && n % 4 === 0) for (let k = 0; k < N; k += 1) if (!river[k] && firm[k] < Z0[k] - 0.1) { const room = ws - 0.05 - firm[k] - loose[k] - water[k]; if (room > 0) water[k] += Math.min(room, 0.0012); }
    // (Fast water takes loose earth along, a column at a time, and lets it lie where it slows.)
    if (n % 2 === 0) for (let j = 1; j < NV - 1; j += 1) for (let i = 1; i < NU - 1; i += 1) {
      const k = j * NU + i; if (loose[k] < 0.001 || water[k] < 0.02) continue; const a1 = (fu[k] + fu[k - 1]) / 2, b1 = (fv[k] + fv[k - NU]) / 2, A = Math.abs(a1), B = Math.abs(b1), fast = Math.max(A, B) / Math.max(0.05, water[k]); if (fast < 0.18) continue;
      const to = A > B ? (a1 > 0 ? k + 1 : k - 1) : b1 > 0 ? k + NU : k - NU, go = Math.min(loose[k], 0.01 * (fast - 0.18)); loose[k] -= go; loose[to] += go; mud[k] = Math.min(1, mud[k] + go * 9 + 0.004); turf[k] *= 0.98;
    }
    // THE WET.
    if (n % 8 === 0) { for (let k = 0; k < N; k += 1) if (water[k] > 0.015 && !river[k]) damp[k] = Math.min(1, damp[k] + 0.2); for (let j = 1; j < NV - 1; j += 1) for (let i = 1; i < NU - 1; i += 1) { const k = j * NU + i; spare[k] = damp[k] + 0.11 * (damp[k - 1] + damp[k + 1] + damp[k - NU] + damp[k + NU] - 4 * damp[k]); } for (let j = 1; j < NV - 1; j += 1) for (let i = 1; i < NU - 1; i += 1) damp[j * NU + i] = spare[j * NU + i]; }
  }
  const till = (t) => { const to = Math.floor(t / STEP + 1e-6); if (to < S.now) throw new Error('time only goes on'); if (to === S.now) return; for (; S.now < to; S.now += 1) step(S.now); S.version += 1; };
  // ---- Asked at any place.
  const Q = { k: 0, a: 0, b: 0, c: 0, d: 0 };
  function inIt(x, y) { const X = x - ox, Y = y - oy, i = (X * nx + Y * ny - U0) / H, j = (Y * nx - X * ny - V0) / H; if (!(i >= 1 && j >= 1 && i < NU - 2 && j < NV - 2)) return false; const I = i | 0, J = j | 0, u = i - I, v = j - J; Q.k = J * NU + I; Q.a = (1 - u) * (1 - v); Q.b = u * (1 - v); Q.c = (1 - u) * v; Q.d = u * v; return true; }
  const read = (A) => A[Q.k] * Q.a + A[Q.k + 1] * Q.b + A[Q.k + NU] * Q.c + A[Q.k + NU + 1] * Q.d;
  const wetNow = (k) => (water[k] > 0.012 ? 1 : 0); void wetNow;
  const moved = (k) => loose[k] > 0.002 || firm[k] !== Z0[k];
  const has = (x, y) => inIt(x, y) && (moved(Q.k) || moved(Q.k + 1) || moved(Q.k + NU) || moved(Q.k + NU + 1));
  const me = {
    place, till, has, middle: (u) => 0.9 * noise(u / 9, 0.5, seed + 901), box: [[0, V0], [0, -V0], [U0 + NU * H, V0], [U0 + NU * H, -V0]].map(([u, v]) => place(u, v)).reduce((m, p) => [Math.min(m[0], p[0]), Math.min(m[1], p[1]), Math.max(m[2], p[0]), Math.max(m[3], p[1])], [1e9, 1e9, -1e9, -1e9]),
    get version() { return S.version; },
    ground(x, y, o) { const { k, a, b, c, d } = Q; land.M.dug = null; land.ground(x, y, o); land.M.dug = me; Object.assign(Q, { k, a, b, c, d }); const gone = read(Z0) - read(firm), more = read(loose); o.z += more - gone; if (gone > 0) o.cut += gone; return o; },
    matter(x, y, o) { const { k, a, b, c, d } = Q; land.M.dug = null; land.matter(x, y, o); land.M.dug = me; Object.assign(Q, { k, a, b, c, d }); o.loose = read(loose); return o; },
    depth: (x, y) => (inIt(x, y) ? Math.max(0, read(Z0) - read(firm) - read(loose)) : 0),
    /** Whether grass that has come down with its bank lies there (0 to 1), and how much mud the water has. */
    turf: (x, y) => (inIt(x, y) ? read(turf) : 0), mud: (x, y) => (inIt(x, y) ? read(mud) : 0), orders,
    /** All that changes, as plain rows, and taken over from such: whoever only looks need not work it out again. */
    give: () => ({ firm: Float32Array.from(firm), loose: Float32Array.from(loose), water: Float32Array.from(water), damp: Float32Array.from(damp), mud: Float32Array.from(mud), turf: Float32Array.from(turf), fu: Float32Array.from(fu), fv: Float32Array.from(fv) }),
    take(s) { for (let k = 0; k < N; k += 1) { firm[k] = s.firm[k] === Math.fround(Z0[k]) ? Z0[k] : s.firm[k]; loose[k] = s.loose[k]; damp[k] = s.damp[k]; turf[k] = s.turf[k]; water[k] = s.water[k]; mud[k] = s.mud[k]; } S.version += 1; },
    /** How wet: what lies within reach of the water, and lower than it can creep up. */
    damp(x, y, z) { if (!inIt(x, y)) return 0; const m = read(damp); return m < 0.05 ? 0 : smooth((m - 0.1) / 0.3) * (free ? 1 : smooth((ws + 1.25 + 0.2 * noise(x / 0.6, y / 0.6, seed + 907) - z) / 0.35)); },
    /** The water's face: a square for each column that has water at one of its corners. */
    face(put, fill) {
      const W = NU + 1, top = new Float64Array(W * (NV + 1)).fill(NaN);
      for (let j = 1; j < NV; j += 1) for (let i = 1; i < NU; i += 1) { let [s, n] = [0, 0]; for (const k of [j * NU + i, j * NU + i - 1, (j - 1) * NU + i, (j - 1) * NU + i - 1]) if (water[k] > 0.012) { s += firm[k] + loose[k] + water[k]; n += 1; } if (n > 0) top[j * W + i] = s / n; }
      for (let j = 1; j < NV - 1; j += 1) for (let i = 1; i < NU - 1; i += 1) {
        const k = j * NU + i; if (river[k]) continue; const c = [j * W + i, j * W + i + 1, (j + 1) * W + i, (j + 1) * W + i + 1], any = c.map((n) => top[n]).filter((v) => v === v); if (any.length < 1 || (water[k] <= 0.012 && any.length < 2)) continue;
        const flat = any.reduce((s, v) => s + v, 0) / any.length, fall = clamp((Math.abs(fu[k]) + Math.abs(fv[k])) / Math.max(0.05, water[k]) * 0.006, 0.001, 0.0115);
        const at = (n, o) => { const I = c[n] % W, J = (c[n] / W) | 0, u = U0 + (I - 0.5) * H, v = V0 + (J - 0.5) * H, [x, y] = place(u, v), z = top[c[n]]; return put(x, y, z === z ? z : flat, o, u, v, fall, water[k], mud[k]); };
        if (at(0, 0) && at(1, 6) && at(2, 12)) fill(); if (at(3, 0)) fill();
      }
    },
    /** For the check: the earth (cubic metres over the first ground), water beyond the river, the steepest bank, how many columns are wet. */
    sums() { let [earth, wet, steep, dark] = [0, 0, 0, 0]; for (let k = 0; k < N; k += 1) { earth += firm[k] + loose[k] - Z0[k]; if (!river[k]) wet += water[k]; if (damp[k] > 0.25) dark += 1; if (goal[k] < 1e8) for (const o of [1, NU]) steep = Math.max(steep, Math.abs(firm[k] + loose[k] - firm[k + o] - loose[k + o]) / H); } return { earth: earth * H * H, moved: S.dugOut * H * H, slid: S.slid * H * H, water: wet * H * H, steep, dark: dark * H * H }; },
    state: () => [firm, loose, water, damp], U0, V0, NU, NV, ox, oy,
    bytes: () => { let n = 0; for (let k = 0; k < N; k += 1) if (moved(k)) n += 1; return n; },
  };
  return me;
};
