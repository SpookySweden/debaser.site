/*
 * THE BLOCK SLID BY THE HAND (`cyclical/block-room.ts`, `slideFound`): everything that was found to be seen, each placed where it is now, on the picture where the map has nothing; of two on a cell the one that
 * comes up first has it. The same sums as the plain version there, in the same order, to the last bit: doubles from singles, never fused. Two at a time.
 * Made into `cyclical/block-kernel.ts` by Temp/block-kernel/build.sh.
 */
#include <wasm_simd128.h>
extern unsigned char __heap_base;
typedef int i32; typedef unsigned int u32;
enum { SIXTHS = 6, LISTS = 5 };
/** THE BLOCK SLID. Room for `each` things in a sixth, and `cells` of the picture. From `at()`: for each sixth X, Y, how it is drawn together, its rank, its colour, `each` of them (four bytes each); then every cell's rank; then the picture. */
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

/*
 * THE BLOCK TURNING (`block-turned.ts`; the plain way: `showMany` and `paintFound` in `block-room.ts`). An instance of its own, with a memory laid out by the page. First every thing of the boxes that may be seen is
 * looked at, and noted on the cells it comes to; then all that were noted are painted, of two on a cell the stronger, of two alike the first. The same sums in the same order, but in singles. As in the slide
 * nothing is asked that can not be guessed: a thing that is not seen is noted all the same, and the next is written over it.
 */
__attribute__((export_name("room"))) i32 roomFor(i32 bytes) {
  unsigned long need = (unsigned long)(&__heap_base + 16) + (unsigned long)bytes, have = __builtin_wasm_memory_size(0) * 65536ul;
  if (need > have && __builtin_wasm_memory_grow(0, (need - have + 65535) >> 16) == (unsigned long)-1) return 0;
  return (i32)(&__heap_base + 16);
}
enum { PACK = 9, FALLS = 1024 };
typedef struct { double c, s, at, open, thicker, cells, x0, y0, bw, bh, ws, light, middle, ox, eye, step, least, lucks, w, h, round, cb, sb, across; } Lens;
typedef struct { double oy, py, oz, pz, until, ox, px; i32 first, last; } Run;
/** The tables: the light behind the cut and before it, what is let in, and how far a thing of each luck shows behind and before. */
typedef struct { float behind[FALLS + 1], before[FALLS + 1], lets[FALLS + 1], back[256], fore[256]; } Tables;
#define V(v) wasm_f32x4_splat((float)(v))
#define PICK(mask, yes, no) wasm_v128_bitselect(yes, no, mask)
#define LOOK(table, at4) wasm_f32x4_make((table)[wasm_i32x4_extract_lane(at4, 0)], (table)[wasm_i32x4_extract_lane(at4, 1)], (table)[wasm_i32x4_extract_lane(at4, 2)], (table)[wasm_i32x4_extract_lane(at4, 3)])
/** Four things' four numbers from side by side to each kind by itself. */
#define TURN(from, k0, k1, k2, k3) \
  const v128_t k0##a = wasm_v128_load(from), k0##b = wasm_v128_load(from + PACK), k0##c = wasm_v128_load(from + PACK * 2), k0##d = wasm_v128_load(from + PACK * 3); \
  const v128_t k0##e = wasm_i32x4_shuffle(k0##a, k0##b, 0, 4, 1, 5), k0##f = wasm_i32x4_shuffle(k0##c, k0##d, 0, 4, 1, 5), k0##g = wasm_i32x4_shuffle(k0##a, k0##b, 2, 6, 3, 7), k0##h = wasm_i32x4_shuffle(k0##c, k0##d, 2, 6, 3, 7); \
  const v128_t k0 = wasm_i64x2_shuffle(k0##e, k0##f, 0, 2), k1 = wasm_i64x2_shuffle(k0##e, k0##f, 1, 3), k2 = wasm_i64x2_shuffle(k0##g, k0##h, 0, 2), k3 = wasm_i64x2_shuffle(k0##g, k0##h, 1, 3);
/**
 * Who comes to which cell, and how strongly; says how many (-1: more than there is room for, `most`). Four at a time, in singles: a thing at the very edge of its cell may come to the next one, one in some thousands.
 * What is chosen between two sums is chosen by mask, never asked.
 */
/** (`round`: known when it is made, so that who has not gone round pays nothing for it: one way each, below.) */
static inline __attribute__((always_inline)) i32 findIn(const i32 round, const Lens *L, const Tables *T, const Run *runs, i32 many, const float *pack, i32 *who, i32 *cell, float *force, i32 most) {
  const v128_t c = V(L->c), s = V(L->s), at = V(L->at), thicker = V(L->thicker), cells = V(L->cells), x0 = V(L->x0), y0 = V(L->y0), halfW = V(L->bw / 2), halfH = V(L->bh / 2), ws = V(L->ws), light = V(L->light), middle = V(L->middle), ox = V(L->ox), eye = V(L->eye), step = V(L->step), dim = V(L->least), lucks = V(L->lucks), W = V(L->w), H = V(L->h);
  const v128_t one = V(1), nought = V(0), all = V(FALLS), more = wasm_i32x4_splat(L->thicker > 0 ? -1 : 0), opened = wasm_i32x4_splat(L->open > 0 ? -1 : 0);
  const v128_t other = wasm_i32x4_splat(256), before = wasm_i32x4_splat(FALLS + 1), row = wasm_i32x4_splat((i32)L->w), order = wasm_i32x4_make(0, 1, 2, 3);
  const float width = (float)L->w;
  const v128_t cb = V(L->cb), sb = V(L->sb), across = V(L->across);
  i32 n = 0;
  for (i32 r = 0; r < many; r += 1) {
    const Run *R = runs + r;
    // (Lucks are whole numbers: under so much is under the next whole one.)
    const v128_t oy = V(R->oy), py = V(R->py), oz = V(R->oz), pz = V(R->pz), until = V(__builtin_ceil(R->until)), xo = V(R->ox), px = V(R->px);
    const float *p = pack + (long)R->first * PACK;
    for (i32 i = R->first; i < R->last; i += 4, p += PACK * 4) {
      // (Those past the last are worked out with it, and never seen.)
      const v128_t q = wasm_f32x4_make(p[8], p[PACK + 8], p[PACK * 2 + 8], p[PACK * 3 + 8]);
      const v128_t shows = wasm_v128_and(wasm_f32x4_lt(q, until), wasm_i32x4_lt(order, wasm_i32x4_splat(R->last - i)));
      if (!wasm_v128_any_true(shows)) break;
      if (n + 16 > most) return -1;
      TURN(p, x, y, z, mx)
      TURN(p + 4, my, mz, own, goes)
      const v128_t qy = wasm_f32x4_add(py, wasm_f32x4_sub(wasm_f32x4_add(y, wasm_f32x4_mul(at, my)), oy));
      v128_t qz = wasm_f32x4_add(pz, wasm_f32x4_sub(wasm_f32x4_add(z, wasm_f32x4_mul(at, mz)), oz)), aside = nought;
      if (round) {
        const v128_t qx = wasm_f32x4_add(px, wasm_f32x4_sub(wasm_f32x4_add(x, wasm_f32x4_mul(at, mx)), xo));
        aside = wasm_f32x4_add(wasm_f32x4_mul(qx, cb), wasm_f32x4_mul(qz, sb));
        qz = wasm_f32x4_sub(wasm_f32x4_mul(qz, cb), wasm_f32x4_mul(qx, sb));
      }
      const v128_t w = wasm_f32x4_sub(wasm_f32x4_mul(qz, c), wasm_f32x4_mul(qy, s)), off = wasm_f32x4_abs(w), behind = wasm_f32x4_gt(w, nought);
      const v128_t luckAt = wasm_i32x4_add(wasm_i32x4_trunc_sat_f32x4(q), wasm_v128_andnot(other, behind));
      const v128_t far = wasm_f32x4_add(own, LOOK(T->back, luckAt)), near = wasm_f32x4_lt(off, wasm_f32x4_add(PICK(wasm_f32x4_gt(far, goes), far, goes), thicker));
      const v128_t face = wasm_f32x4_add(own, thicker), end = wasm_f32x4_add(goes, thicker), past = wasm_f32x4_sub(off, own), beyond = wasm_f32x4_gt(past, nought);
      v128_t strong = PICK(wasm_f32x4_le(off, face), one, PICK(wasm_f32x4_ge(off, end), nought, wasm_f32x4_div(wasm_f32x4_sub(end, off), wasm_f32x4_sub(end, face))));
      const v128_t in = wasm_f32x4_mul(past, step), slot = wasm_i32x4_trunc_sat_f32x4(PICK(wasm_f32x4_lt(in, all), wasm_v128_and(in, beyond), all));
      const v128_t rests = LOOK(T->lets, slot);
      strong = PICK(wasm_v128_and(more, beyond), wasm_f32x4_mul(strong, rests), strong);
      const v128_t out = wasm_v128_and(wasm_v128_and(opened, beyond), wasm_f32x4_gt(off, face)), on = wasm_v128_and(wasm_f32x4_mul(wasm_f32x4_sub(off, face), step), out);
      const v128_t fade = wasm_i32x4_add(wasm_i32x4_trunc_sat_f32x4(PICK(wasm_f32x4_lt(on, all), on, all)), wasm_v128_andnot(before, behind));
      const v128_t lit0 = wasm_f32x4_mul(light, LOOK(T->behind, fade)), lit = PICK(wasm_f32x4_lt(rests, lit0), rests, lit0);
      strong = PICK(wasm_v128_and(out, wasm_f32x4_gt(lit, strong)), lit, strong);
      const v128_t unseen = wasm_v128_or(wasm_f32x4_le(strong, dim), wasm_v128_and(wasm_f32x4_lt(strong, one), wasm_f32x4_ge(q, wasm_f32x4_mul(strong, lucks))));
      v128_t seen = wasm_v128_andnot(wasm_v128_and(shows, near), unseen);
      if (!wasm_v128_any_true(seen)) continue;
      const v128_t fy0 = wasm_f32x4_add(middle, wasm_f32x4_mul(wasm_f32x4_add(wasm_f32x4_mul(qy, c), wasm_f32x4_mul(qz, s)), cells)), fx0 = round ? wasm_f32x4_add(across, wasm_f32x4_mul(aside, cells)) : wasm_f32x4_sub(wasm_f32x4_mul(wasm_f32x4_add(x, wasm_f32x4_mul(at, mx)), cells), ox);
      const v128_t pp = wasm_f32x4_div(one, wasm_f32x4_add(one, wasm_f32x4_div(PICK(behind, past, wasm_f32x4_neg(past)), eye)));
      const v128_t fy = wasm_f32x4_add(PICK(beyond, wasm_f32x4_add(wasm_f32x4_mul(wasm_f32x4_sub(fy0, halfH), pp), halfH), fy0), y0), wide = PICK(beyond, wasm_f32x4_mul(ws, pp), ws);
      v128_t fx = wasm_f32x4_add(PICK(beyond, wasm_f32x4_add(wasm_f32x4_mul(wasm_f32x4_sub(fx0, halfW), pp), halfW), fx0), x0);
      if (!round) fx = wasm_f32x4_sub(fx, wasm_f32x4_mul(wasm_f32x4_floor(wasm_f32x4_div(fx, wide)), wide));
      seen = wasm_v128_and(seen, wasm_v128_and(wasm_f32x4_ge(fy, nought), wasm_f32x4_lt(fy, H)));
      if (round) {
        const v128_t cellAt = wasm_i32x4_add(wasm_i32x4_mul(wasm_i32x4_trunc_sat_f32x4(fy), row), wasm_i32x4_trunc_sat_f32x4(fx));
        const i32 its = wasm_i32x4_bitmask(wasm_v128_and(seen, wasm_v128_and(wasm_f32x4_ge(fx, nought), wasm_f32x4_lt(fx, W))));
#define ONCE(k) who[n] = i + k; cell[n] = wasm_i32x4_extract_lane(cellAt, k); wasm_v128_store32_lane(force + n, strong, k); n += (its >> k) & 1;
        ONCE(0) ONCE(1) ONCE(2) ONCE(3)
        continue;
      }
      const v128_t second = wasm_f32x4_add(fx, wide), rows = wasm_i32x4_mul(wasm_i32x4_trunc_sat_f32x4(fy), row);
      const v128_t at1 = wasm_i32x4_add(rows, wasm_i32x4_trunc_sat_f32x4(fx)), at2 = wasm_i32x4_add(rows, wasm_i32x4_trunc_sat_f32x4(second));
      const v128_t in1 = wasm_v128_and(seen, wasm_f32x4_lt(fx, W)), in2 = wasm_v128_and(seen, wasm_f32x4_lt(second, W)), third = wasm_v128_and(in2, wasm_f32x4_lt(wasm_f32x4_add(second, wide), W));
      const i32 its1 = wasm_i32x4_bitmask(in1), its2 = wasm_i32x4_bitmask(in2), its3 = wasm_i32x4_bitmask(third);
#define NOTE(k) { \
        who[n] = i + k; cell[n] = wasm_i32x4_extract_lane(at1, k); wasm_v128_store32_lane(force + n, strong, k); n += (its1 >> k) & 1; \
        who[n] = i + k; cell[n] = wasm_i32x4_extract_lane(at2, k); wasm_v128_store32_lane(force + n, strong, k); n += (its2 >> k) & 1; \
        /* (More than twice across the window: only where it is far wider than the universe.) */ \
        if (__builtin_expect((its3 >> k) & 1, 0)) for (float fx3 = wasm_f32x4_extract_lane(second, k) + wasm_f32x4_extract_lane(wide, k); fx3 < width; fx3 += wasm_f32x4_extract_lane(wide, k)) { \
          if (n + 16 > most) return -1; \
          who[n] = i + k; cell[n] = wasm_i32x4_extract_lane(rows, k) + (i32)fx3; wasm_v128_store32_lane(force + n, strong, k); n += 1; \
        } }
      NOTE(0) NOTE(1) NOTE(2) NOTE(3)
    }
  }
  return n;
}
__attribute__((export_name("find"))) i32 find(const Lens *L, const Tables *T, const Run *runs, i32 many, const float *pack, i32 *who, i32 *cell, float *force, i32 most) {
  return L->round != 0 ? findIn(1, L, T, runs, many, pack, who, cell, force, most) : findIn(0, L, T, runs, many, pack, who, cell, force, most);
}
/** All that were noted, painted. `tint`: of grains, whose strength goes by it (`strong`), times `by`; none: a galaxy is as strong as it was found. */
__attribute__((export_name("paint"))) void paint(i32 n, const i32 *who, const i32 *cell, const float *force, const u32 *inks, const unsigned char *tint, const double *strong, double by, u32 floor, float *best, u32 *room) {
  const double r = floor & 255, g = (floor >> 8) & 255, b = (floor >> 16) & 255;
  for (i32 k = 0; k < n; k += 1) {
    const i32 i = who[k], at = cell[k];
    const float is = tint ? (float)((double)force[k] * by * strong[tint[i]]) : force[k], had = best[at];
    const u32 v = inks[i], stands = room[at];
    const double f = is;
    const u32 mixed = 0xff000000u | ((u32)(i32)(b + ((double)((v >> 16) & 255) - b) * f + 0.5) << 16) | ((u32)(i32)(g + ((double)((v >> 8) & 255) - g) * f + 0.5) << 8) | (u32)(i32)(r + ((double)(v & 255) - r) * f + 0.5);
    const i32 takes = is > had;
    best[at] = takes ? is : had;
    room[at] = takes ? (is >= 1 ? v : mixed) : stands;
  }
}
