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
/* the least light, of 255, that is drawn (`kept.ts` DARK) */
#define FAINT 2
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
/*
 * ...and two of them side by side: the same sums in the same order. Wherever either goes another way than most do (behind the eye, nothing there, too near) both are asked one by one.
 */
#define D2 wasm_f64x2_splat
#define M2 wasm_f64x2_mul
#define A2 wasm_f64x2_add
#define S2 wasm_f64x2_sub
#define Q2 wasm_f64x2_div
#define IN3(x, y, z, n) A2(A2(M2(x, D2(F[n])), M2(y, D2(F[n + 1]))), M2(z, D2(F[n + 2])))
static void placed2(f64 a1, f64 a2, f64 b, u8 *on, f64 *px, f64 *py) {
  const V a = wasm_f64x2_make(a1, a2), none = D2(0), b_ = D2(b), focal = D2(F[FOCAL]), Dx = D2(F[DX]), Dy = D2(F[DY]), Dz = D2(F[DZ]);
  const V dx = A2(A2(M2(D2(F[FX]), focal), M2(D2(F[RX]), a)), M2(D2(F[UX]), b_)), dy = A2(A2(M2(D2(F[FY]), focal), M2(D2(F[RY]), a)), M2(D2(F[UY]), b_)), dz = A2(A2(M2(D2(F[FZ]), focal), M2(D2(F[RZ]), a)), M2(D2(F[UZ]), b_));
  const f64 gone = F[DX] * F[NX] + F[DY] * F[NY] + F[DZ] * F[NZ], far = F[PLANE] - gone; const V along = IN3(dx, dy, dz, NX), by = D2(BY);
  V s, x, y, z, u, v;
  if (!full || far <= 0 || !wasm_i64x2_all_true(wasm_f64x2_gt(along, none))) goto each;
  s = Q2(D2(far), along); x = A2(Dx, M2(dx, s)); y = A2(Dy, M2(dy, s)); z = A2(Dz, M2(dz, s));
  for (int turn = 0;; turn++) {
    const V ahead = IN3(x, y, z, NX);
    if (!wasm_i64x2_all_true(wasm_f64x2_gt(ahead, none))) goto each;
    u = M2(Q2(S2(Q2(IN3(x, y, z, TRX), ahead), D2(F[LEFT])), D2(F[WIDE])), D2(tw)); v = M2(Q2(S2(Q2(IN3(x, y, z, TUX), ahead), D2(F[LOW])), D2(F[HIGH])), D2(th));
    if (turn == 3) break;
    const V gx = wasm_f64x2_pmin(wasm_f64x2_pmax(M2(Q2(u, D2(tw)), D2(kw - 1)), none), D2(kw - 1.001)), gy = wasm_f64x2_pmin(wasm_f64x2_pmax(M2(Q2(v, D2(th)), D2(kh - 1)), none), D2(kh - 1.001));
    const V i = wasm_i32x4_trunc_sat_f64x2_zero(gx), j = wasm_i32x4_trunc_sat_f64x2_zero(gy), f = S2(gx, wasm_f64x2_convert_low_i32x4(i)), g = S2(gy, wasm_f64x2_convert_low_i32x4(j));
    const f32 *p = near_ + wasm_i32x4_extract_lane(j, 0) * kw + wasm_i32x4_extract_lane(i, 0), *q = near_ + wasm_i32x4_extract_lane(j, 1) * kw + wasm_i32x4_extract_lane(i, 1);
#define PAIR(l) wasm_f64x2_promote_low_f32x4(wasm_v128_load64_zero(l))
    const V p0 = PAIR(p), q0 = PAIR(q), p1 = PAIR(p + kw), q1 = PAIR(q + kw), l0 = wasm_i64x2_shuffle(p0, q0, 0, 2), r0 = wasm_i64x2_shuffle(p0, q0, 1, 3), l1 = wasm_i64x2_shuffle(p1, q1, 0, 2), r1 = wasm_i64x2_shuffle(p1, q1, 1, 3);
    const V t = A2(l0, M2(S2(r0, l0), f)), near = A2(t, M2(S2(A2(l1, M2(S2(r1, l1), f)), t), g));
    if (!wasm_i64x2_all_true(wasm_f64x2_gt(near, none))) goto each;
    V left = S2(Q2(D2(1), near), D2(gone)); left = wasm_v128_bitselect(left, by, wasm_f64x2_gt(left, by));
    s = Q2(left, along); x = A2(Dx, M2(dx, s)); y = A2(Dy, M2(dy, s)); z = A2(Dz, M2(dz, s));
  }
  on[0] = on[1] = 1; wasm_v128_store(px, u); wasm_v128_store(py, v);
  return;
each:
  on[0] = placed(a1, b); px[0] = putX; py[0] = putY; on[1] = placed(a2, b); px[1] = putX; py[1] = putY;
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
/* how many times as steeply as evenly one wide dot goes over into the next (`kept.ts` `Laid.edge`; 1: evenly; 0: not mixed at all, each cell has the one or the other, by the scatter: a frayed border) */
static int EDGE = 1;
EX(edges) void edges(int by) { EDGE = by; }
static inline u32 edged(int f) { f = (f - 128) * EDGE + 128; return f < 0 ? 0 : f > 256 ? 256 : f; }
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
      u32 fx = edged((sx >> 8) & 255), fy = edged((sy >> 8) & 255), w1 = ((256 - fx) * (256 - fy)) >> 8, w2 = (fx * (256 - fy)) >> 8, w3 = ((256 - fx) * fy) >> 8, w4 = 256 - w1 - w2 - w3;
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
/* (numbers that need no more than fifteen bits, times each other) */
#define TIMES(a, b) wasm_i32x4_dot_i16x8(a, b)
/* the same with frayed borders: each has the one dot it falls on, read up to half a dot aside */
static inline void frayed(int at, V vx, V vy, int many, V by, V wide, const u8 *noiseX, const u8 *noiseY) {
  const V hx = wasm_i32x4_shr(wasm_i32x4_add(vx, TIMES(wasm_i32x4_extend_low_i16x8(wasm_i16x8_extend_low_i8x16(wasm_v128_load32_zero(noiseX))), by)), 16), hy = wasm_i32x4_shr(wasm_i32x4_add(vy, TIMES(wasm_i32x4_extend_low_i16x8(wasm_i16x8_extend_low_i8x16(wasm_v128_load32_zero(noiseY))), by)), 16);
  const V t = wasm_i32x4_add(TIMES(hy, wide), hx);
#define ONE(n) { const int o = wasm_i32x4_extract_lane(t, n); const u32 mine = dots[o]; if (mine) { \
    const V own = wasm_u16x8_extend_low_u8x16(wasm_u32x4_splat(mine)), keeps = wasm_i16x8_splat(256 - (mine >> 24)); const u8 how = hows[o]; u32 *to = stack + at + many * n; \
    if (many == 2) { *(u64 *)to = wasm_i64x2_extract_lane(over(wasm_u16x8_load8x8(to), own, keeps), 0); clears[at + 2 * n] = clears[at + 2 * n + 1] = how; } \
    else { *to = wasm_i32x4_extract_lane(over(wasm_u16x8_extend_low_u8x16(wasm_v128_load32_zero(to)), own, keeps), 0); clears[at + n] = how; } } }
  ONE(0) ONE(1) ONE(2) ONE(3)
#undef ONE
}
static inline void four_(int at, V vx, V vy, int many, V by, V wide, const u8 *noiseX, const u8 *noiseY) {
  if (EDGE == 0) { frayed(at, vx, vy, many, by, wide, noiseX, noiseY); return; }
  const V one = wasm_i32x4_splat(256), low = wasm_i32x4_splat(255), none = wasm_i32x4_splat(0);
  const V sx = wasm_i32x4_sub(vx, wasm_i32x4_splat(FINE >> 1)), sy = wasm_i32x4_sub(vy, wasm_i32x4_splat(FINE >> 1));
  const V o = wasm_i32x4_add(TIMES(wasm_i32x4_shr(sy, 16), wide), wasm_i32x4_shr(sx, 16));
  const u32 *q0 = dots + wasm_i32x4_extract_lane(o, 0), *q1 = dots + wasm_i32x4_extract_lane(o, 1), *q2 = dots + wasm_i32x4_extract_lane(o, 2), *q3 = dots + wasm_i32x4_extract_lane(o, 3);
  /* (the upper two dots of two look-ups in one, and the lower two) */
  const V a0 = wasm_v128_load64_lane(q1, wasm_v128_load64_zero(q0), 1), b0 = wasm_v128_load64_lane(q1 + tw, wasm_v128_load64_zero(q0 + tw), 1), a1 = wasm_v128_load64_lane(q3, wasm_v128_load64_zero(q2), 1), b1 = wasm_v128_load64_lane(q3 + tw, wasm_v128_load64_zero(q2 + tw), 1);
  if (!wasm_v128_any_true(wasm_v128_or(wasm_v128_or(a0, b0), wasm_v128_or(a1, b1)))) return;
  const V half_ = wasm_i32x4_splat(128), steep = wasm_i32x4_splat(EDGE);
#define EDGED(f) wasm_i32x4_min(wasm_i32x4_max(wasm_i32x4_add(TIMES(wasm_i32x4_sub(f, half_), steep), half_), none), one)
  const V fx = EDGED(wasm_v128_and(wasm_i32x4_shr(sx, 8), low)), fy = EDGED(wasm_v128_and(wasm_i32x4_shr(sy, 8), low)), gx = wasm_i32x4_sub(one, fx), gy = wasm_i32x4_sub(one, fy);
  const V w1 = wasm_u32x4_shr(TIMES(gx, gy), 8), w2 = wasm_u32x4_shr(TIMES(fx, gy), 8), w3 = wasm_u32x4_shr(TIMES(gx, fy), 8), w4 = wasm_i32x4_sub(wasm_i32x4_sub(wasm_i32x4_sub(one, w1), w2), w3);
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
  const V hx = wasm_i32x4_shr(wasm_i32x4_add(vx, TIMES(wasm_i32x4_extend_low_i16x8(wasm_i16x8_extend_low_i8x16(wasm_v128_load32_zero(noiseX))), by)), 16), hy = wasm_i32x4_shr(wasm_i32x4_add(vy, TIMES(wasm_i32x4_extend_low_i16x8(wasm_i16x8_extend_low_i8x16(wasm_v128_load32_zero(noiseY))), by)), 16);
  const V t = wasm_i32x4_add(TIMES(hy, wide), hx), is = wasm_i64x2_ne(wasm_i64x2_shuffle(own01, own01, 0, 1), none), is2 = wasm_i64x2_ne(own23, none);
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
/*
 * WHERE THERE IS ANYTHING AT ALL: for every four by four dots whether any of them is lit or hides (and the same of the fine fire's patches). From outside most of a picture's depths is empty sky (55 to 87 in 100 of it), and each of its runs was gone through like any other.
 */
EX(blocks) void blocks(const u32 *d, int w, int h, u8 *out) {
  const int across = (w + 3) >> 2;
  for (int y = 0; y < h; y += 4, out += across) for (int b = 0; b < across; b++) {
    u32 any = 0; for (int q = y; q < y + 4 && q < h; q++) for (int x = b * 4; x < b * 4 + 4 && x < w; x++) any |= d[q * w + x];
    out[b] = any != 0;
  }
}
static const u8 *some, *lits;
static inline int bound(f64 v, int most) { return v < 0 ? 0 : v > most ? most : (int)v; }
/* (all a run can read: the dot it is on and the next, half a dot aside at the most, and past the rim the last two there are) */
static int fiery;
static inline int bare(f64 x0, f64 y0, f64 x1, f64 y1) {
  const int l = bound((x0 < x1 ? x0 : x1) - 0.6, tw - 2) >> 2, r = bound((x0 < x1 ? x1 : x0) + 1.6, tw - 1) >> 2, b = bound((y0 < y1 ? y0 : y1) - 0.6, th - 2) >> 2, t = bound((y0 < y1 ? y1 : y0) + 1.6, th - 1) >> 2, across = (tw + 3) >> 2;
  fiery = 0;
  if (!lits) { for (int q = b; q <= t; q++) for (int p = l; p <= r; p++) if (some[q * across + p]) return 0; return 1; }
  u32 any = 0;
  for (int q = b; q <= t; q++) for (int p = l; p <= r; p++) { any |= some[q * across + p]; fiery |= lits[q * across + p]; }
  return (any | fiery) == 0;
}
/* one short run (`stackRun`) */
static void run(int i0, int i1, f64 x0, f64 y0, f64 px, f64 py, int j, int big) {
  /* (four numbers made whole at once, where none is past what fits: beyond it they come round again, as they do on the page) */
  const V from_ = wasm_f64x2_mul(wasm_f64x2_make(x0, y0), wasm_f64x2_splat(FINE)), step_ = wasm_f64x2_mul(wasm_f64x2_make(px, py), wasm_f64x2_splat(FINE)), most_ = wasm_f64x2_splat(2147480000.0);
  const int fits = wasm_i64x2_all_true(wasm_v128_and(wasm_f64x2_lt(wasm_f64x2_abs(from_), most_), wasm_f64x2_lt(wasm_f64x2_abs(step_), most_)));
  const V from4 = wasm_i32x4_trunc_sat_f64x2_zero(from_), step4 = wasm_i32x4_trunc_sat_f64x2_zero(step_);
  int x = fits ? wasm_i32x4_extract_lane(from4, 0) : whole(x0 * FINE), y = fits ? wasm_i32x4_extract_lane(from4, 1) : whole(y0 * FINE);
  f64 ax = __builtin_fabs(px), ay = __builtin_fabs(py), step = ax > ay ? ax : ay; if (!(step > 0.05)) step = 0.05;
  f64 b = 1 / step - 1.02; b = b > 0 ? b * 1.6 : 0; b = b < 1 ? b : 1;
  int blur = (int)((b * FINE) / 256 + 0.5), many = blur > 100 || big > 0 ? 2 : 1, half = many >> 1, dx = (fits ? wasm_i32x4_extract_lane(step4, 0) : whole(px * FINE)) * many, dy = (fits ? wasm_i32x4_extract_lane(step4, 1) : whole(py * FINE)) * many, turns = (i1 - i0 - 1) >> half;
  int x9 = x + dx * turns, y9 = y + dy * turns, aside = blur * 128 + FINE;
  /* (so long a step may go past all numbers and come back) */
  int inner = step < 64 && (((x < x9 ? x : x9) - aside) >> 16) >= 0 && (((y < y9 ? y : y9) - aside) >> 16) >= 0 && (((x < x9 ? x9 : x) + aside) >> 16) < tw && (((y < y9 ? y9 : y) + aside) >> 16) < th;
  int row = (many == 2 ? (j >> 1) & 63 : (j >> big) & 63) * 64, at = j * W + i0;
  fireRow = (j & 63) * 64;
  if (inner && blur > 60 && (i0 & 15) == 0 && ((i1 - i0) & (4 * many - 1)) == 0) {
    const int n = row + ((i0 >> half) & 63), all = (i1 - i0) >> half;
    int on[RUN]; u32 behind[RUN]; u8 clear[RUN]; const int lit = fireAt != 0 && fiery && patches(x, y, dx >> half, dy >> half, i1 - i0, i0, on);
    if (lit) { __builtin_memcpy(behind, stack + at, (i1 - i0) * 4); __builtin_memcpy(clear, clears + at, i1 - i0); }
    const V sideX = wasm_i32x4_make(0, dx, dx * 2, dx * 3), sideY = wasm_i32x4_make(0, dy, dy * 2, dy * 3), onX = wasm_i32x4_splat(dx * 4), onY = wasm_i32x4_splat(dy * 4), by = wasm_i32x4_splat(blur), wide = wasm_i32x4_splat(tw);
    V vx = wasm_i32x4_add(wasm_i32x4_splat(x), sideX), vy = wasm_i32x4_add(wasm_i32x4_splat(y), sideY);
    if (many == 2) for (int q = 0; q < all; q += 4, vx = wasm_i32x4_add(vx, onX), vy = wasm_i32x4_add(vy, onY)) four_(at + q * 2, vx, vy, 2, by, wide, (const u8 *)ASIDE_X + n + q, (const u8 *)ASIDE_Y + n + q);
    else for (int q = 0; q < all; q += 4, vx = wasm_i32x4_add(vx, onX), vy = wasm_i32x4_add(vy, onY)) four_(at + q, vx, vy, 1, by, wide, (const u8 *)ASIDE_X + n + q, (const u8 *)ASIDE_Y + n + q);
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
  const int smooth_ = blur > 60 && EDGE != 0;
  if (fireAt && inner) cells(i0, i1, at, x, y, dx, dy, many, half, blur, row, smooth_, 1, 1);
  else if (fireAt) cells(i0, i1, at, x, y, dx, dy, many, half, blur, row, smooth_, 0, 1);
  else if (inner && smooth_) cells(i0, i1, at, x, y, dx, dy, many, half, blur, row, 1, 1, 0);
  else if (inner) cells(i0, i1, at, x, y, dx, dy, many, half, blur, row, 0, 1, 0);
  else cells(i0, i1, at, x, y, dx, dy, many, half, blur, row, smooth_, 0, 0);
}
/*
 * The fine fire of a whole run, after its depth is laid: where a patch shows (`on`), its own dot stands there instead, before what was there (`behind`, `clear`). Four cells at once, and none of them asks which way to go: that nobody can guess, and it took longer than the sums.
 */
static void litOver(int at, int x, int y, int sx, int sy, const int *on, const u32 *behind, const u8 *clear) {
  const V none = wasm_i32x4_splat(0), side = wasm_i32x4_splat(fireK), part = wasm_i32x4_splat(65535), one = wasm_i32x4_splat(1), turn = wasm_u16x8_const(0, 0, 0, 255, 0, 0, 0, 255), light = wasm_u16x8_const(65535, 65535, 65535, 0, 65535, 65535, 65535, 0), low16 = wasm_u16x8_splat(255);
  V cx = wasm_i32x4_make(x, x + sx, x + sx * 2, x + sx * 3), cy = wasm_i32x4_make(y, y + sy, y + sy * 2, y + sy * 3); const V ex = wasm_i32x4_splat(sx * 4), ey = wasm_i32x4_splat(sy * 4);
  for (int i = 0; i < RUN; i += 4, cx = wasm_i32x4_add(cx, ex), cy = wasm_i32x4_add(cy, ey)) {
    const V patch = wasm_v128_load(on + i), lit = wasm_i32x4_ne(patch, none);
    const V q = wasm_i32x4_add(wasm_i32x4_mul(wasm_i32x4_add(wasm_i32x4_mul(wasm_i32x4_sub(wasm_i32x4_max(patch, one), one), side), wasm_u32x4_shr(wasm_i32x4_mul(wasm_v128_and(cy, part), side), 16)), side), wasm_u32x4_shr(wasm_i32x4_mul(wasm_v128_and(cx, part), side), 16));
    const int o0 = wasm_i32x4_extract_lane(q, 0), o1 = wasm_i32x4_extract_lane(q, 1), o2 = wasm_i32x4_extract_lane(q, 2), o3 = wasm_i32x4_extract_lane(q, 3);
    const V mine = wasm_u32x4_make(fireDots[o0], fireDots[o1], fireDots[o2], fireDots[o3]), was = wasm_v128_load(behind + i);
    const V laid = wasm_u8x16_narrow_i16x8(LAID(wasm_u16x8_extend_low_u8x16(was), wasm_u16x8_extend_low_u8x16(mine)), LAID(wasm_u16x8_extend_high_u8x16(was), wasm_u16x8_extend_high_u8x16(mine)));
    wasm_v128_store(stack + at + i, wasm_v128_bitselect(laid, wasm_v128_load(stack + at + i), lit));
    u8 *c = clears + at + i; const V were = wasm_v128_load32_zero(clear + i), now = wasm_v128_load32_zero(c), hows4 = wasm_u8x16_make(fireHows[o0], fireHows[o1], fireHows[o2], fireHows[o3], 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    const V bytes = wasm_i8x16_const(0, 4, 8, 12, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16), litB = wasm_i8x16_swizzle(lit, bytes), hasB = wasm_i8x16_swizzle(wasm_i32x4_ne(mine, none), bytes);
    wasm_v128_store32_lane(c, wasm_v128_bitselect(wasm_v128_bitselect(hows4, were, hasB), now, litB), 0);
  }
}
/*
 * A WHOLE RUN OF SIXTEEN GOT READY, across and down at once: getting them ready cost twice what looking them up did. The same sums as `bare` and `run`. (Dots 1.7 cells wide and more are blurred all the way, whatever their width: no need to ask how much.) False: not one of those, and nothing is touched.
 */
static inline int quickRun(V from, V to, int at, int j, int big) {
  const V last = wasm_i32x4_make(tw - 2, th - 2, tw - 1, th - 1), none = wasm_i32x4_splat(0);
  const V box = wasm_i32x4_shr(wasm_i32x4_min(wasm_i32x4_max(wasm_i64x2_shuffle(wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_sub(wasm_f64x2_pmin(from, to), wasm_f64x2_splat(0.6))), wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_add(wasm_f64x2_pmax(from, to), wasm_f64x2_splat(1.6))), 0, 2), none), last), 2);
  const int l = wasm_i32x4_extract_lane(box, 0), b = wasm_i32x4_extract_lane(box, 1), r = wasm_i32x4_extract_lane(box, 2), t = wasm_i32x4_extract_lane(box, 3), wide_ = (tw + 3) >> 2; u32 any = 0; fiery = 0;
  for (int q = b; q <= t && !(any && !lits); q++) for (int p = l; p <= r; p++) { any |= some[q * wide_ + p]; if (lits) fiery |= lits[q * wide_ + p]; }
  if ((any | fiery) == 0) return 1;
  const V step_ = wasm_f64x2_mul(wasm_f64x2_sub(to, from), wasm_f64x2_splat(1.0 / RUN)), widest = wasm_f64x2_splat(0.6), most_ = wasm_f64x2_splat(32000);
  if (!wasm_i64x2_all_true(wasm_v128_and(wasm_f64x2_lt(wasm_f64x2_abs(step_), widest), wasm_f64x2_lt(wasm_f64x2_abs(from), most_)))) return 0;
  const V at_ = wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_mul(from, wasm_f64x2_splat(FINE))), by_ = wasm_i32x4_shl(wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_mul(step_, wasm_f64x2_splat(FINE))), 1), end = wasm_i32x4_add(at_, wasm_i32x4_sub(wasm_i32x4_shl(by_, 3), by_)), aside = wasm_i32x4_splat(256 * 128 + FINE);
  const V in = wasm_v128_and(wasm_i32x4_ge(wasm_i32x4_shr(wasm_i32x4_sub(wasm_i32x4_min(at_, end), aside), 16), none), wasm_i32x4_lt(wasm_i32x4_shr(wasm_i32x4_add(wasm_i32x4_max(at_, end), aside), 16), wasm_i32x4_make(tw, th, 1 << 30, 1 << 30)));
  if (wasm_i64x2_extract_lane(in, 0) != -1) return 0;
  int on[RUN]; u32 behind[RUN]; u8 clear[RUN]; const int x = wasm_i32x4_extract_lane(at_, 0), y = wasm_i32x4_extract_lane(at_, 1), sx = wasm_i32x4_extract_lane(by_, 0) >> 1, sy = wasm_i32x4_extract_lane(by_, 1) >> 1;
  fireRow = (j & 63) * 64; const int lit = fiery && patches(x, y, sx, sy, RUN, at - j * W, on);
  if (lit) { __builtin_memcpy(behind, stack + at, sizeof(behind)); __builtin_memcpy(clear, clears + at, sizeof(clear)); }
  const int n = ((j >> 1) & 63) * 64 + ((at - j * W) >> 1 & 63); const V k = wasm_i32x4_const(0, 1, 2, 3), dx = wasm_i32x4_shuffle(by_, by_, 0, 0, 0, 0), dy = wasm_i32x4_shuffle(by_, by_, 1, 1, 1, 1), by = wasm_i32x4_splat(256), wide = wasm_i32x4_splat(tw);
  const V vx = wasm_i32x4_add(wasm_i32x4_shuffle(at_, at_, 0, 0, 0, 0), wasm_i32x4_mul(dx, k)), vy = wasm_i32x4_add(wasm_i32x4_shuffle(at_, at_, 1, 1, 1, 1), wasm_i32x4_mul(dy, k));
  four_(at, vx, vy, 2, by, wide, (const u8 *)ASIDE_X + n, (const u8 *)ASIDE_Y + n);
  four_(at + 8, wasm_i32x4_add(vx, wasm_i32x4_shl(dx, 2)), wasm_i32x4_add(vy, wasm_i32x4_shl(dy, 2)), 2, by, wide, (const u8 *)ASIDE_X + n + 4, (const u8 *)ASIDE_Y + n + 4);
  if (lit) litOver(at, x, y, sx, sy, on, behind, clear);
  return 1;
}
/* one depth over what is on the stack (`layDepth`). The net: `have` a row, `on`, `nx`, `ny` a place */
EX(depth) int depth(int w, int h, int first, int every, int big, int full_, int n0, int n1, int j0, int j1, u32 *stack_, u8 *clears_, const u32 *dots_, const u8 *hows_, const f32 *near, int tw_, int th_, int kw_, int kh_, u8 *have, u8 *on, f64 *nx, f64 *ny, const u8 *some_, const u8 *lits_) {
  some = some_; lits = lits_; W = w; full = full_; stack = stack_; clears = clears_; dots = dots_; hows = hows_; near_ = near; tw = tw_; th = th_; kw = kw_; kh = kh_;
  const int across = (w + RUN - 1) / RUN + 1; const f64 hw = w / 2.0, hh = h / 2.0; int looked = 0, j = first;
  if (j < j0) j += (j0 - first + every - 1) / every * every;
  for (; j <= j1; j += every) {
    int band = j / BAND;
    for (int q = band; q <= band + 1; q++) if (!have[q]) { have[q] = 1; int n = n0, o = q * across + n0; for (; n < n1; n += 2, o += 2) placed2(n * RUN + 0.5 - hw, (n + 1) * RUN + 0.5 - hw, hh - q * BAND - 0.5, on + o, nx + o, ny + o); if (n == n1) { on[o] = placed(n * RUN + 0.5 - hw, hh - q * BAND - 0.5); nx[o] = putX; ny[o] = putY; } }
    f64 b = hh - j - 0.5, down = (j - band * BAND) / (f64)BAND;
    /* (where one run ends the next begins) */
    int ends = -1; V there = wasm_f64x2_splat(0); const V down2 = wasm_f64x2_splat(down);
    for (int n = n0, p = band * across + n0; n < n1; n++, p++) {
      int start = n * RUN, stop = start + RUN < w ? start + RUN : w, o = p + across, many = on[p] + on[p + 1] + on[o] + on[o + 1];
      if (many == 0) continue;
      if (many == 4) {
#define PLACE(p, o) ({ const V a_ = wasm_f64x2_make(nx[p], ny[p]); wasm_f64x2_add(a_, wasm_f64x2_mul(wasm_f64x2_sub(wasm_f64x2_make(nx[o], ny[o]), a_), down2)); })
        const V from = ends == n ? there : PLACE(p, o), to = PLACE(p + 1, o + 1); ends = n + 1; there = to;
        looked += stop - start; if (stop - start == RUN && quickRun(from, to, j * w + start, j, big)) continue;
        const f64 x0 = wasm_f64x2_extract_lane(from, 0), y0 = wasm_f64x2_extract_lane(from, 1), x1 = wasm_f64x2_extract_lane(to, 0), y1 = wasm_f64x2_extract_lane(to, 1);
        if (!bare(x0, y0, x1, y1)) run(start, stop, x0, y0, (x1 - x0) / RUN, (y1 - y0) / RUN, j, big);
        continue;
      }
      int i = start, k0 = placed(i + 0.5 - hw, b); f64 x0 = putX, y0 = putY;
      while (i < stop) {
        int lengthy = stop - i, k = placed(i + lengthy + 0.5 - hw, b);
        while (lengthy > 1 && k != k0) { lengthy >>= 1; k = placed(i + lengthy + 0.5 - hw, b); }
        if (k0) { looked += lengthy; int same = k == k0; fiery = 1; run(i, i + lengthy, x0, y0, same ? (putX - x0) / lengthy : 0, same ? (putY - y0) / lengthy : 0, j, big); }
        i += lengthy; k0 = k; x0 = putX; y0 = putY;
      }
    }
  }
  return looked;
}
/* the rows of a stack wiped */
EX(wipe) void wipe(u32 *s, int w, int h, int first, int every) { for (int j = first; j < h; j += every) __builtin_memset(s + j * w, 0, w * 4); }
/* every other row of a stack is what lies between the two beside it (a half goes down in two cells and up in the next two, or it were darker on the whole); of crisp dots (`edges`) the one above it once more: what lies between two is a smear */
EX(between) void between(u32 *s, u8 *c, int w, int h, int first, int every) {
  const V low = wasm_i32x4_const(0x01010101, 0x01010101, 0, 0);
  for (int j = first + every; j < h; j += every * 2) {
    u32 *to = s + j * w; const u32 *a = to - w * every, *b = j + every < h && EDGE == 1 ? to + w * every : a; int i = 0;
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
      if (t >= FAINT) {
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
    const V said = EACH4(LEVELS, its), level = wasm_v128_and(wasm_i32x4_sub(wasm_u32x4_shr(said, 8), wasm_i32x4_lt(steps[big ? (i >> 2) & 1 : 0], wasm_v128_and(said, low))), wasm_i32x4_gt(t, wasm_i32x4_splat(FAINT - 1))), lit = wasm_i32x4_gt(level, none);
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

#undef ONE
#undef BEHIND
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
/* (told one by one which of them anybody looks at; the others are left as if they met nothing) */
static u8 ONLY[32768]; static int SOME = 0;
EX(only) u8 *only(int on) { SOME = on; return ONLY; }
EX(walk) void walk(int w, int h, int gap, int across, int down, int steps, int n, int dark, int two, f64 part, const u16 *cells1, int many1, const u16 *cells2, int many2, f32 *lines) {
  const int row = n * HAS, page = n * n * HAS; const f64 last = n - 1.001, wide = (n - 1) / 2.0, g = F[FORWARD], much = F[MUCH], near2 = F[NEAR2], span = F[SPAN], to_ = F[REACH];
  const f64 ox = F[CX] - F[BX], oy = F[CY] - F[BY_], oz = F[CZ] - F[BZ], inner = ox * ox + oy * oy + oz * oz - to_ * to_; f64 throws[TURNS + 2];
  const V no = ALL(0), yes = ALL(1), halves = ALL(0.5), cx = ALL(F[CX]), cy = ALL(F[CY]), cz = ALL(F[CZ]), wide2 = ALL(wide), last2 = ALL(last);
  f64 shares[MOST + 2]; for (int k = 0; k < steps + 2; k++) shares[k] = k / (f64)steps;
  for (int j = 0, o = 0; j < down; j++) for (int i = 0; i < across; i++, o += 4) {
    const f64 a = (i * gap - w / 2.0) / F[FOCAL], b = (h / 2.0 - j * gap) / F[FOCAL], q = 1 / __builtin_sqrt(1 + a * a + b * b);
    const f64 dx = (F[FX] + F[RX] * a + F[UX] * b) * q, dy = (F[FY] + F[RY] * a + F[UY] * b) * q, dz = (F[FZ] + F[RZ] * a + F[UZ] * b) * q;
    lines[o] = lines[o + 1] = lines[o + 2] = 0; lines[o + 3] = 1;
    if (SOME && !ONLY[j * across + i]) continue;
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
