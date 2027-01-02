/*
 * THE POSTS, way A: what a line of sight goes through as one comes down through a galaxy's disc (starfieldplus/posts-haze.ts). Four lines at a time.
 * Along each line some 8 to 20 stretches, short where the gas is thick or near, long where there is little. HOW MUCH lies in a stretch is worked out exactly: the disc thins out from its middle as e^(-height), so its sum
 * along a line is known and no stretch can step over it: no sheets, no gaps. WHAT lies there comes from HEARTH's own five maps; what is seen is coloured by HEARTH's own rule (`dress`), so both show one galaxy.
 * Made into starfieldplus/posts-haze-kernel.ts by Temp/posts/build-haze.sh.
 */
#include <wasm_simd128.h>
typedef unsigned char u8; typedef unsigned int u32; typedef int i32; typedef float f32; typedef double f64; typedef short i16;
extern u8 __heap_base;
#define SIDE 256
#define FOLDS 96
#define HEARTS 1024
#define LEVELS 512
#define V v128_t
#define F(v) wasm_f32x4_splat((f32)(v))
#define ADD wasm_f32x4_add
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
#define DIV wasm_f32x4_div
#define MIN wasm_f32x4_pmin
#define MAX wasm_f32x4_pmax
#define ABS wasm_f32x4_abs
#define SEL wasm_v128_bitselect
/* (UPTO: four numbers more a line: how much dust there is up to four distances, so that a sun is dimmed by what lies before it and by nothing else.) */
static f32 *P, *TABLE, *STEP, *SKY, *UPTO, *LUCK, *LIT, *BEFORE; static i16 *MAP[4]; static u8 *FOLD; static u32 *PIX; static i32 SKYROOM;
static u32 top_; static i32 luckw_, luckh_;
static u32 room(u32 bytes) { const u32 at = (top_ + 63) & ~63u; top_ = at + bytes; return at; }
/** Rooms, once: the numbers, the heart's table, the pattern, the maps at four finenesses (eight small numbers a place), the folds. */
__attribute__((export_name("open"))) i32 open_(void) {
  top_ = (u32)&__heap_base; const u32 p = room(256), t = room(HEARTS * 16), s = room(16 * LEVELS * 4); u32 m[4]; for (i32 k = 0; k < 4; k += 1) m[k] = room((SIDE >> k) * (SIDE >> k) * 16 + 64); const u32 f = room((FOLDS + 1) * (FOLDS + 1) * (FOLDS + 1) + 64);
  const u32 have = __builtin_wasm_memory_size(0) * 65536u; if (top_ > have && __builtin_wasm_memory_grow(0, (top_ - have + 65535) >> 16) == (u32)-1) return 0;
  P = (f32 *)p; TABLE = (f32 *)t; STEP = (f32 *)s; for (i32 k = 0; k < 4; k += 1) MAP[k] = (i16 *)m[k]; FOLD = (u8 *)f; return 1;
}
static u32 base_;
/** ...and by the window: what each line saw (`many` of them), the picture. */
__attribute__((export_name("window"))) i32 window_(i32 many, i32 cells) {
  if (!base_) base_ = top_; top_ = base_; const u32 a = room((u32)many * 16 + 64), b = room((u32)cells * 4 + 64), u_ = room((u32)many * 16 + 64), l_ = room((u32)(cells + 4096) * 4 * 2), e_ = room((u32)many * 16 + 64), b_ = room((u32)cells / 4 + 16384);
  const u32 have = __builtin_wasm_memory_size(0) * 65536u; if (top_ > have && __builtin_wasm_memory_grow(0, (top_ - have + 65535) >> 16) == (u32)-1) return 0;
  SKY = (f32 *)a; PIX = (u32 *)b; UPTO = (f32 *)u_; LUCK = (f32 *)l_; LIT = (f32 *)e_; BEFORE = (f32 *)b_; luckw_ = 0; SKYROOM = many; return 1;
}
__attribute__((export_name("at"))) i32 at_(i32 what) { return what == 0 ? (i32)P : what == 1 ? (i32)TABLE : what == 2 ? (i32)STEP : what == 3 ? (i32)MAP[0] : what == 4 ? (i32)FOLD : what == 5 ? (i32)SKY : what == 7 ? (i32)UPTO : what == 8 ? (i32)BEFORE : (i32)PIX; }
/** The coarser maps out of the finest: each place the mean of four. */
__attribute__((export_name("coarser"))) void coarser(void) {
  for (i32 k = 1; k < 4; k += 1) { const i32 n = SIDE >> k, was = n * 2; for (i32 y = 0; y < n; y += 1) for (i32 x = 0; x < n; x += 1) for (i32 c = 0; c < 8; c += 1) { const i16 *q = MAP[k - 1] + ((y * 2) * was + x * 2) * 8 + c; MAP[k][(y * n + x) * 8 + c] = (i16)((q[0] + q[8] + q[was * 8] + q[was * 8 + 8] + 2) >> 2); } }
}
/** e to so much under nothing. */
static inline V expOf(V x) {
  const V z = MUL(MAX(x, F(-14)), F(1.44269504)), i = wasm_f32x4_floor(z), f = SUB(z, i), p = ADD(F(1), MUL(f, ADD(F(0.695976), MUL(f, ADD(F(0.224940), MUL(f, F(0.0790210)))))));
  return wasm_i32x4_add(p, wasm_i32x4_shl(wasm_i32x4_trunc_sat_f32x4(i), 23));
}
/** One place of the maps (eight numbers, small whole ones), between its squares. */
static inline V placeOf(i32 k, f32 x, f32 z) {
  const i32 n = SIDE >> k; const f32 u = x * n - 0.5f, v = z * n - 0.5f; i32 U = (i32)u, W = (i32)v; if (!(u >= 0 && v >= 0 && U < n - 1 && W < n - 1)) return wasm_i32x4_const_splat(0);
  const i32 p = (i32)((u - U) * 32767), q = (i32)((v - W) * 32767); const i16 *at = MAP[k] + (W * n + U) * 8; const V a = wasm_v128_load(at), b = wasm_v128_load(at + 8), c = wasm_v128_load(at + n * 8), d = wasm_v128_load(at + n * 8 + 8), pp = wasm_i16x8_splat(p), qq = wasm_i16x8_splat(q);
  const V e = wasm_i16x8_add(a, wasm_i16x8_q15mulr_sat(wasm_i16x8_sub(b, a), pp)), g = wasm_i16x8_add(c, wasm_i16x8_q15mulr_sat(wasm_i16x8_sub(d, c), pp)); return wasm_i16x8_add(e, wasm_i16x8_q15mulr_sat(wasm_i16x8_sub(g, e), qq));
}
/** The folds at four places (in blocks), 0 to 1, between their squares. (The block is kept a place wider each way, its first place again: two neighbours are one load, and nothing has to go round.) */
#define WIDE_ (FOLDS + 1)
static inline V foldsOf(V x, V y, V z) {
  x = MUL(SUB(x, wasm_f32x4_floor(x)), F(FOLDS - 0.001)); y = MUL(SUB(y, wasm_f32x4_floor(y)), F(FOLDS - 0.001)); z = MUL(SUB(z, wasm_f32x4_floor(z)), F(FOLDS - 0.001));
  const V i = wasm_i32x4_trunc_sat_f32x4(x), j = wasm_i32x4_trunc_sat_f32x4(y), k = wasm_i32x4_trunc_sat_f32x4(z), at = wasm_i32x4_add(i, wasm_i32x4_add(wasm_i32x4_mul(j, wasm_i32x4_const_splat(WIDE_)), wasm_i32x4_mul(k, wasm_i32x4_const_splat(WIDE_ * WIDE_))));
  const V u = SUB(x, wasm_f32x4_convert_i32x4(i)), v = SUB(y, wasm_f32x4_convert_i32x4(j)), w = SUB(z, wasm_f32x4_convert_i32x4(k));
  const u8 *a = FOLD + wasm_i32x4_extract_lane(at, 0), *b = FOLD + wasm_i32x4_extract_lane(at, 1), *c = FOLD + wasm_i32x4_extract_lane(at, 2), *d = FOLD + wasm_i32x4_extract_lane(at, 3);
#define PAIRS(o) wasm_u16x8_load8x8_(a + (o), b + (o), c + (o), d + (o))
#define wasm_u16x8_load8x8_(p, q, r, s) ({ V l_ = wasm_v128_load16_splat(p); l_ = wasm_v128_load16_lane(q, l_, 1); l_ = wasm_v128_load16_lane(r, l_, 2); l_ = wasm_v128_load16_lane(s, l_, 3); wasm_u16x8_extend_low_u8x16(l_); })
  // (Along x: the two of a pair times what each counts, added: whole numbers.)
  const V u8_ = wasm_i32x4_trunc_sat_f32x4(MUL(u, F(256))), uu = wasm_v128_or(wasm_i32x4_sub(wasm_i32x4_const_splat(256), u8_), wasm_i32x4_shl(u8_, 16));
#define ALONG(o) wasm_f32x4_convert_i32x4(wasm_i32x4_dot_i16x8(PAIRS(o), uu))
  const V A = ALONG(0), B = ALONG(WIDE_), C = ALONG(WIDE_ * WIDE_), D = ALONG(WIDE_ * WIDE_ + WIDE_), E = ADD(A, MUL(SUB(B, A), v)), G = ADD(C, MUL(SUB(D, C), v));
  return MUL(ADD(E, MUL(SUB(G, E), w)), F(1 / 65280.0));
}
static inline i32 at1024(f32 v) { return v > HEARTS - 1 ? HEARTS - 1 : (i32)v; }
static inline V clamp01(V v) { return MIN(MAX(v, F(0)), F(1)); }
/** How many stretches the last picture had, four lines each. */
static i32 WORK; __attribute__((export_name("work"))) i32 work(void) { return WORK; }
/**
 * The lines of rows `from`, `from + every`, ... of W x H of them. P: 0 to 2 where the eye is, 3 to 5 straight ahead, 6 to 8 one line across, 9 to 11 one line up, 12 one over the maps' box, 13 the disc's edge squared,
 * 14 how flat the heart, 15 its reach, 16 to 33 the six inks (old, blue, white, birth, cold, dust's own), 34 all: how thick the dust.
 */
/* The clouds: how many blocks of folds lie over a radius of the galaxy (and over its height), from what thickness on there is gas, how fast it thickens; NA and LA keep their gas and their light at a mean of one
   (Temp/posts2/folds.cjs works them out); FB: the small folds in what the great ones have left. */
#ifndef FA
#define FA 2.2f
#define FAY 5.0f
#define PA 0.38f
#define QA 2.3f
#define NA 2.4944f
#define LA 3.0449f
#define FB 9.0f
#endif
/* The smooth maps are looked up in every stretch: once for three saved a sixth of the time, and brought the flicker back. */
#ifndef GROUP
#define GROUP 1
#endif
#ifndef FROM_
#define FROM_ 0.08f
#define FULL_ 0.42f
#endif
#ifndef FADES
#define FADES 3.2
#endif
#define OLD_ 0.045f
#define TALL 0.15f
__attribute__((export_name("march"))) void march(i32 W, i32 H, i32 from, i32 every) {
  const f32 ox = P[0], oy = P[1], oz = P[2], box = P[12], flat = P[14]; const V Ox = F(ox), Oy = F(oy), Oz = F(oz), K = F(box), half = F(0.5), one = F(1), zero = F(0); WORK = 0;
  const f32 steps_ = flat > 0 ? HEARTS / __builtin_sqrtf(P[15]) : 0, reach4 = P[15] * P[15];
  const V arms_ = wasm_f32x4_gt(F(P[50]), F(0)); const V thickness = F(P[34]), lumpy = F(P[35]), pix = F(P[36]);
  for (i32 y = from; y < H; y += every) for (i32 x0 = 0; x0 < W; x0 += 4) {
    const f32 up = H * 0.5f - y - 0.5f; const V X = ADD(F(x0 + 0.5f - W * 0.5f), wasm_f32x4_const(0, 1, 2, 3));
    V dx = ADD(F(P[3] + up * P[9]), MUL(X, F(P[6]))), dy = ADD(F(P[4] + up * P[10]), MUL(X, F(P[7]))), dz = ADD(F(P[5] + up * P[11]), MUL(X, F(P[8])));
    const V l = DIV(one, wasm_f32x4_sqrt(ADD(ADD(MUL(dx, dx), MUL(dy, dy)), MUL(dz, dz)))); dx = MUL(dx, l); dy = MUL(dy, l); dz = MUL(dz, l);
    // (Never quite level: then the sums by height would have nothing to go by.)
    dy = SEL(SEL(F(-1.5e-3), F(1.5e-3), wasm_f32x4_lt(dy, zero)), dy, wasm_f32x4_lt(ABS(dy), F(1.5e-3)));
    const V iy = DIV(one, dy), slow = ABS(iy);
    // Where the line is in the disc: between its two faces, inside its edge.
    const V p = MUL(SUB(F(TALL), Oy), iy), q = MUL(SUB(F(-TALL), Oy), iy); V t = MAX(F(0.003), MIN(p, q)), t1 = MAX(p, q);
    const V A = ADD(MUL(dx, dx), MUL(dz, dz)), B = ADD(MUL(Ox, dx), MUL(Oz, dz)), D = SUB(MUL(B, B), MUL(A, F(ox * ox + oz * oz - P[13]))), root = wasm_f32x4_sqrt(MAX(D, zero)), ia = DIV(one, A);
    t = MAX(t, MUL(SUB(wasm_f32x4_neg(B), root), ia)); t1 = SEL(MIN(t1, MUL(SUB(root, B), ia)), zero, wasm_f32x4_gt(D, zero));
    t1 = MIN(t1, F(P[48]));
    // The heart: how near the line passes it, and what still comes through before it and behind it.
    const V th = wasm_f32x4_neg(ADD(ADD(MUL(Ox, dx), MUL(Oy, dy)), MUL(Oz, dz))), h0 = SUB(th, F(0.035)), h1 = ADD(th, F(0.035)); V seen0 = one, seen1 = one;
    V tau = zero, T = one, sO = zero, sM = zero, sY = zero, sF = zero, sG = zero, sD = zero; V Y0 = ADD(Oy, MUL(dy, t)), e0 = expOf(MUL(ABS(Y0), F(-1 / OLD_)));
    V up0 = zero, up1 = zero, up2 = zero, up3 = zero; V go = wasm_f32x4_lt(t, t1); V m[4] = {zero, zero, zero, zero};
    for (i32 s = 0; s < 160 && wasm_v128_any_true(go); s += 1) {
      WORK += 1;
      // As long as a share of the way so far, and never past the next of a few heights that are the galaxy's own (thin near its middle, wide where there is little): so what is asked for stands still in the galaxy as the
      // eye goes by. By how far one has come alone, the places asked slid through the gas, and every picture was another one. (P[47]: but low in the gas oneself, where the heights would be seen as streaks, they count for less and less.)
      const V fall = SEL(Y0, wasm_f32x4_neg(Y0), wasm_f32x4_lt(dy, zero)); V to = F(-TALL - 1);
#define LEVEL(v) to = SEL(F(v), to, wasm_f32x4_gt(fall, F((v) + 1e-5)))
      LEVEL(-4.0f * P[40]); LEVEL(-1.8f * P[40]); LEVEL(-P[39]); LEVEL(P[39]); LEVEL(1.8f * P[40]); LEVEL(4.0f * P[40]);
      // (P[49]: how much of that length. A line asked too seldom guesses the clouds between two places, and guesses otherwise in every picture: that was the flicker. A fifth, on fewer lines.)
      const V whole_ = ADD(F(0.006), MUL(t, F(P[37])));
      V next = MIN(MIN(ADD(t, MUL(F(P[49]), whole_)), ADD(t, MUL(MAX(MAX(F(1e-5), SUB(fall, to)), MUL(F(P[47]), ADD(F(0.012), ABS(Y0)))), slow))), t1);
      const V mid = MUL(ADD(t, next), half), Xm = ADD(Ox, MUL(dx, mid)), Zm = ADD(Oz, MUL(dz, mid)), Ym = ADD(Oy, MUL(dy, mid)), Y1 = ADD(Oy, MUL(dy, next)), long_ = SUB(next, t);
      const V e1 = expOf(MUL(ABS(Y1), F(-1 / OLD_)));
      // How much of each layer is in it: the old suns', and those of a third and a quarter of their height.
#define PART(a, b) SEL(SUB(F(2), ADD(a, b)), ABS(SUB(a, b)), wasm_f32x4_lt(MUL(Y0, Y1), zero))
      const V a3 = MUL(MUL(e0, e0), e0), b3 = MUL(MUL(e1, e1), e1), a4 = MUL(a3, e0), b4 = MUL(b3, e1), w = MUL(slow, wasm_v128_and(half, go)), cO = MUL(PART(e0, e1), w), cY = MUL(PART(a3, b3), w), cG = MUL(PART(a4, b4), w);
      // The place: the maps, as fine as the stretch is long.
      if (s % GROUP == 0) { const V span = MUL(MUL(F(P[49]), whole_), F(GROUP)), wide = MAX(MUL(span, F(0.35)), MUL(mid, pix)), am = GROUP == 1 ? mid : MIN(ADD(t, MUL(span, half)), t1); f32 us[4], vs[4], ws[4]; wasm_v128_store(us, ADD(MUL(ADD(Ox, MUL(dx, am)), K), half)); wasm_v128_store(vs, ADD(MUL(ADD(Oz, MUL(dz, am)), K), half)); wasm_v128_store(ws, wide); const i32 on = wasm_i32x4_bitmask(go); for (i32 c = 0; c < 4; c += 1) m[c] = on >> c & 1 ? placeOf(ws[c] < 0.016f ? 0 : ws[c] < 0.032f ? 1 : ws[c] < 0.064f ? 2 : 3, us[c], vs[c]) : zero; }
      const V n0 = wasm_i16x8_shuffle(m[0], m[1], 0, 8, 1, 9, 2, 10, 3, 11), n1 = wasm_i16x8_shuffle(m[2], m[3], 0, 8, 1, 9, 2, 10, 3, 11), n2 = wasm_i16x8_shuffle(m[0], m[1], 4, 12, 5, 13, 6, 14, 7, 15), n3 = wasm_i16x8_shuffle(m[2], m[3], 4, 12, 5, 13, 6, 14, 7, 15);
      // (n0: old a, b, middling a, b, young a, b, births a, b; n1 the same of c, d; n2 and n3: gas, light on it.)
      const V S = F(1 / 1024.0);
#define OF(p, q, k) MUL(wasm_f32x4_convert_i32x4(wasm_i32x4_extend_low_i16x8(wasm_i16x8_shuffle(p, q, k, k + 1, k + 8, k + 9, 0, 0, 0, 0))), S)
      const V mO = OF(n0, n1, 0), mM = OF(n0, n1, 2), mY = OF(n0, n1, 4), mF = OF(n0, n1, 6), mG = OF(n2, n3, 0), mC = OF(n2, n3, 2);
      // Its own roughness: great folds, and small ones in what they have left, each only where a stretch is no longer than they are.
      V lump = one, lit = one;
      const V some = wasm_v128_and(wasm_f32x4_gt(ADD(mG, mY), F(0.02)), wasm_f32x4_gt(ADD(cG, cY), F(0.002)));
      if (wasm_v128_any_true(wasm_v128_and(some, go))) {
        const V a = foldsOf(MUL(Xm, F(FA)), MUL(Ym, F(FAY)), MUL(Zm, F(FA))), size = MAX(whole_, MUL(mid, MUL(pix, F(2)))), r1 = MUL(size, F(P[46] * (FA / 3.7f))), r2 = MUL(size, F(P[46] * (FB / 3.7f))), k1 = MUL(lumpy, DIV(one, ADD(one, MUL(r1, r1)))), k2 = MUL(lumpy, DIV(one, ADD(one, MUL(r2, r2))));
        const V b = !wasm_v128_any_true(wasm_f32x4_gt(k2, F(0.12))) ? F(0.6086) : foldsOf(ADD(MUL(Xm, F(FB)), MUL(a, F(0.3))), MUL(Ym, F(FB * 1.31f)), SUB(MUL(Zm, F(FB)), MUL(a, F(0.3))));
        // (Each has a mean of one, so that seen from far it changes nothing.)
        const V s_ = clamp01(MUL(SUB(a, F(PA)), F(QA))), n1_ = MUL(s_, F(NA)), n2_ = MUL(MUL(b, b), F(2.7)), c1_ = MUL(MUL(s_, s_), F(LA)), c2_ = MUL(MUL(b, MUL(b, b)), F(3.7));
        lump = MUL(ADD(one, MUL(SUB(n1_, one), k1)), ADD(one, MUL(SUB(n2_, one), k2))); lit = MUL(ADD(one, MUL(SUB(c1_, one), k1)), ADD(one, MUL(SUB(c2_, one), k2)));
      }
      // (No gas right at the eye: one stands in a small clear place.)
      const V clear = clamp01(MUL(SUB(mid, F(0.02)), F(14)));
      const V gas = MUL(MUL(MUL(mG, cG), lump), clear), far_ = clamp01(MUL(SUB(mid, F(FROM_)), F(1 / (FULL_ - FROM_)))) /* (P[50]: with GALAXY ARMS. Near by, the light of births and young suns is in the lit clouds, which have folds: here it would be a field without any.) */, young = MUL(MUL(mY, cY), MUL(lit, SEL(MUL(clear, ADD(F(0.12f), MUL(F(0.88f), far_))), clear, arms_))), fire = MUL(MUL(mF, cY), MUL(MUL(lit, lit), SEL(MUL(clear, ({ const V ff_ = clamp01(MUL(SUB(mid, F(0.2f)), F(1 / (0.9f - 0.2f)))); MUL(ff_, ff_); })), clear, arms_))), d = MUL(gas, thickness), T1 = expOf(wasm_f32x4_neg(ADD(tau, d))), Tm = MUL(ADD(T, T1), half);
      sO = ADD(sO, MUL(MUL(mO, cO), Tm)); sM = ADD(sM, MUL(MUL(mM, cY), Tm)); sY = ADD(sY, MUL(young, Tm)); sF = ADD(sF, MUL(fire, Tm)); sG = ADD(sG, MUL(MUL(MUL(gas, mC), SEL(ADD(F(P[53]), MUL(SUB(one, F(P[53])), clamp01(MUL(SUB(mid, F(P[51])), F(P[52]))))), one, arms_)), Tm)); sD = ADD(sD, MUL(gas, Tm));
      { const V step_ = DIV(d, MAX(long_, F(1e-6)));
#define UPTO_(u, at) u = ADD(u, MUL(step_, MAX(zero, MIN(long_, SUB(F(at), t)))))
        UPTO_(up0, 0.07f); UPTO_(up1, 0.2f); UPTO_(up2, 0.5f); UPTO_(up3, 1.2f); }
      tau = ADD(tau, d); T = T1;
      seen0 = SEL(T, seen0, wasm_v128_and(go, wasm_f32x4_lt(next, h0))); seen1 = SEL(T, seen1, wasm_v128_and(go, wasm_f32x4_lt(t, h1)));
      t = next; Y0 = Y1; e0 = e1; go = wasm_v128_and(go, wasm_v128_and(wasm_f32x4_lt(t, SUB(t1, F(1e-5))), wasm_f32x4_lt(tau, F(4.5))));
    }
    // HEARTH's own colours of that (`dress` in hearth.ts), but that what hides and what lies behind is known here.
    // (Near by, young light and births are drawn in, or a cloud one stands beside is one white sheet: P[42], P[43].)
    const V yy = DIV(sY, ADD(one, MUL(sY, F(P[42])))), few0 = MIN(sF, F(24)), few = DIV(few0, ADD(one, MUL(few0, F(P[43]))));
    const V fO = MUL(sO, F(P[44])), fB = MUL(yy, F(0.42 * P[45])), fW = ADD(MUL(sM, F(0.085)), MUL(MUL(yy, yy), F(0.035))), fF = MUL(F(0.121), MUL(few, wasm_f32x4_sqrt(few)));
    V c[3]; for (i32 q = 0; q < 3; q += 1) c[q] = ADD(ADD(MUL(F(P[16 + q]), fO), MUL(F(P[19 + q]), fB)), ADD(MUL(F(P[22 + q]), fW), MUL(F(P[25 + q]), fF)));
    const V L = ADD(ADD(MUL(c[0], F(0.35)), MUL(c[1], F(0.45))), ADD(MUL(c[2], F(0.2)), F(1e-6))), toe = DIV(L, ADD(L, F(P[41])));
    // (The squeeze: asinh(L) / asinh(12) / L * 1.36, by its logarithm.)
    f32 ls[4], ks[4]; wasm_v128_store(ls, L); for (i32 k = 0; k < 4; k += 1) { const f32 v = ls[k] + __builtin_sqrtf(ls[k] * ls[k] + 1); union { f32 f; i32 i; } b_; b_.f = v; const i32 ex = (b_.i >> 23) - 127; b_.i = (b_.i & 0x7fffff) | 0x3f800000; const f32 z = b_.f - 1, lg = ex * 0.6931472f + z * (0.9996f + z * (-0.4918f + z * (0.2895f + z * (-0.1361f + z * 0.0322f)))); ks[k] = lg * (1.36f / 3.17978f) / ls[k]; }
    const V k_ = MUL(wasm_v128_load(ks), toe), g_ = MIN(sG, F(1.6)), cold = MUL(F(P[38]), MUL(wasm_f32x4_sqrt(g_), DIV(g_, ADD(g_, F(P[41])))));
    V hr = zero, hg = zero, hb = zero; { const V fy = MUL(dy, F(flat)), py = F(oy * flat), cx = SUB(MUL(py, dz), MUL(Oz, fy)), cy = SUB(MUL(Oz, dx), MUL(Ox, dz)), cz = SUB(MUL(Ox, fy), MUL(py, dx)), near = DIV(ADD(ADD(MUL(cx, cx), MUL(cy, cy)), MUL(cz, cz)), ADD(ADD(MUL(dx, dx), MUL(fy, fy)), MUL(dz, dz))); const i32 on = flat > 0 ? wasm_i32x4_bitmask(wasm_f32x4_lt(near, F(reach4))) : 0;
      if (on) { f32 n[4], a[4], b[4], r[4]; wasm_v128_store(n, near); for (i32 q = 0; q < 4; q += 1) { const f32 *at = on >> q & 1 ? TABLE + at1024(__builtin_sqrtf(__builtin_sqrtf(n[q])) * steps_) * 4 : TABLE + (HEARTS - 1) * 4; r[q] = at[0]; a[q] = at[1]; b[q] = at[2]; if (!(on >> q & 1)) r[q] = a[q] = b[q] = 0; } // (In its light oneself, one looks out through the part of it that lies ahead: half of it, looking past it square.)
        const V ahead = MUL(half, ADD(one, DIV(th, wasm_f32x4_sqrt(ADD(ADD(MUL(th, th), near), F(1e-4)))))), least = MUL(clamp01(SUB(one, MUL(ABS(th), F(1.7f)))), F(0.25)), comes = MUL(ADD(least, MUL(SUB(one, least), MUL(ADD(seen0, seen1), half))), ahead); /* (Come near it, it burns through the mist.) */ hr = MUL(wasm_v128_load(r), comes); hg = MUL(wasm_v128_load(a), comes); hb = MUL(wasm_v128_load(b), comes); } }
    V out[4]; const V heart[3] = {hr, hg, hb};
    for (i32 q = 0; q < 3; q += 1) { V v = MUL(c[q], k_); v = ADD(v, MUL(MUL(F(P[28 + q]), cold), MAX(zero, SUB(one, MUL(v, F(1.2)))))); v = MUL(v, F(200)); v = ADD(v, MUL(heart[q], MAX(zero, SUB(one, MUL(v, F(1 / 420.0)))))); out[q] = v; } out[3] = tau;
    const V a = wasm_i32x4_shuffle(out[0], out[1], 0, 4, 1, 5), b = wasm_i32x4_shuffle(out[2], out[3], 0, 4, 1, 5), e = wasm_i32x4_shuffle(out[0], out[1], 2, 6, 3, 7), g = wasm_i32x4_shuffle(out[2], out[3], 2, 6, 3, 7);
    { f32 u0[4], u1[4], u2[4], u3[4]; wasm_v128_store(u0, up0); wasm_v128_store(u1, up1); wasm_v128_store(u2, up2); wasm_v128_store(u3, up3); f32 *to = UPTO + (y * W + x0) * 4; for (i32 q = 0; q < 4 && x0 + q < W; q += 1) { to[q * 4] = u0[q]; to[q * 4 + 1] = u1[q]; to[q * 4 + 2] = u2[q]; to[q * 4 + 3] = u3[q]; } }
    f32 *at = SKY + (y * W + x0) * 4; const V r4[4] = {wasm_i64x2_shuffle(a, b, 0, 2), wasm_i64x2_shuffle(a, b, 1, 3), wasm_i64x2_shuffle(e, g, 0, 2), wasm_i64x2_shuffle(e, g, 1, 3)}; for (i32 q = 0; q < 4 && x0 + q < W; q += 1) wasm_v128_store(at + q * 4, r4[q]);
  }
}
/**
 * While the view moves every second row of lines is the last picture's: where it has moved by more than a line's width or so, each of those goes over to what its two new neighbours have, or the picture is combed; where it
 * has hardly moved they stand, or it would flicker. By row, for near gas goes by quicker than far. `from`: the first new row; `turned`, `gone`: how far the view has turned and the eye has gone since, in lines' widths (of a line one off).
 */
__attribute__((export_name("mend"))) void mend(i32 W, i32 H, i32 from, f32 turned, f32 gone) {
  const V half = F(0.5f); const f32 high = __builtin_fabsf(P[1]) + 0.02f;
  for (i32 y = 1 - from; y < H; y += 2) {
    const f32 up = H * 0.5f - y - 0.5f, down = __builtin_fabsf(P[4] + up * P[10]); f32 away = high / (down < 0.01f ? 0.01f : down); away = away < 0.05f ? 0.05f : away; const f32 much = (turned + gone / away - 0.9f) * (1 / 0.2f); if (much <= 0) continue; const V M = F(much > 1 ? 1 : much);
    f32 *row = SKY + y * W * 4; const f32 *a = y > 0 ? row - W * 4 : row + W * 4, *b = y < H - 1 ? row + W * 4 : row - W * 4; for (i32 i = 0; i < W * 4; i += 4) { const V was = wasm_v128_load(row + i), now = MUL(ADD(wasm_v128_load(a + i), wasm_v128_load(b + i)), half); wasm_v128_store(row + i, ADD(was, MUL(SUB(now, was), M))); }
  }
}
/** How bright all the lines are together, 0 to 1. */
__attribute__((export_name("level"))) f32 level_(i32 many) { V sum = F(0); for (i32 i = 0; i < many; i += 1) sum = ADD(sum, MIN(wasm_v128_load(SKY + i * 4), F(255))); return (wasm_f32x4_extract_lane(sum, 0) * 0.3f + wasm_f32x4_extract_lane(sum, 1) * 0.5f + wasm_f32x4_extract_lane(sum, 2) * 0.2f) / (many * 255.0f); }
/** Up to the dots (`by` to a line), evenly between lines, in the page's 4 x 4 pattern in twenty steps; `share` of it over what is there, of which `veil` goes, however dark the march is there: so one passes into the other as light does; `opens`: how far the eye is open. */
/** Each dot's own luck, once for a window. */
static void lucky(i32 w, i32 h) {
  if (luckw_ == w && luckh_ == h) return; luckw_ = w; luckh_ = h; for (i32 y = 0; y < h; y += 1) for (i32 x0 = 0; x0 < w; x0 += 4) {
      V luck_ = wasm_i32x4_mul(wasm_i32x4_add(wasm_i32x4_splat((i32)((u32)x0 * 0x1f123bb5u + (u32)y * 0x5f356495u)), wasm_i32x4_make(0, 0x1f123bb5, 0x3e24776a, 0x5d36b31f)), wasm_i32x4_const_splat(0x2c1b3c6d)); luck_ = wasm_v128_xor(luck_, wasm_u32x4_shr(luck_, 15)); luck_ = wasm_i32x4_mul(luck_, wasm_i32x4_const_splat(0x297a2d39));
      wasm_v128_store(LUCK + y * ((w + 3) & ~3) + x0, SUB(MUL(wasm_f32x4_convert_i32x4(wasm_u32x4_shr(luck_, 12)), F(1 / 1048576.0)), F(0.5))); }
}
/** Down to whole numbers, for those from nought to some millions: the browser's own way has to mind all others, and takes three times as long. */
static inline V down(V v) { return wasm_i32x4_sub(ADD(wasm_f32x4_trunc(v), F(8388608.0f)), wasm_i32x4_const_splat(0x4b000000)); }
/** For every four dots of a row, the same in all rows: between which two lines they lie (none: not all between the same two), and how far from the one to the other. */
#define COLUMNS 2048
static i32 BETWEEN[COLUMNS]; static V ALONG_[COLUMNS];
static void columns(i32 w, i32 W, f32 inv) {
  for (i32 x0 = 0; x0 < w && x0 < COLUMNS * 4; x0 += 4) { const f32 a_ = (x0 + 0.5f) * inv - 0.5f, b_ = (x0 + 3 + 0.5f) * inv - 0.5f; const i32 one_ = (i32)a_; BETWEEN[x0 >> 2] = a_ >= 0 && b_ <= W - 1.001f && one_ == (i32)b_ ? one_ : -1; ALONG_[x0 >> 2] = SUB(SUB(MUL(ADD(F(x0), wasm_f32x4_const(0.5f, 1.5f, 2.5f, 3.5f)), F(inv)), F(0.5f)), F(one_)); }
}
/** Three colours of four dots, each a whole number that may run over, packed (what is over the top is the top). */
static inline V packed(V r, V g, V b) { const V rg = wasm_i16x8_narrow_i32x4(r, g), ba = wasm_i16x8_narrow_i32x4(b, wasm_i32x4_const_splat(255)), all = wasm_u8x16_narrow_i16x8(rg, ba); return wasm_i8x16_shuffle(all, all, 0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15); }
__attribute__((export_name("lay"))) void lay(i32 w, i32 h, i32 W, i32 H, f32 by, f32 share, u32 ground, f32 veil, f32 opens, f32 hides) {
  lucky(w, h); const f32 *EYED = SKY;
  /* (How far the eye is open, once for each line, not for each dot. Closing, it leaves the brightest as bright: a white heart went grey.) */
  if (opens != 1) { EYED = LIT; for (i32 n = 0; n < W * H; n += 1) { const V c = wasm_v128_load(SKY + n * 4); const f32 r_ = wasm_f32x4_extract_lane(c, 0), g_ = wasm_f32x4_extract_lane(c, 1), b_ = wasm_f32x4_extract_lane(c, 2); f32 m = (r_ > g_ ? (r_ > b_ ? r_ : b_) : (g_ > b_ ? g_ : b_)) * (1 / 255.0f); m = m > 1 ? 1 : m; const f32 o = opens < 1 ? opens + (1 - opens) * m * m * m * m : opens; wasm_v128_store(LIT + n * 4, MUL(c, F(o))); } }
  const f32 inv = 1 / by; const V low = wasm_i32x4_const_splat(255), full = wasm_i32x4_const_splat((i32)0xff000000), Ground = wasm_i32x4_splat((i32)ground), Share = F(share * 0.994f);
  columns(w, W, inv);
  for (i32 y = 0; y < h; y += 1) {
    f32 v = (y + 0.5f) * inv - 0.5f; v = v < 0 ? 0 : v > H - 1.001f ? H - 1.001f : v; const i32 j = (i32)v; const V b = F(v - j); const f32 *r0 = EYED + j * W * 4, *r1 = r0 + W * 4, *pattern = STEP + (y & 3) * 4, *luckrow = LUCK + y * ((w + 3) & ~3); u32 *row = PIX + y * w; i32 was_ = -9; V left = F(0), right = F(0), l0 = F(0), l1 = F(0), l2 = F(0), r0_ = F(0), r1_ = F(0), r2_ = F(0); i32 set_ = -9;
    // (Four dots to a line, as nearly always: a line's own four lie half way to its neighbour on either side, so three lines and two sets of shares do for all four at once.)
    const i32 four = by == 4; V before = F(0), here = F(0), after = F(0);
#define NODE(i) ({ const i32 i_ = (i) < 0 ? 0 : (i) > W - 1 ? W - 1 : (i); const V p_ = wasm_v128_load(r0 + i_ * 4); ADD(p_, MUL(SUB(wasm_v128_load(r1 + i_ * 4), p_), b)); })
    if (four) { here = NODE(0); before = here; after = here; }
    const f32 *before_ = BEFORE + (y >> 2) * ((w + 3) >> 2);
    for (i32 x0 = 0; x0 < w; x0 += 4) {
      /* (`hides`: a square of dots that lets no more through than that lies behind the arms' clouds, and nothing is laid there. BEFORE says how much each does.) */
      if (hides > 0 && !four && before_[x0 >> 2] <= hides) continue;
      V R, G, B; i32 one_;
      if (four) {
        const i32 m = x0 >> 2; if (m > 0) { before = here; here = after; } after = NODE(m + 1); const V lo = SUB(before, here), hi = SUB(after, here), l_ = wasm_f32x4_const(0.375f, 0.125f, 0, 0), h_ = wasm_f32x4_const(0, 0, 0.125f, 0.375f);
#define FOUR_(k) ADD(wasm_i32x4_shuffle(here, here, k, k, k, k), ADD(MUL(wasm_i32x4_shuffle(lo, lo, k, k, k, k), l_), MUL(wasm_i32x4_shuffle(hi, hi, k, k, k, k), h_)))
        R = FOUR_(0); G = FOUR_(1); B = FOUR_(2);
      } else if (one_ = x0 < COLUMNS * 4 ? BETWEEN[x0 >> 2] : -1, one_ >= 0) {
        // (All four between the same two lines, as nearly always where a line stands for many dots: the same sums, once for all four.)
        if (one_ != was_) { const V a0 = wasm_v128_load(r0 + one_ * 4), a1 = wasm_v128_load(r1 + one_ * 4), b0 = wasm_v128_load(r0 + one_ * 4 + 4), b1 = wasm_v128_load(r1 + one_ * 4 + 4); left = ADD(a0, MUL(SUB(a1, a0), b)); right = SUB(ADD(b0, MUL(SUB(b1, b0), b)), left); was_ = one_; }
        if (set_ != one_) { set_ = one_; l0 = wasm_i32x4_shuffle(left, left, 0, 0, 0, 0); l1 = wasm_i32x4_shuffle(left, left, 1, 1, 1, 1); l2 = wasm_i32x4_shuffle(left, left, 2, 2, 2, 2); r0_ = wasm_i32x4_shuffle(right, right, 0, 0, 0, 0); r1_ = wasm_i32x4_shuffle(right, right, 1, 1, 1, 1); r2_ = wasm_i32x4_shuffle(right, right, 2, 2, 2, 2); }
        const V at_ = ALONG_[x0 >> 2];
        R = ADD(l0, MUL(r0_, at_)); G = ADD(l1, MUL(r1_, at_)); B = ADD(l2, MUL(r2_, at_));
      } else {
      V c[4]; for (i32 q = 0; q < 4; q += 1) { f32 u = (x0 + q + 0.5f) * inv - 0.5f; u = u < 0 ? 0 : u > W - 1.001f ? W - 1.001f : u; const i32 i = (i32)u; if (i != was_) { const V a0 = wasm_v128_load(r0 + i * 4), a1 = wasm_v128_load(r1 + i * 4), b0 = wasm_v128_load(r0 + i * 4 + 4), b1 = wasm_v128_load(r1 + i * 4 + 4); left = ADD(a0, MUL(SUB(a1, a0), b)); right = SUB(ADD(b0, MUL(SUB(b1, b0), b)), left); was_ = i; } c[q] = ADD(left, MUL(right, F(u - i))); }
      const V p = wasm_i32x4_shuffle(c[0], c[1], 0, 4, 1, 5), q = wasm_i32x4_shuffle(c[2], c[3], 0, 4, 1, 5), r = wasm_i32x4_shuffle(c[0], c[1], 2, 6, 3, 7), s = wasm_i32x4_shuffle(c[2], c[3], 2, 6, 3, 7); R = wasm_i64x2_shuffle(p, q, 0, 2); G = wasm_i64x2_shuffle(p, q, 1, 3); B = wasm_i64x2_shuffle(r, s, 0, 2);
      }
      const V top = MAX(R, MAX(G, B)), Q_ = MUL(top, F(share));
      // (FADES: the pattern's first dots come all at once where light is one part in 255, so the faintest light ended in a line, a circle round the heart. Each dot asks a little more or less than its light, by its own fixed luck, and so the light thins out to nothing.)
      const V n_ = wasm_v128_load(luckrow + x0), much_ = MUL(MIN(MUL(Q_, F(FADES)), F(5)), MAX(F(0), SUB(F(1), MUL(Q_, F(1 / 40.0))))), level = wasm_i32x4_min(down(MAX(F(0), ADD(Q_, MUL(n_, much_)))), wasm_i32x4_const_splat(LEVELS - 1));
      V step = wasm_f32x4_make(pattern[wasm_i32x4_extract_lane(level, 0) * 16], pattern[wasm_i32x4_extract_lane(level, 1) * 16 + 1], pattern[wasm_i32x4_extract_lane(level, 2) * 16 + 2], pattern[wasm_i32x4_extract_lane(level, 3) * 16 + 3]);
      step = MUL(step, MIN(F(1), DIV(ADD(wasm_f32x4_convert_i32x4(level), F(1)), MAX(Q_, F(1e-3)))));
      V shows = wasm_f32x4_gt(step, F(0)); if (x0 + 4 > w) shows = wasm_v128_and(shows, wasm_i32x4_lt(wasm_i32x4_const(0, 1, 2, 3), wasm_i32x4_splat(w - x0))); if (veil > 0) { shows = wasm_i32x4_const_splat(-1); if (x0 + 4 > w) shows = wasm_i32x4_lt(wasm_i32x4_const(0, 1, 2, 3), wasm_i32x4_splat(w - x0)); } else if (!wasm_v128_any_true(shows)) continue;
      if (veil >= 1 && x0 + 4 <= w) { /* (The march is all there is: nothing under it to be read or mixed. The same sums, without what comes to nought.) */
        const V laid = MUL(step, Share), page = SUB(F(1), MIN(F(1), MUL(MUL(top, laid), F(1 / 255.0))));
#define ALONE(C, shift) down(ADD(MUL(F(ground >> shift & 255), page), MUL(C, laid)))
        const V o = packed(ALONE(R, 0), ALONE(G, 8), ALONE(B, 16));
        const V was = wasm_v128_load(row + x0); wasm_v128_store(row + x0, SEL(o, was, wasm_v128_andnot(wasm_i32x4_const_splat(-1), wasm_v128_and(wasm_i32x4_eq(was, F(0)), wasm_f32x4_le(step, F(0)))))); continue;
      }
      const V was = wasm_v128_load(row + x0), under = SEL(Ground, was, wasm_i32x4_eq(was, F(0))), laid = MUL(step, Share), cover = MIN(F(1), MUL(MUL(top, laid), F(1 / 255.0))), rest = SUB(F(1), MAX(cover, F(veil))), page = MAX(F(0), SUB(F(veil), cover));
#define MIXED(C, shift) down(ADD(ADD(MUL(wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(under, shift), low)), rest), MUL(F(ground >> shift & 255), page)), MUL(C, laid)))
      const V o = packed(MIXED(R, 0), MIXED(G, 8), MIXED(B, 16)); wasm_v128_store(row + x0, SEL(o, was, veil > 0 ? wasm_v128_andnot(shows, wasm_v128_and(wasm_i32x4_eq(was, F(0)), wasm_f32x4_le(step, F(0)))) : shows));
    }
  }
}
