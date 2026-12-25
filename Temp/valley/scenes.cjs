// The films: where the eye is and where it looks at each moment. Lengths in metres, one moment worked out by itself.
const { clamp, smooth, lerp } = require('./num.cjs');
const DEG = Math.PI / 180, toSun = (az, up) => [Math.sin(az * DEG) * Math.cos(up * DEG), Math.cos(az * DEG) * Math.cos(up * DEG), Math.sin(up * DEG)];
const DITCH = { q: 2640, side: -1, end: 27, sun: [215, 42] };
/** A place `q` metres down the river and `n` to the left of its middle. */
const by = (L, q, n) => { const r = L.path ?? L.reaches[0].P, k = Math.round(q), a = r[k - 2], b = r[k + 2], l = Math.hypot(b.x - a.x, b.y - a.y); return [r[k].x - ((b.y - a.y) / l) * n, r[k].y + ((b.x - a.x) / l) * n]; };
/** A line walked: points a tenth of a metre apart, its corners rounded, and the ground under each evened over a step or two (as knees do). */
function path(land, points, clear = [0.75, 0.35]) { // (`clear`: how far from a tree: so much, and so much of its crown's width.)
  let P = []; for (let n = 1; n < points.length; n += 1) { const [a, b] = [points[n - 1], points[n]], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 10)); for (let k = 0; k < m; k += 1) P.push([lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m)]); }
  const even = (A, times) => { for (let t = 0; t < times; t += 1) A = A.map((v, n) => (n === 0 || n === A.length - 1 ? v : Array.isArray(v) ? v.map((c, k) => (A[n - 1][k] + 2 * c + A[n + 1][k]) / 4) : (A[n - 1] + 2 * v + A[n + 1]) / 4)); return A; };
  // (Round the great stones, not through them.)
  const R = land.L.rolled, near = []; for (let k = 0; k < R.length; k += 4) if (R[k + 2] > 0.55 && Math.hypot(R[k] - P[0][0], R[k + 1] - P[0][1]) < 80) near.push([R[k], R[k + 1], R[k + 2] * 0.55 + 0.6]);
  const T = land.trees ?? []; for (let k = 0; k < T.length; k += 10) if (Math.hypot(T[k] - P[0][0], T[k + 1] - P[0][1]) < 120) near.push([T[k], T[k + 1], clear[0] + clear[1] * T[k + 5]]); // (...and round trees.)
  const apart = (p) => { for (const [x, y, r] of near) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < r) { const g = (r - d) / (d || 1); p[0] += (p[0] - x) * g; p[1] += (p[1] - y) * g; } } };
  for (let t = 0; t < 6; t += 1) { P = even(P, 120); for (let m = 0; m < 3; m += 1) P.forEach(apart); } P = even(P, 40);
  let close = 9; for (const p of P) for (const [x, y, r] of near) close = Math.min(close, Math.hypot(p[0] - x, p[1] - y) - r); if (close < -0.6) throw new Error(`the walk goes through a stone (${close.toFixed(2)})`);
  const at = [0]; for (let n = 1; n < P.length; n += 1) at.push(at[n - 1] + Math.hypot(P[n][0] - P[n - 1][0], P[n][1] - P[n - 1][1]));
  const Z = even(P.map((p) => land.ground(p[0], p[1]).z), 160);
  const read = (A, s) => { let n = 0, m = at.length - 1; if (s <= 0) return A[0]; if (s >= at[m]) return A[m]; while (m - n > 1) { const h = (n + m) >> 1; if (at[h] <= s) n = h; else m = h; } const t = (s - at[n]) / (at[m] - at[n] || 1); return Array.isArray(A[0]) ? A[n].map((v, k) => lerp(v, A[m][k], t)) : lerp(A[n], A[m], t); };
  return { long: at.at(-1), xy: (s) => read(P, s), z: (s) => read(Z, s) };
}
const SCENES = {
  // 25 s at 1.4 m a second: 22 m up along the river on its high bank, then up the slope, and a look back over the bend.
  walk: { seconds: 25, make: (land) => {
    const L = land.L, Q = 1401, W = path(land, [[3, 7.8], [-5, 7.4], [-11, 8], [-15, 10.5], [-18, 15], [-20, 22], [-22, 30], [-23, 42]].map(([q, n]) => by(L, Q + q, n)));
    // (The feet go up the slope; the eyes stay on the river, and turn slowly from up it to over it.)
    const wayAt = (s) => { const a = W.xy(s - 0.6), b = W.xy(s + 5); return Math.atan2(b[1] - a[1], b[0] - a[0]) / DEG; }, first = wayAt(1) + 14, last = first + 62;
    return (t) => {
      const s = 1.4 * t + 0.6, [x, y] = W.xy(s), back = smooth((t - 6) / 18);
      return { cam: { x, y, z: W.z(s) + 1.7, yaw: lerp(first, last, back) * DEG, pitch: (-8 - 5 * back) * DEG, wide: 74 }, sun: toSun(238, 46) };
    };
  } },
  // 40 s, from the river's gravel up its western side to a view over the whole valley: 95 m of way at a brisk walk, slower at both ends.
  climb: { seconds: 40, make: (land) => {
    // (Its places found by asking for the shortest way up that keeps clear of every crown and every great stone.)
    const W = path(land, [[120.6, -357.3], [118.1, -363.3], [115.6, -369.3], [109.6, -374.8], [103.6, -379.3], [97.6, -384.8], [95.1, -390.8], [92.1, -396.8], [87.1, -402.8], [81.1, -408.8], [75.1, -414.8], [69.1, -420.8], [64.1, -425.8]], [0.9, 1.1]);
    return (t) => { const u = clamp(t / 40), s = W.long * (0.004 + 0.99 * lerp(u, smooth(u), 0.55)), [x, y] = W.xy(s), g = smooth((t - 3) / 34), h = smooth((t - 15) / 22); return { cam: { x, y, z: W.z(s) + 1.7, yaw: lerp(118, 20, g) * DEG, pitch: lerp(-13, -11, h) * DEG, wide: 74 }, sun: toSun(200, 48) }; };
  } },
  // Ten seconds in each of the six places (worlds.cjs): a walk at 1.4 m a second; on the moon one comes back over the rim of its young crater and down to its dust, by the lava down to its bank.
  visit: { seconds: 10, make: (land) => {
    const L = land.L, V = { wet: null, dry: { from: [380, -330], way: -112, turn: [-96, -108], pitch: [-4, -5], sun: [280, 28] }, ice: { from: [-150, -120], way: 48, turn: [38, 60], pitch: [8, 9], sun: [215, 28] }, airless: { from: [-279, 85], way: 163, turn: [-17, -20], pitch: [-15, 3], fast: 5.2, up: [46, 0], sun: [262, 15] }, lava: { from: [-1062, 956], way: -31, turn: [14, 44], pitch: [-13, -9], fast: 5.4, up: [11, 0.5], sun: [285, 12] }, mats: { by: [2008, 61], way: 138, turn: [174, 160], pitch: [-7, -8], sun: [150, 40] } }[land.W.key], FEET = -40, down = (t) => smooth((t - 6.4) / 2.7); // (Each ends with a look at what is at one's feet.)
    if (!V) { const at = SCENES.climb.make(land); return (t) => { const s = at(t); s.cam.pitch = lerp(s.cam.pitch, FEET * DEG, down(t)); return s; }; } let [a, along] = [V.from, 0]; if (V.by) { a = by(L, ...V.by); const P = L.path ?? L.reaches[0].P, p = P[V.by[0] - 9], q = P[V.by[0] + 9]; along = Math.atan2(q.y - p.y, q.x - p.x) / DEG; }
    const w = (V.way + along) * DEG, far = (V.fast ?? 1.4) * 10 + 2, W = path(land, [0, 0.34, 0.67, 1].map((t) => [a[0] + Math.cos(w) * far * t, a[1] + Math.sin(w) * far * t])); return (t) => { const u = clamp(t / 10), v = V.up ? smooth(clamp(t / 7.6)) : u, e = smooth(u), s = Math.min(W.long - 0.3, 0.5 + (far - 2) * v), [x, y] = W.xy(s); return { cam: { x, y, z: W.z(s) + 1.7 + (V.up ? lerp(V.up[0], V.up[1], v) : 0), yaw: (lerp(V.turn[0], V.turn[1], e) + along) * DEG, pitch: lerp(lerp(V.pitch[0], V.pitch[1], V.up ? v : e), FEET, down(t)) * DEG, wide: 74 }, sun: toSun(...V.sun) }; };
  } },
  // A ditch from the river into the meadow, 10 seconds; the valley goes eight times as fast as we look.
  dig: { seconds: 10, make: (land, given = null) => { // (`given`: the page works its ditch in a helper and hands it over.)
    const L = land.L, M = given ?? require('./matter.cjs')(land, DITCH); if (!given) land.M.dug = M; const c = M.place(DITCH.end + 5, M.middle(DITCH.end - 9) - 0.9), z = land.ground(c[0], c[1]).z + 1.7, to = M.place(12, M.middle(12) + 0.7), yaw = Math.atan2(to[1] - c[1], to[0] - c[0]); void L;
    return (t) => { if (!given) M.till(t * 8); return { cam: { x: c[0], y: c[1], z, yaw, pitch: -15 * DEG, wide: 74 }, sun: toSun(...DITCH.sun) }; };
  } },
  // From the river's edge to 3 km up in one going, always toward the same bend.
  up: { seconds: 24, make: (land) => {
    const L = land.L, T = by(L, 2165, -1), LOOK = 110, dir = [Math.cos(LOOK * DEG), Math.sin(LOOK * DEG)], ws = L.reaches[0].P[2165].ws, z0 = ws;
    return (t) => { const u = smooth(clamp((t - 1.5) / 20.5) * 0.92 + 0.04) , v = clamp((u - smooth(0.04)) / (smooth(0.96) - smooth(0.04))), h = 1.75 * Math.pow(3000 / 1.75, v), p = lerp(9.5, 66, smooth(v * 1.05)), d = h / Math.tan(p * DEG); const x = T[0] - dir[0] * d, y = T[1] - dir[1] * d; return { cam: { x, y, z: Math.max(z0 + h, land.ground(x, y).z + 1.7), yaw: LOOK * DEG, pitch: -p * DEG, wide: 74 }, sun: toSun(200, 38) }; };
  } },
};
module.exports = { SCENES, DITCH, by, toSun, path };
