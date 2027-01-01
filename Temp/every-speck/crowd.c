/*
 * EVERY SPECK A SUN (cyclical/suns-by-address.ts), the same law as sums for WebAssembly. Made into cyclical/suns-by-address-kernel.ts by Temp/every-speck/build.sh.
 * `deal` goes through the boxes of one brightness that the eye can see into and lists their suns: where between the dots, how far off, how bright, which ink, and each one's address. `sky` is the light of all those too faint to be told
 * apart, along every line of sight, behind the dust before it; `lay` puts both down. The dice, the boxes and the places are the law's own, sum for sum, in the same long numbers: the check holds the two together.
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
/* P: 13 how much of it, 16 the page's ground (whole), 18 widest spill, 19 faintest, 21 crisp, 22 and 23 the glow's old and young light, 24 how thick the dust, 25 the most a glow is, 26 how faint a glow is none, 27 the least light (before it is sharpened) that shows. */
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

static inline u32 mix(u32 h) { h ^= h >> 16; h *= 0x85ebca6bu; h ^= h >> 13; h *= 0xc2b2ae35u; return h ^ (h >> 16); }
static inline u32 num(i32 a, i32 b, i32 c, u32 s) { return mix((u32)a * 0x9e3779b1u ^ mix((u32)b * 0x85ebca6bu ^ mix((u32)c * 0xc2b2ae35u ^ s))); }
#define PART (1.0 / 4294967296.0)
static inline f64 hills(f64 x, f64 y, f64 z, f64 wide, u32 s) {
  const f64 X = __builtin_floor(x / wide), Y = __builtin_floor(y / wide), Z = __builtin_floor(z / wide), u = x / wide - X, v = y / wide - Y, w = z / wide - Z, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w); const i32 i = (i32)X, j = (i32)Y, k = (i32)Z; f64 g[4];
  for (i32 n = 0; n < 4; n += 1) { const f64 p = num(i, j + (n & 1), k + (n >> 1), s) * PART, q = num(i + 1, j + (n & 1), k + (n >> 1), s) * PART; g[n] = p + (q - p) * a; } const f64 lo = g[0] + (g[1] - g[0]) * b, hi = g[2] + (g[3] - g[2]) * b; return lo + (hi - lo) * c; }
static f64 cloudAt(u32 seed, f64 x, f64 y, f64 z) { const f64 s = hills(x, y, z, 1400, seed ^ 0x51ed270bu) * 0.56 + hills(x, y, z, 460, seed ^ 0x2c1b3c6du) * 0.44, t = s < 0.3 ? 0 : s > 0.78 ? 1 : (s - 0.3) / 0.48; return 0.25 + 4.8 * t * t * t; }
static inline f64 upOf(f64 up, f64 high) { const f64 v = up / high, q = 1 / (1 + 0.5 * v * v); return q * q; }
static inline f32 floorOf(f32 v) { return __builtin_floorf(v); }
static inline f32 rootOf(f32 v) { return __builtin_sqrtf(v); }
static inline f32 least(f32 a, f32 b) { return a < b ? a : b; }
static inline f32 most_(f32 a, f32 b) { return a > b ? a : b; }
static inline f32 cl(f32 v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
static inline f32 easy(f32 a, f32 b, f32 x) { const f32 t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }

/* WHAT LIES BEFORE THEM. The picture in squares of 8 dots; from each corner one line of sight, in strides that grow: the light of the many too faint to be told apart, each stride's behind the dust of those before it. `UPTO`: how much comes
   through from 1,200, 3,500, 9,000 light-years and from the end: the single suns are dimmed by it too. */
static inline f32 even(f32 x, f32 z, i32 what) { const f32 u = (x + 65536) / SQUARE - 0.5f, v = (z + 65536) / SQUARE - 0.5f; if (u < 0 || v < 0 || u >= SIDE - 1 || v >= SIDE - 1) return 0; const i32 i = (i32)u, j = (i32)v, at = j * SIDE + i; const f32 a = u - i, b = v - j;
  if (what == 2) { const u8 *p = DUST + at; return ((p[0] * (1 - a) + p[1] * a) * (1 - b) + (p[SIDE] * (1 - a) + p[SIDE + 1] * a) * b) / 255; } const u16 *p = LIES + what * ALL + at; return ((p[0] * (1 - a) + p[1] * a) * (1 - b) + (p[SIDE] * (1 - a) + p[SIDE + 1] * a) * b) / 4096; }
__attribute__((export_name("sky"))) void sky(i32 w, i32 h) {
  GW = (w + 7) / 8 + 1; GH = (h + 7) / 8 + 1; if (GW * GH > GRID) { GW = 0; return; } const u32 seed = (u32)D[15]; static const f32 stops[4] = { 1200, 3500, 9000, 1e9f };
  for (i32 j = 0; j < GH; j += 1) for (i32 i = 0; i < GW; i += 1) { const f64 right = (i * 8 - w * 0.5) / D[12], up = (h * 0.5 - j * 8) / D[12]; f64 x = D[3] + D[6] * right + D[9] * up, y = D[4] + D[7] * right + D[10] * up, z = D[5] + D[8] * right + D[11] * up; const f64 one = 1 / __builtin_sqrt(x * x + y * y + z * z); x *= one; y *= one; z *= one;
    f32 through = 1, old = 0, yng = 0, s = 0, ds = 60; i32 stop = 0; f32 *t = UPTO + (j * GW + i) * 4; for (i32 n = 0; n < 34; n += 1) { const f64 d = s + ds * 0.5; const f64 X = D[0] + x * d, Y = D[1] + y * d, Z = D[2] + z * d; if ((Y > 5000 && y > 0) || (Y < -5000 && y < 0)) break; const f32 a = even((f32)X, (f32)Z, 0);
      if (a > 0.002f) { const f32 b = even((f32)X, (f32)Z, 1), g = even((f32)X, (f32)Z, 2), hill = (f32)hills(X, Y, Z, 1400, seed ^ 0x51ed270bu), c = cl((hill - 0.2f) * 1.6f), fold = (f32)hills(X, Y * 2.2, Z, 760, seed ^ 0x7a31c5e9u), fine = s < 7000 ? (f32)hills(X, Y * 2.2, Z, 250, seed ^ 0x3c6ef372u) : 0.5f, k = cl((fold * 0.66f + fine * 0.34f - 0.44f) * 6);
        const f32 dim = P[24] * (0.16f + g) * k * (f32)upOf(Y, 230) * ds * 0.001f, pass = 1 / (1 + dim + 0.5f * dim * dim), lit = through * (0.5f + 0.5f * pass) * ds * 0.001f; old += lit * a * (0.25f + 1.2f * c) * (f32)upOf(Y, 900); yng += lit * b * 2.4f * c * c * (f32)upOf(Y, 280); through *= pass; }
      s += ds; while (stop < 3 && s >= stops[stop]) { t[stop] = through; stop += 1; } ds = least(900, ds * 1.2f); }
    for (; stop < 4; stop += 1) t[stop] = through; const V c = ADD(MUL(wasm_v128_load(INKS + 60 * 4), F(old * P[22] * P[13])), MUL(wasm_v128_load(INKS + 61 * 4), F(yng * P[23] * P[13]))); const f32 most = most_(wasm_f32x4_extract_lane(c, 0), most_(wasm_f32x4_extract_lane(c, 1), wasm_f32x4_extract_lane(c, 2))); /* (So faint a light is none to an eye: the sky between stays as dark as the page.) */ const f32 left = most > P[26] ? (most - P[26]) / most : 0; wasm_v128_store(GL + (j * GW + i) * 4, MUL(c, F(left / (1 + most / P[25])))); } }
static f32 throughTo(f32 sx, f32 sy, f32 d) { if (!GW) return 1; static const f32 stops[5] = { 0, 1200, 3500, 9000, 23000 }; f32 u = sx * 0.125f, v = sy * 0.125f; u = u < 0 ? 0 : u > GW - 1.001f ? GW - 1.001f : u; v = v < 0 ? 0 : v > GH - 1.001f ? GH - 1.001f : v; const i32 i = (i32)u, j = (i32)v, k = d < 1200 ? 0 : d < 3500 ? 1 : d < 9000 ? 2 : 3; const f32 a = u - i, b = v - j, *p = UPTO + (j * GW + i) * 4, *q = p + GW * 4;
#define MEAN(n) ((p[n] * (1 - a) + p[4 + n] * a) * (1 - b) + (q[n] * (1 - a) + q[4 + n] * a) * b)
  const f32 lo = k ? MEAN(k - 1) : 1, hi = MEAN(k); return lo + (hi - lo) * cl((d - stops[k]) / (stops[k + 1] - stops[k])); }

/* ONE BRIGHTNESS: the boxes its suns can be seen from, those in the picture; of each the life that is now and the one before it. */
__attribute__((export_name("deal"))) void deal(i32 k, i32 w, i32 h) {
  const f64 *q = KI + k * 8, box = q[0], each = q[1] * (1.0 / 65536), high = q[2], lasts = q[3], faint = P[19], far = D[14] * q[4] * 1.25 / P[27], round = box * 0.8660254, tx = (w * 0.5 + 8) / D[12], ty = (h * 0.5 + 8) / D[12], nx = __builtin_sqrt(1 + tx * tx), ny = __builtin_sqrt(1 + ty * ty), fades = 0.07 * lasts, now = D[13]; const u32 seed = (u32)D[15], young = q[5] > 0.5;
  const i32 a0 = (i32)__builtin_floor((D[0] - far) / box), a1 = (i32)__builtin_floor((D[0] + far) / box), c0 = (i32)__builtin_floor((D[2] - far) / box), c1 = (i32)__builtin_floor((D[2] + far) / box); i32 b0 = (i32)__builtin_floor((D[1] - far) / box), b1 = (i32)__builtin_floor((D[1] + far) / box); const i32 tall = (i32)(high * 4.5 / box) + 1; if (b0 < -tall) b0 = -tall; if (b1 > tall - 1) b1 = tall - 1;
  const i32 g = box <= 512 ? 0 : box == 1024 ? 1 : 2, side = SIDE >> g; const f64 square = SQUARE << g; const u16 *lies = LIES + (young ? ALL : 0) + (g > 0 ? SIDE * SIDE : 0) + (g > 1 ? SIDE * SIDE / 4 : 0); const i32 e1 = (i32)__builtin_floor(now / lasts), swollen = (i32)q[6];
  for (i32 a = a0; a <= a1; a += 1) { const f64 x = (a + 0.5) * box; const i32 i = (i32)__builtin_floor((x + MIDDLE) / square); if (i < 0 || i >= side) continue; for (i32 c = c0; c <= c1; c += 1) { const f64 z = (c + 0.5) * box; const i32 j = (i32)__builtin_floor((z + MIDDLE) / square); if (j < 0 || j >= side) continue; const u32 how = lies[j * side + i]; if (!how) continue;
    const f64 dx = x - D[0], dz = z - D[2], flat = dx * dx + dz * dz, reach = (far + round) * (far + round); if (flat > reach) continue;
    for (i32 b = b0; b <= b1; b += 1) { const f64 y = (b + 0.5) * box, dy = y - D[1]; if (y > high * 4.5 || y < -high * 4.5) continue; if (flat + dy * dy > reach) continue; const f64 ahead = dx * D[3] + dy * D[4] + dz * D[5]; if (ahead < -round) continue; const f64 r = dx * D[6] + dy * D[7] + dz * D[8], u = dx * D[9] + dy * D[10] + dz * D[11]; if ((r < 0 ? -r : r) - ahead * tx > round * nx || (u < 0 ? -u : u) - ahead * ty > round * ny) continue;
      boxes += 1; const f64 all = each * (how * (1.0 / 4096)) * upOf(y, high) * (box <= 512 ? cloudAt(seed, x, y, z) : 1);
      for (i32 e = e1 - 1; e <= e1; e += 1) { if (e < 0) continue; const u32 own = num(a, b, c, mix(seed ^ (u32)(k + 1) * 0x9e3779b1u ^ (u32)(e + 1) * 0x27d4eb2fu)); i32 n = (i32)__builtin_floor(all + (own & 65535) * (1.0 / 65536)); if (n > 255) n = 255; asked += n; const u32 m = mix(own ^ 0x5bd1e995u);
        for (i32 s = 0; s < n; s += 1) { const f64 born = (e + num(own, s, 5, 19) * PART) * lasts, left = born + lasts - now, since = now - born; if (since <= 0 || left <= 0) continue; const u32 dice = num(own, s, 4, 17); f64 p = num(own, s, 1, 7) * PART, v = num(own, s, 2, 11) * PART, t = num(own, s, 3, 13) * PART;
          if ((dice & 255) < 110) { const f64 o = p + p - 1, oo = v + v - 1, ooo = t + t - 1, in = 0.066 * (o * o + oo * oo + ooo * ooo); p = 0.2 + 0.6 * ((m & 1023) / 1024.0) + in * o; v = 0.2 + 0.6 * (((m >> 10) & 1023) / 1024.0) + in * oo; t = 0.2 + 0.6 * (((m >> 20) & 1023) / 1024.0) + in * ooo; }
          const f64 X = (a + p) * box - D[0], Y = (b + v) * box - D[1], Z = (c + t) * box - D[2], depth = X * D[3] + Y * D[4] + Z * D[5]; if (depth < 0.01) continue; const f64 by = D[12] / depth, sx = w * 0.5 + (X * D[6] + Y * D[7] + Z * D[8]) * by, sy = h * 0.5 - (X * D[9] + Y * D[10] + Z * D[11]) * by; if (sx < -8 || sy < -8 || sx > w + 8 || sy > h + 8) continue;
          const f64 d = __builtin_sqrt(X * X + Y * Y + Z * Z), up = (since < left ? since : left) / fades; f32 l = (f32)(D[14] * q[4] * (0.8 + 0.45 * (((dice >> 8) & 255) / 256.0)) / d ); l = l * rootOf(rootOf(l)) * (f32)(up < 1 ? up : 1) * P[13]; if (d < D[16]) l *= (f32)(d / D[16]); l = l * throughTo((f32)sx, (f32)sy, (f32)d) - P[19]; if (l < 0.02f || many >= LIST) continue; if (l > 30) l = 30;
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
/** The glow under them, evenly between the squares' middles: it moves with the galaxy. */
static void glow(i32 w, i32 h) { if (!GW) return; for (i32 y = 0; y < h; y += 1) { const f32 v = (y + 0.5f) * 0.125f; const i32 j = (i32)v; const V b = F(v - j), b1 = F(1 - (v - j)); V left = ADD(MUL(wasm_v128_load(GL + j * GW * 4), b1), MUL(wasm_v128_load(GL + (j + 1) * GW * 4), b)); for (i32 i = 0; i * 8 < w; i += 1) { const V right = ADD(MUL(wasm_v128_load(GL + (j * GW + i + 1) * 4), b1), MUL(wasm_v128_load(GL + ((j + 1) * GW + i + 1) * 4), b)); const V step = MUL(SUB(right, left), F(0.125)); if (wasm_v128_any_true(wasm_f32x4_gt(ADD(left, right), F(0.5)))) { V c = ADD(left, MUL(step, F(0.5))); short *p = LIGHT + (y * w + i * 8) * 4; const i32 e = w - i * 8 < 8 ? w - i * 8 : 8; for (i32 x = 0; x < e; x += 1) { const V was = wasm_v128_load64_zero(p + x * 4), g = twice(c); wasm_v128_store64_lane(p + x * 4, wasm_i16x8_add(was, wasm_i16x8_sub(g, MULQ(g, was))), 0); c = ADD(c, step); } } left = right; } } }

__attribute__((export_name("lay"))) void lay(i32 w, i32 h) {
  const i32 cells = w * h; __builtin_memset(LIGHT, 0, (unsigned long)cells * 8);
  for (i32 n = 0; n < many; n += 1) { const f32 m = SM[n], sx = SX[n] - 0.5f, sy = SY[n] - 0.5f, X = floorOf(sx), Y = floorOf(sy); const i32 x = (i32)X, y = (i32)Y; const V ink = wasm_v128_load(INKS + (SI[n] & 63) * 4);
    if (m <= 1) { const f32 a = crisp(sx - X), b = crisp(sy - Y); const V c = twice(MUL(ink, F(m)));
      if (x >= 0 && y >= 0 && x + 1 < w && y + 1 < h) { short *p = LIGHT + (y * w + x) * 4; if (b < 1) two(p, c, parts((1 - a) * (1 - b), a * (1 - b))); if (b > 0) two(p + w * 4, c, parts((1 - a) * b, a * b)); continue; }
      const f32 e[4] = { (1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b }; for (i32 k = 0; k < 4; k += 1) { const i32 u = x + (k & 1), v = y + (k >> 1); if (u < 0 || v < 0 || u >= w || v >= h) continue; one_(LIGHT + (v * w + u) * 4, c, e[k]); } continue; }
    /* Brighter than a dot can be: it spills over, the more there is the wider, a little farther along two lines; its middle goes toward white. */
    const f32 r = rootOf(m), far = least(P[18], 1.05f * r * (1 + 0.03f * (r - 1) / (1 + 0.12f * r))), rc = least(3.2f, most_(0.5f, 0.26f * far)), white = 0.5f * easy(2.5f, 9, m), ifar = 1 / far, far2 = far * far; const V core = ADD(MUL(ink, F(1 - white)), F(255 * white));
    const i32 R = (i32)far + 1, x0 = x - R < 0 ? 0 : x - R, x1 = x + R + 1 >= w ? w - 1 : x + R + 1, y0 = y - R < 0 ? 0 : y - R, y1 = y + R + 1 >= h ? h - 1 : y + R + 1;
    for (i32 v = y0; v <= y1; v += 1) { const f32 dy = v - sy, ady = dy < 0 ? -dy : dy; for (i32 u = x0; u <= x1; u += 1) { const f32 dx = u - sx, d2 = dx * dx + dy * dy, adx = dx < 0 ? -dx : dx; if (d2 >= far2 && (adx >= 1 || ady >= 1)) continue; const f32 q = rootOf(d2), cw = rc <= 0.5f ? cl(1 - adx) * cl(1 - ady) : cl(rc + 0.5f - q); f32 hw = 0; if (q < far) { const f32 t = 1 - q * ifar, line = most_(cl(1 - adx), cl(1 - ady)), l = t * t * (0.68f + 0.77f * line); hw = cl((l - 0.05f) * 3.1f) * least(1, l + 0.12f) * (1 - cw) * 0.93f; } if (cw + hw < 0.004f) continue; one_(LIGHT + (v * w + u) * 4, twice(ADD(MUL(core, F(cw)), MUL(ink, F(hw)))), 1); } } }
  glow(w, h);
  /* The brighter of the two in every dot and colour. (Nothing is there yet where a dot is 0: the page's own colour.) */
  const V ground = I(*(u32 *)(P + 16)), full = I(0xff000000), none = I(0);
  for (i32 i = 0; i < cells; i += 4) { const V a = wasm_v128_load(LIGHT + i * 4), b = wasm_v128_load(LIGHT + i * 4 + 8); if (!wasm_v128_any_true(wasm_v128_or(a, b))) continue; const V s = wasm_u8x16_narrow_i16x8(MULQ(a, wasm_i16x8_const_splat(258)), MULQ(b, wasm_i16x8_const_splat(258))), p = wasm_v128_load(PIX + i), was = wasm_v128_bitselect(ground, p, wasm_i32x4_eq(p, none)), lit = wasm_i32x4_ne(s, none); wasm_v128_store(PIX + i, wasm_v128_bitselect(wasm_v128_or(wasm_u8x16_max(was, s), full), p, lit)); } }
