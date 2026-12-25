/*
 * THE AFTERGLOW (`layPacked` in starfieldplus/draw-glow.ts), four cells at a time: whole numbers only, so the same cells in every browser. Our own few sums, no library.
 * The table of fades there is a straight line rounded down: floor(v * fade + c). Here in 30 bits after the point, in two halves; `packed.ts` tries all 1,024 before it lets this draw.
 */
#include <wasm_simd128.h>
typedef unsigned int u32;
extern unsigned char __heap_base;
static u32 at, room;
/** Room for so many cells three times over: the picture, and the two kept. Where it is; 0: none to be had. */
__attribute__((export_name("make"))) u32 make(u32 cells) {
  at = ((u32)&__heap_base + 15) & ~15u;
  room = (cells + 3) & ~3u;
  u32 end = at + room * 12, has = __builtin_wasm_memory_size(0) << 16;
  if (end > has && __builtin_wasm_memory_grow(0, (end - has + 65535) >> 16) == (unsigned long)-1) return 0;
  return at;
}
#define S(v) wasm_i32x4_splat(v)
#define AND(a, b) wasm_v128_and(a, b)
#define OR(a, b) wasm_v128_or(a, b)
#define SHR(a, n) wasm_u32x4_shr(a, n)
#define SHL(a, n) wasm_i32x4_shl(a, n)
#define MAX(a, b) wasm_i32x4_max(a, b)
#define GT(a, b) wasm_i32x4_gt(a, b)
/** `fh`, `fl`: the fade's two halves of 15 bits; `ch`, `cl`: the same of what is added. Whether any cell of the picture was changed. */
__attribute__((export_name("lay"))) int lay(u32 from, u32 into, int fh, int fl, int ch, int cl, int ground) {
  v128_t *px = (v128_t *)at, *was = (v128_t *)from, *out = (v128_t *)into, changed = S(0);
  const v128_t zero = S(0), low = S(255), ten = S(1023), one = S(0x10000), two = S(2), FH = S(fh), FL = S(fl | cl << 16), CH = S(ch), full = S((int)0xff000000);
  const v128_t gr = S((ground & 255) << 2), gg = S((ground >> 8 & 255) << 2), gb = S((ground >> 16 & 255) << 2);
#define FADED(v) MAX(zero, wasm_i32x4_shr(wasm_i32x4_add(wasm_i32x4_add(wasm_i32x4_dot_i16x8(v, FH), CH), wasm_i32x4_shr(wasm_i32x4_dot_i16x8(OR(v, one), FL), 15)), 15))
  for (u32 n = room >> 2; n > 0; n -= 1, px += 1, was += 1, out += 1) {
    const v128_t now = *px, kept = *was;
    const v128_t nr = SHL(AND(now, low), 2), ng = SHL(AND(SHR(now, 8), low), 2), nb = SHL(AND(SHR(now, 16), low), 2);
    if (!wasm_v128_any_true(kept)) {
      *out = OR(nr, OR(SHL(ng, 10), SHL(nb, 20)));
      continue;
    }
    const v128_t kr = AND(kept, ten), kg = AND(SHR(kept, 10), ten), kb = SHR(kept, 20);
    /* (Tried and thrown away: past these four at once where nothing kept is brighter than the picture. A fifth slower at a galaxy's heart: no telling beforehand which.) */
    const v128_t fr = FADED(kr), fg = FADED(kg), fb = FADED(kb);
    v128_t r = MAX(fr, nr), g = MAX(fg, ng), b = MAX(fb, nb);
    const v128_t bare = wasm_i32x4_eq(now, zero);
    /* (An empty cell with next to nothing left on it is empty again.) */
    const v128_t gone = wasm_v128_andnot(bare, GT(MAX(r, MAX(g, b)), S(1)));
    *out = wasm_v128_andnot(OR(r, OR(SHL(g, 10), SHL(b, 20))), gone);
    /* A lit cell changes where the glow is brighter; an empty one where it is brighter than the page. */
    const v128_t br = AND(bare, gr), bg = AND(bare, gg), bb = AND(bare, gb);
    const v128_t more = OR(GT(fr, MAX(nr, br)), OR(GT(fg, MAX(ng, bg)), GT(fb, MAX(nb, bb))));
    const v128_t here = wasm_v128_andnot(more, gone);
    r = SHR(wasm_i32x4_add(MAX(r, br), two), 2), g = SHR(wasm_i32x4_add(MAX(g, bg), two), 2), b = SHR(wasm_i32x4_add(MAX(b, bb), two), 2);
    *px = wasm_v128_bitselect(OR(full, OR(r, OR(SHL(g, 8), SHL(b, 16)))), now, here);
    changed = OR(changed, here);
  }
  return wasm_v128_any_true(changed);
}
