/*
 * A PICTURE KEPT IN DEPTHS, LAID (starfieldplus/nebula/kept.ts: `layDepth`, `stackRun`, `layBetween`), two and four cells at a time: the same sums in the same order, so the same cells to the last one as `kept.ts`
 * works out where there is no kernel. And soft gas looked through (starfieldplus/nebula/air.ts: `mixedAir`, `walk`, `layAir`), likewise. Whole numbers and + - x / and roots only.
 * Built by Temp/nebula-near/build-laying.sh into starfieldplus/nebula/laying-kernel.ts; read by starfieldplus/nebula/laying.ts.
 */
#include <wasm_simd128.h>
typedef double f64; typedef float f32; typedef unsigned u32; typedef unsigned short u16; typedef unsigned char u8; typedef signed char i8; typedef short i16; typedef unsigned long long u64; typedef v128_t V;
#define EX(n) __attribute__((export_name(#n)))
extern unsigned char __heap_base; static u32 top = 0;
EX(room) void *room(u32 b) { if (!top) top = ((u32)&__heap_base + 15) & ~15u; u32 at = top; top += (b + 15) & ~15u; u32 have = __builtin_wasm_memory_size(0) << 16; if (top > have && __builtin_wasm_memory_grow(0, (top - have + 65535) >> 16) == (u32)-1) return 0; return (void *)at; }

/* what is told once: which cell is which (`WHICH`), how far aside each reads, between two tones (`BAYER`), and the tones there are */
static u8 WHICH[4096], BAYER[16]; static i8 ASIDE_X[4096], ASIDE_Y[4096];
EX(which) u8 *which(void) { return WHICH; }
EX(asideX) i8 *asideX(void) { return ASIDE_X; }
EX(asideY) i8 *asideY(void) { return ASIDE_Y; }
EX(bayer) u8 *bayer(void) { return BAYER; }
#define TONES 16
static f64 LIFTS[(TONES + 1) * 256]; static u16 LEVELS[65536]; static u8 levelled[256];
EX(begin) void begin(void) { for (int n = 0; n < (TONES + 1) * 256; n++) LIFTS[n] = (f64)((n >> 8) * 255) / (f64)(TONES * ((n & 255) > 1 ? n & 255 : 1)); }
static void levelsOf(int how) {
  levelled[how] = 1; f64 clear = how / 255.0;
  for (int t = 0; t < 256; t++) {
    f64 tone = (t * (f64)TONES) / 255; int under = (int)tone; f64 x = ((tone - under - clear / 2) / (1 - clear)) * 255; int cut = !(x > 0) ? 0 : x >= 255 ? 255 : (int)__builtin_ceil(x);
    LEVELS[(how << 8) + t] = (u16)((under << 8) | cut);
  }
}

/* what a depth says: the eye, how far that is from where it was looked at, its frame */
static f64 F[40];
enum { CX, CY, CZ, FX, FY, FZ, RX, RY, RZ, UX, UY, UZ, FOCAL, DX, DY, DZ, NX, NY, NZ, TRX, TRY, TRZ, TUX, TUY, TUZ, PLANE, LEFT, LOW, WIDE, HIGH };
EX(says) f64 *says(void) { return F; }
#define RUN 16
#define BAND 8
#define FINE 65536
#define BY 0.08
#define ASIDE 0.6
static int tw, th, kw, kh, full; static const f32 *near_; static const u32 *dots; static const u8 *hows; static u32 *stack; static u8 *clears; static int W;

static inline f64 nearAt(f64 u, f64 v) {
  f64 x = (u / tw) * (kw - 1), y = (v / th) * (kh - 1);
  x = x < 0 ? 0 : x > kw - 1.001 ? kw - 1.001 : x; y = y < 0 ? 0 : y > kh - 1.001 ? kh - 1.001 : y;
  int i = (int)x, j = (int)y; f64 f = x - i; const f32 *n = near_ + j * kw + i;
  f64 a = n[0], b = n[1], c = n[kw], d = n[kw + 1], t = a + (b - a) * f;
  return t + (c + (d - c) * f - t) * (y - j);
}
/* where a cell reads the tile (`placed`, for one that stands before you) */
static f64 putX, putY;
static int placed(f64 a, f64 b) {
  f64 Dx = F[DX], Dy = F[DY], Dz = F[DZ], focal = F[FOCAL];
  f64 dx = F[FX] * focal + F[RX] * a + F[UX] * b, dy = F[FY] * focal + F[RY] * a + F[UY] * b, dz = F[FZ] * focal + F[RZ] * a + F[UZ] * b;
  f64 still = Dx * Dx + Dy * Dy + Dz * Dz, along = dx * F[NX] + dy * F[NY] + dz * F[NZ], gone = Dx * F[NX] + Dy * F[NY] + Dz * F[NZ], far = F[PLANE] - gone;
  if (along <= 0 || far <= 0) return 0;
  f64 s = far / along, x = Dx + dx * s, y = Dy + dy * s, z = Dz + dz * s;
  for (int turn = 0;; turn++) {
    f64 ahead = x * F[NX] + y * F[NY] + z * F[NZ];
    if (ahead <= 0) return 0;
    f64 u = (((x * F[TRX] + y * F[TRY] + z * F[TRZ]) / ahead - F[LEFT]) / F[WIDE]) * tw, v = (((x * F[TUX] + y * F[TUY] + z * F[TUZ]) / ahead - F[LOW]) / F[HIGH]) * th, near = nearAt(u, v);
    if (turn < 3 && near > 0) {
      f64 left = 1 / near - gone;
      if (full && !(left > BY)) left = BY;
      if (left < BY) return 0;
      s = left / along; x = Dx + dx * s; y = Dy + dy * s; z = Dz + dz * s;
      continue;
    }
    if (near > 0 && still * near * near > 0.02 && __builtin_fabs(ahead - 1 / near) > ASIDE && !full) return 0;
    putX = u; putY = v;
    return 1;
  }
}
static inline int whole(f64 x) { return (int)(long long)x; }
/* two cells (or the one) of the stack with this before them */
static inline V over(V was, V own, V keeps) {
  const V a = wasm_u16x8_const(0, 0, 0, 255, 0, 0, 0, 255), c = wasm_u16x8_const(65535, 65535, 65535, 0, 65535, 65535, 65535, 0);
  V v = wasm_i16x8_add(wasm_u16x8_shr(wasm_i16x8_mul(wasm_v128_xor(was, a), keeps), 8), wasm_v128_and(own, c));
  v = wasm_v128_xor(wasm_u16x8_min(v, wasm_u16x8_splat(255)), a);
  return wasm_u8x16_narrow_i16x8(v, v);
}
/* the fine fire of the picture (`kept.ts` `Fire`): which of its dots have a patch, this depth's dots of those, so many a side; how many show whole, and how much of the others */
static const int *fireAt; static const u32 *fireDots; static const u8 *fireHows; static int fireK, fireThere, fireCome, fireRow;
EX(fires) void fires(const int *at, const u32 *d, const u8 *h, int k, int there, int come) { fireAt = at; fireDots = d; fireHows = h; fireK = k; fireThere = there; fireCome = come; }
#define EACH 0x0001000100010001ull
static inline void cells(int i0, int i1, int at, int x, int y, int dx, int dy, int many, int half, int blur, const int row, const int soft, const int inner, const int fire) {
  const int mostX = (int)((tw - 1.01) * FINE), mostY = (int)((th - 1.01) * FINE), rim = tw >> 3;
  for (int i = i0; i < i1; i += many, at += many, x += dx, y += dy) {
    const int n = row + ((i >> half) & 63);
    int tx = 0, ty = 0;
    if (!inner) {
      tx = (x + ASIDE_X[n] * blur) >> 16; ty = (y + ASIDE_Y[n] * blur) >> 16;
      if ((u32)tx >= (u32)tw) { if (!(full && (tx < 0 ? -tx : tx - tw) * 256 < rim * WHICH[n])) continue; tx = tx < 0 ? 0 : tw - 1; }
      if ((u32)ty >= (u32)th) { if (!(full && (ty < 0 ? -ty : ty - th) * 256 < rim * WHICH[n])) continue; ty = ty < 0 ? 0 : th - 1; }
    }
    V own;
    if (soft) {
      int sx = x - (FINE >> 1), sy = y - (FINE >> 1);
      if (!inner) { sx = sx < 0 ? 0 : sx > mostX ? mostX : sx; sy = sy < 0 ? 0 : sy > mostY ? mostY : sy; }
      const u32 *q = dots + (sy >> 16) * tw + (sx >> 16);
      u64 ab = *(const u64 *)q, cd = *(const u64 *)(q + tw);
      if (!fire && (ab | cd) == 0) continue;
      u32 fx = (sx >> 8) & 255, fy = (sy >> 8) & 255, w1 = ((256 - fx) * (256 - fy)) >> 8, w2 = (fx * (256 - fy)) >> 8, w3 = ((256 - fx) * fy) >> 8, w4 = 256 - w1 - w2 - w3;
      own = wasm_i16x8_add(wasm_i16x8_mul(wasm_u16x8_extend_low_u8x16(wasm_i64x2_splat(ab)), wasm_u64x2_make(w1 * EACH, w2 * EACH)), wasm_i16x8_mul(wasm_u16x8_extend_low_u8x16(wasm_i64x2_splat(cd)), wasm_u64x2_make(w3 * EACH, w4 * EACH)));
      own = wasm_u16x8_shr(wasm_i16x8_add(own, wasm_i64x2_shuffle(own, own, 1, 0)), 8);
      if (!fire && wasm_i64x2_extract_lane(own, 0) == 0) continue;
    } else {
      if (inner) { tx = (x + ASIDE_X[n] * blur) >> 16; ty = (y + ASIDE_Y[n] * blur) >> 16; }
      u32 a = dots[ty * tw + tx];
      if (!fire && a == 0) continue;
      own = wasm_u16x8_extend_low_u8x16(wasm_u32x4_splat(a));
    }
    if (inner && soft) { tx = (x + ASIDE_X[n] * blur) >> 16; ty = (y + ASIDE_Y[n] * blur) >> 16; }
    const u8 how = hows[ty * tw + tx];
    if (fire) {
      for (int c = 0, n2 = many == 2 && i + 1 < i1 ? 2 : 1; c < n2; c++) {
        const int fx = x + (dx >> half) * c, fy = y + (dy >> half) * c, px = fx >> 16, py = fy >> 16; V mine = own; u8 clear = how;
        const int patch = (u32)px < (u32)tw && (u32)py < (u32)th ? fireAt[py * tw + px] : 0;
        if (patch > 0 && (patch <= fireThere || WHICH[fireRow + ((i + c) & 63)] < fireCome)) {
          const int q = ((patch - 1) * fireK + (((fy & 65535) * fireK) >> 16)) * fireK + (((fx & 65535) * fireK) >> 16);
          mine = wasm_u16x8_extend_low_u8x16(wasm_u32x4_splat(fireDots[q])); clear = fireHows[q];
        }
        if (wasm_i64x2_extract_lane(mine, 0) == 0) continue;
        stack[at + c] = wasm_i32x4_extract_lane(over(wasm_u16x8_extend_low_u8x16(wasm_v128_load32_zero(stack + at + c)), mine, wasm_i16x8_sub(wasm_i16x8_splat(256), wasm_i16x8_shuffle(mine, mine, 3, 3, 3, 3, 3, 3, 3, 3))), 0);
        clears[at + c] = clear;
      }
      continue;
    }
    const V keeps = wasm_i16x8_sub(wasm_i16x8_splat(256), wasm_i16x8_shuffle(own, own, 3, 3, 3, 3, 3, 3, 3, 3));
    if (many == 2 && i + 1 < i1) {
      *(u64 *)(stack + at) = wasm_i64x2_extract_lane(over(wasm_u16x8_load8x8(stack + at), own, keeps), 0);
      clears[at] = clears[at + 1] = how;
    } else {
      stack[at] = wasm_i32x4_extract_lane(over(wasm_u16x8_extend_low_u8x16(wasm_v128_load32_zero(stack + at)), own, keeps), 0);
      clears[at] = how;
    }
  }
}
/* one short run (`stackRun`) */
static void run(int i0, int i1, f64 x0, f64 y0, f64 px, f64 py, int j, int big) {
  int x = whole(x0 * FINE), y = whole(y0 * FINE);
  f64 ax = __builtin_fabs(px), ay = __builtin_fabs(py), step = ax > ay ? ax : ay; if (!(step > 0.05)) step = 0.05;
  f64 b = 1 / step - 1.02; b = b > 0 ? b * 1.6 : 0; b = b < 1 ? b : 1;
  int blur = (int)((b * FINE) / 256 + 0.5), many = blur > 100 || big > 0 ? 2 : 1, half = many >> 1, dx = whole(px * FINE) * many, dy = whole(py * FINE) * many, turns = (i1 - i0 - 1) >> half;
  int x9 = x + dx * turns, y9 = y + dy * turns, aside = blur * 128 + FINE;
  /* (so long a step may go past all numbers and come back) */
  int inner = step < 64 && (((x < x9 ? x : x9) - aside) >> 16) >= 0 && (((y < y9 ? y : y9) - aside) >> 16) >= 0 && (((x < x9 ? x9 : x) + aside) >> 16) < tw && (((y < y9 ? y9 : y) + aside) >> 16) < th;
  int row = (many == 2 ? (j >> 1) & 63 : (j >> big) & 63) * 64, at = j * W + i0;
  fireRow = (j & 63) * 64;
  if (fireAt && inner) cells(i0, i1, at, x, y, dx, dy, many, half, blur, row, blur > 60, 1, 1);
  else if (fireAt) cells(i0, i1, at, x, y, dx, dy, many, half, blur, row, blur > 60, 0, 1);
  else if (inner && blur > 60) cells(i0, i1, at, x, y, dx, dy, many, half, blur, row, 1, 1, 0);
  else if (inner) cells(i0, i1, at, x, y, dx, dy, many, half, blur, row, 0, 1, 0);
  else cells(i0, i1, at, x, y, dx, dy, many, half, blur, row, blur > 60, 0, 0);
}
/* one depth over what is on the stack (`layDepth`). The net: `have` a row, `on`, `nx`, `ny` a place */
EX(depth) int depth(int w, int h, int first, int every, int big, int full_, int n0, int n1, int j0, int j1, u32 *stack_, u8 *clears_, const u32 *dots_, const u8 *hows_, const f32 *near, int tw_, int th_, int kw_, int kh_, u8 *have, u8 *on, f64 *nx, f64 *ny) {
  W = w; full = full_; stack = stack_; clears = clears_; dots = dots_; hows = hows_; near_ = near; tw = tw_; th = th_; kw = kw_; kh = kh_;
  const int across = (w + RUN - 1) / RUN + 1; const f64 hw = w / 2.0, hh = h / 2.0; int looked = 0, j = first;
  if (j < j0) j += (j0 - first + every - 1) / every * every;
  for (; j <= j1; j += every) {
    int band = j / BAND;
    for (int q = band; q <= band + 1; q++) if (!have[q]) { have[q] = 1; for (int n = n0, o = q * across + n0; n <= n1; n++, o++) { on[o] = placed(n * RUN + 0.5 - hw, hh - q * BAND - 0.5); nx[o] = putX; ny[o] = putY; } }
    f64 b = hh - j - 0.5, down = (j - band * BAND) / (f64)BAND;
    for (int n = n0, p = band * across + n0; n < n1; n++, p++) {
      int start = n * RUN, stop = start + RUN < w ? start + RUN : w, o = p + across, many = on[p] + on[p + 1] + on[o] + on[o + 1];
      if (many == 0) continue;
      if (many == 4) {
        f64 x0 = nx[p] + (nx[o] - nx[p]) * down, y0 = ny[p] + (ny[o] - ny[p]) * down, x1 = nx[p + 1] + (nx[o + 1] - nx[p + 1]) * down, y1 = ny[p + 1] + (ny[o + 1] - ny[p + 1]) * down;
        looked += stop - start; run(start, stop, x0, y0, (x1 - x0) / RUN, (y1 - y0) / RUN, j, big);
        continue;
      }
      int i = start, k0 = placed(i + 0.5 - hw, b); f64 x0 = putX, y0 = putY;
      while (i < stop) {
        int lengthy = stop - i, k = placed(i + lengthy + 0.5 - hw, b);
        while (lengthy > 1 && k != k0) { lengthy >>= 1; k = placed(i + lengthy + 0.5 - hw, b); }
        if (k0) { looked += lengthy; int same = k == k0; run(i, i + lengthy, x0, y0, same ? (putX - x0) / lengthy : 0, same ? (putY - y0) / lengthy : 0, j, big); }
        i += lengthy; k0 = k; x0 = putX; y0 = putY;
      }
    }
  }
  return looked;
}
/* the rows of a stack wiped */
EX(wipe) void wipe(u32 *s, int w, int h, int first, int every) { for (int j = first; j < h; j += every) __builtin_memset(s + j * w, 0, w * 4); }
/* every other row of a stack is what lies between the two beside it (a half goes down in two cells and up in the next two, or it were darker on the whole) */
EX(between) void between(u32 *s, u8 *c, int w, int h, int first, int every) {
  const V low = wasm_i32x4_const(0x01010101, 0x01010101, 0, 0);
  for (int j = first + every; j < h; j += every * 2) {
    u32 *to = s + j * w; const u32 *a = to - w * every, *b = j + every < h ? to + w * every : a; int i = 0;
    for (; i + 4 <= w; i += 4) { V x = wasm_v128_load(a + i), y = wasm_v128_load(b + i); wasm_v128_store(to + i, wasm_i8x16_sub(wasm_u8x16_avgr(x, y), wasm_v128_and(wasm_v128_xor(x, y), low))); }
    for (; i < w; i++) to[i] = (a[i] & b[i]) + (((a[i] ^ b[i]) >> 1) & 0x7f7f7f7f);
    __builtin_memcpy(c + j * w, c + (j - every) * w, w);
  }
}
/* `mine` 256ths of `b` into `a` */
EX(mix) void mix(u32 *a, const u32 *b, int w, int i0, int i1, int from, int j1, int every, int mine) {
  const V p = wasm_i16x8_splat(256 - mine), q = wasm_i16x8_splat(mine);
  for (int j = from; j < j1; j += every) {
    int at = j * w + i0, end = j * w + i1;
    for (; at < end; at += 4) {
      /* (the last few by themselves: what is past the row's end stays) */
      V s, t; u32 tail[4]; int left = end - at;
      if (left >= 4) { s = wasm_v128_load(a + at); t = wasm_v128_load(b + at); } else { u32 z[4] = { 0 }, y[4] = { 0 }; for (int k = 0; k < left; k++) z[k] = a[at + k], y[k] = b[at + k]; s = wasm_v128_load(z); t = wasm_v128_load(y); }
      V lo = wasm_u16x8_shr(wasm_i16x8_add(wasm_i16x8_mul(wasm_u16x8_extend_low_u8x16(s), p), wasm_i16x8_mul(wasm_u16x8_extend_low_u8x16(t), q)), 8), hi = wasm_u16x8_shr(wasm_i16x8_add(wasm_i16x8_mul(wasm_u16x8_extend_high_u8x16(s), p), wasm_i16x8_mul(wasm_u16x8_extend_high_u8x16(t), q)), 8);
      V r = wasm_u8x16_narrow_i16x8(lo, hi);
      if (left >= 4) wasm_v128_store(a + at, r); else { wasm_v128_store(tail, r); for (int k = 0; k < left; k++) a[at + k] = tail[k]; }
    }
  }
}
#define VEIL 0x01000000
#define REDS 0x02000000
#define MARKS (VEIL | REDS)
static inline int held(int v) { return v > 255 ? 255 : v < 0 ? 0 : v; }
/* what is on the stack made into the page's tones on the sheet */
EX(tones) void tones(u32 *sheet, const u32 *s, const u8 *c, int w, int i0, int i1, int from, int j1, int every, int big, int scattered, int least, int most, u32 page, f64 light, f64 dust) {
  const int pageR = page & 255, pageG = (page >> 8) & 255, pageB = page >> 16, pair = big ? 2 : 1; const V page1 = wasm_f64x2_make(pageR, pageG), page2 = wasm_f64x2_splat(pageB);
  for (int j = from; j < j1; j += every) {
    const int row = j * w; const u8 *lows = BAYER + (((j >> big) & 3) << 2), *veils = BAYER + ((((j >> big) + 2) & 3) << 2), *noise = WHICH + ((j >> big) & 63) * 64;
    u32 was_ = 0, shade = 0; int how_ = -1, t = 0, its = 0, hides = 0, toned = -1;
    for (int i = i0; i < i1; i += pair) {
      const int at = row + i; const u32 mine = s[at];
      if (mine == 0) continue;
      const int luck = noise[(i >> big) & 63];
      if (luck < least || luck >= most) continue;
      const int how = c[at];
      if (mine != was_ || how != how_) {
        was_ = mine; how_ = how; toned = -1;
        int r = mine & 255, g = (mine >> 8) & 255, b = (mine >> 16) & 255; t = r > g ? r : g; if (b > t) t = b;
        hides = (int)((mine >> 24) * dust); if (!levelled[how]) levelsOf(how); its = LEVELS[(how << 8) + t];
      }
      u32 ink = 0;
      if (t >= 9) {
        const int level = (its >> 8) + (lows[(i >> big) & 3] < (its & 255));
        if (level == toned) ink = shade;
        else if (level > 0) {
          const V by = wasm_f64x2_splat(LIFTS[(level << 8) + t]), left = wasm_f64x2_splat(1 - level / (f64)TONES), dim = wasm_f64x2_splat(light), none = wasm_f64x2_splat(0), half = wasm_f64x2_splat(0.5);
          V p = wasm_f64x2_sub(wasm_f64x2_add(wasm_f64x2_mul(page1, left), wasm_f64x2_mul(wasm_f64x2_make(mine & 255, (mine >> 8) & 255), by)), page1), q = wasm_f64x2_sub(wasm_f64x2_add(wasm_f64x2_mul(page2, left), wasm_f64x2_mul(wasm_f64x2_splat((mine >> 16) & 255), by)), page2);
          p = wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_add(wasm_f64x2_add(page1, wasm_f64x2_mul(wasm_f64x2_pmax(p, none), dim)), half)); q = wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_add(wasm_f64x2_add(page2, wasm_f64x2_mul(wasm_f64x2_pmax(q, none), dim)), half));
          toned = level;
          shade = ink = (u32)wasm_i32x4_extract_lane(p, 0) | ((u32)wasm_i32x4_extract_lane(p, 1) << 8) | ((u32)wasm_i32x4_extract_lane(q, 0) << 16);
        }
      }
      const u32 marks = scattered ? (luck < hides ? VEIL : 0) | (luck < 2 * hides ? REDS : 0) : veils[((i >> big) + 1) & 3] < hides ? VEIL : 0, was = sheet[at];
      if ((was & 0xffffff) == 0) ink |= (was & MARKS) | marks;
      else {
        const int keeps = 256 - hides; const u32 own = ink == 0 ? page : ink;
        int r = ((((int)(was & 255) - pageR) * keeps) >> 8) + (int)(own & 255), g = ((((int)((was >> 8) & 255) - pageG) * keeps) >> 8) + (int)((own >> 8) & 255), b = ((((int)((was >> 16) & 255) - pageB) * keeps) >> 8) + (int)(own >> 16);
        ink = (u32)held(r) | ((u32)held(g) << 8) | ((u32)held(b) << 16) | (was & MARKS) | marks;
      }
      sheet[at] = ink;
      if (pair == 2 && i + 1 < i1) sheet[at + 1] = ink;
    }
  }
}

/* ---- soft gas looked through (`air.ts`) ---- */
/* what a ball says after the eye: where it is, how large, from where on near gas counts, how much of it; and of a dark one what is left of the light on it */
enum { BX = 13, BY_, BZ, REACH, SPAN, NEAR2, MUCH, FORWARD, HEART, THICK, RIM, BLUER };
static f64 AIR[2][5 + 64];
EX(airs) f64 *airs(int k) { return AIR[k]; }
#define HAS 5
#define TURNS 4
/* e to the x (`march.ts` `expOf`) */
static f64 expOf(f64 x) {
  f64 k = __builtin_floor(x * 1.4426950408889634 + 0.5); k = k > 64 ? 64 : k; k = k > -64 ? k : -64;
  f64 r = x - k * 0.6931471805599453; union { u64 u; f64 f; } two = { (u64)((int)k + 1023) << 52 };
  return (1 + r * (1 + r * (1.0 / 2 + r * (1.0 / 6 + r * (1.0 / 24 + r * (1.0 / 120 + r * (1.0 / 720 + r / 5040))))))) * two.f;
}
#define X2 wasm_f64x2_convert_low_i32x4
#define AD wasm_f64x2_add
#define SU wasm_f64x2_sub
#define MU wasm_f64x2_mul
#define DI wasm_f64x2_div
#define ALL wasm_f64x2_splat
static inline V four(const u16 *p) { return wasm_u32x4_load16x4(p); }
static inline V high(V v) { return wasm_i64x2_shuffle(v, v, 1, 1); }
/* two airs as one (`mixedAir`), each number so much of the one's and so much of the other's (`F`: five and five) and its fraction dropped. In whole numbers of 32768ths, up to five of those too few and never too many: only where that could make another number of it are they the page's own sums */
static void truly(const u16 *x, const u16 *y, u16 *to, int c, int many) { for (int k = 0; k < many; k++, c = c == HAS - 1 ? 0 : c + 1) to[k] = (u16)(int)(x[k] * F[c] + y[k] * F[HAS + c]); }
static V trulyFour(V x, V y, const f64 *p, const f64 *q) {
  const V a = AD(MU(X2(x), wasm_v128_load(p)), MU(X2(y), wasm_v128_load(q))), b = AD(MU(X2(high(x)), wasm_v128_load(p + 2)), MU(X2(high(y)), wasm_v128_load(q + 2)));
  return wasm_i32x4_shuffle(wasm_i32x4_trunc_sat_f64x2_zero(a), wasm_i32x4_trunc_sat_f64x2_zero(b), 0, 1, 4, 5);
}
EX(blend) void blend(const u16 *x, const u16 *y, u16 *to, int knots) {
  V lo[HAS], hi[HAS], lo2[HAS], hi2[HAS], add[HAS * 2]; f64 ps[HAS * 8], qs[HAS * 8]; const u64 firsts = 0x0842108421ull; const V mid = wasm_i16x8_splat(-32768), ends = wasm_i32x4_splat(32767), close = wasm_i32x4_splat(32761);
  for (int k = 0; k < HAS * 8; k++) {
    const f64 p = ps[k] = F[k % HAS], q = qs[k] = F[HAS + k % HAS]; const int p1 = (int)(p * 32768), q1 = (int)(q * 32768), p2 = (int)((p * 32768 - p1) * 32768), q2 = (int)((q * 32768 - q1) * 32768), at = (k & 3) * 2;
    i16 *one = (i16 *)((k & 4 ? hi : lo) + (k >> 3)) + at, *two = (i16 *)((k & 4 ? hi2 : lo2) + (k >> 3)) + at; one[0] = p1; one[1] = q1; two[0] = p2; two[1] = q2; ((int *)add)[k] = 32768 * (p1 + q1) + p2 + q2;
  }
  int o = 0;
  for (; o + 8 <= knots; o += 8, x += HAS * 8, y += HAS * 8, to += HAS * 8) {
    u64 bare = 0; V a[HAS], b[HAS];
    for (int k = 0; k < HAS; k++) { a[k] = wasm_v128_load(x + k * 8); b[k] = wasm_v128_load(y + k * 8); bare |= (u64)wasm_i16x8_bitmask(wasm_i16x8_eq(wasm_v128_or(a[k], b[k]), wasm_i16x8_splat(0))) << (k * 8); }
    if (bare == 0xffffffffffull) { for (int k = 0; k < HAS; k++) wasm_v128_store(to + k * 8, wasm_i16x8_splat(0)); continue; }
    for (int k = 0; k < HAS; k++) {
      const V xs = wasm_v128_xor(a[k], mid), ys = wasm_v128_xor(b[k], mid), xl = wasm_i16x8_shuffle(xs, ys, 0, 8, 1, 9, 2, 10, 3, 11), xh = wasm_i16x8_shuffle(xs, ys, 4, 12, 5, 13, 6, 14, 7, 15);
      const V l = wasm_i32x4_add(wasm_i32x4_add(wasm_i32x4_dot_i16x8(xl, lo[k]), add[k * 2]), wasm_i32x4_shr(wasm_i32x4_dot_i16x8(xl, lo2[k]), 15)), h = wasm_i32x4_add(wasm_i32x4_add(wasm_i32x4_dot_i16x8(xh, hi[k]), add[k * 2 + 1]), wasm_i32x4_shr(wasm_i32x4_dot_i16x8(xh, hi2[k]), 15));
      V is = wasm_u16x8_narrow_i32x4(wasm_i32x4_shr(l, 15), wasm_i32x4_shr(h, 15));
      if (wasm_v128_any_true(wasm_v128_or(wasm_i32x4_gt(wasm_v128_and(l, ends), close), wasm_i32x4_gt(wasm_v128_and(h, ends), close)))) {
        const V c = trulyFour(wasm_u32x4_extend_low_u16x8(a[k]), wasm_u32x4_extend_low_u16x8(b[k]), ps + k * 8, qs + k * 8), d = trulyFour(wasm_u32x4_extend_high_u16x8(a[k]), wasm_u32x4_extend_high_u16x8(b[k]), ps + k * 8 + 4, qs + k * 8 + 4);
        is = wasm_i16x8_shuffle(c, d, 0, 2, 4, 6, 8, 10, 12, 14);
      }
      wasm_v128_store(to + k * 8, is);
    }
    /* (a knot with neither red nor dust in either has nothing at all, whatever else it says) */
    for (u64 none = bare & (bare >> 3) & firsts & ~(bare >> 1 & bare >> 2 & bare >> 4); none; none &= none - 1) { u16 *t = to + __builtin_ctzll(none); t[0] = t[1] = t[2] = t[3] = t[4] = 0; }
  }
  for (; o < knots; o++, x += HAS, y += HAS, to += HAS) { if (!(x[3] | y[3] | x[0] | y[0])) to[0] = to[1] = to[2] = to[3] = to[4] = 0; else truly(x, y, to, 0, HAS); }
}
/* the light between eight knots, two of what they have at a time */
#define SOFT(A, B) MU(AD(MU(AD(AD(AD(MU(A(p), v1), MU(A(p + 5), v2)), MU(A(p + row), v3)), MU(A(p + row + 5), v4)), vv), MU(AD(AD(AD(MU(A(p2), v1), MU(A(p2 + 5), v2)), MU(A(p2 + row), v3)), MU(A(p2 + row + 5), v4)), vz)), B)
#define LOW2(at) X2(four(at))
#define HIGH2(at) X2(high(four(at)))
#define LAST2(at) X2(wasm_i32x4_make((at)[4], (at)[4 + page], 0, 0))
#define MOST 64
/* a line for every `gap` cells: what it gives and lets through (`walk`). `part` 16ths of the lines are the second air's. Two steps at a time, and those with no gas about them left out before anything dear is worked out: they give nothing and stop nothing */
EX(walk) void walk(int w, int h, int gap, int across, int down, int steps, int n, int dark, int two, f64 part, const u16 *cells1, int many1, const u16 *cells2, int many2, f32 *lines) {
  const int row = n * HAS, page = n * n * HAS; const f64 last = n - 1.001, wide = (n - 1) / 2.0, g = F[FORWARD], much = F[MUCH], near2 = F[NEAR2], span = F[SPAN], to_ = F[REACH];
  const f64 ox = F[CX] - F[BX], oy = F[CY] - F[BY_], oz = F[CZ] - F[BZ], inner = ox * ox + oy * oy + oz * oz - to_ * to_; f64 throws[TURNS + 2];
  const V no = ALL(0), yes = ALL(1), halves = ALL(0.5), cx = ALL(F[CX]), cy = ALL(F[CY]), cz = ALL(F[CZ]), wide2 = ALL(wide), last2 = ALL(last);
  f64 shares[MOST + 2]; for (int k = 0; k < steps + 2; k++) shares[k] = k / (f64)steps;
  for (int j = 0, o = 0; j < down; j++) for (int i = 0; i < across; i++, o += 4) {
    const f64 a = (i * gap - w / 2.0) / F[FOCAL], b = (h / 2.0 - j * gap) / F[FOCAL], q = 1 / __builtin_sqrt(1 + a * a + b * b);
    const f64 dx = (F[FX] + F[RX] * a + F[UX] * b) * q, dy = (F[FY] + F[RY] * a + F[UY] * b) * q, dz = (F[FZ] + F[RZ] * a + F[UZ] * b) * q;
    lines[o] = lines[o + 1] = lines[o + 2] = 0; lines[o + 3] = 1;
    const f64 mid = -(ox * dx + oy * dy + oz * dz), root = mid * mid - inner;
    if (root <= 0) continue;
    const f64 half = __builtin_sqrt(root), first = mid - half > 0 ? mid - half : 0, lengthy = mid + half - first;
    if (lengthy <= 0) continue;
    const int it = two && ((i * 7 + j * 11) & 15) < part * 16; const u16 *cells = it ? cells2 : cells1; const f64 *unit = AIR[it], *lamps = unit + 5; const int many = it ? many2 : many1;
    /* where each step is, and of which there is gas about */
    const f64 even = first < 0.3 ? 0.4 + 2 * first : 1; const V even2 = ALL(even), odd = ALL(1 - even), dx2 = ALL(dx), dy2 = ALL(dy), dz2 = ALL(dz), firsts = ALL(first), longs = ALL(lengthy);
    f64 S[MOST], D[MOST], M[MOST], PX[MOST], PY[MOST], PZ[MOST], X[MOST], Y[MOST], Z[MOST]; const u16 *P[MOST]; int gas = 0; V before = no;
    for (int k = 1; k <= steps; k += 2) {
      const V share = wasm_v128_load(shares + k), to = MU(share, AD(even2, MU(odd, share))), was = wasm_i64x2_shuffle(before, to, 1, 2), both = AD(was, to), s = AD(firsts, MU(MU(longs, both), halves)), ds = MU(longs, SU(to, was));
      const V px = AD(cx, MU(dx2, s)), py = AD(cy, MU(dy2, s)), pz = AD(cz, MU(dz2, s)), x = MU(AD(px, yes), wide2), y = MU(AD(py, yes), wide2), z = MU(AD(pz, yes), wide2);
      before = to;
      const int out = wasm_i64x2_bitmask(wasm_v128_or(wasm_f64x2_lt(wasm_f64x2_pmin(wasm_f64x2_pmin(x, y), z), no), wasm_f64x2_gt(wasm_f64x2_pmax(wasm_f64x2_pmax(x, y), z), last2)));
      if (out == 3) continue;
      const V ix = wasm_f64x2_floor(x), iy = wasm_f64x2_floor(y), iz = wasm_f64x2_floor(z), at = AD(AD(MU(iz, ALL(page)), MU(iy, ALL(row))), MU(ix, ALL(HAS)));
#define ONE(L) if (!(out >> L & 1) && k + L <= steps) { \
        const u16 *p = cells + (int)wasm_f64x2_extract_lane(at, L), *p2 = p + page; \
        if (*(const u64 *)p | *(const u64 *)(p + 5) | *(const u64 *)(p + row) | *(const u64 *)(p + row + 5) | *(const u64 *)p2 | *(const u64 *)(p2 + 5) | *(const u64 *)(p2 + row) | *(const u64 *)(p2 + row + 5)) { \
          P[gas] = p; wasm_v128_store64_lane(S + gas, s, L); wasm_v128_store64_lane(D + gas, ds, L); wasm_v128_store64_lane(M + gas, both, L); wasm_v128_store64_lane(PX + gas, px, L); wasm_v128_store64_lane(PY + gas, py, L); wasm_v128_store64_lane(PZ + gas, pz, L); \
          wasm_v128_store64_lane(X + gas, SU(x, ix), L); wasm_v128_store64_lane(Y + gas, SU(y, iy), L); wasm_v128_store64_lane(Z + gas, SU(z, iz), L); gas++; } }
      ONE(0) ONE(1)
    }
    if (gas == 0) continue;
    P[gas] = P[gas - 1]; S[gas] = S[gas - 1]; D[gas] = M[gas] = PX[gas] = PY[gas] = PZ[gas] = X[gas] = Y[gas] = Z[gas] = 0;
    for (int turn = 0; turn < TURNS; turn += 2) {
      const V s = AD(firsts, DI(MU(longs, AD(wasm_f64x2_make(turn, turn + 1), ALL(0.35))), ALL(TURNS))), x = AD(cx, MU(dx2, s)), y = AD(cy, MU(dy2, s)), z = AD(cz, MU(dz2, s)); V sum = no, weight = ALL(1e-9);
      for (int k = 0; k < many; k++) {
        const f64 *l = lamps + k * 4; const V p = SU(ALL(l[0]), x), r = SU(ALL(l[1]), y), t = SU(ALL(l[2]), z), far = AD(AD(AD(MU(p, p), MU(r, r)), MU(t, t)), ALL(1e-6)), own = DI(ALL(l[3]), AD(far, ALL(0.06)));
        const V under = SU(ALL(1 + g * g), DI(MU(ALL(2 * g), AD(AD(MU(p, dx2), MU(r, dy2)), MU(t, dz2))), wasm_f64x2_sqrt(far)));
        sum = AD(sum, DI(MU(own, ALL(1 - g * g)), MU(under, wasm_f64x2_sqrt(under)))); weight = AD(weight, own);
      }
      wasm_v128_store(throws + turn, DI(sum, weight));
    }
    throws[TURNS] = throws[TURNS - 1];
    V rg = no; f64 blue = 0, pass = 1, dust = 0; const V u01 = wasm_v128_load(unit), u23 = wasm_v128_load(unit + 2), u4 = ALL(unit[4]);
    for (int k = 0; k < gas; k += 2) {
      V c01[2], c23[2], c4[2];
      for (int m = 0; m < 2; m++) {
        const u16 *p = P[k + m], *p2 = p + page; const f64 x = X[k + m], y = Y[k + m], z = Z[k + m];
        const V v1 = ALL((1 - x) * (1 - y)), v2 = ALL(x * (1 - y)), v3 = ALL((1 - x) * y), v4 = ALL(x * y), vv = ALL(1 - z), vz = ALL(z);
        c01[m] = SOFT(LOW2, u01); c23[m] = SOFT(HIGH2, u23);
        const V t = MU(AD(AD(AD(MU(LAST2(p), v1), MU(LAST2(p + 5), v2)), MU(LAST2(p + row), v3)), MU(LAST2(p + row + 5), v4)), wasm_f64x2_make(1 - z, z)); c4[m] = AD(t, high(t));
      }
      const V s = wasm_v128_load(S + k), bx = SU(wasm_v128_load(PX + k), ALL(F[BX])), by = SU(wasm_v128_load(PY + k), ALL(F[BY_])), bz = SU(wasm_v128_load(PZ + k), ALL(F[BZ]));
      V edge = MU(SU(ALL(to_), wasm_f64x2_sqrt(AD(AD(MU(bx, bx), MU(by, by)), MU(bz, bz)))), ALL(span)); edge = wasm_f64x2_pmin(wasm_f64x2_pmax(edge, no), yes); edge = MU(MU(edge, edge), SU(ALL(3), MU(ALL(2), edge)));
      const V along = AD(MU(MU(wasm_v128_load(M + k), halves), ALL(TURNS)), ALL(-0.35)), al = wasm_f64x2_pmax(along, no), t = wasm_f64x2_floor(al), part_ = SU(al, t); const int ta = (int)wasm_f64x2_extract_lane(t, 0), tb = (int)wasm_f64x2_extract_lane(t, 1);
      const V t01 = wasm_v128_load(throws + ta), t23 = wasm_v128_load(throws + tb), t0 = wasm_i64x2_shuffle(t01, t23, 0, 2), t1 = wasm_i64x2_shuffle(t01, t23, 1, 3);
      const V counts = MU(MU(MU(DI(MU(s, s), AD(MU(s, s), ALL(near2))), wasm_v128_load(D + k)), edge), ALL(much)), e = MU(wasm_i64x2_shuffle(c23[0], c23[1], 1, 3), counts), lets = DI(yes, AD(AD(yes, e), MU(MU(e, e), halves)));
      const V thrown = MU(wasm_i64x2_shuffle(c4[0], c4[1], 0, 2), u4), aside = AD(yes, MU(thrown, SU(AD(t0, MU(SU(t1, t0), part_)), yes))), own = wasm_v128_bitselect(DI(SU(yes, lets), e), yes, wasm_f64x2_gt(e, ALL(1e-3)));
#define GIVES(L) { const f64 by_ = pass * wasm_f64x2_extract_lane(counts, L) * wasm_f64x2_extract_lane(aside, L) * wasm_f64x2_extract_lane(own, L); \
        dust += wasm_f64x2_extract_lane(e, L); rg = AD(rg, MU(c01[L], ALL(by_))); blue += wasm_f64x2_extract_lane(c23[L], 0) * by_; pass *= wasm_f64x2_extract_lane(lets, L); }
      GIVES(0)
      if (pass < 0.01 || k + 1 == gas) break;
      GIVES(1)
      if (pass < 0.01) break;
    }
    f64 red = wasm_f64x2_extract_lane(rg, 0), green = wasm_f64x2_extract_lane(rg, 1);
    if (dark && dust > 0) {
      const f64 d = dust / 0.921 - F[RIM], left = F[HEART] + (1 - F[HEART]) * expOf(F[THICK] * (d > 0 ? d : 0)), t = 1 - throws[0], aside = F[BLUER] * (t > 0 ? t : 0);
      red *= left * (1 - 0.45 * aside); green *= left; blue *= left * (1 + 0.7 * aside);
    }
    lines[o] = (f32)red; lines[o + 1] = (f32)green; lines[o + 2] = (f32)blue; lines[o + 3] = (f32)pass;
  }
}
/* that gas (`far`, or none) over what is on the stack, made into the page's tones on the sheet (`layAir`). `stack` none: there is nothing on it */
static inline int bareLine(const f32 *l) { return l[0] == 0 && l[1] == 0 && l[2] == 0 && l[3] == 1; }
EX(air) void air(u32 *sheet, const u32 *stack, const f32 *far, int across, int gap, int w, int h, int first, int every, int big, int least, int end_, u32 ground, int levels, f64 light, f64 hides, const f32 *to, const f32 *from, int MANY, f64 unit) {
  const V page1 = wasm_f64x2_make(ground & 255, (ground >> 8) & 255), page2 = wasm_f64x2_make((ground >> 16) & 255, 0), dim = wasm_f64x2_splat(light), none = wasm_f64x2_splat(0), full_ = wasm_f64x2_splat(255); const f64 one = 1 / (f64)gap; const int wide = across * 4, pair = big ? 2 : 1;
  f64 shares[256], tones[257 * 4]; for (int n = 0; n <= levels; n++) shares[n] = n / (f64)levels;
  /* (of each tone: how full it is of 255, and what of the page is left in it) */
  for (int n = 0; n <= levels; n++) { f64 *t = tones + n * 4; const f64 rest = 1 - shares[n]; t[0] = 255 * shares[n]; t[1] = (ground & 255) * rest; t[2] = ((ground >> 8) & 255) * rest; t[3] = ((ground >> 16) & 255) * rest; }
  const V pr = ALL(ground & 255), pg = ALL((ground >> 8) & 255), pb = ALL((ground >> 16) & 255), units = ALL(unit), mosts = ALL(MANY), many = ALL(levels), hidden = ALL(hides), whole_ = ALL(4503599627370496.0), inks = wasm_i64x2_splat(0xffffff); const int plain = far && !stack && least <= 0 && end_ >= 256;
  for (int j = first; j < h; j += every) {
    const int y = j / gap; const f64 f = (j - y * gap) * one; const u8 *noise = WHICH + (((j >> big) & 63) << 6); int at = j * w; f64 lucks[64]; if (plain) for (int n = 0; n < 64; n += 2) wasm_v128_store(lucks + n, wasm_f64x2_make(noise[n], noise[n + 1]));
    for (int i0 = 0, k = y * wide; i0 < w; i0 += gap, k += 4) {
      /* (between four lines that met nothing) */
      if (plain && bareLine(far + k) && bareLine(far + k + 4) && bareLine(far + k + wide) && bareLine(far + k + wide + 4)) { at += gap; continue; }
      V rg = none, bp = wasm_f64x2_make(0, 1), drg = none, dbp = none;
      if (far) {
        const f32 *l = far + k, *m = l + wide; const V ff = wasm_f64x2_splat(f), by = wasm_f64x2_splat(one);
#define AT(n) ({ V a_ = wasm_f64x2_promote_low_f32x4(wasm_v128_load64_zero(l + n)); wasm_f64x2_add(a_, wasm_f64x2_mul(wasm_f64x2_sub(wasm_f64x2_promote_low_f32x4(wasm_v128_load64_zero(m + n)), a_), ff)); })
        rg = AT(0); bp = AT(2); drg = wasm_f64x2_mul(wasm_f64x2_sub(AT(4), rg), by); dbp = wasm_f64x2_mul(wasm_f64x2_sub(AT(6), bp), by);
      }
      if (pair == 2) { drg = wasm_f64x2_mul(drg, wasm_f64x2_splat(2)); dbp = wasm_f64x2_mul(dbp, wasm_f64x2_splat(2)); }
      const int end = i0 + gap < w ? i0 + gap : w;
      int i = i0;
      /* (two at a time) */
      if (plain) for (const V drg2 = drg, dbp2 = dbp; i + 2 * pair <= end; i += 2 * pair, at += 2 * pair) {
        const V rg1 = AD(rg, drg2), bp1 = AD(bp, dbp2), x = wasm_i64x2_shuffle(rg, rg1, 0, 2), y2 = wasm_i64x2_shuffle(rg, rg1, 1, 3), z = wasm_i64x2_shuffle(bp, bp1, 0, 2), left = wasm_i64x2_shuffle(bp, bp1, 1, 3), luck = wasm_v128_load(lucks + ((i >> big) & 63));
        rg = AD(rg1, drg2); bp = AD(bp1, dbp2);
        const V most = wasm_f64x2_pmax(wasm_f64x2_pmax(x, y2), z), n = AD(wasm_f64x2_floor(wasm_f64x2_pmin(wasm_f64x2_pmax(none, MU(most, units)), mosts)), whole_);
        const V shown = wasm_f64x2_promote_low_f32x4(wasm_v128_load32_lane(to + wasm_i32x4_extract_lane(n, 2), wasm_v128_load32_zero(to + wasm_i32x4_extract_lane(n, 0)), 1));
        const V level = wasm_v128_and(wasm_f64x2_floor(wasm_f64x2_pmin(AD(MU(shown, many), MU(luck, ALL(1 / 256.0))), many)), wasm_f64x2_gt(most, none)), lit = wasm_f64x2_gt(level, none);
        const V stops = MU(MU(SU(ALL(1), left), hidden), full_), does = wasm_v128_or(lit, wasm_v128_not(wasm_f64x2_lt(stops, ALL(2))));
        if (!wasm_v128_any_true(does)) continue;
        const V had = pair == 1 ? wasm_u64x2_load32x2(sheet + at) : wasm_v128_and(wasm_v128_load(sheet + at), wasm_i64x2_splat(0xffffffff)), beyond = wasm_i64x2_ne(wasm_v128_and(had, inks), wasm_i64x2_splat(0)), l = AD(level, whole_);
        const f64 *ta = tones + wasm_i32x4_extract_lane(l, 0) * 4, *tb = tones + wasm_i32x4_extract_lane(l, 2) * 4; const V a0 = wasm_v128_load(ta), a1 = wasm_v128_load(ta + 2), b0 = wasm_v128_load(tb), b1 = wasm_v128_load(tb + 2), by = DI(wasm_i64x2_shuffle(a0, b0, 0, 2), most);
        V r = AD(pr, MU(wasm_f64x2_pmax(none, SU(AD(wasm_i64x2_shuffle(a0, b0, 1, 3), MU(x, by)), pr)), dim)), g = AD(pg, MU(wasm_f64x2_pmax(none, SU(AD(wasm_i64x2_shuffle(a1, b1, 0, 2), MU(y2, by)), pg)), dim)), b = AD(pb, MU(wasm_f64x2_pmax(none, SU(AD(wasm_i64x2_shuffle(a1, b1, 1, 3), MU(z, by)), pb)), dim));
        if (wasm_v128_any_true(beyond)) {
          const V keeps = SU(ALL(1), DI(stops, full_)), few = wasm_i32x4_shuffle(had, had, 0, 2, 0, 2), eight = wasm_i32x4_splat(255);
#define BEHIND(q, page_, by_) wasm_v128_bitselect(wasm_f64x2_pmin(wasm_f64x2_pmax(AD(q, MU(SU(X2(wasm_v128_and(wasm_u32x4_shr(few, by_), eight)), page_), keeps)), none), full_), q, beyond)
          r = BEHIND(r, pr, 0); g = BEHIND(g, pg, 8); b = BEHIND(b, pb, 16);
        }
        const V sum = AD(AD(AD(wasm_f64x2_floor(r), MU(wasm_f64x2_floor(g), ALL(256))), MU(wasm_f64x2_floor(b), ALL(65536))), whole_), marks = wasm_v128_or(wasm_v128_and(wasm_f64x2_lt(luck, stops), wasm_i64x2_splat(VEIL)), wasm_v128_and(wasm_f64x2_lt(luck, AD(stops, stops)), wasm_i64x2_splat(REDS)));
        const V ink = wasm_v128_bitselect(wasm_v128_or(wasm_v128_or(wasm_v128_and(wasm_v128_and(sum, inks), wasm_v128_or(lit, beyond)), wasm_v128_and(had, wasm_i64x2_splat(MARKS))), marks), had, does);
        if (pair == 1) wasm_v128_store64_lane(sheet + at, wasm_i32x4_shuffle(ink, ink, 0, 2, 0, 2), 0);
        else { if (wasm_i64x2_extract_lane(does, 0)) sheet[at] = sheet[at + 1] = wasm_i32x4_extract_lane(ink, 0); if (wasm_i64x2_extract_lane(does, 1)) sheet[at + 2] = sheet[at + 3] = wasm_i32x4_extract_lane(ink, 2); }
      }
      for (; i < end; i += pair, at += pair, rg = wasm_f64x2_add(rg, drg), bp = wasm_f64x2_add(bp, dbp)) {
        const int luck = noise[(i >> big) & 63];
        if (luck < least || luck >= end_) continue;
        const u32 kept = stack ? stack[at] : 0; f64 x = wasm_f64x2_extract_lane(rg, 0), y2 = wasm_f64x2_extract_lane(rg, 1), z = wasm_f64x2_extract_lane(bp, 0), left = wasm_f64x2_extract_lane(bp, 1);
        if (kept) {
          const int q0 = kept & 255, q1 = (kept >> 8) & 255, q2 = (kept >> 16) & 255; int t = q0 > q1 ? q0 : q1; if (q2 > t) t = q2;
          if (t > 0) { const f64 back = (f64)from[t] * left, gone = 0.3 * (1 - left); x += q0 * back * (1 + gone); y2 += q1 * back; z += q2 * back * (1 - gone); }
          left = left * (1 - (kept >> 24) / 255.0);
        }
        const f64 most = x > y2 ? (x > z ? x : z) : y2 > z ? y2 : z; const int n = (int)(most * unit), level = most <= 0 ? 0 : (int)((f64)to[n > MANY ? MANY : n] * levels + luck * (1 / 256.0));
        const f64 stops = (1 - left) * hides * 255; const u32 marks = (luck < stops ? VEIL : 0) | (luck < 2 * stops ? REDS : 0), was = sheet[at];
        if (level <= 0 && stops < 2) continue;
        V a = page1, b = page2; u32 ink;
        if (level > 0) {
          const f64 share = shares[level < levels ? level : levels]; const V by = wasm_f64x2_splat((255 * share) / most), rest = wasm_f64x2_splat(1 - share);
          a = wasm_f64x2_add(page1, wasm_f64x2_mul(wasm_f64x2_pmax(wasm_f64x2_sub(wasm_f64x2_add(wasm_f64x2_mul(page1, rest), wasm_f64x2_mul(wasm_f64x2_make(x, y2), by)), page1), none), dim));
          b = wasm_f64x2_add(page2, wasm_f64x2_mul(wasm_f64x2_pmax(wasm_f64x2_sub(wasm_f64x2_add(wasm_f64x2_mul(page2, rest), wasm_f64x2_mul(wasm_f64x2_make(z, 0), by)), page2), none), dim));
        }
        if ((was & 0xffffff) != 0) {
          const V keeps = wasm_f64x2_splat(1 - stops / 255);
          a = wasm_f64x2_add(a, wasm_f64x2_mul(wasm_f64x2_sub(wasm_f64x2_make(was & 255, (was >> 8) & 255), page1), keeps)); b = wasm_f64x2_add(b, wasm_f64x2_mul(wasm_f64x2_sub(wasm_f64x2_make((was >> 16) & 255, 0), page2), keeps));
          a = wasm_f64x2_pmin(wasm_f64x2_pmax(a, none), full_); b = wasm_f64x2_pmin(wasm_f64x2_pmax(b, none), full_);
        } else if (level <= 0) {
          ink = (was & MARKS) | marks; sheet[at] = ink; if (pair == 2 && i + 1 < end) sheet[at + 1] = ink;
          continue;
        }
        a = wasm_i32x4_trunc_sat_f64x2_zero(a); b = wasm_i32x4_trunc_sat_f64x2_zero(b);
        ink = (u32)wasm_i32x4_extract_lane(a, 0) | ((u32)wasm_i32x4_extract_lane(a, 1) << 8) | ((u32)wasm_i32x4_extract_lane(b, 0) << 16) | (was & MARKS) | marks;
        sheet[at] = ink; if (pair == 2 && i + 1 < end) sheet[at + 1] = ink;
      }
    }
  }
}
