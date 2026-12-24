/*
 * THE SLIDE of the web's specks (`cyclical/darkmatter.ts`, `slideAll`): where each is, `part` 256ths of its way, and which cells they come first to. The same sums as the plain version there, in the same order,
 * to the last bit: two whole numbers to a place, then one product and one difference in doubles, floored. Four at a time. Made into `cyclical/slide-kernel.ts` by Temp/gentle-swift/build.sh.
 */
#include <wasm_simd128.h>
extern unsigned char __heap_base;
typedef short i16; typedef unsigned char u8; typedef int i32;
/** Room for `n` specks and `cells` of the screen (its two spare rows with it): the lists one after the other from `at()`: x, dx, y, dy, late (two bytes each), luck, then the full cells, then what is found (eight bytes each: the cell, the spare row counted, and the speck). */
static i32 room, spots;
#define LIST(k) ((i16 *)(&__heap_base + 16) + (long)(k) * room)
__attribute__((export_name("make"))) i32 make(i32 n, i32 cells) {
  room = (n + 15) & ~15; spots = (cells + 15) & ~15;
  unsigned long need = (unsigned long)(&__heap_base + 16) + (unsigned long)room * 11 + spots + (unsigned long)spots * 8 + 64, have = __builtin_wasm_memory_size(0) * 65536ul;
  if (need > have && __builtin_wasm_memory_grow(0, (need - have + 65535) >> 16) == (unsigned long)-1) return 0;
  return (i32)(&__heap_base + 16);
}
static inline v128_t across(const i16 *from, const i16 *by, i32 i, v128_t part, v128_t span, v128_t scale, v128_t off, v128_t round) {
  v128_t v = wasm_i32x4_add(wasm_i32x4_shl(wasm_i32x4_load16x4(from + i), 8), wasm_i32x4_mul(wasm_i32x4_load16x4(by + i), part));
  v = wasm_i32x4_add(v, wasm_v128_and(span, wasm_i32x4_shr(v, 31)));
  v = wasm_i32x4_sub(v, wasm_v128_and(span, wasm_i32x4_ge(v, span)));
  const v128_t s = wasm_f64x2_const_splat(1.0 / 256), half = wasm_f64x2_const_splat(0.5);
  v128_t lo = wasm_f64x2_floor(wasm_f64x2_sub(wasm_f64x2_mul(wasm_f64x2_add(wasm_f64x2_mul(wasm_f64x2_convert_low_i32x4(v), s), half), scale), off));
  v128_t hi = wasm_f64x2_floor(wasm_f64x2_sub(wasm_f64x2_mul(wasm_f64x2_add(wasm_f64x2_mul(wasm_f64x2_convert_low_i32x4(wasm_i32x4_shuffle(v, v, 2, 3, 2, 3)), s), half), scale), off));
  v128_t c = wasm_i32x4_shuffle(wasm_i32x4_trunc_sat_f64x2_zero(lo), wasm_i32x4_trunc_sat_f64x2_zero(hi), 0, 1, 4, 5);
  return wasm_i32x4_add(c, wasm_v128_and(round, wasm_i32x4_shr(c, 31)));
}
/** How many cells are come to first by one (the found list has which, and by whom). */
__attribute__((export_name("slide"))) i32 slide(i32 n, i32 part, i32 share, i32 wide, i32 tall, i32 w, i32 h, double by, double ox, double oy, i32 ws, i32 hs) {
  const i16 *x = LIST(0), *dx = LIST(1), *y = LIST(2), *dy = LIST(3), *late = LIST(4);
  const u8 *luck = (const u8 *)LIST(5); u8 *no = (u8 *)LIST(5) + room; i32 *found = (i32 *)(no + spots), many = 0;
  const v128_t P = wasm_i32x4_splat(part), S = wasm_i32x4_splat(share), W = wasm_i32x4_splat(wide * 256), H = wasm_i32x4_splat(tall * 256), By = wasm_f64x2_splat(by), Ox = wasm_f64x2_splat(ox), Oy = wasm_f64x2_splat(oy), Ws = wasm_i32x4_splat(ws), Hs = wasm_i32x4_splat(hs);
  const v128_t one = wasm_i32x4_const_splat(1), mostX = wasm_i32x4_splat(w - 3), mostY = wasm_i32x4_splat(h - 3), row = wasm_i32x4_splat(w);
  // (Cell 0 is in the spare row: full, so what may not be drawn is sent there.)
  no[0] = 1;
  for (i32 i = 0; i < n; i += 4) {
    v128_t cx = across(x, dx, i, P, W, By, Ox, Ws), cy = across(y, dy, i, P, H, By, Oy, Hs);
    v128_t in = wasm_v128_and(wasm_u32x4_le(wasm_i32x4_sub(cx, one), mostX), wasm_u32x4_le(wasm_i32x4_sub(cy, one), mostY));
    in = wasm_v128_and(in, wasm_i32x4_lt(wasm_i32x4_load16x4(late + i), P));
    in = wasm_v128_and(in, wasm_i32x4_lt(wasm_u32x4_extend_low_u16x8(wasm_u16x8_extend_low_u8x16(wasm_v128_load32_zero(luck + i))), S));
    v128_t at = wasm_v128_and(in, wasm_i32x4_add(wasm_i32x4_mul(wasm_i32x4_add(cy, one), row), cx));
#define TAKE(k) { i32 a = wasm_i32x4_extract_lane(at, k); if (!no[a]) { no[a] = 1; found[many * 2] = a; found[many * 2 + 1] = i + k; many += 1; } }
    TAKE(0) TAKE(1) TAKE(2) TAKE(3)
  }
  return many;
}
