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
/** Into how many parts a piece is cut each of its three ways, one to a square it COVERS. In a rope the cloth is drawn so long that all three ways of a piece run along it: they fill one length and not its cube. So the longest counts whole, the next only as far as it leaves the first, the last as far as it leaves both. */
static inline float dot3(V a, V b) { const V c = MUL(a, b); return X_(c) + Y_(c) + Z_(c); }
static inline void fills(const V *p, float sharp, int most, int *w) {
  V d[3]; float l[3]; for (int j = 0; j < 3; j += 1) { l[j] = -1; for (int v = 0; v < 8; v += 1) if (!((v >> j) & 1)) { const V a = SUB(p[v | 1 << j], p[v]); const float q = dot3(a, a); if (q > l[j]) { l[j] = q; d[j] = a; } } }
  const int a = l[0] >= l[1] && l[0] >= l[2] ? 0 : l[1] >= l[2] ? 1 : 2, b0 = (a + 1) % 3, c0 = (a + 2) % 3; const float la = l[a] + 1e-12f;
  V x = SUB(d[b0], MUL(d[a], ALL(dot3(d[b0], d[a]) / la))), y = SUB(d[c0], MUL(d[a], ALL(dot3(d[c0], d[a]) / la))); float lx = dot3(x, x), ly = dot3(y, y); int b = b0, c = c0; if (ly > lx) { const V t = x; x = y; y = t; const float u = lx; lx = ly; ly = u; b = c0; c = b0; }
  y = SUB(y, MUL(x, ALL(dot3(y, x) / (lx + 1e-12f)))); ly = dot3(y, y); const float f[3] = { __builtin_sqrtf(la) * sharp, __builtin_sqrtf(lx) * sharp, __builtin_sqrtf(ly) * sharp };
  w[a] = f[0] >= most ? most : (int)f[0] + 1; w[b] = f[1] >= most ? most : (int)f[1] + 1; w[c] = f[2] >= most ? most : (int)f[2] + 1;
}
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
      const V *g = bent + z * CC + y * C + x; const V p[8] = { g[0], g[1], g[C], g[C + 1], g[CC], g[CC + 1], g[CC + C], g[CC + C + 1] }; int w[3], bad = 0; for (int j = 0; j < 8; j += 1) bad |= X_(p[j]) > 1e6f; if (bad) continue; { V lo = p[0], hi = p[0]; for (int j = 1; j < 8; j += 1) { lo = wasm_f32x4_pmin(lo, p[j]); hi = wasm_f32x4_pmax(hi, p[j]); } if (X_(hi) < -3 || Y_(hi) < -3 || Z_(hi) < -3 || X_(lo) > n + 3 || Y_(lo) > n + 3 || Z_(lo) > n + 3) continue; }
      fills(p, sharp, 20, w);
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

/** e to the x's own way back: 2 to the v. */
static inline float two(float l) { const float f = l - __builtin_floorf(l); union { int i; float f; } b; b.i = (int)((l + 126.94269504f + 0.33718944f * f * (f - 1)) * 8388608.0f); return b.f; }
static inline float lb(float v) { union { float f; int i; } a = { v }; const float m = (float)((a.i & 0x7fffff) | 0x3f800000); (void)m; union { int i; float f; } c = { (a.i & 0x7fffff) | 0x3f800000 }; return (float)((a.i >> 23) - 127) + (c.f - 1) * (1.33718944f + 0.33718944f * (1 - c.f)) ; }
typedef unsigned short u16;
static inline u16 whole(float v) { return v <= 0 ? 0 : v >= 65535 ? 65535 : (u16)(v + 0.5f); }
/**
 * A patch as it stands in space, once for every side: every part of its cloth where the nearest pull has brought it, five whole numbers each: x, y, z (65536 to the mesh), its matter and its heat (1024 to a doubling, from -40; matter against what a square of even matter holds). Every `each_`th parent from `first` on.
 * And its galaxies, dealt by weight (`rate` to a parent's matter, more than any depth shows), five each: x, y, z, luck (its root, so that the great ones are told apart), dice; `rank` comes with the order: the first ones stay when fewer are shown.
 */
OUT int strewn_(const Carrier *k, const int *q, int count, const Mesh *m, const float *thick, float fine, float less, int top, float mass, float rate, u16 *out, int room, float *gal, int seats, int *found, int first, int each_) {
  const int n = near_.n; const float to = 65536.0f / n, R = 0.5f * n, R2 = (R + 6) * (R + 6); int cc[8], many = 0, stars = 0; float gg[8];
  for (int i = first; i < count; i += each_) {
    const float x0 = q[i * 3] * k->r - k->lo[0] - 0.5f, y0 = q[i * 3 + 1] * k->r - k->lo[1] - 0.5f, z0 = q[i * 3 + 2] * k->r - k->lo[2] - 0.5f, h = k->r * 0.5f;
    const V M = borne(k, k->all, gone(k, x0 + h, y0 + h, z0 + h)); if (X_(M) > 1e6f) continue; const V s0 = SUB(squares(M), ALL(R)); if (X_(s0) * X_(s0) + Y_(s0) * Y_(s0) + Z_(s0) * Z_(s0) > (R + 40) * (R + 40)) continue;
    float t = 0.3f; if (about(m, M, cc, gg)) { float l = 0; for (int j = 0; j < 8; j += 1) l += gg[j] * thick[cc[j]]; if (l > t) t = l; } union { float f; int i; } l2 = { t }; const float lt = (float)(l2.i - 1064866805) * 1.1920929e-7f * -0.69314718f, want = fine * two_e(lt * less), f1 = 1.9f * two_e(lt * less), sharp = f1 > 1.25f ? 1.25f : f1 < 0.3f ? 0.3f : f1, least = t / 16; u32 roll = (u32)i * 2654435761u + 77;
    int c = 1; while (c < top && want >= c * 1.41421356f) c *= 2; const int C = c + 1, CC = C * C; const float by = (float)k->r / c, each = mass / (c * c * c), deal = rate / (c * c * c);
    for (int z = 0, o = 0; z < C; z += 1) for (int y = 0; y < C; y += 1) for (int x = 0; x < C; x += 1, o += 1) { const V P = borne(k, k->all, gone(k, x0 + x * by, y0 + y * by, z0 + z * by)); bent[o] = X_(P) > 1e6f ? ALL(1e9f) : wasm_f32x4_replace_lane(squares(P), 3, W_(P)); }
    for (int z = 0; z < c; z += 1) for (int y = 0; y < c; y += 1) for (int x = 0; x < c; x += 1) {
      const V *g = bent + z * CC + y * C + x; const V p[8] = { g[0], g[1], g[C], g[C + 1], g[CC], g[CC + 1], g[CC + C], g[CC + C + 1] }; int w[3], bad = 0; for (int j = 0; j < 8; j += 1) bad |= X_(p[j]) > 1e6f; if (bad) continue; { V lo = p[0], hi = p[0]; for (int j = 1; j < 8; j += 1) { lo = wasm_f32x4_pmin(lo, p[j]); hi = wasm_f32x4_pmax(hi, p[j]); } const V mid = ALL(R), off = wasm_f32x4_pmax(ALL(0), wasm_f32x4_pmax(SUB(lo, mid), SUB(mid, hi))); if (X_(off) * X_(off) + Y_(off) * Y_(off) + Z_(off) * Z_(off) > R2) continue; }
      fills(p, sharp, 40, w);
      /* (Where it lies thick there are far more parts than one can see: those lighter than a sixteenth of what a square holds stay by their weight, and weigh that much.) */
      const float light = each / (w[0] * w[1] * w[2]), stay = light / least; const u16 much = whole((lb(stay < 1 ? least : light) + 40) * 1024); const u32 bar = stay >= 1 ? 0xffffffffu : (u32)(stay * 4294967040.0f);
      #define AT_(a, b, d) MID(MID(MID(p[0], p[1], a), MID(p[2], p[3], a), b), MID(MID(p[4], p[5], a), MID(p[6], p[7], a), b), d)
      for (int c1 = 0; c1 < w[2]; c1 += 1) for (int b1 = 0; b1 < w[1]; b1 += 1) for (int a1 = 0; a1 < w[0]; a1 += 1) { roll = roll * 1664525u + 1013904223u; if ((roll ^ (roll >> 15)) * 0x85ebca6bu > bar) continue; const V a = ALL((a1 + 0.5f) / w[0]), b = ALL((b1 + 0.5f) / w[1]), d = ALL((c1 + 0.5f) / w[2]), P0 = AT_(a, b, d), o = SUB(P0, ALL(R)); if (X_(o) * X_(o) + Y_(o) * Y_(o) + Z_(o) * Z_(o) > R2) continue; const V P = pulled(P0); const float X = X_(P), Y = Y_(P), Z = Z_(P); if (!(X >= 0 && Y >= 0 && Z >= 0 && X < n && Y < n && Z < n) || many >= room) continue;
        u16 *u = out + 5 * many++; const float hot = W_(P0); u[0] = whole(X * to); u[1] = whole(Y * to); u[2] = whole(Z * to); u[3] = much; u[4] = hot > 1e-12f ? whole((lb(hot) + 40) * 1024) : 0; }
      { const u32 id = (u32)(q[i * 3] * 73856093) ^ (u32)(q[i * 3 + 1] * 19349663) ^ (u32)(q[i * 3 + 2] * 83492791) ^ (u32)(((z * 64 + y) * 64 + x) * 64 + c); int num = (int)deal; if (unit(dice(id, 71)) < deal - num) num += 1;
        for (int j = 0; j < num && stars < seats; j += 1) { const V a = ALL(unit(dice(id, j * 5))), b = ALL(unit(dice(id, j * 5 + 1))), d = ALL(unit(dice(id, j * 5 + 2))), P = pulled(AT_(a, b, d)); float *o = gal + 5 * stars++; PUT(o, P); o[3] = unit(dice(id, j * 5 + 3)); o[4] = unit(dice(id, j * 5 + 4)); } }
    }
  }
  *found = stars; return many;
}
/** Those parts into the slices, as seen by `e`. `s`: share, and where another patch takes over: its middle (squares), from how far off to how far (squares), and whether this is the one that comes (1) or goes (0). */
OUT void shown_(const u16 *in, int many, const float *e, int w, int h, int bins, const float *s, float *vol) {
  const V E = MUL(SUB(GET(e), wasm_f32x4_make(near_.from[0], near_.from[1], near_.from[2], 0)), ALL(near_.per)); const float n = near_.n, ex = X_(E), ey = Y_(E), ez = Z_(E), to = n / 65536.0f, f = e[12], back = 1 / near_.per; const float r0 = s[4] * s[4], r1 = s[5] * s[5], span = r1 > r0 ? 1 / (r1 - r0) : 0; const float mix = s[0];
  const V rx = ALL(0); (void)rx;
  for (int i = 0; i < many; i += 1, in += 5) {
    const float X = in[0] * to, Y = in[1] * to, Z = in[2] * to, x = X - ex, y = Y - ey, z = Z - ez, D = x * e[9] + y * e[10] + z * e[11], d = D * back, t = (d - e[14]) * e[15]; if (!(t > 0 && t < 1)) continue;
    const float g = f / D, u = (x * e[3] + y * e[4] + z * e[5]) * g + e[19], v = (x * e[6] + y * e[7] + z * e[8]) * g + e[20]; if (!(u >= 0 && v >= 0 && u < w && v < h)) continue;
    float l = e[16] * two(in[3] * (1 / 1024.0f) - 40) / (d * d); if (mix != 0) { const float a = X - s[1], b = Y - s[2], c = Z - s[3], q = (a * a + b * b + c * c - r0) * span, k1 = q <= 0 ? 1 : q >= 1 ? 0 : 1 - q, in1 = mix * k1; l *= s[6] > 0 ? in1 : 1 - in1; if (l <= 0) continue; }
    const float at = t * (bins - 1), f1 = at - (int)at, l1 = l * f1, l0 = l - l1, H = in[4] ? two(in[4] * (1 / 1024.0f) - 40) : 0; float *o = vol + (((int)v * w + (int)u) * bins + (int)at) * 2; o[0] += l0; o[1] += l0 * H; o[2] += l1; o[3] += l1 * H;
  }
}
/** And the galaxies: of those there are the share `some`, four numbers each (cell, slice, luck, dice) and how much of it there is where another patch takes over. */
OUT int lights_(const float *in, int many, const float *e, int w, int h, int bins, const float *s, float some, float *out) {
  const V E = MUL(SUB(GET(e), wasm_f32x4_make(near_.from[0], near_.from[1], near_.from[2], 0)), ALL(near_.per)); const float back = 1 / near_.per, r0 = s[4] * s[4], r1 = s[5] * s[5], span = r1 > r0 ? 1 / (r1 - r0) : 0; int o = 0;
  for (int i = 0; i < many; i += 1, in += 5) { const float key = unit(dice((u32)(in[4] * 16777216.0f), 5)); if (key >= some) continue; const float x = in[0] - X_(E), y = in[1] - Y_(E), z = in[2] - Z_(E), D = x * e[9] + y * e[10] + z * e[11], t = (D * back - e[14]) * e[15]; if (!(t > 0 && t < 1)) continue; const float g = e[12] / D, u = (x * e[3] + y * e[4] + z * e[5]) * g + e[19], v = (x * e[6] + y * e[7] + z * e[8]) * g + e[20]; if (!(u >= 0 && v >= 0 && u < w && v < h)) continue;
    float l = (some - key) / (some * 0.1f); if (l > 1) l = 1; l *= layer(t); if (s[0] != 0) { const float a = in[0] - s[1], b = in[1] - s[2], c = in[2] - s[3], q = (a * a + b * b + c * c - r0) * span, in1 = s[0] * (q <= 0 ? 1 : q >= 1 ? 0 : 1 - q); l *= s[6] > 0 ? in1 : 1 - in1; } if (l <= 0) continue; float *p = out + 5 * o++; p[0] = (int)v * w + (int)u; p[1] = (int)(t * bins); p[2] = in[3]; p[3] = in[4]; p[4] = l; }
  return o;
}
/** Each cell's slices run together by a quarter, a half and a quarter: with the two slices each part was shared between, a thread that goes from one slice to the next keeps its light (within 4 in 100 at the square). */
OUT void smooth(float *vol, int cells, int bins) {
  for (int i = 0; i < cells; i += 1) { float *o = vol + i * bins * 2, a = 0, b = 0; for (int z = 0; z < bins; z += 1) { const float m = o[z * 2], q = o[z * 2 + 1], m1 = z + 1 < bins ? o[z * 2 + 2] : 0, q1 = z + 1 < bins ? o[z * 2 + 3] : 0; o[z * 2] = 0.25f * (a + m1) + 0.5f * m; o[z * 2 + 1] = 0.25f * (b + q1) + 0.5f * q; a = m; b = q; } }
}
