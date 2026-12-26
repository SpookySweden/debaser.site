/*
 * A PICTURE KEPT IN DEPTHS, LAID (starfieldplus/nebula/kept.ts: `layDepth`, `stackRun`, `layBetween`), two and four cells at a time: the same sums in the same order, so the same cells to the last one as `kept.ts`
 * works out where there is no kernel. And soft gas looked through (starfieldplus/nebula/air.ts: `walk`, `layAir`), likewise. Whole numbers and + - x / and roots only.
 * Built by Temp/nebula-near/build-laying.sh into starfieldplus/nebula/laying-kernel.ts; read by starfieldplus/nebula/laying.ts.
 */
#include <wasm_simd128.h>
typedef double f64; typedef float f32; typedef unsigned u32; typedef unsigned short u16; typedef unsigned char u8; typedef signed char i8; typedef unsigned long long u64; typedef v128_t V;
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
static f64 LIFTS[(TONES + 1) * 256]; static u16 LEVELS[65536];
/*
 * The same lifts for four cells at once, in single precision. A sum lands on the same whole number as in double but for exact ties, and of those only with the pairs of tone and brightness in `ODD` (every page's colour, every colour of a dot, all 134 million, were gone through: `laying-ties.c`): those are marked by a
 * lift below nothing, and a tie among them is worked out as it was.
 */
static f32 QUICK[(TONES + 1) * 256];
static const u16 ODD[] = { 361, 373, 443, 466, 477, 490, 617, 629, 699, 722, 733, 746, 747, 843, 851, 855, 913, 918, 927, 934, 942, 943, 1129, 1141, 1211, 1234, 1245, 1258, 1259, 1313, 1346, 1399, 1405, 1412, 1425, 1439, 1493, 1518, 1530, 1611, 1619, 1623, 1681, 1686, 1695, 1702, 1710, 1711, 1815, 1838, 1845, 1884, 1889, 1898, 1967, 1976, 1986, 1995, 2001, 2004, 2011, 2015, 2073, 2077, 2098, 2101, 2106, 2139, 2141, 2148, 2151, 2153, 2154, 2164, 2165, 2169, 2230, 2233, 2234, 2235, 2239, 2248, 2251, 2254, 2255, 2258, 2260, 2265, 2269, 2280, 2281, 2282, 2283, 2290, 2469, 2529, 2553, 2593, 2626, 2679, 2685, 2692, 2705, 2719, 2773, 2798, 2810, 2897, 2969, 2975, 2978, 2983, 3051, 3053, 3061, 3147, 3155, 3159, 3217, 3222, 3231, 3238, 3246, 3247, 3363, 3371, 3377, 3398, 3414, 3423, 3426, 3468, 3487, 3491, 3500, 3518, 3524, 3607, 3630, 3637, 3676, 3681, 3690, 3759, 3768, 3778, 3787, 3793, 3796, 3803, 3807, 3867, 3877, 3887, 3894, 3909, 3914, 3934, 3939, 3948, 3973, 3978, 3983, 3988, 3995, 4001, 4009, 4017, 4027, 4028, 4038, 4056, 4061, 4077, 4146, 4154, 4196, 4202, 4212, 4278, 4282, 4296, 4302, 4306, 4308, 4328, 4330, 4338 };
static void levelsOf(int how);
EX(begin) void begin(void) {
  for (int n = 0; n < (TONES + 1) * 256; n++) { LIFTS[n] = (f64)((n >> 8) * 255) / (f64)(TONES * ((n & 255) > 1 ? n & 255 : 1)); QUICK[n] = (f32)LIFTS[n]; }
  for (u32 n = 0; n < sizeof(ODD) / 2; n++) QUICK[ODD[n]] = -QUICK[ODD[n]];
  for (int how = 0; how < 256; how++) levelsOf(how);
}
static void levelsOf(int how) {
  f64 clear = how / 255.0;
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
/*
 * Four look-ups at once of a run that is all inside the tile and laid softly: the same whole sums as `cells`, side by side. Each of its four dots counts by whole 256ths, and what they come to never goes past sixteen bits, so the order of adding is no matter.
 * (Nothing of a dot lets all through that lies behind it, so those of the four that are empty need no asking: only how clear the tones are stays as it was there.)
 */
static inline void four_(int at, int x, int y, int dx, int dy, int many, int blur, const u8 *noiseX, const u8 *noiseY) {
  const V one = wasm_i32x4_splat(256), low = wasm_i32x4_splat(255), k = wasm_i32x4_const(0, 1, 2, 3), none = wasm_i32x4_splat(0);
  const V vx = wasm_i32x4_add(wasm_i32x4_splat(x), wasm_i32x4_mul(k, wasm_i32x4_splat(dx))), vy = wasm_i32x4_add(wasm_i32x4_splat(y), wasm_i32x4_mul(k, wasm_i32x4_splat(dy)));
  const V sx = wasm_i32x4_sub(vx, wasm_i32x4_splat(FINE >> 1)), sy = wasm_i32x4_sub(vy, wasm_i32x4_splat(FINE >> 1)), wide = wasm_i32x4_splat(tw);
  const V o = wasm_i32x4_add(wasm_i32x4_mul(wasm_i32x4_shr(sy, 16), wide), wasm_i32x4_shr(sx, 16));
  const u32 *q0 = dots + wasm_i32x4_extract_lane(o, 0), *q1 = dots + wasm_i32x4_extract_lane(o, 1), *q2 = dots + wasm_i32x4_extract_lane(o, 2), *q3 = dots + wasm_i32x4_extract_lane(o, 3);
  /* (the upper two dots of two look-ups in one, and the lower two) */
  const V a0 = wasm_v128_load64_lane(q1, wasm_v128_load64_zero(q0), 1), b0 = wasm_v128_load64_lane(q1 + tw, wasm_v128_load64_zero(q0 + tw), 1), a1 = wasm_v128_load64_lane(q3, wasm_v128_load64_zero(q2), 1), b1 = wasm_v128_load64_lane(q3 + tw, wasm_v128_load64_zero(q2 + tw), 1);
  if (!wasm_v128_any_true(wasm_v128_or(wasm_v128_or(a0, b0), wasm_v128_or(a1, b1)))) return;
  const V fx = wasm_v128_and(wasm_i32x4_shr(sx, 8), low), fy = wasm_v128_and(wasm_i32x4_shr(sy, 8), low), gx = wasm_i32x4_sub(one, fx), gy = wasm_i32x4_sub(one, fy);
  const V w1 = wasm_u32x4_shr(wasm_i32x4_mul(gx, gy), 8), w2 = wasm_u32x4_shr(wasm_i32x4_mul(fx, gy), 8), w3 = wasm_u32x4_shr(wasm_i32x4_mul(gx, fy), 8), w4 = wasm_i32x4_sub(wasm_i32x4_sub(wasm_i32x4_sub(one, w1), w2), w3);
  const V up = wasm_v128_or(w1, wasm_i32x4_shl(w2, 16)), down = wasm_v128_or(w3, wasm_i32x4_shl(w4, 16));
#define BESIDE(v) wasm_i8x16_shuffle(v, v, 0, 4, 1, 5, 2, 6, 3, 7, 8, 12, 9, 13, 10, 14, 11, 15)
  const V p0 = BESIDE(a0), r0 = BESIDE(b0), p1 = BESIDE(a1), r1 = BESIDE(b1);
#define SUM(half, p, r, n) wasm_u32x4_shr(wasm_i32x4_add(wasm_i32x4_dot_i16x8(wasm_u16x8_extend_##half##_u8x16(p), wasm_i32x4_shuffle(up, up, n, n, n, n)), wasm_i32x4_dot_i16x8(wasm_u16x8_extend_##half##_u8x16(r), wasm_i32x4_shuffle(down, down, n, n, n, n))), 8)
  const V s0 = SUM(low, p0, r0, 0), s1 = SUM(high, p0, r0, 1), s2 = SUM(low, p1, r1, 2), s3 = SUM(high, p1, r1, 3);
  const V own01 = wasm_i16x8_narrow_i32x4(s0, s1), own23 = wasm_i16x8_narrow_i32x4(s2, s3);
  /* (each before the one cell of the stack, or the two) */
#define ALPHA(v) wasm_i16x8_sub(wasm_i16x8_splat(256), wasm_i16x8_shuffle(v, v, 3, 3, 3, 3, 7, 7, 7, 7))
#define LAID(was, own) ({ const V w_ = was, m_ = own; wasm_v128_xor(wasm_u16x8_min(wasm_i16x8_add(wasm_u16x8_shr(wasm_i16x8_mul(wasm_v128_xor(w_, turn), ALPHA(m_)), 8), wasm_v128_and(m_, light)), low16), turn); })
  const V turn = wasm_u16x8_const(0, 0, 0, 255, 0, 0, 0, 255), light = wasm_u16x8_const(65535, 65535, 65535, 0, 65535, 65535, 65535, 0), low16 = wasm_u16x8_splat(255);
  u32 *to = stack + at;
  if (many == 2) {
    const V w_0 = wasm_v128_load(to), w_1 = wasm_v128_load(to + 4);
    wasm_v128_store(to, wasm_u8x16_narrow_i16x8(LAID(wasm_u16x8_extend_low_u8x16(w_0), wasm_i64x2_shuffle(own01, own01, 0, 0)), LAID(wasm_u16x8_extend_high_u8x16(w_0), wasm_i64x2_shuffle(own01, own01, 1, 1))));
    wasm_v128_store(to + 4, wasm_u8x16_narrow_i16x8(LAID(wasm_u16x8_extend_low_u8x16(w_1), wasm_i64x2_shuffle(own23, own23, 0, 0)), LAID(wasm_u16x8_extend_high_u8x16(w_1), wasm_i64x2_shuffle(own23, own23, 1, 1))));
  } else {
    const V w_0 = wasm_v128_load(to);
    wasm_v128_store(to, wasm_u8x16_narrow_i16x8(LAID(wasm_u16x8_extend_low_u8x16(w_0), own01), LAID(wasm_u16x8_extend_high_u8x16(w_0), own23)));
  }
  /* (how clear its tones are: the dot a little aside, where there is one at all) */
  const V by = wasm_i32x4_splat(blur), hx = wasm_i32x4_shr(wasm_i32x4_add(vx, wasm_i32x4_mul(wasm_i32x4_extend_low_i16x8(wasm_i16x8_extend_low_i8x16(wasm_v128_load32_zero(noiseX))), by)), 16), hy = wasm_i32x4_shr(wasm_i32x4_add(vy, wasm_i32x4_mul(wasm_i32x4_extend_low_i16x8(wasm_i16x8_extend_low_i8x16(wasm_v128_load32_zero(noiseY))), by)), 16);
  const V t = wasm_i32x4_add(wasm_i32x4_mul(hy, wide), hx), is = wasm_i64x2_ne(wasm_i64x2_shuffle(own01, own01, 0, 1), none), is2 = wasm_i64x2_ne(own23, none);
  u8 *c = clears + at;
  if (wasm_i64x2_all_true(own01) && wasm_i64x2_all_true(own23)) {
    const u32 h0 = hows[wasm_i32x4_extract_lane(t, 0)], h1 = hows[wasm_i32x4_extract_lane(t, 1)], h2 = hows[wasm_i32x4_extract_lane(t, 2)], h3 = hows[wasm_i32x4_extract_lane(t, 3)];
    if (many == 2) *(u64 *)c = (u64)((h0 | h1 << 16) * 0x0101u) | (u64)((h2 | h3 << 16) * 0x0101u) << 32; else *(u32 *)c = h0 | h1 << 8 | h2 << 16 | h3 << 24;
    return;
  }
#define CLEAR(n, m, l) if (wasm_i64x2_extract_lane(m, l)) { const u8 how = hows[wasm_i32x4_extract_lane(t, n)]; c[many * n] = how; if (many == 2) c[2 * n + 1] = how; }
  CLEAR(0, is, 0) CLEAR(1, is, 1) CLEAR(2, is2, 0) CLEAR(3, is2, 1)
}
/* which patch of the fine fire each cell of a run is on that shows (0: none), for a run all inside the tile; whether any is */
static inline int patches(int x, int y, int sx, int sy, int many, int i0, int *on) {
  const V k = wasm_i32x4_const(0, 1, 2, 3), wide = wasm_i32x4_splat(tw), dx = wasm_i32x4_splat(sx), dy = wasm_i32x4_splat(sy); V vx = wasm_i32x4_add(wasm_i32x4_splat(x), wasm_i32x4_mul(k, dx)), vy = wasm_i32x4_add(wasm_i32x4_splat(y), wasm_i32x4_mul(k, dy)); int any = 0;
  for (int i = 0; i < many; i += 4, vx = wasm_i32x4_add(vx, wasm_i32x4_shl(dx, 2)), vy = wasm_i32x4_add(vy, wasm_i32x4_shl(dy, 2))) {
    const V o = wasm_i32x4_add(wasm_i32x4_mul(wasm_i32x4_shr(vy, 16), wide), wasm_i32x4_shr(vx, 16));
    on[i] = fireAt[wasm_i32x4_extract_lane(o, 0)]; on[i + 1] = fireAt[wasm_i32x4_extract_lane(o, 1)]; on[i + 2] = fireAt[wasm_i32x4_extract_lane(o, 2)]; on[i + 3] = fireAt[wasm_i32x4_extract_lane(o, 3)];
    if ((on[i] | on[i + 1] | on[i + 2] | on[i + 3]) == 0) continue;
    for (int n = i; n < i + 4; n++) { if (on[n] > fireThere && WHICH[fireRow + ((i0 + n) & 63)] >= fireCome) on[n] = 0; any |= on[n]; }
  }
  return any;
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
  if (inner && blur > 60 && (i0 & 15) == 0 && ((i1 - i0) & (4 * many - 1)) == 0) {
    const int n = row + ((i0 >> half) & 63), all = (i1 - i0) >> half;
    int on[RUN]; u32 behind[RUN]; u8 clear[RUN]; const int lit = fireAt != 0 && patches(x, y, dx >> half, dy >> half, i1 - i0, i0, on);
    if (lit) { __builtin_memcpy(behind, stack + at, (i1 - i0) * 4); __builtin_memcpy(clear, clears + at, i1 - i0); }
    if (many == 2) for (int q = 0; q < all; q += 4) four_(at + q * 2, x + dx * q, y + dy * q, dx, dy, 2, blur, (const u8 *)ASIDE_X + n + q, (const u8 *)ASIDE_Y + n + q);
    else for (int q = 0; q < all; q += 4) four_(at + q, x + dx * q, y + dy * q, dx, dy, 1, blur, (const u8 *)ASIDE_X + n + q, (const u8 *)ASIDE_Y + n + q);
    /* (where the fine fire has a patch, that stands there instead, before what was there) */
    if (lit) for (int i = 0; i < i1 - i0; i++) {
      const int patch = on[i], fx = x + (dx >> half) * i, fy = y + (dy >> half) * i;
      if (patch == 0) continue;
      const int q = ((patch - 1) * fireK + (((fy & 65535) * fireK) >> 16)) * fireK + (((fx & 65535) * fireK) >> 16); const u32 mine = fireDots[q];
      if (mine == 0) { stack[at + i] = behind[i]; clears[at + i] = clear[i]; continue; }
      const V own = wasm_u16x8_extend_low_u8x16(wasm_u32x4_splat(mine));
      stack[at + i] = wasm_i32x4_extract_lane(over(wasm_u16x8_extend_low_u8x16(wasm_u32x4_splat(behind[i])), own, wasm_i16x8_sub(wasm_i16x8_splat(256), wasm_i16x8_shuffle(own, own, 3, 3, 3, 3, 3, 3, 3, 3))), 0);
      clears[at + i] = fireHows[q];
    }
    return;
  }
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
    /* (where one run ends the next begins) */
    int ends = -1; f64 xe = 0, ye = 0;
    for (int n = n0, p = band * across + n0; n < n1; n++, p++) {
      int start = n * RUN, stop = start + RUN < w ? start + RUN : w, o = p + across, many = on[p] + on[p + 1] + on[o] + on[o + 1];
      if (many == 0) continue;
      if (many == 4) {
        const int on_ = ends == n; const f64 x0 = on_ ? xe : nx[p] + (nx[o] - nx[p]) * down, y0 = on_ ? ye : ny[p] + (ny[o] - ny[p]) * down, x1 = nx[p + 1] + (nx[o + 1] - nx[p + 1]) * down, y1 = ny[p + 1] + (ny[o + 1] - ny[p + 1]) * down;
        looked += stop - start; run(start, stop, x0, y0, (x1 - x0) / RUN, (y1 - y0) / RUN, j, big); ends = n + 1; xe = x1; ye = y1;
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
/* what is on the stack made into the page's tones on the sheet: some cells of one row, one by one */
static void tonesIn(u32 *sheet, const u32 *s, const u8 *c, int w, int i0, int i1, int j, int big, int scattered, int least, int most, u32 page, f64 light, f64 dust) {
  const int pageR = page & 255, pageG = (page >> 8) & 255, pageB = page >> 16, pair = big ? 2 : 1; const V page1 = wasm_f64x2_make(pageR, pageG), page2 = wasm_f64x2_splat(pageB);
  {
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
        hides = (int)((mine >> 24) * dust); its = LEVELS[(how << 8) + t];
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

/* what one part of a colour comes to, in double (for a tie) */
static inline int inTone(int page, int part, int level, int t) { const f64 p = (f64)page * (1 - level / (f64)TONES) + (f64)part * LIFTS[(level << 8) + t] - page; return (int)(page + (p > 0 ? p : 0) + 0.5); }
/* ...and four cells at a time, for a cloud that is all there and scatters its dust: the same cells (`big`: two and two of them are one) */
static inline void tones4(u32 *sheet, const u32 *s, const u8 *c, int row, int i0, int i1, const u8 *noise, const u8 *lows, const u16 *dusts, u32 page, const int big) {
  const V low = wasm_i32x4_splat(255), none = wasm_i32x4_splat(0), page4 = wasm_i32x4_splat(page), pages[3] = { wasm_i32x4_splat(page & 255), wasm_i32x4_splat((page >> 8) & 255), wasm_i32x4_splat(page >> 16) };
  const V fpages[3] = { wasm_f32x4_convert_i32x4(pages[0]), wasm_f32x4_convert_i32x4(pages[1]), wasm_f32x4_convert_i32x4(pages[2]) }, ink_ = wasm_i32x4_splat(0xffffff), marks_ = wasm_i32x4_splat(MARKS), sixteen = wasm_i32x4_splat(TONES), part_ = wasm_f32x4_splat(1.0f / TONES), half = wasm_f32x4_splat(0.50005f), tie = wasm_f32x4_splat(1e-4f);
  const V steps[2] = { big ? wasm_i32x4_make(lows[0], lows[0], lows[1], lows[1]) : wasm_i32x4_make(lows[0], lows[1], lows[2], lows[3]), big ? wasm_i32x4_make(lows[2], lows[2], lows[3], lows[3]) : none };
#define TWICE(v) (big ? wasm_i32x4_shuffle(v, v, 0, 0, 2, 2) : (v))
  for (int i = i0; i < i1; i += 4) {
    const int at = row + i; const V m = TWICE(wasm_v128_load(s + at));
    if (!wasm_v128_any_true(m)) continue;
    const V there = wasm_v128_load(sheet + at), was = TWICE(there), how = TWICE(wasm_u32x4_extend_low_u16x8(wasm_u16x8_extend_low_u8x16(wasm_v128_load32_zero(c + at))));
    V luck = wasm_u32x4_extend_low_u16x8(wasm_u16x8_extend_low_u8x16(wasm_v128_load32_zero(noise + ((i >> big) & 63))));
    if (big) luck = wasm_i32x4_shuffle(luck, luck, 0, 0, 1, 1);
    const V part[3] = { wasm_v128_and(m, low), wasm_v128_and(wasm_u32x4_shr(m, 8), low), wasm_v128_and(wasm_u32x4_shr(m, 16), low) }, t = wasm_i16x8_max(wasm_i16x8_max(part[0], part[1]), part[2]), its = wasm_v128_or(wasm_i32x4_shl(how, 8), t);
#define EACH4(from, v) wasm_i32x4_make(from[wasm_i32x4_extract_lane(v, 0)], from[wasm_i32x4_extract_lane(v, 1)], from[wasm_i32x4_extract_lane(v, 2)], from[wasm_i32x4_extract_lane(v, 3)])
    const V said = EACH4(LEVELS, its), level = wasm_v128_and(wasm_i32x4_sub(wasm_u32x4_shr(said, 8), wasm_i32x4_lt(steps[big ? (i >> 2) & 1 : 0], wasm_v128_and(said, low))), wasm_i32x4_gt(t, wasm_i32x4_splat(8))), lit = wasm_i32x4_gt(level, none);
    V shade = none;
    if (wasm_v128_any_true(lit)) {
      const V k = wasm_v128_or(wasm_i32x4_shl(level, 8), t), lift = wasm_f32x4_make(QUICK[wasm_i32x4_extract_lane(k, 0)], QUICK[wasm_i32x4_extract_lane(k, 1)], QUICK[wasm_i32x4_extract_lane(k, 2)], QUICK[wasm_i32x4_extract_lane(k, 3)]), by = wasm_f32x4_abs(lift), left = wasm_f32x4_mul(wasm_f32x4_convert_i32x4(wasm_i32x4_sub(sixteen, level)), part_);
      V odd = none;
#define ONE(n) ({ const V v = wasm_f32x4_add(wasm_f32x4_pmax(wasm_f32x4_add(wasm_f32x4_mul(fpages[n], left), wasm_f32x4_mul(wasm_f32x4_convert_i32x4(part[n]), by)), fpages[n]), half), q = wasm_i32x4_trunc_sat_f32x4(v); odd = wasm_v128_or(odd, wasm_f32x4_lt(wasm_f32x4_sub(v, wasm_f32x4_convert_i32x4(q)), tie)); q; })
      const V r = ONE(0), g = ONE(1), b = ONE(2);
      shade = wasm_v128_or(r, wasm_v128_or(wasm_i32x4_shl(g, 8), wasm_i32x4_shl(b, 16)));
      odd = wasm_v128_and(odd, wasm_f32x4_lt(lift, none));
      if (wasm_v128_any_true(odd)) {
        u32 cells4[4], tones_[4], which[4], over_[4]; wasm_v128_store(cells4, m); wasm_v128_store(tones_, k); wasm_v128_store(which, odd); wasm_v128_store(over_, shade);
        for (int n = 0; n < 4; n++) if (which[n]) { const int l = tones_[n] >> 8, top_ = tones_[n] & 255; over_[n] = (u32)inTone(page & 255, cells4[n] & 255, l, top_) | ((u32)inTone((page >> 8) & 255, (cells4[n] >> 8) & 255, l, top_) << 8) | ((u32)inTone(page >> 16, (cells4[n] >> 16) & 255, l, top_) << 16); }
        shade = wasm_v128_load(over_);
      }
      shade = wasm_v128_and(shade, lit);
    }
    const V dust = wasm_u32x4_shr(m, 24), hides = EACH4(dusts, dust), marks = wasm_v128_or(wasm_v128_or(wasm_v128_and(wasm_i32x4_lt(luck, hides), wasm_i32x4_splat(VEIL)), wasm_v128_and(wasm_i32x4_lt(luck, wasm_i32x4_shl(hides, 1)), wasm_i32x4_splat(REDS))), wasm_v128_and(was, marks_));
    const V bare = wasm_i32x4_eq(wasm_v128_and(was, ink_), none); V ink = shade;
    if (!wasm_i32x4_all_true(bare)) {
      /* (another cloud behind it) */
      const V keeps = wasm_i32x4_sub(wasm_i32x4_splat(256), hides), own = wasm_v128_bitselect(shade, page4, lit);
#define BEHIND(n) ({ const V x_ = wasm_i32x4_add(wasm_i32x4_shr(wasm_i32x4_dot_i16x8(wasm_i32x4_sub(wasm_v128_and(wasm_u32x4_shr(was, n * 8), low), pages[n]), keeps), 8), wasm_v128_and(wasm_u32x4_shr(own, n * 8), low)); wasm_i32x4_shl(wasm_i32x4_min(wasm_i32x4_max(x_, none), low), n * 8); })
      ink = wasm_v128_bitselect(shade, wasm_v128_or(BEHIND(0), wasm_v128_or(BEHIND(1), BEHIND(2))), bare);
    }
    wasm_v128_store(sheet + at, wasm_v128_bitselect(there, wasm_v128_or(ink, marks), wasm_i32x4_eq(m, none)));
  }
}
/* all that is asked of it */
EX(tones) void tones(u32 *sheet, const u32 *s, const u8 *c, int w, int i0, int i1, int from, int j1, int every, int big, int scattered, int least, int most, u32 page, f64 light, f64 dust) {
  /* (in big dots the pairs begin at the left edge: from an odd one they lie across the fours) */
  const int four = scattered && least <= 0 && most >= 256 && light == 1 && !(big && (i0 & 1)), a = four ? (i0 + 3) & ~3 : i1, b = four && (i1 & ~3) > a ? i1 & ~3 : a;
  u16 dusts[256]; if (four) for (int n = 0; n < 256; n++) dusts[n] = (u16)(int)(n * dust);
  for (int j = from; j < j1; j += every) {
    if (b > a) {
      tonesIn(sheet, s, c, w, i0, a, j, big, scattered, least, most, page, light, dust);
      const u8 *noise = WHICH + ((j >> big) & 63) * 64, *lows = BAYER + (((j >> big) & 3) << 2);
      if (big) tones4(sheet, s, c, j * w, a, b, noise, lows, dusts, page, 1); else tones4(sheet, s, c, j * w, a, b, noise, lows, dusts, page, 0);
      tonesIn(sheet, s, c, w, b, i1, j, big, scattered, least, most, page, light, dust);
    } else tonesIn(sheet, s, c, w, i0, i1, j, big, scattered, least, most, page, light, dust);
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
#define X2 wasm_f64x2_convert_low_u32x4
#define AD wasm_f64x2_add
#define MU wasm_f64x2_mul
static inline V four(const u16 *p) { return wasm_u32x4_load16x4(p); }
static inline V high(V v) { return wasm_i64x2_shuffle(v, v, 1, 1); }
/* a line for every `gap` cells: what it gives and lets through (`walk`). `part` 16ths of the lines are the second air's */
EX(walk) void walk(int w, int h, int gap, int across, int down, int steps, int n, int dark, int two, f64 part, const u16 *cells1, int many1, const u16 *cells2, int many2, f32 *lines) {
  const int row = n * HAS, page = n * n * HAS; const f64 last = n - 1.001, wide = (n - 1) / 2.0, g = F[FORWARD], much = F[MUCH], near2 = F[NEAR2], span = F[SPAN], to_ = F[REACH];
  const f64 ox = F[CX] - F[BX], oy = F[CY] - F[BY_], oz = F[CZ] - F[BZ], inner = ox * ox + oy * oy + oz * oz - to_ * to_; f64 throws[TURNS + 1];
  for (int j = 0, o = 0; j < down; j++) for (int i = 0; i < across; i++, o += 4) {
    const f64 a = (i * gap - w / 2.0) / F[FOCAL], b = (h / 2.0 - j * gap) / F[FOCAL], q = 1 / __builtin_sqrt(1 + a * a + b * b);
    const f64 dx = (F[FX] + F[RX] * a + F[UX] * b) * q, dy = (F[FY] + F[RY] * a + F[UY] * b) * q, dz = (F[FZ] + F[RZ] * a + F[UZ] * b) * q;
    lines[o] = lines[o + 1] = lines[o + 2] = 0; lines[o + 3] = 1;
    const f64 mid = -(ox * dx + oy * dy + oz * dz), root = mid * mid - inner;
    if (root <= 0) continue;
    const f64 half = __builtin_sqrt(root), first = mid - half > 0 ? mid - half : 0, lengthy = mid + half - first;
    if (lengthy <= 0) continue;
    const int it = two && ((i * 7 + j * 11) & 15) < part * 16; const u16 *cells = it ? cells2 : cells1; const f64 *unit = AIR[it], *lamps = unit + 5; const int many = it ? many2 : many1;
    for (int turn = 0; turn < TURNS; turn++) {
      const f64 s = first + (lengthy * (turn + 0.35)) / TURNS, x = F[CX] + dx * s, y = F[CY] + dy * s, z = F[CZ] + dz * s; f64 sum = 0, weight = 1e-9;
      for (int k = 0; k < many; k++) {
        const f64 *l = lamps + k * 4, p = l[0] - x, r = l[1] - y, t = l[2] - z, far = p * p + r * r + t * t + 1e-6, own = l[3] / (far + 0.06), under = 1 + g * g - (2 * g * (p * dx + r * dy + t * dz)) / __builtin_sqrt(far);
        sum += (own * (1 - g * g)) / (under * __builtin_sqrt(under)); weight += own;
      }
      throws[turn] = sum / weight;
    }
    throws[TURNS] = throws[TURNS - 1];
    V rg = wasm_f64x2_splat(0); f64 blue = 0, pass = 1, dust = 0, was = 0; const f64 even = first < 0.3 ? 0.4 + 2 * first : 1; const V u01 = wasm_v128_load(unit), u23 = wasm_v128_load(unit + 2); const f64 u4 = unit[4];
    for (int k = 1; k <= steps; k++) {
      const f64 share = k / (f64)steps, to = share * (even + (1 - even) * share), s = first + lengthy * (was + to) * 0.5, ds = lengthy * (to - was); f64 along = (was + to) * 0.5 * TURNS - 0.35;
      along = along < 0 ? 0 : along; const f64 t0 = throws[(int)along], t1 = throws[(int)along + 1]; along -= (int)along; was = to;
      const f64 px = F[CX] + dx * s, py = F[CY] + dy * s, pz = F[CZ] + dz * s, bx = px - F[BX], by = py - F[BY_], bz = pz - F[BZ]; f64 edge = (to_ - __builtin_sqrt(bx * bx + by * by + bz * bz)) * span;
      edge = edge <= 0 ? 0 : edge >= 1 ? 1 : edge * edge * (3 - 2 * edge);
      if (edge <= 0) continue;
      f64 x = (px + 1) * wide, y = (py + 1) * wide, z = (pz + 1) * wide;
      if (x < 0 || y < 0 || z < 0 || x > last || y > last || z > last) continue;
      const int ix = (int)x, iy = (int)y, iz = (int)z; x -= ix; y -= iy; z -= iz;
      const u16 *p = cells + iz * page + iy * row + ix * HAS, *p2 = p + page;
      const f64 w1 = (1 - x) * (1 - y), w2 = x * (1 - y), w3 = (1 - x) * y, w4 = x * y, v = 1 - z; const V v1 = wasm_f64x2_splat(w1), v2 = wasm_f64x2_splat(w2), v3 = wasm_f64x2_splat(w3), v4 = wasm_f64x2_splat(w4), vv = wasm_f64x2_splat(v), vz = wasm_f64x2_splat(z);
      const V a1 = four(p), a2 = four(p + 5), a3 = four(p + row), a4 = four(p + row + 5), b1 = four(p2), b2 = four(p2 + 5), b3 = four(p2 + row), b4 = four(p2 + row + 5);
      const V c01 = MU(AD(MU(AD(AD(AD(MU(X2(a1), v1), MU(X2(a2), v2)), MU(X2(a3), v3)), MU(X2(a4), v4)), vv), MU(AD(AD(AD(MU(X2(b1), v1), MU(X2(b2), v2)), MU(X2(b3), v3)), MU(X2(b4), v4)), vz)), u01);
      const V c23 = MU(AD(MU(AD(AD(AD(MU(X2(high(a1)), v1), MU(X2(high(a2)), v2)), MU(X2(high(a3)), v3)), MU(X2(high(a4)), v4)), vv), MU(AD(AD(AD(MU(X2(high(b1)), v1), MU(X2(high(b2)), v2)), MU(X2(high(b3)), v3)), MU(X2(high(b4)), v4)), vz)), u23);
      const f64 thrown = ((p[4] * w1 + p[9] * w2 + p[row + 4] * w3 + p[row + 9] * w4) * v + (p2[4] * w1 + p2[9] * w2 + p2[row + 4] * w3 + p2[row + 9] * w4) * z) * u4;
      const f64 counts = ((s * s) / (s * s + near2)) * ds * edge * much, e = wasm_f64x2_extract_lane(c23, 1) * counts; dust += e;
      const f64 lets = 1 / (1 + e + e * e * 0.5), by_ = pass * counts * (1 + thrown * (t0 + (t1 - t0) * along - 1)) * (e > 1e-3 ? (1 - lets) / e : 1);
      rg = AD(rg, MU(c01, wasm_f64x2_splat(by_))); blue += wasm_f64x2_extract_lane(c23, 0) * by_; pass *= lets;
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
/* that gas (`far`, or none) over what is on the stack, made into the page's tones on the sheet (`layAir`) */
EX(air) void air(u32 *sheet, const u32 *stack, const f32 *far, int across, int gap, int w, int h, int first, int every, int big, int least, int end_, u32 ground, int levels, f64 light, f64 hides, const f32 *to, const f32 *from, int MANY, f64 unit) {
  const V page1 = wasm_f64x2_make(ground & 255, (ground >> 8) & 255), page2 = wasm_f64x2_make((ground >> 16) & 255, 0), dim = wasm_f64x2_splat(light), none = wasm_f64x2_splat(0), full_ = wasm_f64x2_splat(255); const f64 one = 1 / (f64)gap; const int wide = across * 4, pair = big ? 2 : 1;
  f64 shares[256]; for (int n = 0; n <= levels; n++) shares[n] = n / (f64)levels;
  for (int j = first; j < h; j += every) {
    const int y = j / gap; const f64 f = (j - y * gap) * one; const u8 *noise = WHICH + (((j >> big) & 63) << 6); int at = j * w;
    for (int i0 = 0, k = y * wide; i0 < w; i0 += gap, k += 4) {
      V rg = none, bp = wasm_f64x2_make(0, 1), drg = none, dbp = none;
      if (far) {
        const f32 *l = far + k, *m = l + wide; const V ff = wasm_f64x2_splat(f), by = wasm_f64x2_splat(one);
#define AT(n) ({ V a_ = wasm_f64x2_promote_low_f32x4(wasm_v128_load64_zero(l + n)); wasm_f64x2_add(a_, wasm_f64x2_mul(wasm_f64x2_sub(wasm_f64x2_promote_low_f32x4(wasm_v128_load64_zero(m + n)), a_), ff)); })
        rg = AT(0); bp = AT(2); drg = wasm_f64x2_mul(wasm_f64x2_sub(AT(4), rg), by); dbp = wasm_f64x2_mul(wasm_f64x2_sub(AT(6), bp), by);
      }
      if (pair == 2) { drg = wasm_f64x2_mul(drg, wasm_f64x2_splat(2)); dbp = wasm_f64x2_mul(dbp, wasm_f64x2_splat(2)); }
      const int end = i0 + gap < w ? i0 + gap : w;
      for (int i = i0; i < end; i += pair, at += pair, rg = wasm_f64x2_add(rg, drg), bp = wasm_f64x2_add(bp, dbp)) {
        const int luck = noise[(i >> big) & 63];
        if (luck < least || luck >= end_) continue;
        const u32 kept = stack[at]; f64 x = wasm_f64x2_extract_lane(rg, 0), y2 = wasm_f64x2_extract_lane(rg, 1), z = wasm_f64x2_extract_lane(bp, 0), left = wasm_f64x2_extract_lane(bp, 1);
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
