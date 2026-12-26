/*
 * THE DISC'S SUNS, ONE BY ONE (starfieldplus/light-stays.ts), four at a time. Made into light-stays-kernel.ts by Temp/arms-swift/build-stays.sh.
 * The sums of the page's own `deal` and `someSuns`, and the very same picture. Those are done in long numbers (f64, JavaScript's own); here nearly all is done in short ones (f32), which go twice as many at a time, and WHEREVER A SHORT
 * NUMBER COULD COME OUT ON THE OTHER SIDE of what is asked of it (which dot, which place in a table, which of 255 steps) that one sun is asked again in long ones (`truly`): two or three in a hundred. Whoever changes the one file
 * changes the other. `deal` keeps a size's suns; `asked` asks each kept sun whether it is in the picture, how bright, and behind how much dust: those that are stand on a list, in the order they were dealt. What lies in the picture
 * already, and the clouds before them, are the page's: they are not copied in here for the few thousand dots that ask for them, the page puts those few beside the list; and `shade` makes a colour of each.
 */
#include <wasm_simd128.h>
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32; typedef int i32; typedef float f32; typedef double f64;
extern u8 __heap_base;
#define V v128_t
#define F(v) wasm_f32x4_splat((f32)(v))
#define ADD wasm_f32x4_add
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
#define DIV wasm_f32x4_div
#define SQRT wasm_f32x4_sqrt
#define LEAST wasm_f32x4_pmin
#define MOST wasm_f32x4_pmax
#define SIZE wasm_f32x4_abs
#define DOWN wasm_f32x4_floor
#define AND wasm_v128_and
#define OR wasm_v128_or
#define PICK wasm_v128_bitselect
#define BITS wasm_i32x4_bitmask
#define LANE wasm_i32x4_extract_lane
/** A whole number of 0 or over, as one to count by. */
#define WHOLE(v) AND(ADD(v, F(8388608)), wasm_i32x4_splat(0x7fffff))
/** Whether it lies within `d` of the next whole number or the last: `f` is what is over a whole one. */
#define NEAR_ONE(f, d) OR(wasm_f32x4_lt(f, F(d)), wasm_f32x4_gt(f, F(1 - (d))))
#define INT(v) __builtin_wasm_trunc_saturate_s_i32_f64(v)
#define ROOT __builtin_sqrt
#define FLOOR __builtin_floor
#define ABS __builtin_fabs
#define SIDE 256
#define WAYS 256
#define OUTS 14
#define NEARS 512
#define FALLS 1024
#define FALL_TO 6
#define BALL 256
#define THINS 1024
#define THIN_TO 8
#define TO_A_SQUARE 12
/** So many sizes at the most, and one list more: the one being dealt ahead. */
#define SLOTS 16
/* What the page says in P: 0 eye(3), 3 ahead(3), 6 right(3), 9 up(3); 12 focal, 13 w, 14 h, 15 near, 16 band, 17 share, 18 ends[OUTS]; for `deal` 19 how far the largest size is seen, 20 the most slack there is, 21 box, 22 how high they stand, 23 the ball's height, 24 the ball's reach, 25 cloud, 26 gaps, 27 and 28 the clouds' turn; for `shade` 29 how deep a cloud's front is, 30 how far up the inks go, 31 how much of its own heat's colour a sun has; 32 how much the light lies along the disc (`flatly`). */
static f64 *P; static f32 *STEP, *FALL, *DIM, *HIGH, *BALLT, *THIN, *LUCK; static u16 *LIKELY; static u32 *WORN;
static u32 top_, base_; static i32 cap_, listed_;
/* The kept suns, list by list: x, y, z, how bright, its place's ink with its own heat in the top eighth; and the list for the page: which dot, how far, how bright, the ink, and which sun it is; beside them, the page's: the cloud there. */
typedef struct { f32 *x, *y, *z, *luck; u32 *ink; i32 n; } Kept;
static Kept K[SLOTS]; static i32 *AT; static f32 *AWAY, *MUCH, *VEIL, *FAR; static u32 *INK, *INKS, *WHO; static f64 REACH[SLOTS], LIFT[SLOTS];
static void draws(void);
static u32 room(u32 bytes) { const u32 at = (top_ + 63) & ~63u; top_ = at + bytes; return at; }
static i32 grown(void) { const u32 have = __builtin_wasm_memory_size(0) * 65536u; return !(top_ > have && __builtin_wasm_memory_grow(0, (top_ - have + 65535) >> 16) == (u32)-1); }
__attribute__((export_name("open"))) i32 open_(void) {
  top_ = (u32)&__heap_base; const u32 p = room(64 * 8), s = room(NEARS * 4), f = room((FALLS + 1) * 4), d = room(WAYS * (OUTS + 1) * 4 + 16), h = room(256 * 4), b = room((BALL + 1) * 4), t = room(THINS * 4), l = room(256 * 4), m = room(SIDE * SIDE * 2), w = room(SIDE * SIDE * 4), q = room(256 * 4); if (!grown()) return 0;
  P = (f64 *)p; STEP = (f32 *)s; FALL = (f32 *)f; DIM = (f32 *)d; HIGH = (f32 *)h; BALLT = (f32 *)b; THIN = (f32 *)t; LUCK = (f32 *)l; LIKELY = (u16 *)m; WORN = (u32 *)w; INKS = (u32 *)q; base_ = top_; draws(); return 1;
}
/** Room for so many suns of each of so many lists, and for so many on the page's. What was kept is gone. */
__attribute__((export_name("room"))) i32 room_(i32 slots, i32 cap) {
  top_ = base_; const u32 c = (u32)cap; Kept to[SLOTS]; for (i32 k = 0; k < slots; k += 1) { const u32 x = room(c * 4), y = room(c * 4), z = room(c * 4), l = room(c * 4), i = room(c * 4); to[k] = (Kept){ (f32 *)x, (f32 *)y, (f32 *)z, (f32 *)l, (u32 *)i, 0 }; }
  const u32 most = c * (u32)slots, a = room(most * 4 + 64), w = room(most * 4 + 64), m = room(most * 4 + 64), i = room(most * 4 + 64), o = room(most * 4 + 64), v = room(most * 4 + 64), f = room(most * 4 + 64); if (!grown()) return 0;
  for (i32 k = 0; k < slots; k += 1) K[k] = to[k]; AT = (i32 *)a; AWAY = (f32 *)w; MUCH = (f32 *)m; INK = (u32 *)i; WHO = (u32 *)o; VEIL = (f32 *)v; FAR = (f32 *)f; cap_ = cap; return 1;
}
__attribute__((export_name("at"))) i32 at_(i32 w) { void *of[] = { P, STEP, FALL, DIM, HIGH, BALLT, THIN, LUCK, LIKELY, WORN, INKS, AT, INK, VEIL, FAR }; return (i32)of[w]; }

static inline f64 less(f64 a, f64 b) { return a < b ? a : b; }
static inline f64 more(f64 a, f64 b) { return a > b ? a : b; }
/** A corner of the clouds they stand in, 0 to 1. */
static inline f64 cloudAt(i32 x, i32 z, i32 size) { u32 t = (u32)(x + 977) * 0x9e3779b1u ^ (u32)(z + 5261) * 0x85ebca6bu ^ (u32)(size + 11) * 0xc2b2ae35u; t = (t ^ (t >> 15)) * 0x2c1b3c6du; return ((t ^ (t >> 13)) >> 16) / 65535.0; }
#define LONG(v) wasm_f64x2_convert_low_i32x4(v)
#define UPPER(v) wasm_i32x4_shuffle(v, v, 2, 3, 2, 3)
#define SHORT(p, q) wasm_i32x4_shuffle(wasm_f32x4_demote_f64x2_zero(p), wasm_f32x4_demote_f64x2_zero(q), 0, 1, 4, 5)
#define PLACE(v) wasm_f64x2_trunc(wasm_f64x2_add(wasm_f64x2_mul(v, wasm_f64x2_splat(k)), wasm_f64x2_splat(SIDE / 2)))
/** Of four, those that `on` names, moved down side by side. */
static V DRAW[16];
static void draws(void) { for (i32 on = 0; on < 16; on += 1) { u8 b[16]; i32 to = 0; for (i32 q = 0; q < 4; q += 1) if (on >> q & 1) { for (i32 c = 0; c < 4; c += 1) b[to * 4 + c] = (u8)(q * 4 + c); to += 1; } for (to *= 4; to < 16; to += 1) b[to] = 0; DRAW[on] = wasm_v128_load(b); } }
static const u8 HOW_MANY[16] = { 0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4 };
#define PUT(p, v) wasm_v128_store((p), wasm_i8x16_swizzle((v), draw))
/** How thick the clouds are at a square, and so how many of its suns there are, in long numbers. */
static f64 crowdAt(i32 cx, i32 cz, i32 size) {
  const f64 cloud = P[25], gaps = P[26], px = (cx * P[27] - cz * P[28]) / cloud, pz = (cx * P[28] + cz * P[27]) / cloud, qx = FLOOR(px), qz = FLOOR(pz), ex = (px - qx) * (px - qx) * (3 - 2 * (px - qx)), ez = (pz - qz) * (pz - qz) * (3 - 2 * (pz - qz)); const i32 ix = INT(qx), iz = INT(qz);
  const f64 thick = (cloudAt(ix, iz, size) * (1 - ex) + cloudAt(ix + 1, iz, size) * ex) * (1 - ez) + (cloudAt(ix, iz + 1, size) * (1 - ex) + cloudAt(ix + 1, iz + 1, size) * ex) * ez; return 1 - gaps + gaps * 7.2 * thick * thick * thick * thick;
}
static f64 howMany(i32 cx, i32 cz, i32 size, u32 here) { return less(1, (here * crowdAt(cx, cz, size)) / 65536); }
/** How many of a square's suns stand in a layer so thick, where they stand so high. */
static f64 inLayer(i32 layer, f64 thick, f64 stand) { const f64 q = (ABS(layer + 0.5) * thick) / stand; return q >= THIN_TO ? 0 : less(1, (THIN[INT(q * (THINS / THIN_TO))] * thick) / stand); }
/** Four corners at a time, 0 to 65,535. */
static inline V corners(V t) { t = wasm_i32x4_mul(wasm_v128_xor(t, wasm_u32x4_shr(t, 15)), wasm_u32x4_splat(0x2c1b3c6du)); return wasm_f32x4_convert_i32x4(wasm_u32x4_shr(wasm_v128_xor(t, wasm_u32x4_shr(t, 13)), 16)); }
/** The suns of a row to be tried: their numbers, where their square begins, which it is, their layer (or how high they stand there), how thick the clouds are. */
#define TRIES 4096
static u32 TRY_A[TRIES + 16]; static f32 TRY_X[TRIES + 16], TRY_Y[TRIES + 16]; static i32 TRY_C[TRIES + 16]; static f64 TRY_M[TRIES + 16];
static f64 S0, S1;
static inline void within(f64 by, f64 at) { if (ABS(by) < 1e-12) { if (at > 0) S1 = S0; } else if (by > 0) S1 = less(S1, -at / by); else S0 = more(S0, -at / by); }

/** The suns of a size dealt into a list, from where the eye is, and as far outside the picture as `loose` says. How many; -1: more than there is room for. (Which squares are gone to is asked with the most slack there is, whatever `loose` is, as the page's own `deal` does: see there.) */
__attribute__((export_name("deal"))) i32 deal(i32 slot, i32 size, f64 side, f64 tanW, f64 tanH, f64 loose) {
  Kept *const out = K + slot; const i32 cap = cap_ - TO_A_SQUARE - 8; f32 *const X = out->x, *const Y = out->y, *const Z = out->z, *const L = out->luck; u32 *const N = out->ink; i32 got = out->n = 0;
  const f64 ox = P[0], oy = P[1], oz = P[2], fx = P[3], fy = P[4], fz = P[5], rx = P[6], ry = P[7], rz = P[8], ux = P[9], uy = P[10], uz = P[11], box = P[21], gaps = P[26], cloud = P[25], t0 = P[27], t1 = P[28];
  const f64 k = SIDE / box, edge = box / 2, outW = ROOT(1 + tanW * tanW), outH = ROOT(1 + tanH * tanH), upW = ABS(ry) + ABS(fy) * tanW, upH = ABS(uy) + ABS(fy) * tanH, two = (f64)(1 << size), s = side / two;
  const f64 slack = (loose * P[19]) / two, broad = (P[20] * P[19]) / two, thick0 = P[19] / two, far = thick0 + slack, over = thick0 + broad, far2 = far * far, over2 = over * over, top0 = P[22] + P[23], ballTo = 4 * P[24] * P[24]; const i32 layered = size >= 6, wide0 = size <= 1;
  const i32 l0 = layered ? INT(FLOOR((oy - far) / thick0)) : 0, l1 = layered ? INT(FLOOR((oy + far) / thick0)) : 0; const f64 low = more(0, ABS(oy) - 3 * top0), reach = ROOT(more(0, over2 - low * low)), span = s * 0.71 + broad, close = s * 0.71 + slack, most = layered ? 2 * over : 3 * top0;
  const f64 afy = ABS(fy);
  const i32 z0 = INT(FLOOR(more(-edge, oz - reach) / s)), z1 = INT(FLOOR(less(edge, oz + reach) / s));
  /* (A sun's numbers follow from the one before it, two steps a sun: so four of them at once, and on by eight steps.) */
  const u32 M = 0x19660du, C = 0x3c6ef35fu; u32 m_ = 1, c_ = 0, ms[9], cs[9]; for (i32 n = 1; n <= 8; n += 1) { m_ *= M; c_ = c_ * M + C; ms[n] = m_; cs[n] = c_; }
  const V MA = wasm_u32x4_make(ms[1], ms[3], ms[5], ms[7]), CA = wasm_u32x4_make(cs[1], cs[3], cs[5], cs[7]), ONE_M = wasm_u32x4_splat(M), ONE_C = wasm_u32x4_splat(C), ON_M = wasm_u32x4_splat(ms[8]), ON_C = wasm_u32x4_splat(cs[8]);
  /* (Short numbers do for asking which to keep: with a hair to spare, and one too many is seen by nobody.) */
  const f64 hair = far * 3e-5; const V Fx = F(fx), Fy = F(fy), Fz = F(fz), Rx = F(rx), Ry = F(ry), Rz = F(rz), Ux = F(ux), Uy = F(uy), Uz = F(uz), TW = F(tanW), TH = F(tanH), AW = F(slack * outW + hair), AH = F(slack * outH + hair), BACK = F(-slack - hair), FAR2 = F(far2 * 1.0001), PART = F(s / 4096), LOW = wasm_i32x4_splat(0xfff);
  /* (How high they stand so far out; 0: from here all of them would be too high or too low to be seen.) */
  f32 TALLS[BALL + 1]; for (i32 n = 0; n <= BALL; n += 1) TALLS[n] = ABS(oy) - 3 * (f64)BALLT[n] > over ? 0 : BALLT[n]; const V SEED = wasm_u32x4_splat((u32)(size + 11) * 0xc2b2ae35u);
  /* (`inLayer` by layer and by how far out: reckoned when first asked for.) */
  static f32 SHARE[8][BALL + 1]; if (layered) for (i32 layer = 0; layer <= l1 - l0; layer += 1) for (i32 n = 0; n <= BALL; n += 1) SHARE[layer][n] = -1;
  i32 FROM[8], TO[8];
  for (i32 cz = z0; cz <= z1; cz += 1) {
    const f64 mz = (cz + 0.5) * s; const i32 vm = INT(mz * k + SIDE / 2); if (vm < 0 || vm >= SIDE) continue;
    const f64 e0 = more(0, ABS(mz - oz) - s), wide = ROOT(more(0, reach * reach - e0 * e0)), bz = mz - oz, by = -oy, a0 = by * fy + bz * fz, a1 = by * ry + bz * rz, a2 = by * uy + bz * uz;
    S0 = -wide - s; S1 = wide + s;
    within(-fx, -a0 - span - most * afy); within(rx - fx * tanW, a1 - a0 * tanW - span * outW - most * upW); within(-rx - fx * tanW, -a1 - a0 * tanW - span * outW - most * upW);
    within(ux - fx * tanH, a2 - a0 * tanH - span * outH - most * upH); within(-ux - fx * tanH, -a2 - a0 * tanH - span * outH - most * upH);
    const f64 broad0 = S0, broad1 = S1;
    /* (And what can be seen with this one's own slack, a layered size's columns counted from the eye's height: none is lost by it.) */
    const f64 e1 = more(0, ABS(mz - oz) - s * 0.51), wide1 = ROOT(more(0, far2 - e1 * e1)) + s * 0.51, b1 = layered ? 0 : by, c0 = b1 * fy + bz * fz, c1 = b1 * ry + bz * rz, c2 = b1 * uy + bz * uz, most1 = layered ? far : 3 * top0; S0 = more(S0, -wide1); S1 = less(S1, wide1);
    within(-fx, -c0 - close - most1 * afy); within(rx - fx * tanW, c1 - c0 * tanW - close * outW - most1 * upW); within(-rx - fx * tanW, -c1 - c0 * tanW - close * outW - most1 * upW);
    within(ux - fx * tanH, c2 - c0 * tanH - close * outH - most1 * upH); within(-ux - fx * tanH, -c2 - c0 * tanH - close * outH - most1 * upH);
    if (S0 >= S1) continue;
    /* (Of a layered size, from which square to which each layer can be in the picture and near enough, said for the whole row: a square and layer at a time there were three to ask for each with a sun to keep.) */
    i32 first = 0x7fffffff, end = -0x7fffffff;
    if (layered) {
      const i32 b0 = INT(FLOOR((ox + broad0) / s - 0.5)) + 1, b1_ = INT(FLOOR((ox + broad1) / s - 0.5)); const f64 e2 = more(0, ABS(bz) - s * 0.51), had0 = S0, had1 = S1, tall1 = thick0 / 2;
      for (i32 layer = l0; layer <= l1; layer += 1) {
        const f64 up_ = (layer + 0.5) * thick0 - oy, off = more(0, ABS(up_) - tall1 * 1.001), left = far2 - e2 * e2 - off * off, wide2 = ROOT(more(0, left)) + s * 0.51, d0 = up_ * fy + bz * fz, d1 = up_ * ry + bz * rz, d2 = up_ * uy + bz * uz; S0 = more(had0, -wide2); S1 = less(had1, wide2);
        within(-fx, -d0 - close - tall1 * afy); within(rx - fx * tanW, d1 - d0 * tanW - close * outW - tall1 * upW); within(-rx - fx * tanW, -d1 - d0 * tanW - close * outW - tall1 * upW);
        within(ux - fx * tanH, d2 - d0 * tanH - close * outH - tall1 * upH); within(-ux - fx * tanH, -d2 - d0 * tanH - close * outH - tall1 * upH);
        i32 from = INT(FLOOR((ox + S0) / s)), to = INT(FLOOR((ox + S1) / s)); if (from < b0) from = b0; if (to > b1_) to = b1_; if (S0 >= S1 || left < 0) to = from - 1; FROM[layer - l0] = from; TO[layer - l0] = to; if (from <= to) { if (from < first) first = from; if (to > end) end = to; }
      }
      if (first > end) continue; S0 = more(had0, first * s - ox); S1 = less(had1, (end + 1) * s - ox);
    }
    const i32 x0 = INT(FLOOR(more(-edge, ox + S0) / s)), x1 = INT(FLOOR(less(edge, ox + S1) / s));
    const f64 pz0 = cz * t1, pz1 = cz * t0; const u16 *const row = LIKELY + vm * SIDE;
    /* First the suns to be tried, one behind the other over all the row's squares (or half a square's suns stand alone in a four); then those, four at a time. */
    for (i32 c4 = x0; c4 <= x1;) { i32 tried = 0;
    for (; c4 <= x1 && tried < TRIES - 200; c4 += 4) {
      /* FOUR SQUARES OF THE ROW: which place of the galaxy each is in, how high its suns stand, and (below) how many it has. */
      const V where = wasm_i32x4_add(wasm_i32x4_splat(c4), wasm_i32x4_make(0, 1, 2, 3)); u32 on4 = x1 - c4 >= 3 ? 15 : (1u << (x1 - c4 + 1)) - 1;
#define MID(v) wasm_f64x2_mul(wasm_f64x2_add(LONG(v), wasm_f64x2_splat(0.5)), wasm_f64x2_splat(s))
      const V m0 = MID(where), m1 = MID(UPPER(where)), u4 = SHORT(PLACE(m0), PLACE(m1)); on4 &= BITS(AND(wasm_f32x4_ge(u4, F(0)), wasm_f32x4_lt(u4, F(SIDE)))); if (!on4) continue;
#define BALLS(v) wasm_f64x2_floor(wasm_f64x2_pmin(wasm_f64x2_splat(BALL), wasm_f64x2_mul(wasm_f64x2_add(wasm_f64x2_mul(v, v), wasm_f64x2_splat(mz * mz)), wasm_f64x2_splat(BALL / ballTo))))
      const V U4 = AND(WHOLE(u4), wasm_i32x4_splat(SIDE - 1)), ball = WHOLE(SHORT(BALLS(m0), BALLS(m1))), here4 = wasm_i32x4_make(row[LANE(U4, 0)], row[LANE(U4, 1)], row[LANE(U4, 2)], row[LANE(U4, 3)]);
      const V stand4 = wasm_f32x4_make(TALLS[LANE(ball, 0)], TALLS[LANE(ball, 1)], TALLS[LANE(ball, 2)], TALLS[LANE(ball, 3)]); on4 &= BITS(AND(wasm_i32x4_gt(here4, wasm_i32x4_splat(0)), wasm_f32x4_gt(stand4, F(0)))); if (!on4) continue;
      if (!layered) {
        /* (The square wholly out of the picture.) */
        const V bx4 = SHORT(wasm_f64x2_sub(m0, wasm_f64x2_splat(ox)), wasm_f64x2_sub(m1, wasm_f64x2_splat(ox))), tall4 = MUL(stand4, F(3)), ahead4 = ADD(F(a0), MUL(bx4, Fx));
        on4 &= BITS(AND(wasm_f32x4_ge(ADD(ahead4, MUL(tall4, F(afy))), F(-close - hair)), AND(wasm_f32x4_le(SUB(SUB(SIZE(ADD(F(a1), MUL(bx4, Rx))), MUL(ahead4, TW)), MUL(tall4, F(upW))), F(close * outW + hair)), wasm_f32x4_le(SUB(SUB(SIZE(ADD(F(a2), MUL(bx4, Ux))), MUL(ahead4, TH)), MUL(tall4, F(upH))), F(close * outH + hair))))); if (!on4) continue;
      } else { u32 any = 0; for (i32 layer = 0; layer <= l1 - l0; layer += 1) any |= BITS(AND(wasm_i32x4_ge(where, wasm_i32x4_splat(FROM[layer])), wasm_i32x4_le(where, wasm_i32x4_splat(TO[layer])))); on4 &= any; if (!on4) continue; }
      /* The clouds they stand in, between four corners: from which corner the first of the four is reckoned, in long numbers, and the rest from there. */
      const f64 px0 = (c4 * t0 - pz0) / cloud, qx0 = FLOOR(px0), pzz = (c4 * t1 + pz1) / cloud, qz0 = FLOOR(pzz); const V px = ADD(F(px0 - qx0), MUL(wasm_f32x4_make(0, 1, 2, 3), F(t0 / cloud))), pz = ADD(F(pzz - qz0), MUL(wasm_f32x4_make(0, 1, 2, 3), F(t1 / cloud))), fx4 = DOWN(px), fz4 = DOWN(pz), gx = SUB(px, fx4), gz = SUB(pz, fz4);
#define EASY(v) MUL(MUL(v, v), SUB(F(3), ADD(v, v)))
      const V ex = EASY(gx), ez = EASY(gz), HX = wasm_i32x4_mul(wasm_i32x4_add(wasm_i32x4_splat(INT(qx0) + 977), WHOLE(fx4)), wasm_u32x4_splat(0x9e3779b1u)), HX1 = wasm_i32x4_add(HX, wasm_u32x4_splat(0x9e3779b1u)), HZ = wasm_v128_xor(wasm_i32x4_mul(wasm_i32x4_add(wasm_i32x4_splat(INT(qz0) + 5261), WHOLE(fz4)), wasm_u32x4_splat(0x85ebca6bu)), SEED), HZ1 = wasm_v128_xor(wasm_i32x4_mul(wasm_i32x4_add(wasm_i32x4_splat(INT(qz0) + 5262), WHOLE(fz4)), wasm_u32x4_splat(0x85ebca6bu)), SEED);
      const V c00 = corners(wasm_v128_xor(HX, HZ)), c10 = corners(wasm_v128_xor(HX1, HZ)), c01 = corners(wasm_v128_xor(HX, HZ1)), c11 = corners(wasm_v128_xor(HX1, HZ1)), l00 = ADD(c00, MUL(SUB(c10, c00), ex)), l01 = ADD(c01, MUL(SUB(c11, c01), ex)), thick = MUL(ADD(l00, MUL(SUB(l01, l00), ez)), F(1 / 65535.0)), thick2 = MUL(thick, thick);
      const V whole4 = MUL(LEAST(F(1), MUL(wasm_f32x4_convert_i32x4(here4), MUL(ADD(F(1 - gaps), MUL(F(gaps * 7.2), MUL(thick2, thick2))), F(1 / 65536.0)))), F(TO_A_SQUARE)), HC = wasm_v128_xor(wasm_i32x4_mul(wasm_i32x4_add(where, wasm_i32x4_splat(4099)), wasm_u32x4_splat(0x9e3779b1u)), wasm_u32x4_splat((u32)(cz + 8209) * 0x85ebca6bu));
      /* How many suns each has in each layer: as many as there is light. (Where that is a hair from one more or one less, it is reckoned again in long numbers.) */
      u32 TURN[8][4]; i32 LAST[8][4]; f32 stands[4]; i32 at4[4]; wasm_v128_store(at4, U4); wasm_v128_store(stands, stand4);
      for (i32 layer = l0; layer <= l1; layer += 1) {
        V turn = wasm_v128_xor(HC, wasm_u32x4_splat((u32)(size + 1 + layer * 64) * 0xc2b2ae35u)); turn = wasm_i32x4_mul(wasm_v128_xor(turn, wasm_u32x4_shr(turn, 15)), wasm_u32x4_splat(0x2c1b3c6du)); turn = wasm_v128_xor(turn, wasm_u32x4_shr(turn, 13)); u32 on = on4, unsure = 0;
        V suns = wide0 ? F(TO_A_SQUARE) : whole4;
        if (layered) {
          on &= BITS(AND(wasm_i32x4_ge(where, wasm_i32x4_splat(FROM[layer - l0])), wasm_i32x4_le(where, wasm_i32x4_splat(TO[layer - l0])))); if (!on) { wasm_v128_store(LAST[layer - l0], F(0)); continue; }
          f32 *const t = SHARE[layer - l0]; const i32 q0 = LANE(ball, 0), q1 = LANE(ball, 1), q2 = LANE(ball, 2), q3 = LANE(ball, 3); if ((t[q0] < 0) | (t[q1] < 0) | (t[q2] < 0) | (t[q3] < 0)) for (i32 q = 0, of[4] = { q0, q1, q2, q3 }; q < 4; q += 1) t[of[q]] = (f32)inLayer(layer, thick0, BALLT[of[q]]);
          suns = MUL(suns, wasm_f32x4_make(t[q0], t[q1], t[q2], t[q3]));
        }
        const V all = ADD(suns, MUL(wasm_f32x4_convert_i32x4(AND(wasm_u32x4_shr(turn, 8), wasm_i32x4_splat(0xffff))), F(1 / 65536.0))), A = DOWN(all); unsure |= BITS(NEAR_ONE(SUB(all, A), 0.0001)); unsure &= on;
        wasm_v128_store(TURN[layer - l0], turn); wasm_v128_store(LAST[layer - l0], AND(WHOLE(A), wasm_i32x4_ne(AND(wasm_i32x4_splat((i32)on), wasm_i32x4_make(1, 2, 4, 8)), wasm_i32x4_splat(0))));
        if (!wide0) while (unsure) { const i32 q = __builtin_ctz(unsure); unsure &= unsure - 1; f64 many = howMany(c4 + q, cz, size, row[at4[q]]) * TO_A_SQUARE; if (layered) many *= inLayer(layer, thick0, stands[q]); LAST[layer - l0][q] = INT(FLOOR(many + ((TURN[layer - l0][q] >> 8) & 0xffff) / 65536.0)); }
      }
      for (; on4; on4 &= on4 - 1) {
        const i32 lane = __builtin_ctz(on4), cx = c4 + lane; const f64 crowd = wide0 ? crowdAt(cx, cz, size) : 0; const V square = wasm_i32x4_splat(cx), begins = F(cx * s - ox);
        for (i32 layer = 0; layer <= l1 - l0; layer += 1) {
          const i32 last = LAST[layer][lane]; const V tall = layered ? F(layer + l0) : F(stands[lane]); V a = wasm_i32x4_add(wasm_i32x4_mul(wasm_u32x4_splat(TURN[layer][lane]), MA), CA);
          for (i32 n = 0;;) { wasm_v128_store(TRY_A + tried + n, a); wasm_v128_store(TRY_X + tried + n, begins); wasm_v128_store(TRY_C + tried + n, square); wasm_v128_store(TRY_Y + tried + n, tall); if (wide0) for (i32 q = 0; q < 4; q += 1) TRY_M[tried + n + q] = crowd; n += 4; if (n >= last) break; a = wasm_i32x4_add(wasm_i32x4_mul(a, ON_M), ON_C); }
          tried += last;
        }
      }
    }
    const V Z0 = F(cz * s - oz), thick4 = F(thick0), step4 = F(thick0 / 256), rest4 = F(thick0 / 512 - oy), oy4 = F(oy);
    for (i32 n = 0; n < tried; n += 4) {
          const V a = wasm_v128_load(TRY_A + n), X0 = wasm_v128_load(TRY_X + n), cx4 = wasm_v128_load(TRY_C + n), tall = wasm_v128_load(TRY_Y + n);
          const V b = wasm_i32x4_add(wasm_i32x4_mul(a, ONE_M), ONE_C), A = wasm_v128_xor(a, wasm_u32x4_shr(a, 16)), B = wasm_v128_xor(b, wasm_u32x4_shr(b, 16)), nth = AND(B, wasm_i32x4_splat(255)), ax = AND(A, LOW), az = AND(wasm_u32x4_shr(A, 12), LOW);
          const V high = layered ? nth : wasm_f32x4_make(HIGH[LANE(nth, 0)], HIGH[LANE(nth, 1)], HIGH[LANE(nth, 2)], HIGH[LANE(nth, 3)]), dy = layered ? ADD(ADD(MUL(tall, thick4), rest4), MUL(wasm_f32x4_convert_i32x4(nth), step4)) : SUB(MUL(high, tall), oy4);
          const V dx = ADD(MUL(wasm_f32x4_convert_i32x4(ax), PART), X0), dz = ADD(MUL(wasm_f32x4_convert_i32x4(az), PART), Z0), depth = ADD(ADD(MUL(dx, Fx), MUL(dy, Fy)), MUL(dz, Fz));
          const V aside = SIZE(ADD(ADD(MUL(dx, Rx), MUL(dy, Ry)), MUL(dz, Rz))), above = SIZE(ADD(ADD(MUL(dx, Ux), MUL(dy, Uy)), MUL(dz, Uz)));
          u32 on = BITS(AND(AND(wasm_f32x4_lt(ADD(ADD(MUL(dx, dx), MUL(dz, dz)), MUL(dy, dy)), FAR2), wasm_f32x4_ge(depth, BACK)), AND(wasm_f32x4_le(SUB(aside, MUL(depth, TW)), AW), wasm_f32x4_le(SUB(above, MUL(depth, TH)), AH))));
          if (tried - n < 4) on &= (1u << (tried - n)) - 1; if (got > cap) return -1;
          if (on) {
            /* (Where it stands, to the last digit as the page has it.) */
#define SET(c, v) wasm_f64x2_mul(wasm_f64x2_add(c, wasm_f64x2_mul(LONG(v), wasm_f64x2_splat(1.0 / 4096))), wasm_f64x2_splat(s))
            const V x0_ = SET(LONG(cx4), ax), x1_ = SET(LONG(UPPER(cx4)), UPPER(ax)), z0_ = SET(wasm_f64x2_splat(cz), az), z1_ = SET(wasm_f64x2_splat(cz), UPPER(az)), u = SHORT(PLACE(x0_), PLACE(x1_)), v = SHORT(PLACE(z0_), PLACE(z1_));
            const V in = AND(AND(wasm_f32x4_ge(u, F(0)), wasm_f32x4_lt(u, F(SIDE))), AND(wasm_f32x4_ge(v, F(0)), wasm_f32x4_lt(v, F(SIDE)))), at = AND(WHOLE(ADD(MUL(v, F(SIDE)), u)), wasm_i32x4_splat(SIDE * SIDE - 1)); on &= BITS(in);
            const i32 p[4] = { LANE(at, 0), LANE(at, 1), LANE(at, 2), LANE(at, 3) };
            if (wide0) for (i32 q = 0; q < 4; q += 1) { u32 number[4]; wasm_v128_store(number, B); if ((f64)(number[q] >> 16) > LIKELY[p[q]] * TRY_M[n + q]) on &= ~(1u << q); }
#define TALL(v, t) (layered ? wasm_f64x2_mul(wasm_f64x2_add(wasm_f64x2_promote_low_f32x4(t), wasm_f64x2_mul(wasm_f64x2_add(LONG(v), wasm_f64x2_splat(0.5)), wasm_f64x2_splat(1.0 / 256))), wasm_f64x2_splat(thick0)) : wasm_f64x2_mul(wasm_f64x2_promote_low_f32x4(v), wasm_f64x2_promote_low_f32x4(t)))
            const V l = AND(wasm_u32x4_shr(B, 8), wasm_i32x4_splat(255)), draw = DRAW[on];
            PUT(X + got, SHORT(x0_, x1_)); PUT(Y + got, SHORT(TALL(high, tall), TALL(UPPER(high), UPPER(tall)))); PUT(Z + got, SHORT(z0_, z1_)); PUT(L + got, wasm_f32x4_make(LUCK[LANE(l, 0)], LUCK[LANE(l, 1)], LUCK[LANE(l, 2)], LUCK[LANE(l, 3)]));
            PUT(N + got, OR(AND(wasm_u32x4_make(WORN[p[0]], WORN[p[1]], WORN[p[2]], WORN[p[3]]), wasm_i32x4_splat(0xffffff)), AND(A, wasm_i32x4_splat((i32)0xff000000)))); got += HOW_MANY[on];
          }
          }
    }
  }
  /* (Three more, seen by nobody: they are asked by fours.) */
  for (i32 q = 0; q < 4; q += 1) { X[got + q] = Y[got + q] = Z[got + q] = 1e9f; L[got + q] = 0; N[got + q] = 0; } return out->n = got;
}

/** One sun in long numbers, the page's own sums in the page's own order: how bright before the arms' clouds; its dot and how far off. Under 0: it is not in the picture. */
static f64 truly(i32 slot, i32 n, i32 *at, f64 *away) {
  const Kept *const from = K + slot; const f64 far = REACH[slot], oy = P[1], y = from->y[n], dx = from->x[n] - P[0], dy = y - oy, dz = from->z[n] - P[2], depth = dx * P[3] + dy * P[4] + dz * P[5], band = P[16]; if (depth < P[15]) return -1;
  const f64 by = P[12] / depth, sx = P[13] / 2 + (dx * P[6] + dy * P[7] + dz * P[8]) * by, sy = P[14] / 2 - (dx * P[9] + dy * P[10] + dz * P[11]) * by; if (!(sx >= 0 && sx < P[13] && sy >= 0 && sy < P[14])) return -1;
  const f64 flat = dx * dx + dz * dz, d2 = flat + dy * dy; if (d2 >= far * far) return -1; f64 much = (far - ROOT(d2)) * LIFT[slot]; if (much > 1) much = 1;
  const f64 low = oy < y ? oy : y, top = oy < y ? y : oy, inside = (top < band ? top : band) - (low > -band ? low : -band);
  if (inside > 0) {
    const f64 t = dz / (ABS(dx) + ABS(dz) + 1e-9), way = dx >= 0 ? t : t >= 0 ? 2 - t : -2 - t; const i32 row = (INT((way + 2) * (WAYS / 4)) % WAYS) * (OUTS + 1), nth = INT(ROOT(ROOT(flat) / P[18]) * NEARS); const f64 at1 = STEP[nth < NEARS - 1 ? nth : NEARS - 1]; const i32 step = INT(at1);
    const f64 from1 = DIM[row + step], tau = ((from1 + (DIM[row + (step < OUTS ? step + 1 : OUTS)] - from1) * (at1 - step)) * inside) / more(1e-6, top - low); if (tau >= FALL_TO) return -1; much *= FALL[INT(tau * ((f64)FALLS / FALL_TO))];
  }
  *at = INT(sy) * (i32)P[13] + INT(sx); *away = ROOT(d2); return much;
}

__attribute__((export_name("begin"))) void begin(void) { listed_ = 0; }
/** Those of a list that are in the picture, put on the page's own list; how many stand there now. (All lengths from the eye, or a short number would have lost by then what sets a near sun apart from it.) */
__attribute__((export_name("asked"))) i32 asked(i32 slot, f64 far, f64 lift) {
  const Kept *const from = K + slot; REACH[slot] = far; LIFT[slot] = lift; const f32 hx = (f32)P[0], hy = (f32)P[1], hz = (f32)P[2]; const V ox = F(hx), oy = F(hy), oz = F(hz), ex = F(P[0] - hx), ey = F(P[1] - hy), ez = F(P[2] - hz);
  const V fx = F(P[3]), fy = F(P[4]), fz = F(P[5]), rx = F(P[6]), ry = F(P[7]), rz = F(P[8]), ux = F(P[9]), uy = F(P[10]), uz = F(P[11]), focal = F(P[12]), w = F(P[13]), h = F(P[14]), halfW = F(P[13] / 2), halfH = F(P[14] / 2), near = F(P[15]), up = F(P[16] - P[1]), under = F(-P[16] - P[1]), share = F(P[17]), end = F(1 / P[18]), far1 = F(far), far2 = F(far * far), rise = F(lift), none = F(0), one = F(1), two = F(2), tiny = F(1e-9), least = F(1e-6), faint = F(0.05 - 1e-6), count = F(FALLS / (f64)FALL_TO), WAY = F(WAYS / 4), STEPS = F(NEARS);
  i32 to = listed_; const i32 many = from->n; const V four = wasm_i32x4_splat(4), id = wasm_i32x4_splat(slot << 24); V nth_ = wasm_i32x4_make(0, 1, 2, 3);
  for (i32 n = 0; n < many; n += 4, nth_ = wasm_i32x4_add(nth_, four)) {
    const V dx = SUB(SUB(wasm_v128_load(from->x + n), ox), ex), dy = SUB(SUB(wasm_v128_load(from->y + n), oy), ey), dz = SUB(SUB(wasm_v128_load(from->z + n), oz), ez), depth = ADD(ADD(MUL(dx, fx), MUL(dy, fy)), MUL(dz, fz)), by = DIV(focal, depth);
    const V sx = ADD(halfW, MUL(ADD(ADD(MUL(dx, rx), MUL(dy, ry)), MUL(dz, rz)), by)), sy = SUB(halfH, MUL(ADD(ADD(MUL(dx, ux), MUL(dy, uy)), MUL(dz, uz)), by)), flat = ADD(MUL(dx, dx), MUL(dz, dz)), d2 = ADD(flat, MUL(dy, dy)), X = DOWN(sx), Y = DOWN(sy);
    /* (In the picture, or a hair outside it: whoever stands so near a dot's edge is asked again.) */
    const V edge = F(0.002), ok = AND(AND(AND(wasm_f32x4_ge(depth, near), wasm_f32x4_lt(d2, far2)), AND(wasm_f32x4_ge(ADD(sx, edge), none), wasm_f32x4_lt(SUB(sx, edge), w))), AND(wasm_f32x4_ge(ADD(sy, edge), none), wasm_f32x4_lt(SUB(sy, edge), h))); u32 on = BITS(ok); if (!on) continue;
    V unsure = OR(NEAR_ONE(SUB(sx, X), 0.002), OR(NEAR_ONE(SUB(sy, Y), 0.002), wasm_f32x4_lt(SIZE(SUB(depth, near)), least)));
    const V d = SQRT(d2); V much = LEAST(one, MUL(SUB(far1, d), rise));
    /* THE DUST between: as much of the way as lies in it. */
    const V top = MOST(dy, none), low = LEAST(dy, none), inside = SUB(LEAST(top, up), MOST(low, under)), in = wasm_f32x4_gt(inside, none);
    if (BITS(AND(in, ok))) {
      const V t = DIV(dz, ADD(ADD(SIZE(dx), SIZE(dz)), tiny)), way = PICK(t, SUB(PICK(two, F(-2), wasm_f32x4_ge(t, none)), t), wasm_f32x4_ge(dx, none)), row = MUL(ADD(way, two), WAY), out = MUL(SQRT(MUL(SQRT(flat), end)), STEPS), R = DOWN(row), O = DOWN(out);
      const V r = AND(WHOLE(R), wasm_i32x4_splat(WAYS - 1)), o = WHOLE(LEAST(O, F(NEARS - 1))); V lo = none, hi = none, part;
      { const f32 a0 = STEP[LANE(o, 0)], a1 = STEP[LANE(o, 1)], a2 = STEP[LANE(o, 2)], a3 = STEP[LANE(o, 3)]; const V at1 = wasm_f32x4_make(a0, a1, a2, a3), S = DOWN(at1), q = wasm_i32x4_add(wasm_i32x4_sub(wasm_i32x4_shl(r, 4), r), WHOLE(S)); part = SUB(at1, S);
        /* (After the last step nothing is added: `part` is 0 there, whatever is read for the next.) */
        const V p = wasm_v128_load64_lane(DIM + LANE(q, 1), wasm_v128_load64_zero(DIM + LANE(q, 0)), 1), p1 = wasm_v128_load64_lane(DIM + LANE(q, 3), wasm_v128_load64_zero(DIM + LANE(q, 2)), 1); lo = wasm_i32x4_shuffle(p, p1, 0, 2, 4, 6); hi = wasm_i32x4_shuffle(p, p1, 1, 3, 5, 7); }
      const V tau = DIV(MUL(ADD(lo, MUL(SUB(hi, lo), part)), inside), MOST(least, SUB(top, low))), fall = MOST(none, LEAST(MUL(tau, count), F(FALLS))), D = DOWN(fall), f = WHOLE(D);
      much = MUL(much, PICK(wasm_f32x4_make(FALL[LANE(f, 0)], FALL[LANE(f, 1)], FALL[LANE(f, 2)], FALL[LANE(f, 3)]), one, in));
      unsure = OR(unsure, AND(in, OR(NEAR_ONE(SUB(row, R), 0.0005), OR(NEAR_ONE(SUB(out, O), 0.0005), AND(NEAR_ONE(SUB(fall, D), 0.003), wasm_f32x4_gt(fall, F(0.5)))))));
    }
    /* (Too faint already, whatever cloud there is before it.) */
    const V luck = MUL(share, wasm_v128_load(from->luck + n)); much = MUL(much, luck);
    /* (The brighter the nearer it is seen to the disc's own plane: `light-stays.ts` STAYS.flat.) */
    const V lies = DIV(F(P[34]), ADD(F(P[34]), DIV(MUL(dy, dy), MOST(d2, F(1e-20))))), level = ADD(one, MUL(F(P[32]), ADD(F(P[33]), MUL(F(P[35]), MUL(lies, lies))))); much = MUL(much, level); V at = WHOLE(ADD(MUL(Y, w), X)), away = d;
    on = BITS(AND(ok, OR(unsure, wasm_f32x4_ge(much, faint)))); u32 again = on & BITS(unsure);
    if (again) { i32 A[4]; f32 G[4], W[4], L4[4]; wasm_v128_store(L4, level); wasm_v128_store(A, at); wasm_v128_store(G, much); wasm_v128_store(W, away); do { const i32 q = __builtin_ctz(again); again &= again - 1; f64 a = 0; const f64 m = truly(slot, n + q, A + q, &a); if (m < 0) { on &= ~(1u << q); continue; } G[q] = (f32)(m * (P[17] * from->luck[n + q])) * L4[q]; W[q] = (f32)a; if (G[q] < 0.049999f) on &= ~(1u << q); } while (again); at = wasm_v128_load(A); much = wasm_v128_load(G); away = wasm_v128_load(W); }
    const V draw = DRAW[on]; PUT(AT + to, at); PUT(AWAY + to, away); PUT(MUCH + to, much); PUT(INK + to, wasm_v128_load(from->ink + n)); PUT(WHO + to, OR(nth_, id)); to += HOW_MANY[on];
  }
  return listed_ = to;
}

/** The colour of one of the page's list in long numbers (see `truly`); 0: too faint. */
static u32 toned(i32 n, i32 veiled) {
  const i32 slot = (i32)(WHO[n] >> 24), k = (i32)(WHO[n] & 0xffffff); i32 at; f64 away, much = truly(slot, k, &at, &away); if (much < 0) return 0;
  if (veiled && VEIL[n] < 1) { const f64 veil = VEIL[n], t = (away / FAR[n] - 1) / P[29] + 0.5; much *= t <= 0 ? 1 : t >= 1 ? veil : 1 + (veil - 1) * t * t * (3 - 2 * t); }
  { const f64 dy = K[slot].y[k] - P[1], lies = P[34] / (P[34] + dy * dy / (away * away)); much *= 1 + P[32] * (P[33] + P[35] * lies * lies); }
  much *= P[17] * K[slot].luck[k]; if (much < 0.05) return 0; if (much > 1) much = 1;
  const u32 c = INK[n], ink = INKS[(INT((c >> 24) * P[30]) >> 8) & 255]; const f64 mine = P[31] * much, its = much - mine; u32 rgb = 0xff000000u; for (i32 b = 0; b < 24; b += 8) rgb |= (u32)INT(((c >> b) & 255) * its + ((ink >> b) & 255) * mine) << b; return rgb;
}
/** The page's list, each now with what cloud stands before it (`veiled`: VEIL and FAR are filled in; `through` in arms-seam.ts): in its place who is still to be seen, by its dot and its colour. How many. */
__attribute__((export_name("shade"))) i32 shade(i32 veiled) {
  const V one = F(1), none = F(0), deep = F(1 / P[29]), own = F(P[31]), half = F(0.5), three = F(3), low = wasm_i32x4_splat(255), faint = F(0.05), bright = F(1.00001); i32 to = 0; const i32 many = listed_;
  static u32 WARM[256]; for (i32 q = 0; q < 256; q += 1) WARM[q] = INKS[(INT(q * P[30]) >> 8) & 255];
  for (i32 q = many; q < many + 4; q += 1) { AT[q] = 0; MUCH[q] = 0; AWAY[q] = 1; INK[q] = 0; VEIL[q] = 1; FAR[q] = 1; }
  for (i32 n = 0; n < many; n += 4) {
    V much = wasm_v128_load(MUCH + n);
    if (veiled) {
      const V by = wasm_v128_load(VEIL + n), far = wasm_v128_load(FAR + n), t = MOST(none, LEAST(one, ADD(MUL(DIV(SUB(wasm_v128_load(AWAY + n), far), far), deep), half)));
      /* (No cloud there: its place is given as endless, and endless less endless is no number.) */
      much = MUL(much, PICK(one, ADD(one, MUL(MUL(MUL(SUB(by, one), t), t), SUB(three, ADD(t, t)))), OR(wasm_f32x4_ge(by, one), wasm_f32x4_gt(far, F(1e30)))));
    }
    const V full = wasm_f32x4_gt(much, bright); V unsure = wasm_f32x4_lt(SIZE(SUB(much, faint)), F(1e-6)); u32 on = BITS(OR(unsure, wasm_f32x4_ge(much, faint))); if (n + 4 > many) on &= (1u << (many - n)) - 1; if (!on) continue; much = LEAST(one, much);
    const V mine = MUL(own, much), its = SUB(much, mine), c = wasm_v128_load(INK + n), nth = wasm_u32x4_shr(c, 24);
    const V ink = wasm_i32x4_make(WARM[LANE(nth, 0)], WARM[LANE(nth, 1)], WARM[LANE(nth, 2)], WARM[LANE(nth, 3)]);
#define TONE(k) ADD(MUL(wasm_f32x4_convert_i32x4(AND(wasm_u32x4_shr(c, k), low)), its), MUL(wasm_f32x4_convert_i32x4(AND(wasm_u32x4_shr(ink, k), low)), mine))
    const V r = TONE(0), g = TONE(8), b = TONE(16), R = DOWN(r), G = DOWN(g), B = DOWN(b);
#define CLOSE(v, whole) AND(NEAR_ONE(SUB(v, whole), 0.002), wasm_f32x4_gt(v, none))
    /* (At its brightest the sums are whole quarters, and right as they are.) */
    unsure = OR(unsure, wasm_v128_andnot(OR(CLOSE(r, R), OR(CLOSE(g, G), CLOSE(b, B))), full));
    V rgb = OR(wasm_i32x4_splat((i32)0xff000000), OR(WHOLE(R), OR(wasm_i32x4_shl(WHOLE(G), 8), wasm_i32x4_shl(WHOLE(B), 16)))); u32 again = BITS(unsure) & on;
    if (again) { u32 T[4]; wasm_v128_store(T, rgb); do { const i32 q = __builtin_ctz(again); again &= again - 1; if (!(T[q] = toned(n + q, veiled))) on &= ~(1u << q); } while (again); rgb = wasm_v128_load(T); }
    const V draw = DRAW[on]; PUT(AT + to, wasm_v128_load(AT + n)); PUT(INK + to, rgb); to += HOW_MANY[on];
  }
  return to;
}
