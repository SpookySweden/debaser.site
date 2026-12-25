/*
 * THE WHOLE, a bench: what CYCLICAL OMEGA's own web looks like when it is let gather by its own weight, with finer ripples than the
 * map's grid can hold. Nothing here is on the site.
 *
 * What it takes from the site's code as it is: a cycle's ripples (`rails.ts`, 256 x 128), its strength and its growth (`cycle.ts`), what
 * is taken and when, and each galaxy's burning. What it ADDS, and says so: ripples finer than the map's grid, from the same law,
 * dealt from the cycle's own seed, with a little more of the finest (`HAIRS`); and gravity between the dots in place of the map's
 * "stop where you first fold", worked out on a grid (the standard particle-mesh way, flat as the map is).
 */
'use strict';
const { lib, random } = require('../THE-VIEW/load.cjs');
const R = lib('cyclical/rails.ts');
const C = lib('cyclical/cycle.ts');
const { W, H, GW, GH } = R;

/* ------------------------------------------------------------------ a fast transform, columns taken together in blocks */
const TABLES = new Map();
function tableOf(n) {
  if (!TABLES.has(n)) {
    const c = new Float64Array(n / 2), s = new Float64Array(n / 2), rev = new Uint32Array(n);
    for (let i = 0; i < n / 2; i += 1) { c[i] = Math.cos((2 * Math.PI * i) / n); s[i] = -Math.sin((2 * Math.PI * i) / n); }
    const bits = Math.log2(n);
    for (let i = 0; i < n; i += 1) { let r = 0; for (let b = 0; b < bits; b += 1) if (i & (1 << b)) r |= 1 << (bits - 1 - b); rev[i] = r; }
    TABLES.set(n, { c, s, rev });
  }
  return TABLES.get(n);
}
function line(re, im, o, n, sign) {
  const { c, s, rev } = tableOf(n);
  for (let i = 0; i < n; i += 1) { const j = rev[i]; if (i < j) { let t = re[o + i]; re[o + i] = re[o + j]; re[o + j] = t; t = im[o + i]; im[o + i] = im[o + j]; im[o + j] = t; } }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size;
    for (let k = 0; k < half; k += 1) {
      const wr = c[k * step], wi = sign * s[k * step];
      for (let a = o + k, end = o + n; a < end; a += size) {
        const b = a + half, xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
      }
    }
  }
}
function fft(re, im, w, h, back = false) {
  const sign = back ? -1 : 1, B = 16, tr = new Float64Array(h * B), ti = new Float64Array(h * B);
  for (let y = 0; y < h; y += 1) line(re, im, y * w, w, sign);
  for (let x = 0; x < w; x += B) {
    for (let y = 0; y < h; y += 1) for (let b = 0; b < B; b += 1) { tr[b * h + y] = re[y * w + x + b]; ti[b * h + y] = im[y * w + x + b]; }
    for (let b = 0; b < B; b += 1) line(tr, ti, b * h, h, sign);
    for (let y = 0; y < h; y += 1) for (let b = 0; b < B; b += 1) { re[y * w + x + b] = tr[b * h + y]; im[y * w + x + b] = ti[b * h + y]; }
  }
  if (back) { const by = 1 / (w * h); for (let i = 0; i < w * h; i += 1) { re[i] *= by; im[i] *= by; } }
}
const waves = (w, h, i) => { const ix = i % w, iy = (i / w) | 0; return [(2 * Math.PI * (ix < w / 2 ? ix : ix - w)) / W, (2 * Math.PI * (iy < h / 2 ? iy : iy - h)) / H]; };

/* ------------------------------------------------------------------ the ripples: the map's own, and finer ones under them */
/** `more`: how much steeper-than-law the finest are made (0: the site's law as it is); `from`: waves across from which on. */
const HAIRS = { more: 1, from: 40 };
const gauss = (r) => Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(2 * Math.PI * r());
/** `hairs.only`: without the map's own waves, the finer ones alone. */
function finerRipples(cycle, NX, NY, hairs = HAIRS) {
  const n = GW * GH, a = new Float64Array(cycle.ripples), b = new Float64Array(n), N = NX * NY;
  fft(a, b, GW, GH);
  const smooth = R.SPECTRUM.smooth / GW;
  // How strong the site's own law comes out once it has set the ripples' spread to 1.
  let sum = 0;
  for (let i = 1; i < n; i += 1) { const [kx, ky] = waves(GW, GH, i), k2 = kx * kx + ky * ky; sum += R.power(Math.sqrt(k2)) * Math.exp(-k2 * smooth * smooth); }
  const norm = Math.sqrt(n / sum) * Math.sqrt(N / n);
  const re = new Float64Array(N), im = new Float64Array(N), r = random(R.hash(R.CYCLICAL_SEED, 41, cycle.u, cycle.n));
  for (let i = 0; i < N; i += 1) re[i] = gauss(r);
  fft(re, im, NX, NY);
  const k1 = 2 * Math.PI * hairs.from, inside = Math.min(GW, GH) / 2;
  for (let i = 0; i < N; i += 1) {
    const [kx, ky] = waves(NX, NY, i), k2 = kx * kx + ky * ky, k = Math.sqrt(k2);
    if (k2 === 0) { re[i] = 0; im[i] = 0; continue; }
    const g = norm * Math.sqrt(R.power(k) * (1 + (k / k1) ** 2) ** (hairs.more / 2) * (1 - Math.exp(-k2 * smooth * smooth)));
    re[i] *= g; im[i] *= g;
  }
  // The map's own waves, laid in where they belong.
  const up = hairs.only ? 0 : N / n;
  for (let y = 0; y < GH; y += 1) for (let x = 0; x < GW; x += 1) {
    const mx = x < GW / 2 ? x : x - GW, my = y < GH / 2 ? y : y - GH;
    if (Math.abs(mx) === GW / 2 || Math.abs(my) === GH / 2) continue;
    const to = ((my + NY) % NY) * NX + ((mx + NX) % NX);
    re[to] += a[y * GW + x] * up; im[to] += b[y * GW + x] * up;
  }
  void inside;
  return { re, im };
}
/** The pull at every square from waves of a thickness: minus the slope of the potential, both ways at once. */
function pullOf(re, im, w, h, soft = 0) {
  const pr = new Float64Array(w * h), pi = new Float64Array(w * h);
  for (let i = 1; i < w * h; i += 1) {
    const ix = i % w, iy = (i / w) | 0;
    if (ix === w / 2 || iy === h / 2) continue;
    const [kx, ky] = waves(w, h, i), k2 = kx * kx + ky * ky, q = Math.exp(-k2 * soft * soft / 2) / k2, a = re[i] * q, b = im[i] * q;
    pr[i] = -kx * b - ky * a; pi[i] = kx * a - ky * b;
  }
  fft(pr, pi, w, h, true);
  return [pr, pi];
}

/* ------------------------------------------------------------------ gathering */
const fold = (v, s) => { const a = v - s * Math.floor(v / s); return a < s ? a : 0; };
/**
 * Lets `NX` by `NY` dots fall together, and hands each asked-for growth to `at(k, dots)`: places, speeds (a unit of growth), the lattice.
 * Time is the growth itself, so while nothing has folded every dot moves in a straight line at its push: the map's own law.
 * `stick`: where much lies together, how strongly what meets is slowed to its neighbours' common speed (0: dark matter as the textbook has it, which
 * passes through itself; the map's own law, "stop where you meet", is the strongest of it). What speed is lost is kept as `hot`: the heat of falling in.
 */
function gather(cycle, { NX = 1024, steps = 60, first = 0.03, hairs, when, stick = 0, cool = 0.5 }, at) {
  const NY = NX / 2, N = NX * NY, amp = R.AMP.base * cycle.constants.gravity;
  const fine = finerRipples(cycle, NX, NY, hairs), [px, py] = pullOf(fine.re, fine.im, NX, NY);
  const x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), hot = new Float32Array(N);
  for (let i = 0; i < N; i += 1) {
    vx[i] = amp * px[i]; vy[i] = amp * py[i];
    x[i] = ((i % NX) + 0.5) / NX * W + first * vx[i]; y[i] = (((i / NX) | 0) + 0.5) / NY * H + first * vy[i];
  }
  const marks = [...new Set([first, ...when])].sort((p, q) => p - q).filter((g) => g >= first), top = marks[marks.length - 1];
  const every = [];
  for (let k = 1; k <= steps; k += 1) every.push(first * (top / first) ** (k / steps));
  const stops = [...new Set([...every.map((g) => +g.toFixed(6)), ...marks.map((g) => +g.toFixed(6))])].sort((p, q) => p - q);
  const wanted = new Map(when.map((g, k) => [+Math.max(first, g).toFixed(6), k]));
  const sx = NX / W, sy = NY / H, re = new Float64Array(N), im = new Float64Array(N);
  let g = first;
  if (wanted.has(+first.toFixed(6))) at(wanted.get(+first.toFixed(6)), { NX, NY, x, y, vx, vy, hot });
  for (const to of stops) {
    if (to <= g) continue;
    // Drift to the middle, kick with the pull there, drift to the end.
    const mid = Math.sqrt(g * to), half = mid - g;
    for (let i = 0; i < N; i += 1) { x[i] = fold(x[i] + half * vx[i], W); y[i] = fold(y[i] + half * vy[i], H); }
    re.fill(0); im.fill(0);
    for (let i = 0; i < N; i += 1) {
      const u = x[i] * sx - 0.5, v = y[i] * sy - 0.5, ix = Math.floor(u), iy = Math.floor(v), fx = u - ix, fy = v - iy;
      const xa = (ix + NX) % NX, xb = (ix + 1) % NX, ya = ((iy + NY) % NY) * NX, yb = ((iy + 1) % NY) * NX;
      re[ya + xa] += (1 - fx) * (1 - fy); re[ya + xb] += fx * (1 - fy); re[yb + xa] += (1 - fx) * fy; re[yb + xb] += fx * fy;
    }
    const lies = stick > 0 ? Float32Array.from(re) : null;
    fft(re, im, NX, NY);
    const [ax, ay] = pullOf(re, im, NX, NY), keep = (g / to) ** 1.5, by = (1 - keep) / mid;
    for (let i = 0; i < N; i += 1) {
      const u = x[i] * sx - 0.5, v = y[i] * sy - 0.5, ix = Math.floor(u), iy = Math.floor(v), fx = u - ix, fy = v - iy;
      const xa = (ix + NX) % NX, xb = (ix + 1) % NX, ya = ((iy + NY) % NY) * NX, yb = ((iy + 1) % NY) * NX;
      const a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy;
      vx[i] = vx[i] * keep + by * (ax[ya + xa] * a + ax[ya + xb] * b + ax[yb + xa] * c + ax[yb + xb] * d);
      vy[i] = vy[i] * keep + by * (ay[ya + xa] * a + ay[ya + xb] * b + ay[yb + xa] * c + ay[yb + xb] * d);
    }
    if (stick > 0) {
      const mx = new Float32Array(N), my = new Float32Array(N), over = Math.log(to / g), cools = Math.exp(-cool * over);
      for (let i = 0; i < N; i += 1) {
        const u = x[i] * sx - 0.5, v = y[i] * sy - 0.5, ix = Math.floor(u), iy = Math.floor(v), fx = u - ix, fy = v - iy;
        const xa = (ix + NX) % NX, xb = (ix + 1) % NX, ya = ((iy + NY) % NY) * NX, yb = ((iy + 1) % NY) * NX, a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy;
        mx[ya + xa] += a * vx[i]; mx[ya + xb] += b * vx[i]; mx[yb + xa] += c * vx[i]; mx[yb + xb] += d * vx[i];
        my[ya + xa] += a * vy[i]; my[ya + xb] += b * vy[i]; my[yb + xa] += c * vy[i]; my[yb + xb] += d * vy[i];
      }
      for (let i = 0; i < N; i += 1) {
        const u = x[i] * sx - 0.5, v = y[i] * sy - 0.5, ix = Math.floor(u), iy = Math.floor(v), fx = u - ix, fy = v - iy;
        const xa = (ix + NX) % NX, xb = (ix + 1) % NX, ya = ((iy + NY) % NY) * NX, yb = ((iy + 1) % NY) * NX, a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy;
        const m = lies[ya + xa] * a + lies[ya + xb] * b + lies[yb + xa] * c + lies[yb + xb] * d;
        hot[i] *= cools;
        if (m < 1.5) continue;
        const wx = (mx[ya + xa] * a + mx[ya + xb] * b + mx[yb + xa] * c + mx[yb + xb] * d) / m, wy = (my[ya + xa] * a + my[ya + xb] * b + my[yb + xa] * c + my[yb + xb] * d) / m;
        const holds = Math.exp(-stick * over * Math.min(1, (m - 1.5) / 3)), dx = vx[i] - wx, dy = vy[i] - wy;
        vx[i] = wx + dx * holds; vy[i] = wy + dy * holds; hot[i] += (dx * dx + dy * dy) * (1 - holds * holds);
      }
    }
    const rest = to - mid;
    for (let i = 0; i < N; i += 1) { x[i] = fold(x[i] + rest * vx[i], W); y[i] = fold(y[i] + rest * vy[i], H); }
    g = to;
    if (wanted.has(to)) at(wanted.get(to), { NX, NY, x, y, vx, vy, hot });
  }
}

/* ------------------------------------------------------------------ laying it down */
const near = (d, s) => d - s * Math.round(d / s);
/** A value on a lattice that goes round, `w` by `h`, read at a dot's place in its own. */
function reader(a, w, h) {
  return (u, v) => {
    const X = u * w - 0.5, Y = v * h - 0.5, ix = Math.floor(X), iy = Math.floor(Y), fx = X - ix, fy = Y - iy;
    const xa = (ix + w) % w, xb = (ix + 1) % w, ya = ((iy + h) % h) * w, yb = ((iy + 1) % h) * w;
    return (a[ya + xa] * (1 - fx) + a[ya + xb] * fx) * (1 - fy) + (a[yb + xa] * (1 - fx) + a[yb + xb] * fx) * fy;
  };
}
/** One great patch of sheet, larger than a sample can fill: its two triangles, square by square of the picture, each square its share. */
function patchOver(m, mu, mv, mm, li, le, w, h, a, b, d, e, all, VX, VY, hot, light, left) {
  for (const [p, q] of [[b, e], [d, e]]) {
    const area = Math.abs(p[0] * q[1] - p[1] * q[0]) / 2, each = (all / 2) / Math.max(area, 0.5), sign = p[0] * q[1] - p[1] * q[0] < 0 ? -1 : 1;
    const y0 = Math.max(0, Math.floor(a[1] + Math.min(0, p[1], q[1]))), y1 = Math.min(h - 1, Math.ceil(a[1] + Math.max(0, p[1], q[1])));
    for (let y = y0; y <= y1; y += 1) {
      // Where this row runs through the triangle.
      let lo = Infinity, hi = -Infinity; const Y = y + 0.5 - a[1];
      for (const [s, t] of [[[0, 0], p], [p, q], [q, [0, 0]]]) if ((s[1] <= Y && t[1] > Y) || (t[1] <= Y && s[1] > Y)) { const X = a[0] + s[0] + ((Y - s[1]) / (t[1] - s[1])) * (t[0] - s[0]); lo = Math.min(lo, X); hi = Math.max(hi, X); }
      for (let x = Math.max(0, Math.floor(lo)); x < Math.min(w, Math.ceil(hi)); x += 1) { const g = each * Math.max(0, Math.min(x + 1, hi) - Math.max(x, lo)); if (g <= 0) continue; const k = y * w + x; m[k] += g; mu[k] += g * VX; mv[k] += g * VY; mm[k] += g * (VX * VX + VY * VY + hot); li[k] += g * light; le[k] += g * left; }
    }
    void sign;
  }
}
/** What each dot carries at share `f`: how much of it is still out, the light of what burns there, and how much is left to burn. */
function carried(cycle, f, NX, NY) {
  const s = R.stateAt(cycle, f), N = NX * NY, out = { there: new Float32Array(N), light: new Float32Array(N), left: new Float32Array(N) };
  const goo = reader(Float32Array.from(s.gooIn, (v) => 1 - v), cycle.goo.cols, cycle.goo.rows);
  const burn = reader(Float32Array.from(s.friction, (v, i) => (s.matterIn[i] ? 0 : v)), cycle.matter.cols, cycle.matter.rows);
  const left = reader(Float32Array.from(s.potential, (v, i) => (s.matterIn[i] ? 0 : v)), cycle.matter.cols, cycle.matter.rows);
  for (let i = 0; i < N; i += 1) { const u = ((i % NX) + 0.5) / NX, v = (((i / NX) | 0) + 0.5) / NY; out.there[i] = goo(u, v); out.light[i] = burn(u, v); out.left[i] = left(u, v); }
  return out;
}
/**
 * The sheet laid on `w` by `h` squares over a window of the universe (`span` wide, its middle at `cx`, `cy`): for each square its
 * thickness against even, its heat (how unlike the speeds in it are), and what `carried` says, by weight.
 */
function lay(dots, what, w, h, { cx = W / 2, cy = H / 2, span = W, side = W, sideY = H, open = false, flat = false } = {}) {
  // (`flat`: places as they are, on a plane that does not go round.)
  const nearest = flat ? (d) => d : near;
  const { NX, NY, x, y, vx, vy } = dots, s = w / span, n = w * h, whole = span === W && !flat;
  const m = new Float32Array(n), mu = new Float64Array(n), mv = new Float64Array(n), mm = new Float64Array(n), li = new Float32Array(n), le = new Float32Array(n);
  const weight = (side / NX) * (sideY / NY) * s * s;
  // (`open`: a patch, which does not go round.)
  for (let r = 0; r < NY - (open ? 1 : 0); r += 1) for (let c = 0; c < NX - (open ? 1 : 0); c += 1) {
    const a = r * NX + c, b = r * NX + ((c + 1) % NX), d = ((r + 1) % NY) * NX + c, e = ((r + 1) % NY) * NX + ((c + 1) % NX);
    const there = what.there[a];
    if (there <= 0.004) continue;
    const ax = nearest(x[a] - cx, W) * s + w / 2, ay = nearest(y[a] - cy, H) * s + h / 2;
    const bx = nearest(x[b] - x[a], W) * s, by = nearest(y[b] - y[a], H) * s, dx = nearest(x[d] - x[a], W) * s, dy = nearest(y[d] - y[a], H) * s, ex = nearest(x[e] - x[a], W) * s, ey = nearest(y[e] - y[a], H) * s;
    if (!whole && (ax + Math.max(0, bx, dx, ex) < 0 || ax + Math.min(0, bx, dx, ex) >= w || ay + Math.max(0, by, dy, ey) < 0 || ay + Math.min(0, by, dy, ey) >= h)) continue;
    const most = Math.max(Math.abs(bx), Math.abs(by), Math.abs(dx), Math.abs(dy), Math.abs(ex), Math.abs(ey));
    if (!whole && most > 60 && there > 0) { patchOver(m, mu, mv, mm, li, le, w, h, [ax, ay], [bx, by], [dx, dy], [ex, ey], weight * there, vx[a], vy[a], dots.hot ? dots.hot[a] : 0, what.light[a], what.left[a]); continue; }
    const nu = Math.min(64, Math.max(1, Math.ceil(1.3 * Math.max(Math.hypot(bx, by), Math.hypot(ex - dx, ey - dy))))), nv = Math.min(64, Math.max(1, Math.ceil(1.3 * Math.max(Math.hypot(dx, dy), Math.hypot(ex - bx, ey - by)))));
    const each = (weight * there) / (nu * nv);
    for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) {
      const u = (i + 0.5) / nu, v = (j + 0.5) / nv, wa = (1 - u) * (1 - v), wb = u * (1 - v), wd = (1 - u) * v, we = u * v;
      const X = ax + bx * wb + dx * wd + ex * we - 0.5, Y = ay + by * wb + dy * wd + ey * we - 0.5;
      const VX = vx[a] * wa + vx[b] * wb + vx[d] * wd + vx[e] * we, VY = vy[a] * wa + vy[b] * wb + vy[d] * wd + vy[e] * we;
      const ix = Math.floor(X), iy = Math.floor(Y), fx = X - ix, fy = Y - iy;
      for (let q = 0; q < 4; q += 1) {
        let gx = ix + (q & 1), gy = iy + (q >> 1);
        if (whole) { gx = ((gx % w) + w) % w; gy = ((gy % h) + h) % h; } else if (gx < 0 || gy < 0 || gx >= w || gy >= h) continue;
        const p = each * (q & 1 ? fx : 1 - fx) * (q >> 1 ? fy : 1 - fy), k = gy * w + gx;
        m[k] += p; mu[k] += p * VX; mv[k] += p * VY; mm[k] += p * (VX * VX + VY * VY + (dots.hot ? dots.hot[a] : 0)); li[k] += p * what.light[a]; le[k] += p * what.left[a];
      }
    }
  }
  const heat = new Float32Array(n);
  // (Over the square and its neighbours: a thread one square wide still says how warm it is.)
  for (let gy = 0; gy < h; gy += 1) for (let gx = 0; gx < w; gx += 1) {
    let a = 0, b = 0, c = 0, d = 0;
    for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) { const k = ((gy + j + h) % h) * w + ((gx + i + w) % w); a += m[k]; b += mu[k]; c += mv[k]; d += mm[k]; }
    if (a > 1e-6) heat[gy * w + gx] = Math.max(0, d / a - (b * b + c * c) / (a * a));
  }
  return { w, h, mass: m, heat, light: li, left: le };
}

/**
 * THE MAP'S OWN PLACES, FINER: every dot of a finer lattice stands where the map's own law puts it (it stops where its patch first folds, slides, stops again), after the
 * finest ripples alone have gathered it a little with its neighbours. So the threads are the map's threads, and the galaxies stand on them. `hot`: the speed a dot
 * gave up where it stopped, squared (a dot that falls through has it as a crossing of streams instead).
 */
/**
 * A KNOT DRAWS IN. The map's law stops a dot where its patch has folded both ways, so what has folded twice lies about as a flat patch. It should go on
 * falling, to the middle of its own knot. `hubsOf`: once a cycle, for every square of the map's grid, the square its knot's middle began in (downhill in
 * the growth at which places fold the second way: the first to fold is the middle). Pure sums and comparisons: the same on every machine.
 */
const KNOT = { on: true, draw: 1.6, power: 1, least: 0.05 };
const HUBS = new WeakMap();
function hubsOf(cycle, F, amp) {
  if (HUBS.has(cycle.ripples)) return HUBS.get(cycle.ripples);
  const n = GW * GH, when = new Float64Array(n), even = new Float64Array(n), to = new Int32Array(n);
  for (let i = 0; i < n; i += 1) { const a = amp * F.a[i], b = amp * F.b[i], d = amp * F.d[i], l2 = (a + d) / 2 + Math.sqrt(((a - d) / 2) ** 2 + b * b); when[i] = -l2; }
  // (Run together over a square and its neighbours, twice: a knot has one middle, not five.)
  for (let pass = 0; pass < 2; pass += 1) { for (let y = 0; y < GH; y += 1) for (let x = 0; x < GW; x += 1) { let v = 0; for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) v += when[((y + j + GH) % GH) * GW + ((x + i + GW) % GW)] * (i === 0 ? 2 : 1) * (j === 0 ? 2 : 1); even[y * GW + x] = v / 16; } when.set(even); }
  for (let y = 0; y < GH; y += 1) for (let x = 0; x < GW; x += 1) { let best = y * GW + x; for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) { const k = ((y + j + GH) % GH) * GW + ((x + i + GW) % GW); if (when[k] > when[best] || (when[k] === when[best] && k < best)) best = k; } to[y * GW + x] = best; }
  for (let i = 0; i < n; i += 1) { let k = i; while (to[k] !== k) k = to[k]; to[i] = k; }
  HUBS.set(cycle.ripples, to);
  return to;
}
function onTheMap(cycle, dots, g) {
  const { NX, NY } = dots, N = NX * NY, amp = R.AMP.base * cycle.constants.gravity, f = C.timeOfGrowth(g);
  const re = new Float64Array(cycle.ripples), im = new Float64Array(GW * GH);
  fft(re, im, GW, GH);
  const grid = (part) => { const a = new Float64Array(GW * GH), b = new Float64Array(GW * GH); for (let i = 1; i < a.length; i += 1) { if (i % GW === GW / 2 || ((i / GW) | 0) === GH / 2) continue; const [kx, ky] = waves(GW, GH, i), [p, q] = part(kx, ky, kx * kx + ky * ky); a[i] = p * re[i] - q * im[i]; b[i] = p * im[i] + q * re[i]; } fft(a, b, GW, GH, true); return a; };
  const F = { px: grid((kx, ky, k2) => [0, kx / k2]), py: grid((kx, ky, k2) => [0, ky / k2]), a: grid((kx, ky, k2) => [-kx * kx / k2, 0]), b: grid((kx, ky, k2) => [-kx * ky / k2, 0]), d: grid((kx, ky, k2) => [-ky * ky / k2, 0]) };
  const x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), hot = new Float32Array(N), out = new Float64Array(5);
  const hubs = KNOT.on ? hubsOf(cycle, F, amp) : null, where = new Map();
  // Where a square of the map's grid has come to, by the same law.
  const hubAt = (k) => { let p = where.get(k); if (!p) { const a = amp * F.a[k], b = amp * F.b[k], d = amp * F.d[k], px = amp * F.px[k], py = amp * F.py[k], m = (a + d) / 2, r = Math.sqrt(((a - d) / 2) ** 2 + b * b), d1 = m - r < 0 ? -1 / (m - r) : Infinity, d2 = m + r < 0 ? -1 / (m + r) : Infinity; let ex = b, ey = m + r - a; const l = Math.hypot(ex, ey); if (l > 1e-12) { ex /= l; ey /= l; } else { ex = a >= d ? 1 : 0; ey = 1 - ex; } const t = Math.min(g, d1), along = Math.max(0, Math.min(g, d2) - d1) * (px * ex + py * ey) || 0; p = { x: ((k % GW) / GW) * W + t * px + along * ex, y: (((k / GW) | 0) / GH) * H + t * py + along * ey }; where.set(k, p); } return p; };
  for (let i = 0; i < N; i += 1) {
    const u = fold(dots.x[i], W), v = fold(dots.y[i], H), X = (u / W) * GW, Y = (v / H) * GH, ix = Math.floor(X), iy = Math.floor(Y), fx = X - ix, fy = Y - iy;
    const xa = ix % GW, xb = (ix + 1) % GW, ya = (iy % GH) * GW, yb = ((iy + 1) % GH) * GW, wa = (1 - fx) * (1 - fy), wb = fx * (1 - fy), wc = (1 - fx) * fy, wd = fx * fy;
    let n = 0; for (const k of [F.px, F.py, F.a, F.b, F.d]) out[n++] = amp * (k[ya + xa] * wa + k[ya + xb] * wb + k[yb + xa] * wc + k[yb + xb] * wd);
    const [px, py, a, b, d] = out, mean = (a + d) / 2, spread = Math.sqrt(((a - d) / 2) ** 2 + b * b), l1 = mean - spread, l2 = mean + spread;
    let ex = b, ey = l2 - a; const len = Math.hypot(ex, ey);
    if (len > 1e-12) { ex /= len; ey /= len; } else { ex = a >= d ? 1 : 0; ey = 1 - ex; }
    const d1 = l1 < 0 ? -1 / l1 : Infinity, d2 = l2 < 0 ? -1 / l2 : Infinity, slide = px * ex + py * ey;
    if (g <= d1) { x[i] = u + g * px; y[i] = v + g * py; vx[i] = px; vy[i] = py; continue; }
    const along = (Math.min(g, d2) - d1) * slide;
    x[i] = u + d1 * px + along * ex; y[i] = v + d1 * py + along * ey;
    hot[i] = px * px + py * py - slide * slide;
    if (g < d2) { vx[i] = slide * ex; vy[i] = slide * ey; } else {
      hot[i] += slide * slide;
      if (hubs !== null) {
        const h = hubAt(hubs[(Math.round(Y) % GH) * GW + (Math.round(X) % GW)]), left = Math.max(KNOT.least, 1 / (1 + KNOT.draw * (g / d2 - 1)) ** KNOT.power);
        x[i] = h.x + near(x[i] - h.x, W) * left; y[i] = h.y + near(y[i] - h.y, H) * left; hot[i] *= 1 + 2 * (1 - left);
      }
    }
  }
  for (let i = 0; i < N; i += 1) { x[i] = fold(x[i], W); y[i] = fold(y[i], H); }
  void f;
  return { NX, NY, x, y, vx, vy, hot };
}

/**
 * THREADS DRAW TOGETHER. The map's law stops each dot where its OWN patch folds, so a thread's dots stop beside one another and not on one line: a flat ribbon, and where threads
 * meet a flat triangle. Here all of them take a few steps towards where most lies near by (each step: the thickness about it, run together over `reach`, and up its slope; the
 * reach shrinks). Ridges become lines, their crossings become knots, hollows hardly move. The steps are a field over the map, so the galaxies take the very same steps.
 * Only + - x / on a grid: the same on every machine.
 */
const DRAW = { on: true, grid: 512, reach: [8, 5, 5, 4], gain: 0.8, from: 1.2, full: 3, most: 0.9, /** How much of its own place each keeps: so a knot has room inside it, and a rope a body. */ keep: 0.33 };
function runTogether(a, w, h, r, tmp) {
  const n = 1 / (2 * r + 1);
  for (let pass = 0; pass < 2; pass += 1) {
    for (let y = 0; y < h; y += 1) { let s = 0; const o = y * w; for (let i = -r; i <= r; i += 1) s += a[o + ((i + w) % w)]; for (let x = 0; x < w; x += 1) { tmp[o + x] = s * n; s += a[o + ((x + r + 1) % w)] - a[o + ((x - r + w) % w)]; } }
    for (let x = 0; x < w; x += 1) { let s = 0; for (let i = -r; i <= r; i += 1) s += tmp[((i + h) % h) * w + x]; for (let y = 0; y < h; y += 1) { a[y * w + x] = s * n; s += tmp[((y + r + 1) % h) * w + x] - tmp[((y - r + h) % h) * w + x]; } }
  }
}
function drawTogether(dots, draw = DRAW) {
  const w = draw.grid, h = w / 2, { x, y, hot } = dots, N = x.length, each = (w * h) / N, tmp = new Float64Array(w * h), fields = [], x0 = Float32Array.from(x), y0 = Float32Array.from(y);
  for (const r of draw.reach) {
    const a = new Float64Array(w * h), sx = new Float32Array(w * h), sy = new Float32Array(w * h);
    for (let i = 0; i < N; i += 1) { const u = x[i] * w - 0.5, v = (y[i] / H) * h - 0.5, ix = Math.floor(u), iy = Math.floor(v), fx = u - ix, fy = v - iy, xa = (ix + w) % w, xb = (ix + 1) % w, ya = ((iy + h) % h) * w, yb = ((iy + 1) % h) * w; a[ya + xa] += each * (1 - fx) * (1 - fy); a[ya + xb] += each * fx * (1 - fy); a[yb + xa] += each * (1 - fx) * fy; a[yb + xb] += each * fx * fy; }
    runTogether(a, w, h, r, tmp);
    // Up the slope by as far as lies most (the spread of what was run together, squared, over the thickness), never further than its reach.
    const wide = (2 * ((2 * r + 1) ** 2 - 1)) / 12;
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const k = j * w + i, m = a[k], part = Math.min(1, Math.max(0, (m - draw.from) / (draw.full - draw.from))) * draw.gain; if (part <= 0) continue; let gx = (wide * (a[j * w + ((i + 1) % w)] - a[j * w + ((i + w - 1) % w)])) / 2 / m, gy = (wide * (a[((j + 1) % h) * w + i] - a[((j + h - 1) % h) * w + i])) / 2 / m; const long = Math.sqrt(gx * gx + gy * gy), top = r * draw.most; if (long > top) { gx *= top / long; gy *= top / long; } sx[k] = (gx * part) / w; sy[k] = (gy * part) / w; }
    const X = (px, py) => at4(sx, w, h, px, py), Y = (px, py) => at4(sy, w, h, px, py);
    for (let i = 0; i < N; i += 1) { const u = x[i] * w - 0.5, v = (y[i] / H) * h - 0.5, p = X(u, v), q = Y(u, v); x[i] = fold(x[i] + p, W); y[i] = fold(y[i] + q, H); if (hot) hot[i] *= 1 + Math.min(0.6, 60 * Math.sqrt(p * p + q * q)); }
    fields.push([sx, sy]);
  }
  if (draw.keep > 0) for (let i = 0; i < N; i += 1) { x[i] = fold(x[i] + draw.keep * near(x0[i] - x[i], W), W); y[i] = fold(y[i] + draw.keep * near(y0[i] - y[i], H), H); }
  return { w, h, fields };
}
const at4 = (a, w, h, u, v) => { const ix = Math.floor(u), iy = Math.floor(v), fx = u - ix, fy = v - iy, xa = (ix + w) % w, xb = (ix + 1) % w, ya = ((iy + h) % h) * w, yb = ((iy + 1) % h) * w; return (a[ya + xa] * (1 - fx) + a[ya + xb] * fx) * (1 - fy) + (a[yb + xa] * (1 - fx) + a[yb + xb] * fx) * fy; };

module.exports = { DRAW, drawTogether, at4, KNOT, onTheMap, R, C, W, H, fft, waves, HAIRS, finerRipples, gather, carried, lay, reader, near, fold };
