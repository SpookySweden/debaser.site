/*
 * THE WEB IN DEPTH, the kernel of its helper: the sums of `pointsPlain` in app/lib/backdrops/cyclical/web-points.ts, which says what they mean and is what they are held against
 * (Temp/check-omega-web-depth.cjs). Row by row: how far each dot has fallen in, then its points, one after another as they come; the page's side puts them in their boxes. So nothing is kept for all 17 million dots
 * of the far lattice, and they are gone through once. Every browser runs these sums alike, to the last digit.
 * Built by `node scripts/web-kernel/build.cjs` (clang) into web-points-kernel.ts.
 */
#include <wasm_simd128.h>
typedef unsigned int u32; typedef unsigned char u8;
typedef struct {
  /** Written: four numbers a point (which box and rank, its place there, `much` and `fold` in two bytes, its way). `next`: how many each box has of each rank. */
  short *off; u8 *lit; u32 *next, *to; int room;
  int nx, ny, nz, whole, bx, by, bz, most, thin, some, over, lines;
  float cell, turn, ox, oy, oz, stroke, share, edge, wall, few, top, along, about, knot, bright;
  /** `FOLD`'s own: what a knot counts, a wall, and from where on and how softly a direction has fallen in. */ float k_knot, k_wall, k_from, k_soft;
} All;
#define OUT __attribute__((visibility("default")))
static inline float ease(float t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
static inline float minf(float a, float b) { return a < b ? a : b; }
OUT u32 size_of(void) { return sizeof(All); }

static inline int turn_in(int v, int n) { return v < 0 ? v + n : v >= n ? v - n : v; }
typedef float f4 __attribute__((vector_size(16)));
typedef int i4 __attribute__((vector_size(16)));
#define ALL(v) ((f4)wasm_f32x4_splat(v))
#define F4(v) ((f4)wasm_f32x4_convert_i32x4((v128_t)(v)))
static inline f4 pick(i4 yes, f4 a, f4 b) { return (f4)wasm_v128_bitselect((v128_t)a, (v128_t)b, (v128_t)yes); }
static inline f4 root(f4 a) { return (f4)wasm_f32x4_sqrt((v128_t)a); }
static inline f4 ease4(f4 t) { t = pick(t < 0, ALL(0), pick(t > 1, ALL(1), t)); return t * t * (3 - 2 * t); }
typedef struct { i4 x, y, z; } Three;
/** Four dots' three numbers each. */
static inline Three four(const short *p) {
  const v128_t a = wasm_v128_load(p), b = wasm_v128_load64_zero(p + 8);
  return (Three){ (i4)wasm_i32x4_extend_low_i16x8(wasm_i16x8_shuffle(a, b, 0, 3, 6, 9, 0, 0, 0, 0)), (i4)wasm_i32x4_extend_low_i16x8(wasm_i16x8_shuffle(a, b, 1, 4, 7, 10, 0, 0, 0, 0)), (i4)wasm_i32x4_extend_low_i16x8(wasm_i16x8_shuffle(a, b, 2, 5, 8, 11, 0, 0, 0, 0)) };
}
#define LONG 512
#define PAD 8
static short line[(LONG + 2 * PAD) * 3 + 8];
static u8 fold[LONG];
static signed char ways_[LONG * 4];
/** How many of each dot's three directions have fallen in, and the way that has the least, for one row: `foldsOf`. */
static void folds(const All *a, int y, int z) {
  const int nx = a->nx, ny = a->ny, nz = a->nz, s = a->over; const short *off = a->off; const float by = 0.5f / 256 / s, by2 = by / 2, to = 255.0f / (a->k_wall + 1 + a->k_knot), begin = a->k_from, soft = a->k_soft, wall = a->k_wall, knot = a->k_knot;
  const short *row = off + (z * ny + y) * nx * 3, *yu = off + (z * ny + turn_in(y + s, ny)) * nx * 3, *yd = off + (z * ny + turn_in(y - s, ny)) * nx * 3, *zu = off + (turn_in(z + s, nz) * ny + y) * nx * 3, *zd = off + (turn_in(z - s, nz) * ny + y) * nx * 3;
  __builtin_memcpy(line + PAD * 3, row, nx * 6); for (int k = 0; k < s * 3; k++) { line[(PAD - s) * 3 + k] = row[(nx - s) * 3 + k]; line[(PAD + nx) * 3 + k] = row[k]; }
  for (int x = 0; x < nx; x += 4) {
    const int o = x * 3; const Three xu = four(line + (PAD + x + s) * 3), xd = four(line + (PAD + x - s) * 3), u = four(yu + o), d = four(yd + o), f = four(zu + o), n = four(zd + o);
    const f4 A = 1 + by * F4(xu.x - xd.x), D = 1 + by * F4(u.y - d.y), F = 1 + by * F4(f.z - n.z);
    const f4 b = by2 * F4(u.x - d.x + xu.y - xd.y), e = by2 * F4(f.x - n.x + xu.z - xd.z), g = by2 * F4(f.y - n.y + u.z - d.z);
    const f4 q = (A + D + F) / 3, p = root(((A - q) * (A - q) + (D - q) * (D - q) + (F - q) * (F - q) + 2 * (b * b + e * e + g * g)) / 6) + 1e-9f, ip = 1 / p;
    const f4 d0 = (A - q) * ip, d1 = (D - q) * ip, d2 = (F - q) * ip, b1 = b * ip, e1 = e * ip, g1 = g * ip;
    f4 h = (d0 * (d1 * d2 - g1 * g1) - b1 * (b1 * d2 - g1 * e1) + e1 * (b1 * g1 - d1 * e1)) / 2; h = pick(h < -1, ALL(-1), pick(h > 1, ALL(1), h));
    // The cosine of a third of the angle whose cosine is h: by the cubic it solves (4c^3 - 3c = h), no table and no library.
    f4 c = 0.5f + 0.5f * root((1 + h) / 2); for (int k = 0; k < 4; k++) c -= (4 * c * c * c - 3 * c - h) / (12 * c * c - 3 + 1e-6f); c = pick(c < 0.5f, ALL(0.5f), pick(c > 1, ALL(1), c));
    const f4 most = q + 2 * p * c, least = q + 2 * p * (-0.5f * c - 0.8660254f * root(1 - c * c)), middle = 3 * q - most - least, all = 1 - ease4((most - begin) / soft);
    const f4 far = (wall + 1 - ease4((middle - begin) / soft) + knot * all) * to + 0.5f, last = all * 127 + 0.5f;
    // The way that goes with `most`: at right angles to two rows of what is left when it is taken away; of the three pairs the clearest.
    const f4 t = 2 * c, m[3][3] = { { d0 - t, b1, e1 }, { b1, d1 - t, g1 }, { e1, g1, d2 - t } }; f4 w[3] = { ALL(1), ALL(0), ALL(0) }, clear = ALL(1e-12f); static const u8 P[3][2] = { { 0, 1 }, { 0, 2 }, { 1, 2 } };
    for (int k = 0; k < 3; k++) { const f4 *v1 = m[P[k][0]], *v2 = m[P[k][1]], c0 = v1[1] * v2[2] - v1[2] * v2[1], c1 = v1[2] * v2[0] - v1[0] * v2[2], c2 = v1[0] * v2[1] - v1[1] * v2[0], l = c0 * c0 + c1 * c1 + c2 * c2, by1 = 1 / root(l); const i4 yes = l > clear; clear = pick(yes, l, clear); w[0] = pick(yes, c0 * by1, w[0]); w[1] = pick(yes, c1 * by1, w[1]); w[2] = pick(yes, c2 * by1, w[2]); }
    for (int k = 0; k < 3; k++) w[k] = (f4)wasm_f32x4_floor((v128_t)(w[k] * 127 + 0.5f));
    for (int k = 0; k < 4; k++) { fold[x + k] = (u8)far[k]; for (int j = 0; j < 3; j++) ways_[(x + k) * 4 + j] = (signed char)w[j][k]; ways_[(x + k) * 4 + 3] = (signed char)last[k]; }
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
/** All of them, one after another; how many there are, or -1: no more room. */
OUT int points(All *a) {
  const int nx = a->nx, ny = a->ny, nz = a->nz, whole = a->whole, less = whole ? 0 : 1, bx = a->bx, by = a->by, bz = a->bz; int all = 0; u32 *to = a->to;
  const v128_t round = wasm_f32x4_make(bx, by, bz, 1), under = wasm_f32x4_make(1.0f / bx, 1.0f / by, 1.0f / bz, 1);
  for (int z = 0; z < nz - less; z++) for (int y = 0; y < ny - less; y++) { if (all + nx * a->most > a->room) return -1; folds(a, y, z); for (int x = 0; x < nx - less; x++) {
    const int i = (z * ny + y) * nx + x; float f = fold[x] * a->top; if (f < a->wall) f = a->wall; const int few = f < a->few;
    const int stands = few ? a->thin : a->some; if (stands > 1 && dice(i, 99) % (u32)stands != 0) continue;
    float light = a->edge > 0 ? ease(minf(minf(minf(x + 0.5f, nx - x - 0.5f), minf(y + 0.5f, ny - y - 0.5f)), minf(z + 0.5f, nz - z - 0.5f)) / a->edge) : 1; if (a->lit) light *= a->lit[i] / 255.0f; if (light == 0) continue;
    const v128_t A = corner(a, x, y, z), B = corner(a, x + 1, y, z), C = corner(a, x, y + 1, z), D = corner(a, x + 1, y + 1, z), E = corner(a, x, y, z + 1), F = corner(a, x + 1, y, z + 1), G = corner(a, x, y + 1, z + 1), H = corner(a, x + 1, y + 1, z + 1);
    const v128_t ways[3] = { wasm_f32x4_sub(B, A), wasm_f32x4_sub(C, A), wasm_f32x4_sub(E, A) }; float longest = 0; int way = 0;
    for (int q = 0; q < 3; q++) { const v128_t s = wasm_f32x4_mul(ways[q], ways[q]); const float l = wasm_f32x4_extract_lane(s, 0) + wasm_f32x4_extract_lane(s, 1) + wasm_f32x4_extract_lane(s, 2); if (l > longest) { longest = l; way = q; } }
    int n = 1; if (!few) { n = (int)__builtin_ceilf(__builtin_sqrtf(longest) / a->stroke); n = n < 1 ? 1 : n > a->most ? a->most : n; }
    const u8 much = byte_of(minf(f, a->bright) * a->share * light * stands / n);
    for (int k = 0; k < n; k++) {
      float t[3]; for (int q = 0; q < 3; q++) t[q] = part(i, k * 3 + q); t[way] = (k + t[way]) / n;
      const v128_t u = wasm_f32x4_splat(t[0]), v = wasm_f32x4_splat(t[1]), w = wasm_f32x4_splat(t[2]);
      // Between the planes of the grid: along its thread, a little about it, and in a knot as a crowd stands.
      const signed char *wy = ways_ + x * 4; const float w0 = wy[0] / 127.0f, w1 = wy[1] / 127.0f, w2 = wy[2] / 127.0f, kn = wy[3] / 127.0f; float widest = 0.5f; for (int q = 0; q < 3; q++) { const float l = (wy[q] < 0 ? -wy[q] : wy[q]) / 127.0f; if (l > widest) widest = l; }
      const float along = (part(i, 20 + k) - 0.5f) * a->along / widest * a->cell; float g[3]; for (int q = 0; q < 3; q++) { const float r = 2 * part(i, 30 + k * 3 + q) - 1; g[q] = (a->about * r + a->knot * kn * r * r * r * (1 + 2 * r * r * r * r)) * a->cell; }
      v128_t p = mix(mix(mix(A, B, u), mix(C, D, u), v), mix(mix(E, F, u), mix(G, H, u), v), w); p = wasm_f32x4_add(p, wasm_f32x4_make(w0 * along + g[0], w1 * along + g[1], w2 * along + g[2], 0)); if (whole) p = wasm_f32x4_sub(p, wasm_f32x4_mul(round, wasm_f32x4_floor(wasm_f32x4_mul(p, under))));
      const v128_t c = wasm_f32x4_floor(p), in = wasm_i32x4_trunc_sat_f32x4(c); const int X = wasm_i32x4_extract_lane(in, 0), Y = wasm_i32x4_extract_lane(in, 1), Z = wasm_i32x4_extract_lane(in, 2);
      if (X < 0 || Y < 0 || Z < 0 || X >= bx || Y >= by || Z >= bz) continue;
      const u32 o = ((Z * by + Y) * bx + X) * 7 + rank(i, 50 + k); a->next[o]++; all++;
      const v128_t ten = wasm_i32x4_min(wasm_i32x4_splat(1023), wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_mul(wasm_f32x4_sub(p, c), wasm_f32x4_splat(1024))));
      to[0] = o; to[1] = ((u32)wasm_i32x4_extract_lane(ten, 2) << 20) | ((u32)wasm_i32x4_extract_lane(ten, 1) << 10) | (u32)wasm_i32x4_extract_lane(ten, 0); to[2] = much | (u32)fold[x] << 8;
      // As long as its share of the piece, along the way that is drawn out: the less, the more of a knot it is, and the less it has fallen in at all.
      if (a->lines) { const float sure = few ? 0 : (1 - kn) * ease((f - a->few) / 0.4f) * 0.5f / n; const v128_t l = wasm_f32x4_mul(ways[way], wasm_f32x4_splat(sure)); to[3] = along128(wasm_f32x4_extract_lane(l, 2)) << 20 | along128(wasm_f32x4_extract_lane(l, 1)) << 10 | along128(wasm_f32x4_extract_lane(l, 0)); }
      to += 4;
    }
  } }
  return all;
}
