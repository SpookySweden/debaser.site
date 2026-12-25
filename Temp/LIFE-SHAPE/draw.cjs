/* A picture of the round whole from outside (or on the way in), in plain sums: the web's own light and inks (web-paint.ts), each point one cell; and near the dark gold, red, gone.
 * THE DRAWING IS A MAP ROUND A PLACE: every other place in its own direction and at its own distance. `slide` (0 the centre, pi the last place): how far that place has gone round, on the side `way`. */
'use strict';
const LOOK = { far: 3.5, gain: 15, dot: 1.1, hide: 0.3, spread: null, most: 8, haze: 3, mist: 0.03, lift: 1.4, budget: 340000, warm: 1, gold: 0.85, red: 0.9, roll: 1 };
const ease = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); }, mixed = (a, b, t) => a.map((v, q) => v + (b[q] - v) * t);
function painter(b, { w = 600, h = 323 } = {}) {
  const { D, W, P, e } = b, wide = w + 2, L = new Float32Array(wide * (h + 2) * 6), px = new Uint32Array(w * h), GROUND = 0xff050703, { dye } = b.e.E, ink3 = (name) => { const v = dye(e.palette, name); return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255]; }, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  W.inkTables(); const GOLD = mixed(ink3('tangerine'), ink3('daffodil'), 0.55), RED = mixed(ink3('deep-red'), ink3('light-red'), 0.25);
  let order = new Uint32Array(0), keys = new Float32Array(0), at2 = new Float32Array(0);
  /** `eye`: turn, tip (radians), from (map widths, of the drawing at its widest). Hands what it did. */
  return function draw(pts, minute, { turn = 0.35, tip = 0.21, look = {}, seen = b.K.seenAt(minute), from = null, fallen = D.fallenAt(minute), lens = 0.42, exposure = 1, slide = 0, way = [0, 0, -1], unit = null } = {}) {
    const S = { ...LOOK, ...look }; if (S.spread === null) S.spread = 0.5 * ease((minute - 40) / 8); const mist = Float32Array.from({ length: 256 }, (_, i) => { const f = (i / 255) * b.C.FOLD_MOST, t = ease((f - 0.15) / 0.75), young = 1 - ease((minute - 6) / 7); return (S.mist + (1 - S.mist) * Math.max(t, young)) * (1 + (S.lift - 1) * ease((f - 0.9) / 1.2)); }), lensH = lens * Math.max(0.62, (w * 9) / (h * 16)), focal = w / 2 / lensH, half = lens * (9 / 16) * S.far, A = P.ROUND.radius, k = unit ?? (seen.size * half) / seen.round, wave = W.waveOf(b.n), moved = slide > 0, ct = Math.cos(slide), st = Math.sin(slide), far = from ?? S.far, eye = W.eyeAt([0, 0, 0], far, turn, tip, lensH), [r0, r1, r2] = eye.right, [d0, d1, d2] = eye.down, [a0, a1, a2] = eye.ahead, N = D.FALL.n, { edge, band, to, pressed } = fallen, dark = edge * k;
    if (keys.length < pts.count) { order = new Uint32Array(pts.count); keys = new Float32Array(pts.count); at2 = new Float32Array(pts.count * 8); }
    let n = 0; const bins = new Uint32Array(4097), all = moved ? Math.PI - edge : seen.round, near = Math.max(0, far - all * k * 1.02), span = far + all * k * 1.02 - near;
    // (A piece of the web as large in the drawing as it is on the skin, times how much larger the drawing makes it.)
    const scale = (k / A);
    for (let i = 0; i < pts.count; i += 1) {
      const X = pts.at[i * 4], Y = pts.at[i * 4 + 1], Z = pts.at[i * 4 + 2], C = pts.at[i * 4 + 3], s = Math.sqrt(X * X + Y * Y + Z * Z), x = Math.atan2(s, C), u = (x / Math.PI) * N, j = Math.min(N - 1, u | 0), f = u - j, g = to[j] + (to[j + 1] - to[j]) * f; if (g <= edge && edge > 0) continue; if (g <= 0) continue; const part1 = moved ? 1 : b.K.partSeen(g * b.K.unevenAt(X / (s + 1e-9), Y / (s + 1e-9), Z / (s + 1e-9), wave), seen); if (part1 <= 0.01) continue;
      let m = (g * k) / Math.max(1e-6, s), px1 = X * m, py1 = Y * m, pz1 = Z * m, r = g;
      // (The drawing's middle moved round: where it fell to, seen from there, in its own direction and at its own distance.)
      if (moved) { const l = Math.sin(g) / Math.max(1e-6, s), c1 = Math.cos(g), x1 = X * l, y1 = Y * l, z2 = Z * l, e1 = x1 * way[0] + y1 * way[1] + z2 * way[2], along = c1 * ct + e1 * st, turn1 = -c1 * st + e1 * ct - e1, a = x1 + way[0] * turn1, b1 = y1 + way[1] * turn1, c2 = z2 + way[2] * turn1, q = Math.sqrt(a * a + b1 * b1 + c2 * c2); r = Math.atan2(q, along); m = (r * k) / Math.max(1e-6, q); px1 = a * m; py1 = b1 * m; pz1 = c2 * m; }
      const z1 = px1 * a0 + py1 * a1 + pz1 * a2 + far; if (z1 < 0.02) continue; const iz = 1 / z1, U = (px1 * r0 + py1 * r1 + pz1 * r2) * iz * focal + w / 2, V = (px1 * d0 + py1 * d1 + pz1 * d2) * iz * focal + h / 2; if (!(U >= 0 && V >= 0 && U < w && V < h)) continue;
      // The dark is a body: where the line of sight comes into it, it ends.
      if (dark > 0 && !moved) { const ex = px1 - eye.at[0], ey = py1 - eye.at[1], ez = pz1 - eye.at[2], l2 = ex * ex + ey * ey + ez * ez, t = -(ex * eye.at[0] + ey * eye.at[1] + ez * eye.at[2]) / l2; if (t > 0 && t < 1) { const qx = eye.at[0] + ex * t, qy = eye.at[1] + ey * t, qz = eye.at[2] + ez * t; if (qx * qx + qy * qy + qz * qz < dark * dark) continue; } }
      const press = pressed[j] + (pressed[j + 1] - pressed[j]) * f, gap = edge > 0 ? (g - edge) / band : 9, stretch = r / Math.max(1e-3, Math.sin(Math.min(Math.PI - 1e-3, r)));
      const o = n * 8; at2[o] = U; at2[o + 1] = V; at2[o + 2] = iz; at2[o + 3] = part1 * pts.much[i] * (stretch / (1 + stretch / S.most)) ** (2 * S.spread); at2[o + 4] = gap; at2[o + 5] = i; void press; const cover = pts.size[i] * stretch * iz; at2[o + 6] = Math.max(-60, Math.log2(cover * cover)); const key = Math.max(0, Math.min(4095, (((z1 - near) / span) * 4096) | 0)); keys[n] = key; n += 1;
    }
    // HOW MANY ARE DRAWN: about `budget`, and those where a piece of cloth covers the most: near by and where the drawing stretches it all of its points, in the crowded middle few, each standing for more.
    let [lo, hi] = [-60, 60]; const sums = new Float64Array(1201); for (let q = 0; q < n; q += 1) sums[Math.round((at2[q * 8 + 6] + 60) * 10)] += 1; const drawnAt = (c) => { let t = 0; for (let v = 0; v <= 1200; v += 1) if (sums[v] > 0) t += sums[v] * 2 ** -Math.min(6, Math.max(0, c - (v / 10 - 60))); return t; }; if (drawnAt(-60) <= S.budget) hi = lo = -60; for (let q = 0; q < 24; q += 1) { const c = (lo + hi) / 2; if (drawnAt(c) > S.budget) lo = c; else hi = c; } const full = hi; let drawn = 0;
    bins.fill(0); for (let q = 0; q < n; q += 1) { const o = q * 8, e = Math.min(6, Math.max(0, full - at2[o + 6])), k0 = Math.floor(e), next = 1 - (e - k0), rank = pts.rank[at2[o + 5]], whole = e === 0 ? 7 : 6 - k0, part = rank < whole ? 1 : rank === whole ? next : 0; at2[o + 7] = e === 0 ? 1 : part * 2 ** (k0 + 1) / (1 + next); if (part > 0) { bins[keys[q] + 1] += 1; drawn += 1; } else keys[q] = -1; }
    for (let q = 0; q < 4096; q += 1) bins[q + 1] += bins[q]; for (let q = 0; q < n; q += 1) if (keys[q] >= 0) order[bins[keys[q]]++] = q;
    L.fill(0); const gain = S.gain * exposure * (moved ? 1 : b.K.lightAt(minute)) * focal * focal * (1 / 65536) * scale * scale;
    for (let q = 0; q < drawn; q += 1) {
      const o = order[q] * 8, i = at2[o + 5], iz = at2[o + 2], z1 = 1 / iz, c = (((at2[o + 1] | 0) + 1) * wide + (at2[o] | 0) + 1) * 6, through = 1 - L[c + 2]; if (through <= 0) continue; const gap = at2[o + 4], deep = Math.max(0, z1 - (far - all * k * 0.75)) / (all * k), fade = Math.exp(-deep * S.haze * 0.75), cool = 0.35 + 0.65 * Math.exp(-0.6 * deep * S.haze), fold = pts.fold[i];
      const li = Math.min(S.dot, at2[o + 3] * at2[o + 7] * gain * iz * iz * mist[fold]), gone = gap >= 1 ? 1 : ease(gap / 0.3), gold = gap >= 1 ? 0 : S.gold * ease((1 - gap) / 0.5), red = gap >= 0.55 ? 0 : S.red * ease((0.55 - gap) / 0.4), own = through * li * fade * gone, wi = W.INK[fold] * cool * S.warm;
      L[c + 2] += through * li * S.hide * gone; L[c] += own; L[c + 1] += own * wi; L[c + 3] += own * gold; L[c + 4] += own * red; const glow = W.GLOW[fold] * own; if (glow > 0) for (const beside of [-6, 6, -wide * 6, wide * 6]) { L[c + beside] += glow; L[c + beside + 1] += glow * wi; L[c + beside + 3] += glow * gold; L[c + beside + 4] += glow * red; }
    }
    const table = W.inksAt(e.palette, GROUND, minute), ROLL = W.rollOf(minute), { tones } = W.PAINT, back = [GROUND & 255, (GROUND >>> 8) & 255, (GROUND >>> 16) & 255]; W.thickTable(); let lit = 0;
    for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) {
      const c = ((y + 1) * wide + x + 1) * 6, all = L[c], l = Math.min(W.PAINT.cap, all), j = Math.min(2047, (l * 256) | 0), t = (ROLL[j] + BAYER[(y & 3) * 4 + (x & 3)]) | 0; if (t <= 0 || all <= 1e-6) { px[i] = GROUND; continue; } lit += 1; const warm = Math.min(W.INKS - 1, ((L[c + 1] / all + W.THICK[j]) * (W.INKS - 1)) | 0); let v = table[warm * (tones + 2) + t]; const gold = L[c + 3] / all, red = L[c + 4] / all;
      // (Gold only where much is pressed together: a thread, not a loose piece.)
      if (gold > 0.01 || red > 0.01) { const b0 = Math.min(1, t / tones); let rgb = [v & 255, (v >>> 8) & 255, (v >>> 16) & 255]; rgb = mixed(rgb, mixed(back, GOLD, b0), gold * ease((l - 0.12) / 0.9)); rgb = mixed(rgb, mixed(back, RED, b0), red); v = ((255 << 24) | (Math.round(rgb[2]) << 16) | (Math.round(rgb[1]) << 8) | Math.round(rgb[0])) >>> 0; } px[i] = v;
    }
    return { px, w, h, drawn, lit: (100 * lit) / (w * h) };
  };
}
module.exports = { painter, LOOK, ease };
if (require.main === module) {
  const { bench, opt, say, view } = require('./kit.cjs'), out = opt('out', '/tmp/life'), b = bench({ n: Number(opt('n', 480)), set: JSON.parse(opt('set', '{}')) }), draw = painter(b, { w: Number(opt('w', 600)), h: Number(opt('h', 323)) }), look = JSON.parse(opt('look', '{}'));
  for (const m of opt('minutes', '12,27,40,48,50').split(',').map(Number)) { const p = b.points(m, JSON.parse(opt('read', 'null')) ?? {}, opt('name', '')), r = draw(p, m, { look }); view.png(`${out}/${m}${opt('as', '')}.png`, r.px, r.w, r.h, 2, 0xff050703); say(`${m}: ${r.drawn} drawn, ${r.lit.toFixed(1)} in 100 lit`); }
}
