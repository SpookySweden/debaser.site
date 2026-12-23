// LIVING GROUND: the tools every cause shares. A piece of land is N x N samples; a length is in samples of the FINEST grid (`dx` says how many of them
// one step of a coarser grid is), a height in the world's own heights (1 is about its tallest peak). Same seed, same land: no Math.random anywhere.
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hash = (a, b, c) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440670441); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/** Sixty-four ways to lean, rounded to a millionth: no browser's own last digit of a sine or cosine is in the land. */
const LEAN = Float64Array.from({ length: 128 }, (_, i) => Math.round((i & 1 ? Math.sin : Math.cos)(((i >> 1) / 64) * 6.283185307) * 1e6) / 1e6);
const lean = (a, b, s) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(s | 0, 1440670441); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 26) << 1; };
/** Smooth noise, -1 to 1. */
function noise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  const k0 = lean(i, j, s), k1 = lean(i + 1, j, s), k2 = lean(i, j + 1, s), k3 = lean(i + 1, j + 1, s);
  const a = LEAN[k0] * u + LEAN[k0 + 1] * v, b = LEAN[k1] * (u - 1) + LEAN[k1 + 1] * v, c = LEAN[k2] * u + LEAN[k2 + 1] * (v - 1), d = LEAN[k3] * (u - 1) + LEAN[k3 + 1] * (v - 1);
  u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10);
  return ((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v) * 1.5;
}
const fbm = (x, y, s, oct = 4, fall = 0.5) => { let sum = 0, amp = 1, all = 0; for (let o = 0; o < oct; o += 1) { sum += amp * noise(x, y, s + o * 17); all += amp; amp *= fall; x = x * 2.03 + 5.1; y = y * 2.03 - 3.7; } return sum / all; };
/** 0 at `a`, 1 at `b`, whichever of them is the greater. */
const smooth = (a, b, x) => { const v = (x - a) / (b - a); const t = v <= 0 ? 0 : v >= 1 ? 1 : v; return t * t * (3 - 2 * t); };
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/** Box blur, `passes` times (three is near enough a bell), edges held. */
function blur(src, N, r, passes = 2) {
  let a = Float32Array.from(src), b = new Float32Array(N * N);
  r = Math.max(1, Math.round(r));
  const k = 1 / (2 * r + 1);
  for (let p = 0; p < passes; p += 1) {
    for (let y = 0; y < N; y += 1) { const o = y * N; let s = a[o] * r; for (let x = 0; x < r; x += 1) s += a[o + Math.min(N - 1, x)]; for (let x = 0; x < N; x += 1) { s += a[o + Math.min(N - 1, x + r)]; b[o + x] = s * k; s -= a[o + Math.max(0, x - r)]; } }
    for (let x = 0; x < N; x += 1) { let s = b[x] * r; for (let y = 0; y < r; y += 1) s += b[Math.min(N - 1, y) * N + x]; for (let y = 0; y < N; y += 1) { s += b[Math.min(N - 1, y + r) * N + x]; a[y * N + x] = s * k; s -= b[Math.max(0, y - r) * N + x]; } }
  }
  return a;
}
function read(g, N, x, y) {
  x = clamp(x, 0, N - 1.001); y = clamp(y, 0, N - 1.001);
  const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * N + i;
  return (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + N] * (1 - u) + g[k + N + 1] * u) * v;
}
const resize = (g, N, M) => { const out = new Float32Array(M * M); const f = (N - 1) / (M - 1); for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) out[y * M + x] = read(g, N, x * f, y * f); return out; };

const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1], DD = [1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2];
/**
 * WHERE WATER GOES: from every outlet (the sea, the piece's rim, or `outlet` of your own) uphill, lowest first, so no hollow keeps it (Barnes's priority
 * flood). `filled` the water's own surface, `rec` the cell each drains to (-1 an outlet), `order` lowest first, `area` how much land drains through.
 */
function flow(h, N, { outlet = null, sea = -Infinity, rain = null, wander = 0.35, salt = 1, inflow = null, id = null } = {}) {
  const n = N * N;
  const filled = new Float32Array(n), rec = new Int32Array(n).fill(-1), order = new Int32Array(n), done = new Uint8Array(n), area = new Float32Array(n);
  const heap = new Int32Array(n + 1), key = new Float32Array(n + 1);
  let size = 0;
  const push = (i, k) => { let c = size; size += 1; while (c > 0) { const p = (c - 1) >> 1; if (key[p] <= k) break; heap[c] = heap[p]; key[c] = key[p]; c = p; } heap[c] = i; key[c] = k; };
  const pop = () => { const top = heap[0]; size -= 1; const i = heap[size], k = key[size]; let c = 0; for (;;) { let m = 2 * c + 1; if (m >= size) break; if (m + 1 < size && key[m + 1] < key[m]) m += 1; if (key[m] >= k) break; heap[c] = heap[m]; key[c] = key[m]; c = m; } heap[c] = i; key[c] = k; return top; };
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) {
    const i = y * N + x;
    const out = h[i] <= sea || (outlet === null ? x === 0 || y === 0 || x === N - 1 || y === N - 1 : outlet[i] > 0);
    if (out) { done[i] = 1; filled[i] = h[i]; push(i, h[i]); }
  }
  let at = 0;
  while (size > 0) {
    const i = pop();
    order[at] = i; at += 1;
    const x = i % N, y = (i - x) / N;
    for (let d = 0; d < 8; d += 1) {
      const a = x + DX[d], b = y + DY[d];
      if (a < 0 || b < 0 || a >= N || b >= N) continue;
      const j = b * N + a;
      if (done[j]) continue;
      done[j] = 1; rec[j] = i;
      filled[j] = h[j] > filled[i] ? h[j] : filled[i] + 1e-6;
      push(j, filled[j]);
    }
  }
  const place = new Int32Array(n);
  for (let k = 0; k < at; k += 1) place[order[k]] = k;
  // (The steepest way down, each cell a little of its own mind: no rivers in straight rows.)
  for (let k = 0; k < at; k += 1) {
    const i = order[k];
    if (rec[i] < 0) continue;
    if (h[i] < filled[i]) continue;
    const x = i % N, y = (i - x) / N;
    let best = 0;
    for (let d = 0; d < 8; d += 1) {
      const a = x + DX[d], b = y + DY[d];
      if (a < 0 || b < 0 || a >= N || b >= N) continue;
      const j = b * N + a;
      if (place[j] >= k) continue;
      const s = ((filled[i] - filled[j]) / DD[d]) * (1 + wander * (hash(id === null ? i : id[i], d, salt) - 0.5));
      if (s > best) { best = s; rec[i] = j; }
    }
  }
  for (let i = 0; i < n; i += 1) area[i] = (rain === null ? 1 : rain[i]) + (inflow === null ? 0 : inflow[i]);
  for (let k = at - 1; k >= 0; k -= 1) { const i = order[k]; if (rec[i] >= 0) area[rec[i]] += area[i]; }
  return { filled, rec, order: order.subarray(0, at), area };
}
const stepOf = (i, j, N) => ((i % N) !== (j % N) && ((i / N) | 0) !== ((j / N) | 0) ? Math.SQRT2 : 1);

/** Pieces of a map smaller than `least` cells take what lies round them: no crumb is ever laid on the land. */
function tidy(map, N, least) {
  const seen = new Int32Array(N * N).fill(-1), stack = new Int32Array(N * N);
  for (let s = 0; s < N * N; s += 1) {
    if (seen[s] >= 0) continue;
    const v = map[s];
    let top = 0, n = 0; stack[top++] = s; seen[s] = s;
    const mine = []; const round = new Map();
    while (top > 0) {
      const i = stack[--top]; n += 1; if (n <= least) mine.push(i);
      const x = i % N, y = (i / N) | 0;
      for (let d = 0; d < 8; d += 2) { const a = x + DX[d], b = y + DY[d]; if (a < 0 || b < 0 || a >= N || b >= N) continue; const j = b * N + a; if (map[j] !== v) { if (n <= least) round.set(map[j], (round.get(map[j]) ?? 0) + 1); } else if (seen[j] < 0) { seen[j] = s; stack[top++] = j; } }
    }
    if (n < least && round.size > 0) { const to = [...round].sort((p, q) => q[1] - p[1])[0][0]; for (const i of mine) map[i] = to; }
  }
  return map;
}

/**
 * LINES (rivers, cracks): a field that says how far inside the line a place is, in samples (+ its half width at the middle, falling by one a sample
 * outside), kept for `classes` sizes of line, so that seen from far only the great ones are drawn, each never thinner than the eye can hold.
 */
const REACH = 15;
function lineFields(N, count) { return Array.from({ length: count }, () => new Float32Array(N * N).fill(-REACH)); }
/** Lays a smooth line of points [x, y, half width] into the fields of every class up to `rank`. */
function layLine(fields, N, pts, rank) {
  for (let p = 0; p + 1 < pts.length || p === 0; p += 1) {
    const [x0, y0, w0] = pts[p], [x1, y1, w1] = pts[Math.min(pts.length - 1, p + 1)];
    const lx = x1 - x0, ly = y1 - y0, ll = lx * lx + ly * ly || 1e-9;
    const R = Math.max(w0, w1) + REACH;
    const a0 = Math.max(0, Math.floor(Math.min(x0, x1) - R)), a1 = Math.min(N - 1, Math.ceil(Math.max(x0, x1) + R));
    const b0 = Math.max(0, Math.floor(Math.min(y0, y1) - R)), b1 = Math.min(N - 1, Math.ceil(Math.max(y0, y1) + R));
    for (let y = b0; y <= b1; y += 1) for (let x = a0; x <= a1; x += 1) {
      const t = clamp(((x - x0) * lx + (y - y0) * ly) / ll, 0, 1);
      const ex = x - x0 - lx * t, ey = y - y0 - ly * t;
      const v = w0 + (w1 - w0) * t - Math.sqrt(ex * ex + ey * ey);
      const i = y * N + x;
      for (let k = 0; k <= rank && k < fields.length; k += 1) if (v > fields[k][i]) fields[k][i] = v;
    }
  }
}
/** Every river of a flow whose land is over `least`: from its spring to where it joins or ends, smoothed, as wide as its water asks. */
function rivers(f, N, { least, width, classes = [1, 4, 16, 64], most = 6, until = null, power = 0.4, smoothBy = 5, ox = 0, oy = 0, bend = 3 }) {
  const { rec, area, order } = f;
  const fed = new Uint8Array(N * N), used = new Uint8Array(N * N);
  for (const i of order) if (rec[i] >= 0 && area[i] >= least) fed[rec[i]] = 1;
  const fields = lineFields(N, classes.length);
  const springs = Array.from(order).filter((i) => area[i] >= least && !fed[i] && !(until !== null && until[i])).sort((a, b) => a - b);
  // (The longest first, so that a small one ends on a great one and not the other way.)
  const paths = [];
  const len = new Float32Array(N * N);
  for (const i of order) len[i] = rec[i] < 0 ? 0 : len[rec[i]] + 1;
  springs.sort((a, b) => len[b] - len[a]);
  for (const s of springs) {
    const run = [];
    let i = s, over = 0;
    for (;;) {
      run.push(i);
      if (used[i]) { over += 1; if (over > 7) break; }
      used[i] = 1;
      if (rec[i] < 0 || (until !== null && until[i])) break;
      i = rec[i];
    }
    if (run.length < 10) continue;
    paths.push(run);
  }
  for (const run of paths) {
    const pts = run.map((i) => [i % N, (i / N) | 0, Math.min(most, width * (area[i] / least) ** power)]);
    // (No jump in width where another joins.)
    const calm = pts.map((_, n) => { let x = 0, y = 0, w = 0, c = 0; const r = Math.min(smoothBy, n, pts.length - 1 - n); for (let m = -r; m <= r; m += 1) { const p = pts[n + m]; x += p[0]; y += p[1]; w += p[2]; c += 1; } const e = smooth(0, 14, Math.min(n, pts.length - 1 - n)) * bend; return [x / c + e * fbm((x / c + ox) / 21, (y / c + oy) / 21, 201, 2), y / c + e * fbm((x / c + ox) / 21, (y / c + oy) / 21, 202, 2), w / c]; });
    // (A spring is a point: the line grows out of nothing, it does not begin with a square end.)
    for (let n = 0; n < Math.min(12, calm.length); n += 1) calm[n][2] = -3 + (calm[n][2] + 3) * ((n + 1) / 12);
    const thin = calm.filter((_, n) => n % 3 === 0 || n === calm.length - 1);
    // Laid in pieces, each by its own size.
    let from = 0;
    const rankOf = (n) => { const a = area[run[Math.min(run.length - 1, n * 3)]] / least; let k = 0; while (k + 1 < classes.length && a >= classes[k + 1]) k += 1; return k; };
    for (let n = 1; n < thin.length; n += 1) if (n === thin.length - 1 || rankOf(n) !== rankOf(from)) { layLine(fields, N, thin.slice(from, n + 1), rankOf(from)); from = n; }
  }
  return { fields, paths };
}
/** The value under which `share` of the land lies (over the cells where `of` says so): cover is dealt by how much the place can feed, not by a height. */
function under(g, share, of = null) { const v = []; for (let i = 0; i < g.length; i += 7) if (of === null || of(i)) v.push(g[i]); v.sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.max(0, Math.floor(share * v.length)))]; }
module.exports = { under, rng, hash, noise, fbm, smooth, clamp, blur, read, resize, flow, stepOf, tidy, lineFields, layLine, rivers, REACH, DX, DY, DD };
