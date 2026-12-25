// How woven is the main rope? node woven.cjs <picture.png> ...   (a picture enlarged by whole cells is brought back to 384 or --cells)
// On twenty cuts across the rope: threads (stand out by a quarter over BOTH sides), their width in cells, how deep the
// gaps between are (0 = none, 1 = black), how far a thread can be followed (cells), and the share of cells over 0.9.
const P = require("./png-a.cjs");
function light(p) { const g = new Float32Array(p.w * p.h); for (let i = 0; i < g.length; i++) g[i] = (0.299 * p.d[i * 3] + 0.587 * p.d[i * 3 + 1] + 0.114 * p.d[i * 3 + 2]) / 255; return g; }
function blur(g, w, h, r) {
  let a = g; for (let n = 0; n < 3; n++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const o = new Float32Array(g.length), L = dx ? w : h, M = dx ? h : w;
    for (let m = 0; m < M; m++) { const at = (i) => (dx ? m * w + i : i * w + m); let s = 0, c = 0;
      for (let i = 0; i < Math.min(r, L); i++) { s += a[at(i)]; c++; }
      for (let i = 0; i < L; i++) { if (i + r < L) { s += a[at(i + r)]; c++; } if (i - r - 1 >= 0) { s -= a[at(i - r - 1)]; c--; } o[at(i)] = s / c; } }
    a = o; } return a;
}
const pick = (g, w, h, x, y) => { x = Math.max(0, Math.min(w - 1.001, x)); y = Math.max(0, Math.min(h - 1.001, y)); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * w + i; return (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + w] * (1 - u) + g[k + w + 1] * u) * v; };
// the axis: the brightest way through the picture run together, from side to side or from top to foot
function axis(g, w, h) {
  const b = blur(g, w, h, Math.round(w / 64)); let best = null;
  for (const flat of [true, false]) { const L = flat ? w : h, M = flat ? h : w, at = (i, m) => (flat ? m * w + i : i * w + m), R = 2;
    let was = new Float64Array(M), from = []; for (let m = 0; m < M; m++) was[m] = b[at(0, m)];
    for (let i = 1; i < L; i++) { const now = new Float64Array(M), f = new Int16Array(M); for (let m = 0; m < M; m++) { let q = -1e9, k = m; for (let s = -R; s <= R; s++) { const n = m + s; if (n >= 0 && n < M && was[n] - 0.004 * Math.abs(s) > q) { q = was[n] - 0.004 * Math.abs(s); k = n; } } now[m] = q + b[at(i, m)]; f[m] = k; } was = now; from.push(f); }
    let m = 0; for (let n = 1; n < M; n++) if (was[n] > was[m]) m = n; const score = was[m] / L, way = [m];
    for (let i = L - 2; i >= 0; i--) { m = from[i][m]; way.push(m); } way.reverse();
    if (!best || score > best.score) best = { score, b, way: way.map((q, i) => (flat ? [i, q] : [q, i])) }; }
  const r = 10, s = best.way.map((_, i, a) => { let x = 0, y = 0, c = 0; for (let k = -r; k <= r; k++) { const q = a[i + k]; if (q && a[i - k]) { x += q[0]; y += q[1]; c++; } } return [x / c, y / c]; });
  return { way: s, b: best.b };
}
const STEP = 0.5;
function profile(g, w, h, x, y, tx, ty, half) { const n = Math.round(half / STEP), o = new Float32Array(2 * n + 1); for (let i = -n; i <= n; i++) { let s = 0; for (let k = -2; k <= 2; k++) s += pick(g, w, h, x - ty * i * STEP + tx * k, y + tx * i * STEP + ty * k) * (3 - Math.abs(k)) / 9; o[i + n] = s; } return o; }
function ridges(o) { // [{ at, width, gap }] standing out by a quarter over the lowest on either side before anything higher
  const out = []; for (let i = 1; i < o.length - 1; i++) { if (!(o[i] > o[i - 1] && o[i] >= o[i + 1]) || o[i] < 0.06) continue;
    const side = (d) => { let low = o[i]; for (let k = i + d; k >= 0 && k < o.length && o[k] <= o[i]; k += d) low = Math.min(low, o[k]); return low; };
    const l = side(-1), r = side(1), base = Math.max(l, r); if (o[i] < 1.25 * base) continue;
    const mid = (o[i] + base) / 2; let a = i, b = i; while (a > 0 && o[a] > mid) a--; while (b < o.length - 1 && o[b] > mid) b++;
    out.push({ at: i, width: (b - a - 1) * STEP, gap: 1 - (l + r) / 2 / o[i] }); } return out;
}
function woven(p, cells = 384) {
  if (p.w > cells) p = P.small(p, Math.round(p.w / cells)); const { w, h } = p, g = light(p), { way, b } = axis(g, w, h), cuts = [];
  const place = (q) => { const i = Math.max(4, Math.min(way.length - 5, Math.round(q))), a = way[i - 4], c = way[i + 4], n = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [way[i][0], way[i][1], (c[0] - a[0]) / n, (c[1] - a[1]) / n]; };
  for (let c = 0; c < 20; c++) { const q = ((c + 0.5) / 20) * way.length, [x, y, tx, ty] = place(q); let half = 4; const top = pick(b, w, h, x, y);
    while (half < w / 6 && Math.max(pick(b, w, h, x - ty * half, y + tx * half), pick(b, w, h, x + ty * half, y - tx * half)) > 0.45 * top) half++;
    const list = ridges(profile(g, w, h, x, y, tx, ty, half)), far = [];
    for (const r of list) { let run = 1; for (const d of [-1, 1]) { let off = (r.at - Math.round(half / STEP)) * STEP, miss = 0; for (let s = 1; s < w; s++) { const k = q + d * s; if (k < 4 || k > way.length - 5) break; const [X, Y, TX, TY] = place(k), near = ridges(profile(g, w, h, X, Y, TX, TY, half + 6)).map((e) => (e.at - Math.round((half + 6) / STEP)) * STEP).filter((e) => Math.abs(e - off) <= 1.5).sort((e, f) => Math.abs(e - off) - Math.abs(f - off)); if (near.length) { off = near[0]; miss = 0; run++; } else if (++miss > 2) break; } } far.push(run); }
    cuts.push({ half, threads: list.length, list, far }); }
  const all = cuts.flatMap((c) => c.list), far = cuts.flatMap((c) => c.far), mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0); let over = 0; for (const v of g) over += v > 0.9;
  return { across: 2 * mean(cuts.map((c) => c.half)), threads: mean(cuts.map((c) => c.threads)), width: mean(all.map((r) => r.width)), gap: mean(all.map((r) => r.gap)), along: mean(far), over: (100 * over) / g.length, way };
}
module.exports = { woven, light, blur, axis };
if (require.main === module) {
  console.log("picture".padEnd(28) + "across threads /10cells  width   gap  along  >0.9 %");
  for (const f of process.argv.slice(2)) { const r = woven(P.read(f)); console.log(f.split("/").slice(-1)[0].padEnd(28) + [r.across.toFixed(1).padStart(6), r.threads.toFixed(1).padStart(7), ((10 * r.threads) / r.across).toFixed(2).padStart(8), r.width.toFixed(2).padStart(6), r.gap.toFixed(2).padStart(5), r.along.toFixed(1).padStart(6), r.over.toFixed(2).padStart(7)].join(" ")); }
}
