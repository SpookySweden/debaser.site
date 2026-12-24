/*
 * THE WHOLE, a bench: one place of the fabric worked out finer and finer. The whole universe on a coarse lattice; round the place a
 * patch an eighth as wide on a lattice of its own, with ripples too fine for the first; in that an eighth again; and so on. All fall
 * together in one run, each pulled by everything about it (the pull is split by reach: far from the wide grid, near from the fine
 * one), so a knot of the first lattice IS the crowd of the second. The usual "zoom simulation".
 */
'use strict';
const { R, C, W, H, fft, near, fold, finerRipples, HAIRS } = require('./fabric.cjs');
const { random } = require('../THE-VIEW/load.cjs');
const gauss = (r) => Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(2 * Math.PI * r());
const wave = (i, n, span) => (2 * Math.PI * (i < n / 2 ? i : i - n)) / span;

/** The push (minus slope of the potential, over `amp`) from waves on a grid of `w` by `h` over `spanX` by `spanY`; `keep(k2)`: which part of the pull. */
function pull(re, im, w, h, spanX, spanY, keep) {
  const pr = new Float64Array(w * h), pi = new Float64Array(w * h);
  for (let iy = 0; iy < h; iy += 1) {
    if (iy === h / 2) continue;
    const ky = wave(iy, h, spanY);
    for (let ix = 0; ix < w; ix += 1) {
      if (ix === w / 2) continue;
      const kx = wave(ix, w, spanX), k2 = kx * kx + ky * ky, i = iy * w + ix;
      if (k2 === 0) continue;
      const q = keep(k2) / k2, a = re[i] * q, b = im[i] * q;
      pr[i] = -kx * b - ky * a; pi[i] = kx * a - ky * b;
    }
  }
  fft(pr, pi, w, h, true);
  return [pr, pi];
}
/** `a` on a grid that goes round, between its squares. `u`, `v` in squares. */
const at = (a, w, h, u, v) => {
  const ix = Math.floor(u), iy = Math.floor(v), fx = u - ix, fy = v - iy, xa = ((ix % w) + w) % w, xb = (xa + 1) % w, ya = (((iy % h) + h) % h) * w, yb = ((((iy + 1) % h) + h) % h) * w;
  return (a[ya + xa] * (1 - fx) + a[ya + xb] * fx) * (1 - fy) + (a[yb + xa] * (1 - fx) + a[yb + xb] * fx) * fy;
};

/**
 * `place`: where in the ripples (`x`, `y`). `deep`: how many finer lattices. `M`: a finer lattice's dots a side. `share`: how much
 * smaller each is. Hands the levels, each `{ NX, NY, x, y, vx, vy, skip, qx0, qy0, side }`, to `out(k, levels)` at each growth of `when`.
 */
function gatherAt(cycle, { place, NX = 1024, M = 512, deep = 3, share = 8, wide = 1, steps = 70, first = 0.03, hairs = HAIRS, when, stick = 0, cool = 0.5 }, out) {
  const NY = NX / 2, amp = R.AMP.base * cycle.constants.gravity, L0 = finerRipples(cycle, NX, NY, hairs);
  const [px, py] = pull(L0.re, L0.im, NX, NY, W, H, () => 1);
  const pushes = [(x, y) => [at(px, NX, NY, (x / W) * NX - 0.5, (y / H) * NY - 0.5), at(py, NX, NY, (x / W) * NX - 0.5, (y / H) * NY - 0.5)]];
  const smooth = R.SPECTRUM.smooth / R.GW, n0 = R.GW * R.GH;
  let sum = 0;
  for (let iy = 0; iy < R.GH; iy += 1) for (let ix = 0; ix < R.GW; ix += 1) { const kx = wave(ix, R.GW, W), ky = wave(iy, R.GH, H), k2 = kx * kx + ky * ky; if (k2 > 0) sum += R.power(Math.sqrt(k2)) * Math.exp(-k2 * smooth * smooth); }
  const norm2 = n0 / sum;
  const levels = [{ NX, NY, side: W, sideY: H, qx0: 0, qy0: 0 }];
  for (let k = 1; k <= deep; k += 1) {
    const side = W / share ** k / wide, over = k === 1 ? Math.PI * NX / W : Math.PI * M / (side * share), n = M * M;
    const re = new Float64Array(n), im = new Float64Array(n), r = random(R.hash(R.CYCLICAL_SEED, 42, cycle.u, cycle.n, k, Math.floor(place.x * 4096), Math.floor(place.y * 4096)));
    for (let i = 0; i < n; i += 1) re[i] = gauss(r);
    fft(re, im, M, M);
    const by = Math.sqrt((norm2 * n / n0) * ((W * H) / (side * side))), k1 = 2 * Math.PI * hairs.from;
    for (let iy = 0; iy < M; iy += 1) for (let ix = 0; ix < M; ix += 1) {
      const kx = wave(ix, M, side), ky = wave(iy, M, side), i = iy * M + ix, kk = Math.hypot(kx, ky);
      // Only what the lattice above could not hold.
      const g = Math.abs(kx) < over && Math.abs(ky) < over ? 0 : by * Math.sqrt(R.power(kk) * (1 + (kk / k1) ** 2) ** (hairs.more / 2));
      re[i] *= g; im[i] *= g;
    }
    const [ax, ay] = pull(re, im, M, M, side, side, () => 1), above = pushes[k - 1], x0 = place.x - side / 2, y0 = place.y - side / 2;
    pushes.push((x, y) => { const p = above(x, y), u = ((x - x0) / side) * M - 0.5, v = ((y - y0) / side) * M - 0.5; return [p[0] + at(ax, M, M, u, v), p[1] + at(ay, M, M, u, v)]; });
    levels.push({ NX: M, NY: M, side, sideY: side, qx0: x0, qy0: y0 });
  }
  levels.forEach((l, k) => {
    const n = l.NX * l.NY, next = levels[k + 1];
    Object.assign(l, { x: new Float64Array(n), y: new Float64Array(n), vx: new Float32Array(n), vy: new Float32Array(n), hot: new Float32Array(n), skip: new Uint8Array(n), area: (l.side * l.sideY) / n });
    for (let i = 0; i < n; i += 1) {
      const qx = l.qx0 + ((i % l.NX) + 0.5) / l.NX * l.side, qy = l.qy0 + (((i / l.NX) | 0) + 0.5) / l.NY * l.sideY, p = pushes[k](qx, qy);
      l.vx[i] = amp * p[0]; l.vy[i] = amp * p[1]; l.x[i] = qx + first * l.vx[i]; l.y[i] = qy + first * l.vy[i];
      if (next && Math.abs(near(qx - place.x, W)) < next.side / 2 && Math.abs(near(qy - place.y, H)) < next.side / 2) l.skip[i] = 1;
    }
  });
  const marks = when.map((g) => +Math.max(first, g).toFixed(6)), top = Math.max(...marks);
  const stops = [...new Set([...Array.from({ length: steps }, (_, k) => +(first * (top / first) ** ((k + 1) / steps)).toFixed(6)), ...marks])].sort((a, b) => a - b).filter((g) => g > first);
  let g = first;
  const drift = (by) => { for (const l of levels) for (let i = 0; i < l.x.length; i += 1) { l.x[i] += by * l.vx[i]; l.y[i] += by * l.vy[i]; } };
  for (const to of stops) {
    const mid = Math.sqrt(g * to), keep = (g / to) ** 1.5, by = (1 - keep) / mid;
    drift(mid - g);
    // The grids: the whole; then about each finer lattice's own middle, as wide as twice where nine in ten of its dots are, never wider than it began.
    const grids = [{ w: NX, h: NY, x0: 0, y0: 0, sx: W, sy: H, rs: 1.4 * W / NX }];
    for (let k = 1; k <= deep; k += 1) {
      const l = levels[k], c = middle(l), s = Math.min(1.5 * l.side, 2.4 * c.reach), G = 2 * M;
      grids.push({ w: G, h: G, x0: c.x - s / 2, y0: c.y - s / 2, sx: s, sy: s, rs: 1.4 * s / G });
    }
    const fx = levels.map((l) => new Float32Array(l.x.length)), fy = levels.map((l) => new Float32Array(l.x.length));
    const meets = [];
    grids.forEach((q, m) => {
      const re = new Float64Array(q.w * q.h), im = new Float64Array(q.w * q.h), mx = new Float32Array(q.w * q.h), my = new Float32Array(q.w * q.h), cell = (q.sx / q.w) * (q.sy / q.h);
      for (const l of levels) { const mass = l.area / cell; for (let i = 0; i < l.x.length; i += 1) {
        if (l.skip[i]) continue;
        let u = (m === 0 ? fold(l.x[i], W) : near(l.x[i] - q.x0 - q.sx / 2, W) + q.sx / 2) / q.sx * q.w - 0.5, v = (m === 0 ? fold(l.y[i], H) : near(l.y[i] - q.y0 - q.sy / 2, H) + q.sy / 2) / q.sy * q.h - 0.5;
        if (m > 0 && (u < 0 || v < 0 || u >= q.w - 1 || v >= q.h - 1)) continue;
        const ix = Math.floor(u), iy = Math.floor(v); u -= ix; v -= iy;
        const xa = (ix + q.w) % q.w, xb = (ix + 1) % q.w, ya = ((iy + q.h) % q.h) * q.w, yb = ((iy + 1) % q.h) * q.w;
        re[ya + xa] += mass * (1 - u) * (1 - v); re[ya + xb] += mass * u * (1 - v); re[yb + xa] += mass * (1 - u) * v; re[yb + xb] += mass * u * v;
        if (stick > 0) { const a = mass * (1 - u) * (1 - v), b = mass * u * (1 - v), c = mass * (1 - u) * v, d = mass * u * v, X = l.vx[i], Y = l.vy[i]; mx[ya + xa] += a * X; mx[ya + xb] += b * X; mx[yb + xa] += c * X; mx[yb + xb] += d * X; my[ya + xa] += a * Y; my[ya + xb] += b * Y; my[yb + xa] += c * Y; my[yb + xb] += d * Y; }
      } }
      const thick = stick > 0 ? Float32Array.from(re) : null;
      fft(re, im, q.w, q.h);
      const mine = q.rs * q.rs, last = m === grids.length - 1, wide = m === 0 ? 0 : grids[m - 1].rs ** 2;
      const part = m === 0 ? (k2) => (last ? 1 : Math.exp(-k2 * mine)) : (k2) => (last ? 1 : Math.exp(-k2 * mine)) - Math.exp(-k2 * wide);
      if (stick > 0) meets.push({ q, m, thick, mx, my });
      const [ax, ay] = pull(re, im, q.w, q.h, q.sx, q.sy, part);
      for (let k = 0; k < levels.length; k += 1) { const l = levels[k]; for (let i = 0; i < l.x.length; i += 1) {
        const u = (m === 0 ? fold(l.x[i], W) : near(l.x[i] - q.x0 - q.sx / 2, W) + q.sx / 2) / q.sx * q.w - 0.5, v = (m === 0 ? fold(l.y[i], H) : near(l.y[i] - q.y0 - q.sy / 2, H) + q.sy / 2) / q.sy * q.h - 0.5;
        if (m > 0 && (u < 6 || v < 6 || u >= q.w - 7 || v >= q.h - 7)) continue;
        fx[k][i] += at(ax, q.w, q.h, u, v); fy[k][i] += at(ay, q.w, q.h, u, v);

      } }
    });
    // What meets slows to its neighbours' common speed, at each grid's own coarseness: so a thread is thin at every width it is seen at.
    if (stick > 0) {
      const over = Math.log(to / g), cools = Math.exp(-cool * over);
      for (const l of levels) for (let i = 0; i < l.x.length; i += 1) l.hot[i] *= cools;
      for (const { q, m, thick, mx, my } of meets) for (const l of levels) for (let i = 0; i < l.x.length; i += 1) {
        const u = (m === 0 ? fold(l.x[i], W) : near(l.x[i] - q.x0 - q.sx / 2, W) + q.sx / 2) / q.sx * q.w - 0.5, v = (m === 0 ? fold(l.y[i], H) : near(l.y[i] - q.y0 - q.sy / 2, H) + q.sy / 2) / q.sy * q.h - 0.5;
        if (m > 0 && (u < 6 || v < 6 || u >= q.w - 7 || v >= q.h - 7)) continue;
        const m1 = at(thick, q.w, q.h, u, v);
        if (m1 < 1.5) continue;
        const X = at(mx, q.w, q.h, u, v) / m1, Y = at(my, q.w, q.h, u, v) / m1, holds = Math.exp(-stick * over * Math.min(1, (m1 - 1.5) / 3)), dx = l.vx[i] - X, dy = l.vy[i] - Y;
        l.vx[i] = X + dx * holds; l.vy[i] = Y + dy * holds; l.hot[i] += (dx * dx + dy * dy) * (1 - holds * holds);
      }
    }
    levels.forEach((l, k) => { for (let i = 0; i < l.x.length; i += 1) { l.vx[i] = l.vx[i] * keep + by * fx[k][i]; l.vy[i] = l.vy[i] * keep + by * fy[k][i]; } });
    drift(to - mid);
    g = to;
    marks.forEach((m, k) => { if (m === to) out(k, levels); });
  }
}
/** Where a lattice's thick of it is: the middle of its dots, and how far nine in ten of them are from it. */
function middle(l) {
  const xs = [], ys = [];
  for (let i = 0; i < l.x.length; i += 37) { xs.push(l.x[i]); ys.push(l.y[i]); }
  const mid = (a) => Float64Array.from(a).sort()[a.length >> 1], x = mid(xs), y = mid(ys), far = Float64Array.from(xs, (v, i) => Math.max(Math.abs(v - x), Math.abs(ys[i] - y))).sort();
  return { x, y, reach: Math.max(far[(far.length * 0.9) | 0], l.side / 40) };
}
module.exports = { gatherAt, middle };
void C;
