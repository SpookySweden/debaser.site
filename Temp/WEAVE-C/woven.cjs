// THE NUMBER FOR WOVEN. node woven.cjs a.png b.png ... [--cell 4] [--axis x,y;x,y;...]  (cells; else it finds the rope)
// Twenty cuts square across the main rope. A thread: a ridge a quarter brighter than the gap on BOTH its sides.
const { read } = require('./png.cjs');
const av = process.argv.slice(2), opt = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av.splice(i, 2)[1]; };
const givenAxis = opt('axis', ''), cell = opt('cell', '');
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
function light(file) {
  const p = read(file), c = +cell || Math.max(1, Math.round(p.w / 384)), w = Math.floor(p.w / c), h = Math.floor(p.h / c), l = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {      // the middle of the cell: no smoothing by the shrinking
    const i = ((y * c + (c >> 1)) * p.w + x * c + (c >> 1)) * 3; l[y * w + x] = (0.299 * p.px[i] + 0.587 * p.px[i + 1] + 0.114 * p.px[i + 2]) / 255;
  }
  return { w, h, l };
}
function blur({ w, h, l }, r) {
  let a = l;
  for (let n = 0; n < 3; n++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const b = new Float64Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, k = 0; for (let d = -r; d <= r; d++) { const X = x + d * dx, Y = y + d * dy; if (X >= 0 && Y >= 0 && X < w && Y < h) { s += a[Y * w + X]; k++; } } b[y * w + x] = s / k; }
    a = b;
  }
  return a;
}
function rope(im) {                                              // the largest bright body, and its axis
  const { w, h } = im, b = blur(im, 2), s = Array.from(b).sort((x, y) => x - y);
  // the cut that parts dark from bright best (Otsu)
  let best = 0, cut = 0; const N = s.length, sum = s.reduce((a, x) => a + x, 0); let lo = 0;
  for (let i = 1; i < N; i++) { lo += s[i - 1]; const p = i / N, d = (sum - lo) / (N - i) - lo / i, v = p * (1 - p) * d * d; if (v > best) { best = v; cut = s[i]; } }
  const seen = new Int32Array(w * h); let id = 0, big = 0, which = 0;
  for (let i = 0; i < w * h; i++) if (b[i] > cut && !seen[i]) {
    const st = [i]; seen[i] = ++id; let n = 0;
    while (st.length) { const j = st.pop(), x = j % w, y = (j / w) | 0; n++; for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (X >= 0 && Y >= 0 && X < w && Y < h) { const k = Y * w + X; if (b[k] > cut && !seen[k]) { seen[k] = id; st.push(k); } } }
    if (n > big) { big = n; which = id; }
  }
  const mask = seen.map(v => v === which ? 1 : 0); let axis;
  if (givenAxis) axis = givenAxis.split(';').map(q => q.split(',').map(Number));
  else {
    let mx = 0, my = 0, m = 0; for (let i = 0; i < w * h; i++) if (mask[i]) { mx += i % w; my += (i / w) | 0; m++; } mx /= m; my /= m;
    let a = 0, c = 0, d = 0; for (let i = 0; i < w * h; i++) if (mask[i]) { const x = i % w - mx, y = ((i / w) | 0) - my; a += x * x; c += x * y; d += y * y; }
    const th = 0.5 * Math.atan2(2 * c, a - d), ux = Math.cos(th), uy = Math.sin(th), bins = new Map();
    for (let i = 0; i < w * h; i++) if (mask[i]) { const x = i % w - mx, y = ((i / w) | 0) - my, k = Math.round((x * ux + y * uy) / 6), q = bins.get(k) || []; q.push(y * ux - x * uy); bins.set(k, q); }
    const ks = [...bins.keys()].sort((x, y) => x - y).filter(k => bins.get(k).length > 12), off = ks.map(k => med(bins.get(k)));
    axis = ks.map((k, i) => { const o = off.slice(Math.max(0, i - 3), i + 4), v = o.reduce((x, y) => x + y, 0) / o.length; return [mx + k * 6 * ux - v * uy, my + k * 6 * uy + v * ux]; });
  }
  return { mask, axis };
}
function measure(file) {
  const im = light(file), { w, h, l } = im, { mask, axis } = rope(im);
  const at = (x, y) => { x = Math.max(0, Math.min(w - 1.001, x)); y = Math.max(0, Math.min(h - 1.001, y)); const X = x | 0, Y = y | 0, f = x - X, g = y - Y, i = Y * w + X; return (l[i] * (1 - f) + l[i + 1] * f) * (1 - g) + (l[i + w] * (1 - f) + l[i + w + 1] * f) * g; };
  const run = [0]; for (let i = 1; i < axis.length; i++) run.push(run[i - 1] + Math.hypot(axis[i][0] - axis[i - 1][0], axis[i][1] - axis[i - 1][1]));
  const total = run.at(-1), n = [], wide = [], gaps = [], far = [], body = [];
  for (let c = 0; c < 20; c++) {
    const s = total * (c + 1) / 21; let i = 1; while (run[i] < s) i++; const f = (s - run[i - 1]) / (run[i] - run[i - 1]);
    const X = axis[i - 1][0] + f * (axis[i][0] - axis[i - 1][0]), Y = axis[i - 1][1] + f * (axis[i][1] - axis[i - 1][1]), L = run[i] - run[i - 1];
    const tx = (axis[i][0] - axis[i - 1][0]) / L, ty = (axis[i][1] - axis[i - 1][1]) / L, on = q => { const x = Math.round(X - q * ty), y = Math.round(Y + q * tx); return x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x]; };
    let a = 0, b = 0; while (on(a - 1)) a--; while (on(b + 1)) b++; body.push(b - a + 1); a -= 4; b += 4;
    const v = []; for (let q = a; q <= b; q += 0.5) v.push((at(X - q * ty, Y + q * tx) + at(X - q * ty + tx, Y + q * tx + ty) + at(X - q * ty - tx, Y + q * tx - ty)) / 3);
    // ridges and gaps, one after another, each a quarter apart
    let up = true, hi = 0, low = 0; const turn = [];
    for (let k = 1; k < v.length; k++) {
      if (up) { if (v[k] > v[hi]) hi = k; else if (v[hi] > 1.25 * v[k] + 0.01) { turn.push([hi, 1]); up = false; low = k; } }
      else if (v[k] < v[low]) low = k; else if (v[k] > 1.25 * v[low] + 0.01) { turn.push([low, 0]); up = true; hi = k; }
    }
    const tops = turn.filter(t => t[1]); n.push(tops.length);
    for (let t = 0; t < turn.length; t++) if (turn[t][1]) {
      const k = turn[t][0], L0 = t ? v[turn[t - 1][0]] : v[0], R0 = t + 1 < turn.length ? v[turn[t + 1][0]] : v.at(-1), half = (v[k] + Math.max(L0, R0)) / 2;
      let p = k, q = k; while (p > 0 && v[p] > half) p--; while (q < v.length - 1 && v[q] > half) q++;
      wide.push((q - p) * 0.5); if (t && t + 1 < turn.length) gaps.push(1 - (L0 + R0) / 2 / v[k]);
      const Q = a + k * 0.5; far.push(follow(X - Q * ty, Y + Q * tx, tx, ty) + follow(X - Q * ty, Y + Q * tx, -tx, -ty));
    }
  }
  function follow(x, y, dx, dy) {                                // walk along the ridge, one cell at a time, turning at most some 35 degrees
    let len = 0, miss = 0;
    while (len < 300) {
      let best = -1, bx, by, B; for (let g = -0.6; g <= 0.61; g += 0.2) { const c = Math.cos(g), s = Math.sin(g), ex = dx * c - dy * s, ey = dx * s + dy * c, e = at(x + ex, y + ey) + at(x + 2 * ex, y + 2 * ey); if (e > best) { best = e; bx = ex; by = ey; } }
      x += bx; y += by; if (x < 1 || y < 1 || x > w - 2 || y > h - 2) break; const m = Math.hypot(dx + 0.5 * bx, dy + 0.5 * by); dx = (dx + 0.5 * bx) / m; dy = (dy + 0.5 * by) / m;
      B = (at(x, y) + at(x + bx, y + by) + at(x - bx, y - by)) / 3; const side = z => { let q = 9; for (let d = 1.5; d <= 4; d += 0.5) q = Math.min(q, (at(x - z * d * by, y + z * d * bx) + at(x - z * d * by + bx, y + z * d * bx + by) + at(x - z * d * by - bx, y + z * d * bx - by)) / 3); return q; };
      if (B < 1.2 * side(1) || B < 1.2 * side(-1)) { if (++miss > 2) break; } else miss = 0; len++;
    }
    return len;
  }
  let full = 0, black = 0; for (const v of l) { if (v > 0.9) full++; if (v < 0.03) black++; }
  return { file: file.split('/').slice(-1)[0], body: med(body), threads: med(n), most: Math.max(...n), per10: +(10 * n.reduce((a, b) => a + b, 0) / body.reduce((a, b) => a + b, 0)).toFixed(2), wide: med(wide), gap: +med(gaps).toFixed(2), along: med(far), full, black: Math.round(100 * black / l.length) };
}
module.exports = { measure, light };
if (require.main === module) console.table(av.map(measure));
