/*
 * WHOLE SHEETS, gone over (starfieldplus/nebula/kept.ts: `crossOver`, `putSheet`), four cells at a time: the same whole numbers, so the same cells to the last one as `kept.ts` works out where there is no kernel.
 * Built by Temp/nebula-near/build-sheets.sh into starfieldplus/nebula/sheets-kernel.ts; read by starfieldplus/nebula/sheets.ts.
 * A row is gone over to the next four cells past its end (those are left as they are), and a sheet looked through sixteen at a time: so behind each there are sixteen cells more, always empty.
 */
#include <wasm_simd128.h>
typedef unsigned u32; typedef unsigned char u8; typedef v128_t V;
#define EX(n) __attribute__((export_name(#n)))
extern unsigned char __heap_base; static u32 top = 0;
EX(room) void *room(u32 b) { if (!top) top = ((u32)&__heap_base + 15) & ~15u; u32 at = top; top += (b + 15) & ~15u; u32 have = __builtin_wasm_memory_size(0) << 16; if (top > have && __builtin_wasm_memory_grow(0, (top - have + 65535) >> 16) == (u32)-1) return 0; return (void *)at; }

static u8 BAYER[16];
EX(bayer) u8 *bayer(void) { return BAYER; }
#define VEIL 0x01000000
#define REDS 0x02000000
#define INK wasm_u32x4_const_splat(0xffffff)
#define FULL wasm_u32x4_const_splat(0xff000000)
#define NONE wasm_i32x4_const_splat(0)
/* its colours together (nothing in the top byte) */
static inline V light(V ink) { return wasm_u32x4_extadd_pairwise_u16x8(wasm_u16x8_extadd_pairwise_u8x16(ink)); }

/* `crossOver`: `t` 256ths of `other` let into `sheet`; faint: how much brighter than the page is seen */
EX(cross) void cross(u32 *sheet, const u32 *other, int w, int t, int from, int j1, int every, int i0, int i1, u32 page, int faint) {
  const V kept = wasm_i16x8_splat(256 - t), come = wasm_i16x8_splat(t), ground = wasm_u32x4_splat(page), low = wasm_u32x4_const_splat(0xff00ff), dark = light(ground), lanes = wasm_i32x4_const(0, 1, 2, 3);
  for (int j = from; j < j1; j += every) {
    int at = j * w + i0; const int end = j * w + i1; u32 v[4], f[8];
    for (int n = 0; n < 4; n++) v[n] = BAYER[((at + n) & 3) + ((j & 3) << 2)] < t ? ~0u : 0;
    for (int n = 0; n < 8; n++) f[n] = (faint * BAYER[(((at + n) >> 1) & 3) + (((j >> 1) & 3) << 2)]) >> 7;
    const V theirs = wasm_v128_load(v), least[2] = { wasm_v128_load(f), wasm_v128_load(f + 4) };
    for (int half = 0; at < end; at += 4, half ^= 1) {
      const V a = wasm_v128_load(sheet + at), b = wasm_v128_load(other + at); V does = wasm_i32x4_ne(a, b);
      if (end - at < 4) does = wasm_v128_and(does, wasm_i32x4_lt(lanes, wasm_i32x4_splat(end - at)));
      if (!wasm_v128_any_true(does)) continue;
      const V veil = wasm_v128_and(wasm_v128_bitselect(b, a, theirs), wasm_u32x4_const_splat(VEIL | REDS)), p = wasm_v128_and(a, INK), q = wasm_v128_and(b, INK), p0 = wasm_i32x4_eq(p, NONE), q0 = wasm_i32x4_eq(q, NONE);
      const V x = wasm_v128_or(p, wasm_v128_and(p0, ground)), y = wasm_v128_or(q, wasm_v128_and(q0, ground));
      const V rb = wasm_u16x8_shr(wasm_i16x8_add(wasm_i16x8_mul(wasm_v128_and(x, low), kept), wasm_i16x8_mul(wasm_v128_and(y, low), come)), 8);
      const V g = wasm_v128_andnot(wasm_i16x8_add(wasm_i16x8_mul(wasm_u16x8_shr(x, 8), kept), wasm_i16x8_mul(wasm_u16x8_shr(y, 8), come)), low);
      const V ink = wasm_v128_or(rb, g), gone = wasm_v128_and(wasm_v128_or(p0, q0), wasm_i32x4_lt(wasm_i32x4_sub(light(ink), dark), least[half]));
      const V mixed = wasm_v128_bitselect(p, wasm_v128_andnot(ink, gone), wasm_i32x4_eq(p, q));
      wasm_v128_store(sheet + at, wasm_v128_bitselect(wasm_v128_or(mixed, veil), a, does));
    }
  }
}

/* `putSheet`, a piece at a time: so many cells of the picture and as many of the sheet. Says whether there is anything in that piece of it (`any`), and then lays it (`put`) */
EX(any) int any(const u32 *sheet, u32 size) {
  for (u32 o = 0; o < size; o += 16) if (wasm_v128_any_true(wasm_v128_or(wasm_v128_or(wasm_v128_load(sheet + o), wasm_v128_load(sheet + o + 4)), wasm_v128_or(wasm_v128_load(sheet + o + 8), wasm_v128_load(sheet + o + 12))))) return 1;
  return 0;
}
EX(put) void put(u32 *picture, const u32 *sheet, u32 size) {
  const V dims = wasm_u16x8_const(232, 182, 146, 0, 232, 182, 146, 0);
  for (u32 at = 0; at < size; at += 4) {
    const V mine = wasm_v128_load(sheet + at);
    if (!wasm_v128_any_true(mine)) continue;
    const V pic = wasm_v128_load(picture + at), ink = wasm_v128_and(mine, INK), was = wasm_v128_and(pic, INK), full = wasm_v128_or(ink, FULL);
    const V bare = wasm_i32x4_eq(was, NONE), dark = wasm_i32x4_eq(ink, NONE), veil = wasm_i32x4_ne(wasm_v128_and(mine, wasm_i32x4_const_splat(VEIL)), NONE), reds = wasm_i32x4_ne(wasm_v128_and(mine, wasm_i32x4_const_splat(REDS)), NONE);
    V to = wasm_v128_bitselect(full, pic, wasm_i32x4_lt(light(was), light(ink)));
    if (wasm_v128_any_true(reds)) {
      const V red = wasm_u8x16_narrow_i16x8(wasm_u16x8_shr(wasm_i16x8_mul(wasm_u16x8_extend_low_u8x16(was), dims), 8), wasm_u16x8_shr(wasm_i16x8_mul(wasm_u16x8_extend_high_u8x16(was), dims), 8));
      to = wasm_v128_bitselect(wasm_v128_or(wasm_u8x16_max(ink, red), FULL), to, reds);
    }
    to = wasm_v128_bitselect(wasm_v128_andnot(full, dark), to, veil);
    to = wasm_v128_bitselect(wasm_v128_bitselect(pic, full, dark), to, bare);
    wasm_v128_store(picture + at, to);
  }
}
