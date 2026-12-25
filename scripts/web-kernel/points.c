/*
 * THE WEB IN DEPTH, the kernel of its helper: the sums of `pointsPlain` in app/lib/backdrops/cyclical/web-points.ts, which says what they mean and is what they are held against
 * (Temp/check-omega-web-depth.cjs). `folds`, then `points` twice: first only counted, box by box, then written, each in its box. Every browser runs these sums alike, to the last digit.
 * Built by `node scripts/web-kernel/build.cjs` (clang) into web-points-kernel.ts.
 */
#include <wasm_simd128.h>
typedef unsigned int u32; typedef unsigned char u8;
typedef struct {
  short *off; u8 *fold; signed char *way; u8 *lit; u32 *next; u32 *at; u8 *much, *folds;
  int nx, ny, nz, whole, bx, by, bz, most, thin;
  float cell, turn, ox, oy, oz, stroke, share, edge, wall, few, top, along, about, knot, bright;
  /** Along what each lies and how far each way (three tens of bits, 128ths of a box, 512 is none), or 0: they are dots. */ u32 *ways;
} All;
#define OUT __attribute__((visibility("default")))
static inline float ease(float t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
static inline float minf(float a, float b) { return a < b ? a : b; }
OUT u32 size_of(void) { return sizeof(All); }

static inline int turn_in(int v, int n) { return v < 0 ? v + n : v >= n ? v - n : v; }
/** How many of each dot's three directions have fallen in, and the way that has the least: `foldsOf`. */
OUT void folds(All *a, float knot, float wall, float begin, float soft, int over) {
  const int nx = a->nx, ny = a->ny, nz = a->nz, s = over; const short *off = a->off; const float by = 0.5f / 256 / s, by2 = by / 2, to = 255.0f / (wall + 1 + knot);
  for (int z = 0, i = 0; z < nz; z++) for (int y = 0; y < ny; y++) {
    const short *row = off + (z * ny + y) * nx * 3, *yu = off + (z * ny + turn_in(y + s, ny)) * nx * 3, *yd = off + (z * ny + turn_in(y - s, ny)) * nx * 3, *zu = off + (turn_in(z + s, nz) * ny + y) * nx * 3, *zd = off + (turn_in(z - s, nz) * ny + y) * nx * 3;
    for (int x = 0; x < nx; x++, i++) {
      const short *xu = row + turn_in(x + s, nx) * 3, *xd = row + turn_in(x - s, nx) * 3; const int o = x * 3;
      const float A = 1 + by * (xu[0] - xd[0]), D = 1 + by * (yu[o + 1] - yd[o + 1]), F = 1 + by * (zu[o + 2] - zd[o + 2]);
      const float b = by2 * (yu[o] - yd[o] + xu[1] - xd[1]), e = by2 * (zu[o] - zd[o] + xu[2] - xd[2]), g = by2 * (zu[o + 1] - zd[o + 1] + yu[o + 2] - yd[o + 2]);
      const float q = (A + D + F) / 3, p = __builtin_sqrtf(((A - q) * (A - q) + (D - q) * (D - q) + (F - q) * (F - q) + 2 * (b * b + e * e + g * g)) / 6) + 1e-9f, ip = 1 / p;
      const float d0 = (A - q) * ip, d1 = (D - q) * ip, d2 = (F - q) * ip, b1 = b * ip, e1 = e * ip, g1 = g * ip;
      float h = (d0 * (d1 * d2 - g1 * g1) - b1 * (b1 * d2 - g1 * e1) + e1 * (b1 * g1 - d1 * e1)) / 2; h = h < -1 ? -1 : h > 1 ? 1 : h;
      // The cosine of a third of the angle whose cosine is h: by the cubic it solves (4c^3 - 3c = h), no table and no library.
      float c = 0.5f + 0.5f * __builtin_sqrtf((1 + h) / 2); for (int k = 0; k < 4; k++) c -= (4 * c * c * c - 3 * c - h) / (12 * c * c - 3 + 1e-6f); c = c < 0.5f ? 0.5f : c > 1 ? 1 : c;
      const float most = q + 2 * p * c, least = q + 2 * p * (-0.5f * c - 0.8660254f * __builtin_sqrtf(1 - c * c)), middle = 3 * q - most - least, all = 1 - ease((most - begin) / soft);
      a->fold[i] = (u8)((wall + 1 - ease((middle - begin) / soft) + knot * all) * to + 0.5f);
      // The way that goes with `most`: at right angles to two rows of what is left when it is taken away; of the three pairs the clearest.
      const float t = 2 * c, m[3][3] = { { d0 - t, b1, e1 }, { b1, d1 - t, g1 }, { e1, g1, d2 - t } }; float w[3] = { 1, 0, 0 }, clear = 1e-12f; static const u8 P[3][2] = { { 0, 1 }, { 0, 2 }, { 1, 2 } };
      for (int k = 0; k < 3; k++) { const float *u = m[P[k][0]], *v = m[P[k][1]], c0 = u[1] * v[2] - u[2] * v[1], c1 = u[2] * v[0] - u[0] * v[2], c2 = u[0] * v[1] - u[1] * v[0], l = c0 * c0 + c1 * c1 + c2 * c2; if (l > clear) { clear = l; const float n = 1 / __builtin_sqrtf(l); w[0] = c0 * n; w[1] = c1 * n; w[2] = c2 * n; } }
      for (int k = 0; k < 3; k++) a->way[i * 4 + k] = (signed char)__builtin_floorf(w[k] * 127 + 0.5f);
      a->way[i * 4 + 3] = (signed char)(all * 127 + 0.5f);
    }
  }
}
/** The logarithm to two, to a thousandth and better, of + - x / alone. */
static inline float log2of(float v) { union { float f; u32 i; } a = { v }; int e = (int)(a.i >> 23) - 127; a.i = (a.i & 0x7fffff) | 0x3f800000; if (a.f > 1.41421356f) { a.f *= 0.5f; e++; } const float t = (a.f - 1) / (a.f + 1), t2 = t * t; return e + 2.88539008f * t * (1 + t2 * (0.33333333f + t2 * (0.2f + t2 * 0.142857143f))); }
static inline u8 byte_of(float v) { const float t = __builtin_floorf((log2of(v) + 14) * 14 + 0.5f); return t < 1 ? 1 : t > 255 ? 255 : (u8)t; }
static inline u32 along128(float v) { const float t = __builtin_floorf(512.5f + 128 * v); return t < 0 ? 0 : t > 1023 ? 1023 : (u32)t; }
static inline u32 dice(u32 i, u32 k) { u32 v = (i ^ (k * 0x9e3779b1u)) * 0x85ebca6bu; v ^= v >> 13; v *= 0xc2b2ae35u; return v ^ (v >> 16); }
static inline float part(u32 i, u32 k) { return (float)(int)(dice(i, k) >> 8) * (1.0f / 16777216.0f); }
/** Half of all seats have the last of seven ranks, a quarter the one before it, and so on. */
static inline u32 rank(u32 i, u32 k) { const int z = __builtin_clz(dice(i, k) | 1); return z > 6 ? 0 : 6 - z; }
/** Places in boxes. */
static inline v128_t corner(const All *a, int x, int y, int z) {
  const int nx = a->nx, ny = a->ny, i = ((z < a->nz ? z : 0) * ny + (y < ny ? y : 0)) * nx + (x < nx ? x : 0);
  return wasm_f32x4_add(wasm_f32x4_make(a->ox + x * a->cell, a->oy + y * a->cell, a->oz + z * a->cell, 0), wasm_f32x4_mul(wasm_f32x4_convert_i32x4(wasm_i32x4_extend_low_i16x8(wasm_v128_load(a->off + i * 3))), wasm_f32x4_splat(a->turn)));
}
static inline v128_t mix(v128_t a, v128_t b, v128_t t) { return wasm_f32x4_add(a, wasm_f32x4_mul(wasm_f32x4_sub(b, a), t)); }
/** `write` 0: how many there are in each box, into `next` (rank by rank); 1: each written where `next` says its box has come to. */
OUT int points(All *a, int write) {
  const int nx = a->nx, ny = a->ny, nz = a->nz, whole = a->whole, less = whole ? 0 : 1, bx = a->bx, by = a->by, bz = a->bz; int all = 0;
  const v128_t round = wasm_f32x4_make(bx, by, bz, 1), under = wasm_f32x4_make(1.0f / bx, 1.0f / by, 1.0f / bz, 1);
  for (int z = 0; z < nz - less; z++) for (int y = 0; y < ny - less; y++) for (int x = 0; x < nx - less; x++) {
    const int i = (z * ny + y) * nx + x; float f = a->fold[i] * a->top; if (f < a->wall) f = a->wall; const int few = f < a->few;
    if (few && dice(i, 99) % (u32)a->thin != 0) continue;
    float light = a->edge > 0 ? ease(minf(minf(minf(x + 0.5f, nx - x - 0.5f), minf(y + 0.5f, ny - y - 0.5f)), minf(z + 0.5f, nz - z - 0.5f)) / a->edge) : 1; if (a->lit) light *= a->lit[i] / 255.0f; if (light == 0) continue;
    const v128_t A = corner(a, x, y, z), B = corner(a, x + 1, y, z), C = corner(a, x, y + 1, z), D = corner(a, x + 1, y + 1, z), E = corner(a, x, y, z + 1), F = corner(a, x + 1, y, z + 1), G = corner(a, x, y + 1, z + 1), H = corner(a, x + 1, y + 1, z + 1);
    const v128_t ways[3] = { wasm_f32x4_sub(B, A), wasm_f32x4_sub(C, A), wasm_f32x4_sub(E, A) }; float longest = 0; int way = 0;
    for (int q = 0; q < 3; q++) { const v128_t s = wasm_f32x4_mul(ways[q], ways[q]); const float l = wasm_f32x4_extract_lane(s, 0) + wasm_f32x4_extract_lane(s, 1) + wasm_f32x4_extract_lane(s, 2); if (l > longest) { longest = l; way = q; } }
    int n = 1; if (!few) { n = (int)__builtin_ceilf(__builtin_sqrtf(longest) / a->stroke); n = n < 1 ? 1 : n > a->most ? a->most : n; }
    const u8 much = write ? byte_of(minf(f, a->bright) * a->share * light * (few ? a->thin : 1) / n) : 0;
    for (int k = 0; k < n; k++) {
      float t[3]; for (int q = 0; q < 3; q++) t[q] = part(i, k * 3 + q); t[way] = (k + t[way]) / n;
      const v128_t u = wasm_f32x4_splat(t[0]), v = wasm_f32x4_splat(t[1]), w = wasm_f32x4_splat(t[2]);
      // Between the planes of the grid: along its thread, a little about it, and in a knot as a crowd stands.
      const signed char *wy = a->way + i * 4; const float w0 = wy[0] / 127.0f, w1 = wy[1] / 127.0f, w2 = wy[2] / 127.0f, kn = wy[3] / 127.0f; float widest = 0.5f; for (int q = 0; q < 3; q++) { const float l = (wy[q] < 0 ? -wy[q] : wy[q]) / 127.0f; if (l > widest) widest = l; }
      const float along = (part(i, 20 + k) - 0.5f) * a->along / widest * a->cell; float g[3]; for (int q = 0; q < 3; q++) { const float r = 2 * part(i, 30 + k * 3 + q) - 1; g[q] = (a->about * r + a->knot * kn * r * r * r * (1 + 2 * r * r * r * r)) * a->cell; }
      v128_t p = mix(mix(mix(A, B, u), mix(C, D, u), v), mix(mix(E, F, u), mix(G, H, u), v), w); p = wasm_f32x4_add(p, wasm_f32x4_make(w0 * along + g[0], w1 * along + g[1], w2 * along + g[2], 0)); if (whole) p = wasm_f32x4_sub(p, wasm_f32x4_mul(round, wasm_f32x4_floor(wasm_f32x4_mul(p, under))));
      const v128_t c = wasm_f32x4_floor(p), in = wasm_i32x4_trunc_sat_f32x4(c); const int X = wasm_i32x4_extract_lane(in, 0), Y = wasm_i32x4_extract_lane(in, 1), Z = wasm_i32x4_extract_lane(in, 2);
      if (X < 0 || Y < 0 || Z < 0 || X >= bx || Y >= by || Z >= bz) continue;
      const u32 o = a->next[((Z * by + Y) * bx + X) * 7 + rank(i, 50 + k)]++; all++; if (!write) continue;
      const v128_t ten = wasm_i32x4_min(wasm_i32x4_splat(1023), wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_mul(wasm_f32x4_sub(p, c), wasm_f32x4_splat(1024))));
      a->at[o] = ((u32)wasm_i32x4_extract_lane(ten, 2) << 20) | ((u32)wasm_i32x4_extract_lane(ten, 1) << 10) | (u32)wasm_i32x4_extract_lane(ten, 0); a->much[o] = much; a->folds[o] = a->fold[i];
      // As long as its share of the piece, along the way that is drawn out: the less, the more of a knot it is, and the less it has fallen in at all.
      if (a->ways) { const float sure = few ? 0 : (1 - kn) * ease((f - a->few) / 0.4f) * 0.5f / n; const v128_t l = wasm_f32x4_mul(ways[way], wasm_f32x4_splat(sure)); a->ways[o] = along128(wasm_f32x4_extract_lane(l, 2)) << 20 | along128(wasm_f32x4_extract_lane(l, 1)) << 10 | along128(wasm_f32x4_extract_lane(l, 0)); }
    }
  }
  return all;
}
