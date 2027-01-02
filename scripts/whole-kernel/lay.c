/*
 * THE WHOLE's kernel: the sums of `layPlain` in app/lib/backdrops/cyclical/whole-paint.ts, which says what they mean, four points at a time.
 * Built by `node scripts/whole-kernel/build.cjs` (clang, wasm-ld) into whole-kernel.ts.
 */
#include <wasm_simd128.h>
typedef unsigned char u8;
typedef struct {
  /** Places (x, y, z) and thicknesses at two moments; each point's share and heat; how much light a thickness gives (256). */
  const short *a, *b; const u8 *ta, *tb, *share, *hot; const float *lights; float *cells;
  int w, h, open; float f, by, x, y, ct, st, cp, sp, far, scale, layer, back;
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
    const v128_t x = SUB(MUL(ADD(ax, MUL(SUB(pick3(b, 0), ax), f)), by), X0), y = SUB(MUL(ADD(ay, MUL(SUB(pick3(b, 1), ay), f)), by), Y0), z = MUL(ADD(az, MUL(SUB(pick3(b, 2), az), f)), by);
    const v128_t Z = SUB(MUL(z, ct), MUL(x, st)), d = ADD(MUL(Z, cp), MUL(y, sp)), off = ADD(far, d), g = wasm_f32x4_div(scale, off);
    const v128_t px = ADD(W, MUL(ADD(MUL(x, ct), MUL(z, st)), g)), py = ADD(H, MUL(SUB(MUL(y, cp), MUL(Z, sp)), g));
    const v128_t cx = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor(px)), cy = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor(py));
    v128_t in = wasm_v128_and(wasm_u32x4_lt(cx, wasm_i32x4_splat(w)), wasm_u32x4_lt(cy, wasm_i32x4_splat(h)));
    in = wasm_v128_and(in, wasm_f32x4_ge(off, S(0.12f)));
    const v128_t az4 = wasm_f32x4_abs(z);
    if (q->open) in = wasm_v128_and(in, wasm_f32x4_lt(az4, S(q->layer)));
    const int mask = wasm_i32x4_bitmask(in); if (mask == 0) continue;
    const v128_t c = wasm_i32x4_add(wasm_i32x4_mul(cy, wasm_i32x4_splat(w)), cx);
    v128_t fall = SUB(S(1), MUL(S(q->back), wasm_f32x4_pmax(S(0), wasm_f32x4_pmin(S(2), ADD(d, S(1))))));
    if (q->open) fall = MUL(fall, SUB(S(1), MUL(az4, S(1 / q->layer))));
    int C[4]; float D[4], L[4]; wasm_v128_store(C, c); wasm_v128_store(D, d); wasm_v128_store(L, fall);
    for (int k = 0; k < 4; k++) if (mask >> k & 1) {
      const int n = i + k; const float ta = q->ta[n], l = q->share[n] * q->lights[(int)(ta + (q->tb[n] - ta) * q->f)] * L[k]; float *o = q->cells + C[k] * 4;
      wasm_v128_store(o, wasm_f32x4_add(wasm_v128_load(o), wasm_f32x4_make(l, l * q->hot[n], l * D[k], 0)));
    }
  }
}
