/*
 * THE SUNS ONE FLIES AMONG (starfieldplus/arms-suns.ts), four at a time. Made into arms-suns-kernel.ts by Temp/posts2/build-suns.sh.
 * Space is laid out in boxes of a few sizes; a box always holds the same suns, dealt from its own number, so nothing is kept and nothing has to be made ahead: `family` goes through one size of them. `own`: suns that are there one
 * by one (the heart's crowd, a stream). `balls`: clusters. They all only write a list: where between the dots, how far off, how bright, which ink. `lay` puts the list down: every sun shares its light between the dots it stands
 * between, so that it glides; one brighter than a dot can be spills over, on its own middle and not on the screen's pattern. Light adds up; over what is there the brighter of the two stands, so no sun darkens.
 */
#include <wasm_simd128.h>
typedef unsigned char u8; typedef unsigned int u32; typedef int i32; typedef float f32; typedef double f64;
extern u8 __heap_base;
#define SIDE 256
#define V v128_t
#define F(v) wasm_f32x4_splat((f32)(v))
#define I(v) wasm_i32x4_splat((i32)(v))
#define ADD wasm_f32x4_add
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
#define DIV wasm_f32x4_div
#define MIN wasm_f32x4_pmin
#define MAX wasm_f32x4_pmax
#define AND wasm_v128_and
#define LIST 220000
#define OWN 16384
#define BALLS 8192
#define BALL 512
/* P: 0 eye(3), 3 fwd(3), 6 right(3), 9 up(3), 12 focal, 13 share, 14 dust from, 15 dust to, 16 ground (whole), 17 1/box, 18 widest spill, 19 faintest. */
#define GRID 12000
static f32 *GL, *P, *FAM, *INKS, *RAW, *FIELD, *NEXT, *OWNS, *BALLIST, *BALLT, *SX, *SY, *SD, *SM, *VEIL, *FAR, *UPTO; static u32 *SI, *PIX; static f32 *SQUARE; /* (By squares of four dots by four, beside each other: how much the clouds let through there at the most, and how far off the farthest of them stands.) */ static short *LIGHT; static u8 *FREE; static i32 veiled; static i32 many, asked, UW, UH, cells_; static f32 UBY;
static u32 top_, base_;
static u32 room(u32 bytes) { const u32 at = (top_ + 63) & ~63u; top_ = at + bytes; return at; }
static i32 grown(void) { const u32 have = __builtin_wasm_memory_size(0) * 65536u; return !(top_ > have && __builtin_wasm_memory_grow(0, (top_ - have + 65535) >> 16) == (u32)-1); }
__attribute__((export_name("open"))) i32 open_(void) {
  top_ = (u32)&__heap_base; const u32 p = room(256), f = room(16 * 32 * 4), i = room(64 * 16), r = room(SIDE * SIDE * 20), a = room(SIDE * SIDE * 8 + 64), n = room(SIDE * SIDE * 8 + 64), o = room(OWN * 20), b = room(BALLS * 32), t = room(BALL * 20);
  const u32 x = room(LIST * 4 + 64), y = room(LIST * 4 + 64), d = room(LIST * 4 + 64), m = room(LIST * 4 + 64), k = room(LIST * 4 + 64), u = room(16384 * 16), g = room(GRID * 32 + 256), v_ = room(16384 + 64); if (!grown()) return 0; GL = (f32 *)g; FREE = (u8 *)v_;
  P = (f32 *)p; FAM = (f32 *)f; INKS = (f32 *)i; RAW = (f32 *)r; FIELD = (f32 *)a; NEXT = (f32 *)n; OWNS = (f32 *)o; BALLIST = (f32 *)b; BALLT = (f32 *)t; SX = (f32 *)x; SY = (f32 *)y; SD = (f32 *)d; SM = (f32 *)m; SI = (u32 *)k; UPTO = (f32 *)u; base_ = top_; return 1;
}
__attribute__((export_name("window"))) i32 window_(i32 cells) { top_ = base_; const u32 a = room((u32)cells * 4 + 64), b = room((u32)cells * 8 + 64), c = room((u32)cells * 4 + 64), d = room((u32)cells * 4 + 64), e = room((u32)cells / 2 + 65536); if (!grown()) return 0; PIX = (u32 *)a; SQUARE = (f32 *)e; LIGHT = (short *)b; VEIL = (f32 *)c; FAR = (f32 *)d; cells_ = cells; return 1; }
__attribute__((export_name("at"))) i32 at_(i32 w) { void *of[] = { P, FAM, INKS, RAW, FIELD, OWNS, BALLIST, BALLT, SX, SY, SD, SM, SI, PIX, VEIL, FAR, UPTO, LIGHT, GL, SQUARE }; return (i32)of[w]; }
__attribute__((export_name("begin"))) void begin(i32 uw, i32 uh, f32 by, i32 veils) { veiled = veils; many = asked = 0; UW = uw; UH = uh; UBY = by;
  /* (Between which four lines there is nowhere dust enough to dim a sun: there none is asked.) */
  for (i32 j = 0; j + 1 < uh; j += 1) for (i32 i = 0; i + 1 < uw; i += 1) { const f32 *p = UPTO + (j * uw + i) * 4 + 3, *q = p + uw * 4; FREE[j * uw + i] = p[0] <= P[14] && p[4] <= P[14] && q[0] <= P[14] && q[4] <= P[14]; } }
__attribute__((export_name("grid"))) i32 grid(void);
__attribute__((export_name("listed"))) i32 listed(void) { return many; }
__attribute__((export_name("asked"))) i32 asked_(void) { return asked; }

static inline u32 mix(u32 h) { h ^= h >> 16; h *= 0x85ebca6bu; h ^= h >> 13; h *= 0xc2b2ae35u; return h ^ (h >> 16); }
static inline u32 num(i32 a, i32 b, i32 c, u32 s) { return mix((u32)a * 0x9e3779b1u ^ mix((u32)b * 0x85ebca6bu ^ mix((u32)c * 0xc2b2ae35u ^ s))); }
static inline V mixV(V h) { h = wasm_v128_xor(h, wasm_u32x4_shr(h, 16)); h = wasm_i32x4_mul(h, I(0x85ebca6b)); h = wasm_v128_xor(h, wasm_u32x4_shr(h, 13)); h = wasm_i32x4_mul(h, I(0xc2b2ae35)); return wasm_v128_xor(h, wasm_u32x4_shr(h, 16)); }
static inline f32 rootOf(f32 v) { return __builtin_sqrtf(v); }
static inline f32 floorOf(f32 v) { return __builtin_floorf(v); }
static inline f32 least(f32 a, f32 b) { return a < b ? a : b; }
static inline f32 most_(f32 a, f32 b) { return a > b ? a : b; }
static inline f32 cl(f32 v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
static inline f32 easy(f32 a, f32 b, f32 x) { const f32 t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }

/* WHERE THEY STAND. The galaxy's own maps (old suns, a while old, young ones), times clouds and gaps: suns stand as the gas they came of did. Two numbers a place: old, young. (The fifth of the maps' numbers, the gas, is not asked here: what is put there is a thin even halo of suns, on top.) */
static f32 bump(f32 x, f32 y, u32 s) { const f32 X = floorOf(x), Y = floorOf(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); const i32 i = (i32)X, j = (i32)Y; const f32 k = 1.0f / 4294967296.0f, p = num(i, j, 1, s) * k, q = num(i + 1, j, 1, s) * k, r = num(i, j + 1, 1, s) * k, t = num(i + 1, j + 1, 1, s) * k; return (p + (q - p) * a) * (1 - b) + (r + (t - r) * a) * b; }
static f32 expo(f32 x) { x = 1 + x / 256; if (x < 0) return 0; for (i32 n = 0; n < 8; n += 1) x *= x; return x; }
/** Rows `from` to `to` of it. `strong`: how deep the gaps are; `arms`: how much the suns a while old count. */
__attribute__((export_name("field"))) void field(i32 from, i32 to, u32 seed, f32 box, f32 arms, f32 strong) {
  const f32 one = box / SIDE; for (i32 j = from; j < to; j += 1) for (i32 i = 0; i < SIDE; i += 1) {
    const f32 *m = RAW + (j * SIDE + i) * 5; const f32 x = (i + 0.5f) * one - box / 2, z = (j + 0.5f) * one - box / 2; f32 *o = NEXT + (j * SIDE + i) * 2; if (m[0] + m[1] + m[2] + m[4] < 1e-4f || x * x + z * z > 1.3f) { o[0] = o[1] = 0; continue; }
    /* (Pushed about by a slow one, so that the clouds are torn and drawn out and not round.) */
    const f32 wx = bump(x * 5, z * 5, seed + 1) - 0.5f, wz = bump(x * 5, z * 5, seed + 2) - 0.5f, X = x + wx * 0.16f, Z = z + wz * 0.16f, big = bump(X * 11, Z * 11, seed + 3) - 0.5f, mid = bump(X * 26, Z * 26, seed + 4) - 0.5f, small = bump(X * 58, Z * 58, seed + 5) - 0.5f;
    const f32 c = expo(strong * (3.6f * big + 2.6f * mid + 1.5f * small) - 0.62f * strong * strong), clump = 0.1f + 0.9f * (c > 7 ? 7 : c); const f32 a = (m[0] + arms * m[1]) * clump, b = m[2] * clump; /* (Never more than can be told apart, however near the heart.) */ const f32 top = 1.6f * (1 + arms); o[0] = a / (1 + a / top) + m[4]; o[1] = b / (1 + b * 0.25f); } }
/** Now where the suns are to stand: at once, or a part of the way (the same galaxy a little older: none comes at once). */
__attribute__((export_name("toward"))) void toward(f32 t) { for (i32 i = 0; i < SIDE * SIDE * 2; i += 4) { const V a = wasm_v128_load(FIELD + i), b = wasm_v128_load(NEXT + i); wasm_v128_store(FIELD + i, ADD(a, MUL(SUB(b, a), F(t)))); } }

/* HOW MUCH DUST lies before a place so far off (the march's own four sums a line), evenly between lines and between distances. */
static f32 dustAt(f32 sx, f32 sy, f32 d) {
  static const f32 up[5] = { 0, 0.07f, 0.2f, 0.5f, 1.2f }; f32 u = sx / UBY - 0.5f, v = sy / UBY - 0.5f; u = u < 0 ? 0 : u > UW - 1.001f ? UW - 1.001f : u; v = v < 0 ? 0 : v > UH - 1.001f ? UH - 1.001f : v; const i32 i = (i32)u, j = (i32)v; if (FREE[j * UW + i]) return 0; const i32 k = d < 0.07f ? 0 : d < 0.2f ? 1 : d < 0.5f ? 2 : 3; const f32 a = u - i, b = v - j, *p = UPTO + (j * UW + i) * 4, *q = p + UW * 4; const f32 t = cl((d - up[k]) / (up[k + 1] - up[k]));
  const V g = ADD(MUL(ADD(MUL(wasm_v128_load(p), F(1 - a)), MUL(wasm_v128_load(p + 4), F(a))), F(1 - b)), MUL(ADD(MUL(wasm_v128_load(q), F(1 - a)), MUL(wasm_v128_load(q + 4), F(a))), F(b))); f32 e[4]; wasm_v128_store(e, g); const f32 lo = k ? e[k - 1] : 0; return lo + (e[k] - lo) * t; }

/* The eye, spread over four. */
typedef struct { V fx, fy, fz, rx, ry, rz, ux, uy, uz, hw, hh, w, h; } Eye; static Eye E; static i32 W_, H_;
__attribute__((export_name("eye"))) void eye(i32 w, i32 h) { W_ = w; H_ = h; const f32 f = P[12]; E = (Eye){ F(P[3]), F(P[4]), F(P[5]), F(P[6] * f), F(P[7] * f), F(P[8] * f), F(P[9] * f), F(P[10] * f), F(P[11] * f), F(w * 0.5f), F(h * 0.5f), F(w), F(h) }; }
/* What a cloud before it leaves of its light (`through` in arms-seam.ts), evenly between the four dots it stands between: what is hidden of its middle is hidden of all of it, its spill and its share in the glow too. */
static inline f32 throughAt(i32 at, f32 d) { const f32 v = VEIL[at]; if (v >= 1) return 1; const f32 t = (d / FAR[at] - 1) / P[20] + 0.5f; return t <= 0 ? 1 : t >= 1 ? v : 1 + (v - 1) * t * t * (3 - 2 * t); }
static inline i32 in(i32 v, i32 n) { return v < 0 ? 0 : v >= n ? n - 1 : v; }
static f32 veilOf(f32 sx, f32 sy, f32 d) { const f32 X = floorOf(sx - 0.5f), Y = floorOf(sy - 0.5f), a = sx - 0.5f - X, b = sy - 0.5f - Y; const i32 x = in((i32)X, W_), y = in((i32)Y, H_) * W_, u = in((i32)X + 1, W_), v = in((i32)Y + 1, H_) * W_; if (VEIL[y + x] >= 1 && VEIL[y + u] >= 1 && VEIL[v + x] >= 1 && VEIL[v + u] >= 1) return 1; return (throughAt(y + x, d) * (1 - a) + throughAt(y + u, d) * a) * (1 - b) + (throughAt(v + x, d) * (1 - a) + throughAt(v + u, d) * a) * b; }
/** On the list, what is left of its light: the faintest sinks evenly into nothing (P[19] is taken off all of them), so it is black between them and none goes out at once. */
/* (The clouds first: they hide four in five of those that lie behind them, and are asked in half the time; what they leave too little of is asked nothing more.) */
static inline void put(f32 sx, f32 sy, f32 d, f32 m, u32 ink) { f32 veil = 1; if (veiled) {
  /* (`veiled` 2: the squares are there. In a picture full of clouds most are turned away by this one question: how much its square lets through at the most, and whether it stands behind all that hides there.) */
  if (veiled > 1) { const f32 X = sx - 0.5f, Y = sy - 0.5f; if (X >= 0 && Y >= 0 && X < W_ - 1 && Y < H_ - 1) { const i32 x = (i32)X, y = (i32)Y, w4 = (W_ + 3) >> 2, r0 = (y >> 2) * w4, r1 = ((y + 1) >> 2) * w4, c0 = x >> 2, c1 = (x + 1) >> 2; const V a = wasm_f32x4_pmax(wasm_v128_load64_zero(SQUARE + (r0 + c0) * 2), wasm_v128_load64_zero(SQUARE + (r0 + c1) * 2)), b = wasm_f32x4_pmax(wasm_v128_load64_zero(SQUARE + (r1 + c0) * 2), wasm_v128_load64_zero(SQUARE + (r1 + c1) * 2)), c = wasm_f32x4_pmax(a, b); if (m * wasm_f32x4_extract_lane(c, 0) < (P[19] + 0.02f) * 0.9999f && d > wasm_f32x4_extract_lane(c, 1) * (1 + P[20])) return; } }
  veil = veilOf(sx, sy, d); if (m * veil < (P[19] + 0.02f) * 0.9999f) return; } if (UW > 0) { const f32 t = dustAt(sx, sy, d); m *= 1 - easy(P[14], P[15], t); } if (veiled) m *= veil; m -= P[19]; if (m < 0.02f || many >= LIST) return; SX[many] = sx; SY[many] = sy; SD[many] = d; SM[many] = m; SI[many] = ink; many += 1; }

/** How far down a sun lies in the disc: thick in its middle, thin outward (`t` from -1 to 1). */
static inline V depthOf(V t, f32 thick) { const V a = wasm_f32x4_abs(t); return MUL(DIV(MUL(t, F(0.8)), SUB(F(1.2), a)), F(thick)); }
/*
 * ONE SIZE OF BOXES. f: 0 box, 1 seen to, 2 one layer through the whole disc (1) or boxes above each other (0), 3 how many old, 4 how many young, 5 least, 6 how bright, 7 the most, 8 great ones (1) or not, 9 how soft near, 10 how near they go out,
 * 11 how thick the old lie, 12 the young, 13 how much they crowd in knots, 14 its own number, 15 over how much of the way they come up from nothing.
 * (Inks: 0 the old, 16 the young, 32 the great old, 48 the great young, sixteen each.)
 */
static void run(const f32 *f, u32 first, f32 all, i32 blue, f32 nearest, V X0, V Y0, V Z0, f32 margin) {
  if (all <= 0) return; if (all > 700) all = 700; const i32 n = (i32)all; i32 last = n + 1; const f32 part = least(1, 8 * (all - n)), s = f[0], each = 1.0f / last, seen = P[19] + 0.02f;
  /* (Its suns come the brightest first: where even the nearest place in the box is too far off for the next one, it is done.) */
  { const f32 d = most_(nearest, 0.02f), o = least(1, (f[1] - d) / (f[15] * f[1])) * P[13]; if (o <= 0) return; f32 needs; if (f[8] > 0.5f) { const f32 l = f[6] * o / (seen * (d * d + f[9] * f[9])); needs = l <= 1e-6f ? 1 : (1 - l) / 0.9985f; } else { const f32 l = (seen * most_((d + 0.02f) / f[6], 1.0f / 3) / o - f[5]) / (1 - f[5]); needs = l <= 0 ? 0 : rootOf(l); } if (needs >= 1) return; if (needs > 0) { const i32 k = (i32)((1 - needs) * last) + 1; if (k < last) last = k; } }
  asked += last;
  const V S = F(s), far = F(f[1]), one = F(1), K = F(1.0 / 65536.0), great = F(f[6]); const i32 isGreat = f[8] > 0.5f, flat = f[2] > 0.5f; const V soft = F(f[9] * f[9]), rise = F(1 / (f[15] * f[1])), dark = F(1 / f[10]);
  const i32 knots = blue && f[13] > 0; const u32 hk = mix(first ^ 0x5bd1e995u); const V k0 = F(0.2 + 0.6 * ((hk & 1023) / 1024.0)), k1 = F(0.2 + 0.6 * (((hk >> 10) & 1023) / 1024.0)), kn = F(0.5 * f[13]), share = F(each);
  for (i32 k = 0; k < last; k += 4) {
    const V h1 = mixV(wasm_i32x4_add(I(first), wasm_i32x4_mul(wasm_i32x4_add(I(k), wasm_i32x4_const(1, 2, 3, 4)), I(0x9e3779b1)))), h2 = mixV(wasm_i32x4_add(h1, I(0x27d4eb2f)));
    V u = MUL(wasm_f32x4_convert_i32x4(AND(h1, I(0xffff))), K), v = MUL(wasm_f32x4_convert_i32x4(wasm_u32x4_shr(h1, 16)), K); const V t = MUL(wasm_f32x4_convert_i32x4(AND(h2, I(0xffff))), K), luck = SUB(one, MUL(ADD(wasm_f32x4_convert_i32x4(wasm_i32x4_add(I(k), wasm_i32x4_const(0, 1, 2, 3))), MUL(wasm_f32x4_convert_i32x4(wasm_u32x4_shr(h2, 16)), K)), share));
    if (knots) { const V p = SUB(ADD(u, u), one), q = SUB(ADD(v, v), one); u = ADD(k0, MUL(kn, MUL(p, MUL(p, p)))); v = ADD(k1, MUL(kn, MUL(q, MUL(q, q)))); }
    const V x = ADD(X0, MUL(u, S)), z = ADD(Z0, MUL(v, S)), y = flat ? ADD(Y0, depthOf(SUB(ADD(t, t), one), blue ? f[12] : f[11])) : ADD(Y0, MUL(t, S));
    const V z1 = ADD(ADD(MUL(x, E.fx), MUL(y, E.fy)), MUL(z, E.fz)); V ok = wasm_f32x4_gt(z1, F(0.0004)); if (!wasm_v128_any_true(ok)) continue; const V inv = DIV(one, z1);
    const V sx = ADD(E.hw, MUL(ADD(ADD(MUL(x, E.rx), MUL(y, E.ry)), MUL(z, E.rz)), inv)), sy = SUB(E.hh, MUL(ADD(ADD(MUL(x, E.ux), MUL(y, E.uy)), MUL(z, E.uz)), inv)), M = F(-margin);
    ok = AND(ok, AND(AND(wasm_f32x4_gt(sx, M), wasm_f32x4_gt(sy, M)), AND(wasm_f32x4_lt(sx, ADD(E.w, F(margin))), wasm_f32x4_lt(sy, ADD(E.h, F(margin)))))); if (!wasm_v128_any_true(ok)) continue;
    const V d2 = ADD(ADD(MUL(x, x), MUL(y, y)), MUL(z, z)), d = wasm_f32x4_sqrt(d2), out = MAX(F(0), MIN(one, MUL(SUB(far, d), rise))); V m;
    if (isGreat) m = MUL(out, MIN(F(f[7]), DIV(DIV(great, SUB(one, MUL(luck, F(0.9985)))), ADD(d2, soft)))); else { const V l3 = MUL(luck, luck); m = MUL(ADD(F(f[5]), MUL(l3, F(1 - f[5]))), MIN(F(3), DIV(great, ADD(d, F(0.02))))); }
    m = MUL(MUL(MIN(F(f[7]), MUL(m, out)), MIN(one, MUL(d, dark))), F(P[13])); ok = AND(ok, wasm_f32x4_gt(m, F(P[19] + 0.02f))); i32 bits = wasm_i32x4_bitmask(ok); if (last - k < 4) bits &= (1 << (last - k)) - 1; if (!bits) continue;
    f32 a[4], b[4], c[4], e[4]; u32 g[4]; wasm_v128_store(a, sx); wasm_v128_store(b, sy); wasm_v128_store(c, d); wasm_v128_store(e, m); wasm_v128_store(g, wasm_v128_xor(h2, wasm_u32x4_shr(h1, 9)));
    while (bits) { const i32 q = __builtin_ctz(bits); bits &= bits - 1; put(a[q], b[q], c[q], k + q == n ? e[q] * part : e[q], (g[q] & 15) + (blue ? 16 : 0) + (isGreat ? 32 : 0) + ((g[q] >> 8) & 0xff00)); } } }
__attribute__((export_name("family"))) void family(i32 which, u32 seed) {
  const f32 *f = FAM + which * 16, s = f[0], far = f[1], ox = P[0], oy = P[1], oz = P[2], TALL = P[22]; const i32 flat = f[2] > 0.5f, a0 = (i32)floorOf((ox - far) / s), a1 = (i32)floorOf((ox + far) / s), c0 = (i32)floorOf((oz - far) / s), c1 = (i32)floorOf((oz + far) / s); i32 b0 = 0, b1 = 0;
  if (!flat) { b0 = (i32)floorOf((oy - far) / s); b1 = (i32)floorOf((oy + far) / s); const i32 lo = (i32)floorOf(-TALL / s), hi = (i32)floorOf(TALL / s); if (b0 < lo) b0 = lo; if (b1 > hi) b1 = hi; }
  const f32 up = flat ? f[11] * 4 : 0, round = s * (flat ? 0.71f : 0.87f), foc = P[12], margin = f[8] > 0.5f ? P[18] : 1, tx = (W_ * 0.5f + margin) / foc, ty = (H_ * 0.5f + margin) / foc, nx = 1 / rootOf(1 + tx * tx), ny = 1 / rootOf(1 + ty * ty), all = P[17] * SIDE;
  /* (Asked in the order of what it costs: whether a box is near enough and in the picture first, and only then how many suns the galaxy's maps have there. What goes by its height alone, once for all of a height.) */
  const f32 reach = far + round, gy = P[4] < 0 ? -P[4] : P[4], ry = P[7] < 0 ? -P[7] : P[7], uy = P[10] < 0 ? -P[10] : P[10], w1 = -round - up * gy, w2 = (round + up * (ry + gy * tx)) / nx, w3 = (round + up * (uy + gy * ty)) / ny; enum { FLOORS = 128 }; f32 H1[FLOORS], H2[FLOORS]; if (b1 - b0 >= FLOORS) b1 = b0 + FLOORS - 1; for (i32 b = b0; b <= b1; b += 1) { const f32 my = (b + 0.5f) * s, v = my < 0 ? -my : my; H1[b - b0] = flat ? 1 : expo(-v / f[11]); H2[b - b0] = flat ? 1 : expo(-v / f[12]); }
  for (i32 c = c0; c <= c1; c += 1) for (i32 a = a0; a <= a1; a += 1) { const f32 mx = (a + 0.5f) * s, mz = (c + 0.5f) * s, dx = mx - ox, dz = mz - oz, d2 = dx * dx + dz * dz; if (d2 > reach * reach) continue; f32 old = 0, yng = 0; i32 known = 0; const i32 i = (i32)(mx * all + SIDE / 2), j = (i32)(mz * all + SIDE / 2); if (i < 0 || j < 0 || i >= SIDE || j >= SIDE) continue;
    for (i32 b = b0; b <= b1; b += 1) { const f32 my = flat ? 0 : (b + 0.5f) * s, dy = my - oy; if (!flat && d2 + dy * dy > reach * reach) continue;
      /* Out of the picture? By its four sides, with the box's own room to every side (a layer: `up` more, up and down). */
      const f32 q1 = dx * P[3] + dy * P[4] + dz * P[5], q2 = dx * P[6] + dy * P[7] + dz * P[8], q3 = dx * P[9] + dy * P[10] + dz * P[11];
      if (q1 < w1) continue; if ((q2 < 0 ? -q2 : q2) - q1 * tx > w2) continue; if ((q3 < 0 ? -q3 : q3) - q1 * ty > w3) continue;
    /* (A great box takes the mean of what is under it.) */
    if (!known) { known = 1; const i32 wide = (i32)(s * all * 0.5f); if (wide < 1) { old = FIELD[(j * SIDE + i) * 2]; yng = FIELD[(j * SIDE + i) * 2 + 1]; } else { const i32 st = wide > 4 ? wide / 2 : wide > 1 ? 2 : 1; i32 got = 0; for (i32 q = j - wide; q < j + wide; q += st) for (i32 p = i - wide; p < i + wide; p += st) { got += 1; if (p < 0 || q < 0 || p >= SIDE || q >= SIDE) continue; old += FIELD[(q * SIDE + p) * 2]; yng += FIELD[(q * SIDE + p) * 2 + 1]; } old /= got; yng /= got; }
    old *= f[3]; yng *= f[4]; } if (old + yng < 0.004f) break; const f32 h1 = H1[b - b0], h2 = H2[b - b0];
      const u32 first = num(a + 4096, b + 512, c + 4096, seed + (u32)f[14] * 0x9e37u); const f32 lot = (first & 1023) / 1024.0f, lot2 = ((first >> 10) & 1023) / 1024.0f; const V X0 = F((f32)((f64)a * s - ox)), Y0 = F(flat ? -oy : (f32)((f64)b * s - oy)), Z0 = F((f32)((f64)c * s - oz));
      /* (A box with room for less than one has one now and then: by its lot. As a galaxy ages the last one comes and goes by and by.) */
      const f32 no = old * h1 + lot - 1, ny_ = yng * h2 + lot2 - 1; const f32 off = rootOf(d2 + dy * dy) - round - up; run(f, first, no, 0, off, X0, Y0, Z0, margin); run(f, first ^ 0x6a09e667u, ny_, 1, off, X0, Y0, Z0, margin); } } }

static i32 seeOne(f32 X, f32 Y, f32 Z, f32 margin, f32 *o) { const f32 x = X - P[0], y = Y - P[1], z = Z - P[2], d = x * P[3] + y * P[4] + z * P[5]; if (d < 0.0004f) return 0; const f32 k = P[12] / d; o[0] = W_ * 0.5f + (x * P[6] + y * P[7] + z * P[8]) * k; o[1] = H_ * 0.5f - (x * P[9] + y * P[10] + z * P[11]) * k; o[2] = rootOf(x * x + y * y + z * z); o[3] = d; return o[0] > -margin && o[1] > -margin && o[0] < W_ + margin && o[1] < H_ + margin; }
/** Suns there one by one, five numbers each: where, how bright, which ink. `near`: as bright as they say from so far off, and by how far off from there; `most` times that at the most. */
__attribute__((export_name("own"))) void own(i32 from, i32 to, f32 near, f32 most) { f32 o[4]; asked += to - from; for (i32 n = from; n < to; n += 1) { const f32 *q = OWNS + n * 5; if (!seeOne(q[0], q[1], q[2], 1, o)) continue; const f32 b = near / o[2]; put(o[0], o[1], o[2], q[3] * P[13] * (b > most ? most : b) * cl(o[2] / 0.1f), (u32)q[4] + (((u32)n * 0x9e3779b1u >> 16) & 0xff00)); } }
/**
 * CLUSTERS. Eight numbers each: where (3), how large, how many suns, how bright, first ink, its own number. From afar all its suns stand on one dot and make one; nearer it opens, and its faint ones come up one by one, by a fixed order.
 */
__attribute__((export_name("balls"))) void balls(i32 from, i32 to, f32 room_, f32 see) {
  f32 o[4]; for (i32 b = from; b < to; b += 1) { const f32 *q = BALLIST + b * 8; if (!seeOne(q[0], q[1], q[2], 1e9f, o)) continue; const f32 lit = q[5] * P[13] * cl(2.5f * (1 - o[2] / see)) * cl((o[2] - 0.01f) * (1 / 0.15f)); if (lit < 0.01f) continue; const f32 size = q[3] * P[12] / o[3]; if (o[0] < -size * 3 - 2 || o[1] < -size * 3 - 2 || o[0] > W_ + size * 3 + 2 || o[1] > H_ + size * 3 + 2) continue;
    const f32 want = 2.5f + room_ * size * size, all = want > q[4] ? q[4] : want, open = cl(size / 1.6f), each = 0.35f + 1.15f * open; const u32 h = (u32)q[7]; const i32 top = (i32)all + 1; const f32 a = (h & 1023) * 0.00613592f, ca = 1 - 2 * easy(0, 3.1416f, a > 3.1416f ? 6.2832f - a : a), sa = (a > 3.1416f ? -1 : 1) * rootOf(1 - ca * ca > 0 ? 1 - ca * ca : 0); asked += top;
    for (i32 k = 0; k < top && k < BALL; k += 1) { const f32 *t = BALLT + k * 5; f32 g[4]; if (!seeOne(q[0] + (t[0] * ca - t[2] * sa) * q[3], q[1] + t[1] * q[3], q[2] + (t[0] * sa + t[2] * ca) * q[3], 2, g)) continue;
      /* (Each is on its way up all the while, so none is there at once.) */
      const f32 come = cl((all - k) / (all + 1)); put(g[0], g[1], g[2], least(1, each * t[3]) * lit * come, (u32)q[6] + (((u32)t[4] ^ h) & 15) + (((u32)(k + 1) * 0x9e3779b1u >> 16) & 0xff00)); } } }

/*
 * WHERE THEY STAND TOO THICK to be told apart. The picture in squares of 8 dots, each with so much light as its suns bring, evenly between the squares' middles. More than `most` of it is not taken as more dots: so many of its suns, by
 * a fixed order of their own, are left out one by one (over a stretch: none at once), and `keeps` of their light is a smooth glow. The great ones stay, and those near by. `mist`: so much of every sun's light besides, spread wide: the many too small to be dots, where no gas throws light back.
 */
static i32 GW, GH;
i32 grid(void) { return GW; }
__attribute__((export_name("crowd"))) void crowd(i32 w, i32 h, f32 most, f32 keeps, f32 cap, f32 mist) {
  GW = (w + 7) / 8 + 1; GH = (h + 7) / 8 + 1; if (GW * GH > GRID) { GW = 0; return; } f32 *C = GL + GRID * 4 + 16; __builtin_memset(GL, 0, (unsigned long)GW * GH * 16); __builtin_memset(C, 0, (unsigned long)GW * GH * 4);
#define SPOT f32 u = SX[n] * 0.125f, v = SY[n] * 0.125f; if (u < 0) u = 0; if (v < 0) v = 0; if (u > GW - 1.001f) u = GW - 1.001f; if (v > GH - 1.001f) v = GH - 1.001f; const i32 i = (i32)u, j = (i32)v, at = j * GW + i; const f32 a = u - i, b = v - j, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b
  for (i32 n = 0; n < many; n += 1) { SPOT; const f32 m = SM[n] < 1 ? SM[n] : 1; C[at] += m * w0; C[at + 1] += m * w1; C[at + GW] += m * w2; C[at + GW + 1] += m * w3; }
  /* (Softened, twice along and twice down: what goes from square to square is no jump for its neighbours.) */
  for (i32 q = 0; q < 2; q += 1) { for (i32 y = 0; y < GH; y += 1) { f32 was = C[y * GW]; for (i32 x = 0; x < GW; x += 1) { const f32 c = C[y * GW + x], next = x + 1 < GW ? C[y * GW + x + 1] : c; C[y * GW + x] = 0.25f * was + 0.5f * c + 0.25f * next; was = c; } } for (i32 x = 0; x < GW; x += 1) { f32 was = C[x]; for (i32 y = 0; y < GH; y += 1) { const f32 c = C[y * GW + x], next = y + 1 < GH ? C[(y + 1) * GW + x] : c; C[y * GW + x] = 0.25f * was + 0.5f * c + 0.25f * next; was = c; } } }
  /* How many of them stay: all while it is under half of the most, then ever fewer. */
  for (i32 k = 0; k < GW * GH; k += 1) { const f32 l = C[k] / (64 * most); C[k] = l < 0.5f ? 1 : (1 - 0.5f / (l + 0.5f)) / l; }
  for (i32 n = 0; n < many; n += 1) { SPOT; const f32 k = C[at] * w0 + C[at + 1] * w1 + C[at + GW] * w2 + C[at + GW + 1] * w3; if (k >= 0.999f && mist <= 0) continue; const f32 rank = ((SI[n] >> 8) & 255) * (1.0f / 255), stay = cl((k - rank * 0.3f) * (1 / 0.7f)), m = SM[n], own = (SI[n] & 32) ? 1 : 1 - easy(0.1f, 0.6f, SD[n]), part = stay + (1 - stay) * own; if (part >= 1 && mist <= 0) continue; SM[n] = m * part;
    const f32 gone = (m < 1 ? m : 1) * ((1 - part) * keeps + mist) / 64; const V c = MUL(wasm_v128_load(INKS + (SI[n] & 63) * 4), F(gone)); f32 *p = GL + at * 4, *q = p + GW * 4; wasm_v128_store(p, ADD(wasm_v128_load(p), MUL(c, F(w0)))); wasm_v128_store(p + 4, ADD(wasm_v128_load(p + 4), MUL(c, F(w1)))); wasm_v128_store(q, ADD(wasm_v128_load(q), MUL(c, F(w2)))); wasm_v128_store(q + 4, ADD(wasm_v128_load(q + 4), MUL(c, F(w3)))); }
  if (mist > 0) for (i32 q = 0; q < 3; q += 1) { for (i32 y = 0; y < GH; y += 1) { V was = wasm_v128_load(GL + y * GW * 4); for (i32 x = 0; x < GW; x += 1) { f32 *p = GL + (y * GW + x) * 4; const V c = wasm_v128_load(p), next = x + 1 < GW ? wasm_v128_load(p + 4) : c; wasm_v128_store(p, ADD(MUL(ADD(was, next), F(0.25)), MUL(c, F(0.5)))); was = c; } } for (i32 x = 0; x < GW; x += 1) { V was = wasm_v128_load(GL + x * 4); for (i32 y = 0; y < GH; y += 1) { f32 *p = GL + (y * GW + x) * 4; const V c = wasm_v128_load(p), next = y + 1 < GH ? wasm_v128_load(p + GW * 4) : c; wasm_v128_store(p, ADD(MUL(ADD(was, next), F(0.25)), MUL(c, F(0.5)))); was = c; } } }
  /* (However many there are, it is never more than a glow.) */
  for (i32 k = 0; k < GW * GH; k += 1) { const V g = wasm_v128_load(GL + k * 4); const f32 top = most_(wasm_f32x4_extract_lane(g, 0), most_(wasm_f32x4_extract_lane(g, 1), wasm_f32x4_extract_lane(g, 2))); if (top > 0) wasm_v128_store(GL + k * 4, MUL(g, F(1 / (1 + top / cap)))); }
}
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
