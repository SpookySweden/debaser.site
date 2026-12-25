/* OVER AND UNDER: the page's own cloth (`weft` in zoom.c), laid not into a flat picture but into slices one behind another, so that near can stand before far. Built by lay.cjs (clang). */
#include "../../scripts/web-kernel/zoom.c"
/** As `weft`; into `vol`: `bins` slices of w by h, two numbers each: matter (even matter in the whole layer weighs 1), heat times matter. Galaxies into `gal` (4 each: cell, slice, light, dice); hands their number. */
OUT int deep(const Carrier *k, const int *q, const u8 *s, int n, const float *e, int w, int h, int bins, float *vol, float *gal, int room, int most, float fine) {
  int stars = 0; const V E = wasm_f32x4_make(e[0], e[1], e[2], 0); const int flat = w * h;
  for (int i = 0; i < n; i += 1) {
    const int c = s[i], C = c + 1, CC = C * C; if (c == 0) continue;
    const float f0 = 1.2f * c / fine, sharp = f0 > 1.2f ? 1.2f : f0 < 0.45f ? 0.45f : f0;
    const float by = (float)k->r / c, x0 = q[i * 3] * k->r - k->lo[0] - 0.5f, y0 = q[i * 3 + 1] * k->r - k->lo[1] - 0.5f, z0 = q[i * 3 + 2] * k->r - k->lo[2] - 0.5f;
    for (int z = 0, o = 0; z < C; z += 1) for (int y = 0; y < C; y += 1) for (int x = 0; x < C; x += 1, o += 1) {
      const float ux = x0 + x * by, uy = y0 + y * by, uz = z0 + z * by; const V P = borne(k, k->all, gone(k, ux, uy, uz)), d = SUB(P, E); const float qx = X_(d), qy = Y_(d), qz = Z_(d), D = qx * e[9] + qy * e[10] + qz * e[11], f = e[12] / D;
      bent[o] = D > e[13] && D < 1e6f ? wasm_f32x4_make((qx * e[3] + qy * e[4] + qz * e[5]) * f + e[19], (qx * e[6] + qy * e[7] + qz * e[8]) * f + e[20], D, W_(P)) : ALL(1e9f);
    }
    const float mass = e[16] / (c * c * c), rate = e[17] / (c * c * c);
    for (int z = 0; z < c; z += 1) for (int y = 0; y < c; y += 1) for (int x = 0; x < c; x += 1) {
      const V *g = bent + z * CC + y * C + x; const V p[8] = { g[0], g[1], g[C], g[C + 1], g[CC], g[CC + 1], g[CC + C], g[CC + C + 1] };
      V a = p[0], b = p[0]; for (int j = 1; j < 8; j += 1) { a = wasm_f32x4_pmin(a, p[j]); b = wasm_f32x4_pmax(b, p[j]); }
      if (X_(b) < 0 || Y_(b) < 0 || X_(a) >= w || Y_(a) >= h || Z_(b) > 1e6f || (Z_(b) - e[14]) * e[15] <= 0 || (Z_(a) - e[14]) * e[15] >= 1) continue;
      int m[3]; for (int j = 0; j < 3; j += 1) { V big = ALL(0); for (int v = 0; v < 8; v += 1) if (!((v >> j) & 1)) big = wasm_f32x4_pmax(big, wasm_f32x4_abs(SUB(p[v | 1 << j], p[v]))); const float f = X_(big) > Y_(big) ? X_(big) : Y_(big); m[j] = f * sharp >= most ? most : (int)(f * sharp) + 1; }
      { const int j = m[0] <= m[1] && m[0] <= m[2] ? 0 : m[1] <= m[2] ? 1 : 2; if (m[j] > 2) m[j] = 2; }
      const float part = mass / (m[0] * m[1] * m[2]);
      if (rate > 0) { const u32 id = (u32)(q[i * 3] * 73856093) ^ (u32)(q[i * 3 + 1] * 19349663) ^ (u32)(q[i * 3 + 2] * 83492791) ^ (u32)(((z * 64 + y) * 64 + x) * 64 + c); int many = (int)rate; if (unit(dice(id, 71)) < rate - many) many += 1;
        for (int j = 0; j < many; j += 1) { const V A = ALL(unit(dice(id, j * 4))), B = ALL(unit(dice(id, j * 4 + 1))), D = ALL(unit(dice(id, j * 4 + 2))), P = MIX(MIX(MIX(p[0], p[1], A), MIX(p[2], p[3], A), B), MIX(MIX(p[4], p[5], A), MIX(p[6], p[7], A), B), D); const float u = X_(P), v = Y_(P), t = (Z_(P) - e[14]) * e[15]; if (!(u >= 0 && v >= 0 && u < w && v < h && t > 0 && t < 1) || stars >= room) continue;
          const u32 own = dice(id, j * 4 + 3); float *o = gal + 4 * stars++; o[0] = (int)v * w + (int)u; o[1] = (int)(t * bins); o[2] = unit(own); o[3] = unit(own * 2654435761u); } }
      for (int c1 = 0; c1 < m[2]; c1 += 1) { const V T = ALL((c1 + 0.5f) / m[2]), p0 = MID(p[0], p[4], T), p1 = MID(p[1], p[5], T), p2 = MID(p[2], p[6], T), p3 = MID(p[3], p[7], T);
        for (int b1 = 0; b1 < m[1]; b1 += 1) { const V B = ALL((b1 + 0.5f) / m[1]), q0 = MID(p0, p2, B), q1 = MID(p1, p3, B), d = MUL(SUB(q1, q0), ALL(1.0f / m[0])); V P = ADD(q0, MUL(d, ALL(0.5f)));
          for (int a1 = 0; a1 < m[0]; a1 += 1, P = ADD(P, d)) { const float u = X_(P), v = Y_(P), D = Z_(P), t = (D - e[14]) * e[15]; if (!(u >= 0 && v >= 0 && u < w && v < h && t > 0 && t < 1)) continue; const float l = part / (D * D); float *o = vol + (((int)v * w + (int)u) * bins + (int)(t * bins)) * 2; o[0] += l; o[1] += l * W_(P); } } }
    }
  }
  return stars;
}
