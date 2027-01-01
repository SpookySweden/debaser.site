/*
 * THE TWINS of the web's specks (`cyclical/twins.ts`): which of the older set's specks each of the newer set's is. The same squares looked at in the same order, the same nearest, the same count of what was looked at as the plain version (`threads-hand.ts`),
 * for two sets on one grid: every place is a whole number, so every distance is one too. Eight at a time. Made into `cyclical/twins-kernel.ts` by Temp/map-at-rest/build.sh.
 */
#include <wasm_simd128.h>
extern unsigned char __heap_base;
typedef short i16; typedef unsigned char u8; typedef int i32; typedef unsigned int u32;
#define DYES 10
/** An ink is its dye times this, and its step. */
#define TONES 6
/** What is taken lies so far off that it is never the nearest. */
#define GONE -20000
/** The lists, one after the other: the newer's x, y, ink and twin; the older's x, y, ink and whether it is taken; the same by square (place, and which it is); where each square begins. */
static i16 *nx, *ny, *wx, *wy, *bx, *by; static u8 *nd, *wd, *taken; static i32 *pair, *at, *order, *start, *fill;
static i32 N, M, wide, tall, G, gw, gh, left, spent;
/** Room for `n` newer and `m` older on a grid of `w` by `h`, where the squares are never under `least` wide: where the lists begin (0: none to be had). */
__attribute__((export_name("make"))) i32 make(i32 n, i32 m, i32 w, i32 h, i32 least) {
  const u32 a = (n + 31) & ~15, b = (m + 31) & ~15, squares = (((w + least - 1) / least) * ((h + least - 1) / least) * DYES + 31) & ~15;
  u32 p = ((u32)&__heap_base + 31) & ~15u; const u32 from = p, need = p + a * 9 + b * 18 + squares * 8, have = __builtin_wasm_memory_size(0) * 65536u;
  if (need > have && __builtin_wasm_memory_grow(0, (need - have + 65535) >> 16) == (unsigned long)-1) return 0;
  N = n; M = m; wide = w; tall = h; left = n;
#define TAKE(list, type, many) list = (type *)p; p += (many) * sizeof(type);
  TAKE(nx, i16, a) TAKE(ny, i16, a) TAKE(nd, u8, a) TAKE(wx, i16, b) TAKE(wy, i16, b) TAKE(wd, u8, b) TAKE(taken, u8, b) TAKE(pair, i32, a)
  TAKE(at, i32, b) TAKE(order, i32, b) TAKE(bx, i16, b) TAKE(by, i16, b) TAKE(start, i32, squares) TAKE(fill, i32, squares)
  for (i32 i = 0; i < n; i += 1) pair[i] = -1;
  __builtin_memset(taken, 0, b);
  return (i32)from;
}
/** The older still free, put in squares of `g`, by dye. */
__attribute__((export_name("squares"))) void squares(i32 g) {
  G = g; gw = (wide + g - 1) / g; gh = (tall + g - 1) / g;
  const i32 all = gw * gh * DYES;
  __builtin_memset(start, 0, (all + 1) * 4);
  // (The specks come row by row: the row of squares is asked only when it goes on.)
  for (i32 j = 0; j < M; j += 1) {
    if (taken[j]) continue;
    const i32 c = (wd[j] / TONES * gh + (u32)wy[j] / (u32)g) * gw + (u32)wx[j] / (u32)g;
    at[j] = c; start[c + 1] += 1;
  }
  for (i32 c = 0; c < all; c += 1) { start[c + 1] += start[c]; fill[c] = start[c]; }
  for (i32 j = 0; j < M; j += 1) {
    if (taken[j]) continue;
    const i32 q = fill[at[j]]++;
    order[q] = j; bx[q] = wx[j]; by[q] = wy[j];
  }
  // (Eight are read at a time: what lies past the last is none of them.)
  const i32 end = start[all];
  for (i32 q = end; q < end + 8; q += 1) { bx[q] = GONE; by[q] = 0; }
}
/** The row, the column, and its place in reading the nine row by row: its own square first. */
static const signed char OX[9] = {0, -1, 0, 1, -1, 1, -1, 0, 1}, OY[9] = {0, -1, -1, -1, 0, 0, 1, 1, 1}, TURN[9] = {4, 0, 1, 2, 3, 5, 6, 7, 8};
/** Twins for the newer from `i` on, until `bite` is gone (`spent` of it is already): the one it got to. */
__attribute__((export_name("find"))) i32 find(i32 i, double bite, i32 gone) {
  const v128_t Wide = wasm_i16x8_splat((i16)wide), Tall = wasm_i16x8_splat((i16)tall), step = wasm_i32x4_const(0, 1, 2, 3), most = wasm_i32x4_const_splat(0x7fff);
  for (; i < N && gone < bite; i += 1) {
    if (pair[i] >= 0) continue;
    const i32 X = nx[i], Y = ny[i];
    i32 gx = (u32)X / (u32)G, gy = (u32)Y / (u32)G;
    // (Twice the nearest there could be in the squares to each side: the last one's edge is half a cell in.)
    i32 right = (gx + 1) * G * 2, foot = (gy + 1) * G * 2;
    if (right > wide * 2 - 1) right = wide * 2 - 1;
    if (foot > tall * 2 - 1) foot = tall * 2 - 1;
    right -= X * 2; foot -= Y * 2;
    if (right < 0) right = 0;
    if (foot < 0) foot = 0;
    const i32 toX[3] = {(X - gx * G) * 2, 0, right}, toY[3] = {(Y - gy * G) * 2, 0, foot};
    // (How near, then which square, then which of it: the least of all is the one.)
    i32 best = (G * G + 1) << 16, hit = -1, looked = 9;
    const v128_t XX = wasm_i16x8_splat((i16)X), YY = wasm_i16x8_splat((i16)Y);
    const i32 base = nd[i] / TONES * gh;
    for (i32 k = 0; k < 9; k += 1) {
      const i32 ex = toX[OX[k] + 1], ey = toY[OY[k] + 1];
      if (ex * ex + ey * ey > (best >> 16) * 4) continue;
      i32 x = gx + OX[k], y = gy + OY[k];
      if (x < 0) x += gw; else if (x >= gw) x -= gw;
      if (y < 0) y += gh; else if (y >= gh) y -= gh;
      const i32 c = (base + y) * gw + x, from = start[c], many = start[c + 1] - from;
      if (many == 0) continue;
      looked += many;
      const i32 turn = TURN[k] << 12;
      i32 least = 0x7fffffff;
      const i16 *px = bx + from, *py = by + from;
      if (many < 4) {
        for (i32 q = 0; q < many; q += 1) {
          i32 dx = X - px[q], dy = Y - py[q];
          if (dx < 0) dx = -dx;
          if (dy < 0) dy = -dy;
          if (wide - dx < dx) dx = wide - dx;
          if (tall - dy < dy) dy = tall - dy;
          i32 d = dx * dx + dy * dy;
          if (d > 0x7fff) d = 0x7fff;
          const i32 key = d << 16 | turn | q;
          if (key < least) least = key;
        }
      } else {
        v128_t low = wasm_i32x4_const_splat(0x7fffffff), place = wasm_i32x4_add(wasm_i32x4_splat(turn), step);
        const v128_t over = wasm_i32x4_splat(turn + many), four = wasm_i32x4_const_splat(4);
        for (i32 q = 0; q < many; q += 8) {
          v128_t dx = wasm_i16x8_abs(wasm_i16x8_sub(XX, wasm_v128_load(px + q))), dy = wasm_i16x8_abs(wasm_i16x8_sub(YY, wasm_v128_load(py + q)));
          dx = wasm_i16x8_min(dx, wasm_i16x8_sub(Wide, dx)); dy = wasm_i16x8_min(dy, wasm_i16x8_sub(Tall, dy));
          const v128_t a = wasm_i16x8_shuffle(dx, dy, 0, 8, 1, 9, 2, 10, 3, 11), b = wasm_i16x8_shuffle(dx, dy, 4, 12, 5, 13, 6, 14, 7, 15);
#define FOUR(v) { v128_t key = wasm_v128_or(wasm_i32x4_shl(wasm_i32x4_min(wasm_i32x4_dot_i16x8(v, v), most), 16), place); \
            key = wasm_v128_bitselect(key, low, wasm_i32x4_lt(place, over)); low = wasm_i32x4_min(low, key); place = wasm_i32x4_add(place, four); }
          FOUR(a) FOUR(b)
        }
        low = wasm_i32x4_min(low, wasm_i32x4_shuffle(low, low, 2, 3, 0, 1));
        low = wasm_i32x4_min(low, wasm_i32x4_shuffle(low, low, 1, 0, 3, 2));
        least = wasm_i32x4_extract_lane(low, 0);
      }
      if (least < best) { best = least; hit = from + (least & 0xfff); }
    }
    gone += looked;
    if (hit < 0) continue;
    const i32 j = order[hit];
    pair[i] = j; taken[j] = 1; bx[hit] = GONE; left -= 1;
  }
  spent = gone;
  return i;
}
/** How much of the bite the last call had gone, and how many have no twin yet. */
__attribute__((export_name("bitten"))) i32 bitten(void) { return spent; }
__attribute__((export_name("left"))) i32 still(void) { return left; }
