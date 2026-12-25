/*
 * WHAT IS ROUND A BLACK HOLE (starfieldplus/around.ts: streams, crowd, streaks, the smeared sky), four grains at a time. Each grain's place, its light's bend and its place on the
 * screen are worked out together; what comes out is a list: which cell, which ink, in front or behind. Only + - x / and roots: its own sines, so the same on every machine.
 * Built by Temp/heart/build-around.sh into starfieldplus/around-kernel.ts; read by starfieldplus/around-quick.ts.
 */
#include <wasm_simd128.h>
typedef float f32; typedef double f64; typedef v128_t V; typedef unsigned u32;
#define EX(n) __attribute__((export_name(#n)))
#define S(x) wasm_f32x4_splat(x)
#define A(a, b) wasm_f32x4_add(a, b)
#define D(a, b) wasm_f32x4_sub(a, b)
#define M(a, b) wasm_f32x4_mul(a, b)
#define Q(a, b) wasm_f32x4_div(a, b)
#define R(a) wasm_f32x4_sqrt(a)
#define LT(a, b) wasm_f32x4_lt(a, b)
#define PICK(m, a, b) wasm_v128_bitselect(a, b, m)
#define AND(a, b) wasm_v128_and(a, b)
#define MIN(a, b) wasm_f32x4_pmin(a, b)
#define MAX(a, b) wasm_f32x4_pmax(a, b)
extern unsigned char __heap_base; static u32 top = 0;
EX(room) void *room(u32 b) { if (!top) top = ((u32)&__heap_base + 15) & ~15u; u32 at = top; top += (b + 15) & ~15u; u32 have = __builtin_wasm_memory_size(0) << 16; if (top > have) __builtin_wasm_memory_grow(0, (top - have + 65535) >> 16); return (void *)at; }

/* what a picture says once (JS lays it in): the hole, the eye, the plane of its disc */
static f32 F[64];
enum { EXx, EXy, EXz, FAR, RING, HX, HY, FRONT, RXx, RXy, RXz, UXx, UXy, UXz, FXx, FXy, FXz, FOCAL, WW, HH, PXx, PZz, QXx, QYy, QZz, NXx, NYy, NZz, ASIDE, BESIDE, CLEAR, DARK, UNSEEN, INTO };
EX(says) f32 *says(void) { return F; }
#define IMAGES 1024
static f32 imA[IMAGES + 2], imC[IMAGES + 2], imS[IMAGES + 2], twC[IMAGES + 2], twS[IMAGES + 2];
EX(table) f32 *table(int k) { return k == 0 ? imA : k == 1 ? imC : k == 2 ? imS : k == 3 ? twC : twS; }
/* what comes out: cell, and ink (its table x 32 + its tone) with 1 << 30 for in front */
static int *outAt, *outInk, most, many;
EX(out) void out(int n) { most = n; outAt = room(n * 4); outInk = room(n * 4); }
EX(outAts) int *outAts(void) { return outAt; }
EX(outInks) int *outInks(void) { return outInk; }
EX(begin) void begin(void) { many = 0; }
EX(count) int count(void) { return many; }

static inline void cell(f32 x, f32 y, int ink, int front) {
  if (!(x >= 0 && y >= 0 && x < F[WW] && y < F[HH]) || many >= most || (!front && F[UNSEEN] != 0)) return;
  outAt[many] = (int)y * (int)F[WW] + (int)x; outInk[many++] = ink | (front ? 1 << 30 : 0);
}
static inline int toneOf(int t, f32 l) { return t * 32 + (l <= 0 ? 0 : l >= 1 ? 20 : (int)(l * 20 + 0.5f)); }

/* sine and cosine for 0 to 2 pi; the angle of a sine */
static inline void sines(V a, V *s, V *c) {
  V k = wasm_f32x4_floor(A(M(a, S(0.63661977236758134f)), S(0.5f))), x = D(D(a, M(k, S(1.5703125f))), M(k, S(4.838267948966e-4f))), z = M(x, x);
  V p = A(x, M(M(x, z), A(S(-1.6666654611e-1f), M(z, A(S(8.3321608736e-3f), M(z, S(-1.9515295891e-4f))))))), q = A(D(S(1), M(S(0.5f), z)), M(M(z, z), A(S(4.166664568298827e-2f), M(z, A(S(-1.388731625493765e-3f), M(z, S(2.443315711809948e-5f)))))));
  V n = wasm_i32x4_trunc_sat_f32x4(k), odd = wasm_i32x4_eq(AND(n, wasm_i32x4_splat(1)), wasm_i32x4_splat(1)), ns = wasm_i32x4_shl(AND(n, wasm_i32x4_splat(2)), 30), nc = wasm_i32x4_shl(AND(wasm_i32x4_add(n, wasm_i32x4_splat(1)), wasm_i32x4_splat(2)), 30);
  *s = wasm_v128_xor(PICK(odd, q, p), ns); *c = wasm_v128_xor(PICK(odd, p, q), nc);
}
static inline V arcsin(V t) { /* 0 to 1 */
  V big = LT(S(0.5f), t), z = PICK(big, M(S(0.5f), D(S(1), t)), M(t, t)), x = PICK(big, R(z), t);
  V p = A(x, M(M(x, z), A(S(1.6666752422e-1f), M(z, A(S(7.4953002686e-2f), M(z, A(S(4.5470025998e-2f), M(z, A(S(2.4181311049e-2f), M(z, S(4.2163199048e-2f)))))))))));
  return PICK(big, D(S(1.5707963268f), M(S(2), p)), p);
}
static inline V ask(const f32 *a, V k, V f) { int i = wasm_i32x4_extract_lane(k, 0), j = wasm_i32x4_extract_lane(k, 1), m = wasm_i32x4_extract_lane(k, 2), n = wasm_i32x4_extract_lane(k, 3); V p = wasm_f32x4_make(a[i], a[j], a[m], a[n]), q = wasm_f32x4_make(a[i + 1], a[j + 1], a[m + 1], a[n + 1]); return A(p, M(D(q, p), f)); }

typedef struct { V x, y, past, spread, vx, vy, vz, ok; } Seen;
static inline Seen screen(V vx, V vy, V vz) {
  Seen o; V depth = A(A(M(vx, S(F[FXx])), M(vy, S(F[FXy]))), M(vz, S(F[FXz]))), by = Q(S(F[FOCAL]), depth); o.ok = wasm_f32x4_ge(depth, S(0.03f));
  o.x = A(S(F[WW] * 0.5f), M(A(A(M(vx, S(F[RXx])), M(vy, S(F[RXy]))), M(vz, S(F[RXz]))), by)); o.y = D(S(F[HH] * 0.5f), M(A(A(M(vx, S(F[UXx])), M(vy, S(F[UXy]))), M(vz, S(F[UXz]))), by)); return o;
}
/* A way, one long: by half the chord to the hole's own way (more exact than by its cosine). */
static inline V halfChord(V vx, V vy, V vz) { V a = D(vx, S(F[EXx])), b = D(vy, S(F[EXy])), c = D(vz, S(F[EXz])); return MAX(S(1e-4f), M(S(0.5f), R(A(A(M(a, a), M(b, b)), M(c, c))))); }
/* A place so far along P, Q and N, seen; `twice`: it has a second picture, so it is not passed over for being aside. */
static Seen place(V p, V q, V n, int passed, int twice) {
  V x = A(A(M(p, S(F[PXx])), M(q, S(F[QXx]))), M(n, S(F[NXx]))), y = A(M(q, S(F[QYy])), M(n, S(F[NYy]))), z = A(A(M(p, S(F[PZz])), M(q, S(F[QZz]))), M(n, S(F[NZz])));
  V past = A(A(M(x, S(F[EXx])), M(y, S(F[EXy]))), M(z, S(F[EXz]))), vx = A(S(F[EXx] * F[FAR]), x), vy = A(S(F[EXy] * F[FAR]), y), vz = A(S(F[EXz] * F[FAR]), z), inv = Q(S(1), R(A(A(M(vx, vx), M(vy, vy)), M(vz, vz))));
  vx = M(vx, inv); vy = M(vy, inv); vz = M(vz, inv);
  V behind = LT(S(0), past), out = wasm_i32x4_splat(0);
  if (passed && (!twice || F[BESIDE] != 0)) { out = AND(behind, LT(A(A(M(vx, S(F[FXx])), M(vy, S(F[FXy]))), M(vz, S(F[FXz]))), S(F[ASIDE]))); if (wasm_i32x4_all_true(out)) { Seen o; o.ok = wasm_i32x4_splat(0); return o; } }
  V bx = vx, by = vy, bz = vz, spread = S(1);
  if (wasm_v128_any_true(behind)) {
    V t = MIN(S(0.99999f), halfChord(vx, vy, vz)), at = M(t, S(IMAGES)), k = wasm_i32x4_trunc_sat_f32x4(at), f = D(at, wasm_f32x4_convert_i32x4(k)), c = D(S(1), M(S(2), M(t, t))), s = M(M(S(2), t), R(MAX(S(1e-9f), D(S(1), M(t, t)))));
    V own = M(S(2), arcsin(t)), part = Q(past, A(past, S(F[FAR]))), bent = M(S(0.5f), A(own, R(A(M(own, own), M(S(4 * F[RING] * F[RING]), part))))), lens = MIN(ask(imA, k, f), bent), sn, cs; sines(lens, &sn, &cs);
    V moved = LT(own, lens); cs = PICK(moved, cs, c); sn = PICK(moved, sn, s); V look = Q(sn, s), hole = D(cs, M(look, c));
    bx = PICK(behind, A(M(hole, S(F[EXx])), M(look, vx)), vx); by = PICK(behind, A(M(hole, S(F[EXy])), M(look, vy)), vy); bz = PICK(behind, A(M(hole, S(F[EXz])), M(look, vz)), vz); spread = PICK(behind, look, S(1));
  }
  Seen o = screen(bx, by, bz); o.past = past; o.spread = spread; o.vx = vx; o.vy = vy; o.vz = vz; o.ok = wasm_v128_andnot(o.ok, out); return o;
}
#define SPILL(v, a) f32 a[4]; wasm_v128_store(a, v)

/* where round they are now: at + clock x pace, less whole turns, in long numbers (a clock runs for hours) */
static inline V turned(const f32 *at, const f32 *pace, f64 clock) {
  V p = wasm_v128_load(pace), a = wasm_v128_load(at), k = wasm_f64x2_splat(clock * 0.15915494309189535), h = wasm_f64x2_splat(0.15915494309189535);
  V lo = wasm_f64x2_add(wasm_f64x2_mul(wasm_f64x2_promote_low_f32x4(a), h), wasm_f64x2_mul(wasm_f64x2_promote_low_f32x4(p), k)), hi = wasm_f64x2_add(wasm_f64x2_mul(wasm_f64x2_promote_low_f32x4(wasm_i64x2_shuffle(a, a, 1, 1)), h), wasm_f64x2_mul(wasm_f64x2_promote_low_f32x4(wasm_i64x2_shuffle(p, p, 1, 1)), k));
  lo = wasm_f64x2_sub(lo, wasm_f64x2_floor(lo)); hi = wasm_f64x2_sub(hi, wasm_f64x2_floor(hi));
  return M(wasm_i64x2_shuffle(wasm_f32x4_demote_f64x2_zero(lo), wasm_f32x4_demote_f64x2_zero(hi), 0, 2), S(6.283185307f));
}
static void bow(f32 sx, f32 sy, f32 spread, f32 light, int t) {
  if (sx < -20 || sx > F[WW] + 20 || sy < -20 || sy > F[HH] + 20) return;
  f32 ox = sx - F[HX], oy = sy - F[HY], o2 = ox * ox + oy * oy; if (o2 < 9) return; f32 far = __builtin_sqrtf(o2), half = 2 + spread * 2.5f; if (half > far * 0.5f) half = far * 0.5f; if (half > 26) half = 26;
  f32 a = 1 / far, a2 = a * a, c = 1 - a2 * 0.5f + a2 * a2 / 24, s1 = a * (1 - a2 / 6 + a2 * a2 / 120), less = 0.7f / half;
  for (int way = -1; way <= 1; way += 2) { f32 s = way * s1, x = ox, y = oy; for (int n = way < 0 ? 0 : 1; n <= half; n++) { cell(F[HX] + x, F[HY] + y, toneOf(t, light * (1 - less * n)), 0); f32 q = x * c - y * s; y = x * s + y * c; x = q; } }
}
/* the arc a bright one is drawn out to: said, not laid (it mixes with what is there): x, y, spread, light for JS */
static f32 arcs[4 * 4096]; static int arcMany; EX(arcList) f32 *arcList(void) { return arcs; } EX(arcCount) int arcCount(void) { return arcMany; } EX(arcBegin) void arcBegin(void) { arcMany = 0; }
static inline void arcOf(f32 x, f32 y, f32 spread, int ink) { if (arcMany < 4096) { f32 *a = arcs + 4 * arcMany++; a[0] = x; a[1] = y; a[2] = spread; a[3] = (f32)ink; } }
static inline f32 drawnOut(f32 light, f32 spread) { f32 e = spread - 1; if (e < 0) e = 0; if (e > 6) e = 6; f32 v = light * (1 + 0.45f * e); return v > 0.95f ? 0.95f : v; }

/* THE CROWD. a: off at pace a0 a1 b0 b1 b2 light table, each `n` long */
EX(crowd) void crowd(const f32 *a, int n, int upto, f64 clock) {
  const f32 *off = a, *at = a + n, *pace = a + 2 * n, *a0 = a + 3 * n, *a1 = a + 4 * n, *b0 = a + 5 * n, *b1 = a + 6 * n, *b2 = a + 7 * n, *light = a + 8 * n, *tab = a + 9 * n;
  for (int j = 0; j < upto; j += 4) {
    V r = wasm_v128_load(off + j), keep = wasm_f32x4_ge(M(r, S(1.001f)), S(F[CLEAR])); if (!wasm_v128_any_true(keep)) continue;
    V s, c; sines(turned(at + j, pace + j, clock), &s, &c); c = M(c, r); s = M(s, r); V bright = LT(S(0.5f), wasm_v128_load(light + j));
    Seen o = place(A(M(wasm_v128_load(a0 + j), c), M(wasm_v128_load(b0 + j), s)), A(M(wasm_v128_load(a1 + j), c), M(wasm_v128_load(b1 + j), s)), M(wasm_v128_load(b2 + j), s), 1, wasm_v128_any_true(bright));
    int m = wasm_i32x4_bitmask(AND(o.ok, keep)); if (!m) continue; SPILL(o.x, X); SPILL(o.y, Y); SPILL(o.past, P); SPILL(o.spread, W); SPILL(o.vx, vx); SPILL(o.vy, vy); SPILL(o.vz, vz);
    for (int i = 0; i < 4 && j + i < upto; i++) { if (!(m >> i & 1)) continue; int front = P[i] <= 0; f32 l = light[j + i]; int t = (int)tab[j + i]; f32 cc = vx[i] * F[EXx] + vy[i] * F[EXy] + vz[i] * F[EXz];
      if (front && ((j + i) & 3) != 0 && cc > F[DARK]) continue;
      if (X[i] >= -4 && X[i] < F[WW] + 4 && Y[i] >= -4 && Y[i] < F[HH] + 4) { if (W[i] > 1.7f && l > 0.5f && F[UNSEEN] == 0) arcOf(X[i], Y[i], W[i], toneOf(t, drawnOut(l * 0.8f, W[i]))); cell(X[i], Y[i], toneOf(t, l), front); }
      if (l <= 0.5f || F[UNSEEN] != 0 || P[i] <= 0.5f) continue;
      f32 h2 = 0; { f32 dx = vx[i] - F[EXx], dy = vy[i] - F[EXy], dz = vz[i] - F[EXz]; h2 = 0.5f * __builtin_sqrtf(dx * dx + dy * dy + dz * dz); if (h2 > 1) h2 = 1; } V o1 = M(S(2), arcsin(S(h2))); f32 away = wasm_f32x4_extract_lane(o1, 0), sn = 2 * h2 * __builtin_sqrtf(1 - h2 * h2 > 1e-9f ? 1 - h2 * h2 : 1e-9f), round = (__builtin_sqrtf(away * away + 4 * F[RING] * F[RING] * P[i] / (P[i] + F[FAR])) - away) * 0.5f;
      if (round <= F[INTO]) continue; f32 wide = round / (away > 1e-3f ? away : 1e-3f); if (wide > 40) wide = 40; V rs, rc; sines(S(round), &rs, &rc); f32 rS = wasm_f32x4_extract_lane(rs, 0), rC = wasm_f32x4_extract_lane(rc, 0), along = rC + cc / sn * rS, aside = -rS / sn;
      Seen w = screen(S(F[EXx] * along + vx[i] * aside), S(F[EXy] * along + vy[i] * aside), S(F[EXz] * along + vz[i] * aside)); if (!(wasm_i32x4_bitmask(w.ok) & 1)) continue; f32 k = P[i] / 4; if (k > 1) k = 1; arcOf(wasm_f32x4_extract_lane(w.x, 0), wasm_f32x4_extract_lane(w.y, 0), wide, toneOf(t, drawnOut(l * 0.6f * k, wide))); }
  }
}
/* THE DISC'S STREAKS. a: off at pace long over light table */
EX(streaks) void streaks(const f32 *a, int n, int upto, f64 clock) {
  const f32 *off = a, *at = a + n, *pace = a + 2 * n, *lng = a + 3 * n, *over = a + 4 * n, *light = a + 5 * n, *tab = a + 6 * n;
  for (int j = 0; j < upto; j += 4) {
    V r = wasm_v128_load(off + j), keep = wasm_f32x4_ge(M(r, S(1.1f)), S(F[CLEAR])); if (!wasm_v128_any_true(keep)) continue;
    V t = turned(at + j, pace + j, clock), step = M(wasm_v128_load(lng + j), S(1.f / 3)); f32 X[4][4], Y[4][4], P[4][4]; int ok[4];
    for (int k = 0; k < 4; k++) { V s, c; sines(A(t, M(step, S((f32)k))), &s, &c); Seen o = place(M(c, r), M(s, r), wasm_v128_load(over + j), 0, 1); ok[k] = wasm_i32x4_bitmask(AND(o.ok, keep)); wasm_v128_store(X[k], o.x); wasm_v128_store(Y[k], o.y); wasm_v128_store(P[k], o.past); }
    for (int i = 0; i < 4 && j + i < upto; i++) for (int k = 0; k < 4; k++) { if (!(ok[k] >> i & 1)) break; if (k == 0) continue; f32 x0 = X[k - 1][i], y0 = Y[k - 1][i], x1 = X[k][i], y1 = Y[k][i], dx = x1 - x0, dy = y1 - y0, ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy;
      if ((P[k][i] > 0) != (P[k - 1][i] > 0) || !(ax + ay < 70) || !(x1 > -20 && x1 < F[WW] + 20 && y1 > -20 && y1 < F[HH] + 20)) continue; f32 far = ax > ay ? ax : ay; int many_ = (int)far; if (many_ < far) many_++; if (many_ > 60) many_ = 60; f32 d = 1 / (far > 1 ? far : 1); int ink = toneOf((int)tab[j + i], light[j + i] * (0.4f + 0.2f * k)), front = P[k][i] <= 0;
      for (int q = 0; q <= many_; q++) cell(x0 + dx * d * q, y0 + dy * d * q, ink, front); }
  }
}
/* A STREAM. way: r turn wide over deep, 401 steps; a: at aside over light long */
#define WAY 400
static void along4(const f32 *way, const f32 *x, const f32 *aside, const f32 *over, V *p, V *q, V *n, f32 *r) {
  f32 turn[4], h[4]; for (int i = 0; i < 4; i++) { f32 at = x[i] * WAY; if (at < 0) at = 0; if (at > WAY - 1e-3f) at = WAY - 1e-3f; int k = (int)at; f32 f = at - k; const f32 *w = way + 5 * k; r[i] = w[0] + (w[5] - w[0]) * f; turn[i] = w[1] + (w[6] - w[1]) * f + aside[i] * (w[2] + (w[7] - w[2]) * f); h[i] = w[3] + (w[8] - w[3]) * f + over[i] * (w[4] + (w[9] - w[4]) * f); }
  V t = M(wasm_v128_load(turn), S(0.15915494309f)); t = M(D(t, wasm_f32x4_floor(t)), S(6.283185307f)); V s, c, R4 = wasm_v128_load(r); sines(t, &s, &c); *p = M(c, R4); *q = M(s, R4); *n = wasm_v128_load(h);
}
EX(stream) void stream(const f32 *way, const f32 *a, int n, int upto, f64 clock, int own, int mostLong) {
  const f32 *at = a, *aside = a + n, *over = a + 2 * n, *light = a + 3 * n, *lng = a + 4 * n; f64 gone = clock / 34;
  for (int j = 0; j < upto; j += 4) {
    f32 x[4], x2[4], r[4], r2[4]; for (int i = 0; i < 4; i++) { f64 v = at[j + i] + gone; x[i] = (f32)(v - (f64)(long long)v); x2[i] = x[i] + 0.011f * lng[j + i]; if (x2[i] > 1) x2[i] = 1; }
    V p, q, h; along4(way, x, aside + j, over + j, &p, &q, &h, r); Seen o = place(p, q, h, 1, 0); V in = AND(AND(LT(S(-8), o.x), LT(o.x, S(F[WW] + 8))), AND(LT(S(-8), o.y), LT(o.y, S(F[HH] + 8)))); int m = wasm_i32x4_bitmask(AND(o.ok, in)); if (!m) continue;
    along4(way, x2, aside + j, over + j, &p, &q, &h, r2); Seen e = place(p, q, h, 0, 1); int m2 = wasm_i32x4_bitmask(e.ok); SPILL(o.x, X); SPILL(o.y, Y); SPILL(o.past, P); SPILL(e.x, X2); SPILL(e.y, Y2); SPILL(A(A(M(o.vx, S(F[EXx])), M(o.vy, S(F[EXy]))), M(o.vz, S(F[EXz]))), cc);
    for (int i = 0; i < 4 && j + i < upto; i++) { if (!(m >> i & 1)) continue; int front = P[i] <= 0; if (front && r[i] > 5.5f && cc[i] > F[DARK]) continue; f32 pass = (1.6f * F[FAR] - r[i]) / (0.6f * F[FAR]); if (pass <= 0) continue; if (pass > 1) pass = 1;
      f32 l1 = x[i] * 14, l2 = (r[i] - 3.4f) / 0.8f + 0.2f, l3 = 7 / r[i]; if (l1 > 1) l1 = 1; if (l2 > 1) l2 = 1; if (l3 > 1) l3 = 1; int ink = toneOf(r[i] < 7.5f ? 0 : own, pass * light[j + i] * l1 * l2 * (0.5f + 0.5f * l3));
      if (!(m2 >> i & 1)) { cell(X[i], Y[i], ink, front); continue; } front = P[i] <= 0; f32 dx = X2[i] - X[i], dy = Y2[i] - Y[i], ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy, far = ax > ay ? ax : ay; int k = far > mostLong ? mostLong : (int)far; if (k < far && k < mostLong) k++; f32 d = 1 / (far > 1 ? far : 1); for (int z = 0; z <= k; z++) cell(X[i] + dx * d * z, Y[i] + dy * d * z, ink, front); }
  }
}
/* THE SMEARED SKY. a: x y z light table */
EX(smear) void smear(const f32 *a, int n, int upto) {
  const f32 *x = a, *y = a + n, *z = a + 2 * n, *light = a + 3 * n, *tab = a + 4 * n;
  for (int j = 0; j < upto; j += 4) {
    V vx = wasm_v128_load(x + j), vy = wasm_v128_load(y + j), vz = wasm_v128_load(z + j), t = MIN(S(0.99999f), halfChord(vx, vy, vz)), at = M(t, S(IMAGES)), k = wasm_i32x4_trunc_sat_f32x4(at), f = D(at, wasm_f32x4_convert_i32x4(k)), c = D(S(1), M(S(2), M(t, t))), s = M(M(S(2), t), R(MAX(S(1e-9f), D(S(1), M(t, t)))));
    V l1 = Q(ask(imS, k, f), s), h1 = D(ask(imC, k, f), M(l1, c)), l2 = wasm_f32x4_neg(Q(ask(twS, k, f), s)), h2 = D(ask(twC, k, f), M(l2, c)), ex = S(F[EXx]), ey = S(F[EXy]), ez = S(F[EXz]);
    Seen o = screen(A(M(h1, ex), M(l1, vx)), A(M(h1, ey), M(l1, vy)), A(M(h1, ez), M(l1, vz))), w = screen(A(M(h2, ex), M(l2, vx)), A(M(h2, ey), M(l2, vy)), A(M(h2, ez), M(l2, vz)));
    int m = wasm_i32x4_bitmask(AND(o.ok, LT(S(1.25f), l1))), m2 = wasm_i32x4_bitmask(w.ok); if (!(m | m2)) continue; SPILL(o.x, X); SPILL(o.y, Y); SPILL(l1, W); SPILL(w.x, X2); SPILL(w.y, Y2); SPILL(wasm_f32x4_neg(l2), W2);
    for (int i = 0; i < 4 && j + i < upto; i++) { f32 l = light[j + i]; int tb = (int)tab[j + i]; if (m >> i & 1) { f32 g = (W[i] - 1.25f) * 2; bow(X[i], Y[i], W[i], l * (g > 1 ? 1 : g), tb); } if (m2 >> i & 1) bow(X2[i], Y2[i], W2[i], l, tb); }
  }
}
