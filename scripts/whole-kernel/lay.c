/*
 * THE WHOLE's kernel: the sums of `layPlain` in app/lib/backdrops/cyclical/whole-paint.ts, four points at a time; and of `inkOf` in whole-laws.ts, four cells at a time. Light is counted in whole numbers: whole-laws.ts says why, and what everything here means.
 * Built by `node scripts/whole-kernel/build.cjs` (clang, wasm-ld) into whole-kernel.ts.
 */
#include <wasm_simd128.h>
typedef unsigned char u8;
typedef unsigned int u32;
typedef struct {
  /** Places (x, y, z) and thicknesses at two moments; each point's share and heat; how many units of light a thickness gives (256). */
  const short *a, *b; const u8 *ta, *tb, *share, *hot; const float *lights; u32 *cells;
  int w, h, open; float f, by, x, y, z, ct, st, cp, sp, far, scale, layer, back;
  /** The dark: its radius (0: none), the band before its edge, where it is beside what one looks at, and in the eye's own ways; how far off things fall towards it, and how much; how much more light they have then. */
  float dr, band, dx, dy, dz, cx, cy, cz, falls, pull, glows;
} Ask;
#define OUT __attribute__((visibility("default")))
OUT int size_of(void) { return sizeof(Ask); }
static inline v128_t pick3(const short *p, int q) {
  const v128_t a = wasm_v128_load(p), b = wasm_v128_load64_zero(p + 8);
  const v128_t s = q == 0 ? wasm_i16x8_shuffle(a, b, 0, 3, 6, 9, 0, 0, 0, 0) : q == 1 ? wasm_i16x8_shuffle(a, b, 1, 4, 7, 10, 0, 0, 0, 0) : wasm_i16x8_shuffle(a, b, 2, 5, 8, 11, 0, 0, 0, 0);
  return wasm_f32x4_convert_i32x4(wasm_i32x4_extend_low_i16x8(s));
}
#define S(v) wasm_f32x4_splat(v)
#define ADD wasm_f32x4_add
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
/** Points `from` to `to` (in fours): light, warm, deep and near the dark, four whole numbers a cell. */
OUT void lay(const Ask *q, int from, int to) {
  const v128_t f = S(q->f), by = S(q->by), X0 = S(q->x), Y0 = S(q->y), ct = S(q->ct), st = S(q->st), cp = S(q->cp), sp = S(q->sp), far = S(q->far), scale = S(q->scale), W = S(q->w * 0.5f), H = S(q->h * 0.5f);
  const int w = q->w, h = q->h;
  for (int i = from; i + 4 <= to; i += 4) {
    const short *a = q->a + i * 3, *b = q->b + i * 3;
    const v128_t ax = pick3(a, 0), ay = pick3(a, 1), az = pick3(a, 2);
    v128_t x = SUB(MUL(ADD(ax, MUL(SUB(pick3(b, 0), ax), f)), by), X0), y = SUB(MUL(ADD(ay, MUL(SUB(pick3(b, 1), ay), f)), by), Y0), z = MUL(ADD(az, MUL(SUB(pick3(b, 2), az), f)), by);
    const v128_t az4 = wasm_f32x4_abs(z); z = SUB(z, S(q->z)); v128_t near = S(0), out = wasm_i32x4_splat(-1), light = S(1);
    if (q->dr > 0) {
      const v128_t u = SUB(x, S(q->dx)), v = SUB(y, S(q->dy)), s = SUB(z, S(q->dz)), from0 = wasm_f32x4_sqrt(ADD(ADD(MUL(u, u), MUL(v, v)), MUL(s, s))), gap = SUB(from0, S(q->dr)); out = wasm_f32x4_gt(gap, S(0));
      const v128_t t = wasm_f32x4_pmax(S(0), SUB(S(1), MUL(gap, S(1 / q->falls)))), keep = SUB(S(1), wasm_f32x4_div(MUL(MUL(gap, S(q->pull)), MUL(t, t)), from0));
      x = ADD(S(q->dx), MUL(u, keep)); y = ADD(S(q->dy), MUL(v, keep)); z = ADD(S(q->dz), MUL(s, keep));
      near = wasm_f32x4_pmax(S(0), SUB(S(1), MUL(gap, S(1 / q->band)))); light = MUL(wasm_f32x4_pmin(S(1), MUL(SUB(S(1), near), S(3))), ADD(S(1), MUL(S(q->glows), near)));
    }
    const v128_t Z = SUB(MUL(z, ct), MUL(x, st)), d = ADD(MUL(Z, cp), MUL(y, sp)), off = ADD(far, d), g = wasm_f32x4_div(scale, off);
    const v128_t ex = ADD(MUL(x, ct), MUL(z, st)), ey = SUB(MUL(y, cp), MUL(Z, sp)), px = ADD(W, MUL(ex, g)), py = ADD(H, MUL(ey, g));
    const v128_t cx = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor(px)), cy = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor(py));
    v128_t in = wasm_v128_and(wasm_u32x4_lt(cx, wasm_i32x4_splat(w)), wasm_u32x4_lt(cy, wasm_i32x4_splat(h)));
    in = wasm_v128_and(in, wasm_f32x4_ge(off, S(0.12f)));
    in = wasm_v128_and(in, out);
    if (q->dr > 0) { const v128_t pp = ADD(ADD(MUL(ex, ex), MUL(ey, ey)), MUL(off, off)), pc = ADD(ADD(MUL(ex, S(q->cx)), MUL(ey, S(q->cy))), MUL(off, S(q->cz)));
      const v128_t hid = wasm_v128_and(wasm_v128_and(wasm_f32x4_lt(pc, pp), wasm_f32x4_gt(pc, S(0))), wasm_f32x4_lt(SUB(S(q->cx * q->cx + q->cy * q->cy + q->cz * q->cz), wasm_f32x4_div(MUL(pc, pc), pp)), S(q->dr * q->dr))); in = wasm_v128_andnot(in, hid); }
    if (q->open) in = wasm_v128_and(in, wasm_f32x4_lt(az4, S(q->layer)));
    const int mask = wasm_i32x4_bitmask(in); if (mask == 0) continue;
    const v128_t c = wasm_i32x4_add(wasm_i32x4_mul(cy, wasm_i32x4_splat(w)), cx);
    v128_t fall = SUB(S(1), MUL(S(q->back), wasm_f32x4_pmax(S(0), wasm_f32x4_pmin(S(2), ADD(d, S(1))))));
    if (q->open) fall = MUL(fall, SUB(S(1), MUL(az4, S(1 / q->layer))));
    const v128_t nearer = wasm_f32x4_div(far, off); fall = MUL(MUL(fall, light), MUL(nearer, nearer)); int C[4], D[4], N[4]; float L[4]; wasm_v128_store(C, c); wasm_v128_store(L, fall);
    wasm_v128_store(N, wasm_i32x4_trunc_sat_f32x4(MUL(S(255), near))); wasm_v128_store(D, wasm_i32x4_trunc_sat_f32x4(MUL(S(255), wasm_f32x4_pmax(S(0), wasm_f32x4_pmin(S(1), wasm_f32x4_div(ADD(d, S(0.3f)), S(1.2f)))))));
    for (int k = 0; k < 4; k++) if (mask >> k & 1) {
      const int n = i + k; const float ta = q->ta[n]; int l = (int)(q->share[n] * q->lights[(int)(ta + (q->tb[n] - ta) * q->f)] * L[k]); if (l > 0xffffff) l = 0xffffff; u32 *o = q->cells + C[k] * 4;
      wasm_v128_store(o, wasm_i32x4_add(wasm_v128_load(o), wasm_u32x4_shr(wasm_i32x4_mul(wasm_i32x4_splat(l), wasm_i32x4_make(256, q->hot[n], D[k], N[k])), 8)));
    }
  }
}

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
