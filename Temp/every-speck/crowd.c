/*
 * EVERY SPECK A SUN (cyclical/suns-by-address.ts), the same law as sums for WebAssembly. Made into cyclical/suns-by-address-kernel.ts by Temp/every-speck/build.sh.
 * `deal` goes through the boxes of one brightness that the eye can see into and lists their suns: where between the dots, how far off, how bright, which ink, and each one's address. `sky` is the dust before them, along every line
 * of sight; `lay` puts them down. The dice, the boxes and the places are the law's own, sum for sum, in the same long numbers: the check holds the two together.
 * From GALAXY SUNS (Temp/posts2/suns.c on claude/galaxy-suns): how light is laid down, from "DOWN ON THE PICTURE" to the end.
 */
#include <wasm_simd128.h>
typedef unsigned char u8; typedef unsigned int u32; typedef unsigned short u16; typedef int i32; typedef float f32; typedef double f64;
extern u8 __heap_base;
#define V v128_t
#define F(v) wasm_f32x4_splat((f32)(v))
#define I(v) wasm_i32x4_splat((i32)(v))
#define ADD wasm_f32x4_add
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
#define LIST 120000
#define GRID 12000
#define SIDE 256
#define SQUARE 512
#define MIDDLE 65536.0
#define ALL (SIDE * SIDE + SIDE * SIDE / 4 + SIDE * SIDE / 16)
/* P: 13 how much of it, 16 the page's ground (whole), 18 widest spill, 19 faintest, 21 crisp, 24 how thick the dust, 27 the least light (before it is sharpened) that shows. */
/* D: 0 eye(3), 3 fwd(3), 6 right(3), 9 up(3), 12 focal, 13 the moment (steps), 14 how bright, 15 the galaxy's number, 16 how near they go out. KI, eight a kind: box, each, high, lasts, shines, young (1) or not, swollen ones in 256. */
static f32 *P, *INKS, *GL, *UPTO, *SX, *SY, *SD, *SM; static f64 *D, *KI, *ADR; static u32 *SI, *PIX; static short *LIGHT; static u16 *LIES; static u8 *DUST; static i32 many, asked, boxes, GW, GH;
static u32 top_, base_;
static u32 room(u32 bytes) { const u32 at = (top_ + 63) & ~63u; top_ = at + bytes; return at; }
static i32 grown(void) { const u32 have = __builtin_wasm_memory_size(0) * 65536u; return !(top_ > have && __builtin_wasm_memory_grow(0, (top_ - have + 65535) >> 16) == (u32)-1); }
__attribute__((export_name("open"))) i32 open_(void) {
  top_ = (u32)&__heap_base; const u32 p = room(256), d = room(256), k = room(32 * 64), i = room(64 * 16), l = room(ALL * 4), u = room(SIDE * SIDE), g = room(GRID * 16 + 64), t = room(GRID * 16 + 64), a = room(LIST * 4), b = room(LIST * 4), c = room(LIST * 4), e = room(LIST * 4), s = room(LIST * 4), r = room(LIST * 8); if (!grown()) return 0;
  P = (f32 *)p; D = (f64 *)d; KI = (f64 *)k; INKS = (f32 *)i; LIES = (u16 *)l; DUST = (u8 *)u; GL = (f32 *)g; UPTO = (f32 *)t; SX = (f32 *)a; SY = (f32 *)b; SD = (f32 *)c; SM = (f32 *)e; SI = (u32 *)s; ADR = (f64 *)r; base_ = top_; return 1; }
__attribute__((export_name("window"))) i32 window_(i32 cells) { top_ = base_; const u32 a = room((u32)cells * 4 + 64), b = room((u32)cells * 8 + 64); if (!grown()) return 0; PIX = (u32 *)a; LIGHT = (short *)b; return 1; }
__attribute__((export_name("at"))) i32 at_(i32 w) { void *of[] = { P, D, KI, INKS, LIES, DUST, PIX, SX, SY, SD, SM, SI, ADR, GL }; return (i32)of[w]; }
__attribute__((export_name("begin"))) void begin(void) { many = asked = boxes = 0; GW = 0; }
__attribute__((export_name("told"))) i32 told(i32 w) { return w == 0 ? many : w == 1 ? asked : boxes; }

/* What is thrown once and kept (see KEPT): of the hills round the eye, and of a sun's own dice what does not hang on its box. */
typedef struct { i32 n, low, high; f64 wide, inY; u32 salt; i32 *tags; f32 *f; f64 *d; } Kept;
static i32 T1400[32 * 32], T460[64 * 64], T760[64 * 64], T250[64 * 64]; static f64 K1400[33 * 33 * 8], K460[65 * 65 * 20]; static f32 K760[65 * 65 * 32], K250[65 * 65 * 92];
static Kept CLOUD_A = { 32, -3, 8, 1400, 1, 0x51ed270bu, T1400, 0, K1400 }, CLOUD_B = { 64, -9, 20, 460, 1, 0x2c1b3c6du, T460, 0, K460 }, FOLD = { 64, -15, 32, 760, 2.2, 0x7a31c5e9u, T760, K760, 0 }, FINE = { 64, -45, 92, 250, 2.2, 0x3c6ef372u, T250, K250, 0 };
static u32 DICE[256][4] __attribute__((aligned(16))), WHEN[256], CORNERS[SIDE * SIDE]; static u8 THERE[SIDE * SIDE];
#ifdef STAGE
static i32 tally[8]; __attribute__((export_name("tally"))) i32 tally_(i32 n) { const i32 v = tally[n]; tally[n] = 0; return v; }
#define TALLY(n) tally[n] += 1;
#else
#define TALLY(n)
#endif
#ifndef STAGE
#define STAGE 9
#endif
static inline u32 mix(u32 h) { h ^= h >> 16; h *= 0x85ebca6bu; h ^= h >> 13; h *= 0xc2b2ae35u; return h ^ (h >> 16); }
static inline u32 num(i32 a, i32 b, i32 c, u32 s) { return mix((u32)a * 0x9e3779b1u ^ mix((u32)b * 0x85ebca6bu ^ mix((u32)c * 0xc2b2ae35u ^ s))); }
#define PART (1.0 / 4294967296.0)
static inline f64 hills(f64 x, f64 y, f64 z, f64 wide, u32 s) {
  const f64 X = __builtin_floor(x / wide), Y = __builtin_floor(y / wide), Z = __builtin_floor(z / wide), u = x / wide - X, v = y / wide - Y, w = z / wide - Z, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w); const i32 i = (i32)X, j = (i32)Y, k = (i32)Z; f64 g[4];
  for (i32 n = 0; n < 4; n += 1) { const f64 p = num(i, j + (n & 1), k + (n >> 1), s) * PART, q = num(i + 1, j + (n & 1), k + (n >> 1), s) * PART; g[n] = p + (q - p) * a; } const f64 lo = g[0] + (g[1] - g[0]) * b, hi = g[2] + (g[3] - g[2]) * b; return lo + (hi - lo) * c; }
static f64 cloudAt(u32 seed, f64 x, f64 y, f64 z) { const f64 s = hills(x, y, z, 1400, seed ^ 0x51ed270bu) * 0.56 + hills(x, y, z, 460, seed ^ 0x2c1b3c6du) * 0.44, t = s < 0.3 ? 0 : s > 0.78 ? 1 : (s - 0.3) / 0.48; return 0.25 + 4.8 * t * t * t; }
/*
 * KEPT. A hill's corner hangs on its place alone, not on the eye or the moment: so those round the eye are thrown once and kept, in a square that goes along with it (a corner's place in it is its number's last bits), and a picture
 * only throws the few columns that are new. What is read is the same number that would be thrown: a place looks the same however one came there. (Row 0 stands a second time after the last, and column 0 too: a corner's neighbours always
 * lie beside it.) `hold` says 0 where the square is too small for what is asked; then they are thrown anew.
 */
static i32 hold(Kept *q, f64 x, f64 z, f64 reach, u32 seed) {
  const i32 i0 = (i32)__builtin_floor((x - reach) / q->wide), i1 = (i32)__builtin_floor((x + reach) / q->wide) + 1, k0 = (i32)__builtin_floor((z - reach) / q->wide), k1 = (i32)__builtin_floor((z + reach) / q->wide) + 1, n = q->n, m = n - 1, H = q->high; if (i1 - i0 >= n || k1 - k0 >= n) return 0; const u32 s = seed ^ q->salt;
  for (i32 k = k0; k <= k1; k += 1) { u32 row[92]; i32 have = 0; const i32 sk = k & m; for (i32 i = i0; i <= i1; i += 1) { const i32 si = i & m, key = (i32)(((u32)i << 16) ^ ((u32)k & 0xffffu)); i32 *tag = q->tags + si * n + sk; if (*tag == key) continue; *tag = key;
    if (!have) { have = 1; const u32 in = mix((u32)k * 0xc2b2ae35u ^ s); for (i32 j = 0; j < H; j += 1) row[j] = mix((u32)(j + q->low) * 0x85ebca6bu ^ in); }
    for (i32 a = si; a <= n; a += n) for (i32 b = sk; b <= n; b += n) { const i32 at = (a * (n + 1) + b) * H; for (i32 j = 0; j < H; j += 1) { const f64 v = mix((u32)i * 0x9e3779b1u ^ row[j]) * PART; if (q->d) q->d[at + j] = v; else q->f[at + j] = (f32)v; } } } }
  return 1; }
/** A galaxy's tables are laid in: nothing that is kept is from another. */
__attribute__((export_name("galaxy"))) void galaxy(void) {
  /* (And of a sun's dice, what hangs on its place in the box alone.) */
  for (i32 s = 0; s < 256; s += 1) { const u32 b = (u32)s * 0x85ebca6bu; DICE[s][0] = mix(b ^ mix(1 * 0xc2b2ae35u ^ 7)); DICE[s][1] = mix(b ^ mix(2 * 0xc2b2ae35u ^ 11)); DICE[s][2] = mix(b ^ mix(3 * 0xc2b2ae35u ^ 13)); DICE[s][3] = mix(b ^ mix(4 * 0xc2b2ae35u ^ 17)); WHEN[s] = mix(b ^ mix(5 * 0xc2b2ae35u ^ 19)); }
  for (i32 n = 0; n < 32 * 32; n += 1) T1400[n] = 0x7fffffff; for (i32 n = 0; n < 64 * 64; n += 1) T460[n] = T760[n] = T250[n] = 0x7fffffff;
  for (i32 j = 0; j < SIDE - 1; j += 1) for (i32 i = 0; i < SIDE - 1; i += 1) { const i32 at = j * SIDE + i; const u16 *p = LIES + at; const u8 *d = DUST + at; const u32 a = p[0], b = p[1], c = p[SIDE], e = p[SIDE + 1];
    CORNERS[at] = d[0] | (u32)d[1] << 8 | (u32)d[SIDE] << 16 | (u32)d[SIDE + 1] << 24; THERE[at] = (a | b | c | e) == 0 ? 0 : a > 8 && b > 8 && c > 8 && e > 8 ? 1 : 2; } }
/** `hills`, sum for sum, from what is kept. */
static inline f64 kept(const Kept *q, f64 x, f64 y, f64 z) {
  const f64 X = __builtin_floor(x / q->wide), Y = __builtin_floor(y / q->wide), Z = __builtin_floor(z / q->wide), u = x / q->wide - X, v = y / q->wide - Y, w = z / q->wide - Z, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w); const i32 n = q->n, m = n - 1, H = q->high; const f64 *p = q->d + (((i32)X & m) * (n + 1) + ((i32)Z & m)) * H + ((i32)Y - q->low), *r = p + (n + 1) * H;
  const V A = wasm_f64x2_splat(a), p0 = wasm_v128_load(p), p1 = wasm_v128_load(p + H), g = wasm_f64x2_add(p0, wasm_f64x2_mul(wasm_f64x2_sub(wasm_v128_load(r), p0), A)), h = wasm_f64x2_add(p1, wasm_f64x2_mul(wasm_f64x2_sub(wasm_v128_load(r + H), p1), A)), lo = wasm_i64x2_shuffle(g, h, 0, 2), hi = wasm_i64x2_shuffle(g, h, 1, 3), t = wasm_f64x2_add(lo, wasm_f64x2_mul(wasm_f64x2_sub(hi, lo), wasm_f64x2_splat(b)));
  const f64 l = wasm_f64x2_extract_lane(t, 0); return l + (wasm_f64x2_extract_lane(t, 1) - l) * c; }
static inline f64 cloudKept(f64 x, f64 y, f64 z) { const f64 s = kept(&CLOUD_A, x, y, z) * 0.56 + kept(&CLOUD_B, x, y, z) * 0.44, t = s < 0.3 ? 0 : s > 0.78 ? 1 : (s - 0.3) / 0.48; return 0.25 + 4.8 * t * t * t; }
static inline f64 upOf(f64 up, f64 high) { const f64 v = up / high, q = 1 / (1 + 0.5 * v * v); return q * q; }
static inline f32 floorOf(f32 v) { return __builtin_floorf(v); }
static inline f32 rootOf(f32 v) { return __builtin_sqrtf(v); }
static inline f32 least(f32 a, f32 b) { return a < b ? a : b; }
static inline f32 most_(f32 a, f32 b) { return a > b ? a : b; }
static inline f32 cl(f32 v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
static inline f32 easy(f32 a, f32 b, f32 x) { const f32 t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }

/* THE MOST that comes through anywhere near a corner: within 3 corners of it, and within 9. A box of suns is asked by these first: if its brightest could not be seen through the clearest of the dust before it, none of it is dealt. */
static f32 OPEN3[GRID * 4] __attribute__((aligned(16))), OPEN9[GRID * 4] __attribute__((aligned(16))), ROW[GRID * 4] __attribute__((aligned(16)));
static void widest(const f32 *from, f32 *to, i32 by) {
  for (i32 j = 0; j < GH; j += 1) for (i32 i = 0; i < GW; i += 1) { V m = F(0); for (i32 k = -by; k <= by; k += by) for (i32 o = 0; o < 1; o += 1) { const i32 u = i + k < 0 ? 0 : i + k >= GW ? GW - 1 : i + k; m = wasm_f32x4_pmax(m, wasm_v128_load(from + (j * GW + u) * 4)); } wasm_v128_store(ROW + (j * GW + i) * 4, m); }
  for (i32 j = 0; j < GH; j += 1) { const f32 *a = ROW + (j < by ? 0 : j - by) * GW * 4, *b = ROW + j * GW * 4, *c = ROW + (j + by >= GH ? GH - 1 : j + by) * GW * 4; for (i32 i = 0; i < GW * 4; i += 4) wasm_v128_store(to + j * GW * 4 + i, wasm_f32x4_pmax(wasm_v128_load(a + i), wasm_f32x4_pmax(wasm_v128_load(b + i), wasm_v128_load(c + i)))); } }
/* (Three steps of 1 reach 3; then two of 3 reach 9.) */
static void opened(void) { widest(UPTO, OPEN3, 1); widest(OPEN3, OPEN9, 1); widest(OPEN9, OPEN3, 1); widest(OPEN3, OPEN9, 3); widest(OPEN9, OPEN9, 3); }
/** The most light that comes through to anything round a dot, `wide` dots about it, no nearer than `d`. */
static inline f32 mostTo(f32 sx, f32 sy, f32 wide, f32 d) { if (!GW || wide > 64) return 1; static const f32 stops[5] = { 0, 1200, 3500, 9000, 23000 }, per[4] = { 1.0f / 1200, 1.0f / 2300, 1.0f / 5500, 1.0f / 14000 }; i32 i = (i32)(sx * 0.125f + 0.5f), j = (i32)(sy * 0.125f + 0.5f); i = i < 0 ? 0 : i >= GW ? GW - 1 : i; j = j < 0 ? 0 : j >= GH ? GH - 1 : j;
  const f32 *p = (wide > 16 ? OPEN9 : OPEN3) + (j * GW + i) * 4; const i32 k = d < 1200 ? 0 : d < 3500 ? 1 : d < 9000 ? 2 : 3; const f32 lo = k ? p[k - 1] : 1; return lo + (p[k] - lo) * cl((d - stops[k]) * per[k]); }
/* WHAT LIES BEFORE THEM. The picture in squares of 8 dots; from each corner one line of sight, in strides that grow, through the dust, four strides at once. `UPTO`: how much light comes through from 1,200, 3,500, 9,000 light-years
   and from the end. (The glow of the many too faint to be told apart is the galaxy's own body, `starfieldplus/body.ts`: none is made here.) */
static inline f32 even(f32 x, f32 z) { const f32 u = (x + 65536) / SQUARE - 0.5f, v = (z + 65536) / SQUARE - 0.5f; if (u < 0 || v < 0 || u >= SIDE - 1 || v >= SIDE - 1) return 0; const i32 i = (i32)u, j = (i32)v; const f32 a = u - i, b = v - j; const u16 *p = LIES + j * SIDE + i; return ((p[0] * (1 - a) + p[1] * a) * (1 - b) + (p[SIDE] * (1 - a) + p[SIDE + 1] * a) * b) / 4096; }
#define MIX4(p, q, t) ADD(p, MUL(SUB(q, p), t))
#define SMOOTH(t) MUL(MUL(t, t), SUB(F(3), ADD(t, t)))
/** Four places of one field of hills. */
static inline V four(const Kept *q, V x, V y, V z) {
  const V per = F(1 / q->wide), px = MUL(x, per), py = MUL(y, per), pz = MUL(z, per), X = wasm_f32x4_floor(px), Y = wasm_f32x4_floor(py), Z = wasm_f32x4_floor(pz), a = SUB(px, X), b = SUB(py, Y), c = SUB(pz, Z), A = SMOOTH(a), B = SMOOTH(b), C = SMOOTH(c); const i32 H = q->high, row = (q->n + 1) * H;
  const V m = I(q->n - 1), at = wasm_i32x4_add(wasm_i32x4_mul(wasm_i32x4_add(wasm_i32x4_mul(wasm_v128_and(wasm_i32x4_trunc_sat_f32x4(X), m), I(q->n + 1)), wasm_v128_and(wasm_i32x4_trunc_sat_f32x4(Z), m)), I(H)), wasm_i32x4_max(I(0), wasm_i32x4_min(I(H - 2), wasm_i32x4_sub(wasm_i32x4_trunc_sat_f32x4(Y), I(q->low)))));
#define ONE(n, s) const f32 *p##n = q->f + wasm_i32x4_extract_lane(at, n); const V l##n = wasm_v128_load64_lane(p##n + H, wasm_v128_load64_zero(p##n), 1), h##n = wasm_v128_load64_lane(p##n + row + H, wasm_v128_load64_zero(p##n + row), 1), g##n = MIX4(l##n, h##n, s);
  ONE(0, wasm_i32x4_shuffle(A, A, 0, 0, 0, 0)) ONE(1, wasm_i32x4_shuffle(A, A, 1, 1, 1, 1)) ONE(2, wasm_i32x4_shuffle(A, A, 2, 2, 2, 2)) ONE(3, wasm_i32x4_shuffle(A, A, 3, 3, 3, 3))
  const V e = wasm_i32x4_shuffle(g0, g1, 0, 4, 1, 5), f = wasm_i32x4_shuffle(g2, g3, 0, 4, 1, 5), g = wasm_i32x4_shuffle(g0, g1, 2, 6, 3, 7), h = wasm_i32x4_shuffle(g2, g3, 2, 6, 3, 7), lo = MIX4(wasm_i64x2_shuffle(e, f, 0, 2), wasm_i64x2_shuffle(e, f, 1, 3), B), hi = MIX4(wasm_i64x2_shuffle(g, h, 0, 2), wasm_i64x2_shuffle(g, h, 1, 3), B); return MIX4(lo, hi, C); }
#define STRIDES 36
__attribute__((export_name("sky"))) void sky(i32 w, i32 h) {
  GW = (w + 7) / 8 + 1; GH = (h + 7) / 8 + 1; if (GW * GH > GRID) { GW = 0; return; } const u32 seed = (u32)D[15]; static const f32 stops[4] = { 1200, 3500, 9000, 1e9f };
  /* (The strides are the same on every line: where each has its middle, how long it is, whether it is near enough for the finest folds, and after which one a stop is reached.) */
  f32 mid[STRIDES], thick[STRIDES], close[STRIDES], s = 0, ds = 60; i32 upto[3] = { 0, 0, 0 }, stop = 0, fine = 0; for (i32 n = 0; n < 34; n += 1) { mid[n] = s + ds * 0.5f; thick[n] = P[24] * ds * 0.001f; close[n] = s < 7000 ? 1 : 0; if (s < 7000) fine = n + 1; s += ds; while (stop < 3 && s >= stops[stop]) upto[stop++] = n; ds = least(900, ds * 1.2f); } for (i32 n = 34; n < STRIDES; n += 1) { mid[n] = mid[33]; thick[n] = close[n] = 0; }
  hold(&FOLD, D[0], D[2], mid[33] + 1, seed); hold(&FINE, D[0], D[2], mid[fine - 1] + 1, seed); const V ex = F(D[0]), ey = F(D[1]), ez = F(D[2]), half = F(0.5f), one4 = F(1), edge = F(SIDE - 1), byte = I(255);
  for (i32 j = 0; j < GH; j += 1) for (i32 i = 0; i < GW; i += 1) { const f64 right = (i * 8 - w * 0.5) / D[12], up = (h * 0.5 - j * 8) / D[12], x = D[3] + D[6] * right + D[9] * up, y = D[4] + D[7] * right + D[10] * up, z = D[5] + D[8] * right + D[11] * up, one = 1 / __builtin_sqrt(x * x + y * y + z * z); const V vx = F(x * one), vy = F(y * one), vz = F(z * one), out = F(y > 0 ? 1 : -1);
    f32 through = 1, *t = UPTO + (j * GW + i) * 4; i32 next = 0;
    for (i32 n = 0; n < STRIDES; n += 4) { const V d = wasm_v128_load(mid + n), Y = ADD(ey, MUL(vy, d)); const V high = wasm_f32x4_gt(wasm_f32x4_abs(Y), F(5000)); if (wasm_i32x4_extract_lane(high, 0) && wasm_f32x4_extract_lane(MUL(Y, out), 0) > 0) break; f32 pass[4] __attribute__((aligned(16))) = { 1, 1, 1, 1 };
      if (!wasm_i32x4_all_true(high)) { const V X = ADD(ex, MUL(vx, d)), Z = ADD(ez, MUL(vz, d)), u = SUB(MUL(ADD(X, F(65536)), F(1.0f / SQUARE)), half), v = SUB(MUL(ADD(Z, F(65536)), F(1.0f / SQUARE)), half); V in = wasm_v128_andnot(wasm_v128_and(wasm_v128_and(wasm_f32x4_ge(u, F(0)), wasm_f32x4_ge(v, F(0))), wasm_v128_and(wasm_f32x4_lt(u, edge), wasm_f32x4_lt(v, edge))), high);
        if (wasm_v128_any_true(in)) { const V iu = wasm_v128_and(wasm_i32x4_trunc_sat_f32x4(u), in), iv = wasm_v128_and(wasm_i32x4_trunc_sat_f32x4(v), in), at = wasm_i32x4_add(wasm_i32x4_shl(iv, 8), iu); i32 here[4]; wasm_v128_store(here, at); u32 there = THERE[here[0]] | THERE[here[1]] << 8 | THERE[here[2]] << 16 | (u32)THERE[here[3]] << 24;
          if (there != 0x01010101u) { i32 is[4]; f32 xs[4], zs[4]; wasm_v128_store(xs, X); wasm_v128_store(zs, Z); for (i32 k = 0; k < 4; k += 1) { const i32 q = (there >> (k * 8)) & 255; is[k] = q == 1 ? -1 : q == 0 ? 0 : even(xs[k], zs[k]) > 0.002f ? -1 : 0; } in = wasm_v128_and(in, wasm_v128_load(is)); }
          if (wasm_v128_any_true(in)) { const V c = wasm_i32x4_make(CORNERS[here[0]], CORNERS[here[1]], CORNERS[here[2]], CORNERS[here[3]]), a = SUB(u, wasm_f32x4_floor(u)), b = SUB(v, wasm_f32x4_floor(v));
#define CORNER(n) wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(c, n), byte))
            const V top = ADD(MUL(CORNER(0), SUB(one4, a)), MUL(CORNER(8), a)), low = ADD(MUL(CORNER(16), SUB(one4, a)), MUL(CORNER(24), a)), g = MUL(ADD(MUL(top, SUB(one4, b)), MUL(low, b)), F(1.0f / 255)), y2 = MUL(Y, F(2.2f)), fold = four(&FOLD, X, y2, Z), fin = n < fine ? MIX4(half, four(&FINE, X, y2, Z), wasm_v128_load(close + n)) : half;
            const V k = wasm_f32x4_pmin(one4, wasm_f32x4_pmax(F(0), MUL(SUB(ADD(MUL(fold, F(0.66f)), MUL(fin, F(0.34f))), F(0.44f)), F(6)))), flat = MUL(Y, F(1.0f / 230)), q = ADD(one4, MUL(half, MUL(flat, flat))), dim = wasm_v128_and(in, wasm_f32x4_div(MUL(MUL(wasm_v128_load(thick + n), ADD(F(0.16f), g)), k), MUL(q, q)));
            wasm_v128_store(pass, wasm_f32x4_div(one4, ADD(one4, ADD(dim, MUL(half, MUL(dim, dim)))))); } } }
      for (i32 k = 0; k < 4; k += 1) { through *= pass[k]; while (next < 3 && upto[next] == n + k) t[next++] = through; }
      if (through < 0.002f) break; }
    for (; next < 4; next += 1) t[next] = through; }
  opened(); }
static f32 throughTo(f32 sx, f32 sy, f32 d) { if (!GW) return 1; static const f32 stops[5] = { 0, 1200, 3500, 9000, 23000 }; f32 u = sx * 0.125f, v = sy * 0.125f; u = u < 0 ? 0 : u > GW - 1.001f ? GW - 1.001f : u; v = v < 0 ? 0 : v > GH - 1.001f ? GH - 1.001f : v; const i32 i = (i32)u, j = (i32)v, k = d < 1200 ? 0 : d < 3500 ? 1 : d < 9000 ? 2 : 3; const f32 a = u - i, b = v - j, *p = UPTO + (j * GW + i) * 4, *q = p + GW * 4;
#define MEAN(n) ((p[n] * (1 - a) + p[4 + n] * a) * (1 - b) + (q[n] * (1 - a) + q[4 + n] * a) * b)
  const f32 lo = k ? MEAN(k - 1) : 1, hi = MEAN(k); return lo + (hi - lo) * cl((d - stops[k]) / (stops[k + 1] - stops[k])); }

/* ONE BRIGHTNESS: the boxes its suns can be seen from, those in the picture; of each the life that is now and the one before it. */
/** Dice are whole numbers, and a sun is older the smaller its own is: so "has it begun, is it not over" is one comparison. The least die for which `over` holds (or not `over`). */
static u32 turns(i32 e, f64 lasts, f64 now, i32 over) { u32 lo = 0, hi = 0xffffffffu; while (lo < hi) { const u32 m = lo + (hi - lo) / 2; const f64 born = (e + m * PART) * lasts; if (over ? born + lasts - now > 0 : !(now - born > 0)) hi = m; else lo = m + 1; } return lo; }
__attribute__((export_name("deal"))) void deal(i32 k, i32 w, i32 h) {
  const f64 *q = KI + k * 8, box = q[0], each = q[1] * (1.0 / 65536), high = q[2], lasts = q[3], faint = P[19], far = D[14] * q[4] * 1.25 / P[27], round = box * 0.8660254, tx = (w * 0.5 + 8) / D[12], ty = (h * 0.5 + 8) / D[12], nx = __builtin_sqrt(1 + tx * tx), ny = __builtin_sqrt(1 + ty * ty), fades = 0.07 * lasts, now = D[13]; const u32 seed = (u32)D[15], young = q[5] > 0.5;
  const i32 a0 = (i32)__builtin_floor((D[0] - far) / box), a1 = (i32)__builtin_floor((D[0] + far) / box), c0 = (i32)__builtin_floor((D[2] - far) / box), c1 = (i32)__builtin_floor((D[2] + far) / box); i32 b0 = (i32)__builtin_floor((D[1] - far) / box), b1 = (i32)__builtin_floor((D[1] + far) / box); const i32 tall = (i32)(high * 4.5 / box) + 1; if (b0 < -tall) b0 = -tall; if (b1 > tall - 1) b1 = tall - 1;
  const i32 g = box <= 512 ? 0 : box == 1024 ? 1 : 2, side = SIDE >> g; const f64 square = SQUARE << g; const u16 *lies = LIES + (young ? ALL : 0) + (g > 0 ? SIDE * SIDE : 0) + (g > 1 ? SIDE * SIDE / 4 : 0); const i32 e1 = (i32)__builtin_floor(now / lasts), swollen = (i32)q[6];
  const i32 clouds = box <= 512, near = clouds && high * 4.5 <= 4100 && hold(&CLOUD_A, D[0], D[2], far + round + box, seed) && hold(&CLOUD_B, D[0], D[2], far + round + box, seed); const f64 reach = (far + round) * (far + round);
  /* (How high a layer lies hangs on the layer alone.) */
  f64 ups[128]; if (b1 - b0 >= 128) b1 = b0 + 127; for (i32 b = b0; b <= b1; b += 1) ups[b - b0] = upOf((b + 0.5) * box, high);
  /* (The picture's edges, as how far up and down a column of boxes can be seen: `at[n] + up * per[n]` stays under `lim[n]`. The boxes at its two ends are asked one by one, as all once were.) */
  const f64 per[5] = { -D[4], D[7] - tx * D[4], -D[7] - tx * D[4], D[10] - ty * D[4], -D[10] - ty * D[4] }, lim[5] = { round, round * nx, round * nx, round * ny, round * ny }; f64 inv[5]; for (i32 n = 0; n < 5; n += 1) inv[n] = per[n] > 1e-9 || per[n] < -1e-9 ? 1 / per[n] : 0;
  const u32 lives[2] = { mix(seed ^ (u32)(k + 1) * 0x9e3779b1u ^ (u32)e1 * 0x27d4eb2fu), mix(seed ^ (u32)(k + 1) * 0x9e3779b1u ^ (u32)(e1 + 1) * 0x27d4eb2fu) }, from = turns(e1 - 1, lasts, now, 1), until = turns(e1, lasts, now, 0);
  /* (What a sun must be to show at all, `LIGHT` undone by roots that err on the side of seeing it.) */
  const f32 share = 1 / P[13], asks = (f32)(0.999 * P[27] / (D[14] * q[4])) * rootOf(share) * rootOf(rootOf(share)); const f64 shines = D[14] * q[4], wide = w * 0.5, tallness = h * 0.5; const f32 dimmest = (f32)((P[19] + 0.02f) * 0.9999f);
  for (i32 a = a0; a <= a1; a += 1) { const f64 x = (a + 0.5) * box; const i32 i = (i32)__builtin_floor((x + MIDDLE) / square); if (i < 0 || i >= side) continue; for (i32 c = c0; c <= c1; c += 1) { const f64 z = (c + 0.5) * box; const i32 j = (i32)__builtin_floor((z + MIDDLE) / square); if (j < 0 || j >= side) continue; const u32 how = lies[j * side + i]; if (!how) continue;
    const f64 dx = x - D[0], dz = z - D[2], flat = dx * dx + dz * dz; if (flat > reach) continue;
    const f64 ahead0 = dx * D[3] + dz * D[5], r0 = dx * D[6] + dz * D[8], u0 = dx * D[9] + dz * D[11], at[5] = { -ahead0, r0 - ahead0 * tx, -r0 - ahead0 * tx, u0 - ahead0 * ty, -u0 - ahead0 * ty }; f64 lo = -__builtin_sqrt(reach - flat), hi = -lo; i32 no = 0;
    for (i32 n = 0; n < 5; n += 1) { const f64 left = lim[n] - at[n]; if (inv[n] == 0) { no |= left < -1; continue; } const f64 to = left * inv[n]; if (inv[n] > 0) { if (to < hi) hi = to; } else if (to > lo) lo = to; } if (no || lo > hi + 2) continue;
    i32 from_ = (i32)__builtin_floor((D[1] + lo - 1) / box - 0.5), to_ = (i32)__builtin_floor((D[1] + hi + 1) / box - 0.5) + 1; if (from_ < b0) from_ = b0; if (to_ > b1) to_ = b1; if (from_ > to_) continue; const f64 here = each * (how * (1.0 / 4096)); const u32 ca = (u32)a * 0x9e3779b1u, in0 = mix((u32)c * 0xc2b2ae35u ^ lives[0]), in1 = mix((u32)c * 0xc2b2ae35u ^ lives[1]);
    for (i32 b = from_; b <= to_; b += 1) { const f64 y = (b + 0.5) * box, dy = y - D[1]; if (y > high * 4.5 || y < -high * 4.5) continue; if (flat + dy * dy > reach) continue; const f64 ahead = dx * D[3] + dy * D[4] + dz * D[5]; if (ahead < -round) continue; const f64 r = dx * D[6] + dy * D[7] + dz * D[8], u = dx * D[9] + dy * D[10] + dz * D[11]; if ((r < 0 ? -r : r) - ahead * tx > round * nx || (u < 0 ? -u : u) - ahead * ty > round * ny) continue;
      TALLY(0) if (STAGE < 1) continue;
      i32 dimmer = 0; { const f32 off = rootOf((f32)(flat + dy * dy)), nearest = off - (f32)round, front = (f32)ahead - (f32)round; f32 clear = 1; if (front > 0.3f * off) { const f32 by = (f32)D[12] / (f32)ahead; clear = mostTo((f32)wide + (f32)r * by, (f32)tallness - (f32)u * by, (f32)round * 1.5f * (f32)D[12] / front, nearest); }
        if (nearest > 0) { if (clear <= 0) continue; const f32 must = asks * nearest / (rootOf(clear) * rootOf(rootOf(clear))); if (must >= 1.25f) continue; dimmer = (i32)((must - 0.8f) * (256 / 0.45f)) - 1; } }
      TALLY(1) if (STAGE < 2) continue; boxes += 1; const f64 all = here * ups[b - b0] * (!clouds ? 1 : near ? cloudKept(x, y, z) : cloudAt(seed, x, y, z));
      if (STAGE < 3) { many += all > 1e9; continue; }
      for (i32 life = 0; life < 2; life += 1) { const i32 e = e1 - 1 + life; if (e < 0) continue; const u32 own = mix(ca ^ mix((u32)b * 0x85ebca6bu ^ (life ? in1 : in0))); i32 n = (i32)(all + (own & 65535) * (1.0 / 65536)); if (n == 0) continue; if (n > 255) n = 255; asked += n; const u32 m = mix(own ^ 0x5bd1e995u), ow = own * 0x9e3779b1u;
        for (i32 s = 0; s < n; s += 1) { const u32 when = mix(ow ^ WHEN[s]); if (STAGE < 4) { many += when == 5; continue; } if (life ? when >= until : when < from) continue; TALLY(2)
          /* (Its four dice in one throw: three for where it stands, one for its light and its ink.) */
          V t4 = wasm_v128_xor(I(ow), wasm_v128_load(DICE[s])); t4 = wasm_i32x4_mul(wasm_v128_xor(t4, wasm_u32x4_shr(t4, 16)), I(0x85ebca6bu)); t4 = wasm_i32x4_mul(wasm_v128_xor(t4, wasm_u32x4_shr(t4, 13)), I(0xc2b2ae35u)); t4 = wasm_v128_xor(t4, wasm_u32x4_shr(t4, 16));
          const u32 dice = (u32)wasm_i32x4_extract_lane(t4, 3); if ((i32)((dice >> 8) & 255) < dimmer) continue; TALLY(3) if (STAGE < 5) { many += dice == 5; continue; } const V pv = wasm_f64x2_mul(wasm_f64x2_convert_low_u32x4(t4), wasm_f64x2_splat(PART)); f64 p = wasm_f64x2_extract_lane(pv, 0), v = wasm_f64x2_extract_lane(pv, 1), t = (u32)wasm_i32x4_extract_lane(t4, 2) * PART;
          if ((dice & 255) < 110) { const f64 o = p + p - 1, oo = v + v - 1, ooo = t + t - 1, in = 0.066 * (o * o + oo * oo + ooo * ooo); p = 0.2 + 0.6 * ((m & 1023) / 1024.0) + in * o; v = 0.2 + 0.6 * (((m >> 10) & 1023) / 1024.0) + in * oo; t = 0.2 + 0.6 * (((m >> 20) & 1023) / 1024.0) + in * ooo; }
          const f64 X = (a + p) * box - D[0], Y = (b + v) * box - D[1], Z = (c + t) * box - D[2], depth = X * D[3] + Y * D[4] + Z * D[5]; if (depth < 0.01) continue; const f64 by = D[12] / depth, sx = wide + (X * D[6] + Y * D[7] + Z * D[8]) * by; if (sx < -8 || sx > w + 8) continue; const f64 sy = tallness - (X * D[9] + Y * D[10] + Z * D[11]) * by; if (sy < -8 || sy > h + 8) continue;
          TALLY(4) if (STAGE < 6) { many += sy == 5; continue; }
          const f64 born = (e + when * PART) * lasts, left = born + lasts - now, since = now - born, d = __builtin_sqrt(X * X + Y * Y + Z * Z), up = (since < left ? since : left) / fades; f32 l = (f32)(shines * (0.8 + 0.45 * (((dice >> 8) & 255) / 256.0)) / d ); l = l * rootOf(rootOf(l)) * (f32)(up < 1 ? up : 1) * P[13]; if (d < D[16]) l *= (f32)(d / D[16]);
          /* (Too faint even with nothing before it: the dust needn't be asked.) */
          if (l < dimmest) continue; TALLY(5) if (STAGE < 7) { many += l == 5; continue; } l = l * throughTo((f32)sx, (f32)sy, (f32)d) - P[19]; if (l < 0.02f || many >= LIST) continue; if (l > 30) l = 30;
          SX[many] = (f32)sx; SY[many] = (f32)sy; SD[many] = (f32)d; SM[many] = l; SI[many] = ((dice >> 16) & 15) + ((i32)((dice >> 20) & 255) < swollen ? 16 : 0); ADR[many] = ((((k * 4096.0 + (a + 2048)) * 512 + (b + 256)) * 4096 + (c + 2048)) * 64 + e) * 256 + s; many += 1; } } } } } }

/* DOWN ON THE PICTURE. Of two suns in one dot each covers a part of what the other lights: that is what the mean of many places in a dot comes to, and it never runs over. */
/** Over how much of a dot a sun goes over into the next (P[21]; 1: evenly all the way): it glides, and between two borders it is one whole dot. */
static inline f32 crisp(f32 f) { return cl((f - 0.5f) * P[21] + 0.5f); }
/*
 * Light is kept in small whole numbers (127 a step, four a dot), so two dots side by side are one load. `cover`: two dots, of each so much covered (`w`, of 32767) by a sun of light `full`: there the brighter stands, and a quarter of
 * what they would come to if they fell on each other by chance: so it comes to what the dear truth has, and never runs over.
 */
#define MULQ wasm_i16x8_q15mulr_sat
static inline V covered(V was, V full, V w) { const V c = wasm_i16x8_add(MULQ(wasm_u16x8_sub_sat(full, was), wasm_i16x8_const_splat(24576)), MULQ(wasm_i16x8_sub(full, MULQ(full, was)), wasm_i16x8_const_splat(8192))); return wasm_i16x8_add(was, MULQ(c, w)); }
static inline V twice(V c) { const V i = wasm_i32x4_trunc_sat_f32x4(MUL(c, F(127))); return wasm_i16x8_narrow_i32x4(i, i); }
static inline V parts(f32 a, f32 b) { const u32 q = (u32)(a * 32767) * 0x10001u, r = (u32)(b * 32767) * 0x10001u; return wasm_u32x4_make(q, q, r, r); }
static inline void two(short *p, V full, V w) { wasm_v128_store(p, covered(wasm_v128_load(p), full, w)); }
static inline void one_(short *p, V full, f32 w) { wasm_v128_store64_lane(p, covered(wasm_v128_load64_zero(p), full, wasm_i16x8_splat((short)(w * 32767))), 0); }

__attribute__((export_name("lay"))) void lay(i32 w, i32 h) {
  const i32 cells = w * h; __builtin_memset(LIGHT, 0, (unsigned long)cells * 8);
  for (i32 n = 0; n < many; n += 1) { const f32 m = SM[n], sx = SX[n] - 0.5f, sy = SY[n] - 0.5f, X = floorOf(sx), Y = floorOf(sy); const i32 x = (i32)X, y = (i32)Y; V ink = wasm_v128_load(INKS + (SI[n] & 63) * 4);
    /* (A faint one is ONE dot, whole, in its own colour and the deeper the fainter it is: shared between four it was a grey smudge. Near a full dot it begins to share, so that the bright ones glide.) */
    if (m <= 1) { const f32 t = cl((m - 0.75f) * 4), hard = P[21] / most_(0.002f, t), a = cl((sx - X - 0.5f) * hard + 0.5f), b = cl((sy - Y - 0.5f) * hard + 0.5f); ink = ADD(MUL(ink, F(m)), MUL(wasm_v128_load(INKS + ((SI[n] & 31) + 32) * 4), F(1 - m))); const V c = twice(MUL(ink, F(m)));
      if (x >= 0 && y >= 0 && x + 1 < w && y + 1 < h) { short *p = LIGHT + (y * w + x) * 4; if (b < 1) two(p, c, parts((1 - a) * (1 - b), a * (1 - b))); if (b > 0) two(p + w * 4, c, parts((1 - a) * b, a * b)); continue; }
      const f32 e[4] = { (1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b }; for (i32 k = 0; k < 4; k += 1) { const i32 u = x + (k & 1), v = y + (k >> 1); if (u < 0 || v < 0 || u >= w || v >= h) continue; one_(LIGHT + (v * w + u) * 4, c, e[k]); } continue; }
    /* Brighter than a dot can be: it spills over, the more there is the wider, a little farther along two lines; its middle goes toward white. */
    const f32 r = rootOf(m), far = least(P[18], 1.05f * r * (1 + 0.03f * (r - 1) / (1 + 0.12f * r))), rc = least(3.2f, most_(0.5f, 0.26f * far)), white = 0.5f * easy(2.5f, 9, m), ifar = 1 / far, far2 = far * far; const V core = ADD(MUL(ink, F(1 - white)), F(255 * white));
    const i32 R = (i32)far + 1, x0 = x - R < 0 ? 0 : x - R, x1 = x + R + 1 >= w ? w - 1 : x + R + 1, y0 = y - R < 0 ? 0 : y - R, y1 = y + R + 1 >= h ? h - 1 : y + R + 1;
    for (i32 v = y0; v <= y1; v += 1) { const f32 dy = v - sy, ady = dy < 0 ? -dy : dy; for (i32 u = x0; u <= x1; u += 1) { const f32 dx = u - sx, d2 = dx * dx + dy * dy, adx = dx < 0 ? -dx : dx; if (d2 >= far2 && (adx >= 1 || ady >= 1)) continue; const f32 q = rootOf(d2), cw = rc <= 0.5f ? cl(1 - adx) * cl(1 - ady) : cl(rc + 0.5f - q); f32 hw = 0; if (q < far) { const f32 t = 1 - q * ifar, line = most_(cl(1 - adx), cl(1 - ady)), l = t * t * (0.68f + 0.77f * line); hw = cl((l - 0.05f) * 3.1f) * least(1, l + 0.12f) * (1 - cw) * 0.93f; } if (cw + hw < 0.004f) continue; one_(LIGHT + (v * w + u) * 4, twice(ADD(MUL(core, F(cw)), MUL(ink, F(hw)))), 1); } } }
  /* The brighter of the two in every dot and colour. (Nothing is there yet where a dot is 0: the page's own colour.) */
  const V ground = I(*(u32 *)(P + 16)), full = I(0xff000000), none = I(0);
  for (i32 i = 0; i < cells; i += 4) { const V a = wasm_v128_load(LIGHT + i * 4), b = wasm_v128_load(LIGHT + i * 4 + 8); if (!wasm_v128_any_true(wasm_v128_or(a, b))) continue; const V s = wasm_u8x16_narrow_i16x8(MULQ(a, wasm_i16x8_const_splat(258)), MULQ(b, wasm_i16x8_const_splat(258))), p = wasm_v128_load(PIX + i), was = wasm_v128_bitselect(ground, p, wasm_i32x4_eq(p, none)), lit = wasm_i32x4_ne(s, none); wasm_v128_store(PIX + i, wasm_v128_bitselect(wasm_v128_or(wasm_u8x16_max(was, s), full), p, lit)); } }
