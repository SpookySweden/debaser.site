/*
 * THE WHOLE's kernel: the sums of `layPlain` in app/lib/backdrops/cyclical/whole-paint.ts, which says what they mean, four points at a time; and of `tone`, four cells at a time.
 * Built by `node scripts/whole-kernel/build.cjs` (clang, wasm-ld) into whole-kernel.ts.
 */
#include <wasm_simd128.h>
typedef unsigned char u8;
typedef struct {
  /** Places (x, y, z) and thicknesses at two moments; each point's share and heat; how much light a thickness gives (256). */
  const short *a, *b; const u8 *ta, *tb, *share, *hot; const float *lights; float *cells;
  int w, h, open; float f, by, x, y, ct, st, cp, sp, far, scale, layer, back;
  /** The dark: its radius (0: none), the band before its edge, where it is beside what one looks at, and in the eye's own ways; how far off things fall towards it, and how much; how much more light they have then. */
  float dr, band, dx, dy, cx, cy, cz, falls, pull, glows;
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
/** Points `from` to `to` (in fours): light, warm and deep, three numbers beside each other a cell (and one free). */
OUT void lay(const Ask *q, int from, int to) {
  const v128_t f = S(q->f), by = S(q->by), X0 = S(q->x), Y0 = S(q->y), ct = S(q->ct), st = S(q->st), cp = S(q->cp), sp = S(q->sp), far = S(q->far), scale = S(q->scale), W = S(q->w * 0.5f), H = S(q->h * 0.5f);
  const int w = q->w, h = q->h;
  for (int i = from; i + 4 <= to; i += 4) {
    const short *a = q->a + i * 3, *b = q->b + i * 3;
    const v128_t ax = pick3(a, 0), ay = pick3(a, 1), az = pick3(a, 2);
    v128_t x = SUB(MUL(ADD(ax, MUL(SUB(pick3(b, 0), ax), f)), by), X0), y = SUB(MUL(ADD(ay, MUL(SUB(pick3(b, 1), ay), f)), by), Y0), z = MUL(ADD(az, MUL(SUB(pick3(b, 2), az), f)), by);
    const v128_t az4 = wasm_f32x4_abs(z); v128_t near = S(0), out = wasm_i32x4_splat(-1), light = S(1);
    if (q->dr > 0) {
      const v128_t u = SUB(x, S(q->dx)), v = SUB(y, S(q->dy)), from0 = wasm_f32x4_sqrt(ADD(ADD(MUL(u, u), MUL(v, v)), MUL(z, z))), gap = SUB(from0, S(q->dr)); out = wasm_f32x4_gt(gap, S(0));
      const v128_t t = wasm_f32x4_pmax(S(0), SUB(S(1), MUL(gap, S(1 / q->falls)))), keep = SUB(S(1), wasm_f32x4_div(MUL(MUL(gap, S(q->pull)), MUL(t, t)), from0));
      x = ADD(S(q->dx), MUL(u, keep)); y = ADD(S(q->dy), MUL(v, keep)); z = MUL(z, keep);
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
    fall = MUL(fall, light); int C[4]; float D[4], L[4], N[4]; wasm_v128_store(N, near); wasm_v128_store(C, c); wasm_v128_store(D, d); wasm_v128_store(L, fall);
    for (int k = 0; k < 4; k++) if (mask >> k & 1) {
      const int n = i + k; const float ta = q->ta[n], l = q->share[n] * q->lights[(int)(ta + (q->tb[n] - ta) * q->f)] * L[k]; float *o = q->cells + C[k] * 4;
      wasm_v128_store(o, wasm_f32x4_add(wasm_v128_load(o), wasm_f32x4_make(l, l * q->hot[n], l * D[k], l * N[k])));
    }
  }
}

typedef unsigned int u32;
typedef struct {
  /** What was gathered; the ink (257 steps, a colour each: red, green, blue; eight such scales, by how near the dark); room for two fields of a number a cell; the picture. */
  const float *cells; const u32 *ink; float *run, *across; u32 *to;
  int w, h; float by, thin, up, floor, hairs, warm, cold, tones, light, r, g, b;
} Tone;
OUT int size_of_tone(void) { return sizeof(Tone); }
/** The light of each cell run together over 5 squares each way. */
static void about(const Tone *q) {
  const int w = q->w, h = q->h; float *across = q->across, *run = q->run;
  for (int y = 0; y < h; y++) { const float *a = q->cells + y * w * 4; float *o = across + y * w, sum = a[0] + a[4]; for (int x = 0; x < w; x++) { if (x + 2 < w) sum += a[(x + 2) * 4]; if (x > 2) sum -= a[(x - 3) * 4]; o[x] = sum; } }
  for (int y = 0; y < h; y++) { const float *row = across + y * w; float *o = run + y * w; int x = 0;
    for (; x + 4 <= w; x += 4) { v128_t sum = S(0); for (int k = -2; k <= 2; k++) if (y + k >= 0 && y + k < h) sum = ADD(sum, wasm_v128_load(row + k * w + x)); wasm_v128_store(o + x, MUL(sum, S(0.04f))); }
    for (; x < w; x++) { float sum = 0; for (int k = -2; k <= 2; k++) if (y + k >= 0 && y + k < h) sum += row[k * w + x]; o[x] = sum * 0.04f; } }
}
static inline v128_t log2of(v128_t v) {
  const v128_t i = v, e = wasm_i32x4_sub(wasm_u32x4_shr(i, 23), wasm_i32x4_splat(127)), m = wasm_v128_or(wasm_v128_and(i, wasm_i32x4_splat(0x7fffff)), wasm_i32x4_splat(0x3f800000));
  const v128_t big = wasm_f32x4_gt(m, S(1.41421356f)), f = wasm_v128_bitselect(MUL(m, S(0.5f)), m, big), n = wasm_i32x4_sub(e, big), t = wasm_f32x4_div(SUB(f, S(1)), ADD(f, S(1))), t2 = MUL(t, t);
  return ADD(wasm_f32x4_convert_i32x4(n), MUL(MUL(S(2.88539008f), t), ADD(S(1), MUL(t2, ADD(S(0.33333333f), MUL(t2, S(0.2f)))))));
}
#define CLAMP(v) wasm_f32x4_pmax(S(0), wasm_f32x4_pmin(S(1), v))
static const float BAYER[16] = { 0.5f / 16, 8.5f / 16, 2.5f / 16, 10.5f / 16, 12.5f / 16, 4.5f / 16, 14.5f / 16, 6.5f / 16, 3.5f / 16, 11.5f / 16, 1.5f / 16, 9.5f / 16, 15.5f / 16, 7.5f / 16, 13.5f / 16, 5.5f / 16 };
/** What was gathered as light and ink, on the ground. (Cells beyond the last four of a row, if its width is no four's: one by one in the same sums, from a copy.) */
OUT void tone(const Tone *q) {
  about(q); const int w = q->w, h = q->h; const u32 bare = 0xff000000u | (u32)q->b << 16 | (u32)q->g << 8 | (u32)q->r;
  for (int y = 0; y < h; y++) { const v128_t bayer = wasm_v128_load(BAYER + (y & 3) * 4); for (int x = 0; x < w; x += 4) {
    float held[16] = { 0 }, near[4] = { 0 }; u32 out[4]; const int o = y * w + x, whole = x + 4 <= w, left = whole ? 4 : w - x; const float *c = q->cells + o * 4, *r = q->run + o; u32 *to = q->to + o;
    if (!whole) { for (int k = 0; k < left * 4; k++) held[k] = c[k]; for (int k = 0; k < left; k++) near[k] = r[k]; c = held; r = near; to = out; }
    const v128_t a = wasm_v128_load(c), b = wasm_v128_load(c + 4), d = wasm_v128_load(c + 8), e = wasm_v128_load(c + 12), ab = wasm_i32x4_shuffle(a, b, 0, 4, 1, 5), de = wasm_i32x4_shuffle(d, e, 0, 4, 1, 5), l = wasm_i64x2_shuffle(ab, de, 0, 2);
    const v128_t lit = wasm_f32x4_gt(l, S(0)); const int some = wasm_i32x4_bitmask(lit);
    if (some == 0) wasm_v128_store(to, wasm_i32x4_splat(bare)); else {
      const v128_t warm = wasm_i64x2_shuffle(ab, de, 1, 3), deep = wasm_i64x2_shuffle(wasm_i32x4_shuffle(a, b, 2, 6, 3, 7), wasm_i32x4_shuffle(d, e, 2, 6, 3, 7), 0, 2), under = wasm_f32x4_div(S(1), wasm_f32x4_pmax(S(1e-20f), l)), by = S(q->by), least = S(0.02f);
      const v128_t lg = log2of(ADD(MUL(l, by), least)), t = CLAMP(MUL(SUB(lg, S(q->thin)), S(q->up))), fine = CLAMP(MUL(SUB(lg, log2of(ADD(MUL(wasm_v128_load(r), by), least))), S(0.3125f))), ts = MUL(t, wasm_f32x4_sqrt(t));
      const v128_t part = wasm_f32x4_pmin(S(1), ADD(ADD(MUL(S(q->floor), CLAMP(MUL(t, S(12)))), MUL(MUL(S(1.02f), ts), ADD(S(1), MUL(S(0.1f), SUB(t, S(1)))))), MUL(MUL(S(q->hairs), fine), SUB(S(1), t))));
      const v128_t heat = CLAMP(MUL(MUL(warm, under), S(1.0f / 240))), cold = CLAMP(MUL(ADD(MUL(deep, under), S(0.3f)), S(1.0f / 1.2f)));
      const v128_t ink = wasm_i32x4_trunc_sat_f32x4(ADD(MUL(S(256), CLAMP(SUB(ADD(MUL(S(q->warm), heat), MUL(S(0.9f), ts)), MUL(S(q->cold), cold)))), S(0.5f)));
      const v128_t step = MUL(wasm_f32x4_pmin(S(1), wasm_f32x4_div(wasm_f32x4_floor(ADD(MUL(part, S(q->tones)), bayer)), S(q->tones))), S(q->light));
      const v128_t dark = wasm_i32x4_trunc_sat_f32x4(ADD(MUL(CLAMP(MUL(wasm_i64x2_shuffle(wasm_i32x4_shuffle(a, b, 2, 6, 3, 7), wasm_i32x4_shuffle(d, e, 2, 6, 3, 7), 1, 3), under)), S(7)), S(0.5f)));
      int I[4]; float P[4]; wasm_v128_store(I, wasm_i32x4_add(ink, wasm_i32x4_mul(dark, wasm_i32x4_splat(257)))); wasm_v128_store(P, step);
      for (int k = 0; k < 4; k++) { if (!(some >> k & 1) || P[k] <= 0) { to[k] = bare; continue; }
        const u32 v = q->ink[I[k]]; const float p = P[k], R = (v & 255) * p, G = (v >> 8 & 255) * p, B = (v >> 16 & 255) * p; float most = R > G ? R : G; most = (most > B ? most : B) * (1.0f / 255); const float keep = 1 - most;
        float x1 = q->r * keep + R, x2 = q->g * keep + G, x3 = q->b * keep + B; x1 = x1 > 255 ? 255 : x1; x2 = x2 > 255 ? 255 : x2; x3 = x3 > 255 ? 255 : x3; to[k] = 0xff000000u | (u32)x3 << 16 | (u32)x2 << 8 | (u32)x1; }
    }
    if (!whole) for (int k = 0; k < left; k++) q->to[o + k] = out[k];
  } }
}
