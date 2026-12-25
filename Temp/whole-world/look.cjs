// ONE EYE FOR EVERY HEIGHT: the ball, its levels and its rivers drawn by one law of light and one air, from 400 km to a man's height. Slow and plain: a bench's drawing, not the site's.
const { clamp, smooth, lerp, noise, curve } = require('../valley/num.cjs'), { INKS, lit } = require('../paper-fits/inks.cjs'), T = require('./ladder.cjs'); const { R } = T;
const NAMES = ['SOIL', 'CRUST', 'MOSS', 'GRASS', 'NEEDLE', 'BROADLEAF', 'MARSH', 'SNOW', 'ROCK'];
const LIT = {}; for (const [k, c] of Object.entries(INKS)) LIT[k] = [0, 1, 2].map((b) => lit(c, b));
const AIR = [150, 186, 232], THIN = 8000, CLEAR = 90000; // (The air's height, and how far one sees through it at the sea's level till two thirds are gone.)
/** `levels`: coarsest first, each { n, cell, x0, y0, Z, lines }; `cam`: { at: [x, y], up (metres over it), yaw, pitch, wide }, looking at `at` unless `stand`. `tall`: how many times too tall. */
module.exports = function look(levels, kindAt, cam, sun, { W = 600, H = 323, ss = 3, tall = 1, relief = null } = {}) {
  const SW = W * ss, SH = H * ss, ang = (2 * Math.tan((cam.wide * Math.PI) / 360)) / W, pick = (f) => { let q = levels.length - 1; while (q > 0 && levels[q].cell * 2.2 < f) q -= 1; return q; };
  const height = (x, y, f) => { for (let q = pick(f); q >= 0; q -= 1) { const X = levels[q]; if (q === 0 || T.covers(X, x, y, 2 * X.cell)) return curve(X.Z, X.n, (x - X.x0) / X.cell, (y - X.y0) / X.cell) * tall; } return 0; };
  // The frame at the place one looks at: its middle on the ball, east, north, up.
  const u0 = T.norm([cam.at[0], cam.at[1], R]), l = Math.hypot(u0[0], u0[2]), e = [u0[2] / l, 0, -u0[0] / l], n = [u0[1] * e[2], u0[2] * e[0] - u0[0] * e[2], -u0[1] * e[0]].map((v) => v), way = (a, b, c) => [0, 1, 2].map((i) => a * e[i] + b * n[i] + c * u0[i]);
  if (n[1] < 0) for (let i = 0; i < 3; i += 1) n[i] = -n[i];
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), ahead = way(cy * cp, sy * cp, sp), right = way(sy, -cy, 0), down = way(cy * sp, sy * sp, -cp), S = way(...sun);
  const g = Math.max(0, height(cam.at[0], cam.at[1], 1)), G = u0.map((v) => v * (R + g)), back = cam.stand ? 0 : cam.up / Math.tan(-cam.pitch), E = [0, 1, 2].map((i) => G[i] + u0[i] * cam.up - (cy * e[i] + sy * n[i]) * back);
  const HERE = { x: 0, y: 0, r: 0 }, here = (p) => { HERE.r = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]); HERE.x = (R * p[0]) / p[2]; HERE.y = (R * p[1]) / p[2]; return HERE; }, on = (d, t) => [E[0] + d[0] * t, E[1] + d[1] * t, E[2] + d[2] * t];
  const TOP = 9000 * tall, reach = T.R + TOP, deep = new Float64Array(SW * SH), out = new Float32Array(SW * SH * 3);
  const enter = (d, r) => { const b = E[0] * d[0] + E[1] * d[1] + E[2] * d[2], c = E[0] * E[0] + E[1] * E[1] + E[2] * E[2] - r * r, q = b * b - c; return q < 0 ? null : [-b - Math.sqrt(q), -b + Math.sqrt(q)]; };
  /** How much air lies along the way, in metres of the sea's level. */
  const airOn = (d, t0, t1) => { const inAir = enter(d, R + 60000); if (!inAir) return 0; const a = Math.max(t0, inAir[0], 0), b = Math.min(t1, inAir[1]); if (b <= a) return 0; let s = 0; const N = 28; for (let q = 0; q < N; q += 1) { const u = (q + 0.5) / N, t = a + (b - a) * u * u, p = on(d, t), r = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]) - R; s += Math.exp(-Math.max(0, r) / THIN) * 2 * u; } return (s / N) * (b - a); };
  for (let j = 0; j < SH; j += 1) for (let i = 0; i < SW; i += 1) {
    const a = ((i + 0.5) / ss - W / 2) * ang, b = ((j + 0.5) / ss - H / 2) * ang, d = T.norm([0, 1, 2].map((q) => ahead[q] + a * right[q] + b * down[q])), k = j * SW + i;
    let t = 0, hit = false; const shell = enter(d, reach); if (shell && shell[1] > 0) { t = Math.max(0.05, shell[0]); let was = t; for (let s = 0; s < 1400 && t < shell[1]; s += 1) { const p = here(on(d, t)), f = ang * t, over = p.r - R - Math.max(0, height(p.x, p.y, f)); if (over <= 0) { hit = true; let lo = was, hi = t; for (let q = 0; q < 12; q += 1) { const m = (lo + hi) / 2, v = here(on(d, m)); if (v.r - R - Math.max(0, height(v.x, v.y, ang * m)) <= 0) hi = m; else lo = m; } t = hi; break; } was = t; t += Math.max(f * 0.6, over * 0.4, 0.02); } }
    let c; if (hit) {
      const p = here(on(d, t)), x = p.x, y = p.y, f = Math.max(ang * t, 0.4), z = height(x, y, f); deep[k] = t; const w = Math.max(f, levels[pick(f)].cell * 0.8);
      const nx = -(height(x + w, y, f) - height(x - w, y, f)) / (2 * w), ny = -(height(x, y + w, f) - height(x, y - w, f)) / (2 * w), sl = Math.sqrt(nx * nx + ny * ny); const up = T.norm([x, y, R]), flat = up[0] * S[0] + up[1] * S[1] + up[2] * S[2];
      if (z <= 0) { const far = clamp(-height(x, y, f) / tall / 1500); c = flat < 0 ? LIT.SEA[0] : far > 0.4 ? LIT.DEEP[1] : LIT.SEA[1]; } else {
        const le = Math.hypot(up[0], up[2]), ee = [up[2] / le, 0, -up[0] / le], nn = [up[1] * ee[2], up[2] * ee[0] - up[0] * ee[2], -up[1] * ee[0]]; if (nn[1] < 0) nn.forEach((_, q) => { nn[q] = -nn[q]; });
        const m = T.norm([0, 1, 2].map((q) => up[q] + nx * ee[q] + ny * nn[q])), li = m[0] * S[0] + m[1] * S[1] + m[2] * S[2]; let by = li < flat * 0.6 ? 0 : li > flat * 1.14 ? 2 : 1;
        if (by > 0) { const sx = S[0] * ee[0] + S[1] * ee[1] + S[2] * ee[2], sy2 = S[0] * nn[0] + S[1] * nn[1] + S[2] * nn[2]; let q = f * 2; for (let s = 0; s < 26; s += 1) { const hz = z + q * flat + 0.02 * f; if (hz > TOP) break; if (height(x + sx * q, y + sy2 * q, Math.max(f, q * 0.06)) > hz + 0.6 * f) { by = 0; break; } q *= 1.32; } }
        const kind = kindAt(x, y, f, sl / tall); c = LIT[NAMES[kind]][by];
      }
    } else { deep[k] = 1e12; c = [6, 8, 14]; }
    const air = airOn(d, 0, hit ? t : 1e9), v = 1 - Math.exp(-air / CLEAR); for (let q = 0; q < 3; q += 1) out[k * 3 + q] = lerp(c[q], AIR[q], Math.min(1, v * (hit ? 1 : 1.15)));
  }
  // THE RIVERS, as lines of the picture: which ones, by how near they are alone (a river is seen when its own land is some cells across); how wide, by its water, never less than it truly is.
  let drawn = 0; levels.forEach((X, q) => { for (const P of X.lines ?? []) for (let m = 0; m < P.length; m += 1) {
    const [x, y, water] = P[m]; if (levels.slice(q + 1).some((Y) => Y.lines && T.covers(Y, x, y, 6 * Y.cell))) continue; const next = P[Math.min(P.length - 1, m + 1)], span = Math.max(X.cell * 0.2, Math.hypot(next[0] - x, next[1] - y));
    const up = T.norm([x, y, R]), z = Math.max(0, height(x, y, X.cell)), p = up.map((v) => v * (R + z)), r = [0, 1, 2].map((i) => p[i] - E[i]), za = r[0] * ahead[0] + r[1] * ahead[1] + r[2] * ahead[2]; if (za <= 1) continue; const dist = Math.hypot(...r), cell = dist * ang, len = Math.sqrt(water) / cell; if (len < 6) continue;
    const wide = Math.max((2 * 0.00088 * Math.sqrt(water)) / cell, clamp(0.3 + (len - 6) / 22, 0.3, 1.7)), steps = Math.max(1, Math.ceil((span / cell) * ss * 1.2));
    for (let s = 0; s < steps; s += 1) { const u = s / steps, o = [0, 1, 2].map((i) => { const a = up[i] * (R + z); return a; }); if (s > 0) { const un = T.norm([lerp(x, next[0], u), lerp(y, next[1], u), R]), zn = Math.max(0, height(lerp(x, next[0], u), lerp(y, next[1], u), X.cell)); for (let i = 0; i < 3; i += 1) o[i] = un[i] * (R + zn); } const v = o.map((c, i) => c - E[i]), zz = v[0] * ahead[0] + v[1] * ahead[1] + v[2] * ahead[2], px = ((v[0] * right[0] + v[1] * right[1] + v[2] * right[2]) / zz / ang + W / 2) * ss, py = ((v[0] * down[0] + v[1] * down[1] + v[2] * down[2]) / zz / ang + H / 2) * ss, dd = Math.hypot(...v), rr = (wide * ss) / 2, air = 1 - Math.exp(-airOn(v.map((c) => c / dd), 0, dd) / CLEAR); if (!(px > -9 && py > -9 && px < SW + 9 && py < SH + 9)) continue; const squeeze = clamp(-(v[0] * up[0] + v[1] * up[1] + v[2] * up[2]) / dd, 0.35, 1);
      for (let b = Math.floor(py - rr); b <= py + rr; b += 1) for (let a = Math.floor(px - rr); a <= px + rr; a += 1) { if (a < 0 || b < 0 || a >= SW || b >= SH) continue; if ((a + 0.5 - px) ** 2 + ((b + 0.5 - py) / squeeze) ** 2 > Math.max(0.5, rr * rr)) continue; const k = b * SW + a; if (deep[k] < dd * 0.985 - 3 * cell) continue; for (let i = 0; i < 3; i += 1) out[k * 3 + i] = lerp(LIT.WATER[1][i], AIR[i], air); drawn += 1; } }
  } });
  const px = new Uint32Array(W * H); for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const v = [0, 0, 0]; for (let b = 0; b < ss; b += 1) for (let a = 0; a < ss; a += 1) for (let q = 0; q < 3; q += 1) v[q] += out[((j * ss + b) * SW + i * ss + a) * 3 + q]; const c = v.map((s) => Math.round(clamp(s / (ss * ss), 0, 255))); px[j * W + i] = (0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; }
  void relief; void smooth; void noise;
  return { px, deep, ang, E, eyeZ: Math.hypot(...E) - R, /** where a place on the map falls on the picture */ put: (x, y) => { const z = Math.max(0, height(x, y, 10)), p = T.norm([x, y, R]).map((v, i) => v * (R + z) - E[i]), zz = p[0] * ahead[0] + p[1] * ahead[1] + p[2] * ahead[2]; return [(p[0] * right[0] + p[1] * right[1] + p[2] * right[2]) / zz / ang + W / 2, (p[0] * down[0] + p[1] * down[1] + p[2] * down[2]) / zz / ang + H / 2]; }, drawn };
};
