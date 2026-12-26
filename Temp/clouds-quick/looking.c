/*
 * A NEBULA LOOKED AT (starfieldplus/nebula/march.ts `look`), four lines of sight at a time, each at its own step: the same sums in the same order as `march.ts` works out line by line, in numbers half as long. For star-birth clouds, dark ones and veils a sun is thrown back by; a dying sun's shell and a
 * blast's sheet are left to `march.ts`. Not a number of the law is written here: all are told with every batch (`Say`, in the order `looking.ts` has them).
 * Built by Temp/clouds-quick/build-looking.sh into starfieldplus/nebula/looking-kernel.ts; read by starfieldplus/nebula/looking.ts. With -DDOUBLES the same text in whole-length numbers: what the check holds to the plain code digit by digit (Temp/check-omega-nebula-looking.cjs).
 */
#include <wasm_simd128.h>
#ifdef DOUBLES
typedef double R; typedef long long W;
#else
typedef float R; typedef int W;
#endif
typedef unsigned u32; typedef unsigned short u16; typedef unsigned char u8; typedef double f64; typedef float f32;
typedef R V __attribute__((vector_size(4 * sizeof(R))));
typedef W M __attribute__((vector_size(4 * sizeof(W))));
typedef int I __attribute__((vector_size(16)));
/* (As they lie in memory: anywhere.) */
typedef f32 F4 __attribute__((vector_size(16), aligned(4)));
typedef u16 U4 __attribute__((vector_size(8), aligned(2)));
#define EX(n) __attribute__((export_name(#n)))
#define IN static inline __attribute__((always_inline))
extern u8 __heap_base; static u32 top = 0;
/* Its memory: so many bytes more; and back to where it stood once. */
EX(room) u32 room(u32 b) { if (!top) top = ((u32)&__heap_base + 15) & ~15u; u32 at = top; top += (b + 15) & ~15u; u32 have = __builtin_wasm_memory_size(0) << 16; if (top > have && __builtin_wasm_memory_grow(0, (top - have + 65535) >> 16) == (u32)-1) { top = at; return 0; } return at; }
EX(back) void back(u32 at) { top = at; }
EX(real) int real(void) { return sizeof(R); }

#define LAMPS 64
#define STRONG 8
#define SLABS_MOST 14
#define TELLS 10
/* what a batch is told, in whole-length numbers */
static struct { f64
  n, m, age, dust, cubes, dark, birth, threads, sky, sx, sy, sz, kelvin, much, eaters, strong, lent, step, slabs,
  glow, skin, hollow, folds, oxygen, great, close, far, fingers, haze, thread, smoke, swept, left, thrown, faces, warm, shade, light,
  Kheart, Kborn, Krim, Kthick, Klumps, Kside, Kwarm, Kblue, Kfar0, Kfar1, Kplain, Ksided, Kmuch,
  near, grain, slab, gasBy, frontBy, leastGas, leastTorn, cube;
  f64 eater[LAMPS * 4], lamp[STRONG * 3];
} Say;
EX(says) void *says(void) { return &Say; }
EX(many) int many(void) { return (int)(((u8 *)Say.eater - (u8 *)&Say) / sizeof(f64)); }
static f32 THINS[1025], STANDS[1025];
EX(thins) f32 *thins(void) { return THINS; }
EX(stands) f32 *stands(void) { return STANDS; }
/* The folds, with their first plane once more behind the last on every side, so a place and the next one always lie side by side. */
#define SIDE 96
#define E (SIDE + 1)
static u8 FOLDS[E * E * E + 4];
EX(fold) void fold(const u8 *t) { u8 *to = FOLDS; for (int k = 0; k < E; k++) for (int j = 0; j < E; j++) for (int i = 0; i < E; i++) *to++ = t[((k % SIDE) * SIDE + (j % SIDE)) * SIDE + (i % SIDE)]; }
static const u16 *CELLS; static const f32 *AIR_, *WAYS, *FALLS, *LENT; static const u8 *BARE;
EX(block) void block(const u16 *cells, const f32 *air, const f32 *ways, const f32 *falls, const u8 *bare, const f32 *lent) { CELLS = cells; AIR_ = air; WAYS = ways; FALLS = falls; BARE = bare; LENT = lent; }

IN V all4(R x) { return (V){x, x, x, x}; }
IN V pick(M m, V a, V b) { return (V)((m & (M)a) | (~m & (M)b)); }
IN V only(M m, V a) { return (V)(m & (M)a); }
IN V max4(V a, V b) { return pick(a > b, a, b); }
IN V min4(V a, V b) { return pick(a < b, a, b); }
IN V within(V x, V a, V b) { return min4(b, max4(a, x)); }
IN V abs4(V a) { return __builtin_elementwise_abs(a); }
#ifdef DOUBLES
typedef union { V v; v128_t h[2]; } Two;
IN int bits(M m) { Two t; t.v = (V)m; return wasm_i64x2_bitmask(t.h[0]) | wasm_i64x2_bitmask(t.h[1]) << 2; }
IN V root(V a) { Two t; t.v = a; t.h[0] = wasm_f64x2_sqrt(t.h[0]); t.h[1] = wasm_f64x2_sqrt(t.h[1]); return t.v; }
IN V down(V a) { Two t; t.v = a; t.h[0] = wasm_f64x2_floor(t.h[0]); t.h[1] = wasm_f64x2_floor(t.h[1]); return t.v; }
#else
IN int bits(M m) { return wasm_i32x4_bitmask((v128_t)m); }
IN V root(V a) { return (V)wasm_f32x4_sqrt((v128_t)a); }
IN V down(V a) { return (V)wasm_f32x4_floor((v128_t)a); }
#endif
IN V smooth4(V a, V b, V x) { V t = within((x - a) / (b - a), all4(0), all4(1)); return t * t * (all4(3) - all4(2) * t); }
static f64 smooth1(f64 a, f64 b, f64 x) { f64 t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
IN R least1(R a, R b) { return a < b ? a : b; }
/* e to the x: no less than e to the -80, no more than e to the 80 (nothing here asks for more). */
IN V expo(V x) {
  x = within(x, all4(-80), all4(80));
  V k = down(x * all4((R)1.4426950408889634) + all4((R)0.5));
  V r = x - k * all4((R)0.693359375) + k * all4((R)2.12194440054690583e-4);
  V p = all4(1) + r * (all4(1) + r * (all4((R)(1.0 / 2)) + r * (all4((R)(1.0 / 6)) + r * (all4((R)(1.0 / 24)) + r * (all4((R)(1.0 / 120)) + r * (all4((R)(1.0 / 720)) + r * all4((R)(1.0 / 5040))))))));
#ifdef DOUBLES
  p += r * r * r * r * r * r * r * r * all4(1.0 / 40320);
  return p * (V)((__builtin_convertvector(k, M) + 1023) << 52);
#else
  return p * (V)((__builtin_convertvector(k, M) + 127) << 23);
#endif
}

/* The folds at four places (`folds.ts` `foldsAt`), less a half. */
IN V foldsAt(V x, V y, V z) {
  x *= all4(SIDE); y *= all4(SIDE); z *= all4(SIDE);
  V ix = down(x), iy = down(y), iz = down(z), fx = x - ix, fy = y - iy, fz = z - iz, one = all4((R)(1.0 / SIDE)), side = all4(SIDE);
  ix -= side * down(ix * one); iy -= side * down(iy * one); iz -= side * down(iz * one);
  /* (A 96th isn't a round number: so a whole 96 may come out one block off.) */
  ix = pick(ix >= side, ix - side, pick(ix < all4(0), ix + side, ix)); iy = pick(iy >= side, iy - side, pick(iy < all4(0), iy + side, iy)); iz = pick(iz >= side, iz - side, pick(iz < all4(0), iz + side, iz));
  I at = (__builtin_convertvector(iz, I) * E + __builtin_convertvector(iy, I)) * E + __builtin_convertvector(ix, I);
#define TWO(o) ((u32)*(const u16 *)(o) | (u32)*(const u16 *)((o) + E) << 16)
  const u8 *a = FOLDS + at[0], *b = FOLDS + at[1], *c = FOLDS + at[2], *d = FOLDS + at[3];
  I lo = {(int)TWO(a), (int)TWO(b), (int)TWO(c), (int)TWO(d)}, hi = {(int)TWO(a + E * E), (int)TWO(b + E * E), (int)TWO(c + E * E), (int)TWO(d + E * E)};
#define BYTE(v, n) __builtin_convertvector(((v) >> (n)) & 255, V)
  V p0 = BYTE(lo, 0), p1 = BYTE(lo, 8), q0 = BYTE(lo, 16), q1 = BYTE(lo, 24), r0 = BYTE(hi, 0), r1 = BYTE(hi, 8), s0 = BYTE(hi, 16), s1 = BYTE(hi, 24);
  p0 += (p1 - p0) * fx; q0 += (q1 - q0) * fx; r0 += (r1 - r0) * fx; s0 += (s1 - s0) * fx;
  p0 += (q0 - p0) * fy; r0 += (s0 - r0) * fy;
  return (p0 + (r0 - p0) * fz) * all4((R)(1.0 / 255)) - all4((R)0.5);
}
#define K(x) all4((R)(x))
#define S(x) all4((R)Say.x)
IN V greatAt(V x, V y, V z) { return foldsAt(x * K(0.52) + K(0.31), y * K(0.52) + K(0.77), z * K(0.52) + K(0.13)); }
IN V smallAt(V x, V y, V z) { return foldsAt((K(0.36) * x + K(0.48) * y - K(0.8) * z) * K(2.1), (K(-0.8) * x + K(0.6) * y) * K(2.1) + K(0.4), (K(0.48) * x + K(0.64) * y + K(0.6) * z) * K(2.1) + K(0.2)); }
IN V leastAt(V x, V y, V z) { return foldsAt((K(0.6) * x + K(0.8) * z) * K(7.7) + K(0.5), y * K(7.7) + K(0.1), (K(0.6) * z - K(0.8) * x) * K(7.7) + K(0.8)); }

/* The gas at four places, and (`front`) when the front reaches them (`gasHere`). */
IN V gasAt(V x, V y, V z, V *front) {
  int n = (int)Say.n; V half = all4((R)(0.5 * Say.n)), h = K(0.5), end = all4(n - 1), one = all4(1), nil = all4(0);
  x = (x + one) * half - h; y = (y + one) * half - h; z = (z + one) * half - h;
  M in = (x >= nil) & (y >= nil) & (z >= nil) & (x < end) & (y < end) & (z < end);
  x = only(in, x); y = only(in, y); z = only(in, z);
  I ix = __builtin_convertvector(x, I), iy = __builtin_convertvector(y, I), iz = __builtin_convertvector(z, I);
  V fx = x - __builtin_convertvector(ix, V), fy = y - __builtin_convertvector(iy, V), fz = z - __builtin_convertvector(iz, V);
  V w0 = (one - fy) * (one - fz), w1 = fy * (one - fz), w2 = (one - fy) * fz, w3 = fy * fz, row[4];
  I at = ((iz * n + iy) * n + ix) * 2;
  for (int l = 0; l < 4; l++) {
    const u16 *o = CELLS + at[l], *p = o + n * n * 2;
#define ROW(q) __builtin_convertvector(*(const U4 *)(q), V)
    row[l] = ROW(o) * all4(w0[l]) + ROW(o + n * 2) * all4(w1[l]) + ROW(p) * all4(w2[l]) + ROW(p + n * 2) * all4(w3[l]);
  }
  V a = __builtin_shufflevector(row[0], row[1], 0, 4, 1, 5), b = __builtin_shufflevector(row[2], row[3], 0, 4, 1, 5), c = __builtin_shufflevector(row[0], row[1], 2, 6, 3, 7), d = __builtin_shufflevector(row[2], row[3], 2, 6, 3, 7);
  V g0 = __builtin_shufflevector(a, b, 0, 1, 4, 5), f0 = __builtin_shufflevector(a, b, 2, 3, 6, 7), g1 = __builtin_shufflevector(c, d, 0, 1, 4, 5), f1 = __builtin_shufflevector(c, d, 2, 3, 6, 7);
  *front = only(in, (f0 + (f1 - f0) * fx) * S(frontBy));
  return only(in, (g0 + (g1 - g0) * fx) * S(gasBy));
}
/* Where four places lie among the light's samples: which, and how far on to the next. */
typedef struct { I at; V fx, fy, fz; } Among;
IN Among amongOf(V x, V y, V z, R from, R till) {
  int m = (int)Say.m; V half = all4((R)(0.5 * Say.m)), h = K(0.5), one = all4(1), a = all4(from), b = all4(till);
  x = within((x + one) * half - h, a, b); y = within((y + one) * half - h, a, b); z = within((z + one) * half - h, a, b);
  I ix = __builtin_convertvector(x, I), iy = __builtin_convertvector(y, I), iz = __builtin_convertvector(z, I);
  return (Among){(iz * m + iy) * m + ix, x - __builtin_convertvector(ix, V), y - __builtin_convertvector(iy, V), z - __builtin_convertvector(iz, V)};
}
/* What the light and the torn gas are there (`airAt`): six numbers, side by side. */
IN void airAt(V x, V y, V z, V here[6]) {
  int m = (int)Say.m; Among w = amongOf(x, y, z, 0, (R)(Say.m - 1.001)); V one = all4(1);
  V w0 = (one - w.fy) * (one - w.fz), w1 = w.fy * (one - w.fz), w2 = (one - w.fy) * w.fz, w3 = w.fy * w.fz, r[4], q[4];
  for (int l = 0; l < 4; l++) {
    const f32 *o = AIR_ + w.at[l] * 6, *p = o + m * m * 6; V a = all4(w0[l]), b = all4(w1[l]), c = all4(w2[l]), d = all4(w3[l]), t = all4(w.fx[l]);
#define FOUR(q) __builtin_convertvector(*(const F4 *)(q), V)
#define ACROSS(n) (FOUR(o + n) * a + FOUR(o + m * 6 + n) * b + FOUR(p + n) * c + FOUR(p + m * 6 + n) * d)
    V one_ = ACROSS(0), two = ACROSS(4), three = ACROSS(8);
    V next = __builtin_shufflevector(two, three, 2, 3, 4, 5), last = __builtin_shufflevector(three, three, 2, 3, 2, 3);
    r[l] = one_ + (next - one_) * t; q[l] = two + (last - two) * t;
  }
  V a = __builtin_shufflevector(r[0], r[1], 0, 4, 1, 5), b = __builtin_shufflevector(r[2], r[3], 0, 4, 1, 5), c = __builtin_shufflevector(r[0], r[1], 2, 6, 3, 7), d = __builtin_shufflevector(r[2], r[3], 2, 6, 3, 7);
  here[0] = __builtin_shufflevector(a, b, 0, 1, 4, 5); here[1] = __builtin_shufflevector(a, b, 2, 3, 6, 7); here[2] = __builtin_shufflevector(c, d, 0, 1, 4, 5); here[3] = __builtin_shufflevector(c, d, 2, 3, 6, 7);
  a = __builtin_shufflevector(q[0], q[1], 0, 4, 1, 5); b = __builtin_shufflevector(q[2], q[3], 0, 4, 1, 5);
  here[4] = __builtin_shufflevector(a, b, 0, 1, 4, 5); here[5] = __builtin_shufflevector(a, b, 2, 3, 6, 7);
}
/* One number a sample (`sampleOf`, `sample`). */
IN V oneAt(const f32 *field, const Among *w) {
  int m = (int)Say.m; V c[8];
  for (int l = 0; l < 4; l++) { const f32 *o = field + w->at[l], *p = o + m * m; c[0][l] = o[0]; c[1][l] = o[1]; c[2][l] = o[m]; c[3][l] = o[m + 1]; c[4][l] = p[0]; c[5][l] = p[1]; c[6][l] = p[m]; c[7][l] = p[m + 1]; }
  V a = c[0] + (c[1] - c[0]) * w->fx, b = c[2] + (c[3] - c[2]) * w->fx, d = c[4] + (c[5] - c[4]) * w->fx, e = c[6] + (c[7] - c[6]) * w->fx;
  a += (b - a) * w->fy; d += (e - d) * w->fy;
  return a + (d - a) * w->fz;
}
/* The way the walls were eaten there (`fingerAt`). */
IN void fingerAt(V x, V y, V z, V f[3]) {
  V a = all4(0), b = a, c = a;
  for (int k = 0; k < (int)Say.eaters; k++) {
    const f64 *l = Say.eater + k * 4; V p = x - K(l[0]), q = y - K(l[1]), r = z - K(l[2]), r2 = p * p + q * q + r * r + K(0.02), much = K(l[3]) / (r2 * root(r2));
    a += p * much; b += q * much; c += r * much;
  }
  V by = all4(1) / root(a * a + b * b + c * c + K(0.1));
  f[0] = a * by; f[1] = b * by; f[2] = c * by;
}
/* When the front reaches a place by the wall's own bumps (`skinAt` `grain`). */
IN V bumpAt(V x, V y, V z, const V u[3]) {
  V great = greatAt(x, y, z), out = S(fingers) * great, front;
  gasAt(x + u[0] * out, y + u[1] * out, z + u[2] * out, &front);
  return front + S(grain) * (great * S(great) + smallAt(x, y, z) * K(1 - Say.great));
}
/* How bright the skin is (`skinAt`); and `here` as it leaves it: what the light is a little before the wall. (`march.ts` lights that step's dust by it, so the page is so, and so is this.) */
static __attribute__((noinline)) void skinAt(const V p[3], V g, const V d[3], V *out, V here[6]) {
  V x = p[0], y = p[1], z = p[2], u[3], by = K(0.007), off = K(0.045), nil = all4(0);
  fingerAt(x, y, z, u);
  V own = bumpAt(x, y, z, u), ax = own - bumpAt(x + by, y, z, u), ay = own - bumpAt(x, y + by, z, u), az = own - bumpAt(x, y, z + by, u), l = root(ax * ax + ay * ay + az * az);
  l = pick(l == nil, all4(1), l); ax /= l; ay /= l; az /= l;
  V px = x + ax * off, py = y + ay * off, pz = z + az * off, falls = nil;
  airAt(px, py, pz, here);
  Among w = amongOf(px, py, pz, 0, (R)(Say.m - 1.001)); int m = (int)Say.m;
  for (int k = 0; k < (int)Say.strong; k++) {
    const f64 *q = Say.lamp + k * 3; V tx = K(q[0]) - x, ty = K(q[1]) - y, tz = K(q[2]) - z, faces = (ax * tx + ay * ty + az * tz) / root(tx * tx + ty * ty + tz * tz + K(1e-6));
    if (bits(faces > nil)) falls += only(faces > nil, faces * oneAt(FALLS + k * m * m * m, &w));
  }
  V edge = min4(all4(6), all4(1) / (abs4(ax * d[0] + ay * d[1] + az * d[2]) + K(0.1)));
  *out = only(here[5] > nil, falls * edge * smooth4(nil, K(0.35), g));
}

/* Four lines on their way. */
enum { DUST, GLOW, HARD, LIT, BY, AT, MUCH, SKY, STAYS, WARM, SUMS };
static V sum[SUMS], T, DS, BEFORE, DEEP, FROM, TO, P[3], D[3], OUTSIDE, SMALL, LEANS;
static int LINE[4], N[4]; static R *OUT; static u32 APART;
static void closes(int which, V now) {
  for (; which; which &= which - 1) {
    int l = __builtin_ctz(which); R dust = sum[DUST][l], glow = sum[GLOW][l], lit = sum[LIT][l];
    if ((dust < (R)0.004 && glow < (R)0.0008) || N[l] >= (int)Say.slabs) continue;
    R *s = OUT + LINE[l] * APART + 1 + N[l]++ * TELLS, both = lit + glow;
    s[0] = dust; s[1] = glow; s[2] = glow > 0 ? sum[HARD][l] / glow : 0; s[3] = dust > 0 ? lit / dust : 0; s[4] = lit > 0 ? sum[BY][l] / lit : 0;
    s[5] = sum[MUCH][l] > 0 ? sum[AT][l] / sum[MUCH][l] : now[l];
    s[6] = both > 0 ? sum[SKY][l] / both : 1; s[7] = lit > 0 ? sum[STAYS][l] / lit : 1; s[8] = both > 0 ? sum[STAYS][l] / both : 1; s[9] = lit > 0 ? sum[WARM][l] / lit : 0;
    for (int k = 0; k < SUMS; k++) sum[k][l] = 0;
  }
}
/* A line is at its end: its last slab, and in a dark cloud how much of the light its heart keeps. */
static void ends(int l) {
  closes(1 << l, FROM + T);
  R *o = OUT + LINE[l] * APART; o[0] = N[l];
  if (Say.sky && Say.dark) {
    f64 over = DEEP[l] - Say.Krim; V e = expo(all4((R)(-Say.Kthick * (over > 0 ? over : 0))));
    f64 near = Say.Kheart + (1 - Say.Kheart) * e[0], left = near + (Say.Kplain - near) * SMALL[l];
    for (int q = 0; q < N[l]; q++) o[1 + q * TELLS + 3] *= (R)left;
  }
}
/* The next line begins at place `l`. (Reckoned from where it comes into the ball the gas is in, in whole-length numbers: from far off nothing is lost.) False: there is none, or it goes by. */
static int begins(int l, int line, const f64 *w, f64 aside) {
  OUT[line * APART] = 0;
  f64 ox = w[0], oy = w[1], oz = w[2], dx = w[3], dy = w[4], dz = w[5], b = ox * dx + oy * dy + oz * dz, r2 = ox * ox + oy * oy + oz * oz, c = r2 - 0.96, q = b * b - c;
  if (q <= 0) return 0;
  f64 half = __builtin_sqrt(q), from = -b - half > 0 ? -b - half : 0, to = -b + half;
  if (to <= from) return 0;
  f64 off = __builtin_sqrt(r2), small = Say.dark && Say.sky ? smooth1(Say.Kfar0, Say.Kfar1, off) : 0, share = __builtin_sqrt(Say.sx * Say.sx + Say.sy * Say.sy + Say.sz * Say.sz);
  LINE[l] = line; N[l] = 0; for (int k = 0; k < SUMS; k++) sum[k][l] = 0;
  FROM[l] = (R)from; TO[l] = (R)(to - from); T[l] = (R)(aside * Say.step); DS[l] = (R)Say.step; BEFORE[l] = -1; DEEP[l] = 0;
  P[0][l] = (R)(ox + dx * from); P[1][l] = (R)(oy + dy * from); P[2][l] = (R)(oz + dz * from); D[0][l] = (R)dx; D[1][l] = (R)dy; D[2][l] = (R)dz;
  OUTSIDE[l] = Say.birth ? (R)smooth1(0.98, 1.4, off) : 0; SMALL[l] = (R)small; LEANS[l] = small > 0 ? (R)(small * Say.Ksided / (share > 0.05 ? share : 0.05)) : 0;
  return 1;
}
EX(look) void look(int lines, const f64 *ways, R *out, u32 apart, f64 aside) {
  OUT = out; APART = apart;
  int next = 0, on = 0, cubes = (int)Say.cubes, threads = Say.threads > 0;
  for (int l = 0; l < 4; l++) { LINE[l] = -1; T[l] = DS[l] = BEFORE[l] = DEEP[l] = FROM[l] = TO[l] = OUTSIDE[l] = SMALL[l] = LEANS[l] = 0; for (int k = 0; k < 3; k++) P[k][l] = D[k][l] = 0; for (int k = 0; k < SUMS; k++) sum[k][l] = 0; }
  f64 wide_ = Say.n / Say.cube / 2; int reach = 1 + (int)(Say.fingers * 0.5 * wide_);
  R wide = (R)wide_, step = (R)Say.step; f64 strides = Say.cube * 2 / Say.n / Say.step;
  V nil = all4(0), one = all4(1), age = S(age), dust = S(dust), brief = all4(step), sunny = all4(0), warmth = all4(0), sx = S(sx), sy = S(sy), sz = S(sz);
  if (Say.sky) { sunny = K(Say.Kmuch * Say.much); warmth = K(Say.kelvin * (Say.Kwarm + (Say.Kblue - Say.Kwarm) * smooth1(7500, 11500, Say.kelvin))); }
  for (;;) {
    /* Each to the next place where there may be something; one at its end gives way to the next line. */
    for (int l = 0; l < 4; l++) for (;;) {
      if (!(on >> l & 1)) { while (next < lines && !begins(l, next, ways + next * 6, aside)) next++; if (next >= lines) break; next++; on |= 1 << l; }
      R t = T[l];
      if (!(t < TO[l])) { ends(l); on &= ~(1 << l); continue; }
      int cx = (int)((P[0][l] + D[0][l] * t + 1) * wide), cy = (int)((P[1][l] + D[1][l] * t + 1) * wide), cz = (int)((P[2][l] + D[2][l] * t + 1) * wide);
      if (cx < 0 || cy < 0 || cz < 0 || cx >= cubes || cy >= cubes || cz >= cubes) break;
      int off = BARE[(cz * cubes + cy) * cubes + cx];
      if (off <= reach) break;
      BEFORE[l] = -1; DS[l] = step; T[l] = t + step * (R)(int)((off - 1 - reach) * strides) + step;
    }
    if (!on) return;
    M go = {-(on & 1), -(on >> 1 & 1), -(on >> 2 & 1), -(on >> 3 & 1)};
    V t = T, ds = DS, before = BEFORE, s = FROM + t, x = P[0] + D[0] * t, y = P[1] + D[1] * t, z = P[2] + D[2] * t, here[6], finger[3], f;
    airAt(x, y, z, here);
    V great = greatAt(x, y, z), fine = great * S(great);
    if (threads) fine += smallAt(x, y, z) * K(1 - Say.great);
    fingerAt(x, y, z, finger);
    V stand = S(fingers) * great, g = gasAt(x + finger[0] * stand, y + finger[1] * stand, z + finger[2] * stand, &f), spread = here[4];
    M none = (g < S(leastGas)) & (spread < S(leastTorn));
    before = pick(none, all4(-1), before);
    go &= ~none;
    if (!bits(go)) { T = t + ds; BEFORE = before; continue; }
    V counts = s * s / (s * s + K(Say.near * Say.near));
    f += S(grain) * fine;
    V past = f - age, k = within(past * K(1 / 0.022), nil, one), cold = k * k * (all4(3) - all4(2) * k);
    V dusty = cold * (K(0.12) + K(0.88) * smooth4(nil, S(smoke), past));
    if (Say.birth && bits(OUTSIDE > nil)) dusty *= one - OUTSIDE * K(1 - Say.left) * (one - expo(-max4(nil, past) * K(1 / Say.swept)));
    V beside = nil, walled = fine;
    if (threads) { M m = go & (cold > K(0.2)) & (s < S(far)); if (bits(m)) { beside = only(m, one - s * K(1 / Say.far)); walled += leastAt(x, y, z) * S(close) * beside; } }
    V thick = g * expo(S(thread) * walled);
    /* (Into a wall by short steps, from the last place that was clear.) */
    M again = go & (ds > brief * K(0.35)) & (thick * dusty * ds * counts * dust > K(0.35));
    M skip = again | none;
    go &= ~again;
    V tn = pick(again, t - ds + brief * K(0.3), t + ds), dn = pick(again, brief * K(0.3), ds);
    if (!bits(go)) { T = tn; DS = dn; BEFORE = before; continue; }
#define GLOWS(m, much, hard_) { V a = only(m, (much) * counts); sum[GLOW] += a; sum[AT] += a * s; sum[MUCH] += a; sum[HARD] += a * (hard_); }
    V haze = nil, near = within(here[2], nil, one), pale = within(here[3], nil, one);
    M shines = go & (cold < one) & (near > nil);
    if (bits(shines)) {
      V a = min4(all4(1024), max4(nil, -past * K(128 / 0.06))), b = min4(all4(1024), max4(nil, thick * K(1024 / 1.5)));
      I ia = __builtin_convertvector(a, I), ib = __builtin_convertvector(b, I);
      V stream = {THINS[ia[0]], THINS[ia[1]], THINS[ia[2]], THINS[ia[3]]}, lumps = {STANDS[ib[0]], STANDS[ib[1]], STANDS[ib[2]], STANDS[ib[3]]};
      V share = (one - cold) * ds, hollow = spread * expo(S(folds) * fine);
      stream = pick(past >= nil, one, stream);
      GLOWS(shines, S(glow) * stream * lumps * share * here[5], K(0.32) + K(0.1) * pale);
      GLOWS(shines, S(hollow) * hollow * hollow * share * near, K(0.38) + S(oxygen) * pale);
      haze = only(shines, S(haze) * hollow * (one - cold));
    }
    /* The skin being eaten, between two steps. */
    M cold_ = f > age, cross = go & (before >= nil) & ((before > age) ^ cold_);
    if (bits(cross)) {
      V back_ = only(cross, ds * (one - (age - before) / pick(cross, f - before, one))), q[3] = {x - D[0] * back_, y - D[1] * back_, z - D[2] * back_}, skin, before_[6];
      skinAt(q, g, D, &skin, before_);
      here[0] = pick(cross, before_[0], here[0]); here[1] = pick(cross, before_[1], here[1]);
      skin *= S(skin);
      M in = cross & cold_, outward = cross & ~cold_;
      GLOWS(in, skin, K(0.16));
      closes(bits(cross), s);
      GLOWS(outward, skin, K(0.16));
    }
    before = pick(go, f, before);
    V stops = (thick * dusty + haze) * dust * ds * counts * K(1 / 0.921), stepped = ds, dd = pick((cold == nil) & (-past > K(0.25)), brief * K(1.6), brief);
    dd = pick(s < K(0.4), dd * (K(0.4) + K(1.5) * s), dd);
    M st = go & (stops > nil);
    int ended = 0;
    if (bits(st)) {
      V all = here[0], full = only(st, stops);
      M faces = st & (cold > K(0.3)) & (all > K(0.004));
      if (bits(faces)) {
        int m = (int)Say.m; V half = K(0.5 * Say.m), end = all4(m - 1), a, b, c;
        I i = __builtin_convertvector(within((x + one) * half, nil, end), I), j = __builtin_convertvector(within((y + one) * half, nil, end), I), h = __builtin_convertvector(within((z + one) * half, nil, end), I), at = ((h * m + j) * m + i) * 3;
        for (int l = 0; l < 4; l++) { const f32 *w = WAYS + at[l]; a[l] = w[0]; b[l] = w[1]; c[l] = w[2]; }
        V mind = root(a * a + b * b + c * c), by = pick(mind > K(1e-9), (K(0.025) - K(0.014) * beside) / pick(mind > nil, mind, one), nil), qx = x - a * by, qy = y - b * by, qz = z - c * by;
        V there = greatAt(qx, qy, qz) * S(great);
        if (threads) there += smallAt(qx, qy, qz) * K(1 - Say.great);
        if (bits(beside > nil)) there += leastAt(qx, qy, qz) * S(close) * beside;
        V turned = max4(K(0.03) * all, min4(all, S(thrown) * all + max4(-S(thrown), S(faces) * (walled - there)) * mind));
        all = pick(faces, turned, all);
      }
      V lit = full * all * S(light), first = pick(here[0] > nil, here[0], one), by = only(here[0] > nil, (S(warm) + S(shade) * (one - all / first)) * lit * (here[1] / first));
      sum[DUST] += full; sum[AT] += full * s; sum[MUCH] += full; sum[LIT] += lit; sum[BY] += by;
      if (Say.lent) { Among w = amongOf(x, y, z, (R)0.0005, (R)(Say.m - 1.0005)); V own = one - oneAt(LENT, &w); sum[STAYS] += own * lit; sum[WARM] += own * by; }
      if (Say.sky) {
        V to = x * sx + y * sy + z * sz, falls = full * sunny * (K(0.55) + K(0.9) * expo(-S(Klumps) * thick)) * (one + S(Kside) * to + LEANS * max4(nil, to));
        if (!Say.dark) falls *= S(Kborn) * cold;
        V w = falls * warmth;
        sum[LIT] += falls; sum[SKY] += falls; sum[STAYS] += falls; sum[BY] += w; sum[WARM] += w;
      }
      DEEP += full;
      int shut = bits(st & (sum[DUST] > S(slab)));
      if (shut) closes(shut, s);
      ended = bits(st & (DEEP > all4(5)));
      dd = pick(st, max4(brief * K(0.3), min4(dd, K(0.35) * stepped / pick(st, stops, one))), dd);
    }
    T = pick(skip, tn, t + dd); DS = pick(skip, dn, dd); BEFORE = before;
    for (; ended; ended &= ended - 1) { int l = __builtin_ctz(ended); ends(l); on &= ~(1 << l); }
  }
}
