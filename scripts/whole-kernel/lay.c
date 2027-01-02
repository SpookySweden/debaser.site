/*
 * THE WHOLE's kernel: the sums of `layPlain` in app/lib/backdrops/cyclical/whole-paint.ts, four points at a time; and of `inkOf` in whole-laws.ts, four cells at a time. Light is counted in whole numbers: whole-laws.ts says why, and what everything here means.
 * Built by `node scripts/whole-kernel/build.cjs` (clang, wasm-ld) into whole-kernel.ts.
 */
#include <wasm_simd128.h>
typedef unsigned char u8;
typedef struct {
  /** What was gathered; the inks (eight scales of 257, by how near the dark); the scale by levels, four numbers each; how much of an ink so many tones show; which cell turns first; room for two fields of a number a cell; the picture. */
  const u32 *cells, *ink; const unsigned short *levels; const u32 *shades; const int *bayer; u32 *run, *across, *to;
  int w, h, tones, heat, cold, r, g, b, top; float many, about;
} Tone;
OUT int size_of_tone(void) { return sizeof(Tone); }
#define IADD wasm_i32x4_add
/** The units of the 25 cells about each. */
static void about(const Tone *q) {
  const int w = q->w, h = q->h; u32 *across = q->across, *run = q->run;
  for (int y = 0; y < h; y++) { const u32 *a = q->cells + y * w * 4; u32 *o = across + y * w, sum = a[0] + a[4]; for (int x = 0; x < w; x++) { if (x + 2 < w) sum += a[(x + 2) * 4]; if (x > 2) sum -= a[(x - 3) * 4]; o[x] = sum; } }
  for (int y = 0; y < h; y++) { const u32 *row = across + y * w; u32 *o = run + y * w; int x = 0;
    for (; x + 4 <= w; x += 4) { v128_t sum = wasm_i32x4_splat(0); for (int k = -2; k <= 2; k++) if (y + k >= 0 && y + k < h) sum = IADD(sum, wasm_v128_load(row + k * w + x)); wasm_v128_store(o + x, sum); }
    for (; x < w; x++) { u32 sum = 0; for (int k = -2; k <= 2; k++) if (y + k >= 0 && y + k < h) sum += row[k * w + x]; o[x] = sum; } }
}
/** The level of four gathered lights, as the bits of a number of single length have it: 32 to a doubling, 0 at one unit. */
static inline v128_t level(v128_t v, int top) { return wasm_i32x4_max(wasm_i32x4_splat(0), wasm_i32x4_min(wasm_i32x4_splat(top), wasm_i32x4_sub(wasm_i32x4_shr(v, 18), wasm_i32x4_splat(127 * 32)))); }
/** A companion's average, as a byte. */
static inline v128_t byte(v128_t sum, v128_t units) { return wasm_i32x4_trunc_sat_f32x4(ADD(wasm_f32x4_pmin(S(255), wasm_f32x4_div(MUL(wasm_f32x4_convert_u32x4(sum), S(256)), units)), S(0.5f))); }
static inline int within(int v, int most) { return v < 0 ? 0 : v > most ? most : v; }
/** What was gathered as light and ink, on the ground. (Cells beyond the last four of a row, if its width is no four's: in the same sums, from a copy.) */
OUT void tone(const Tone *q) {
  about(q); const int w = q->w, h = q->h; const u32 bare = 0xff000000u | (u32)q->b << 16 | (u32)q->g << 8 | (u32)q->r;
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x += 4) {
    u32 held[16] = { 0 }, near[4] = { 0 }; const int o = y * w + x, many = x + 4 <= w ? 4 : w - x; const u32 *c = q->cells + o * 4, *r = q->run + o; u32 *to = q->to + o;
    if (many < 4) { for (int k = 0; k < many * 4; k++) held[k] = c[k]; for (int k = 0; k < many; k++) near[k] = r[k]; c = held; r = near; }
    const v128_t a = wasm_v128_load(c), b = wasm_v128_load(c + 4), d = wasm_v128_load(c + 8), e = wasm_v128_load(c + 12), ab = wasm_i32x4_shuffle(a, b, 0, 4, 1, 5), de = wasm_i32x4_shuffle(d, e, 0, 4, 1, 5), l = wasm_i64x2_shuffle(ab, de, 0, 2);
    const int some = wasm_i32x4_bitmask(wasm_i32x4_ne(l, wasm_i32x4_splat(0))); if (some == 0) { for (int k = 0; k < many; k++) to[k] = bare; continue; }
    const v128_t ab2 = wasm_i32x4_shuffle(a, b, 2, 6, 3, 7), de2 = wasm_i32x4_shuffle(d, e, 2, 6, 3, 7), units = wasm_f32x4_convert_u32x4(l);
    int own[4], all[4], hot[4], deep[4], dark[4]; wasm_v128_store(own, level(MUL(units, S(q->many)), q->top)); wasm_v128_store(all, level(MUL(wasm_f32x4_convert_u32x4(wasm_v128_load(r)), S(q->about)), q->top));
    wasm_v128_store(hot, byte(wasm_i64x2_shuffle(ab, de, 1, 3), units)); wasm_v128_store(deep, byte(wasm_i64x2_shuffle(ab2, de2, 0, 2), units)); wasm_v128_store(dark, byte(wasm_i64x2_shuffle(ab2, de2, 1, 3), units));
    for (int k = 0; k < many; k++) { if (!(some >> k & 1)) { to[k] = bare; continue; }
      const unsigned short *v = q->levels + own[k] * 4; const int fine = within((v[0] - q->levels[all[k] * 4]) * 5 >> 2, 4096); int part = v[1] + (v[2] * fine >> 12); if (part > 4096) part = 4096;
      int step = part * q->tones + q->bayer[(y & 3) << 2 | k] >> 12; if (step > q->tones) step = q->tones; const u32 shade = q->shades[step]; if (shade == 0) { to[k] = bare; continue; }
      const u32 ink = q->ink[(dark[k] * 7 + 127) / 255 * 257 + within(v[3] + (q->heat * hot[k] >> 8) - (q->cold * deep[k] >> 8) + 32 >> 6, 256)], R = (ink & 255) * shade >> 8, G = (ink >> 8 & 255) * shade >> 8, B = (ink >> 16 & 255) * shade >> 8;
      u32 most = R > G ? R : G; if (B > most) most = B; most = (255 - most) * 257;
      to[k] = 0xff000000u | (B + ((u32)q->b * most + 32896 >> 16)) << 16 | (G + ((u32)q->g * most + 32896 >> 16)) << 8 | (R + ((u32)q->r * most + 32896 >> 16)); }
  }
}
