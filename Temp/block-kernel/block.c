/*
 * THE BLOCK SLID BY THE HAND (`cyclical/block-room.ts`, `slideFound`): everything that was found to be seen, each placed where it is now, on the picture where the map has nothing; of two on a cell the one that
 * comes up first has it. The same sums as the plain version there, in the same order, to the last bit: doubles from singles, never fused. Two at a time.
 * Made into `cyclical/block-kernel.ts` by Temp/block-kernel/build.sh.
 */
#include <wasm_simd128.h>
extern unsigned char __heap_base;
typedef int i32; typedef unsigned int u32;
enum { SIXTHS = 6, LISTS = 5 };
/** Room for `each` things in a sixth, and `cells` of the picture. From `at()`: for each sixth X, Y, how it is drawn together, its rank, its colour, `each` of them (four bytes each); then every cell's rank; then the picture. */
static i32 room, spots;
#define BASE ((float *)(&__heap_base + 16))
__attribute__((export_name("make"))) i32 make(i32 each, i32 cells) {
  room = (each + 3) & ~3; spots = (cells + 3) & ~3;
  unsigned long need = (unsigned long)(&__heap_base + 16) + ((unsigned long)room * LISTS * SIXTHS + (unsigned long)spots * 2) * 4 + 64, have = __builtin_wasm_memory_size(0) * 65536ul;
  if (need > have && __builtin_wasm_memory_grow(0, (need - have + 65535) >> 16) == (unsigned long)-1) return 0;
  return (i32)BASE;
}
/**
 * One thing on every cell it comes to: the block goes round. Every other one finds its cell taken, in no order, and a guess gone wrong costs more than the whole sum. So nothing is asked: what stands there or what
 * comes is written, whichever it is to be. (Ranks are never under nought, so as whole numbers they stand in the same order; where the map has something the rank is under all of them.)
 */
static inline void put(double fx, double fy, double wide, double tall, i32 rank, u32 colour, i32 w, i32 h, i32 *first, u32 *pixels) {
  for (; fy < h; fy += tall) {
    const i32 row = (i32)fy * w;
    for (double x = fx; x < w; x += wide) {
      const i32 at = row + (i32)x, had = first[at], takes = rank < had;
      const u32 stands = pixels[at];
      first[at] = takes ? rank : had;
      pixels[at] = takes ? colour : stands;
    }
  }
}
__attribute__((export_name("slide"))) void slide(i32 n0, i32 n1, i32 n2, i32 n3, i32 n4, i32 n5, i32 w, i32 h, double ws, double hs, double ax, double ay, double cx, double cy) {
  const i32 many[SIXTHS] = { n0, n1, n2, n3, n4, n5 };
  i32 *first = (i32 *)(BASE + (long)room * LISTS * SIXTHS); u32 *pixels = (u32 *)(first + spots);
  const v128_t none = wasm_i32x4_const_splat(0x7f800000), nought = wasm_i32x4_const_splat(0), taken = wasm_i32x4_const_splat(-1);
  for (i32 i = 0; i < spots; i += 4) wasm_v128_store(first + i, wasm_v128_bitselect(none, taken, wasm_i32x4_eq(wasm_v128_load(pixels + i), nought)));
  const v128_t Ws = wasm_f64x2_splat(ws), Hs = wasm_f64x2_splat(hs), Ax = wasm_f64x2_splat(ax), Ay = wasm_f64x2_splat(ay), Cx = wasm_f64x2_splat(cx), Cy = wasm_f64x2_splat(cy), foot = wasm_f64x2_splat(h);
  for (i32 k = 0; k < SIXTHS; k += 1) {
    const float *X = BASE + (long)room * LISTS * k, *Y = X + room, *P = Y + room; const i32 *R = (const i32 *)(P + room); const u32 *C = (const u32 *)(R + room);
    // (Past the last there is room for one more: it is worked out with it and not put.)
    for (i32 i = 0; i < many[k]; i += 2) {
      const v128_t p = wasm_f64x2_promote_low_f32x4(wasm_v128_load64_zero(P + i)), wide = wasm_f64x2_mul(Ws, p), tall = wasm_f64x2_mul(Hs, p);
      v128_t fy = wasm_f64x2_add(wasm_f64x2_mul(wasm_f64x2_sub(wasm_f64x2_promote_low_f32x4(wasm_v128_load64_zero(Y + i)), Ay), p), Cy);
      fy = wasm_f64x2_sub(fy, wasm_f64x2_mul(wasm_f64x2_floor(wasm_f64x2_div(fy, tall)), tall));
      if (!wasm_v128_any_true(wasm_f64x2_lt(fy, foot))) continue;
      v128_t fx = wasm_f64x2_add(wasm_f64x2_mul(wasm_f64x2_sub(wasm_f64x2_promote_low_f32x4(wasm_v128_load64_zero(X + i)), Ax), p), Cx);
      fx = wasm_f64x2_sub(fx, wasm_f64x2_mul(wasm_f64x2_floor(wasm_f64x2_div(fx, wide)), wide));
      put(wasm_f64x2_extract_lane(fx, 0), wasm_f64x2_extract_lane(fy, 0), wasm_f64x2_extract_lane(wide, 0), wasm_f64x2_extract_lane(tall, 0), R[i], C[i], w, h, first, pixels);
      if (i + 1 < many[k]) put(wasm_f64x2_extract_lane(fx, 1), wasm_f64x2_extract_lane(fy, 1), wasm_f64x2_extract_lane(wide, 1), wasm_f64x2_extract_lane(tall, 1), R[i + 1], C[i + 1], w, h, first, pixels);
    }
  }
}
