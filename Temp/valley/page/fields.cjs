// THE VALLEY'S PAGE: what lies all over the valley, as pictures of numbers for the card: how deep each kind of matter lies, how wet, how sunny, how much of the sky a place sees, where the sun is hidden, and the tone of
// the land from far off with the light it throws back. Worked out by a helper from the columns; `sun`: the way to it.
const { clamp, smooth } = require('../num.cjs'), { WIDE, WD, FINE } = require('../make.cjs'), { ON, worldOf } = require('../land.cjs');
const HALF = FINE / 2, TONE = 4, TN = FINE / TONE;
/** The inks: as the site's new ground has them under a sun like ours (its `ground-inks.ts`), three more between them. The card has the same ones (shaders.cjs). */
const INK = [];
INK[ON.ROCK] = [112, 108, 116]; INK[ON.GRAVEL] = [150, 147, 138]; INK[ON.SCREE] = [128, 122, 126]; INK[ON.SAND] = [200, 180, 140]; INK[ON.SOIL] = [116, 95, 76]; INK[ON.GRASS] = [106, 150, 62];
INK[ON.DRY] = [178, 168, 108]; INK[ON.HEATH] = [132, 124, 72]; INK[ON.SEDGE] = [96, 128, 52]; INK[ON.REED] = [122, 128, 62]; INK[ON.SNOW] = [214, 220, 234]; INK[ON.MOSS] = [120, 136, 70]; INK[12] = [120, 100, 76];
INK[ON.ICE] = [148, 182, 200]; INK[ON.LAVA] = [82, 74, 74]; INK[ON.GLOW] = [58, 50, 52]; INK[ON.DUST] = [134, 131, 128]; INK[ON.MAT] = [84, 104, 54];
/** ...and as the ground's own stuff has them: sandstone and shale as at home; basalt dark, its sand nearly black, its soil rusted; the broken dust of a world without air. */
const inksOf = (W) => { const I = INK.slice(); if (W.stone === 'basalt') { I[ON.ROCK] = [92, 84, 84]; I[ON.GRAVEL] = [122, 114, 110]; I[ON.SCREE] = [102, 94, 92]; I[ON.SAND] = [142, 124, 106]; I[ON.SOIL] = [120, 86, 66]; if (W.lava) { I[ON.SAND] = [104, 92, 84]; I[ON.SOIL] = [112, 78, 60]; I[ON.GRAVEL] = [104, 94, 90]; I[ON.SCREE] = [84, 76, 76]; I[ON.ROCK] = [88, 78, 76]; } } if (W.struck) { I[ON.ROCK] = [132, 128, 124]; I[ON.SCREE] = [150, 146, 140]; } if (W.sand) { I[ON.SOIL] = [168, 134, 94]; I[ON.SAND] = [214, 176, 118]; I[ON.GRAVEL] = [158, 142, 122]; } return I; };

/** The columns: soil to 2 m, sand to 2 m, gravel to 6 m (ten bits each), whether water laid them; and wet, sun, snow, and how much of the sky is seen. */
function columns(land) {
  const { L } = land, n = FINE * FINE, cols = new Uint32Array(n), skin = new Uint8Array(n * 4), open = sky(land);
  for (let k = 0; k < n; k += 1) {
    const soil = clamp((L.Z[k] - L.S[k]) / 2), sand = clamp((L.S[k] - L.G[k]) / 2), gravel = clamp((L.G[k] - L.R[k]) / 6);
    cols[k] = (Math.round(soil * 1023) | (Math.round(sand * 1023) << 10) | (Math.round(gravel * 1023) << 20) | ((L.worn[k] > 0 ? 3 : L.stuff[k]) << 30)) >>> 0;
    const o = k * 4; skin[o] = L.wet[k]; skin[o + 1] = L.sun[k]; skin[o + 2] = Math.min(255, L.snow[k] * 1.7); skin[o + 3] = open[k];
  }
  const w = WIDE * WIDE, wide = new Uint8Array(w * 4); for (let k = 0; k < w; k += 1) { const o = k * 4; wide[o] = L.wide.soil[k]; wide[o + 1] = L.wide.wet[k]; wide[o + 2] = L.wide.sun[k]; wide[o + 3] = Math.min(255, L.wide.snow[k] * 1.7); }
  // (How high the river runs beside a place, and how far off it is: a place every 20 m.)
  const rn = 128, river = new Float32Array(rn * rn * 2), P = L.path ?? L.reaches[0].P; for (let j = 0; j < rn; j += 1) for (let i = 0; i < rn; i += 1) { const x = (i + 0.5) * (FINE / rn) - HALF, y = (j + 0.5) * (FINE / rn) - HALF; let [d, z] = [1e12, 0]; for (let q = 0; q < P.length; q += 6) { const e = (P[q].x - x) * (P[q].x - x) + (P[q].y - y) * (P[q].y - y); if (e < d) { d = e; z = P[q].ws; } } river[(j * rn + i) * 2] = z; river[(j * rn + i) * 2 + 1] = Math.min(1000, Math.sqrt(d)); }
  return { river, cols, skin, wide, high: Float32Array.from(land.carved()), wideZ: Float32Array.from(L.wide.Z) };
}
/** How much of the sky each place sees: eight ways, how high the land stands there; on squares of 4 m, then evenly between. */
function sky(land) {
  const n = TN, h = new Float32Array(n * n), Z = land.carved(), o = new Float32Array(n * n), out = new Uint8Array(FINE * FINE), DI = [1, 1, 0, -1, -1, -1, 0, 1], DJ = [0, 1, 1, 1, 0, -1, -1, -1];
  for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) h[j * n + i] = Z[(j * TONE + 2) * FINE + i * TONE + 2];
  for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) {
    const z = h[j * n + i]; let s = 0;
    for (let d = 0; d < 8; d += 1) { const long = (d & 1 ? 1.41421356 : 1) * TONE; let top = 0; for (let r = 1; r < 90; r = r < 4 ? r + 1 : Math.ceil(r * 1.5)) { const a = i + DI[d] * r, b = j + DJ[d] * r; if (a < 0 || b < 0 || a >= n || b >= n) break; const t = (h[b * n + a] - z) / (long * r); if (t > top) top = t; } s += 1 - top / Math.sqrt(1 + top * top); }
    o[j * n + i] = s / 8;
  }
  for (let j = 0; j < FINE; j += 1) for (let i = 0; i < FINE; i += 1) { const x = clamp((i - 2) / TONE, 0, n - 1.01), y = clamp((j - 2) / TONE, 0, n - 1.01), a = x | 0, b = y | 0, u = x - a, v = y - b, k = b * n + a; out[j * FINE + i] = 255 * ((o[k] * (1 - u) + o[k + 1] * u) * (1 - v) + (o[k + n] * (1 - u) + o[k + n + 1] * u) * v); }
  return out;
}

/** Over every column, how much higher than the land the sun's lowest ray passes there (metres, less than 0: the sun is on it). */
function shadows(land, sun) {
  const { L } = land, long = Math.sqrt(sun[0] * sun[0] + sun[1] * sun[1]) || 1e-6, dx = sun[0] / long, dy = sun[1] / long, fallBy = sun[2] / long;
  const run = (Z, n, cell, start) => {
    const S = new Float32Array(n * n), ax = Math.abs(dx) > Math.abs(dy), k = 1 / Math.max(Math.abs(dx), Math.abs(dy)), side = ax ? dy * k : dx * k, by = (ax ? dx : dy) > 0 ? 1 : -1, drop = fallBy * k * cell;
    for (let a = by > 0 ? n - 1 : 0; a >= 0 && a < n; a -= by) for (let b = 0; b < n; b += 1) {
      const i = ax ? a + b * n : a * n + b, a2 = a + by, b2 = b + side, c = Math.floor(b2), t = b2 - c;
      if (a2 < 0 || a2 >= n || c < 0 || c + 1 >= n) { S[i] = start ? start(i % n, (i / n) | 0) : -1e9; continue; }
      const p = ax ? a2 + c * n : a2 * n + c, q = ax ? p + n : p + 1;
      S[i] = Math.max(Z[p] * (1 - t) + Z[q] * t, S[p] * (1 - t) + S[q] * t) - drop;
    }
    return S;
  };
  const W = run(L.wide.Z, WIDE, WD, null), Z = land.carved(), F = run(Z, FINE, 1, (i, j) => W[clamp(Math.round((j - HALF + L.oy) / WD), 0, WIDE - 1) * WIDE + clamp(Math.round((i - HALF + L.ox) / WD), 0, WIDE - 1)]);
  // (And with the trees standing on it, for where they are too far off to throw shadows of their own shape.)
  const T = land.trees ?? [], C = Z.slice(); for (let q = 0; q < T.length; q += 10) { if (T[q + 7]) continue; const r = T[q + 5] * 0.85, ci = T[q] + HALF, cj = T[q + 1] + HALF, R = Math.ceil(r); for (let j = Math.floor(cj) - R; j <= cj + R; j += 1) for (let i = Math.floor(ci) - R; i <= ci + R; i += 1) { if (i < 0 || j < 0 || i >= FINE || j >= FINE) continue; const d = ((i - ci) * (i - ci) + (j - cj) * (j - cj)) / (r * r); if (d > 1) continue; const k = j * FINE + i; C[k] = Math.max(C[k], T[q + 2] + T[q + 4] * (0.55 + 0.42 * Math.sqrt(1 - d))); } }
  const FT = T.length ? run(C, FINE, 1, () => -1e9) : F, far = new Float32Array(WIDE * WIDE), near = new Float32Array(FINE * FINE * 2);
  for (let k = 0; k < far.length; k += 1) far[k] = Math.max(-60, W[k] - L.wide.Z[k]);
  for (let k = 0; k < F.length; k += 1) { near[k * 2] = Math.max(-60, F[k] - Z[k]); near[k * 2 + 1] = Math.max(near[k * 2], FT[k] - Z[k]); }
  return { near, far };
}

/** The land's tone from far off (its own ink, no light on it), a place every 4 m; and the wide land's, 12 m. */
function tone(land) {
  const o = { soil: 0, sand: 0, gravel: 0, wet: 0, sun: 0, snow: 0, worn: 0, loose: 0 }, Z = land.carved(), L = land.L;
  const INK = inksOf(worldOf(L)), make = (n, step, x0, y0, steep, cut) => { const t = new Uint8Array(n * n * 4); for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) { const x = x0 + i * step, y = y0 + j * step, k = (j * n + i) * 4; land.matter(x, y, o); const c = INK[land.top(o, x, y, cut(x, y), steep(x, y), 1)], d = 1 - 0.3 * clamp((o.wet - 0.4) * 1.4); t[k] = c[0] * d; t[k + 1] = c[1] * d; t[k + 2] = c[2] * d; t[k + 3] = land.wetAt(x, y) > 0.03 ? 255 : 0; } return t; };
  const at = (x, y) => clamp(Math.round(y + HALF), 1, FINE - 2) * FINE + clamp(Math.round(x + HALF), 1, FINE - 2), W = L.wide.Z;
  const near = make(TN, TONE, -HALF + 2, -HALF + 2, (x, y) => { const k = at(x, y), a = (Z[k + 1] - Z[k - 1]) / 2, b = (Z[k + FINE] - Z[k - FINE]) / 2; return Math.sqrt(a * a + b * b); }, (x, y) => { const k = at(x, y); return Math.max(0, L.Z[k] - Z[k]); });
  const far = make(WIDE, WD, -L.ox, -L.oy, (x, y) => { const i = clamp(Math.round((x + L.ox) / WD), 1, WIDE - 2), j = clamp(Math.round((y + L.oy) / WD), 1, WIDE - 2), k = j * WIDE + i, a = (W[k + 1] - W[k - 1]) / 24, b = (W[k + WIDE] - W[k - WIDE]) / 24; return Math.sqrt(a * a + b * b); }, () => 0);
  return { near, far };
}
/** The light bright ground throws back into the shade beside it: what the sun gives it there, times its ink, spread over some twelve metres. */
function bounce(land, sun, tones, shade) {
  const Z = land.carved(), n = TN, a = new Float32Array(n * n * 3), b = new Float32Array(n * n * 3), out = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) { const k = clamp(j * TONE + 2, 1, FINE - 2) * FINE + clamp(i * TONE + 2, 1, FINE - 2), gx = (Z[k - 1] - Z[k + 1]) / 2, gy = (Z[k - FINE] - Z[k + FINE]) / 2, l = Math.max(0, (gx * sun[0] + gy * sun[1] + sun[2]) / Math.sqrt(1 + gx * gx + gy * gy)) * smooth((0.35 - shade.near[k * 2 + 1]) / 0.7), o = (j * n + i) * 3, t = (j * n + i) * 4; for (let c = 0; c < 3; c += 1) a[o + c] = tones.near[t + c] * l; const q = k; if (land.W.lava && land.L.stuff[q] === 2) { const h = land.L.snow[q] / 100, g = 620 * h * h; a[o] += g; a[o + 1] += g * 0.34; a[o + 2] += g * 0.07; } /* (What glows lights the rock beside it.) */ }
  let [p, q] = [a, b]; for (let t = 0; t < 8; t += 1) { for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) { const e = i > 0 ? -3 : 0, w = i < n - 1 ? 3 : 0, s = j > 0 ? -3 * n : 0, u = j < n - 1 ? 3 * n : 0, o = (j * n + i) * 3; for (let c = 0; c < 3; c += 1) q[o + c] = (p[o + c] * 2 + p[o + e + c] + p[o + w + c] + p[o + s + c] + p[o + u + c]) / 6; } [p, q] = [q, p]; }
  for (let k = 0; k < n * n; k += 1) { for (let c = 0; c < 3; c += 1) out[k * 4 + c] = Math.min(255, p[k * 3 + c]); out[k * 4 + 3] = 255; }
  return out;
}
module.exports = { inksOf, columns, shadows, tone, bounce, INK, TONE, TN };
