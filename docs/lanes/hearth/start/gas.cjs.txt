/*
 * THE GAS OF ONE GALAXY, moving: thin cold gas turns with the galaxy and runs into the arms the site already has (`layout.ts`), is braked there, piles up, falls together
 * under its own weight, and where it is thick enough suns are born, drift on, and blow it apart again. Nothing is placed by hand: lanes, sparks, spurs and bubbles are what comes out.
 *   node Temp/GALAXY/gas.cjs <out.maps.gz> --n 456 --patch 5974 [--M 512] [--dots 400000] [--steps 360] [--gasy 0.1] [--cold 0.035] [--arm 0.022]
 * Lengths in the galaxy's radius, speeds in its turning speed. Maps kept: gas, blue (young suns), spark (being born), mid (suns a while old), hair (the gas's own paths), old, arm.
 */
'use strict';
const fs = require('node:fs'), zlib = require('node:zlib'), path = require('node:path');
const { lib, random } = require('../THE-VIEW/load.cjs');
const { who } = require('./who.cjs');
const BOX = Number(process.env.BOX || 2.8), TAU = Math.PI * 2;

function blur(a, M, times = 1) {
  const b = new Float32Array(M * M);
  for (let t = 0; t < times; t += 1) {
    for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const i = y * M + x; b[i] = 0.5 * a[i] + 0.25 * (a[y * M + ((x + 1) % M)] + a[y * M + ((x + M - 1) % M)]); }
    for (let y = 0; y < M; y += 1) { const u = ((y + 1) % M) * M, d = ((y + M - 1) % M) * M, r = y * M; for (let x = 0; x < M; x += 1) a[r + x] = 0.5 * b[r + x] + 0.25 * (b[u + x] + b[d + x]); }
  }
  return a;
}

/** How long the maps' one is, in the galaxy's own units: its radius; a dwarf's smear is longer than what it is dealt as. */
const unitOf = (kind) => lib('cyclical/layout.ts').RADIUS[kind] * (kind === 'dwarf' ? 1.5 : 1);
/** `opts`: the numbers above; `each(step, maps)`: asked at the steps in `keep`. */
function make(g, opts = {}) {
  const o = { M: 512, dots: 400000, steps: 360, dt: 0.012, hair: 1, hidden: 0.07, shine: 0.32, gasy: 0.1, cold: 0.035, arm: 0.022, core: 0.12, turnOver: 0.98, thick: 1.9, /* the life: `young` 1: it begins as loose lumps falling together, no arms yet (they come between `armsFrom` and `armsBy`); `discs`: so many old suns as dots of their own; `guest`: a passing galaxy's weight, `at` when it is nearest, `gap` how near */ young: 0, armsFrom: 0, armsBy: 0.4, discs: 0, guest: 0, at: 1.2, gap: 0.8, pace: 1.5, fade: 0, knots: 0, great: 0, /* what of the gas is left once it has settled (the rest is suns by then) */ gasTo: 0, blowTo: 0, births: 2.2, blow: 0.9, brake: 30, keep: [], ...opts };
  const { M } = o, N = o.dots, rnd = random((g.seed ^ 0x51f3) | 0), { fft2 } = lib('cyclical/fft.ts'), L = lib('cyclical/layout.ts'), F = lib('cyclical/field.ts');
  const spiral = g.kind === 'spiral', arms = g.arms, RU = unitOf(g.kind), cell = BOX / M, at = (v) => ((v / BOX + 0.5) * M);
  const normal = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(rnd() * TAU);
  const speed = (r) => r / Math.sqrt(r * r + o.core * o.core);
  // (A dwarf turns like a wheel, slowly.)
  const vc = spiral ? speed : (r) => 0.35 * r;
  // The arms turn as one piece; out to `turnOver` the gas goes round faster than they do, so it runs into their inner edge.
  const wheel = spiral ? vc(o.turnOver) / o.turnOver : 0.35, W = -wheel;
  // What stays where it is, seen from the arms: their pull and the old suns' light.
  const pot = new Float32Array(M * M), old = new Float32Array(M * M), armMap = new Float32Array(M * M), rich = new Float32Array(M * M).fill(0.5);
  const lump = (() => { const w = Array.from({ length: 26 }, () => { const a = rnd() * TAU, k = 7 + 34 * rnd(); return [Math.cos(a) * k, Math.sin(a) * k, rnd() * TAU, 1 / Math.sqrt(k)]; }); return (x, z) => w.reduce((s, [a, b, c, m]) => s + m * Math.sin(a * x + b * z + c), 0) / 1.4; })();
  const lines = [];
  if (spiral) { for (let k = 0; k < arms.arms; k += 1) lines.push({ k, sin: Math.sin((arms.each[k].pitch * Math.PI) / 180), bright: arms.each[k].bright, reach: arms.each[k].reach, from: Math.max(0.16, arms.bar) }); }
  const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const field = F.fieldFor(g.kind, g.seed, RU, 'young'), read = {};
  for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) {
    const i = y * M + x, X = (x + 0.5) * cell - BOX / 2, Z = (y + 0.5) * cell - BOX / 2, r = Math.hypot(X, Z), th = Math.atan2(Z, X);
    let pull = 0, bump = 0, wide = 1e-6, poor = 0.5e-6;
    for (const l of lines) {
      const alive = ease(l.from * 0.7, l.from * 1.5, r) * (1 - ease(l.reach * 0.96, l.reach + 0.18, r)); if (alive <= 0) continue;
      let d = th - L.armAngle(arms, l.k, r * RU, 1); d -= TAU * Math.round(d / TAU);
      const side = r * l.sin * d, w = 0.055 + 0.05 * r, b = alive * (0.45 + 0.55 * l.bright) * Math.exp(-(side * side) / (2 * w * w));
      { const c = Math.exp(-(side * side) / 0.03) * alive; wide += c; poor += c * field.lump(l.k, r * RU); }
      pull = Math.max(pull, b * (0.5 + 0.5 * ease(0.1, 0.5, r))); bump = Math.max(bump, b);
    }
    let bar = 0;
    if (arms.bar > 0) { const c = Math.cos(arms.turn), s = Math.sin(arms.turn), u = (X * c + Z * s) / arms.bar, v = ((Z * c - X * s) / arms.bar) * 2.6; bar = Math.exp(-(u * u + v * v) * 1.6); }
    pot[i] = -o.arm * pull - 0.05 * bar - (spiral ? 0 : 0.03 * field.at(X * RU, 0, Z * RU, read).stars / 0.35); armMap[i] = bump; rich[i] = poor / wide;
    const s = field.at(X * RU, 0, Z * RU, read).stars;
    const heap = spiral ? 1 : 0.35 + 1.1 * Math.max(0, 0.5 + 0.5 * Math.tanh(1.5 * lump(X * 0.6, Z * 0.6)));
    old[i] = spiral ? Math.exp(-r / 0.3) * (0.62 + 0.75 * bump) * (1 - ease(0.95, 1.3, r)) + 0.5 * bar : s * heap;
  }
  // The suns one can visit stand in crowds, and a crowd has weight: it draws the gas a little (`knots`).
  if (o.knots) { const b = g.built(), n = b.structure.chart.core, a = new Float32Array(M * M); for (const v of b.systems.slice(0, n)) { const u = at(v.x / RU) | 0, w = at(v.z / RU) | 0; if (u >= 0 && w >= 0 && u < M && w < M && Math.hypot(v.x, v.z) > 0.2 * RU) a[w * M + u] += 1; } blur(a, M, Math.round(26 * (M / 512) ** 2)); let top = 0; for (const v of a) top = Math.max(top, v); for (let i = 0; i < M * M; i += 1) pot[i] -= (o.knots * a[i]) / top; }
  const ax = new Float32Array(M * M), az = new Float32Array(M * M);
  for (let y = 1; y < M - 1; y += 1) for (let x = 1; x < M - 1; x += 1) { const i = y * M + x; ax[i] = -(pot[i + 1] - pot[i - 1]) / (2 * cell); az[i] = -(pot[i + M] - pot[i - M]) / (2 * cell); }

  // The gas as it comes: a thin sheet, uneven as clouds are, none in the very middle of a grown one.
  const px = new Float32Array(N), pz = new Float32Array(N), vx = new Float32Array(N), vz = new Float32Array(N);
  const lumps = Array.from({ length: 11 }, () => { const r = 0.12 + 0.8 * Math.sqrt(rnd()), t = rnd() * TAU, w = 0.055 + 0.11 * rnd() ** 1.5; return { x: r * Math.cos(t), z: r * Math.sin(t), w, much: w * (0.6 + rnd()), vx: normal() * 0.2, vz: normal() * 0.2, turns: 0.35 + 0.5 * rnd() }; }), all = lumps.reduce((q, l) => q + l.much, 0);
  const fromLumps = (i) => { let v = rnd() * all, k = 0; while (k < lumps.length - 1 && (v -= lumps[k].much) > 0) k += 1; const l = lumps[k], x = l.x + normal() * l.w, z = l.z + normal() * l.w * 0.7, r = Math.hypot(x, z) || 1e-6, V = -vc(r) * l.turns - W * r; px[i] = x; pz[i] = z; vx[i] = (-z / r) * V + l.vx; vz[i] = (x / r) * V + l.vz; };
  for (let i = 0; i < N; i += 1) {
    if (rnd() < o.young) { fromLumps(i); continue; }
    for (;;) {
      let x, z;
      if (spiral) { const r = Math.sqrt(rnd()) * 1.16, t = rnd() * TAU; x = r * Math.cos(t); z = r * Math.sin(t); if (rnd() > Math.exp(-((r / 0.72) ** 2)) * ease(0.05, 0.2, r) + 0.1 * ease(0.1, 0.3, r) * (1 - ease(1, 1.16, r))) continue; }
      else { x = (rnd() - 0.5) * 2.4; z = (rnd() - 0.5) * 2.4; if (rnd() > field.at(x * RU, 0, z * RU, read).gas * 1.2) continue; }
      if (rnd() > (spiral ? 0.55 + 0.45 * Math.tanh(1.6 * lump(x, z)) : Math.max(0.02, 0.5 + 0.5 * Math.tanh(2.6 * lump(x, z) - 0.7)))) continue;
      px[i] = x; pz[i] = z; break;
    }
    const r = Math.hypot(px[i], pz[i]) || 1e-6, v = -(vc(r)) - W * r;
    vx[i] = (-pz[i] / r) * v + normal() * o.cold * 0.5; vz[i] = (px[i] / r) * v + normal() * o.cold * 0.5;
  }
  // The suns born on the way.
  const MOST = 260000, sx = new Float32Array(MOST), sz = new Float32Array(MOST), svx = new Float32Array(MOST), svz = new Float32Array(MOST), born = new Float32Array(MOST), lot = new Float32Array(MOST); let suns = 0;
  /* Suns are born in crowds, few of them great (`great` 1; 0: all alike): a crowd is who is born near by at about one time. */
  const crowd = (x, z, t) => { let n = Math.imul(Math.floor(x / 0.055) + 911, 374761393) ^ Math.imul(Math.floor(z / 0.055) + 577, 668265263) ^ Math.imul(Math.floor(t / 0.16), 1274126177) ^ g.seed; n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const each = o.gasy / N, spent = () => (o.gasTo ? 1 + (o.gasTo / o.gasy - 1) * ease(o.armsFrom * 0.5, o.armsBy * 0.8, time) : 1), blowNow = () => (o.blowTo ? o.blow + (o.blowTo - o.blow) * ease(o.armsFrom * 0.5, o.armsBy * 0.8, time) : o.blow), area = cell * cell, rho = new Float32Array(M * M), mx = new Float32Array(M * M), mz = new Float32Array(M * M), gx = new Float32Array(M * M), gz = new Float32Array(M * M), smooth = new Float32Array(M * M);
  const re = new Float64Array(M * M), im = new Float64Array(M * M), bubbles = [];
  const K = (i) => ((i < M / 2 ? i : i - M) * TAU) / BOX;
  // How thick the gas is on the way round at each distance, as it came: what is `thick` is thick against this.
  const rings = Math.round(34 * BOX), usual = new Float32Array(rings), ringOf = (r) => Math.min(rings - 1, (r / (BOX / 2)) * rings) | 0;
  const cut = 1 - Math.exp(-o.brake * o.dt), spinC = Math.cos(-2 * W * o.dt), spinS = Math.sin(-2 * W * o.dt), frames = [];
  let time = 0;
  const guestAt = (t) => { if (!o.guest) return null; const u = t - o.at, b = o.gap, V = o.pace, x0 = b, z0 = -V * u, turn = -W * t, c = Math.cos(turn), q = Math.sin(turn), x = x0 * c - z0 * q, z = x0 * q + z0 * c, r = Math.hypot(x, z), pull = -o.guest / (r * r + 0.04) ** 1.5; return { x, z, hx: -pull * x, hz: -pull * z }; };
  const tideOn = (G, x, z) => { const dx = x - G.x, dz = z - G.z, f = -o.guest / (dx * dx + dz * dz + 0.04) ** 1.5; tide[0] = f * dx - G.hx; tide[1] = f * dz - G.hz; }, tide = [0, 0];
  // Old suns as dots of their own, on their rounds: only so can they be thrown.
  const oldN = o.discs, qx = new Float32Array(oldN), qz = new Float32Array(oldN), qvx = new Float32Array(oldN), qvz = new Float32Array(oldN);
  for (let i = 0; i < oldN; i += 1) { let r; do r = -0.27 * Math.log(rnd() * rnd() + 1e-9); while (r > 1.05); const t = rnd() * TAU, x = r * Math.cos(t), z = r * Math.sin(t), v = -vc(r) - W * r; qx[i] = x; qz[i] = z; qvx[i] = (-z / r) * v + normal() * 0.07; qvz[i] = (x / r) * v + normal() * 0.07; }
  const goOn = (X, Z, VX, VZ, i, dt, A, G) => { const x = X[i], z = Z[i], r = Math.hypot(x, z) + 1e-6, V = vc(r), c0 = -(V * V) / (r * r) + W * W, u = at(x) - 0.5, v = at(z) - 0.5; let ex = A * pick(ax, u, v), ez = A * pick(az, u, v); if (G) { tideOn(G, x, z); ex += tide[0]; ez += tide[1]; } const wx = VX[i] + (ex + x * c0) * dt, wz = VZ[i] + (ez + z * c0) * dt; VX[i] = wx * spinC - wz * spinS; VZ[i] = wx * spinS + wz * spinC; X[i] = x + VX[i] * dt; Z[i] = z + VZ[i] * dt; };
  function lay() {
    rho.fill(0); mx.fill(0); mz.fill(0);
    for (let i = 0; i < N; i += 1) {
      const u = at(px[i]) - 0.5, v = at(pz[i]) - 0.5, x = Math.floor(u), y = Math.floor(v); if (x < 0 || y < 0 || x >= M - 1 || y >= M - 1) continue;
      const fx = u - x, fy = v - y, k = y * M + x, a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy;
      rho[k] += a; rho[k + 1] += b; rho[k + M] += c; rho[k + M + 1] += d;
      mx[k] += a * vx[i]; mx[k + 1] += b * vx[i]; mx[k + M] += c * vx[i]; mx[k + M + 1] += d * vx[i];
      mz[k] += a * vz[i]; mz[k + 1] += b * vz[i]; mz[k + M] += c * vz[i]; mz[k + M + 1] += d * vz[i];
    }
  }
  const armsNow = () => (spiral ? ease(o.armsFrom, o.armsBy, time) : 1);
  function forces() {
    const A = armsNow();
    const scale = (each * spent()) / area;
    for (let i = 0; i < M * M; i += 1) smooth[i] = rho[i] * scale;
    blur(smooth, M, 2);
    for (let i = 0; i < M * M; i += 1) { re[i] = smooth[i]; im[i] = 0; }
    fft2(re, im, M, M);
    for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) {
      const i = y * M + x, kx = K(x), kz = K(y), k = Math.hypot(kx, kz);
      if (k === 0) { re[i] = im[i] = 0; continue; }
      // Force = -grad(phi), phi = -2 pi G s / k; the two ways in one turn back (x real, z imaginary): i k (2 pi / k) s.
      const f = (TAU / k) * Math.exp(-k * 0.01), a = re[i] * f, b = im[i] * f, fxr = -b * kx, fxi = a * kx, fzr = -b * kz, fzi = a * kz;
      re[i] = fxr - fzi; im[i] = fxi + fzr;
    }
    fft2(re, im, M, M, true);
    const c2 = o.cold * o.cold, floor = 0.0012;
    for (let y = 1; y < M - 1; y += 1) for (let x = 1; x < M - 1; x += 1) {
      const i = y * M + x, s = smooth[i] + floor, w = 1 / (2 * cell * s);
      gx[i] = A * ax[i] + re[i] - c2 * (smooth[i + 1] - smooth[i - 1]) * w; gz[i] = A * az[i] + im[i] - c2 * (smooth[i + M] - smooth[i - M]) * w;
    }
    // What the newest suns blow apart.
    for (const b of bubbles) {
      const u = at(b.x), v = at(b.z), q = b.reach / cell, x0 = Math.max(1, Math.floor(u - q)), x1 = Math.min(M - 2, Math.ceil(u + q)), y0 = Math.max(1, Math.floor(v - q)), y1 = Math.min(M - 2, Math.ceil(v + q));
      for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) { const dx = x + 0.5 - u, dy = y + 0.5 - v, d = Math.hypot(dx, dy); if (d >= q || d < 0.3) continue; const p = (b.push * (1 - d / q)) / d; gx[y * M + x] += dx * p; gz[y * M + x] += dy * p; }
    }
  }
  const pick = (a, u, v) => { const x = Math.floor(u), y = Math.floor(v); if (x < 0 || y < 0 || x >= M - 1 || y >= M - 1) return 0; const fx = u - x, fy = v - y, k = y * M + x; return (a[k] * (1 - fx) + a[k + 1] * fx) * (1 - fy) + (a[k + M] * (1 - fx) + a[k + M + 1] * fx) * fy; };
  lay(); forces();
  { const many = new Float32Array(rings); for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const r = ringOf(Math.hypot((x + 0.5) * cell - BOX / 2, (y + 0.5) * cell - BOX / 2)); usual[r] += smooth[y * M + x]; many[r] += 1; } for (let r = 0; r < rings; r += 1) usual[r] = Math.max(0.0015, usual[r] / Math.max(1, many[r])); }
  function maps() {
    const to = { gas: new Float32Array(M * M), blue: new Float32Array(M * M), spark: new Float32Array(M * M), mid: new Float32Array(M * M) };
    for (let i = 0; i < M * M; i += 1) to.gas[i] = (rho[i] * each) / area;
    blur(to.gas, M, 1);
    const put = (a, x, z, m) => { const u = at(x) - 0.5, v = at(z) - 0.5, X = Math.floor(u), Y = Math.floor(v); if (X < 0 || Y < 0 || X >= M - 1 || Y >= M - 1) return; const fx = u - X, fy = v - Y, k = Y * M + X; a[k] += m * (1 - fx) * (1 - fy); a[k + 1] += m * fx * (1 - fy); a[k + M] += m * (1 - fx) * fy; a[k + M + 1] += m * fx * fy; };
    for (let i = 0; i < Math.min(suns, MOST); i += 1) { const age = time - born[i]; put(to.blue, sx[i], sz[i], ease(o.hidden * 0.3, o.hidden, age) * Math.exp(-age / o.shine) * (o.great ? 0.4 + 2.6 * lot[i] ** 3.4 : 1)); if (age < 0.05) put(to.spark, sx[i], sz[i], (1 - age / 0.05) * (o.great ? 0.12 + 7 * lot[i] ** 8 : 1)); put(to.mid, sx[i], sz[i], Math.exp(-age / 0.9)); }
    if (oldN) { to.old = new Float32Array(M * M); for (let i = 0; i < oldN; i += 1) put(to.old, qx[i], qz[i], 1); { const G = guestAt(time); if (G) for (let i = 0; i < oldN * o.guest * 0.5; i += 1) { const r = -0.05 * Math.log(rnd() * rnd() + 1e-9), t = rnd() * TAU; put(to.old, G.x + r * Math.cos(t), G.z + r * Math.sin(t) * 0.7, 1); } }
      blur(to.old, M, 6); }
    blur(to.blue, M, 2); blur(to.mid, M, 5); blur(to.spark, M, 1);
    return to;
  }
  for (let step = 0; step < o.steps; step += 1) {
    const { dt } = o; time += dt; const A = armsNow(), G = guestAt(time);
    // The arms' pull comes on gently.
    for (let i = 0; i < N; i += 1) {
      const u = at(px[i]) - 0.5, v = at(pz[i]) - 0.5, x = px[i], z = pz[i], r = Math.hypot(x, z) + 1e-6, V = vc(r), pullIn = -(V * V) / r;
      const X = Math.floor(u), Y = Math.floor(v); let fx = 0, fz = 0, ux = vx[i], uz = vz[i], s = 0;
      if (X >= 0 && Y >= 0 && X < M - 1 && Y < M - 1) {
        const p = u - X, q = v - Y, k = Y * M + X, a = (1 - p) * (1 - q), b = p * (1 - q), c = (1 - p) * q, d = p * q;
        fx = a * gx[k] + b * gx[k + 1] + c * gx[k + M] + d * gx[k + M + 1]; fz = a * gz[k] + b * gz[k + 1] + c * gz[k + M] + d * gz[k + M + 1];
        const m = a * rho[k] + b * rho[k + 1] + c * rho[k + M] + d * rho[k + M + 1];
        if (m > 0) { ux = (a * mx[k] + b * mx[k + 1] + c * mx[k + M] + d * mx[k + M + 1]) / m; uz = (a * mz[k] + b * mz[k + 1] + c * mz[k + M] + d * mz[k + M + 1]) / m; }
        s = a * smooth[k] + b * smooth[k + 1] + c * smooth[k + M] + d * smooth[k + M + 1];
      }
      let wx = vx[i] + (ux - vx[i]) * cut, wz = vz[i] + (uz - vz[i]) * cut;
      if (G) { tideOn(G, x, z); fx += tide[0]; fz += tide[1]; }
      const c0 = pullIn / r + W * W; wx += (fx + x * c0) * dt; wz += (fz + z * c0) * dt;
      vx[i] = wx * spinC - wz * spinS; vz[i] = wx * spinS + wz * spinC;
      px[i] = x + vx[i] * dt; pz[i] = z + vz[i] * dt;
      const luck = spiral && X >= 0 && Y >= 0 && X < M && Y < M ? rich[Y * M + X] : 0.6, over = s / (o.thick * (1.45 - 0.75 * luck) * usual[ringOf(r)]);
      if (over > 1 && step > 25 && rnd() < o.births * (o.fade ? Math.exp(-time / o.fade) : 1) * dt * Math.min(6, over * over) * 0.35 * (o.great ? 0.05 + 2.1 * luck ** 1.8 : 0.25 + 1.35 * luck)) {
        const k = suns % MOST; suns += 1; sx[k] = px[i]; sz[k] = pz[i]; svx[k] = vx[i] + normal() * 0.022; svz[k] = vz[i] + normal() * 0.022; born[k] = time; lot[k] = o.great ? crowd(px[i], pz[i], time) : 0.5;
        if (rnd() < 0.006) bubbles.push({ x: px[i], z: pz[i], until: time + 0.1, reach: 0.02 + 0.05 * rnd() ** 2, push: 4 * blowNow() });
      }
    }
    for (let i = 0; i < Math.min(suns, MOST); i += 1) goOn(sx, sz, svx, svz, i, dt, A, G);
    for (let i = 0; i < oldN; i += 1) goOn(qx, qz, qvx, qvz, i, dt, A, G);
    for (let k = bubbles.length - 1; k >= 0; k -= 1) if (bubbles[k].until < time) bubbles.splice(k, 1);
    lay(); forces();
    if (o.keep.includes(step + 1)) frames.push(maps());
    if (o.each) o.each(step + 1, () => ({ M, H: M, box: BOX, old, arm: armMap, hair: null, ...maps() }), time);
  }
  const m = maps();
  // The gas's own paths, seen from the arms: an even grain smeared along them.
  const flowX = Float32Array.from(mx), flowZ = Float32Array.from(mz), many = Float32Array.from(rho); blur(flowX, M, 3); blur(flowZ, M, 3); blur(many, M, 3);
  for (let i = 0; i < M * M; i += 1) { const w = 1 / Math.max(1e-6, many[i]); flowX[i] *= w; flowZ[i] *= w; if (many[i] < 0.02) { const x = ((i % M) + 0.5) * cell - BOX / 2, z = (Math.floor(i / M) + 0.5) * cell - BOX / 2; flowX[i] = z; flowZ[i] = -x; } }
  const H = 2 * M, grain = new Float32Array(H * H); for (let i = 0; i < grain.length; i += 1) grain[i] = rnd() < 0.16 ? rnd() : 0;
  blur(grain, H, 2);
  const hair = new Float32Array(H * H);
  if (o.hair) for (let y = 0; y < H; y += 1) for (let x = 0; x < H; x += 1) {
    let sum = 0, w = 0;
    for (const way of [1, -1]) { let u = x, v = y; for (let s = 0; s < 46; s += 1) { const a = pick(flowX, u / 2, v / 2), b = pick(flowZ, u / 2, v / 2), l = Math.hypot(a, b) || 1; u += (way * a) / l; v += (way * b) / l; const X = Math.round(u), Y = Math.round(v); if (X < 0 || Y < 0 || X >= H || Y >= H) break; const h = 1 - s / 46; sum += grain[Y * H + X] * h; w += h; } }
    hair[y * H + x] = w ? sum / w : 0;
  }
  return { M, H, box: BOX, old, ...m, arm: armMap, hair, frames, suns, bubbles: bubbles.length };
}
const NAMES = ['gas', 'blue', 'spark', 'mid', 'old', 'arm'];
function save(file, m) { const f16 = (a) => { let top = 0; for (const v of a) if (v > top) top = v; const b = Buffer.alloc(4 + a.length * 2); b.writeFloatLE(top, 0); for (let i = 0; i < a.length; i += 1) b.writeUInt16LE(Math.round(Math.sqrt(Math.max(0, a[i]) / (top || 1)) * 65535), 4 + i * 2); return b; }; const head = Buffer.alloc(8); head.writeUInt32LE(m.M, 0); head.writeUInt32LE(m.H, 4); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, zlib.gzipSync(Buffer.concat([head, ...NAMES.map((k) => f16(m[k])), f16(m.hair)]), { level: 5 })); }
function read(file) { const b = zlib.gunzipSync(fs.readFileSync(file)), M = b.readUInt32LE(0), H = b.readUInt32LE(4), m = { M, H, box: BOX }; let p = 8; for (const k of [...NAMES, 'hair']) { const n = k === 'hair' ? H * H : M * M, top = b.readFloatLE(p); p += 4; const a = (m[k] = new Float32Array(n)); for (let i = 0; i < n; i += 1, p += 2) { const v = b.readUInt16LE(p) / 65535; a[i] = v * v * top; } } return m; }
module.exports = { unitOf, make, save, read, blur, BOX };
if (require.main === module) {
  const opt = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i === -1 ? or : process.argv[i + 1]; };
  const t = Date.now(), g = who(Number(opt('n', 456)), Number(opt('patch', 5974))), over = {};
  for (const k of ['M', 'dots', 'steps', 'gasy', 'cold', 'arm', 'thick', 'births', 'blow', 'brake', 'dt', 'hair', 'turnOver', 'hidden', 'shine', 'young', 'armsFrom', 'armsBy', 'discs', 'guest', 'at', 'gap', 'pace', 'fade', 'gasTo', 'blowTo', 'knots', 'great']) if (opt(k, null) !== null) over[k] = Number(opt(k));
  const t1 = Date.now(), m = make(g, over); save(process.argv[2], m); console.log(`${g.kind} ${g.seed}: known in ${t1 - t} ms, run in ${Date.now() - t1} ms, ${m.suns} suns born, ${m.bubbles} bubbles`);
}
