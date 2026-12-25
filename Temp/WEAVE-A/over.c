/* OVER AND UNDER: the page's own cloth (`weft` in zoom.c), laid not into a flat picture but into slices one behind another, so that near can stand before far. Built by lay.cjs (clang). */
#include "../../scripts/web-kernel/zoom.c"
/**
 * THE NEAREST PULL. In a rope many cloths fill the same room, and what lies close together falls together: threads. The gathering's own mesh is several cells wide and can't let it. So: the cloth is laid into a mesh about a cell wide that stands
 * still in space (one for a patch, the same from every side), every place is pulled to where more lies near it than round about, and that is done again a few times. `pull`: the hills of each time, so any part of the cloth can be brought to where it ends.
 */
#define TIMES 6
static struct { int n, times; float from[3], per, by; float *hill[TIMES]; } near_;
OUT void nearest(int n, float x, float y, float z, float per, float by) { near_.n = n; near_.times = 0; near_.from[0] = x; near_.from[1] = y; near_.from[2] = z; near_.per = per; near_.by = by; }
OUT void more(float *hill) { near_.hill[near_.times++] = hill; }
/** A place (in squares) after every pull there is. */
static inline V pulled(V p) {
  const int n = near_.n, A = n, B = n * n; const V one = ALL(near_.by), top = ALL(1.0f), low = ALL(-1.0f);
  for (int s = 0; s < near_.times; s += 1) {
    const V f = wasm_f32x4_floor(p), t = SUB(p, f); const int x = (int)X_(f), y = (int)Y_(f), z = (int)Z_(f); if (x < 0 || y < 0 || z < 0 || x >= n - 1 || y >= n - 1 || z >= n - 1) return p;
    const float *h = near_.hill[s] + z * B + y * A + x, a = X_(t), b = Y_(t), c = Z_(t), a0 = 1 - a, b0 = 1 - b, c0 = 1 - c;
    const float h0 = h[0], h1 = h[1], h2 = h[A], h3 = h[A + 1], h4 = h[B], h5 = h[B + 1], h6 = h[B + A], h7 = h[B + A + 1];
    const V d = wasm_f32x4_make(((h1 - h0) * b0 + (h3 - h2) * b) * c0 + ((h5 - h4) * b0 + (h7 - h6) * b) * c, ((h2 - h0) * a0 + (h3 - h1) * a) * c0 + ((h6 - h4) * a0 + (h7 - h5) * a) * c, ((h4 - h0) * a0 + (h5 - h1) * a) * b0 + ((h6 - h2) * a0 + (h7 - h3) * a) * b, 0);
    p = ADD(p, wasm_f32x4_pmax(low, wasm_f32x4_pmin(top, MUL(d, one))));
  }
  return p;
}
static inline V squares(V P) { return MUL(SUB(P, wasm_f32x4_make(near_.from[0], near_.from[1], near_.from[2], 0)), ALL(near_.per)); }
/** The whole cloth into that mesh, pulled as far as it is: even matter weighs `even` in all a parent's share. */
OUT void settle(const Carrier *k, const int *q, int count, const Mesh *m, const float *thick, float fine, float less, int top, float mass, float *to, int first, int each_) {
  const int n = near_.n, A = n, B = n * n; int cc[8]; float gg[8]; for (int i = 0; i < n * n * n; i += 1) to[i] = 0;
  for (int i = first; i < count; i += each_) {
    const float x0 = q[i * 3] * k->r - k->lo[0] - 0.5f, y0 = q[i * 3 + 1] * k->r - k->lo[1] - 0.5f, z0 = q[i * 3 + 2] * k->r - k->lo[2] - 0.5f, h = k->r * 0.5f;
    const V M = borne(k, k->all, gone(k, x0 + h, y0 + h, z0 + h)); if (X_(M) > 1e6f) continue; const V s0 = squares(M); if (X_(s0) < -20 || Y_(s0) < -20 || Z_(s0) < -20 || X_(s0) > n + 20 || Y_(s0) > n + 20 || Z_(s0) > n + 20) continue;
    float t = 0.3f; if (about(m, M, cc, gg)) { float l = 0; for (int j = 0; j < 8; j += 1) l += gg[j] * thick[cc[j]]; if (l > t) t = l; } if (t < 0.7f) continue; union { float f; int i; } l2 = { t }; const float lt = (float)(l2.i - 1064866805) * 1.1920929e-7f * -0.69314718f, want = fine * two_e(lt * less), few = 1.6f * two_e(lt * 0.33f), sharp = few > 0.7f ? 0.7f : few;
    int c = 1; while (c < top && want >= c * 1.41421356f) c *= 2; const int C = c + 1, CC = C * C; const float by = (float)k->r / c, each = mass / (c * c * c);
    for (int z = 0, o = 0; z < C; z += 1) for (int y = 0; y < C; y += 1) for (int x = 0; x < C; x += 1, o += 1) { const V P = borne(k, k->all, gone(k, x0 + x * by, y0 + y * by, z0 + z * by)); bent[o] = X_(P) > 1e6f ? ALL(1e9f) : squares(P); }
    for (int z = 0; z < c; z += 1) for (int y = 0; y < c; y += 1) for (int x = 0; x < c; x += 1) {
      const V *g = bent + z * CC + y * C + x; const V p[8] = { g[0], g[1], g[C], g[C + 1], g[CC], g[CC + 1], g[CC + C], g[CC + C + 1] }; int w[3], bad = 0; for (int j = 0; j < 8; j += 1) bad |= X_(p[j]) > 1e6f; if (bad) continue;
      for (int j = 0; j < 3; j += 1) { V big = ALL(0); for (int v = 0; v < 8; v += 1) if (!((v >> j) & 1)) big = wasm_f32x4_pmax(big, wasm_f32x4_abs(SUB(p[v | 1 << j], p[v]))); float f = X_(big) > Y_(big) ? X_(big) : Y_(big); if (Z_(big) > f) f = Z_(big); w[j] = f * sharp >= 20 ? 20 : (int)(f * sharp) + 1; }
      const float part = each / (w[0] * w[1] * w[2]);
      for (int c1 = 0; c1 < w[2]; c1 += 1) for (int b1 = 0; b1 < w[1]; b1 += 1) for (int a1 = 0; a1 < w[0]; a1 += 1) { const V a = ALL((a1 + 0.5f) / w[0]), b = ALL((b1 + 0.5f) / w[1]), d = ALL((c1 + 0.5f) / w[2]), P = pulled(MID(MID(MID(p[0], p[1], a), MID(p[2], p[3], a), b), MID(MID(p[4], p[5], a), MID(p[6], p[7], a), b), d)), f = wasm_f32x4_floor(P), u = SUB(P, f); const int X = (int)X_(f), Y = (int)Y_(f), Z = (int)Z_(f); if (X < 0 || Y < 0 || Z < 0 || X >= n - 1 || Y >= n - 1 || Z >= n - 1) continue;
        float *o = to + Z * B + Y * A + X; const float e = X_(u), g1 = Y_(u), h1 = Z_(u), l = part * (1 - h1), r = part * h1, l0 = l * (1 - g1), l1 = l * g1, r0 = r * (1 - g1), r1 = r * g1; o[0] += l0 * (1 - e); o[1] += l0 * e; o[A] += l1 * (1 - e); o[A + 1] += l1 * e; o[B] += r0 * (1 - e); o[B + 1] += r0 * e; o[B + A] += r1 * (1 - e); o[B + A + 1] += r1 * e; }
    }
  }
}
/** A mesh run together over r squares each way, `times` over (a row at a time in `row`). */
OUT void soften(float *g, int n, int r, int times, float *row) {
  const float by = 1.0f / (2 * r + 1); for (int k = 0; k < times; k += 1) for (int a = 0; a < 3; a += 1) { const int s = a == 0 ? 1 : a == 1 ? n : n * n, s1 = a == 0 ? n : 1, s2 = a == 2 ? n : n * n; 
    for (int j = 0; j < n; j += 1) { if (a == 0) { for (int i = 0; i < n; i += 1) { float *l = g + j * s2 + i * s1; float v = 0; for (int x = 0; x < n; x += 1) row[x] = l[x]; for (int x = -r; x <= r; x += 1) v += row[x < 0 ? 0 : x]; for (int x = 0; x < n; x += 1) { l[x] = v * by; v += row[x + r + 1 < n ? x + r + 1 : n - 1] - row[x - r > 0 ? x - r : 0]; } } }
      else { float *l = g + j * s2; /* n rows side by side: the running sum of each */ float *sum = row + n * n; for (int x = 0; x < n; x += 1) for (int i = 0; i < n; i += 1) row[x * n + i] = l[x * s + i]; for (int i = 0; i < n; i += 1) sum[i] = 0; for (int x = -r; x <= r; x += 1) for (int i = 0; i < n; i += 1) sum[i] += row[(x < 0 ? 0 : x) * n + i];
        for (int x = 0; x < n; x += 1) { const float *in = row + (x + r + 1 < n ? x + r + 1 : n - 1) * n, *out = row + (x - r > 0 ? x - r : 0) * n; float *to = l + x * s; for (int i = 0; i < n; i += 1) { to[i] = sum[i] * by; sum[i] += in[i] - out[i]; } } } } }
}
/** How much more lies at a place than round about it (`wide`), on the logarithm; and only where there is a rope at all (`least` times even). */
OUT void hills(float *g, const float *wide, int cells, float least) { for (int i = 0; i < cells; i += 1) { union { float f; int i; } a = { g[i] + 0.05f }, b = { wide[i] + 0.05f }; const float w = wide[i] / (wide[i] + least); g[i] = (float)(a.i - b.i) * 1.1920929e-7f * w; } }

/** A part of the picture (cell across, down, how far) brought to where the nearest pull takes it. */
static inline V brought(const float *e, V E, V P) {
  if (near_.times == 0) return P; const float D = Z_(P), a = (X_(P) - e[19]) * D / e[12], b = (Y_(P) - e[20]) * D / e[12]; const V R = GET(e + 3), W = GET(e + 6), A = GET(e + 9), at = squares(ADD(E, ADD(ADD(MUL(R, ALL(a)), MUL(W, ALL(b))), MUL(A, ALL(D))))), d = MUL(SUB(pulled(at), at), ALL(1 / near_.per));
  const V r = MUL(d, R), w = MUL(d, W), h = MUL(d, A); const float D1 = D + X_(h) + Y_(h) + Z_(h), f = e[12] / D1; return wasm_f32x4_make((a + X_(r) + Y_(r) + Z_(r)) * f + e[19], (b + X_(w) + Y_(w) + Z_(w)) * f + e[20], D1, W_(P));
}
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
        for (int j = 0; j < many; j += 1) { const V A = ALL(unit(dice(id, j * 4))), B = ALL(unit(dice(id, j * 4 + 1))), D = ALL(unit(dice(id, j * 4 + 2))); V P = MIX(MIX(MIX(p[0], p[1], A), MIX(p[2], p[3], A), B), MIX(MIX(p[4], p[5], A), MIX(p[6], p[7], A), B), D); P = brought(e, E, P); const float u = X_(P), v = Y_(P), t = (Z_(P) - e[14]) * e[15]; if (!(u >= 0 && v >= 0 && u < w && v < h && t > 0 && t < 1) || stars >= room) continue;
          const u32 own = dice(id, j * 4 + 3); float *o = gal + 4 * stars++; o[0] = (int)v * w + (int)u; o[1] = (int)(t * bins); o[2] = unit(own); o[3] = unit(own * 2654435761u); } }
      for (int c1 = 0; c1 < m[2]; c1 += 1) { const V T = ALL((c1 + 0.5f) / m[2]), p0 = MID(p[0], p[4], T), p1 = MID(p[1], p[5], T), p2 = MID(p[2], p[6], T), p3 = MID(p[3], p[7], T);
        for (int b1 = 0; b1 < m[1]; b1 += 1) { const V B = ALL((b1 + 0.5f) / m[1]), q0 = MID(p0, p2, B), q1 = MID(p1, p3, B), d = MUL(SUB(q1, q0), ALL(1.0f / m[0])); V P = ADD(q0, MUL(d, ALL(0.5f)));
          for (int a1 = 0; a1 < m[0]; a1 += 1, P = ADD(P, d)) { const V Q = brought(e, E, P); const float u = X_(Q), v = Y_(Q), D = Z_(Q), t = (D - e[14]) * e[15]; if (!(u >= 0 && v >= 0 && u < w && v < h && t > 0 && t < 1)) continue; const float l = part / (D * D); const float at = t * (bins - 1), f1 = at - (int)at, l1 = l * f1, l0 = l - l1, H = W_(P); float *o = vol + (((int)v * w + (int)u) * bins + (int)at) * 2; o[0] += l0; o[1] += l0 * H; o[2] += l1; o[3] += l1 * H; } } }
    }
  }
  return stars;
}
/** Each cell's slices run together by a quarter, a half and a quarter: with the two slices each part was shared between, a thread that goes from one slice to the next keeps its light (within 4 in 100 at the square). */
OUT void smooth(float *vol, int cells, int bins) {
  for (int i = 0; i < cells; i += 1) { float *o = vol + i * bins * 2, a = 0, b = 0; for (int z = 0; z < bins; z += 1) { const float m = o[z * 2], q = o[z * 2 + 1], m1 = z + 1 < bins ? o[z * 2 + 2] : 0, q1 = z + 1 < bins ? o[z * 2 + 3] : 0; o[z * 2] = 0.25f * (a + m1) + 0.5f * m; o[z * 2 + 1] = 0.25f * (b + q1) + 0.5f * q; a = m; b = q; } }
}
