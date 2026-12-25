/*
 * ONE GALAXY SEEN: a ray through every dot of the window, through the thick disc of old suns, the thin one of young suns, the gas that hides what is behind it, and the round heart.
 * Gives what each dot holds (not yet a colour): how much old light, blue light and birth light comes through the dust, and how much would without it; the looks (`looks.cjs`) make
 * pictures of that. The suns one can visit and the brightest others are put on after.
 */
'use strict';
const BOX = Number(process.env.BOX || 2.8);
/** Where one stands: `whole` from outside at a slant, `among` between the arms, `edge` from the side. In the galaxy's radius. */
function cameraOf(view, w, h) {
  const { from, to, roll = 0, focal } = view, f = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], l = Math.hypot(...f); f.forEach((_, k) => { f[k] /= l; });
  let r = [f[2], 0, -f[0]]; const rl = Math.hypot(...r) || 1; r = r.map((v) => v / rl);
  let u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  const c = Math.cos(roll), s = Math.sin(roll), r2 = r.map((v, k) => v * c + u[k] * s), u2 = u.map((v, k) => v * c - r[k] * s);
  return { from, f, r: r2, u: u2, focal: focal * w, w, h };
}
const VIEWS = {
  whole: (o = {}) => { const up = ((o.up ?? 38) * Math.PI) / 180, turn = ((o.turn ?? 20) * Math.PI) / 180, d = o.far ?? 3.6; return { from: [d * Math.cos(up) * Math.cos(turn), d * Math.sin(up), d * Math.cos(up) * Math.sin(turn)], to: [(o.lift ?? 0.1) * Math.cos(turn), 0, (o.lift ?? 0.1) * Math.sin(turn)], roll: ((o.roll ?? -16) * Math.PI) / 180, focal: (o.size ?? 0.345) * d }; },
  edge: (o = {}) => VIEWS.whole({ up: 1.6, roll: -9, lift: 0, size: 0.4, ...o }),
};
function sampler(a, M) { return (x, z) => { const u = (x / BOX + 0.5) * M - 0.5, v = (z / BOX + 0.5) * M - 0.5, X = Math.floor(u), Y = Math.floor(v); if (X < 0 || Y < 0 || X >= M - 1 || Y >= M - 1) return 0; const p = u - X, q = v - Y, k = Y * M + X; return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + M] * (1 - p) + a[k + M + 1] * p) * q; }; }
/** An even roughness in three ways (for clouds seen near by, whose own lumps are finer than the map). */
function roughness(seed) {
  const h = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ seed; n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }, e = (t) => t * t * (3 - 2 * t);
  const one = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = e(x - X), b = e(y - Y), c = e(z - Z), m = (p, q, t) => p + (q - p) * t; return m(m(m(h(X, Y, Z), h(X + 1, Y, Z), a), m(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), a), b), m(m(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), a), m(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), a), b), c); };
  return (x, y, z, n = 3) => { let s = 0, w = 0, k = 1; for (let i = 0; i < n; i += 1) { s += one(x * k, y * k, z * k) / k; w += 1 / k; k *= 2.03; } return s / w; };
}
/** What the clouds' own roughness does at a place: [how much gas, how much light], and its mean (so that seen from far it changes nothing). */
function torn(rough, X, Y, Z, n) {
  // NEBULA LOOK's folds (`starfieldplus/nebula/folds.ts`): stirred gas, drawn out and folded over itself, read at three sizes, the finer in what the greater have left.
  const a = fold(X * 5.2, Y * 7.5, Z * 5.2), b = fold(X * 14 + 0.35 * a, Y * 19, Z * 14 - 0.35 * a), c = n > 2 ? fold(X * 41 - 0.3 * b, Y * 52, Z * 41 + 0.3 * b) : 0.5;
  const thick = 0.55 * a + 0.3 * b + 0.15 * c, thread = Math.max(0, (b - 0.72) / 0.28) * 0.6 + Math.max(0, (c - 0.7) / 0.3) * 0.4;
  return [3.6 * clamp01((thick - 0.4) / 0.42) ** 2.1 + 1.5 * thread * thick, 3 * clamp01((0.6 * a + 0.4 * c - 0.42) / 0.4) ** 2];
}
const fold = (() => { let T = null, N = 0; return (x, y, z) => { if (!T) { const { lib } = require('../THE-VIEW/load.cjs'), F = lib('starfieldplus/nebula/folds.ts'); T = F.foldsTable(); N = F.FOLDS_SIDE; } x = (x - Math.floor(x)) * N; y = (y - Math.floor(y)) * N; z = (z - Math.floor(z)) * N; const i = x | 0, j = y | 0, k = z | 0, u = x - i, v = y - j, w = z - k, I = i + 1 === N ? 0 : i + 1, J = (j + 1 === N ? 0 : j + 1) * N, K = (k + 1 === N ? 0 : k + 1) * N * N, j0 = j * N, k0 = k * N * N, m = (p, q, t) => p + (q - p) * t; return m(m(m(T[i + j0 + k0], T[I + j0 + k0], u), m(T[i + J + k0], T[I + J + k0], u), v), m(m(T[i + j0 + K], T[I + j0 + K], u), m(T[i + J + K], T[I + J + K], u), v), w) / 255; }; })();
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
function evenOf(rough) { let a = 0, b = 0, c = 0; for (let k = 0; k < 6000; k += 1) { const q = k * 0.618, [n, l] = torn(rough, ((k * 0.7548) % 1) * 1.6 - 0.8, ((k * 0.0131) % 1) * 0.05 - 0.025, ((q % 1) * 1.6) - 0.8, 3); a += n; b += l; c += (l / 1) ** 2; } a /= 6000; b /= 6000; return [a, b, c / 6000 / (b * b)]; }
const mean = (a, M, r0, r1) => { let s = 0, n = 0; for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const r = Math.hypot((x + 0.5) / M - 0.5, (y + 0.5) / M - 0.5) * BOX; if (r >= r0 && r < r1) { s += a[y * M + x]; n += 1; } } return s / Math.max(1, n); };
/** `g`: who it is; `m`: its maps; `o`: { w, h, view, fine: rays across a dot, dust, bulge }. */
function see(g, m, o) {
  const fine = o.fine ?? 2, W = o.w * fine, H = o.h * fine, cam = cameraOf(o.view, W, H), M = m.M, kind = g.kind;
  const gas = sampler(m.gas, M), blue = sampler(m.blue, M), spark = sampler(m.spark, M), mid = sampler(m.mid, M), old = sampler(m.old, M), hair = m.hair ? sampler(m.hair, m.H) : () => 0, rough = roughness(g.seed | 0);
  // (Each kind of light against its own mean over the disc, so that one scale serves every galaxy.)
  const r0 = kind === 'spiral' ? 0.25 : 0, k = { gas: 1 / (mean(m.gas, M, r0, 0.85) || 1), blue: 1 / (mean(m.blue, M, r0, 0.85) || 1), spark: 1 / (mean(m.spark, M, r0, 0.85) || 1), mid: 1 / (mean(m.mid, M, r0, 0.85) || 1), old: 1 / (mean(m.old, M, r0, 0.85) || 1) };
  const evens = o.one ? evenOf(rough) : null, names = ['old', 'oldRaw', 'mid', 'blue', 'blueRaw', 'spark', 'sparkRaw', 'bulge', 'tau', 'gas', 'hair', 'near'], out = { w: o.w, h: o.h, cam: cameraOf(o.view, o.w, o.h) }; for (const n of names) out[n] = new Float32Array(o.w * o.h);
  if (kind === 'giant') k.gas = 0;
  const tall = kind === 'giant' ? 0.8 : kind === 'dwarf' ? 0.42 : o.one ? 0.6 : 0.17, hOld = kind === 'dwarf' ? 0.1 : 0.045, hYoung = kind === 'dwarf' ? 0.04 : o.torn ? 0.02 : 0.013, hGas = 0.012, hG = kind === 'dwarf' ? 0.035 : o.torn ? 0.0105 : o.near ? 0.017 : hGas, clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), dust = o.dust ?? 1, arms = g.arms, bc = Math.cos(arms.turn), bs = Math.sin(arms.turn), bar = arms.bar > 0 && kind === 'spiral', far = o.reach ?? BOX / 2 - 0.03, [ox, oy, oz] = cam.from;
  const [part, parts] = o.part ?? [0, 1];
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    if (Math.floor(y / fine) % parts !== part) continue;
    const a = (x + 0.5 - W / 2) / cam.focal, b = (H / 2 - y - 0.5) / cam.focal, dx0 = cam.f[0] + a * cam.r[0] + b * cam.u[0], dy0 = cam.f[1] + a * cam.r[1] + b * cam.u[1], dz0 = cam.f[2] + a * cam.r[2] + b * cam.u[2], l = Math.hypot(dx0, dy0, dz0), dx = dx0 / l, dy = dy0 / l, dz = dz0 / l;
    let t0 = 0.004, t1 = 1e4; if (Math.abs(dy) > 1e-5) { const p = (tall - oy) / dy, q = (-tall - oy) / dy; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } else if (Math.abs(oy) > tall) continue;
    { const B = ox * dx + oz * dz, A = dx * dx + dz * dz, C = ox * ox + oz * oz - far * far, D = B * B - A * C; if (D <= 0) continue; const s = Math.sqrt(D); t0 = Math.max(t0, (-B - s) / A); t1 = Math.min(t1, (-B + s) / A); }
    if (t1 <= t0) continue;
    let tr = 1, tau = 0, sOld = 0, sOldR = 0, sMid = 0, sBlue = 0, sBlueR = 0, sSpark = 0, sSparkR = 0, sBul = 0, sGas = 0, sHair = 0, sHairW = 0, nearW = 0, nearS = 0, t = t0 + 0.006 * ((Math.imul(x * 73856093 ^ y * 19349663, 2654435761) >>> 24) / 256);
    while (t < t1) {
      const Y = oy + dy * t, away = Math.abs(Y), step = Math.max(0.0035, Math.min(0.08, 0.004 + 0.0088 * t, (0.0026 + (away > 0.06 ? 0.45 : 0.24) * away) / Math.max(0.12, Math.abs(dy)))), X = ox + dx * t, Z = oz + dz * t; t += step;
      const r = Math.hypot(X, Z);
      let q = 0;
      const o1 = kind === 'giant' ? 0 : (kind === 'dwarf' ? 1 - clamp((r - 0.95) / 0.38) : 1) * old(X, Z) * k.old * Math.exp(-away / hOld) / hOld * 0.5 * step;
      if (kind !== 'dwarf') { const u = bar ? (X * bc + Z * bs) / 1.9 : X, v = bar ? Z * bc - X * bs : Z, d = Math.sqrt(u * u + v * v + 2.6 * Y * Y); q = (kind === 'giant' ? 26 / ((d / 0.07) ** 2.05 + 0.1) * Math.exp(-((d / 0.95) ** 2.2)) : Math.exp(-d / 0.052) * 42 + Math.exp(-d / 0.13) * 5 + Math.exp(-d / 0.011) * 420) * step * 1.0; }
      let y1 = 0, s1 = 0, m1 = 0, g1 = 0;
      if (away < (kind === 'dwarf' ? 0.2 : 0.09)) {
        const rim = 1 - clamp((r - 0.9) / 0.3) ** 2, hY = kind === 'spiral' ? hYoung * (0.55 + 0.45 * rim) : hYoung, hang = rim * Math.exp(-away / hY) / hY * 0.5 * step; y1 = blue(X, Z) * k.blue * hang; m1 = mid(X, Z) * k.mid * Math.exp(-away / 0.024) / 0.024 * 0.5 * step; s1 = rim * spark(X, Z) * k.spark * Math.exp(-away / 0.009) / 0.009 * 0.5 * step;
        // The gas does not lie flat: it hangs in wisps over and under the disc, the higher the harder suns blow there.
        const thin = Math.abs(Y) > 0.02 + 5 * hG || gas(X, Z) * k.gas + blue(X, Z) * k.blue + spark(X, Z) * k.spark < 0.03;
        const wave = thin ? 0 : 0.016 * (rough(X * 9, 3, Z * 9, 2) - 0.5), lift = Math.abs(Y - wave); let n = 1, c = 1, edge = 0;
        if (!thin && (o.near || o.torn || o.one || kind === 'dwarf')) { const z = kind === 'dwarf' ? 0.42 : o.torn ? 0.6 : 1; if (o.one) { [n, c] = torn(rough, X, Y, Z, t < 0.5 ? 4 : t < 1.4 ? 3 : 2); const h = 1 / (1 + (t / 2.2) ** 2), by = clamp((t - 0.045) / 0.1); n = (1 + (n / evens[0] - 1) * h) * by; c = (1 + (c / evens[1] - 1) * h) * by; const G = 0.012, bx = blue(X + G, Z) - blue(X - G, Z), bz = blue(X, Z + G) - blue(X, Z - G), bl = Math.hypot(bx, bz) || 1, lit = h > 0.25 ? clamp((torn(rough, X, Y, Z, 3)[0] - torn(rough, X + (bx / bl) * 0.011, Y + 0.004, Z + (bz / bl) * 0.011, 3)[0]) * 0.9) * h : 0; edge = lit * by; y1 *= 0.25 * by + 0.75 * c; s1 *= by * (1 + ((c * c) / evens[2] - 1) * h) / (1 + 0.5 * h * h * s1 / step * 0.02); m1 *= by; } else { const w = rough(X * 13 * z + 7, Y * 13 * z, Z * 13 * z, 2), v = rough(X * 34 * z + 5 * w, Y * 52 * z, Z * 34 * z - 5 * w, 4), th = 1 - Math.abs(2 * rough(X * 40 * z - 6 * w, Y * 62 * z + 31, Z * 40 * z + 6 * w, 3) - 1); n = 4.4 * clamp((v - 0.33) / 0.42) ** 1.8 * (0.25 + 1.5 * clamp((th - 0.62) / 0.36) ** 2.2); c = 2.9 * clamp((rough(X * 52 * z, Y * 60 * z + 9, Z * 52 * z, 3) - 0.4) / 0.32) ** 1.9; const by = o.near ? clamp((t - 0.05) / 0.12) : 1; n *= by; c *= by; y1 *= 0.25 * by + 0.75 * c; s1 *= c * c * 0.9; m1 *= by; } } if (o.leave) { const f = clamp((Math.hypot(X - o.leave.x, Z - o.leave.z) - o.leave.r) / (0.8 * o.leave.r)); y1 *= f; s1 *= f; n *= f; } if (edge > 0) { const lamp = (blue(X, Z) * k.blue * 0.5 + spark(X, Z) * k.spark * 0.35) * gas(X, Z) * k.gas, h2 = Math.exp(-lift / hG) / hG * 0.5 * step; y1 += 0.5 * edge * Math.min(6, lamp) * h2; s1 += 0.7 * edge * Math.min(6, lamp) * h2; } g1 = gas(X, Z) * k.gas * n * Math.exp(-lift / hG) / hG * 0.5 * step;
      }
      const d = dust * g1 * (1.25 - 0.55 * Math.min(1.2, r)) * 0.62, half = Math.exp(-d / 2), T = tr * half;
      sOld += o1 * T; sOldR += o1; sMid += m1 * T; sBlue += y1 * T; sBlueR += y1; sSpark += s1 * T; sSparkR += s1; sBul += q * T; sGas += g1; if (g1 > 0) { const e = g1 + 0.25 * y1; sHair += hair(X, Z) * e; sHairW += e; } const li = (o1 + y1 + g1) * T; nearS += li * t; nearW += li;
      tau += d; tr = Math.exp(-tau);
      if (tau > 9) break;
    }
    const i = Math.floor(y / fine) * o.w + Math.floor(x / fine), c = 1 / (fine * fine);
    out.old[i] += c * sOld; out.oldRaw[i] += c * sOldR; out.mid[i] += c * sMid; out.blue[i] += c * sBlue; out.blueRaw[i] += c * sBlueR; out.spark[i] += c * sSpark; out.sparkRaw[i] += c * sSparkR; out.bulge[i] += c * sBul; out.tau[i] += c * tau; out.gas[i] += c * sGas; out.hair[i] += c * (sHairW ? sHair / sHairW : 0); out.near[i] += c * (nearW ? nearS / nearW : 0);
  }
  out.names = names;
  // How much of a point's light comes through to where one stands.
  out.through = (X, Y, Z) => { const [cx, cy, cz] = cam.from, L = Math.hypot(X - cx, Y - cy, Z - cz); let tau = 0; for (let s = 0.5; s < 40; s += 1) { const f = s / 40, x = X + (cx - X) * f, y = Y + (cy - Y) * f, z = Z + (cz - Z) * f; if (Math.abs(y) < 0.08) tau += gas(x, z) * k.gas * Math.exp(-Math.abs(y) / hGas) / hGas * 0.5 * (L / 40) * 0.62 * dust; } return Math.exp(-tau); };
  out.at = (X, Y, Z) => { const c = out.cam, x = X - c.from[0], y = Y - c.from[1], z = Z - c.from[2], d = x * c.f[0] + y * c.f[1] + z * c.f[2]; if (d < 0.004) return null; return { x: c.w / 2 + ((x * c.r[0] + y * c.r[1] + z * c.r[2]) * c.focal) / d, y: c.h / 2 - ((x * c.u[0] + y * c.u[1] + z * c.u[2]) * c.focal) / d, d }; };
  return out;
}
/** The clearest place to stand between the arms: thin gas about one, an arm ahead on the way to the heart. */
function clearing(m, r0, r1) {
  const M = m.M, gas = sampler(m.gas, M), usual = mean(m.gas, M, 0.25, 0.85) || 1; let best = null;
  for (let r = r0; r <= r1; r += 0.03) for (let k = 0; k < 120; k += 1) { const a = (k / 120) * Math.PI * 2, x = r * Math.cos(a), z = r * Math.sin(a); let near = 0, ahead = 0; for (let j = 0; j < 40; j += 1) { const b = j * 2.4, q = 0.13 * Math.sqrt(j / 40); near += gas(x + q * Math.cos(b), z + q * Math.sin(b)) / 40; } for (let j = 0; j < 30; j += 1) for (const w of [-0.12, 0, 0.12]) { const f = 0.16 + 0.24 * (j / 30); ahead += gas(x * (1 - f / r) - z * w, z * (1 - f / r) + x * w) / 90; } const v = ahead / usual - 3 * (near / usual); if (!best || v > best.v) best = { v, r, a }; }
  return best;
}
/** Between the arms: out at `r`, a quarter of the way over from arm `k`, a little over the disc, the heart ahead. */
function amongOf(g, o = {}, m = null) {
  if (m && g.kind === 'spiral' && o.r === undefined) { const c = clearing(m, 0.48, 0.74), high = o.high ?? 0.105, aim = c.a + (o.aim ?? 0.25); console.log(`standing at ${c.r.toFixed(2)}, ${c.a.toFixed(2)}`); return { from: [c.r * Math.cos(c.a), high, c.r * Math.sin(c.a)], to: [0.12 * Math.cos(aim), o.down ?? 0.012, 0.12 * Math.sin(aim)], roll: ((o.roll ?? -7) * Math.PI) / 180, focal: o.focal ?? 0.72 }; }
  const { lib } = require('../THE-VIEW/load.cjs'), L = lib('cyclical/layout.ts'), r = o.r ?? 0.66, a = L.armAngle(g.arms, o.arm ?? 0, r * require('./gas.cjs').unitOf(g.kind), 1) + (o.off ?? -0.9), high = o.high ?? 0.075, aim = a + (o.aim ?? 0.5), c = o.into ?? 0.1;
  return { from: [r * Math.cos(a), high, r * Math.sin(a)], to: [c * Math.cos(aim), o.down ?? -0.02, c * Math.sin(aim)], roll: ((o.roll ?? -5) * Math.PI) / 180, focal: o.focal ?? 0.62 };
}
/** The same, by all the threads there are: every one takes its own rows. `file`: the maps. */
function seeAll(g, m, o, file) {
  const { Worker } = require('node:worker_threads'), parts = Math.max(1, Math.min(8, require('node:os').cpus().length - 1)), whole = see(g, m, { ...o, part: [-1, 1] });
  return Promise.all(Array.from({ length: parts }, (_, part) => new Promise((ok, no) => new Worker(__filename, { workerData: { g: { kind: g.kind, seed: g.seed, arms: g.arms }, file, o: { ...o, part: [part, parts] } } }).on('message', ok).on('error', no)))).then((all) => { for (const one of all) for (const n of whole.names) for (let i = 0; i < one[n].length; i += 1) whole[n][i] += one[n][i]; return whole; });
}
module.exports = { fold, seeAll, see, VIEWS, amongOf, cameraOf, roughness, sampler };
{ const { isMainThread, workerData, parentPort } = require('node:worker_threads'); if (!isMainThread && workerData && workerData.file) { const s = see(workerData.g, require('./gas.cjs').read(workerData.file), workerData.o); parentPort.postMessage(Object.fromEntries(s.names.map((n) => [n, s[n]]))); } }
