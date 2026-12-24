/*
 * WHERE A GALAXY'S GRAINS ARE SEEN (starfieldplus/body.ts, the first half of `someGrains`): turned about the heart, bent by its hole, set on the screen, four at a time and in their own order. The inking,
 * where the order counts, stays the site's. Built by Temp/FAST/compile.sh.
 */
#include <wasm_simd128.h>
typedef float f32; typedef v128_t V; typedef unsigned u32; typedef unsigned char u8;
#define EX(n) __attribute__((export_name(#n)))
#define S(x) wasm_f32x4_splat(x)
#define A(a, b) wasm_f32x4_add(a, b)
#define D(a, b) wasm_f32x4_sub(a, b)
#define M(a, b) wasm_f32x4_mul(a, b)
#define Q(a, b) wasm_f32x4_div(a, b)
#define R(a) wasm_f32x4_sqrt(a)
#define L4(p) wasm_v128_load(p)
#define LT(a, b) wasm_f32x4_lt(a, b)
#define AND(a, b) wasm_v128_and(a, b)
#define NOT(a, b) wasm_v128_andnot(a, b)
#define PICK(m, a, b) wasm_v128_bitselect(a, b, m)
extern unsigned char __heap_base; static u32 top = 0;
EX(room) void *room(u32 b) { if (!top) top = ((u32)&__heap_base + 15) & ~15u; u32 at = top; top += (b + 15) & ~15u; u32 have = __builtin_wasm_memory_size(0) << 16; if (top > have) __builtin_wasm_memory_grow(0, (top - have + 65535) >> 16); return (void *)at; }
#define BENDS 1024
static f32 F[40], bentC[BENDS + 2], bentS[BENDS + 2], wheelC[256], wheelS[256];
enum { CX, CY, CZ, BEND, EXx, EXy, EXz, HOLE, FXx, FXy, FXz, RXx, RXy, RXz, UXx, UXy, UXz, FOCAL, INVIEW, TWINS, OUTWARD, HW, HH, NEAR2, WHEELING, SOFT };
EX(table) f32 *table(int k) { return k == 0 ? F : k == 1 ? bentC : k == 2 ? bentS : k == 3 ? wheelC : wheelS; }
static inline V share(V n, int add, int by) { return wasm_u32x4_shr(wasm_i32x4_mul(wasm_i32x4_add(n, wasm_i32x4_splat(add)), wasm_i32x4_splat(by)), 24); }
/* id: the grain, with 1 << 29 where its twin is to be drawn first and 1 << 30 where that is all of it. Then five a grain: x y depth how far (squared) drawn out to. */
EX(where) int where(const f32 *x, const f32 *y, const f32 *z, const u8 *rank, const u8 *light, const u32 *seen, int words, int *id, f32 *out) {
  int many = 0; const V ex = S(F[EXx]), ey = S(F[EXy]), ez = S(F[EXz]), hole = S(F[HOLE]), fx = S(F[FXx]), fy = S(F[FXy]), fz = S(F[FXz]), rx = S(F[RXx]), ry = S(F[RXy]), rz = S(F[RXz]), ux = S(F[UXx]), uy = S(F[UXy]), uz = S(F[UXz]), focal = S(F[FOCAL]), hw = S(F[HW]), hh = S(F[HH]), one = S(1), zero = S(0); int wheeling = (int)F[WHEELING], bends = F[BEND] > 0;
  for (int w = 0; w < words; w++) { u32 bits = seen[w]; for (int nib = 0; bits; nib++, bits >>= 4) { int on = bits & 15; if (!on) continue; int n = (w << 5) + 4 * nib;
    V px = L4(x + n), py, pz; py = L4(y + n); pz = L4(z + n);
    if (wheeling) { f32 c[4], s[4]; int any = 0; for (int k = 0; k < 4; k++) { int r = rank[n + k]; if (r < wheeling) { c[k] = wheelC[r]; s[k] = wheelS[r]; any = 1; } else { c[k] = 1; s[k] = 0; } } if (any) { V C = L4(c), Z = L4(s), nx = D(M(px, C), M(pz, Z)); pz = A(M(px, Z), M(pz, C)); px = nx; } }
    V dx = D(px, S(F[CX])), dy = D(py, S(F[CY])), dz = D(pz, S(F[CZ])), dead = zero, twin = zero, only = zero, to = one;
    if (bends) {
      V toward = A(A(M(dx, ex), M(dy, ey)), M(dz, ez)), past = LT(hole, toward);
      if (wasm_i32x4_bitmask(past) & on) {
        V ahead = A(A(M(dx, fx), M(dy, fy)), M(dz, fz)), len = R(A(A(M(dx, dx), M(dy, dy)), M(dz, dz))), sh = Q(M(S(F[BEND]), D(toward, hole)), toward);
        V gone = LT(ahead, M(len, S(F[INVIEW]))); if (F[INVIEW] > 0) gone = wasm_v128_or(gone, wasm_f32x4_le(ahead, zero)); dead = AND(past, gone);
        V lit = wasm_f32x4_make(light[n] ? 1 : 0, light[n + 1] ? 1 : 0, light[n + 2] ? 1 : 0, light[n + 3] ? 1 : 0); twin = NOT(AND(AND(past, LT(zero, lit)), AND(LT(S(0.2f), sh), LT(M(len, S(F[TWINS])), toward))), gone);
        if (F[OUTWARD] != 0) { V off = wasm_v128_or(wasm_f32x4_le(ahead, one), wasm_v128_or(LT(M(hw, ahead), M(wasm_f32x4_abs(A(A(M(dx, rx), M(dy, ry)), M(dz, rz))), focal)), LT(M(hh, ahead), M(wasm_f32x4_abs(A(A(M(dx, ux), M(dy, uy)), M(dz, uz))), focal)))); off = NOT(AND(past, off), dead); only = AND(off, twin); dead = wasm_v128_or(dead, off); }
        V inv = Q(one, len), c = wasm_f32x4_pmin(M(toward, inv), one), qx = D(M(dx, inv), ex), qy = D(M(dy, inv), ey), qz = D(M(dz, inv), ez), t = wasm_f32x4_pmin(S(0.9999f), wasm_f32x4_pmax(S(1e-4f), M(S(0.5f), R(A(A(M(qx, qx), M(qy, qy)), M(qz, qz)))))), at = M(t, S(BENDS)), b = wasm_i32x4_trunc_sat_f32x4(at), part = D(at, wasm_f32x4_convert_i32x4(b)), s = wasm_f32x4_pmax(S(1e-5f), M(M(S(2), t), R(D(one, M(t, t)))));
        int i0 = wasm_i32x4_extract_lane(b, 0), i1 = wasm_i32x4_extract_lane(b, 1), i2 = wasm_i32x4_extract_lane(b, 2), i3 = wasm_i32x4_extract_lane(b, 3); V c0 = wasm_f32x4_make(bentC[i0], bentC[i1], bentC[i2], bentC[i3]), c1 = wasm_f32x4_make(bentC[i0 + 1], bentC[i1 + 1], bentC[i2 + 1], bentC[i3 + 1]), s0 = wasm_f32x4_make(bentS[i0], bentS[i1], bentS[i2], bentS[i3]), s1 = wasm_f32x4_make(bentS[i0 + 1], bentS[i1 + 1], bentS[i2 + 1], bentS[i3 + 1]);
        V N = wasm_i32x4_make(n, n + 1, n + 2, n + 3), between = M(wasm_f32x4_convert_i32x4(wasm_i32x4_add(share(N, 1, (int)0x9e3779b1), share(N, 5, 0x27d4eb2f))), S(1.f / 510)), much = M(sh, D(one, M(S(F[SOFT]), between)));
        V cs = A(c0, M(D(c1, c0), part)), sn = A(s0, M(D(s1, s0), part)); cs = A(c, M(D(cs, c), much)); sn = A(s, M(D(sn, s), much)); V l = R(A(M(cs, cs), M(sn, sn))), k = Q(sn, M(s, l)), h = D(M(Q(cs, l), len), M(k, toward));
        dx = PICK(past, A(M(h, ex), M(k, dx)), dx); dy = PICK(past, A(M(h, ey), M(k, dy)), dy); dz = PICK(past, A(M(h, ez), M(k, dz)), dz); to = PICK(past, k, one);
      }
    }
    V depth = A(A(M(dx, fx), M(dy, fy)), M(dz, fz)), by = Q(focal, depth), X = A(hw, M(A(A(M(dx, rx), M(dy, ry)), M(dz, rz)), by)), Y = D(hh, M(A(A(M(dx, ux), M(dy, uy)), M(dz, uz)), by)), d2 = A(A(M(dx, dx), M(dy, dy)), M(dz, dz)), two = S(2);
    V ok = NOT(AND(AND(LT(one, depth), wasm_f32x4_ge(d2, S(F[NEAR2]))), AND(AND(wasm_f32x4_ge(X, zero), LT(X, M(hw, two))), AND(wasm_f32x4_ge(Y, zero), LT(Y, M(hh, two))))), dead);
    int good = wasm_i32x4_bitmask(ok) & on, tw = wasm_i32x4_bitmask(twin) & on; int all = good | tw; (void)only; if (!all) continue; f32 a0[4], a1[4], a2[4], a3[4], a4[4]; wasm_v128_store(a0, X); wasm_v128_store(a1, Y); wasm_v128_store(a2, depth); wasm_v128_store(a3, d2); wasm_v128_store(a4, to);
    for (int k = 0; k < 4; k++) { if (!(all >> k & 1)) continue; id[many] = (n + k) | ((tw >> k & 1) ? 1 << 29 : 0) | ((good >> k & 1) ? 0 : 1 << 30); f32 *o = out + 5 * many++; o[0] = a0[k]; o[1] = a1[k]; o[2] = a2[k]; o[3] = a3[k]; o[4] = a4[k]; }
  } }
  return many;
}
