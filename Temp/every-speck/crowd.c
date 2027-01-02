/*
 * EVERY SPECK A SUN (cyclical/suns-by-address.ts), the same law as sums for WebAssembly. Made into cyclical/suns-by-address-kernel.ts by Temp/every-speck/build.sh.
 * `deal` goes through the boxes of one brightness that the eye can see into and lists their suns: where between the dots, how far off, how bright, which ink, and each one's address. `sky` is the dust before them, along every line
 * of sight; `lay` puts them down, a quick one as a line along the way it went. The dice, the boxes and the places are the law's own, sum for sum, in the same long numbers: the check holds the two together.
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
#define LIST 80000
#define GRID 12000
#define SIDE 256
#define SQUARE 512
#define MIDDLE 65536.0
/* STIRRED UP (suns-by-address.ts highOf, topOf): how high a kind lies in its life `e`, and how high it ever can. */
/* (Of the brightest red giants, kind 2, only the old suns are left: oldOnly. They lie as the faintest kind does, 900 high.) */
static inline int oldOnly(const double *q, int e) { return q[5] == 2 && ((e + 0.5) * q[3] - q[7] - 330) / 120 >= 1 - q[6] / 256; }
#define TOP(q) (((q)[5] == 2 ? 900 : (q)[2]) * 4.5 * ((q)[5] == 1 ? 1 : 2))
static inline double highOf(const double *q, int e) { const double years = ((e + 0.5) * q[3] - q[7]) / 330; if (oldOnly(q, e)) return 900 * (years < 2 ? years : 2); return q[5] > 0.5 || years <= 1 ? q[2] : q[2] * (years < 2 ? years : 2); }
/* ...how much of it is still born (bornOf). */
static inline double bornOf(const double *q, int e) { const double past = ((e + 0.5) * q[3] - q[7] - 330) / 120, left = q[5] == 2 ? q[6] / 256 : 0.03; return q[5] < 0.5 || past <= 0 ? 1 : past >= 1 - left ? left : 1 - past; }
/* ...and how many in 256 of it are swollen (swollenOf). */
static inline int swollenOf(const double *q, int e) { const double past = ((e + 0.5) * q[3] - q[7] - 330) / q[3]; if (oldOnly(q, e)) return 256; return q[5] > 0.5 || past <= 0 ? (int)q[6] : (int)q[6] + (int)((256 - q[6]) * (past < 1 ? past : 1)); }
#define ALL (SIDE * SIDE + SIDE * SIDE / 4 + SIDE * SIDE / 16)
/* P: 13 how much of it, 16 the page's ground (whole), 18 widest spill, 19 faintest, 21 crisp, 24 how thick the dust, 27 the least light (before it is sharpened) that shows, 28 how much of a picture's time the eye is open while the view is turned, 29 the longest line then, 30 how much of the light that its whole way across the picture would spread is then lost (0 to 1), 31 how bright one shows that loses half of that (the fainter the less). ONE SUN TO READ (clear-look.ts): 32, 33 where the eye looks, 34 one over the square of how wide the crowd is softer round it, 35 how much, 36 how much of the crowd is left everywhere, 37 how bright the sun looked at is laid (0: not), 38 in which ink. */
/* D: 0 eye(3), 3 fwd(3), 6 right(3), 9 up(3), 12 focal, 13 the moment (steps), 14 how bright, 15 the galaxy's number, 16 how near they go out; the eye a picture ago: 17 how far it has come since(3), 20 whether it has (1; 2: and the view has turned), 21 its axes by these(9), 30 its focal, 31 how much it is being turned (0 to 1), 32 how quick a turn was that ends, 33 how much of the way falls in a sixtieth of a second. KI, eight a kind: box, each, high, lasts, shines, young (1; 2: the brightest red giants, old suns among them) or not, swollen ones in 256, the step the galaxy's first suns lit at. */
static f32 *P, *INKS, *GL, *UPTO, *SX, *SY, *SD, *SM, *SU, *SV; static f64 *D, *KI, *ADR; static u32 *SI, *PIX; static short *LIGHT; static u16 *LIES; static u8 *DUST; static i32 many, asked, boxes, GW, GH;
/* (A fault laid in on purpose, for the check: 1 the hills' corners are never thrown anew, 2 a cluster is taken for another, 3 a quick sun's line lies before it, not behind.) */
#ifndef PLANT
#define PLANT 0
#endif
/* (-DCOUNT: how much there is to go through, for the bench: clusters met, kept after the dust, fours of suns, fours in the picture, listed before the dust, over one dot, lines.) */
#ifdef COUNT
static i32 C_[8];
#define TELL(n, v) C_[n] += (v)
#else
#define TELL(n, v)
#endif
#define RING 2600000
#define SLOTS 300000
#define GROUPS 32768
/* What is dealt once and kept (see DEALT ONCE AND KEPT). */
typedef struct { i32 per, m, low, high, first; f64 size; } Lay;
static u32 *R_, *SLOT, *SC; static Lay LAYS[8]; static f64 laidFor[8]; static u32 head, edge, oldEnd; static i32 ahead, groups, anew, heldFor, held; static i32 (*GROUP)[2];
static u32 top_, base_;
static u32 room(u32 bytes) { const u32 at = (top_ + 63) & ~63u; top_ = at + bytes; return at; }
static i32 grown(void) { const u32 have = __builtin_wasm_memory_size(0) * 65536u; return !(top_ > have && __builtin_wasm_memory_grow(0, (top_ - have + 65535) >> 16) == (u32)-1); }
__attribute__((export_name("open"))) i32 open_(void) {
  top_ = (u32)&__heap_base; const u32 p = room(256), d = room(320), k = room(32 * 64), i = room(64 * 16), l = room(ALL * 4), u = room(SIDE * SIDE), g = room(GRID * 16 + 64), t = room(GRID * 16 + 64), a = room(LIST * 4), b = room(LIST * 4), c = room(LIST * 4), e = room(LIST * 4), s = room(LIST * 4), r = room(LIST * 8), sc = room(LIST * 4), gr = room(GROUPS * 8), sl = room(SLOTS * 4), ri = room(RING * 4), su = room(LIST * 4), sv = room(LIST * 4); if (!grown()) return 0;
  P = (f32 *)p; D = (f64 *)d; KI = (f64 *)k; INKS = (f32 *)i; LIES = (u16 *)l; DUST = (u8 *)u; GL = (f32 *)g; UPTO = (f32 *)t; SX = (f32 *)a; SY = (f32 *)b; SD = (f32 *)c; SM = (f32 *)e; SI = (u32 *)s; ADR = (f64 *)r; SC = (u32 *)sc; GROUP = (i32(*)[2])gr; SLOT = (u32 *)sl; R_ = (u32 *)ri; SU = (f32 *)su; SV = (f32 *)sv; base_ = top_; return 1; }
__attribute__((export_name("window"))) i32 window_(i32 cells) { top_ = base_; const u32 a = room((u32)cells * 4 + 64), b = room((u32)cells * 8 + 64); if (!grown()) return 0; PIX = (u32 *)a; LIGHT = (short *)b; __builtin_memset(LIGHT, 0, (unsigned long)cells * 8 + 64); return 1; }
__attribute__((export_name("at"))) i32 at_(i32 w) { void *of[] = { P, D, KI, INKS, LIES, DUST, PIX, SX, SY, SD, SM, SI, ADR, GL, SU, SV }; return (i32)of[w]; }
__attribute__((export_name("begin"))) void begin(void) {
#ifdef COUNT
  for (i32 n = 0; n < 8; n += 1) C_[n] = 0;
#endif
  many = asked = boxes = groups = anew = 0; heldFor = -1; GW = 0; }
__attribute__((export_name("told"))) i32 told(i32 w) {
#ifdef COUNT
  if (w > 3) return w < 12 ? C_[w - 4] : 0;
#endif
  return w == 0 ? many : w == 1 ? asked : w == 2 ? boxes : anew; }

/* What is thrown once and kept (see KEPT): of the hills round the eye, and of a sun's own dice what does not hang on its box. */
typedef struct { i32 n, low, high; f64 wide, inY; u32 salt; i32 *tags; f32 *f; f64 *d; } Kept;
static i32 T1400[32 * 32], T460[64 * 64], T760[64 * 64], T250[64 * 64]; static f64 K1400[33 * 33 * 8], K460[65 * 65 * 20]; static f32 K760[65 * 65 * 18], K250[65 * 65 * 48];
static Kept CLOUD_A = { 32, -3, 8, 1400, 1, 0x51ed270bu, T1400, 0, K1400 }, CLOUD_B = { 64, -9, 20, 460, 1, 0x2c1b3c6du, T460, 0, K460 }, FOLD = { 64, -9, 18, 760, 2.2, 0x7a31c5e9u, T760, K760, 0 }, FINE = { 64, -23, 48, 250, 2.2, 0x3c6ef372u, T250, K250, 0 };
static u32 DICE[256][4] __attribute__((aligned(16))), WHEN[256], CORNERS[SIDE * SIDE]; static u8 THERE[SIDE * SIDE];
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
  for (i32 k = k0; k <= k1; k += 1) { u32 row[48]; i32 have = 0; const i32 sk = k & m; for (i32 i = i0; i <= i1; i += 1) { const i32 si = i & m, key = (i32)(((u32)i << 16) ^ ((u32)k & 0xffffu)); i32 *tag = q->tags + si * n + sk; if (*tag == key || (PLANT == 1 && *tag != 0x7fffffff)) continue; *tag = key;
    if (!have) { have = 1; const u32 in = mix((u32)k * 0xc2b2ae35u ^ s); for (i32 j = 0; j < H; j += 1) row[j] = mix((u32)(j + q->low) * 0x85ebca6bu ^ in); }
    for (i32 a = si; a <= n; a += n) for (i32 b = sk; b <= n; b += n) { const i32 at = (a * (n + 1) + b) * H; for (i32 j = 0; j < H; j += 1) { const f64 v = mix((u32)i * 0x9e3779b1u ^ row[j]) * PART; if (q->d) q->d[at + j] = v; else q->f[at + j] = (f32)v; } } } }
  return 1; }
static void forget(void);
/** A galaxy's tables are laid in: nothing that is kept is from another. */
__attribute__((export_name("galaxy"))) void galaxy(void) {
  /* (And of a sun's dice, what hangs on its place in the box alone.) */
  for (i32 s = 0; s < 256; s += 1) { const u32 b = (u32)s * 0x85ebca6bu; DICE[s][0] = mix(b ^ mix(1 * 0xc2b2ae35u ^ 7)); DICE[s][1] = mix(b ^ mix(2 * 0xc2b2ae35u ^ 11)); DICE[s][2] = mix(b ^ mix(3 * 0xc2b2ae35u ^ 13)); DICE[s][3] = mix(b ^ mix(4 * 0xc2b2ae35u ^ 17)); WHEN[s] = mix(b ^ mix(5 * 0xc2b2ae35u ^ 19)); }
  forget();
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
/** Of every square of the picture the most light that comes through anywhere in it, at each stop (the first: all): so a sun the dust hides is known by one look, and only the others are asked exactly. */
static f32 MOST_[GRID][8] __attribute__((aligned(16)));
static void mostOf(void) { for (i32 j = 0; j + 1 < GH; j += 1) for (i32 i = 0; i + 1 < GW; i += 1) { const f32 *p = UPTO + (j * GW + i) * 4, *q = p + GW * 4; f32 *m = MOST_[j * GW + i]; m[0] = 1; wasm_v128_store(m + 1, wasm_f32x4_pmax(wasm_f32x4_pmax(wasm_v128_load(p), wasm_v128_load(p + 4)), wasm_f32x4_pmax(wasm_v128_load(q), wasm_v128_load(q + 4)))); } }
static inline V mostThrough(V sx, V sy, V d) { static const f32 from[4][2] = { { 0, 1.0f / 1200 }, { 1200, 1.0f / 2300 }, { 3500, 1.0f / 5500 }, { 9000, 1.0f / 14000 } };
  const V eighth = F(0.125f), nil = F(0), i = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_pmin(F(GW - 1.001f), wasm_f32x4_pmax(nil, MUL(sx, eighth)))), j = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_pmin(F(GH - 1.001f), wasm_f32x4_pmax(nil, MUL(sy, eighth)))), k = wasm_i32x4_sub(I(0), wasm_i32x4_add(wasm_i32x4_add(wasm_f32x4_ge(d, F(1200)), wasm_f32x4_ge(d, F(3500))), wasm_f32x4_ge(d, F(9000)))), at = wasm_i32x4_add(wasm_i32x4_shl(wasm_i32x4_add(wasm_i32x4_mul(j, I(GW)), i), 3), k); const f32 *m = MOST_[0];
#define TWO(p0, p1) wasm_v128_load64_lane(p1, wasm_v128_load64_zero(p0), 1)
  const V a = TWO(m + wasm_i32x4_extract_lane(at, 0), m + wasm_i32x4_extract_lane(at, 1)), b = TWO(m + wasm_i32x4_extract_lane(at, 2), m + wasm_i32x4_extract_lane(at, 3)), e = TWO(from[wasm_i32x4_extract_lane(k, 0)], from[wasm_i32x4_extract_lane(k, 1)]), g = TWO(from[wasm_i32x4_extract_lane(k, 2)], from[wasm_i32x4_extract_lane(k, 3)]), lo = wasm_i32x4_shuffle(a, b, 0, 2, 4, 6), hi = wasm_i32x4_shuffle(a, b, 1, 3, 5, 7);
  return ADD(lo, MUL(SUB(hi, lo), wasm_f32x4_pmin(F(1), wasm_f32x4_pmax(nil, MUL(SUB(d, wasm_i32x4_shuffle(e, g, 0, 2, 4, 6)), wasm_i32x4_shuffle(e, g, 1, 3, 5, 7)))))); }
#define STRIDES 36
#define LINE 34
__attribute__((export_name("sky"))) void sky(i32 w, i32 h) {
  GW = (w + 7) / 8 + 1; GH = (h + 7) / 8 + 1; if (GW * GH > GRID) { GW = 0; return; } const u32 seed = (u32)D[15]; static const f32 stops[4] = { 1200, 3500, 9000, 1e9f };
  /* (The strides are the same on every line: where each has its middle, how long it is, whether it is near enough for the finest folds, and after which one a stop is reached.) */
  f32 mid[STRIDES], thick[STRIDES], close[STRIDES], s = 0, ds = 60; i32 upto[3] = { 0, 0, 0 }, stop = 0, fine = 0; for (i32 n = 0; n < LINE; n += 1) { mid[n] = s + ds * 0.5f; thick[n] = P[24] * ds * 0.001f; close[n] = s < 7000 ? 1 : 0; if (s < 7000) fine = n + 1; s += ds; while (stop < 3 && s >= stops[stop]) upto[stop++] = n; ds = least(900, ds * 1.2f); } for (i32 n = LINE; n < STRIDES; n += 1) { mid[n] = mid[LINE - 1]; thick[n] = close[n] = 0; }
  hold(&FOLD, D[0], D[2], mid[LINE - 1] + 1, seed); hold(&FINE, D[0], D[2], mid[fine - 1] + 1, seed); const V ex = F(D[0]), ey = F(D[1]), ez = F(D[2]), half = F(0.5f), one4 = F(1), edge = F(SIDE - 1), byte = I(255);
  for (i32 j = 0; j < GH; j += 1) for (i32 i = 0; i < GW; i += 1) { const f64 right = (i * 8 - w * 0.5) / D[12], up = (h * 0.5 - j * 8) / D[12], x = D[3] + D[6] * right + D[9] * up, y = D[4] + D[7] * right + D[10] * up, z = D[5] + D[8] * right + D[11] * up, one = 1 / __builtin_sqrt(x * x + y * y + z * z); const V vx = F(x * one), vy = F(y * one), vz = F(z * one), out = F(y > 0 ? 1 : -1);
    f32 through = 1, *t = UPTO + (j * GW + i) * 4; i32 next = 0;
    for (i32 n = 0; n < STRIDES; n += 4) { const V d = wasm_v128_load(mid + n), Y = ADD(ey, MUL(vy, d)); const V high = wasm_f32x4_gt(wasm_f32x4_abs(Y), F(2500)); if (wasm_i32x4_extract_lane(high, 0) && wasm_f32x4_extract_lane(MUL(Y, out), 0) > 0) break; f32 pass[4] __attribute__((aligned(16))) = { 1, 1, 1, 1 };
      if (!wasm_i32x4_all_true(high)) { const V X = ADD(ex, MUL(vx, d)), Z = ADD(ez, MUL(vz, d)), u = SUB(MUL(ADD(X, F(65536)), F(1.0f / SQUARE)), half), v = SUB(MUL(ADD(Z, F(65536)), F(1.0f / SQUARE)), half); V in = wasm_v128_andnot(wasm_v128_and(wasm_v128_and(wasm_f32x4_ge(u, F(0)), wasm_f32x4_ge(v, F(0))), wasm_v128_and(wasm_f32x4_lt(u, edge), wasm_f32x4_lt(v, edge))), high);
        if (wasm_v128_any_true(in)) { const V iu = wasm_v128_and(wasm_i32x4_trunc_sat_f32x4(u), in), iv = wasm_v128_and(wasm_i32x4_trunc_sat_f32x4(v), in), at = wasm_i32x4_add(wasm_i32x4_shl(iv, 8), iu); i32 here[4]; wasm_v128_store(here, at); u32 there = THERE[here[0]] | THERE[here[1]] << 8 | THERE[here[2]] << 16 | (u32)THERE[here[3]] << 24;
          if (there != 0x01010101u) { i32 is[4]; f32 xs[4], zs[4]; wasm_v128_store(xs, X); wasm_v128_store(zs, Z); for (i32 k = 0; k < 4; k += 1) { const i32 q = (there >> (k * 8)) & 255; is[k] = q == 1 ? -1 : q == 0 ? 0 : even(xs[k], zs[k]) > 0.002f ? -1 : 0; } in = wasm_v128_and(in, wasm_v128_load(is)); }
          if (wasm_v128_any_true(in)) { const V c = wasm_i32x4_make(CORNERS[here[0]], CORNERS[here[1]], CORNERS[here[2]], CORNERS[here[3]]), a = SUB(u, wasm_f32x4_floor(u)), b = SUB(v, wasm_f32x4_floor(v));
#define CORNER(n) wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(c, n), byte))
            const V top = ADD(MUL(CORNER(0), SUB(one4, a)), MUL(CORNER(8), a)), low = ADD(MUL(CORNER(16), SUB(one4, a)), MUL(CORNER(24), a)), g = MUL(ADD(MUL(top, SUB(one4, b)), MUL(low, b)), F(1.0f / 255)), y2 = MUL(Y, F(2.2f)), fold = four(&FOLD, X, y2, Z), fin = n < fine ? MIX4(half, four(&FINE, X, y2, Z), wasm_v128_load(close + n)) : half;
            const V k = wasm_f32x4_pmin(one4, wasm_f32x4_pmax(F(0), MUL(SUB(ADD(MUL(fold, F(0.66f)), MUL(fin, F(0.34f))), F(0.44f)), F(6)))), flat = MUL(Y, F(1.0f / 230)), q = ADD(one4, MUL(half, MUL(flat, flat))), dim = wasm_v128_and(in, wasm_f32x4_div(MUL(MUL(wasm_v128_load(thick + n), ADD(F(0.16f), g)), k), MUL(q, q)));
            wasm_v128_store(pass, wasm_f32x4_div(one4, ADD(one4, ADD(dim, MUL(half, MUL(dim, dim)))))); } } }
      for (i32 k = 0; k < 4; k += 1) { through *= pass[k]; while (next < 3 && upto[next] == n + k) t[next++] = through; }
      if (through < 0.01f) break; }
    for (; next < 4; next += 1) t[next] = through; }
  mostOf();
  }
static inline f32 throughTo(f32 sx, f32 sy, f32 d) { if (!GW) return 1; static const f32 stops[4] = { 0, 1200, 3500, 9000 }, per[4] = { 1.0f / 1200, 1.0f / 2300, 1.0f / 5500, 1.0f / 14000 }; const f32 u = least(most_(sx * 0.125f, 0), GW - 1.001f), v = least(most_(sy * 0.125f, 0), GH - 1.001f); const i32 i = (i32)u, j = (i32)v, k = (d >= 1200) + (d >= 3500) + (d >= 9000); const V a = F(u - i); const f32 *p = UPTO + (j * GW + i) * 4, *q = p + GW * 4;
  const V up = MIX4(wasm_v128_load(p), wasm_v128_load(p + 4), a), low = MIX4(wasm_v128_load(q), wasm_v128_load(q + 4), a); f32 at[5]; at[0] = 1; wasm_v128_store(at + 1, MIX4(up, low, F(v - j))); return at[k] + (at[k + 1] - at[k]) * cl((d - stops[k]) * per[k]); }

/*
 * DEALT ONCE AND KEPT. What a box holds of one life never changes, so it is dealt when it first comes in sight and kept: some boxes together (`per` a side, a CLUSTER), each of its suns as where it stands from the cluster's middle, which
 * part of its life's stretch it was born at, and its dice. A picture goes through the clusters in sight and only works out where their suns stand now. They are kept in a ring: the newest take the room of the oldest, and a cluster that was
 * let go is dealt again when it is next seen, the same suns. So nothing here hangs on how one came: it is only quicker where one has just been.
 */
/* (The ring: whole numbers; each cluster first says whose slot it is, how long it is, how many suns, and which cluster; `edge` is the first old one not yet let go.) */
static u32 *take(u32 words) {
  for (i32 turn = 0; turn < 2; turn += 1) { const u32 to = head + words; if (to > RING) { while (edge < oldEnd) { if (SLOT[R_[edge]] == edge + 1) SLOT[R_[edge]] = 0; edge += R_[edge + 1]; } oldEnd = head; head = edge = 0; continue; }
    while (edge < to && edge < oldEnd) { if (SLOT[R_[edge]] == edge + 1) SLOT[R_[edge]] = 0; edge += R_[edge + 1]; } u32 *p = R_ + head; head = to; return p; } return 0; }
static void forget(void) { for (i32 n = 0; n < SLOTS; n += 1) SLOT[n] = 0; for (i32 n = 0; n < 8; n += 1) laidFor[n] = 0; head = 0; edge = oldEnd = 0; }
/** One cluster's suns of life `e`, by the law. */
static const u32 *dealt(i32 k, i32 ca, i32 cb, i32 cc, i32 e, i32 slot, u32 seed, f64 far) {
  const f64 *q = KI + k * 8, box = q[0], each = q[1] * (1.0 / 65536) * bornOf(q, e), high = highOf(q, e); const Lay *L = LAYS + k; const i32 per = L->per, g = box <= 512 ? 0 : box == 1024 ? 1 : 2, side = SIDE >> g, clouds = box <= 512, swollen = swollenOf(q, e); const f64 square = SQUARE << g; const u16 *lies = LIES + (q[5] > 0.5 ? ALL : 0) + (g > 0 ? SIDE * SIDE : 0) + (g > 1 ? SIDE * SIDE / 4 : 0);
  const f64 reach = far + L->size * 1.8660254; if (heldFor != k) { heldFor = k; held = clouds && q[2] * 4.5 <= 4100 && hold(&CLOUD_A, D[0], D[2], reach, seed) && hold(&CLOUD_B, D[0], D[2], reach, seed); } const i32 near = held; const u32 life = mix(seed ^ (u32)(k + 1) * 0x9e3779b1u ^ (u32)(e + 1) * 0x27d4eb2fu);
  static u16 have[512]; static u32 owns[512]; u32 all = 0; i32 at = 0; anew += 1;
  for (i32 i = 0; i < per; i += 1) for (i32 l = 0; l < per; l += 1) { const i32 a = ca * per + i, c = cc * per + l; const f64 x = (a + 0.5) * box, z = (c + 0.5) * box; const i32 u = (i32)__builtin_floor((x + MIDDLE) / square), v = (i32)__builtin_floor((z + MIDDLE) / square); const u32 how = u < 0 || v < 0 || u >= side || v >= side ? 0 : lies[v * side + u];
    for (i32 j = 0; j < per; j += 1, at += 1) { have[at] = 0; const i32 b = cb * per + j; const f64 y = (b + 0.5) * box; if (!how || y > high * 4.5 || y < -high * 4.5) continue; const f64 mean = each * (how * (1.0 / 4096)) * upOf(y, high) * (!clouds ? 1 : near && y < 4500 && y > -4100 ? cloudKept(x, y, z) : cloudAt(seed, x, y, z)); const u32 own = num(a, b, c, life); i32 n = (i32)(mean + (own & 65535) * (1.0 / 65536)); if (n > 255) n = 255; have[at] = (u16)n; owns[at] = own; all += n; } }
  const u32 wide = (all + 3) & ~3u; u32 *p = take(24 + wide * 5); if (!p) return 0; p[0] = (u32)slot; p[1] = 24 + wide * 5; p[2] = wide; p[3] = (u32)ca; p[4] = (u32)cb; p[5] = (u32)cc; p[6] = (u32)e; p[7] = all; /* (Sorted into sixteenths by when they are born: of a life that has begun, and of the one before, a picture only goes through those that can be alive.) */
  u32 *from = p + 8, sixteenth[16]; for (i32 n = 0; n < 16; n += 1) from[n] = 0; for (i32 n = 0; n < per * per * per; n += 1) for (i32 s = 0; s < have[n]; s += 1) from[mix(owns[n] * 0x9e3779b1u ^ WHEN[s]) >> 28] += 1; u32 sum = 0; for (i32 n = 0; n < 16; n += 1) { const u32 v = from[n]; from[n] = sixteenth[n] = sum; sum += v; } SLOT[slot] = (u32)(p - R_) + 1;
  f32 *fx = (f32 *)(p + 24), *fy = fx + wide, *fz = fy + wide, *ft = fz + wide; u32 *fd = (u32 *)(ft + wide); const f64 mid = per * 0.5; at = 0;
  for (i32 i = 0; i < per; i += 1) for (i32 l = 0; l < per; l += 1) for (i32 j = 0; j < per; j += 1, at += 1) { const u32 own = owns[at], m = mix(own ^ 0x5bd1e995u), ow = own * 0x9e3779b1u; const i32 n = have[at];
    for (i32 s = 0; s < n; s += 1) { const u32 when = mix(ow ^ WHEN[s]), o = sixteenth[when >> 28]++; V t4 = wasm_v128_xor(I(ow), wasm_v128_load(DICE[s])); t4 = wasm_i32x4_mul(wasm_v128_xor(t4, wasm_u32x4_shr(t4, 16)), I(0x85ebca6bu)); t4 = wasm_i32x4_mul(wasm_v128_xor(t4, wasm_u32x4_shr(t4, 13)), I(0xc2b2ae35u)); t4 = wasm_v128_xor(t4, wasm_u32x4_shr(t4, 16)); /* (Its four dice in one throw: three for where it stands, one for its light and its ink.) */
      const u32 dice = (u32)wasm_i32x4_extract_lane(t4, 3); const V pv = wasm_f64x2_mul(wasm_f64x2_convert_low_u32x4(t4), wasm_f64x2_splat(PART)); f64 x = wasm_f64x2_extract_lane(pv, 0), y = wasm_f64x2_extract_lane(pv, 1), z = (u32)wasm_i32x4_extract_lane(t4, 2) * PART;
      if ((dice & 255) < 110) { const f64 r = x + x - 1, rr = y + y - 1, rrr = z + z - 1, in = 0.066 * (r * r + rr * rr + rrr * rrr); x = 0.2 + 0.6 * ((m & 1023) / 1024.0) + in * r; y = 0.2 + 0.6 * (((m >> 10) & 1023) / 1024.0) + in * rr; z = 0.2 + 0.6 * (((m >> 20) & 1023) / 1024.0) + in * rrr; }
      fx[o] = (f32)((i - mid + x) * box); fy[o] = (f32)((j - mid + y) * box); fz[o] = (f32)((l - mid + z) * box); ft[o] = (f32)(when * PART); fd[o] = (((dice >> 16) & 15) + ((i32)((dice >> 20) & 255) < swollen ? 16 : 0)) | (u32)at << 5 | ((dice >> 8) & 255) << 14 | (u32)s << 22; } }
  for (u32 o = all; o < wide; o += 1) { fx[o] = fy[o] = fz[o] = __builtin_nanf(""); ft[o] = 0; fd[o] = 0; } return p; }
/** How a kind's clusters are kept: so many of its boxes a side that they all have a slot of their own. */
static const Lay *laid(i32 k, f64 far) { Lay *L = LAYS + k; if (laidFor[k] == far) return L; forget(); i32 first = 0; static const i32 pers[7] = { 4, 2, 4, 2, 2, 2, 1 };
  for (i32 n = 0; n < 7; n += 1) { const f64 *q = KI + n * 8, out = D[14] * q[4] * 1.25 / P[27]; Lay *l = LAYS + n; i32 per = pers[n]; while ((out + per * q[0] * 0.8660254) * 2 / (per * q[0]) + 2 > 64 && per < 8) per *= 2; l->per = per; l->size = per * q[0]; const f64 asks = (out + l->size * 0.8660254) * 2 / l->size + 2; l->m = asks > 32 ? 64 : asks > 16 ? 32 : 16; const i32 tall = (i32)(TOP(q) / q[0]) + 1; l->low = -((tall + per - 1) / per); l->high = (tall - 1) / per - l->low + 1; l->first = first; first += l->m * l->m * l->high * 3; laidFor[n] = out; }
  return first <= SLOTS ? L : 0; }
static const u8 PACK[16][16] __attribute__((aligned(16))) = {
#define L0 0, 1, 2, 3
#define L1 4, 5, 6, 7
#define L2 8, 9, 10, 11
#define L3 12, 13, 14, 15
  { L0, L1, L2, L3 }, { L0, L1, L2, L3 }, { L1, L1, L2, L3 }, { L0, L1, L2, L3 }, { L2, L1, L2, L3 }, { L0, L2, L2, L3 }, { L1, L2, L2, L3 }, { L0, L1, L2, L3 }, { L3, L1, L2, L3 }, { L0, L3, L2, L3 }, { L1, L3, L2, L3 }, { L0, L1, L3, L3 }, { L2, L3, L2, L3 }, { L0, L2, L3, L3 }, { L1, L2, L3, L3 }, { L0, L1, L2, L3 } };

/*
 * A SUN'S LIGHT LIES ALONG THE WAY IT WENT SINCE THE LAST PICTURE, as on an open eye: under a dot it is a dot; over `L` dots the same light is spread, so each has an `L`th of it, and the quickest are too faint to show. (Single dots that
 * jump farther than the gap between them are boiling snow, no flight.) The way is the one the EYE came: a turn of the view lays no lines, and where the eye goes round a sun what stands still in the picture stays a dot (the shorter of two ways:
 * from where the eye was facing as now, and facing as then).
 * While the hand turns the view the eye is open for a part of the time only (P 28), and no line is longer than P 29 dots, each nearing that softly: long lines beside points were restless. (Flying straight on nothing of this.)
 */
/* ONE BRIGHTNESS: the clusters its suns can be seen from, those in the picture; of each the life that is now and the one before it. */
__attribute__((export_name("deal"))) void deal(i32 k, i32 w, i32 h) {
  const f64 *q = KI + k * 8, lasts = q[3], most = D[14] * q[4] * 1.25 / P[27], now = D[13]; const Lay *L = laid(k, most); if (!L) return;
  /* (While the crowd only comes in, all its light is a share of what it will be: as far off as any can show now, and no farther. So it is dealt little by little.) */
  const f64 part0 = __builtin_sqrt(P[13] < 1 ? P[13] : 1), far = most * part0 * __builtin_sqrt(part0); const u32 seed = (u32)D[15]; const i32 m = L->m - 1, e1 = (i32)__builtin_floor(now / lasts), before = many;
  const f64 size = L->size, round = size * 0.8660254, tx = (w * 0.5 + 8) / D[12], ty = (h * 0.5 + 8) / D[12], nx = __builtin_sqrt(1 + tx * tx), ny = __builtin_sqrt(1 + ty * ty), reach = (far + round) * (far + round); const i32 a0 = (i32)__builtin_floor((D[0] - far) / size), a1 = (i32)__builtin_floor((D[0] + far) / size), c0 = (i32)__builtin_floor((D[2] - far) / size), c1 = (i32)__builtin_floor((D[2] + far) / size), edgeOf = (i32)(MIDDLE / size) + 1;
  const f64 gone = now / lasts - e1; const i32 soon = gone > 0.4, part = (i32)(gone * 16); ahead = 4; const V fw[3] = { F(D[3]), F(D[4]), F(D[5]) }, rt[3] = { F(D[6]), F(D[7]), F(D[8]) }, upw[3] = { F(D[9]), F(D[10]), F(D[11]) }, TX = F(tx), TY = F(ty), S = F(D[14] * q[4]), FOC = F(D[12]), HW = F(w * 0.5), HH = F(h * 0.5), one = F(1), SHARE = F(P[13]), FADE = F(1 / (0.07 * lasts)), LASTS = F(lasts), NEAR = F(1 / D[16]), DIM = F((P[19] + 0.02f) * 0.9999f), LEAST2 = F(P[27] * P[27] * 0.9998f);
  f64 tops[3], top = 0; for (i32 n = 0; n < 3; n += 1) { tops[n] = highOf(q, e1 - 1 + n) * 4.5 + size * 0.5; if (tops[n] > top) top = tops[n]; }
  const i32 moves = D[20] > 1.5 ? 2 : D[20] > 0.5; const V GF = F(D[17] * D[3] + D[18] * D[4] + D[19] * D[5]), GR = F(D[17] * D[6] + D[18] * D[7] + D[19] * D[8]), GU = F(D[17] * D[9] + D[18] * D[10] + D[19] * D[11]), FOC0 = F(D[30]), close = F(0.01f); const i32 looks = P[35] > 0 || P[36] < 1; V T0[9]; for (i32 n = 0; n < 9; n += 1) T0[n] = F(D[21 + n]);
  for (i32 a = a0 < -edgeOf ? -edgeOf : a0; a <= a1 && a <= edgeOf; a += 1) { const f64 dx = (a + 0.5) * size - D[0]; for (i32 c = c0 < -edgeOf ? -edgeOf : c0; c <= c1 && c <= edgeOf; c += 1) { const f64 dz = (c + 0.5) * size - D[2], flat = dx * dx + dz * dz; if (flat > reach) continue;
    for (i32 bb = 0; bb < L->high; bb += 1) { const i32 b = bb + L->low; const f64 up0 = (b + 0.5) * size, over = up0 < 0 ? -up0 : up0, dy = up0 - D[1]; if (over > top) continue; if (flat + dy * dy > reach) continue; const f64 front = dx * D[3] + dy * D[4] + dz * D[5]; if (front < -round) continue; const f64 r = dx * D[6] + dy * D[7] + dz * D[8], u = dx * D[9] + dy * D[10] + dz * D[11]; if ((r < 0 ? -r : r) - front * tx > round * nx || (u < 0 ? -u : u) - front * ty > round * ny) continue;
      TELL(0, 1); TELL(1, 1); const i32 slots = L->first + (((a & m) * L->m + (c & m)) * L->high + bb) * 3; const V of = F(front), or = F(r), ou = F(u);
      for (i32 life = 0; life < 3; life += 1) { const i32 e = e1 - 1 + life; if (e < 0 || over > tops[life]) continue; if (life == 2 && (!soon || ahead <= 0)) continue; const i32 slot = slots + e % 3; const u32 *p = SLOT[slot] ? R_ + SLOT[slot] - 1 : 0; const i32 is = PLANT == 2 ? p != 0 : p && (i32)p[3] == a && (i32)p[4] == b && (i32)p[5] == c && (i32)p[6] == e;
        /* (The life to come is dealt a few clusters a picture, so that they aren't all asked for at once when it begins.) */
        if (life == 2) { if (!is) { ahead -= 1; dealt(k, a, b, c, e, slot, seed, far); } continue; }
        if (!is) p = dealt(k, a, b, c, e, slot, seed, far); if (!p) continue; const i32 wide = (i32)p[2]; if (!wide) continue; boxes += 1; asked += (i32)p[7]; const f32 *fx = (const f32 *)(p + 24), *fy = fx + wide, *fz = fy + wide, *ft = fz + wide, *fd = ft + wide; const V since0 = F(e * lasts - now); const i32 first = many; if (many + wide + 4 > LIST || groups >= GROUPS) continue; const V mine = I(groups);
        const i32 n0 = life ? 0 : (i32)p[8 + part] & ~3, n1 = life && part < 15 ? (i32)p[9 + part] : wide; TELL(2, (n1 - n0 + 3) / 4); for (i32 n = n0; n < n1; n += 4) { const V X = wasm_v128_load(fx + n), Y = wasm_v128_load(fy + n), Z = wasm_v128_load(fz + n), depth = ADD(ADD(ADD(MUL(X, fw[0]), MUL(Y, fw[1])), MUL(Z, fw[2])), of), R = ADD(ADD(ADD(MUL(X, rt[0]), MUL(Y, rt[1])), MUL(Z, rt[2])), or), U = ADD(ADD(ADD(MUL(X, upw[0]), MUL(Y, upw[1])), MUL(Z, upw[2])), ou), d2 = ADD(ADD(MUL(depth, depth), MUL(R, R)), MUL(U, U));
          /* (In the picture, and near enough for its own light: asked first, for most are not.) */
          const V dice = wasm_v128_load(fd + n), own = MUL(S, ADD(F(0.8f), MUL(wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(dice, 14), I(255))), F(0.45f / 256)))), seen = wasm_v128_and(wasm_v128_and(wasm_f32x4_gt(depth, close), wasm_f32x4_ge(MUL(own, own), MUL(d2, LEAST2))), wasm_v128_and(wasm_f32x4_le(wasm_f32x4_abs(R), MUL(depth, TX)), wasm_f32x4_le(wasm_f32x4_abs(U), MUL(depth, TY)))); if (!wasm_v128_any_true(seen)) continue; TELL(3, 1);
          const V since = SUB(F(0), ADD(since0, MUL(wasm_v128_load(ft + n), LASTS))), up = wasm_f32x4_pmin(since, SUB(LASTS, since)); V on = wasm_v128_and(seen, wasm_f32x4_gt(up, F(0))); if (!wasm_v128_any_true(on)) continue;
          const V d = wasm_f32x4_sqrt(d2), bare = wasm_f32x4_div(own, d), l = MUL(MUL(MUL(MUL(bare, wasm_f32x4_sqrt(wasm_f32x4_sqrt(bare))), wasm_f32x4_pmin(one, MUL(up, FADE))), SHARE), wasm_f32x4_pmin(one, MUL(d, NEAR))); on = wasm_v128_and(on, wasm_f32x4_ge(l, DIM)); if (!wasm_v128_any_true(on)) continue;
          const V by = wasm_f32x4_div(FOC, depth), ax = ADD(HW, MUL(R, by)), ay = SUB(HH, MUL(U, by)); V du = F(0), dv = du, ls = l, dull = one, l2 = l; if (looks) { /* (ONE SUN TO READ: round what the eye looks at the crowd is softer, and by a sun it is all of it.) */ const V ox = SUB(ax, F(P[32])), oy = SUB(ay, F(P[33])), q2 = MUL(ADD(MUL(ox, ox), MUL(oy, oy)), F(P[34])); l2 = MUL(MUL(l, F(P[36])), SUB(one, wasm_f32x4_div(F(P[35]), ADD(one, MUL(q2, q2))))); ls = l2; on = wasm_v128_and(on, wasm_f32x4_ge(ls, DIM)); if (!wasm_v128_any_true(on)) continue; } if (GW) { ls = MUL(MUL(l2, mostThrough(ax, ay, d)), F(1.0005f)); on = wasm_v128_and(on, wasm_f32x4_ge(ls, DIM)); if (!wasm_v128_any_true(on)) continue; }
          if (moves) { const V z0 = ADD(depth, GF), r0 = ADD(R, GR), u0 = ADD(U, GU), by0 = wasm_f32x4_div(FOC, z0); du = SUB(MUL(R, by), MUL(r0, by0)); dv = SUB(MUL(u0, by0), MUL(U, by)); V len = wasm_f32x4_sqrt(ADD(MUL(du, du), MUL(dv, dv)));
            if (moves > 1) { const V z1 = ADD(ADD(MUL(z0, T0[0]), MUL(r0, T0[1])), MUL(u0, T0[2])), r1 = ADD(ADD(MUL(z0, T0[3]), MUL(r0, T0[4])), MUL(u0, T0[5])), u1 = ADD(ADD(MUL(z0, T0[6]), MUL(r0, T0[7])), MUL(u0, T0[8])), by1 = wasm_f32x4_div(FOC0, z1), a = SUB(MUL(R, by), MUL(r1, by1)), b = SUB(MUL(u1, by1), MUL(U, by)), way = wasm_f32x4_sqrt(ADD(MUL(a, a), MUL(b, b))), ahead1 = wasm_f32x4_gt(z1, close), part = wasm_v128_bitselect(wasm_f32x4_pmin(one, wasm_f32x4_div(way, wasm_f32x4_pmax(F(1e-6f), len))), one, ahead1);
              /* (And by its way ACROSS THE PICTURE, which the turn makes, a dot is softer, or the brightest flash from place to place. When the turn ends that goes little by little: D 32.) */ const V lost = MUL(F(D[31] * P[30]), SUB(one, wasm_f32x4_div(one, wasm_f32x4_sqrt(wasm_f32x4_pmax(wasm_f32x4_pmax(one, F(D[32])), MUL(F(D[33]), way)))))); const V shows = wasm_f32x4_pmax(F(0), SUB(ls, DIM)), by3 = SUB(one, MUL(lost, wasm_f32x4_div(shows, ADD(shows, F(P[31]))))); dull = wasm_v128_bitselect(wasm_f32x4_div(ADD(DIM, MUL(shows, by3)), wasm_f32x4_pmax(DIM, ls)), one, ahead1); const V open = MUL(MUL(len, part), F(P[28] * D[33])), over = MUL(open, F(1 / P[29])), soft = wasm_f32x4_div(F(P[28] * D[33]), wasm_f32x4_sqrt(ADD(one, MUL(over, over)))), by2 = MUL(part, ADD(one, MUL(SUB(soft, one), F(D[31])))); du = MUL(du, by2); dv = MUL(dv, by2); len = MUL(len, by2); }
            /* (One the eye has passed since, or too quick to show whatever lies before it: gone.) */
            on = wasm_v128_and(on, wasm_v128_and(wasm_f32x4_gt(z0, close), wasm_f32x4_ge(MUL(ls, dull), MUL(DIM, wasm_f32x4_pmax(one, len))))); }
          const u32 bits = wasm_i32x4_bitmask(on); if (!bits) continue; const V pack = wasm_v128_load(PACK[bits]);
#define PUT(to, v) wasm_v128_store(to + many, wasm_i8x16_swizzle(v, pack));
          PUT(SX, ax) PUT(SY, ay) PUT(SD, d) PUT(SM, MUL(l2, dull)) PUT(SI, dice) if (moves) { PUT(SU, du) PUT(SV, dv) } wasm_v128_store(SC + many, mine); many += __builtin_popcount(bits); }
        if (many > first) { GROUP[groups][0] = (i32)((u32)a << 16 | ((u32)c & 0xffffu)); GROUP[groups][1] = (i32)((u32)k << 24 | (u32)(b & 255) << 8 | (u32)e << 16); groups += 1; } } } } }
  /* (And the dust before each.) */
  TELL(4, many - before); i32 to = before; for (i32 n = before; n < many; n += 1) { f32 l = SM[n] * throughTo(SX[n], SY[n], SD[n]) - P[19]; if (l < 0.02f) continue; if (l > 30) l = 30;
    if (moves) { const f32 x = SU[n], y = SV[n], q = x * x + y * y; if (q > 1) { l = (l + P[19]) / rootOf(q) - P[19]; if (l < 0.02f) continue; } SU[to] = PLANT == 3 ? -x : x; SV[to] = PLANT == 3 ? -y : y; } else SU[to] = SV[to] = 0;
    SX[to] = SX[n]; SY[to] = SY[n]; SD[to] = SD[n]; SM[to] = l; SI[to] = SI[n]; SC[to] = SC[n]; to += 1; } many = to; }
/** The addresses of what was listed (asked for only by a click, and by the checks). */
__attribute__((export_name("named"))) void named(void) { for (i32 n = 0; n < many; n += 1) { const i32 *g = GROUP[SC[n]]; const i32 k = g[1] >> 24, e = (g[1] >> 16) & 255, per = LAYS[k].per, at = (SI[n] >> 5) & 511, a = (g[0] >> 16) * per + at / (per * per), c = (i32)(short)(g[0] & 0xffff) * per + at / per % per, b = (i32)(signed char)((g[1] >> 8) & 255) * per + at % per, s = (SI[n] >> 22) & 255; ADR[n] = ((((k * 4096.0 + (a + 2048)) * 512 + (b + 256)) * 4096 + (c + 2048)) * 64 + e) * 256 + s; } }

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

/** One sun's light, `m`, at one place of the picture. */
static inline void sunAt(i32 w, i32 h, i32 which, f32 m, f32 sx, f32 sy) {
    const f32 X = floorOf(sx), Y = floorOf(sy); const i32 x = (i32)X, y = (i32)Y; V ink = wasm_v128_load(INKS + which * 4);
    /* (A faint one is ONE dot, whole, in its own colour and the deeper the fainter it is: shared between four it was a grey smudge. Near a full dot it begins to share, so that the bright ones glide.) */
    if (m <= 1) { const f32 t = cl((m - 0.75f) * 4), hard = P[21] / most_(0.002f, t), a = cl((sx - X - 0.5f) * hard + 0.5f), b = cl((sy - Y - 0.5f) * hard + 0.5f); ink = ADD(MUL(ink, F(m)), MUL(wasm_v128_load(INKS + (which + 32) * 4), F(1 - m))); const V c = twice(MUL(ink, F(m)));
      if (x >= 0 && y >= 0 && x + 1 < w && y + 1 < h) { short *p = LIGHT + (y * w + x) * 4; if (b < 1) two(p, c, parts((1 - a) * (1 - b), a * (1 - b))); if (b > 0) two(p + w * 4, c, parts((1 - a) * b, a * b)); return; }
      const f32 e[4] = { (1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b }; for (i32 k = 0; k < 4; k += 1) { const i32 u = x + (k & 1), v = y + (k >> 1); if (u < 0 || v < 0 || u >= w || v >= h) continue; one_(LIGHT + (v * w + u) * 4, c, e[k]); } return; }
    /* Brighter than a dot can be: it spills over, the more there is the wider, a little farther along two lines; its middle goes toward white. */
    const f32 r = rootOf(m), far = least(P[18], 1.05f * r * (1 + 0.03f * (r - 1) / (1 + 0.12f * r))), rc = least(3.2f, most_(0.5f, 0.26f * far)), white = 0.5f * easy(2.5f, 9, m), ifar = 1 / far, far2 = far * far; const V core = ADD(MUL(ink, F(1 - white)), F(255 * white));
    const f32 R = most_(far, 1); i32 x0 = (i32)__builtin_ceilf(sx - R), x1 = (i32)floorOf(sx + R), y0 = (i32)__builtin_ceilf(sy - R), y1 = (i32)floorOf(sy + R); if (x0 < 0) x0 = 0; if (x1 >= w) x1 = w - 1; if (y0 < 0) y0 = 0; if (y1 >= h) y1 = h - 1;
    /* (Four dots of a row at once; one that gets nothing of it is as it was.) */
    const V SXX = F(sx), ONE = F(1), NIL = F(0), FAR2 = F(far2), END = F(x1); const i32 point = rc <= 0.5f;
#define CLAMP(v) wasm_f32x4_pmin(ONE, wasm_f32x4_pmax(NIL, v))
#define SHARE4(n) wasm_i32x4_trunc_sat_f32x4(MUL(ADD(MUL(core, wasm_i32x4_shuffle(cw, cw, n, n, n, n)), MUL(ink, wasm_i32x4_shuffle(hw, hw, n, n, n, n))), F(127)))
    for (i32 v = y0; v <= y1; v += 1) { const f32 dy = v - sy, ady = dy < 0 ? -dy : dy; const V DY2 = F(dy * dy), LY = F(cl(1 - ady)), beside = ady < 1 ? wasm_i32x4_const_splat(-1) : NIL; short *to = LIGHT + (v * w + x0) * 4;
      for (i32 u = x0; u <= x1; u += 4, to += 16) { const V U = wasm_f32x4_make(u, u + 1, u + 2, u + 3), dx = SUB(U, SXX), adx = wasm_f32x4_abs(dx), d2 = ADD(MUL(dx, dx), DY2), inside = wasm_f32x4_lt(d2, FAR2), on = wasm_v128_and(wasm_f32x4_le(U, END), wasm_v128_or(inside, wasm_v128_and(beside, wasm_f32x4_lt(adx, ONE)))); if (!wasm_v128_any_true(on)) continue;
        const V q = wasm_f32x4_sqrt(d2), LX = CLAMP(SUB(ONE, adx)), t = SUB(ONE, MUL(q, F(ifar))), l = MUL(MUL(t, t), ADD(F(0.68f), MUL(F(0.77f), wasm_f32x4_pmax(LX, LY)))); V cw = point ? MUL(LX, LY) : CLAMP(SUB(F(rc + 0.5f), q)), hw = wasm_v128_and(wasm_f32x4_lt(q, F(far)), MUL(MUL(MUL(CLAMP(MUL(SUB(l, F(0.05f)), F(3.1f))), wasm_f32x4_pmin(ONE, ADD(l, F(0.12f)))), SUB(ONE, cw)), F(0.93f)));
        const V much = wasm_v128_and(on, wasm_f32x4_ge(ADD(cw, hw), F(0.004f))); if (!wasm_v128_any_true(much)) continue; cw = wasm_v128_and(cw, much); hw = wasm_v128_and(hw, much); const V whole = wasm_i16x8_const_splat(32767); two(to, wasm_i16x8_narrow_i32x4(SHARE4(0), SHARE4(1)), whole); two(to + 8, wasm_i16x8_narrow_i32x4(SHARE4(2), SHARE4(3)), whole); } } }
__attribute__((export_name("lay"))) void lay(i32 w, i32 h) {
  const i32 cells = w * h;
  for (i32 n = 0; n < many; n += 1) { const f32 m = SM[n], sx = SX[n] - 0.5f, sy = SY[n] - 0.5f, dx = SU[n], dy = SV[n], q = dx * dx + dy * dy; const i32 which = SI[n] & 31; TELL(5, m > 1); TELL(6, q > 1); if (q <= 1) { sunAt(w, h, which, m, sx, sy); continue; }
    /* (A quick one: a place a dot, from where it was to where it is.) */
    const i32 steps = (i32)__builtin_ceilf(rootOf(q)); const f32 one = 1.0f / steps; for (i32 k = 0; k < steps; k += 1) { const f32 back = 1 - (k + 0.5f) * one; sunAt(w, h, which, m, sx - dx * back, sy - dy * back); } }
  if (P[37] > 0) sunAt(w, h, (i32)P[38], P[37] > 30 ? 30 : P[37], P[32] - 0.5f, P[33] - 0.5f);
  /* The brighter of the two in every dot and colour. (Nothing is there yet where a dot is 0: the page's own colour. What is read is cleared for the next picture.) */
  const V ground = I(*(u32 *)(P + 16)), full = I(0xff000000), none = I(0);
  for (i32 i = 0; i < cells; i += 4) { const V a = wasm_v128_load(LIGHT + i * 4), b = wasm_v128_load(LIGHT + i * 4 + 8); if (!wasm_v128_any_true(wasm_v128_or(a, b))) continue; wasm_v128_store(LIGHT + i * 4, none); wasm_v128_store(LIGHT + i * 4 + 8, none); const V s = wasm_u8x16_narrow_i16x8(MULQ(a, wasm_i16x8_const_splat(258)), MULQ(b, wasm_i16x8_const_splat(258))), p = wasm_v128_load(PIX + i), was = wasm_v128_bitselect(ground, p, wasm_i32x4_eq(p, none)), out = wasm_v128_or(wasm_u8x16_max(was, s), full), /* (Light no brighter than the page lays nothing: an empty dot stays empty.) */ lit = wasm_v128_andnot(wasm_i32x4_ne(s, none), wasm_v128_and(wasm_i32x4_eq(p, none), wasm_i32x4_eq(out, wasm_v128_or(ground, full)))); wasm_v128_store(PIX + i, wasm_v128_bitselect(out, p, lit)); } }
