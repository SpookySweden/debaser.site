/*
 * THE LAND'S NOISE (starfieldplus/terrain/noise.ts, `snoiseCore`), a run of octaves in one go, two at a time, in the same long numbers and the same order of sums: so the land is the
 * same to the last bit. Built by Temp/FAST/build.sh.
 */
#include <wasm_simd128.h>
typedef double f64; typedef v128_t V; typedef unsigned char u8; typedef unsigned u32;
#define EX(n) __attribute__((export_name(#n)))
#define S(x) wasm_f64x2_splat(x)
#define A(a, b) wasm_f64x2_add(a, b)
#define D(a, b) wasm_f64x2_sub(a, b)
#define M(a, b) wasm_f64x2_mul(a, b)
extern unsigned char __heap_base; static u32 top = 0;
EX(room) void *room(u32 b) { if (!top) top = ((u32)&__heap_base + 15) & ~15u; u32 at = top; top += (b + 15) & ~15u; u32 have = __builtin_wasm_memory_size(0) << 16; if (top > have) __builtin_wasm_memory_grow(0, (top - have + 65535) >> 16); return (void *)at; }
static f64 out[32 * 4]; EX(answers) f64 *answers(void) { return out; }
static const f64 G[12][4] = {{1, 1, 0, 0}, {-1, 1, 0, 0}, {1, -1, 0, 0}, {-1, -1, 0, 0}, {1, 0, 1, 0}, {-1, 0, 1, 0}, {1, 0, -1, 0}, {-1, 0, -1, 0}, {0, 1, 1, 0}, {0, -1, 1, 0}, {0, 1, -1, 0}, {0, -1, -1, 0}};
/* t: 512 of perm, then 512 of grad */
static inline void two(const u8 *t, V x, V y, V z, int slope, f64 *o0, f64 *o1) {
  const V G3 = S(1.0 / 6), one = S(1);
  V s = M(A(A(x, y), z), S(1.0 / 3)), i = wasm_f64x2_floor(A(x, s)), j = wasm_f64x2_floor(A(y, s)), k = wasm_f64x2_floor(A(z, s)), u = M(A(A(i, j), k), G3), x0 = D(x, D(i, u)), y0 = D(y, D(j, u)), z0 = D(z, D(k, u));
  V xy = wasm_f64x2_ge(x0, y0), yz = wasm_f64x2_ge(y0, z0), xz = wasm_f64x2_ge(x0, z0);
  /* first corner: the greatest of the three; second: all but the least (ties as the long way breaks them) */
  V i1 = wasm_v128_and(xy, wasm_v128_or(yz, xz)), k1 = wasm_v128_or(wasm_v128_and(xy, wasm_v128_and(wasm_v128_not(yz), wasm_v128_not(xz))), wasm_v128_and(wasm_v128_not(xy), wasm_v128_not(yz))), j1 = wasm_v128_not(wasm_v128_or(i1, k1));
  V k2 = wasm_v128_or(wasm_v128_and(xy, wasm_v128_not(yz)), wasm_v128_and(wasm_v128_not(xy), wasm_v128_or(wasm_v128_not(yz), wasm_v128_not(xz)))), i2 = wasm_v128_or(xy, wasm_v128_not(k2)), j2 = wasm_v128_or(wasm_v128_not(xy), wasm_v128_not(k2));
  int a[2][3] = {{(int)wasm_f64x2_extract_lane(i, 0) & 255, (int)wasm_f64x2_extract_lane(j, 0) & 255, (int)wasm_f64x2_extract_lane(k, 0) & 255}, {(int)wasm_f64x2_extract_lane(i, 1) & 255, (int)wasm_f64x2_extract_lane(j, 1) & 255, (int)wasm_f64x2_extract_lane(k, 1) & 255}};
  V X[4], Y[4], Z[4]; X[0] = x0; Y[0] = y0; Z[0] = z0;
#define BIT(m) wasm_v128_and(m, one)
  X[1] = A(D(x0, BIT(i1)), G3); Y[1] = A(D(y0, BIT(j1)), G3); Z[1] = A(D(z0, BIT(k1)), G3);
  X[2] = A(D(x0, BIT(i2)), S(2 * (1.0 / 6))); Y[2] = A(D(y0, BIT(j2)), S(2 * (1.0 / 6))); Z[2] = A(D(z0, BIT(k2)), S(2 * (1.0 / 6)));
  X[3] = A(D(x0, one), S(3 * (1.0 / 6))); Y[3] = A(D(y0, one), S(3 * (1.0 / 6))); Z[3] = A(D(z0, one), S(3 * (1.0 / 6)));
  int m[3][3] = {{wasm_i64x2_bitmask(i1), wasm_i64x2_bitmask(j1), wasm_i64x2_bitmask(k1)}, {wasm_i64x2_bitmask(i2), wasm_i64x2_bitmask(j2), wasm_i64x2_bitmask(k2)}, {3, 3, 3}};
  V value = S(0), dx = S(0), dy = S(0), dz = S(0);
  for (int c = 0; c < 4; c++) {
    V t0 = D(D(D(S(0.5), M(X[c], X[c])), M(Y[c], Y[c])), M(Z[c], Z[c])), in = wasm_f64x2_gt(t0, S(0)); if (!wasm_v128_any_true(in)) continue;
    const f64 *g[2]; for (int l = 0; l < 2; l++) { int p = c ? (m[c - 1][0] >> l) & 1 : 0, q = c ? (m[c - 1][1] >> l) & 1 : 0, r = c ? (m[c - 1][2] >> l) & 1 : 0; g[l] = G[t[512 + a[l][0] + p + t[a[l][1] + q + t[a[l][2] + r]]]]; }
    V gx = wasm_f64x2_make(g[0][0], g[1][0]), gy = wasm_f64x2_make(g[0][1], g[1][1]), gz = wasm_f64x2_make(g[0][2], g[1][2]), t2 = M(t0, t0), t4 = M(t2, t2), gd = A(A(M(gx, X[c]), M(gy, Y[c])), M(gz, Z[c]));
    value = A(value, wasm_v128_and(in, M(t4, gd)));
    if (slope) { V k8 = M(M(M(S(-8), t2), t0), gd); dx = A(dx, wasm_v128_and(in, A(M(t4, gx), M(k8, X[c])))); dy = A(dy, wasm_v128_and(in, A(M(t4, gy), M(k8, Y[c])))); dz = A(dz, wasm_v128_and(in, A(M(t4, gz), M(k8, Z[c])))); }
  }
  value = M(S(83), value); dx = M(S(83), dx); dy = M(S(83), dy); dz = M(S(83), dz);
  wasm_v128_store(o0, wasm_i64x2_shuffle(value, dx, 0, 2)); wasm_v128_store(o0 + 2, wasm_i64x2_shuffle(dy, dz, 0, 2)); wasm_v128_store(o1, wasm_i64x2_shuffle(value, dx, 1, 3)); wasm_v128_store(o1 + 2, wasm_i64x2_shuffle(dy, dz, 1, 3));
}
/* Octaves of one place: x f + ox, f growing by `step`, as many as show at this footprint, at most `most`. */
EX(octaves) int octaves(const u8 *t, f64 x, f64 y, f64 z, f64 ox, f64 oy, f64 oz, f64 f, f64 step, f64 fp, int most, int slope) {
  f64 X[32], Y[32], Z[32]; int n = 0; for (; n < most; n++) { if (f * fp >= 2) break; X[n] = x * f + ox; Y[n] = y * f + oy; Z[n] = z * f + oz; f *= step; } X[n] = Y[n] = Z[n] = 0;
  for (int k = 0; k < n; k += 2) two(t, wasm_v128_load(X + k), wasm_v128_load(Y + k), wasm_v128_load(Z + k), slope, out + 4 * k, out + 4 * k + 4);
  return n;
}
/* The three that bend a place first. */
EX(warp) void warp(const u8 *t, f64 x, f64 y, f64 z, int slope) {
  f64 a = x * 1.6, b = y * 1.6, c = z * 1.6; two(t, wasm_f64x2_make(a, a + 31.4), wasm_f64x2_make(b, b + 17.2), wasm_f64x2_make(c, c - 9.1), slope, out, out + 4); two(t, wasm_f64x2_make(a - 22.6, 0), wasm_f64x2_make(b + 8.3, 0), wasm_f64x2_make(c + 41.7, 0), slope, out + 8, out + 12);
}
