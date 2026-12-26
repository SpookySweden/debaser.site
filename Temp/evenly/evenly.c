/* The clouds laid evenly over the picture (`app/lib/backdrops/starfieldplus/nebula/evenly.ts` says what and why, and does the same sums where there is no kernel). Whole numbers only: the same cells, bit for bit.
 * Built by `Temp/evenly/build.sh`; held against the plain way by `Temp/check-omega-evenly.cjs`. */
#include <wasm_simd128.h>
typedef unsigned char u8; typedef unsigned int u32; typedef short i16;
#define MOST 4096
#define PAD 16
#define VEIL 0x01000000
#define REDS 0x02000000
extern u8 __heap_base;
static u32 end;
__attribute__((export_name("room"))) u32 room(u32 bytes) {
  if (end == 0) end = ((u32)&__heap_base + 15) & ~15u;
  const u32 at = end, to = (at + bytes + 15) & ~15u, have = (u32)__builtin_wasm_memory_size(0) << 16;
  if (to > have && __builtin_wasm_memory_grow(0, (to - have + 65535) >> 16) == (unsigned long)-1) return 0;
  end = to;
  return at;
}
static i16 R[MOST + 2 * PAD], G[MOST + 2 * PAD], B[MOST + 2 * PAD], V[MOST + 2 * PAD], Q[MOST + 2 * PAD];
static int any(const u32 *line, int w) {
  int x = 0;
  for (; x + 4 <= w; x += 4) if (wasm_v128_any_true(wasm_v128_load(line + x))) return 1;
  for (; x < w; x += 1) if (line[x]) return 1;
  return 0;
}
/* The rows something stands in: the first and the last, as last << 16 | first; -1: none. `has`: each row's own word. */
__attribute__((export_name("rows"))) int rows(const u32 *sheet, u8 *has, int w, int h) {
  int first = -1, last = 0;
  for (int y = 0; y < h; y += 1) if ((has[y] = (u8)any(sheet + y * w, w))) { if (first < 0) first = y; last = y; }
  return first < 0 ? -1 : last << 16 | first;
}
/* One row of dust into the columns' counts, or out of them. */
static void dust(const u32 *line, int w, int by) {
  const v128_t veil = wasm_i32x4_splat(VEIL), marks = wasm_i32x4_splat(VEIL | REDS), reds = wasm_i32x4_splat(REDS), b = wasm_i16x8_splat((i16)by);
  int x = 0;
  for (; x + 8 <= w; x += 8) {
    const v128_t p = wasm_v128_load(line + x), q = wasm_v128_load(line + x + 4);
    if (!wasm_v128_any_true(wasm_v128_or(p, q))) continue;
    const v128_t v = wasm_i16x8_narrow_i32x4(wasm_i32x4_eq(wasm_v128_and(p, veil), veil), wasm_i32x4_eq(wasm_v128_and(q, veil), veil));
    const v128_t r = wasm_i16x8_narrow_i32x4(wasm_i32x4_eq(wasm_v128_and(p, marks), reds), wasm_i32x4_eq(wasm_v128_and(q, marks), reds));
    wasm_v128_store(V + PAD + x, wasm_i16x8_add(wasm_v128_load(V + PAD + x), wasm_v128_and(v, b)));
    wasm_v128_store(Q + PAD + x, wasm_i16x8_add(wasm_v128_load(Q + PAD + x), wasm_v128_and(r, b)));
  }
  for (; x < w; x += 1) { if (line[x] & VEIL) V[PAD + x] += by; else if (line[x] & REDS) Q[PAD + x] += by; }
}
static v128_t eight(const u32 *line, int x, int by) {
  const v128_t low = wasm_i32x4_splat(255);
  return wasm_i16x8_narrow_i32x4(wasm_v128_and(wasm_u32x4_shr(wasm_v128_load(line + x), by), low), wasm_v128_and(wasm_u32x4_shr(wasm_v128_load(line + x + 4), by), low));
}
static void light(const u32 *up, const u32 *row, const u32 *down, int w) {
  int x = 0;
  for (; x + 8 <= w; x += 8) {
    wasm_v128_store(R + PAD + x, wasm_i16x8_add(wasm_i16x8_add(eight(up, x, 0), eight(row, x, 0)), eight(down, x, 0)));
    wasm_v128_store(G + PAD + x, wasm_i16x8_add(wasm_i16x8_add(eight(up, x, 8), eight(row, x, 8)), eight(down, x, 8)));
    wasm_v128_store(B + PAD + x, wasm_i16x8_add(wasm_i16x8_add(eight(up, x, 16), eight(row, x, 16)), eight(down, x, 16)));
  }
  for (; x < w; x += 1) {
    R[PAD + x] = (up[x] & 255) + (row[x] & 255) + (down[x] & 255);
    G[PAD + x] = (up[x] >> 8 & 255) + (row[x] >> 8 & 255) + (down[x] >> 8 & 255);
    B[PAD + x] = (up[x] >> 16 & 255) + (row[x] >> 16 & 255) + (down[x] >> 16 & 255);
  }
}
static void edges(i16 *c, int w) { for (int k = 1; k <= 3; k += 1) { c[PAD - k] = c[PAD]; c[PAD + w - 1 + k] = c[PAD + w - 1]; } }
#define AT(c, k) wasm_v128_load((c) + PAD + x + (k))
#define ADD wasm_i16x8_add
#define THREE(c) ADD(ADD(AT(c, -1), AT(c, 0)), AT(c, 1))
#define SEVEN(c) ADD(ADD(ADD(AT(c, -3), AT(c, -2)), ADD(AT(c, -1), AT(c, 0))), ADD(ADD(AT(c, 1), AT(c, 2)), AT(c, 3)))
#define S(n) wasm_i32x4_splat(n)
#define MUL wasm_i32x4_mul
#define PLUS wasm_i32x4_add
static inline v128_t pick(v128_t yes, v128_t no, v128_t when) { return wasm_v128_bitselect(yes, no, when); }
/* Four cells. */
static inline v128_t four(v128_t seen, v128_t mine, v128_t sr, v128_t sg, v128_t sb, v128_t veil, v128_t reds, v128_t some, int part, u32 page) {
  const v128_t low = S(255), none = S(0), bare = wasm_i32x4_eq(seen, none), was = wasm_v128_and(pick(S(page), seen, bare), S(0xffffff));
  const v128_t open = wasm_i32x4_sub(S(12544), wasm_i32x4_shl(veil, 8));
  const v128_t half = S(32768), ninth = S(7282), sum[3] = {sr, sg, sb};
  static const int red[3] = {23, 74, 110}, through[3] = {232, 182, 146};
  const v128_t ink = wasm_v128_and(mine, S(0xffffff)), empty = wasm_i32x4_eq(wasm_v128_and(seen, S(0xffffff)), none), dark = wasm_i32x4_eq(ink, none);
  const v128_t hides = wasm_i32x4_ne(wasm_v128_and(mine, S(VEIL)), none), reddens = wasm_i32x4_ne(wasm_v128_and(mine, S(REDS)), none);
  v128_t inks = none, wases = none, out = none, c[3], i[3];
  for (int k = 0; k < 3; k += 1) { c[k] = wasm_v128_and(wasm_u32x4_shr(was, 8 * k), low); i[k] = wasm_v128_and(wasm_u32x4_shr(ink, 8 * k), low); inks = PLUS(inks, i[k]); wases = PLUS(wases, c[k]); }
  const v128_t paler = wasm_i32x4_lt(wases, inks), over = wasm_v128_or(wasm_v128_or(empty, hides), wasm_v128_and(paler, wasm_v128_not(reddens)));
  for (int k = 0; k < 3; k += 1) {
    const v128_t t = wasm_i32x4_shr(MUL(wasm_i32x4_sub(open, MUL(reds, S(red[k]))), S(5349)), 10), ground = S(page >> (8 * k) & 255);
    v128_t v = wasm_i32x4_min(low, wasm_i32x4_shr(PLUS(PLUS(MUL(c[k], t), MUL(sum[k], ninth)), half), 16));
    if (part < 256) {
      /* As `putSheet` has the cell. */
      const v128_t laid = pick(ground, i[k], dark), dust_ = wasm_i32x4_max(i[k], wasm_i32x4_shr(MUL(c[k], S(through[k])), 8));
      const v128_t dot = pick(laid, pick(dust_, c[k], reddens), over);
      v = wasm_i32x4_shr(PLUS(PLUS(MUL(dot, S(256 - part)), MUL(v, S(part))), S(128)), 8);
    }
    out = wasm_v128_or(out, wasm_i32x4_shl(wasm_i32x4_max(v, ground), 8 * k));
  }
  out = wasm_v128_andnot(wasm_v128_or(out, S((int)0xff000000)), wasm_i32x4_eq(out, S(page)));
  return pick(out, seen, some);
}
__attribute__((export_name("evenly"))) void evenly(u32 *picture, const u32 *sheet, const u8 *has, u8 *gone, int across, int w, int h, int y0, int y1, int part, u32 page) {
  for (int x = 0; x < w + 2 * PAD; x += 1) V[x] = Q[x] = 0;
  /* (The seven rows about the one before the first; past an edge its last row stands for those that are not there.) */
  #define ROW(y) ((y) < 0 ? 0 : (y) >= h ? h - 1 : (y))
  for (int k = -4; k <= 2; k += 1) if (has[ROW(y0 + k)]) dust(sheet + ROW(y0 + k) * w, w, 1);
  for (int y = y0; y <= y1; y += 1) {
    const int in = ROW(y + 3), out = ROW(y - 4), up = ROW(y - 1), down = ROW(y + 1);
    if (in != out) { if (has[in]) dust(sheet + in * w, w, 1); if (has[out]) dust(sheet + out * w, w, -1); }
    int some = 0;
    for (int k = -3; k <= 3; k += 1) some |= has[ROW(y + k)];
    if (!some) continue;
    light(sheet + up * w, sheet + y * w, sheet + down * w, w);
    edges(R, w); edges(G, w); edges(B, w); edges(V, w); edges(Q, w);
    for (int x = 0; x < w; x += 8) {
      const v128_t r = THREE(R), g = THREE(G), b = THREE(B), v = SEVEN(V), q = SEVEN(Q), all = wasm_v128_or(wasm_v128_or(wasm_v128_or(r, g), b), wasm_v128_or(v, q));
      if (!wasm_v128_any_true(all)) continue;
      const v128_t zero = S(0), is = wasm_i16x8_ne(all, zero);
      u32 *to = picture + y * w + x; const u32 *from = sheet + y * w + x;
      u32 p8[8] = {0}, s8[8] = {0};
      const int n = w - x < 8 ? w - x : 8;
      if (n < 8) { for (int k = 0; k < n; k += 1) { p8[k] = to[k]; s8[k] = from[k]; } to = p8; from = s8; }
      const v128_t s0 = wasm_v128_load(from), s1 = wasm_v128_load(from + 4);
      if (gone) {
        u8 *at = gone + (y >> 2) * across + (x >> 2);
        at[0] += __builtin_popcount(wasm_i32x4_bitmask(wasm_i32x4_shl(s0, 7)));
        if (n > 4) at[1] += __builtin_popcount(wasm_i32x4_bitmask(wasm_i32x4_shl(s1, 7)));
      }
      #define LO wasm_u32x4_extend_low_u16x8
      #define HI wasm_u32x4_extend_high_u16x8
      wasm_v128_store(to, four(wasm_v128_load(to), s0, LO(r), LO(g), LO(b), LO(v), LO(q), wasm_i32x4_extend_low_i16x8(is), part, page));
      wasm_v128_store(to + 4, four(wasm_v128_load(to + 4), s1, HI(r), HI(g), HI(b), HI(v), HI(q), wasm_i32x4_extend_high_i16x8(is), part, page));
      if (n < 8) for (int k = 0; k < n; k += 1) picture[y * w + x + k] = p8[k];
    }
  }
}
