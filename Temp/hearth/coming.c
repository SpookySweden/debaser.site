/*
 * HEARTH's disc and its heart WHILE THEY COME (`by` under 1), over what is left of the other view: `drawDisc` in starfieldplus/hearth.ts, four cells at a time. Whole, the plain code there draws it.
 * Every cell's line of sight by itself: where it meets the disc (its place in the dress, four, two or one of them for four cells) and how near it passes the middle (its place in the heart's table).
 * Made into starfieldplus/hearth-coming-kernel.ts by Temp/hearth/build-coming.sh.
 */
#include <wasm_simd128.h>
typedef unsigned char u8; typedef unsigned int u32; typedef int i32; typedef float f32; typedef double f64;
extern u8 __heap_base;
#define HEARTS 1024
#define LEVELS 512
#define PLACES 16
/** Where the page puts things: the numbers (`P`), the heart's table (four floats a place), the page's pattern (by level, row and place), the dress, the picture. */
static f64 *P; static f32 *TABLE, *STEP; static u32 *DRESS, *PIX;
/** What a row found, four cells at a time, for the one under it (the most of a row's: `WIDEST`): its three colours and the most of them; and whether there was nothing (0), one place of the disc for all four (1: that place, in small whole numbers), more than that (2), or the heart close by (3: to be asked again). */
#define WIDEST 1024
static v128_t FOUND[WIDEST * 4]; static u8 KIND[WIDEST];
__attribute__((export_name("make"))) i32 make(i32 n, i32 cells) {
  u32 at = ((u32)&__heap_base + 63) & ~63u; P = (f64 *)at; at += 64 * 8; TABLE = (f32 *)at; at += HEARTS * 16; STEP = (f32 *)at; at += LEVELS * PLACES * 4; DRESS = (u32 *)at; at += (u32)(n * n) * 4 + 64; PIX = (u32 *)at; at += (u32)cells * 4 + 64;
  u32 have = __builtin_wasm_memory_size(0) * 65536u;
  if (at > have && __builtin_wasm_memory_grow(0, (at - have + 65535) >> 16) == (u32)-1) return 0;
  return (i32)P;
}
__attribute__((export_name("dress"))) i32 dressAt(void) { return (i32)DRESS; }
__attribute__((export_name("picture"))) i32 pictureAt(void) { return (i32)PIX; }
#define F(v) wasm_f32x4_splat((f32)(v))
#define ADD wasm_f32x4_add
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
/** One place of the dress (its four numbers, 0 to 255), between its squares. */
static inline v128_t smallPlace(f32 u, f32 v, i32 n) {
  i32 U = (i32)u, V = (i32)v, p = (i32)((u - U) * 16), q = (i32)((v - V) * 16), w3 = p * q, w2 = (q << 4) - w3, w1 = (p << 4) - w3, w0 = 256 - w1 - w2 - w3;
  const u32 *at = DRESS + V * n + U;
  v128_t a = wasm_i16x8_mul(wasm_u16x8_load8x8(at), wasm_i16x8_make(w0, w0, w0, w0, w1, w1, w1, w1)), b = wasm_i16x8_mul(wasm_u16x8_load8x8(at + n), wasm_i16x8_make(w2, w2, w2, w2, w3, w3, w3, w3));
  v128_t s = wasm_i16x8_add(a, b);
  s = wasm_i16x8_add(s, wasm_i64x2_shuffle(s, s, 1, 0));
  return wasm_u16x8_shr(s, 8);
}
static inline v128_t place(f32 u, f32 v, i32 n) { return wasm_f32x4_convert_i32x4(wasm_u32x4_extend_low_u16x8(smallPlace(u, v, n))); }
/** Four cells of one place of the disc (`c`: its four numbers in small whole ones, twice over), laid over what is there: all in small whole numbers. */
static inline void one(u32 *at, v128_t c, const f32 *pattern, f32 by, f32 share, v128_t ground, i32 many, i32 glow) {
  i32 r = wasm_u16x8_extract_lane(c, 0), g = wasm_u16x8_extract_lane(c, 1), b = wasm_u16x8_extract_lane(c, 2), top = r > g ? r : g; if (b > top) top = b;
  const i32 level = (i32)(top * by); if (level < 1) return;
  const v128_t step = wasm_v128_load(pattern + level * PLACES); v128_t shows = wasm_f32x4_gt(step, wasm_f32x4_const_splat(0));
  if (many < 4) shows = wasm_v128_and(shows, wasm_i32x4_lt(wasm_i32x4_const(0, 1, 2, 3), wasm_i32x4_splat(many)));
  if (!wasm_v128_any_true(shows)) return;
  // (So much of 256 of its colour, and so much of what was there: no more than 256 together of the brightest.)
  const v128_t laid = MUL(step, F(share * 256)), L = wasm_i32x4_trunc_sat_f32x4(laid), rest = wasm_i32x4_trunc_sat_f32x4(SUB(F(256), MUL(laid, F(top * (1 / 255.0f)))));
  const v128_t was = wasm_v128_load(at), under = glow ? ground : wasm_v128_bitselect(ground, was, wasm_i32x4_eq(was, wasm_i32x4_const_splat(0)));
  const v128_t l0 = wasm_i16x8_shuffle(L, L, 0, 0, 0, 0, 2, 2, 2, 2), l1 = wasm_i16x8_shuffle(L, L, 4, 4, 4, 4, 6, 6, 6, 6), r0 = wasm_i16x8_shuffle(rest, rest, 0, 0, 0, 0, 2, 2, 2, 2), r1 = wasm_i16x8_shuffle(rest, rest, 4, 4, 4, 4, 6, 6, 6, 6);
  const v128_t low = wasm_u16x8_shr(wasm_i16x8_add(wasm_i16x8_mul(c, l0), wasm_i16x8_mul(wasm_u16x8_extend_low_u8x16(under), r0)), 8), high = wasm_u16x8_shr(wasm_i16x8_add(wasm_i16x8_mul(c, l1), wasm_i16x8_mul(wasm_u16x8_extend_high_u8x16(under), r1)), 8);
  const v128_t out = wasm_v128_or(wasm_u8x16_narrow_i16x8(low, high), wasm_i32x4_const_splat((i32)0xff000000));
  wasm_v128_store(at, wasm_v128_bitselect(glow ? wasm_u8x16_max(out, was) : out, was, shows));
}
/** The heart's light at one place of its table, on `c` (a place of the disc, its last number how much of what lies behind comes through), in small whole numbers, twice over. */
static inline v128_t heartOn(v128_t c, i32 N) {
  const f32 *h = TABLE + N * 4, comes = wasm_u16x8_extract_lane(c, 3) * (1 / 255.0f); const f32 r = wasm_u16x8_extract_lane(c, 0), g = wasm_u16x8_extract_lane(c, 1), b = wasm_u16x8_extract_lane(c, 2);
  const i32 R = (i32)(r + h[0] * comes * (1 - r * (1 / 420.0f))), G = (i32)(g + h[1] * comes * (1 - g * (1 / 420.0f))), B = (i32)(b + h[2] * comes * (1 - b * (1 / 420.0f)));
  return wasm_i16x8_make(R, G, B, 0, R, G, B, 0);
}
/** How near the middle a way must pass, squared, for every cell to be asked by itself: within some sixteen cells of it on the screen, however far off one is. */
static f64 coreOf(void) { const f64 a = 16 * __builtin_sqrt((P[6] * P[6] + P[7] * P[7] + P[8] * P[8]) * (P[0] * P[0] + P[1] * P[1] * P[12] * P[12] + P[2] * P[2])); return a * a; }
/** A giant's glow, which is all there is of it: smooth, so four cells and two rows have one place of it; but for its core, which has every cell its own. */
static void glowDraw(i32 w, i32 h, i32 end, f32 limit) {
  const f64 ox = P[0], oy = P[1], oz = P[2], flat = P[12], by = P[14]; const f32 share = (f32)(by * 0.994), steps = (f32)(HEARTS / __builtin_sqrt(P[13])), core = (f32)coreOf(); const v128_t ground = wasm_i32x4_splat((i32)(u32)P[15]), none = wasm_i16x8_const(0, 0, 0, 255, 0, 0, 0, 255);
  for (i32 y = 0; y < h; y += 1) {
    const f64 up = h / 2.0 - y - 0.5, left = 0.5 - w / 2.0, dx = P[3] + up * P[9] + left * P[6], dy = P[4] + up * P[10] + left * P[7], dz = P[5] + up * P[11] + left * P[8];
    const f64 fy = dy * flat, gy = P[7] * flat, py = oy * flat, cx = py * dz - oz * fy, cy = oz * dx - ox * dz, cz = ox * fy - py * dx, ex = py * P[8] - oz * gy, ey = oz * P[6] - ox * P[8], ez = ox * gy - py * P[6], a0 = ox * dx + py * fy + oz * dz, a1 = ox * P[6] + py * gy + oz * P[8];
    const f32 *pattern = STEP + (y & 3) * 4; u32 *row = PIX + (i32)y * w; const i32 same = (y & 1) && w <= WIDEST * 4;
    // (Four groups of four at a time.)
    for (i32 x = 0; x < w; x += 16) {
      const i32 g4 = x >> 2;
      if (!same) {
        const v128_t X = ADD(F(x), wasm_f32x4_const(1.5, 5.5, 9.5, 13.5)), Cx = ADD(F(cx), MUL(X, F(ex))), Cy = ADD(F(cy), MUL(X, F(ey))), Cz = ADD(F(cz), MUL(X, F(ez))), Dx = ADD(F(dx), MUL(X, F(P[6]))), Dy = ADD(F(fy), MUL(X, F(gy))), Dz = ADD(F(dz), MUL(X, F(P[8])));
        const v128_t near = wasm_f32x4_div(ADD(ADD(MUL(Cx, Cx), MUL(Cy, Cy)), MUL(Cz, Cz)), ADD(ADD(MUL(Dx, Dx), MUL(Dy, Dy)), MUL(Dz, Dz))), lit = wasm_v128_and(wasm_f32x4_lt(near, F(limit)), wasm_f32x4_lt(ADD(F(a0), MUL(X, F(a1))), F(0)));
        const i32 some = wasm_i32x4_bitmask(lit), tight = wasm_i32x4_bitmask(wasm_f32x4_lt(near, F(core)));
        i32 at[4]; if (some) wasm_v128_store(at, wasm_i32x4_trunc_sat_f32x4(MUL(wasm_f32x4_sqrt(wasm_f32x4_sqrt(near)), F(steps))));
        for (i32 l = 0; l < 4; l += 1) { if (g4 + l >= WIDEST) break; KIND[g4 + l] = some >> l & 1 ? (tight >> l & 1 ? 3 : 1) : 0; if (KIND[g4 + l] == 1) FOUND[(g4 + l) * 4] = heartOn(none, at[l] < end ? at[l] : end - 1); }
      }
      for (i32 l = 0; l < 4 && x + l * 4 < w; l += 1) {
        const i32 from = x + l * 4, kind = KIND[g4 + l]; if (kind == 0) continue;
        if (kind == 1) { one(row + from, FOUND[(g4 + l) * 4], pattern, by, share, ground, w - from, 1); continue; }
        for (i32 c = 0; c < 4 && from + c < w; c += 1) {
          const f32 X = from + c, Cx = cx + X * ex, Cy = cy + X * ey, Cz = cz + X * ez, Dx = dx + X * P[6], Dy = fy + X * gy, Dz = dz + X * P[8]; i32 N = (i32)(__builtin_sqrtf(__builtin_sqrtf((Cx * Cx + Cy * Cy + Cz * Cz) / (Dx * Dx + Dy * Dy + Dz * Dz))) * steps); if (N >= end) continue;
          const v128_t v = heartOn(none, N); i32 r = wasm_u16x8_extract_lane(v, 0), g = wasm_u16x8_extract_lane(v, 1), b = wasm_u16x8_extract_lane(v, 2), top = r > g ? r : g; if (b > top) top = b; const i32 level = (i32)(top * by); if (level < 1) continue; const f32 step = pattern[level * PLACES + c]; if (step <= 0) continue;
          const f32 laid = step * share, rest = 1 - top * laid * (1 / 255.0f); const u32 G = (u32)P[15], was = row[from + c]; u32 R = (u32)((G & 255) * rest + r * laid), Gg = (u32)((G >> 8 & 255) * rest + g * laid), B = (u32)((G >> 16 & 255) * rest + b * laid);
          if ((was & 255) > R) R = was & 255; if ((was >> 8 & 255) > Gg) Gg = was >> 8 & 255; if ((was >> 16 & 255) > B) B = was >> 16 & 255; row[from + c] = 0xff000000u | B << 16 | Gg << 8 | R;
        }
      }
    }
  }
}
/** The numbers: 0 to 2 where the eye is, 3 to 5 straight ahead, 6 to 8 one cell across, 9 to 11 one cell up, 12 how flat the heart (0: none), 13 its reach, 14 the share, 15 the ground, 16 the dress's box, 17 the disc's edge squared (0: there is none, only a giant's glow, which is laid as light: the brighter of the two in each colour). */
__attribute__((export_name("draw"))) void draw(i32 w, i32 h, i32 n) {
  const f64 ox = P[0], oy = P[1], oz = P[2], flat = P[12], by = P[14], k = n / P[16], half = n / 2.0 - 0.5; const i32 heart = flat > 0;
  const v128_t zero = wasm_i32x4_const_splat(0), low = wasm_i32x4_const_splat(255), ground = wasm_i32x4_splat((i32)(u32)P[15]), full = wasm_i32x4_const_splat((i32)0xff000000), By = F(by), Share = F(by * 0.994), last = F(n - 1.001), edge = F(P[17]);
  // (Past this place of its table the heart's light is under the first step of the pattern: how near that is.)
  i32 end = heart ? HEARTS - 1 : 0; while (end > 0) { const f32 *t = TABLE + (end - 1) * 4; f32 m = t[0] > t[1] ? t[0] : t[1]; if (t[2] > m) m = t[2]; if (m * by >= 1) break; end -= 1; }
  const f64 far_ = (f64)end / HEARTS, reach2 = far_ * far_ * far_ * far_ * P[13] * P[13];
  // (Closer than this it changes from one row to the next.)
  if (P[17] <= 0) { if (end > 0) glowDraw(w, h, end, (f32)reach2); return; }
  const v128_t close = F(coreOf()); const v128_t near_ = F(reach2), steps = F(HEARTS / __builtin_sqrt(heart ? P[13] : 1)), most_ = F(HEARTS - 1);
  const v128_t lanes = wasm_f32x4_const(0, 1, 2, 3), Oy = F(-oy), Kx = F(ox * k + half), Kz = F(oz * k + half), K = F(k), Ox = F(ox), Oz = F(oz);
  i32 had = 1;
  for (i32 y = 0; y < h; y += 1) {
    const f64 up = h / 2.0 - y - 0.5, left = 0.5 - w / 2.0, dx = P[3] + up * P[9] + left * P[6], dy = P[4] + up * P[10] + left * P[7], dz = P[5] + up * P[11] + left * P[8];
    // (Across the line of sight, as the pressed ball has it: what the eye's place and the way make together, its square over the way's.)
    const f64 fy = dy * flat, gy = P[7] * flat, py = oy * flat; const f64 cx = py * dz - oz * fy, cy = oz * dx - ox * dz, cz = ox * fy - py * dx, ex = py * P[8] - oz * gy, ey = oz * P[6] - ox * P[8], ez = ox * gy - py * P[6];
    const f64 a0 = ox * dx + py * fy + oz * dz, a1 = ox * P[6] + py * gy + oz * P[8];
    const f32 *pattern = STEP + (y & 3) * 4; u32 *row = PIX + (i32)y * w;
    // In the first half of its coming, faint as it is, a row has the colours of the one above it, if the disc hardly moves on between them: every other one, and never where the heart shines.
    i32 same = 0;
    if (by < 0.5 && !had && y > 0 && w <= WIDEST * 4) { const f64 mid = w / 2.0, qx = dx + mid * P[6], qy = dy + mid * P[7], qz = dz + mid * P[8], t1 = -oy / qy, t0 = -oy / (qy + P[10]); same = t1 > 0 && t0 > 0 && (__builtin_fabs(qx * t1 - (qx + P[9]) * t0) + __builtin_fabs(qz * t1 - (qz + P[11]) * t0)) * k < 3; }
    had = same;
    for (i32 x = 0, g4 = 0; x < w; x += 4, g4 += 1) {
      v128_t R = zero, G = zero, B = zero, top;
      if (same && KIND[g4] < 3) {
        if (KIND[g4] == 0) continue;
        if (KIND[g4] == 1) { one(row + x, FOUND[g4 * 4], pattern, by, by * 0.994, ground, w - x, 0); continue; }
        const v128_t *was_ = FOUND + g4 * 4; R = was_[0]; G = was_[1]; B = was_[2]; top = was_[3];
      } else {
      const v128_t X = ADD(F(x), lanes), Dx = ADD(F(dx), MUL(X, F(P[6]))), Dy = ADD(F(dy), MUL(X, F(P[7]))), Dz = ADD(F(dz), MUL(X, F(P[8])));
      // The disc: where the way comes down to it, inside its edge.
      const v128_t t = wasm_f32x4_div(Oy, Dy), mx = MUL(Dx, t), mz = MUL(Dz, t), atX = ADD(Ox, mx), atZ = ADD(Oz, mz), u = ADD(Kx, MUL(mx, K)), v = ADD(Kz, MUL(mz, K));
      v128_t disc = wasm_v128_and(wasm_f32x4_gt(t, F(0)), wasm_f32x4_lt(ADD(MUL(atX, atX), MUL(atZ, atZ)), edge));
      disc = wasm_v128_and(disc, wasm_v128_and(wasm_v128_and(wasm_f32x4_ge(u, F(0)), wasm_f32x4_ge(v, F(0))), wasm_v128_and(wasm_f32x4_lt(u, last), wasm_f32x4_lt(v, last))));
      // The heart: how near the way passes its middle.
      v128_t lit = zero, near = zero;
      if (end > 0) {
        const v128_t Cx = ADD(F(cx), MUL(X, F(ex))), Cy = ADD(F(cy), MUL(X, F(ey))), Cz = ADD(F(cz), MUL(X, F(ez))), Fy = MUL(Dy, F(flat));
        near = wasm_f32x4_div(ADD(ADD(MUL(Cx, Cx), MUL(Cy, Cy)), MUL(Cz, Cz)), ADD(ADD(MUL(Dx, Dx), MUL(Fy, Fy)), MUL(Dz, Dz)));
        lit = wasm_v128_and(wasm_f32x4_lt(near, near_), wasm_v128_or(disc, wasm_f32x4_lt(ADD(F(a0), MUL(X, F(a1))), F(0))));
      }
      const i32 here = wasm_i32x4_bitmask(disc), some = wasm_i32x4_bitmask(lit);
      if (w <= WIDEST * 4) KIND[g4] = some ? (wasm_i32x4_bitmask(wasm_v128_and(lit, wasm_f32x4_lt(near, close))) ? 3 : 2) : here ? 2 : 0;
      if ((here | some) == 0) continue;
      v128_t A = F(255);
      if (here) {
        f32 us[4], vs[4]; wasm_v128_store(us, u); wasm_v128_store(vs, v);
        const f32 wide = here == 15 ? (__builtin_fabsf(us[3] - us[0]) + __builtin_fabsf(vs[3] - vs[0])) * (1 / 3.0f) : 9;
        if (wide < 0.6f && by < 0.5 && (!some || !wasm_v128_any_true(wasm_f32x4_lt(near, close)))) { v128_t c = smallPlace(us[1], vs[1], n); if (some) { i32 N = (i32)(__builtin_sqrtf(__builtin_sqrtf(wasm_f32x4_extract_lane(near, 1))) * (f32)(HEARTS / __builtin_sqrt(P[13]))); c = N < end ? heartOn(c, N) : wasm_i64x2_shuffle(c, c, 0, 0); } else c = wasm_i64x2_shuffle(c, c, 0, 0); if (w <= WIDEST * 4) { KIND[g4] = 1; FOUND[g4 * 4] = c; } one(row + x, c, pattern, by, by * 0.994, ground, w - x, 0); continue; }
        if (wide < 0.6f && by < 0.5) { const v128_t c = place(us[1], vs[1], n); R = wasm_i32x4_shuffle(c, c, 0, 0, 0, 0); G = wasm_i32x4_shuffle(c, c, 1, 1, 1, 1); B = wasm_i32x4_shuffle(c, c, 2, 2, 2, 2); A = wasm_i32x4_shuffle(c, c, 3, 3, 3, 3); }
        else {
          v128_t c[4]; const v128_t none = wasm_f32x4_const(0, 0, 0, 255);
          if (wide < 1.5f) { c[0] = c[1] = place(us[0], vs[0], n); c[2] = c[3] = place(us[2], vs[2], n); } else for (i32 l = 0; l < 4; l += 1) c[l] = here >> l & 1 ? place(us[l], vs[l], n) : none;
          const v128_t p = wasm_i32x4_shuffle(c[0], c[1], 0, 4, 1, 5), q = wasm_i32x4_shuffle(c[2], c[3], 0, 4, 1, 5), r = wasm_i32x4_shuffle(c[0], c[1], 2, 6, 3, 7), s = wasm_i32x4_shuffle(c[2], c[3], 2, 6, 3, 7);
          R = wasm_i64x2_shuffle(p, q, 0, 2); G = wasm_i64x2_shuffle(p, q, 1, 3); B = wasm_i64x2_shuffle(r, s, 0, 2); A = wasm_i64x2_shuffle(r, s, 1, 3);
        }
      }
      if (some) {
        const v128_t N = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_pmin(most_, MUL(wasm_f32x4_sqrt(wasm_f32x4_sqrt(near)), steps)));
        const v128_t c0 = wasm_v128_load(TABLE + wasm_i32x4_extract_lane(N, 0) * 4), c1 = wasm_v128_load(TABLE + wasm_i32x4_extract_lane(N, 1) * 4), c2 = wasm_v128_load(TABLE + wasm_i32x4_extract_lane(N, 2) * 4), c3 = wasm_v128_load(TABLE + wasm_i32x4_extract_lane(N, 3) * 4);
        const v128_t p = wasm_i32x4_shuffle(c0, c1, 0, 4, 1, 5), q = wasm_i32x4_shuffle(c2, c3, 0, 4, 1, 5), r = wasm_i32x4_shuffle(c0, c1, 2, 6, 3, 7), s = wasm_i32x4_shuffle(c2, c3, 2, 6, 3, 7), comes = wasm_v128_and(lit, MUL(A, F(1 / 255.0))), unit = F(1), over = F(1 / 420.0);
        // (Past a full one the pattern's step brings all three down together: cut off one by one, the amber went green.)
        R = ADD(R, MUL(MUL(wasm_i64x2_shuffle(p, q, 0, 2), comes), SUB(unit, MUL(R, over))));
        G = ADD(G, MUL(MUL(wasm_i64x2_shuffle(p, q, 1, 3), comes), SUB(unit, MUL(G, over))));
        B = ADD(B, MUL(MUL(wasm_i64x2_shuffle(r, s, 0, 2), comes), SUB(unit, MUL(B, over))));
      }
      top = wasm_f32x4_pmax(R, wasm_f32x4_pmax(G, B));
      if (w <= WIDEST * 4) { v128_t *keep = FOUND + g4 * 4; keep[0] = R; keep[1] = G; keep[2] = B; keep[3] = top; }
      }
      const v128_t level = wasm_i32x4_min(wasm_i32x4_trunc_sat_f32x4(MUL(top, By)), wasm_i32x4_const_splat(LEVELS - 1));
      const i32 l0 = wasm_i32x4_extract_lane(level, 0), l1 = wasm_i32x4_extract_lane(level, 1), l2 = wasm_i32x4_extract_lane(level, 2), l3 = wasm_i32x4_extract_lane(level, 3);
      v128_t step = l0 == l1 && l0 == l2 && l0 == l3 ? wasm_v128_load(pattern + l0 * PLACES) : wasm_f32x4_make(pattern[l0 * PLACES], pattern[l1 * PLACES + 1], pattern[l2 * PLACES + 2], pattern[l3 * PLACES + 3]);
      v128_t shows = wasm_f32x4_gt(step, F(0));
      // (What is past the picture's side is the next row's.)
      if (x + 4 > w) shows = wasm_v128_and(shows, wasm_f32x4_lt(ADD(F(x), lanes), F(w)));
      if (!wasm_v128_any_true(shows)) continue;
      const v128_t was = wasm_v128_load(row + x), under = wasm_v128_bitselect(ground, was, wasm_i32x4_eq(was, zero)), laid = MUL(step, Share), rest = SUB(F(1), MUL(MUL(top, laid), F(1 / 255.0)));
#define MIXED(C, shift) wasm_i32x4_trunc_sat_f32x4(ADD(MUL(wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(under, shift), low)), rest), MUL(C, laid)))
      const v128_t out = wasm_v128_or(wasm_v128_or(full, MIXED(R, 0)), wasm_v128_or(wasm_i32x4_shl(MIXED(G, 8), 8), wasm_i32x4_shl(MIXED(B, 16), 16)));
      wasm_v128_store(row + x, wasm_v128_bitselect(out, was, shows));
    }
  }
}
