/*
 * GALAXY ARMS (docs/lanes/galaxy-arms/BRIEF.md): the dark and the lit clouds of a galaxy's arms, near to far, four places at a time (starfieldplus/arms-clouds.ts).
 * A cloud is a long flat egg, torn by the folds. Nothing here can go over from one picture to the next at once:
 *   what is painted on it lies on flat cuts through its middle that stand still in the cloud (AXES: the ones one looks at squarest count, one going over into another as one goes round it);
 *   the shelves of distance share each cloud between two neighbours, so two of them change places little by little; its edges on the screen are worked out, never guessed.
 *   (Where no lit one stands on the next shelf before or behind it, a dark one lies whole at its own distance: what two dark ones let through is the same whichever stands first, and they change places where they are equally far.)
 * How it tears is asked every 1, 2 or 4 dots, as fine as it can be seen there (the folds are kept at five finenesses), evenly between; only its edge is cut dot by dot. What is wholly hidden is not asked.
 * And no finer than it counts (ARMS SWIFT): one come close to gives way and takes a quarter of the light behind it or less: it is asked every 8 or 16 dots; where one takes nothing an eye sees, not at all.
 * Made into starfieldplus/arms-kernel.ts by Temp/arms/build.sh.
 */
#include <wasm_simd128.h>
typedef unsigned char u8; typedef unsigned int u32; typedef int i32; typedef float f32;
extern u8 __heap_base;
#define V v128_t
#define F(v) wasm_f32x4_splat((f32)(v))
#define ADD wasm_f32x4_add
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
#define DIV wasm_f32x4_div
#define MIN wasm_f32x4_pmin
#define MAX wasm_f32x4_pmax
#define SQRT wasm_f32x4_sqrt
#define AND_ wasm_v128_and
#define SEL wasm_v128_bitselect
#define LOAD wasm_v128_load
#define PUT wasm_v128_store
#define SIDE 96
#define FINE 5
#define MOST 1200
#define EACH 16
#define SHELVES 72
/* (How many places can be asked for in the clouds of two neighbouring shelves: by the window.) */
static i32 NODES;
static f32 *FARTHEST; static f32 *P, *CLOUDS, *T, *ROSE, *BLUE, *FAR_, *COARSE, *NODE; static u32 *PIX; static u8 *FOLD[FINE], *SHONE;
static u32 top_, base_; static i32 WORK, TILES, DRAWN;
static u32 room(u32 bytes) { const u32 at = (top_ + 63) & ~63u; top_ = at + bytes; return at; }
static i32 grown(void) { const u32 have = __builtin_wasm_memory_size(0) * 65536u; return !(top_ > have && __builtin_wasm_memory_grow(0, (top_ - have + 65535) >> 16) == (u32)-1); }
#define EXPORT(n) __attribute__((export_name(n)))
EXPORT("open") i32 open_(void) {
  top_ = (u32)&__heap_base; P = (f32 *)room(512); CLOUDS = (f32 *)room(MOST * EACH * 4); for (i32 k = 0; k < FINE; k += 1) { const i32 n = (SIDE >> k) + 1; FOLD[k] = (u8 *)room(n * n * n + 64); }
  base_ = top_; return grown();
}
/** Rooms for a window of so many dots (rows a whole number of fours wide). */
EXPORT("window") i32 window_(i32 w, i32 h) {
  top_ = base_; const u32 n = (u32)((w + 3) & ~3) * ((h + 3) & ~3); const u32 a = room(n * 4), b = room(n * 4), c = room(n * 4), d = room(n * 4), e = room(n / 4 + 64), f = room(n * 4); NODES = (i32)n * 8 + 65536; const u32 s_ = room(n / 16 + 64), g = room((u32)NODES * 4 + 64), t_ = room(n / 4 + 64); if (!grown()) return 0; FARTHEST = (f32 *)t_; NODE = (f32 *)g; SHONE = (u8 *)s_;
  T = (f32 *)a; ROSE = (f32 *)b; BLUE = (f32 *)c; FAR_ = (f32 *)d; COARSE = (f32 *)e; PIX = (u32 *)f; return 1;
}
EXPORT("at") i32 at_(i32 what) { return what == 0 ? (i32)P : what == 1 ? (i32)CLOUDS : what == 2 ? (i32)FOLD[0] : what == 3 ? (i32)PIX : what == 4 ? (i32)T : what == 5 ? (i32)FAR_ : what == 6 ? (i32)ROSE : what == 8 ? (i32)COARSE : what == 9 ? (i32)FARTHEST : (i32)BLUE; }
EXPORT("work") i32 work(i32 k) { return k == 0 ? WORK : k == 1 ? TILES : DRAWN; }
/** The coarser folds out of the finest (which is put in with its first place again at the end of each side). */
EXPORT("coarser") void coarser(void) {
  for (i32 k = 1; k < FINE; k += 1) { const i32 n = SIDE >> k, w = n + 1, m = 2 * n + 1; const u8 *a = FOLD[k - 1]; u8 *b = FOLD[k];
    for (i32 z = 0; z < w; z += 1) for (i32 y = 0; y < w; y += 1) for (i32 x = 0; x < w; x += 1) { /* (Its places stand on every second one of the finer: the mean of those round it.) */
      i32 s = 0; for (i32 c = -1; c < 2; c += 1) for (i32 q = -1; q < 2; q += 1) for (i32 p = -1; p < 2; p += 1) { const i32 r = 2 * n, X = (2 * x + p + r) % r, Y = (2 * y + q + r) % r, Z = (2 * z + c + r) % r; s += a[(Z * m + Y) * m + X] * ((2 - (p != 0)) * (2 - (q != 0)) * (2 - (c != 0))); }
      b[(z * w + y) * w + x] = (u8)((s + 32) >> 6); } }
}
/** Down to whole numbers, for those from nought to some millions: the browser's own way has to mind all others, and takes three times as long. */
static inline V whole(V v) { return wasm_i32x4_sub(ADD(v, F(8388608.0f)), wasm_i32x4_const_splat(0x4b000000)); }
static inline V down(V v) { return whole(wasm_f32x4_trunc(v)); }
static inline __attribute__((always_inline)) V foldsAt(i32 k, V x, V y, V z) {
  const i32 n = SIDE >> k, wide = n + 1; const V S = F(n - 0.001f); /* (`pmin` this way round: what is no number becomes the last place, never one outside.) */ x = MIN(S, MUL(SUB(x, wasm_f32x4_floor(x)), S)); y = MIN(S, MUL(SUB(y, wasm_f32x4_floor(y)), S)); z = MIN(S, MUL(SUB(z, wasm_f32x4_floor(z)), S));
  const V X = wasm_f32x4_trunc(x), Y = wasm_f32x4_trunc(y), Z = wasm_f32x4_trunc(z), i = whole(X), j = whole(Y), l = whole(Z), at = wasm_i32x4_add(i, wasm_i32x4_mul(wasm_i32x4_add(j, wasm_i32x4_mul(l, wasm_i32x4_splat(wide))), wasm_i32x4_splat(wide)));
  const V u = SUB(x, X), v = SUB(y, Y), w = SUB(z, Z); const u8 *f = FOLD[k]; const u8 *a = f + wasm_i32x4_extract_lane(at, 0), *b = f + wasm_i32x4_extract_lane(at, 1), *c = f + wasm_i32x4_extract_lane(at, 2), *d = f + wasm_i32x4_extract_lane(at, 3);
#define PAIRS(o) ({ V l_ = wasm_v128_load16_splat(a + (o)); l_ = wasm_v128_load16_lane(b + (o), l_, 1); l_ = wasm_v128_load16_lane(c + (o), l_, 2); l_ = wasm_v128_load16_lane(d + (o), l_, 3); wasm_u16x8_extend_low_u8x16(l_); })
  const V u8_ = down(MUL(u, F(256))), uu = wasm_v128_or(wasm_i32x4_sub(wasm_i32x4_const_splat(256), u8_), wasm_i32x4_shl(u8_, 16));
#define ALONG(o) wasm_f32x4_convert_i32x4(wasm_i32x4_dot_i16x8(PAIRS(o), uu))
  const V A = ALONG(0), B = ALONG(wide), C = ALONG(wide * wide), D = ALONG(wide * wide + wide), E = ADD(A, MUL(SUB(B, A), v)), G = ADD(C, MUL(SUB(D, C), v)); return MUL(ADD(E, MUL(SUB(G, E), w)), F(1 / 65280.0));
}
static __attribute__((noinline)) V folds_0(V x, V y, V z) { return foldsAt(0, x, y, z); }
static __attribute__((noinline)) V folds_1(V x, V y, V z) { return foldsAt(1, x, y, z); }
static __attribute__((noinline)) V folds_2(V x, V y, V z) { return foldsAt(2, x, y, z); }
static __attribute__((noinline)) V folds_3(V x, V y, V z) { return foldsAt(3, x, y, z); }
static __attribute__((noinline)) V folds_4(V x, V y, V z) { return foldsAt(4, x, y, z); }
static inline V folds1(i32 k, V x, V y, V z) { switch (k) { case 0: return folds_0(x, y, z); case 1: return folds_1(x, y, z); case 2: return folds_2(x, y, z); case 3: return folds_3(x, y, z); default: return folds_4(x, y, z); } }
/** The folds as fine as `fine` (0: the finest; between two finenesses, evenly). */
static __attribute__((noinline)) V foldsOf(f32 fine, V x, V y, V z) {
  if (fine <= 0) return folds1(0, x, y, z); if (fine >= FINE - 1) { const f32 g = fine - (FINE - 1); if (g >= 1) return F(0.5f); const V c = folds1(FINE - 1, x, y, z); return g <= 0 ? c : ADD(c, MUL(SUB(F(0.5f), c), F(g))); }
  const i32 k = (i32)fine; /* (Over from one to the other in the middle third of the way: elsewhere one is enough.) */ f32 g = (fine - k - 0.36f) * 3.6f; if (g >= 1) return folds1(k + 1, x, y, z); g = g <= 0 ? 0 : g * g * (3 - 2 * g); const V a = folds1(k, x, y, z); return g < 0.02f ? a : ADD(a, MUL(SUB(folds1(k + 1, x, y, z), a), F(g)));
}
static inline f32 log2_(f32 v) { union { f32 f; i32 i; } b; b.f = v; const f32 e = (f32)((b.i >> 23) - 127); b.i = (b.i & 0x7fffff) | 0x3f800000; const f32 m = b.f - 1; return e + m * (1.4249f + m * (-0.5890f + m * 0.1641f)); }
static inline V smooth(f32 a, f32 b, V x) { const V t = MIN(MAX(MUL(SUB(x, F(a)), F(1 / (b - a))), F(0)), F(1)); return MUL(MUL(t, t), SUB(F(3), ADD(t, t))); }
static inline f32 smooth1(f32 a, f32 b, f32 x) { f32 t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
/** The cuts, by which way they face: four round the horizon (one is nearly always level with a cloud), four half way up, one straight up. */
#define CUTS 9
#define C2 0.70710678f
static const f32 AXES[CUTS][3] = {{1, 0, 0}, {C2, 0, C2}, {0, 0, 1}, {-C2, 0, C2}, {0, 1, 0}, {C2, C2, 0}, {-C2, C2, 0}, {0, C2, C2}, {0, C2, -C2}};
/** One cloud as this picture has it. */
typedef struct { i32 shelf; f32 share, on; i32 lit, blue, x0, y0, tw, th, step, down, node, did; f32 much, tear, mid, soft, small, long_, far, o[3], d0[3], dx[3], dy[3], cut[CUTS], n[CUTS][3], fine1, fine2, s[3]; } One;
/* (So many places on a shelf.) */
#define PLACES 8
static One ONES[MOST]; static i32 FIRST[(SHELVES + 1) * PLACES + 2], NEXT[MOST * 2]; static f32 PART[MOST * 2]; static i32 ORDER[MOST * 2];
/** Which part of the screen it covers, along one of its ways: `c` its middle, `rr`, `rf`, `ff` how far it reaches; nought when all of it. */
static i32 spans(f32 cr, f32 cf, f32 rr, f32 rf, f32 ff, f32 *lo, f32 *hi) {
  const f32 a = cf * cf - ff, b = cr * cf - rf, c = cr * cr - rr; f32 d = b * b - a * c; d = d > 0 ? __builtin_sqrtf(d) : 0; if (cf > 0 && a > 1e-9f) { *lo = (b - d) / a; *hi = (b + d) / a; return 1; }
  /* (Beside the eye, part of it behind: from one line on it covers all there is on that side.) */ if (c <= 0) return 0; if (cr > 0) { const f32 e = b + d; if (e > 1e-12f) *lo = c / e; } else { const f32 e = b - d; if (e < -1e-12f) *hi = c / e; } return 1; }
/** Four nodes beside each other, on their way through the stages of `torn`; and what they ask on one of the cuts: where, how fine, what the last folds asked said. */
#define BATCH 24
typedef struct { V a, b, e, g; f32 fine; } Asked;
typedef struct { V d[3], q, out, ahead, tm, r, may, f1, f2, f3, great; i32 i; Asked at[CUTS]; } Four;
static Four ROW[BATCH];
/** How many nodes a tile of four dots has along one way (none: a node stands for some tiles), and how many there are in all. */
#define PER(step) ((step) > 4 ? 0 : 4 / (step))
#define NODES_(tiles, step) ((step) > 4 ? ((tiles) * 4 + (step) - 1) / (step) + 1 : (tiles) * (4 / (step)) + ((step) > 1))
/** So little of the light behind it nobody sees go (of 1). */
#define UNSEEN 0.008f
static inline f32 hidden(const One *c) { const f32 v = UNSEEN / c->much; return P[25] > 1 && v > 0.02f ? v : 0.02f; }
/** The small folds seldom stand farther than this from their middle: where even so much of them leaves no cloud, they are not asked. */
#define SELDOM 0.42f
/**
 * How it tears, at every node of it that can be seen. P: 0 to 2 the eye, 3 to 5 ahead, 6 to 8 one dot across, 9 to 11 one dot up (all in the galaxy's radii), 12 share, 13 the light of the lit ones, 14 how many dots a real dot is (the dear truth), 15 how large the first folds are drawn,
 * 16 to 18 the ground, 19 to 21 rose, 22 to 24 blue, 25 asked at least so often (1: every dot), 26 the folds' own finenesses taken (0) or always the finest (1).
 */
#define DOT3_(a, b) ((a)[0] * (b)[0] + (a)[1] * (b)[1] + (a)[2] * (b)[2])
static void torn(One *c, i32 w4, i32 tx1) {
  const i32 per = PER(c->step), pery = PER(c->down), gx = c->step >> 2, gy = c->down >> 2, nx = NODES_(c->tw, c->step), ny = NODES_(c->th, c->down), wide = (nx + 3) & ~3; const f32 hid_ = hidden(c); f32 upto_ = 0; if (P[25] > 1) { for (i32 k = 0; k < CUTS; k += 1) upto_ += c->cut[k]; upto_ = SELDOM * upto_ * (c->mid + c->small) + 0.12f; } /* (Nor where it hides all it can whatever they say: a lit one's light goes by them everywhere.) */ const f32 full_ = c->lit ? 1e9f : 1.6f + upto_; f32 *to = NODE + c->node; const f32 off = c->step > 1 ? 0 : 0.5f, offy = c->down > 1 ? 0 : 0.5f; const V lanes = wasm_f32x4_const(0, 1, 2, 3), one = F(1), zero = F(0), none = F(-9);
  /* (Only the cuts that count, two or three of the nine; and what of each is the same all over the picture.) */ i32 cuts = 0; V N_[CUTS][3], ON_[CUTS], S0[CUTS], S1[CUTS], S2[CUTS], W1[CUTS], W2[CUTS], W3[CUTS]; for (i32 k = 0; k < CUTS; k += 1) if (c->cut[k] > 0) { const f32 *n = c->n[k], sh = k * 0.371f; for (i32 q = 0; q < 3; q += 1) N_[cuts][q] = F(n[q]); ON_[cuts] = F(-(c->o[0] * n[0] + c->o[1] * n[1] + c->o[2] * n[2])); S0[cuts] = F(c->s[0] + sh); S1[cuts] = F(c->s[1] + sh); S2[cuts] = F(c->s[2] + sh); W1[cuts] = F(c->cut[k]); W2[cuts] = F(c->cut[k] * c->mid); W3[cuts] = F(c->cut[k] * c->small); cuts += 1; }
  const V s1_ = F(c->s[1]), s2_ = F(c->s[2]), s0_ = F(c->s[0]), fx_ = F(c->lit ? 0.33f : 0.33f * P[15]), fy_ = F(c->lit ? 0.26f : 0.5f);
  const f32 *o = c->o; const f32 oo = o[0] * o[0] + o[1] * o[1] + o[2] * o[2]; const V Oo = F(oo); const i32 lit = c->lit;
  for (i32 j = 0; j < ny; j += 1) { const f32 y = (c->y0 * 4 + j * c->down) + offy; i32 r0, r1; /* (The rows of tiles this row of nodes is asked for.) */ if (pery) { const i32 ta = (j < ny - 1 ? j : ny - 1) / pery; r1 = ta < c->th ? ta : c->th - 1; r0 = j % pery == 0 && ta > 0 && c->down > 1 ? ta - 1 : r1; } else { r0 = (j - 1) * gy; r1 = j * gy + gy - 1; if (r0 < 0) r0 = 0; if (r1 >= c->th) r1 = c->th - 1; }
    /* (A row in stages, each for some fours of nodes before the next: what one four asks of the folds waits for what it asked before, and one at a time the machine stood still meanwhile.) */
    // (Between which nodes of the row it can be at all: a line passes the middle of the egg near enough where one square sum is over nought. A third of the nodes asked lay beside it.)
    i32 from_ = 0, upto_x = nx; if (oo > 1.13f) { const f32 K = oo - 1.121f, h_ = c->x0 * 4 + off, st = c->step; f32 e0[3]; for (i32 k = 0; k < 3; k += 1) e0[k] = c->d0[k] + y * c->dy[k] + h_ * c->dx[k];
      const f32 A0 = DOT3_(o, e0), A1 = DOT3_(o, c->dx) * st, B0 = DOT3_(e0, e0), B1 = DOT3_(e0, c->dx) * st, B2 = DOT3_(c->dx, c->dx) * st * st, qa = A1 * A1 - K * B2, qb = A0 * A1 - K * B1, qc = A0 * A0 - K * B0;
      if (qa < 0) { const f32 dis = qb * qb - qa * qc; if (dis <= 0) upto_x = 0; else { const f32 r_ = __builtin_sqrtf(dis), lo_ = (-qb + r_) / qa - 1, hi_ = (-qb - r_) / qa + 1; if (lo_ > 0) from_ = lo_ >= nx ? nx : (i32)lo_ & ~3; if (hi_ < nx) upto_x = hi_ <= 0 ? 0 : (i32)hi_ + 1; } }
      for (i32 i = 0; i < nx; i += 4) { if (i == from_ && from_ < upto_x) { i = (upto_x + 3) & ~3; if (i >= nx) break; } PUT(to + j * wide + i, lit ? zero : none); if (lit) PUT(to + (ny + j) * wide + i, zero); } }
    for (i32 i = from_; i < upto_x;) { i32 many = 0; for (; i < upto_x && many < BATCH; i += 4) {
      // (Every tile this four of nodes is asked for hidden: none of it is asked.)
      { i32 a = c->x0 + (per ? (i > 0 && c->step > 1 ? (i - 1) / per : i / per) : i > 0 ? (i - 1) * gx : 0); V left = zero; /* (A few squares more than are asked for do no harm.) */
        if (per) for (i32 r = r0; r <= r1; r += 1) { const f32 *C0 = COARSE + (c->y0 + r) * w4 + a; left = MAX(left, MAX(LOAD(C0), LOAD(C0 + 1))); }
        else { i32 b = c->x0 + (i + 4) * gx - 1; if (b > tx1) b = tx1; if (a > b) a = b; for (i32 r = r0; r <= r1; r += 1) for (i32 q = a; q <= b; q += 4) left = MAX(left, LOAD(COARSE + (c->y0 + r) * w4 + q)); }
        const i32 seen = wasm_v128_any_true(wasm_f32x4_gt(left, F(hid_))); if (!seen) { PUT(to + j * wide + i, lit ? zero : none); if (lit) PUT(to + (ny + j) * wide + i, zero); continue; } }
      Four *f = &ROW[many]; const V X = ADD(F(c->x0 * 4 + i * c->step + off), MUL(lanes, F(c->step))); V *d = f->d; for (i32 k = 0; k < 3; k += 1) d[k] = ADD(F(c->d0[k] + y * c->dy[k]), MUL(X, F(c->dx[k])));
      const V dd = ADD(ADD(MUL(d[0], d[0]), MUL(d[1], d[1])), MUL(d[2], d[2])), od = ADD(ADD(MUL(F(o[0]), d[0]), MUL(F(o[1]), d[1])), MUL(F(o[2]), d[2])), id = DIV(one, dd), tm = MUL(wasm_f32x4_neg(od), id), q = SUB(one, ADD(Oo, MUL(od, tm)));
      // How much of it lies along the line, ahead of the eye: half the way through it, as it was outside.
      const V long_ = SQRT(dd), half = SQRT(MAX(q, zero)), out = ADD(MUL(tm, long_), half), in = SUB(MUL(tm, long_), half);
      const V may = wasm_v128_and(wasm_f32x4_gt(q, F(-0.12f)), wasm_f32x4_gt(out, zero)); if (!wasm_v128_any_true(may)) { PUT(to + j * wide + i, lit ? zero : none); if (lit) PUT(to + (ny + j) * wide + i, zero); continue; }
      WORK += 1; f->q = q; f->out = out; f->tm = tm; f->may = may; f->ahead = MUL(MAX(zero, SUB(out, MAX(in, zero))), F(0.5f)); f->r = MUL(ADD(half, F(0.25f)), DIV(one, long_)); f->f1 = f->f2 = f->f3 = zero; f->i = i; many += 1; }
      for (i32 k = 0; k < cuts; k += 1) for (i32 m = 0; m < many; m += 1) { Four *f = &ROW[m]; Asked *g = &f->at[k]; const V *d = f->d, tm = f->tm; const V dn = ADD(ADD(MUL(N_[k][0], d[0]), MUL(N_[k][1], d[1])), MUL(N_[k][2], d[2]));
        // (Seen too flat, from close by: held inside the cloud.)
        const V safe = SEL(dn, F(1e-9f), wasm_f32x4_gt(wasm_f32x4_abs(dn), F(1e-9f))); V t = DIV(ON_[k], safe); t = MIN(MAX(t, SUB(tm, f->r)), ADD(tm, f->r)); t = MAX(t, zero);
        /* (As fine as it can be seen THERE: a long cloud's far end lies farther off than its middle, and on a slant more of it lies in a dot. Read as its middle is, it flickered.) */
        const f32 way_ = wasm_f32x4_extract_lane(t, 1), cos_ = __builtin_fabsf(wasm_f32x4_extract_lane(dn, 1)) * c->long_, more = c->far > 0 ? (way_ / c->far) / __builtin_sqrtf(cos_ < 0.08f ? 0.08f : cos_ > 1 ? 1 : cos_) : 1; g->fine = more > 1 ? log2_(more) : 0;
        g->a = ADD(F(o[0]), MUL(t, d[0])); g->b = ADD(F(o[1]), MUL(t, d[1])); g->e = ADD(F(o[2]), MUL(t, d[2])); }
      for (i32 k = 0; k < cuts; k += 1) for (i32 m = 0; m < many; m += 1) { Asked *g = &ROW[m].at[k]; g->g = foldsOf(c->fine1 + g->fine, ADD(S0[k], MUL(g->a, fx_)), ADD(s1_, MUL(g->b, fy_)), ADD(S2[k], MUL(g->e, F(0.3f)))); ROW[m].f1 = ADD(ROW[m].f1, MUL(SUB(g->g, F(0.52f)), W1[k])); }
      // (Right at the eye there is little of it; its rim thins out, never cut.)
      Four *more_[BATCH]; i32 some = 0; for (i32 m = 0; m < many; m += 1) { Four *f = &ROW[m]; const V rim = MUL(MIN(zero, SUB(MUL(f->q, F(2.1f)), one)), F(1.55f)) /* (Strong enough that the folds end it, well inside: never the egg it is made in.) */, great = f->great = ADD(ADD(MUL(f->ahead, F(lit ? 1.7f : 1.15f)), MUL(f->f1, F((lit ? 2.05f : 2.9f) * c->tear))), ADD(rim, F(lit ? -0.3f : 0.0f)));
        // (Too far off for its small folds to be seen: they are not asked.)
        if (c->mid > 0 && (upto_ == 0 || wasm_v128_any_true(wasm_v128_and(f->may, wasm_v128_and(wasm_f32x4_gt(great, F(-upto_)), wasm_f32x4_lt(great, F(full_))))))) more_[some++] = f; }
      for (i32 k = 0; k < cuts; k += 1) { for (i32 m = 0; m < some; m += 1) { Four *f = more_[m]; Asked *g = &f->at[k]; const V g1 = g->g; g->g = foldsOf(c->fine2 + g->fine, ADD(ADD(S1[k], MUL(g->a, F(1.05f))), MUL(g1, F(0.25f))), ADD(s2_, MUL(g->b, F(lit ? 0.8f : 1.05f))), SUB(ADD(S0[k], MUL(g->e, F(0.95f))), MUL(g1, F(0.25f)))); f->f2 = ADD(f->f2, MUL(SUB(g->g, F(0.5f)), W2[k])); }
        // (Near by, small ones in what those have left: they come up from nothing as one comes near.)
        if (c->small > 0) for (i32 m = 0; m < some; m += 1) { Four *f = more_[m]; const Asked *g = &f->at[k]; f->f3 = ADD(f->f3, MUL(SUB(foldsOf(c->fine2 + g->fine + 1.75f, ADD(ADD(S2[k], MUL(g->a, F(3.5f))), MUL(g->g, F(0.35f))), ADD(s0_, MUL(g->b, F(2.4f))), SUB(ADD(S1[k], MUL(g->e, F(3.2f))), MUL(g->g, F(0.35f)))), F(0.5f)), W3[k])); } }
      for (i32 m = 0; m < many; m += 1) { const Four *f = &ROW[m]; const i32 at = f->i; const V near = smooth(0, 0.6f, f->out), may = f->may, f2 = ADD(f->f2, f->f3), v = ADD(f->great, MUL(f2, F(lit ? 0.55f : 1.0f)));
        if (!lit) { const V v_ = ADD(F(0.3f), MUL(SUB(v, F(0.3f)), F(c->soft))); PUT(to + j * wide + at, SEL(SUB(v_, MUL(SUB(one, near), F(1.5f))), none, may)); continue; }
        const V much = MUL(smooth(0, 0.7f, v), wasm_v128_and(near, may)), qq = MAX(f->q, zero); PUT(to + j * wide + at, much); PUT(to + (ny + j) * wide + at, MUL(MUL(much, ADD(F(0.25f), MUL(F(0.95f), MUL(qq, qq)))), MAX(F(0.15f), ADD(F(0.8f), MUL(F(1.7f), f2))))); }
    } }
}
/** ...laid on the dots, `part` of it (the rest on the next shelf). */
static void laid(One *c, i32 w4, i32 tx1, i32 ty1, f32 part) {
  const i32 st = (w4) * 4, per = PER(c->step), pery = PER(c->down), gx = c->step >> 2, gy = c->down >> 2, nx = NODES_(c->tw, c->step), ny = NODES_(c->th, c->down), wide = (nx + 3) & ~3; const f32 *no = NODE + c->node; const V one = F(1); const i32 lit = c->lit; const f32 g = part;
  static const V f4 = {0}; (void)f4; const V fr = wasm_f32x4_const(0.125f, 0.375f, 0.625f, 0.875f), alt = wasm_f32x4_const(0.25f, 0.75f, 0.25f, 0.75f); const V Far = F(c->far), much = F(c->much); const f32 hid_ = hidden(c);
  const f32 floor_ = lit ? 0.0f : -0.12f; for (i32 ty = 0; ty < c->th && c->y0 + ty < ty1; ty += 1) for (i32 tx = 0, any4 = 0; tx < c->tw && c->x0 + tx < tx1; tx += 1) {
    /* (Six squares in ten have nothing of it, or lie hidden: four at a time are asked for that.) */
    if (per == 1) { if ((tx & 3) == 0) { const f32 *f_ = no + (ty * pery) * wide + tx; V m_ = F(floor_); for (i32 q = 0; q < pery + (pery < 4); q += 1) m_ = MAX(m_, MAX(LOAD(f_ + q * wide), LOAD(f_ + q * wide + 1))); any4 = wasm_i32x4_bitmask(AND_(wasm_f32x4_gt(m_, F(floor_)), wasm_f32x4_gt(LOAD(COARSE + (c->y0 + ty) * w4 + c->x0 + tx), F(hid_)))); if (!any4) { tx += 3; continue; } } if (!(any4 >> (tx & 3) & 1)) continue; }
    f32 *coarse = COARSE + (c->y0 + ty) * w4 + c->x0 + tx; if (*coarse <= hid_) continue; V v[4], l[4];
/* (Along, between its nodes; then up and down between those rows.) */
#define ALONG_(n_) (per == 1 ? ADD(F((n_)[0]), MUL(fr, F((n_)[1] - (n_)[0]))) : per == 2 ? ({ const V p_ = LOAD(n_), a_ = wasm_i32x4_shuffle(p_, p_, 0, 0, 1, 1), b_ = wasm_i32x4_shuffle(p_, p_, 1, 1, 2, 2); ADD(a_, MUL(SUB(b_, a_), alt)); }) : LOAD(n_))
/* (Where a node stands for some tiles: between its four, evenly both ways.) */
#define WIDE(out, from) { const f32 *f_ = (from) + (ty / gy) * wide + tx / gx, *b_ = f_ + wide; if (f_[0] <= low && f_[1] <= low && b_[0] <= low && b_[1] <= low) continue; const V at_ = MUL(ADD(F(tx % gx), fr), F(1.0f / gx)), u_ = ADD(F(f_[0]), MUL(at_, F(f_[1] - f_[0]))), d_ = SUB(ADD(F(b_[0]), MUL(at_, F(b_[1] - b_[0]))), u_); for (i32 q = 0; q < 4; q += 1) out[q] = ADD(u_, MUL(d_, F((ty % gy + 0.125f + 0.25f * q) / gy))); }
#define ROWS(out, from) if (!per) WIDE(out, from) else { const f32 *f_ = (from) + (ty * pery) * wide + tx * per; const i32 many_ = pery + (pery < 4); V r_[5], any_ = F(0); for (i32 q = 0; q < many_; q += 1) { r_[q] = ALONG_(f_ + q * wide); any_ = wasm_v128_or(any_, wasm_f32x4_gt(r_[q], F(low))); } if (!wasm_v128_any_true(any_)) continue; \
      if (pery == 4) for (i32 q = 0; q < 4; q += 1) out[q] = r_[q]; else if (pery == 2) for (i32 q = 0; q < 2; q += 1) { const V d_ = SUB(r_[q + 1], r_[q]); out[q * 2] = ADD(r_[q], MUL(d_, F(0.25f))); out[q * 2 + 1] = ADD(r_[q], MUL(d_, F(0.75f))); } \
      else { const V d_ = SUB(r_[1], r_[0]); out[0] = ADD(r_[0], MUL(d_, F(0.125f))); out[1] = ADD(r_[0], MUL(d_, F(0.375f))); out[2] = ADD(r_[0], MUL(d_, F(0.625f))); out[3] = ADD(r_[0], MUL(d_, F(0.875f))); } }
    const f32 low = lit ? 0.0f : -0.12f; ROWS(v, no); const i32 all_ = !lit && wasm_i32x4_all_true(wasm_f32x4_ge(wasm_f32x4_pmin(wasm_f32x4_pmin(v[0], v[1]), wasm_f32x4_pmin(v[2], v[3])), F(1.6f))); f32 *t = T + ((c->y0 + ty) * st + c->x0 + tx) * 4, *fa = FAR_ + ((c->y0 + ty) * st + c->x0 + tx) * 4; V top = F(0); TILES += 1;
    if (lit) { u8 *shone = SHONE + (c->y0 + ty) * w4 + c->x0 + tx; if (!*shone) { /* (The planes of light are touched only where there is some.) */ *shone = 1; const i32 at_ = ((c->y0 + ty) * st + c->x0 + tx) * 4; for (i32 r = 0; r < 4; r += 1) { PUT(ROSE + at_ + r * st, F(0)); PUT(BLUE + at_ + r * st, F(0)); } }
      const f32 low = -1; ROWS(l, no + ny * wide); f32 *li = (c->blue ? BLUE : ROSE) + ((c->y0 + ty) * st + c->x0 + tx) * 4;
      for (i32 r = 0; r < 4; r += 1) { const V was = LOAD(t + r * st), m = MUL(MUL(v[r], much), F(0.35f)), a = SUB(one, MUL(m, F(g < 0 ? -g : g))), k = g < 0 ? DIV(SUB(one, m), SUB(one, MUL(m, F(1 + g)))) : a, now = MUL(was, k); PUT(li + r * st, ADD(LOAD(li + r * st), MUL(MUL(MUL(l[r], much), was), F(g < 0 ? -g : g)))); PUT(t + r * st, now); PUT(fa + r * st, ADD(LOAD(fa + r * st), MUL(SUB(was, now), Far))); top = MAX(top, now); }
    } else if (all_) { /* (It hides all it can in the whole square.) */ const V k = g < 0 ? DIV(SUB(one, much), SUB(one, MUL(much, F(1 + g)))) : SUB(one, MUL(much, F(g))); for (i32 r = 0; r < 4; r += 1) { const V was = LOAD(t + r * st), now = MUL(was, k); PUT(t + r * st, now); PUT(fa + r * st, ADD(LOAD(fa + r * st), MUL(SUB(was, now), Far))); top = MAX(top, now); }
    } else for (i32 r = 0; r < 4; r += 1) { const V was = LOAD(t + r * st), m = MUL(ADD(MUL(F(0.42f), smooth(-0.12f, 0.25f, v[r])), MUL(F(0.58f), smooth(0.1f, 1.6f, v[r]))), much), k = g < 0 ? DIV(SUB(one, m), SUB(one, MUL(m, F(1 + g)))) : SUB(one, MUL(m, F(g))), now = MUL(was, k); PUT(t + r * st, now); PUT(fa + r * st, ADD(LOAD(fa + r * st), MUL(SUB(was, now), Far))); top = MAX(top, now); }
    *coarse = wasm_f32x4_extract_lane(MAX(MAX(top, wasm_i32x4_shuffle(top, top, 2, 3, 0, 1)), wasm_i32x4_shuffle(MAX(top, wasm_i32x4_shuffle(top, top, 2, 3, 0, 1)), top, 1, 0, 0, 0)), 0);
  }
}
/** All `many` of them, near to far: what comes through, how far off what hides stands, and the light. CLOUDS: 0 to 2 where, 3, 4 which way (cosine, sine), 5 to 7 how large, 8 to 10 its own place in the folds, 11 what: 0 dark, 1 rose, 2 blue; 12: how much of it there is; 14: how many times as tall it stands. */
EXPORT("clouds") void clouds(i32 w, i32 h, i32 many) {
  const i32 w4 = (w + 3) >> 2, h4 = (h + 3) >> 2, all = w4 * h4 * 16; WORK = TILES = DRAWN = 0; for (i32 i = 0; i < all; i += 4) { PUT(T + i, F(1)); PUT(FAR_ + i, F(0)); } for (i32 i = 0; i < w4 * h4; i += 1) { COARSE[i] = 1; SHONE[i] = 0; }
  for (i32 k = 0; k < (SHELVES + 1) * PLACES + 2; k += 1) FIRST[k] = -1; i32 used = 0, n = 0; const f32 *R = P + 6, *U = P + 9, *A = P + 3; const f32 rl = 1 / __builtin_sqrtf(R[0] * R[0] + R[1] * R[1] + R[2] * R[2]), fine_ = P[14];
  for (i32 i = 0; i < many; i += 1) { const f32 *q = CLOUDS + i * EACH; const f32 ca = q[3], sa = q[4]; const f32 tall = q[14] > 0 ? q[14] : 1; f32 r[3] = {q[5], q[6] * tall, q[7]}; const f32 X = q[0] - P[0], Y = q[1] * tall - P[1], Z = q[2] - P[2], far = __builtin_sqrtf(X * X + Y * Y + Z * Z);
    // (In the cloud's own numbers: each way by its own size.)
#define OWN(o, x, y, z) { (o)[0] = ((x) * ca + (z) * sa) / r[0]; (o)[1] = (y) / r[1]; (o)[2] = (-(x) * sa + (z) * ca) / r[2]; }
    const f32 reach = r[0]; const f32 cf = X * A[0] + Y * A[1] + Z * A[2]; if (cf < -reach || q[12] <= 0) continue; One *c = &ONES[n]; f32 a_[3] = {A[0], A[1], A[2]};
    // Its reach along the picture's three ways.
    f32 e[3][3]; const f32 *ways[3] = {R, U, A}; for (i32 k = 0; k < 3; k += 1) { const f32 l = k < 2 ? rl : 1; const f32 *d = ways[k]; e[k][0] = (d[0] * ca + d[2] * sa) * l * r[0]; e[k][1] = d[1] * l * r[1]; e[k][2] = (-d[0] * sa + d[2] * ca) * l * r[2]; } (void)a_;
#define DOT3(a, b) ((a)[0] * (b)[0] + (a)[1] * (b)[1] + (a)[2] * (b)[2])
    const f32 cr = (X * R[0] + Y * R[1] + Z * R[2]) * rl, cu = (X * U[0] + Y * U[1] + Z * U[2]) * rl, ff = DOT3(e[2], e[2]) * 1.12f; f32 x0 = -1e6f, x1 = 1e6f, y0 = -1e6f, y1 = 1e6f; if (cf < -__builtin_sqrtf(ff)) continue; const f32 g = 1.12f; /* (A little over its rim, where it thins out.) */
    if (spans(cr, cf, DOT3(e[0], e[0]) * g, DOT3(e[0], e[2]) * g, ff, &x0, &x1)) { x0 = w * 0.5f + x0 * rl; x1 = w * 0.5f + x1 * rl; } if (spans(cu, cf, DOT3(e[1], e[1]) * g, DOT3(e[1], e[2]) * g, ff, &y0, &y1)) { const f32 t = h * 0.5f - y1 * rl; y1 = h * 0.5f - y0 * rl; y0 = t; }
    if (x1 <= 0 || y1 <= 0 || x0 >= w || y0 >= h) continue; const f32 big = reach * rl / (far > 1e-4f ? far : 1e-4f); const f32 real = big / fine_; const f32 comes = smooth1(1.6f, 4, real); if (comes <= 0) continue;
    x0 = x0 < 0 ? 0 : x0; y0 = y0 < 0 ? 0 : y0; x1 = x1 > w ? w : x1; y1 = y1 > h ? h : y1; c->x0 = (i32)x0 >> 2; c->y0 = (i32)y0 >> 2; c->tw = (((i32)x1 + 3) >> 2) - c->x0; c->th = (((i32)y1 + 3) >> 2) - c->y0; if (c->x0 + c->tw > w4) c->tw = w4 - c->x0; if (c->y0 + c->th > h4) c->th = h4 - c->y0; if (c->tw <= 0 || c->th <= 0) continue;
    c->lit = q[11] > 0; c->blue = q[11] > 1.5f; c->much = P[12] * q[12] * comes * (c->lit ? 0.95f : 0.93f); c->far = far; c->long_ = r[0];
    OWN(c->o, -X, -Y, -Z); for (i32 k = 0; k < 3; k += 1) { const f32 *d = ways[k == 0 ? 2 : k == 1 ? 0 : 1]; f32 *to = k == 0 ? c->d0 : k == 1 ? c->dx : c->dy; OWN(to, d[0], d[1], d[2]); } for (i32 k = 0; k < 3; k += 1) { c->dy[k] = -c->dy[k]; c->d0[k] -= c->dx[k] * w * 0.5f + c->dy[k] * h * 0.5f; }
    // (What one comes close to one sees into, or the light goes out as one flies through: by how far off its middle one is, in its own sizes.)
    { const f32 off_ = __builtin_sqrtf(DOT3(c->o, c->o)), least = c->lit ? 0.6f : 0.22f; c->much *= least + (1 - least) * smooth1(0.7f, 2.4f, off_); } if (c->much <= UNSEEN && P[25] > 1) continue;
    // How large a dot is on it, in places of the folds' block: as fine as that they are asked. (Across, as one sees it: by its length and by its depth, whichever is the coarser to see.)
    const f32 dot = P[17 + 10] * SIDE / big; c->step = big > P[28] ? 4 : big > (c->lit ? P[29] : P[29] * 0.5f) ? 2 : 1; if (c->step > P[25]) c->step = (i32)P[25]; c->down = c->step > 1 && !c->lit && DOT3(e[1], e[1]) < 0.16f * reach * reach ? c->step >> 1 : c->step; /* (Twice as often up and down where it is seen flat: its folds lie close there.) */ /* (A flat one has more folds to a dot upward than along: a middle between the two.) */ const f32 apart = c->step > 1 ? c->step * (c->lit ? 0.6f : 0.85f) : 1, cells = 1.05f * dot * (c->lit || apart > P[31] ? apart : P[31]); c->fine2 = P[26] > 0 ? 0 : log2_(cells > 0.01f ? cells : 0.01f); c->fine1 = P[26] > 0 ? 0 : c->fine2 - 0.9f; if (c->fine2 < 0) c->fine2 = 0; if (c->fine1 < 0) c->fine1 = 0;
    // (How finely its folds are read stays: only between fewer places. By fours of them, so that they stand on the same dots whichever way it goes.)
    if (P[25] > 1 && c->step == 4 && c->much < 0.3f && big > 2 * P[28]) { const i32 g = c->much < 0.12f && big > 4 * P[28] ? 4 : 2, x_ = c->x0 & (g - 1), y_ = c->y0 & (g - 1); c->step = 4 * g; c->down *= g; c->x0 -= x_; c->tw += x_; c->y0 -= y_; c->th += y_; }
    // (Read coarser the folds have less in them: made up for, or a small far cloud is a smooth pad.)
    { const f32 l = c->fine1, w_ = 1 - 0.015f * l - 0.035f * l * l; c->tear = 0.45f + 0.55f * (w_ < 0.55f ? 1.8f : 1 / w_); }
    c->mid = 1 - smooth1(2.7f, 3.5f, c->fine2); /* (What of its small folds is too fine to be seen is seen as their mean: a softer edge. With a hard one in their place it leapt a third more than the truth.) */ { const f32 l = c->fine2 < 4 ? c->fine2 : 4, lost = 1 - c->mid * (1 - 0.015f * l - 0.035f * l * l); c->soft = 1 / (1 + 0.8f * lost); } c->small = P[30] * (1 - smooth1(0.6f, 2.6f, c->fine2 + 1.75f)); if (c->small < 0.05f && P[25] > 1) c->small = 0;
    // Which cuts one looks at squarely.
    // (By where one stands in true measure, not in the cloud's own, squashed one: there a hair's way past a flat cloud was a tenth of the way round it, and its painting boiled.)
    { const f32 to_[3] = {c->o[0] * r[0], c->o[1] * r[1], c->o[2] * r[2]}, l = 1 / __builtin_sqrtf(DOT3(to_, to_) + 1e-12f); f32 s1 = 0, s2 = 0; for (i32 k = 0; k < CUTS; k += 1) { for (i32 j = 0; j < 3; j += 1) c->n[k][j] = AXES[k][j] * r[j] / r[0]; f32 u = __builtin_fabsf(DOT3(to_, AXES[k])) * l; u = (u - 0.8f) / 0.2f; u = u > 0 ? u * u * u : 0; c->cut[k] = u; s1 += u; } for (i32 k = 0; k < CUTS; k += 1) { c->cut[k] = c->cut[k] / s1 - 0.1f; if (c->cut[k] <= 0) c->cut[k] = 0; s2 += c->cut[k] * c->cut[k]; } s2 = 1 / __builtin_sqrtf(s2); for (i32 k = 0; k < CUTS; k += 1) c->cut[k] *= s2; }
    c->s[0] = q[8]; c->s[1] = q[9]; c->s[2] = q[10]; c->did = 0;
    // Its two shelves, and how much on each.
    f32 s = (log2_(far > 2e-4f ? far : 2e-4f) + 12.3f) * (SHELVES / 14.5f); s = s < 0 ? 0 : s > SHELVES - 1.01f ? SHELVES - 1.01f : s; const i32 k = (i32)s; f32 p = smooth1(0.12f, 0.88f, s - k); c->shelf = k; c->share = p; c->on = s - k; n += 1; if (n >= MOST) break;
  }
  DRAWN = n;
  /* Each on its shelves. On a shelf the lit ones first, then the dark ones shared by two shelves, then the whole ones by how far off they are. */
#define SHELVED(e, at_, much_) { const i32 q_ = (at_); NEXT[e] = FIRST[q_]; FIRST[q_] = (e); PART[e] = (much_); }
  for (i32 i = 0; i < n; i += 1) { const One *c = &ONES[i]; i32 parted = c->lit || P[25] <= 1; for (i32 j = 0; j < n && !parted; j += 1) { const One *o = &ONES[j]; if (o->lit && (o->shelf == c->shelf || o->shelf == c->shelf + 1) && o->x0 < c->x0 + c->tw && c->x0 < o->x0 + o->tw && o->y0 < c->y0 + c->th && c->y0 < o->y0 + o->th) parted = 1; }
    if (!parted) SHELVED(i * 2, c->shelf * PLACES + 2 + (i32)(c->on * (PLACES - 2)), 1) else { SHELVED(i * 2, c->shelf * PLACES + !c->lit, 1 - c->share) SHELVED(i * 2 + 1, (c->shelf + 1) * PLACES + !c->lit, -c->share) } }
  i32 all_ = 0; for (i32 k = 0; k < (SHELVES + 1) * PLACES + 2; k += 1) for (i32 e = FIRST[k]; e >= 0; e = NEXT[e]) if (PART[e] != 0) ORDER[all_++] = e;
  for (i32 i = 0; i < all_; i += 1) { const i32 e = ORDER[i]; One *c = &ONES[e >> 1]; if (!c->did) { /* (Round in a ring: a cloud is on two neighbouring shelves, so what was asked long ago is done with.) */ const i32 room_ = (((NODES_(c->tw, c->step) + 3) & ~3) * NODES_(c->th, c->down) * (c->lit ? 2 : 1) + 11) & ~3; if (used + room_ > NODES) used = 0; c->node = used; used += room_; torn(c, w4, w4 - 1); c->did = 1; } laid(c, w4, w4, h4, PART[e]); }
  // (How far off what hides stands: the mean, by what each hides.)
  // (And for a whole square of dots how far off the farthest of those stands, where all of it lies behind one: what is farther is hidden by as much as COARSE says.)
  const V none = F(__builtin_inff()); for (i32 y = 0; y < h4; y += 1) for (i32 x = 0; x < w4; x += 1) { V most = F(0); for (i32 r = 0; r < 4; r += 1) { const i32 i = ((y * 4 + r) * w4 + x) * 4; const V hid = SUB(F(1), LOAD(T + i)), far = SEL(DIV(LOAD(FAR_ + i), hid), none, wasm_f32x4_gt(hid, F(0.004f))); PUT(FAR_ + i, far); most = MAX(most, far); }
    const V two = MAX(most, wasm_i32x4_shuffle(most, most, 2, 3, 0, 1)); FARTHEST[y * w4 + x] = wasm_f32x4_extract_lane(MAX(two, wasm_i32x4_shuffle(two, two, 1, 0, 3, 2)), 0); }
}
/** The planes of light whole, nought where there is none (the checks look at them). */
EXPORT("whole") void whole_(i32 w, i32 h) { const i32 w4 = (w + 3) >> 2, h4 = (h + 3) >> 2; for (i32 y = 0; y < h4; y += 1) for (i32 x = 0; x < w4; x += 1) if (!SHONE[y * w4 + x]) for (i32 r = 0; r < 4; r += 1) { const i32 at = ((y * 4 + r) * w4 + x) * 4; PUT(ROSE + at, F(0)); PUT(BLUE + at, F(0)); } }
/** Over the picture: what lies behind dimmed, and the light in fifteen steps of the page's 4 x 4 pattern. */
static const f32 PAT[16] = {0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5};
/** Three colours of four dots, each a whole number that may run over, packed (what is over the top is the top). */
static inline V packed(V r, V g, V b) { const V rg = wasm_i16x8_narrow_i32x4(r, g), ba = wasm_i16x8_narrow_i32x4(b, wasm_i32x4_const_splat(255)), all = wasm_u8x16_narrow_i16x8(rg, ba); return wasm_i8x16_shuffle(all, all, 0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15); }
EXPORT("lay") void lay(i32 w, i32 h, u32 ground) {
  const i32 st = (w + 3) & ~3; const V low = wasm_i32x4_const_splat(255), G = wasm_i32x4_splat((i32)ground); const f32 light = P[13]; const V soil[3] = {F(P[16]), F(P[17]), F(P[18])}, rosy[3] = {F(P[19]), F(P[20]), F(P[21])}, bluish[3] = {F(P[22]), F(P[23]), F(P[24])};
  for (i32 y = 0; y < h; y += 1) { const V pat = MUL(ADD(LOAD(PAT + (y & 3) * 4), F(0.5f)), F(1 / 16.0f)); u32 *row = PIX + y * st;
    for (i32 x = 0; x < w; x += 4) { const i32 i = y * st + x; const i32 on = SHONE[(y >> 2) * (st >> 2) + (x >> 2)]; const V t = LOAD(T + i), ro = on ? MUL(LOAD(ROSE + i), F(light)) : F(0), bl = on ? MUL(LOAD(BLUE + i), F(light)) : F(0); const V lit = wasm_f32x4_gt(ADD(ro, bl), F(0.004f)); if (!wasm_v128_any_true(wasm_v128_or(lit, wasm_f32x4_lt(t, F(0.996f))))) continue;
#define STEPS(v) MUL(wasm_f32x4_floor(ADD(MUL(v, F(15)), pat)), F(1 / 15.0f))
      const V was = LOAD(row + x), under = SEL(G, was, wasm_i32x4_eq(was, F(0))), hid = SUB(F(1), t), through[3] = {MUL(F(0.5f), ADD(t, wasm_f32x4_sqrt(t))), t, MUL(F(0.5f), ADD(t, MUL(t, t)))} /* (Dust lets red through before blue: what shines behind it browns, and before black sky it is black.) */;
#define ONE_(k, shift) down((ADD(ADD(MUL(wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(under, shift), low)), through[k]), MUL(hid, soil[k])), LIGHT_(k))))
      /* (Most squares have dark clouds alone.) */
      if (!on) {
#define LIGHT_(k) F(0.5f)
        PUT(row + x, packed(ONE_(0, 0), ONE_(1, 8), ONE_(2, 16))); continue; }
#undef LIGHT_
#define LIGHT_(k) ADD(ADD(MUL(r, rosy[k]), MUL(b, bluish[k])), F(0.5f))
      const V r = STEPS(ro), b = STEPS(bl); PUT(row + x, packed(ONE_(0, 0), ONE_(1, 8), ONE_(2, 16))); } }
}
