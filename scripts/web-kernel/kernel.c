/*
 * THE WEB IN DEPTH, the kernel of its picture: the sums of `lay` and `ink` in app/lib/backdrops/cyclical/web-paint.ts, four at a time. That file says what they mean and
 * is what they are held against (Temp/check-omega-web-depth.cjs). Nothing is borrowed: no library, no memory of its own but what the page lays out.
 * Built by `node scripts/web-kernel/build.cjs` (clang) into web-kernel.ts.
 */
#include <wasm_simd128.h>
typedef unsigned int u32;
typedef unsigned char u8;
typedef struct { u32 *at; u8 *much, *fold; float *box; u32 *first; float *held, *fall; u32 boxes; float brick; int level, late; } Reading;
typedef struct {
  float eye[3], right[3], down[3], ahead[3], about[3], cut[4];
  float focal, lens, lensY, sideX, sideY, near, last, open, side, steps;
  float full0, gone0, full1, gone1, inks, turned, gain, dot, hide, cap;
  int w, h, readings, has_cut, tones, count;
  Reading r[8];
  float *fade, *cool, *worth, *ink, *glow, *thick; u32 *keys, *order, *bins; float *part; float *net; float *roll; u32 *table; u32 *pixels;
} All;
#define OUT __attribute__((visibility("default")))
static inline float ease(float t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
static inline float nearest(float d, float side) { return d - side * __builtin_floorf(d / side + 0.5f); }
static inline float maxf(float a, float b) { return a > b ? a : b; }
/** Each box goes from the moment before to the one after at a time of its own. */
static inline float dice(const float *o, float brick, float side) { const int n = (int)(side / brick + 0.5f), x = (int)__builtin_floorf(o[0] / brick + 0.5f) & (n - 1), y = (int)__builtin_floorf(o[1] / brick + 0.5f) & (n - 1), z = (int)__builtin_floorf(o[2] / brick + 0.5f) & (n - 1); return (float)(int)((((u32)(x * 73856093) ^ (u32)(y * 19349663) ^ (u32)(z * 83492791)) * 0x9e3779b1u) >> 20) / 4096.0f; }
OUT u32 size_of(void) { return sizeof(All); }

/** The boxes in sight, sorted by depth (sixteen bits of it; those alike in the order they stand). */
OUT int look(All *a) {
  int n = 0;
  u32 *bins = a->bins; for (int i = 0; i < 65537; i++) bins[i] = 0;
  for (int k = 0; k < a->readings; k++) {
    Reading *g = &a->r[k]; const float half = g->brick / 2, round = half * 1.7320508f;
    for (u32 b = 0; b < g->boxes; b++) {
      if (g->fall && a->open <= 0) { float *f = g->fall + b * 4; if (f[0] + maxf(0, f[1]) + maxf(0, f[2]) + maxf(0, f[3]) <= 0) continue; }
      const float *o = g->box + b * 3;
      if (a->turned > 0 && a->turned < 1 && (dice(o, g->brick, a->side) < a->turned) != g->late) continue;
      const float x = nearest(o[0] + half - a->about[0], a->side) + a->about[0] - a->eye[0], y = nearest(o[1] + half - a->about[1], a->side) + a->about[1] - a->eye[1], z = nearest(o[2] + half - a->about[2], a->side) + a->about[2] - a->eye[2];
      const float d = x * a->ahead[0] + y * a->ahead[1] + z * a->ahead[2];
      if (d < a->near - round || d > a->last + round) continue;
      if (__builtin_fabsf(x * a->right[0] + y * a->right[1] + z * a->right[2]) - d * a->lens > round * a->sideX) continue;
      if (__builtin_fabsf(x * a->down[0] + y * a->down[1] + z * a->down[2]) - d * a->lensY > round * a->sideY) continue;
      const float f0 = 1 - ease((d - a->full0) / (a->gone0 - a->full0)), f1 = 1 - ease((d - a->full1) / (a->gone1 - a->full1));
      const float part = g->level == 0 ? 1 - g->held[b] * f0 : g->level == 1 ? f0 * (1 - g->held[b] * f1) : f0 * f1;
      if (part <= 0.004f) continue;
      u32 q = (u32)((d + 1) * 4681.0f); if (q > 65535) q = 65535;
      a->keys[n * 2] = q; a->keys[n * 2 + 1] = ((u32)k << 18) | b; a->part[n] = part; bins[q + 1]++; n++;
    }
  }
  for (int i = 0; i < 65536; i++) bins[i + 1] += bins[i];
  for (int i = 0; i < n; i++) a->order[bins[a->keys[i * 2]]++] = i;
  a->count = n;
  return n;
}

/** The points, each into one cell; from near to far, each by what still comes through there. */
OUT int lay(All *a) {
  int drawn = 0; const int w = a->w + 2; const float wu = a->w, wv = a->h, *worth = a->worth, *inks = a->ink, *glows = a->glow, *fade = a->fade, *cool = a->cool; float *net = a->net;
  const v128_t most = wasm_f32x4_make(1e30f, 1e30f, 1, 1e30f), M = wasm_f32x4_make(a->w * 0.5f, a->h * 0.5f, 0, 0), one = wasm_f32x4_splat(1);
  __builtin_memset(net, 0, (unsigned long)w * (a->h + 2) * 16);
  for (int j = 0; j < a->count; j++) {
    const u32 at = a->order[j], key = a->keys[at * 2 + 1], k = key >> 18, b = key & 262143;
    Reading *g = &a->r[k]; const float dot = g->brick / 1024.0f, half = g->brick / 2, *o = g->box + b * 3, part = a->part[at];
    const float X = nearest(o[0] + half - a->about[0], a->side) + a->about[0] - a->eye[0] - half, Y = nearest(o[1] + half - a->about[1], a->side) + a->about[1] - a->eye[1] - half, Z = nearest(o[2] + half - a->about[2], a->side) + a->about[2] - a->eye[2] - half;
    float m0 = 1, m1 = 0, m2 = 0, m3 = 0;
    if (a->open < 1) { const float come = a->open * a->open, shut = 1 - come, *f = g->fall + b * 4; m0 = come + shut * f[0]; m1 = shut * f[1] / 1024; m2 = shut * f[2] / 1024; m3 = shut * f[3] / 1024; }
    float c0 = -1, c1 = 0, c2 = 0, c3 = 0; int cuts = 0;
    if (a->has_cut) {
      c0 = a->cut[0] * (X + a->eye[0]) + a->cut[1] * (Y + a->eye[1]) + a->cut[2] * (Z + a->eye[2]) - a->cut[3]; c1 = a->cut[0] * dot; c2 = a->cut[1] * dot; c3 = a->cut[2] * dot;
      const float least = c0 + 1024 * ((c1 < 0 ? c1 : 0) + (c2 < 0 ? c2 : 0) + (c3 < 0 ? c3 : 0)), top = c0 + 1024 * (maxf(0, c1) + maxf(0, c2) + maxf(0, c3));
      if (least > 0) continue;
      cuts = top > 0;
    }
    // One step along each way of the box: right, down, ahead, and how much of the shape is drawn there.
    const v128_t EX = wasm_f32x4_make(a->right[0] * dot, a->down[0] * dot, a->ahead[0] * dot, m1), EY = wasm_f32x4_make(a->right[1] * dot, a->down[1] * dot, a->ahead[1] * dot, m2), EZ = wasm_f32x4_make(a->right[2] * dot, a->down[2] * dot, a->ahead[2] * dot, m3);
    v128_t O = wasm_f32x4_make(X * a->right[0] + Y * a->right[1] + Z * a->right[2], X * a->down[0] + Y * a->down[1] + Z * a->down[2], X * a->ahead[0] + Y * a->ahead[1] + Z * a->ahead[2], m0);
    O = wasm_f32x4_add(O, wasm_f32x4_mul(wasm_f32x4_splat(0.5f), wasm_f32x4_add(EX, wasm_f32x4_add(EY, EZ))));
    const u32 from = g->first[b], to = g->first[b + 1]; const u32 *places = g->at; const u8 *much = g->much, *folds = g->fold;
    for (u32 i = from; i < to; i++) {
      const u32 q = places[i]; const float x = (float)(int)(q & 1023), y = (float)(int)((q >> 10) & 1023), z = (float)(int)(q >> 20);
      if (cuts && c0 + c1 * (x + 0.5f) + c2 * (y + 0.5f) + c3 * (z + 0.5f) > 0) continue;
      const v128_t p = wasm_f32x4_add(wasm_f32x4_add(O, wasm_f32x4_mul(wasm_f32x4_splat(x), EX)), wasm_f32x4_add(wasm_f32x4_mul(wasm_f32x4_splat(y), EY), wasm_f32x4_mul(wasm_f32x4_splat(z), EZ)));
      const float z1 = wasm_f32x4_extract_lane(p, 2), m = wasm_f32x4_extract_lane(p, 3); if (z1 < 0.02f || m <= 0) continue;
      const float iz = 1 / z1; const v128_t uv = wasm_f32x4_add(wasm_f32x4_mul(p, wasm_f32x4_splat(iz * a->focal)), M);
      const float u = wasm_f32x4_extract_lane(uv, 0), v = wasm_f32x4_extract_lane(uv, 1); if (!(u >= 0 && v >= 0 && u < wu && v < wv)) continue;
      const int s = (int)(z1 * a->steps); const u32 f = folds[i];
      float li = worth[much[i]] * a->gain * iz * iz; if (li > a->dot) li = a->dot; li *= fade[s] * part; if (m < 1) li *= m;
      float *t = net + (((int)v + 1) * w + (int)u + 1) * 4; const v128_t have = wasm_v128_load(t); const float wi = inks[f] * cool[s];
      const v128_t own = wasm_f32x4_mul(wasm_f32x4_sub(one, wasm_i32x4_shuffle(have, have, 2, 2, 2, 2)), wasm_f32x4_mul(wasm_f32x4_splat(li), wasm_f32x4_make(1, wi, a->hide, 0)));
      wasm_v128_store(t, wasm_f32x4_pmin(wasm_f32x4_add(have, own), most));
      // A knot's point gives the four cells beside it a little.
      if (glows[f] > 0) { const v128_t G = wasm_f32x4_mul(own, wasm_f32x4_make(glows[f], glows[f], 0, 0)); float *n[4] = { t - 4, t + 4, t - w * 4, t + w * 4 }; for (int e = 0; e < 4; e++) wasm_v128_store(n[e], wasm_f32x4_add(wasm_v128_load(n[e]), G)); }
    }
    drawn += to - from;
  }
  return drawn;
}

static const float BAYER[16] = { 0.03125f, 0.53125f, 0.15625f, 0.65625f, 0.78125f, 0.28125f, 0.90625f, 0.40625f, 0.21875f, 0.71875f, 0.09375f, 0.59375f, 0.96875f, 0.46875f, 0.84375f, 0.34375f };
/** That in the dyes. */
OUT void ink(All *a) {
  const float top = a->inks - 1; const int wide = a->tones + 2, w = a->w; u32 *px = a->pixels;
  for (int y = 0; y < a->h; y++) { const float *s = a->net + ((y + 1) * (w + 2) + 1) * 4, *dots = BAYER + (y & 3) * 4; for (int x = 0; x < w; x++, s += 4, px++) {
    const float all = s[0], l = all < a->cap ? all : a->cap; if (all <= 1e-6f) { *px = a->table[(int)(a->roll[0] + dots[x & 3])]; continue; }
    const int j = l < 7.99f ? (int)(l * 256) : 2047; const float c = (s[1] / all + a->thick[j]) * top;
    *px = a->table[(c < top ? (int)c : (int)top) * wide + (int)(a->roll[j] + dots[x & 3])];
  } }
}
