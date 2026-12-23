// RAIN SOLVED TO ITS END. The long rain's law is (h + lift + F x the height it drains to) / (1 + F), a round at a time. Taken many rounds at once it is the same
// law with lift and F as many times greater, and goes straight to where the rain would have ended: each place stands over the one it drains to by what lift and
// water allow. A few of these, each with the water's way looked for anew, carve what dozens of rounds did.
const G = require('./grid.cjs');
const { DX, DY, DD, hash, blur } = G;
/**
 * WHERE WATER GOES, without a heap: places wait in rows by height, two thousand rows from lowest to highest, first come first served in each. Then each place's
 * way: down the true fall between two neighbours, one of the two by a number fixed to the place, as often as the fall leans to it (Fairfield and Leymarie 1991).
 */
let ROW = null, NEXT = null;
const ROWS = 2048;
function flood(h, N, { outlet, inflow, rain, id, salt }) {
  const n = N * N;
  const filled = new Float32Array(n), rec = new Int32Array(n).fill(-1), order = new Int32Array(n), place = new Int32Array(n).fill(-1), area = new Float32Array(n);
  if (NEXT === null || NEXT.length < n) { NEXT = new Int32Array(n); ROW = new Int32Array((ROWS + 1) * 2); }
  ROW.fill(-1);
  let low = Infinity, high = -Infinity; for (let i = 0; i < n; i += 1) { if (h[i] < low) low = h[i]; if (h[i] > high) high = h[i]; }
  const per = ROWS / Math.max(1e-6, high - low + 0.02);
  const put = (i, v) => { let k = ((v - low) * per) | 0; if (k > ROWS) k = ROWS; NEXT[i] = -1; const t = ROW[k * 2 + 1]; if (t < 0) ROW[k * 2] = i; else NEXT[t] = i; ROW[k * 2 + 1] = i; };
  const DONE = -2; // (place: -1 not met, -2 waiting)
  for (let i = 0; i < n; i += 1) if (h[i] <= 0 || outlet[i] === 1) { filled[i] = h[i]; place[i] = DONE; put(i, h[i]); }
  let at = 0;
  for (let k = 0; k <= ROWS; k += 1) while (ROW[k * 2] >= 0) {
    const i = ROW[k * 2]; ROW[k * 2] = NEXT[i]; if (NEXT[i] < 0) ROW[k * 2 + 1] = -1;
    place[i] = at; order[at] = i; at += 1;
    const x = i % N, y = (i - x) / N, f = filled[i];
    for (let d = 0; d < 8; d += 1) {
      const a = x + DX[d], b = y + DY[d]; if (a < 0 || b < 0 || a >= N || b >= N) continue;
      const j = b * N + a; if (place[j] !== -1) continue;
      place[j] = DONE; rec[j] = i; const v = h[j] > f ? h[j] : f + 1e-6; filled[j] = v;
      let q = ((v - low) * per) | 0; if (q < k) q = k; if (q > ROWS) q = ROWS; NEXT[j] = -1; const t = ROW[q * 2 + 1]; if (t < 0) ROW[q * 2] = j; else NEXT[t] = j; ROW[q * 2 + 1] = j;
    }
  }
  for (let k = 0; k < at; k += 1) {
    const i = order[k]; if (rec[i] < 0 || h[i] < filled[i]) continue;
    const x = i % N, y = (i - x) / N; if (x === 0 || y === 0 || x === N - 1 || y === N - 1) continue;
    // Eight triangles about the place, each between a straight neighbour and a slanting one: the steepest, and how far it leans to the slanting one.
    let most = 0, c0 = -1, c1 = -1, to = 0; const z = filled[i];
    for (let d = 0; d < 8; d += 2) for (let e = -1; e <= 1; e += 2) {
      const g = (d + e + 8) & 7; const c = i + DY[d] * N + DX[d], s = i + DY[g] * N + DX[g];
      const a = z - filled[c], b = filled[c] - filled[s]; let v, t;
      if (a <= 0 && b <= 0) continue;
      if (b <= 0) { v = a; t = 0; } else if (b >= a) { v = (a + b) / Math.SQRT2; t = 1; } else { v = Math.sqrt(a * a + b * b); t = b / a; }
      if (v > most) { most = v; c0 = c; c1 = s; to = t; }
    }
    if (c0 < 0) continue;
    const slant = hash(id[i], salt, 77) < to; let j = slant ? c1 : c0; if (place[j] >= k || filled[j] >= z) j = slant ? c0 : c1; if (place[j] < k && filled[j] < z) rec[i] = j;
  }
  for (let i = 0; i < n; i += 1) area[i] = rain[i] + inflow[i];
  for (let k = at - 1; k >= 0; k -= 1) { const i = order[k]; if (rec[i] >= 0) area[rec[i]] += area[i]; }
  return { filled, rec, order: at === n ? order : order.subarray(0, at), area };
}
function solve(h, N, f, { lift, dx, worth, cut, least, lean, creep }) {
  const { rec, order, area, filled } = f; const steep = lean * dx, slant = steep * Math.SQRT2;
  for (let k = 0; k < order.length; k += 1) {
    const i = order[k], j = rec[i]; if (j < 0) continue;
    const wet = area[i] * dx * dx - least; const x = i % N, y = (i - x) / N; const far = (j % N !== x && ((j / N) | 0) !== y ? Math.SQRT2 : 1) * dx;
    const F = wet > 0 ? (worth * cut * Math.sqrt(wet)) / far : 0;
    const old = h[i], start = filled[i] > old ? Math.min(filled[i], old + 0.02) : old;
    let to = (start + worth * lift[i] + F * h[j]) / (1 + F);
    // (No side steeper than it can stand, over every lower neighbour.)
    const fi = filled[i];
    if (x > 0 && y > 0 && x < N - 1 && y < N - 1) for (let d = 0; d < 8; d += 1) { const c = i + DY[d] * N + DX[d]; if (filled[c] < fi) { const o = h[c] + (d & 1 ? slant : steep); if (to > o) to = o; } }
    h[i] = to > 1e-4 ? to : 1e-4;
  }
  // Soil creeps over the tops and fills what no water keeps open.
  const was = Float32Array.from(h);
  for (let y = 1; y < N - 1; y += 1) for (let i = y * N + 1; i < y * N + N - 1; i += 1) { if (was[i] <= 0) continue; const mean = (2 * (was[i - 1] + was[i + 1] + was[i - N] + was[i + N]) + was[i - N - 1] + was[i - N + 1] + was[i + N - 1] + was[i + N + 1]) / 12; const river = area[i] * dx * dx > least * 6; h[i] += (river ? creep * 0.35 : creep * 1.7) * (mean - was[i]); if (h[i] < 1e-4) h[i] = 1e-4; }
}
/** The parent's land is the middle of this one: what was lifted on the whole is let down again, and then no water is left to run up. */
function settleMean(h, parent, N, f, R) {
  // (The least roughness of the way it was worked out goes first: one sample's step to the next, but not the water's own bed.)
  const soft = blur(h, N, 1, 1);
  for (let i = 0; i < N * N; i += 1) if (h[i] > 0 && soft[i] > h[i] - 0.02 && soft[i] < h[i] + 0.006) h[i] = Math.max(1e-4, soft[i]);
  const off = new Float32Array(N * N); for (let i = 0; i < N * N; i += 1) off[i] = h[i] <= 0 ? 0 : h[i] - parent[i];
  const wide = blur(off, N, R, 2);
  for (let i = 0; i < N * N; i += 1) if (h[i] > 0 && f.rec[i] >= 0) h[i] = Math.max(1e-4, h[i] - 0.85 * wide[i]);
  for (const i of f.order) { const j = f.rec[i]; if (j >= 0 && h[i] <= h[j]) h[i] = h[j] + 1e-6; }
}
/** The parent's rivers drawn on the finer ground as beds before any rain, so that the water keeps to them (the builder's find: without it one in six strayed). */
function beds(h, N, p, l, { world, pieceOf, inPiece, point, CORE, PAD }) {
  const lay = (x0, y0, z0, x1, y1, z1) => { const m = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.5)); for (let k = 0; k <= m; k += 1) { const t = k / m, x = Math.round(x0 + (x1 - x0) * t), y = Math.round(y0 + (y1 - y0) * t); if (x < 1 || y < 1 || x > N - 2 || y > N - 2) continue; const i = y * N + x; const z = z0 + (z1 - z0) * t - 0.004; if (h[i] > 0 && h[i] > z) h[i] = Math.max(1e-4, z); } };
  const S = 2 / 96;
  if (l === 1) { const c0 = point(p.f, p.a0 + p.side / 2, p.b0 + p.side / 2); for (let c = 0; c < world.h.length; c += 1) { const o = world.rec[c]; if (o < 0 || world.h[c] <= 0 || world.area[c] < 5 * S * S * 0.3) continue; if (world.at[c * 3] * c0[0] + world.at[c * 3 + 1] * c0[1] + world.at[c * 3 + 2] * c0[2] < 0.8) continue; const [x0, y0] = inPiece(p, world.at.subarray(c * 3, c * 3 + 3)), [x1, y1] = inPiece(p, world.at.subarray(o * 3, o * 3 + 3)); if (Math.max(x0, x1) < 0 || Math.max(y0, y1) < 0 || Math.min(x0, x1) > N || Math.min(y0, y1) > N) continue; lay(x0, y0, world.h[c], x1, y1, Math.max(0, world.h[o])); } return; }
  const seen = new Set(); for (const [u, v] of [[-PAD, -PAD], [CORE + PAD, -PAD], [-PAD, CORE + PAD], [CORE + PAD, CORE + PAD], [CORE / 2, CORE / 2]]) seen.add(pieceOf(l - 1, point(p.f, p.a0 + (u / CORE) * p.side, p.b0 + (v / CORE) * p.side)));
  for (const o of seen) { const at = (i) => inPiece(p, point(o.f, o.a0 + (((i % N) - PAD) / CORE) * o.side, o.b0 + ((((i / N) | 0) - PAD) / CORE) * o.side)); const least = 40 * o.rad * o.rad * 0.3; for (let y = PAD - 2; y < N - PAD + 2; y += 1) for (let x = PAD - 2; x < N - PAD + 2; x += 1) { const i = y * N + x; if (o.area[i] < least || o.h[i] <= 0 || o.rec[i] < 0) continue; const [x0, y0] = at(i); if (x0 < -5 || y0 < -5 || x0 > N + 4 || y0 > N + 4) continue; const [x1, y1] = at(o.rec[i]); lay(x0, y0, o.h[i], x1, y1, Math.max(0, o.h[o.rec[i]])); } }
}
module.exports = { flood, solve, settleMean, beds };
