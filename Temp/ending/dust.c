/*
 * THE DRAWING OUT's dust (`dustOf` in mass-draw.ts): every grain with all its copies counted a cell each, then its dots. The same sums in the same doubles and order, so the same cells.
 *   first only which copies can fall into the picture (`copiesIn`), written down without a guess; then those two at a time; then the dots four at a time, by how much dust makes which tone (`tones0`: found by the plain sum itself).
 * Only + - * /. Built by Temp/ending/build.sh into cyclical/mass-dust-kernel.ts.
 */
#include <wasm_simd128.h>
typedef double F; typedef unsigned int U; typedef unsigned char B; typedef v128_t V;
#define PUT(name) __attribute__((export_name(name)))
#define GRAINS 102400
#define CELLS (1 << 20)
static float gx[GRAINS + 4], gy[GRAINS + 4], falls[2052], sum[CELLS + 4], steps[16 * 4];
static B in[GRAINS], by[GRAINS];
static F num[40];
static U layer[CELLS + 4], tones[5 * 8192];
#define SOME 1024
static F bx[SOME + 40], bY[SOME + 40]; static int bi[SOME + 40], br[SOME + 40];
PUT("where") const void *where(int k) { static const void *const all[] = {gx, gy, falls, sum, in, num, by, steps, layer, tones}; return all[k]; }
static inline F soft(F v) { F u = v < 0 ? 0 : v > 1 ? 1 : v; return u * u * (3 - 2 * u); }
static inline F luck(int a, int b, int c) { U h = (U)a * 374761393u ^ (U)b * 668265263u ^ (U)c * 2147483589u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; h = h * 2246822519u; return (F)(h ^ (h >> 13)) / 4294967296.0; }
#define S(v) wasm_f64x2_splat(v)
/** Those written down, counted, in their order. */
static void count(int many, int w, int h) {
  const F s = num[0], at = num[1], down = num[2], edge = num[4], wide = num[5], from = num[9], end = num[10], thins = num[11], per = num[12];
  /* (Farther in than this none is counted for less than one.) */
  const F whole = wide > 0 ? edge + wide * 0.65 : -1e30;
  bx[many] = bx[many - 1]; bY[many] = bY[many - 1];
  for (int q = 0; q < many; q += 2) {
    const V X = wasm_v128_load(bx + q), Y = wasm_v128_load(bY + q), v = wasm_f64x2_mul(wasm_f64x2_sub(X, S(from)), S(per)), k = wasm_i32x4_trunc_sat_f64x2_zero(v);
    const int k0 = wasm_i32x4_extract_lane(k, 0), k1 = wasm_i32x4_extract_lane(k, 1);
    const V a = wasm_f64x2_promote_low_f32x4(wasm_f32x4_make(falls[k0], falls[k1], 0, 0)), b = wasm_f64x2_promote_low_f32x4(wasm_f32x4_make(falls[k0 + 1], falls[k1 + 1], 0, 0));
    const V r = wasm_f64x2_add(a, wasm_f64x2_mul(wasm_f64x2_sub(b, a), wasm_f64x2_sub(v, wasm_f64x2_convert_low_i32x4(k)))), x = wasm_f64x2_add(wasm_f64x2_mul(r, S(s)), S(at)), y = wasm_f64x2_add(wasm_f64x2_mul(wasm_f64x2_div(wasm_f64x2_mul(Y, r), X), S(s)), S(down));
    const V ok = wasm_v128_and(wasm_v128_and(wasm_f64x2_ge(x, S(0)), wasm_f64x2_lt(x, S(w))), wasm_v128_and(wasm_f64x2_ge(y, S(0)), wasm_f64x2_lt(y, S(h)))); const int m = wasm_i64x2_bitmask(ok); if (m == 0) continue;
    const V cx = wasm_i32x4_trunc_sat_f64x2_zero(x), cy = wasm_i32x4_trunc_sat_f64x2_zero(y), i = wasm_i32x4_add(wasm_i32x4_mul(cy, wasm_i32x4_splat(w)), cx);
    for (int e = 0; e < 2 && q + e < many; e += 1) {
      if (!(m >> e & 1)) continue; const F Xe = bx[q + e], re = e ? wasm_f64x2_extract_lane(r, 1) : wasm_f64x2_extract_lane(r, 0);
      if (!(Xe <= end - thins || Xe <= end - thins * luck(bi[q + e], br[q + e], 33))) continue;
      float *cell = sum + (e ? wasm_i32x4_extract_lane(i, 1) : wasm_i32x4_extract_lane(i, 0));
      if (re > whole) { *cell = (float)((F)*cell + 1); continue; }
      const F t = wide > 0 ? 1 - (re - edge) / wide : -9; *cell = (float)((F)*cell + (t > 0.36 ? 1 - soft((t - 0.36) / 0.16) : 1));
    }
  }
}
/* Which grain and which row of its copies are to be asked exactly: the grain x 16 and the row. */
static int asked[SOME + 80];
#define AND(a, b) wasm_v128_and(a, b)
#define OR(a, b) wasm_v128_or(a, b)
#define PICK(m, a, b) wasm_v128_bitselect(a, b, m)
/** Those exactly, two at a time: which of the three copies can fall into the picture, written down in their order (each is written, and kept by moving on: nothing to guess); then counted. */
static void exactly(int n, int rows, int right, int w, int h) {
  const F shell = num[3], H = num[6], W = num[7], far0 = num[8], from = num[9], end = num[10], up = num[13], under = num[14]; const V half = S(H / 2), one = S(1); V in4[3][4]; for (int k = 0; k < 3; k += 1) for (int e = 0; e < 4; e += 1) in4[k][e] = S(num[16 + k * 4 + e]);
  int many = 0; asked[n] = asked[n - 1];
  for (int q = 0; q < n; q += 2) {
    const int i0 = asked[q] >> 4, i1 = asked[q + 1] >> 4, r0 = (asked[q] & 15) - rows, r1 = (asked[q + 1] & 15) - rows;
    const V x = wasm_f64x2_make(gx[i0], gx[i1]), far = wasm_f64x2_add(S(far0), right ? x : wasm_f64x2_sub(S(W), x)), Y = wasm_f64x2_add(wasm_f64x2_sub(wasm_f64x2_make(gy[i0], gy[i1]), half), wasm_f64x2_mul(wasm_f64x2_make(r0, r1), S(H)));
    const V slid = PICK(wasm_f64x2_gt(Y, half), wasm_f64x2_mul(S(under), wasm_f64x2_sub(Y, half)), AND(wasm_f64x2_lt(Y, wasm_f64x2_neg(half)), wasm_f64x2_mul(S(up), wasm_f64x2_add(Y, half))));
    V X = wasm_f64x2_add(far, slid); X = wasm_f64x2_sub(X, wasm_f64x2_floor(wasm_f64x2_sub(X, S(from)))); V Xs[3]; int ok[3];
    for (int k = 0; k < 3; k += 1, X = wasm_f64x2_add(X, one)) { Xs[k] = X; ok[k] = wasm_i64x2_bitmask(AND(AND(AND(wasm_f64x2_ge(X, in4[k][0]), wasm_f64x2_le(X, in4[k][1])), AND(wasm_f64x2_ge(Y, in4[k][2]), wasm_f64x2_le(Y, in4[k][3]))), AND(wasm_f64x2_le(X, S(end)), wasm_f64x2_gt(X, S(shell))))); }
    const F y0 = wasm_f64x2_extract_lane(Y, 0), y1 = wasm_f64x2_extract_lane(Y, 1); const int last = q + 1 < n;
    for (int k = 0; k < 3; k += 1) { bx[many] = wasm_f64x2_extract_lane(Xs[k], 0); bY[many] = y0; bi[many] = i0; br[many] = r0; many += ok[k] & 1; }
    for (int k = 0; k < 3; k += 1) { bx[many] = wasm_f64x2_extract_lane(Xs[k], 1); bY[many] = y1; bi[many] = i1; br[many] = r1; many += ok[k] >> 1 & last; }
    if (many >= SOME - 8) { count(many, w, h); many = 0; }
  }
  if (many > 0) count(many, w, h);
}
#define P(v) wasm_f32x4_splat((float)(v))
#define LE(a, b) wasm_f32x4_le(a, b)
/** Four grains at a time are asked in short numbers first, a little more than need be (`SAFE`; short numbers err by less than a millionth here): what is left out would have been left out exactly too. */
#define SAFE 2e-5
PUT("dust") void dust(int n, int part, int parts, int rows, int right, int w, int h, int hole) {
  const F shell = num[3], H = num[6], W = num[7], far0 = num[8], from = num[9], end = num[10], up = num[13], under = num[14], *c = num + 16; int many = 0; const int all = rows * 2 + 1;
  if (parts > 1) { for (int i = part; i < n; i += parts) { const int here = !((in[i] == 1) & (by[i] == hole)); for (int r = 0; r < all; r += 1) { asked[many] = i << 4 | r; many += here; } if (many >= SOME) { exactly(many, rows, right, w, h); many = 0; } } if (many > 0) exactly(many, rows, right, w, h); return; }
  V lo[3], hi[3], yl[3], yh[3], Yr[16]; for (int k = 0; k < 3; k += 1) { const F a = c[k * 4] > shell ? c[k * 4] : shell, b = c[k * 4 + 1] < end ? c[k * 4 + 1] : end; lo[k] = P(a - k - from - SAFE); hi[k] = P(b - k - from + SAFE); yl[k] = P(c[k * 4 + 2] - SAFE); yh[k] = P(c[k * 4 + 3] + SAFE); }
  for (int r = 0; r < all; r += 1) Yr[r] = P((r - rows) * H - H / 2);
  const V zero = P(0), half = P(H / 2), U4 = P(under), O4 = P(up), F0 = P((right ? far0 : far0 + W) - from), low = P(SAFE), high = P(1 - SAFE);
  for (int i = 0; i < n; i += 4) {
    const V x = wasm_v128_load(gx + i), far = right ? wasm_f32x4_add(F0, x) : wasm_f32x4_sub(F0, x), y = wasm_v128_load(gy + i); int which[16], any = 0;
    for (int r = 0; r < all; r += 1) {
      const V Y = wasm_f32x4_add(y, Yr[r]), a0 = AND(LE(yl[0], Y), LE(Y, yh[0])), a1 = AND(LE(yl[1], Y), LE(Y, yh[1])), a2 = AND(LE(yl[2], Y), LE(Y, yh[2]));
      const V slid = wasm_f32x4_add(wasm_f32x4_mul(U4, wasm_f32x4_pmax(zero, wasm_f32x4_sub(Y, half))), wasm_f32x4_mul(O4, wasm_f32x4_pmin(zero, wasm_f32x4_add(Y, half)))), off = wasm_f32x4_add(far, slid), X = wasm_f32x4_sub(off, wasm_f32x4_floor(off));
      /* (On the seam between one copy and the next short numbers may take the one for the other: those are asked exactly in any case.) */
      const V seam = AND(OR(LE(X, low), LE(high, X)), OR(a0, OR(a1, a2))), can = OR(OR(AND(a0, AND(LE(lo[0], X), LE(X, hi[0]))), AND(a1, AND(LE(lo[1], X), LE(X, hi[1])))), OR(AND(a2, AND(LE(lo[2], X), LE(X, hi[2]))), seam));
      any |= which[r] = wasm_i32x4_bitmask(can);
    }
    if (any == 0) continue;
    /* (Grain by grain, and each row by row, as the plain way goes.) */
    for (int e = 0; e < 4; e += 1) { const int g = i + e, here = (any >> e & 1) & (g < n) & !((in[g] == 1) & (by[g] == hole)); for (int r = 0; r < all; r += 1) { asked[many] = g << 4 | r; many += which[r] >> e & here; } }
    if (many >= SOME) { exactly(many, rows, right, w, h); many = 0; }
  }
  if (many > 0) exactly(many, rows, right, w, h);
}
/** The dots: which tone of its column's ink each cell gets, by how much dust it takes to make each (`steps`: four for each of the sixteen dither steps). */
PUT("dots") void dots(int w, int h) {
  for (int y = 0; y < h; y += 1) {
    const float *t = steps + ((y & 3) << 4), *s = sum + y * w; U *out = layer + y * w; V T[4]; for (int k = 0; k < 4; k += 1) T[k] = wasm_f32x4_make(t[k], t[4 + k], t[8 + k], t[12 + k]);
    int x = 0; for (; x + 3 < w; x += 4) {
      const V v = wasm_v128_load(s + x), one = wasm_f32x4_ge(v, T[0]); if (!wasm_v128_any_true(one)) { wasm_v128_store(out + x, wasm_i32x4_splat(0)); continue; }
      const V tone = wasm_i32x4_neg(wasm_i32x4_add(wasm_i32x4_add(one, wasm_f32x4_ge(v, T[1])), wasm_i32x4_add(wasm_f32x4_ge(v, T[2]), wasm_f32x4_ge(v, T[3])))); const U *i = tones + x * 5;
      wasm_v128_store(out + x, wasm_u32x4_make(i[wasm_i32x4_extract_lane(tone, 0)], i[5 + wasm_i32x4_extract_lane(tone, 1)], i[10 + wasm_i32x4_extract_lane(tone, 2)], i[15 + wasm_i32x4_extract_lane(tone, 3)]));
    }
    for (; x < w; x += 1) { const float *q = t + ((x & 3) << 2); out[x] = tones[x * 5 + (s[x] >= q[0]) + (s[x] >= q[1]) + (s[x] >= q[2]) + (s[x] >= q[3])]; }
  }
}
