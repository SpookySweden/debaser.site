/*
 * THE WEB IN DEPTH, the kernel of its picture: the sums of `lay`, `together` and `ink` in app/lib/backdrops/cyclical/web-paint.ts, four at a time. That file says what they mean and
 * is what they are held against (Temp/check-omega-web-depth.cjs). Nothing is borrowed: no library, no memory of its own but what the page lays out.
 * Built by `node scripts/web-kernel/build.cjs` (clang) into web-kernel.ts.
 */
#include <wasm_simd128.h>
typedef unsigned int u32;
typedef unsigned char u8;
typedef struct { u32 *at; u8 *much, *warm, *fold; float *box; u32 *first, *dense; float *held, *fall; u32 *seen; float *light, *hide, *ink, *heat, *gold; u32 boxes; float cube, haze, brick; int level, late; } Reading;
typedef struct {
  float eye[3], right[3], down[3], ahead[3], about[3], cut[4];
  float focal, lens, lensY, sideX, sideY, near, last, open, side, wide, steps;
  float full0, gone0, full1, gone1, soft0, soft1, gold0, gold1, gold_left, bound1, bound2, found_near, found_far, inks;
  float turned;
  int w, h, readings, has_cut, tones, count;
  Reading r[8];
  float *fade, *cool; u32 *keys, *order, *bins; float *part;
  float *net[3][6]; int nw[6], nh[6]; int used[3][6];
  float *sum; /* one row */ float *roll; u32 *table; u32 *pixels; int *lift; float *gild; float glow;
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
  int n = 0; float lo = 1e9f, hi = 0;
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
      const float keen = 1 - ease((g->cube / (maxf(0.02f, d) * a->lensY * 1.7777778f) - a->soft0) / (a->soft1 - a->soft0));
      const float part = keen * (g->level == 0 ? 1 - g->held[b] * f0 : g->level == 1 ? f0 * (1 - g->held[b] * f1) : f0 * f1);
      if (part <= 0.004f) continue;
      if (d < lo) lo = d;
      if (d > hi) hi = d;
      u32 q = (u32)((d + 1) * 4681.0f); if (q > 65535) q = 65535;
      a->keys[n * 2] = q; a->keys[n * 2 + 1] = ((u32)k << 18) | b; a->part[n] = part; bins[q + 1]++; n++;
    }
  }
  for (int i = 0; i < 65536; i++) bins[i + 1] += bins[i];
  for (int i = 0; i < n; i++) a->order[bins[a->keys[i * 2]]++] = i;
  a->found_near = lo; a->found_far = hi; a->count = n;
  return n;
}

OUT int lay(All *a) {
  int drawn = 0;
  const v128_t one = wasm_f32x4_splat(1), most = wasm_f32x4_make(1e30f, 1e30f, 1, 1e30f);
  for (int j = 0; j < a->count; j++) {
    const u32 at = a->order[j], key = a->keys[at * 2 + 1], k = key >> 18, b = key & 262143;
    const float part = a->part[at];
    Reading *g = &a->r[k]; const float dot = g->brick / 1024.0f, half = g->brick / 2, *o = g->box + b * 3;
    const float X = nearest(o[0] + half - a->about[0], a->side) + a->about[0] - a->eye[0] - half, Y = nearest(o[1] + half - a->about[1], a->side) + a->about[1] - a->eye[1] - half, Z = nearest(o[2] + half - a->about[2], a->side) + a->about[2] - a->eye[2] - half;
    const float d = (X + half) * a->ahead[0] + (Y + half) * a->ahead[1] + (Z + half) * a->ahead[2];
    const float warmth = 1 - (1 - a->gold_left) * ease((g->cube / (maxf(0.02f, d) * a->lensY * 1.7777778f) - a->gold0) / (a->gold1 - a->gold0));
    const int deep = d < a->bound1 ? 0 : d < a->bound2 ? 1 : 2;
    float m0 = 1, m1 = 0, m2 = 0, m3 = 0;
    if (g->fall && a->open < 1) { const float come = a->open * a->open, shut = 1 - come, *f = g->fall + b * 4; m0 = come + shut * f[0]; m1 = shut * f[1] / 1024; m2 = shut * f[2] / 1024; m3 = shut * f[3] / 1024; }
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
    const u32 begin = g->first[b], own = begin + g->dense[b], end = g->first[b + 1];
    for (int pass = 0; pass < 2; pass++) {
      const u32 from = pass ? own : begin, to = pass ? end : a->open <= 0 ? begin + g->seen[b] : own;
      if (from == to) continue;
      const float size = pass ? g->haze : g->cube; const int table = pass ? 256 : 0;
      float cells = size * a->focal / maxf(a->near, d - half) / a->wide, shrink = 1; int net = 0;
      while (cells > 1 && net < 5) { cells *= 0.5f; shrink *= 0.5f; net++; }
      float *L = a->net[deep][net]; const int nw = a->nw[net], nh = a->nh[net]; a->used[deep][net] = 1;
      const float f = a->focal * shrink, area = size * size * f * f * part, wu = nw - 1, wv = nh - 1;
      const v128_t M = wasm_f32x4_make(a->w * 0.5f * shrink + 0.5f, a->h * 0.5f * shrink + 0.5f, 0, 0);
      const float *light = g->light + table, *hide = g->hide + table, *ink = g->ink + table, *heat = g->heat, *gold = g->gold, *fade = a->fade, *cool = a->cool;
      for (u32 i = from; i < to; i++) {
        const u32 q = g->at[i];
        const float x = (float)(int)(q & 1023), y = (float)(int)((q >> 10) & 1023), z = (float)(int)(q >> 20);
        if (cuts && c0 + c1 * (x + 0.5f) + c2 * (y + 0.5f) + c3 * (z + 0.5f) > 0) continue;
        const v128_t p = wasm_f32x4_add(wasm_f32x4_add(O, wasm_f32x4_mul(wasm_f32x4_splat(x), EX)), wasm_f32x4_add(wasm_f32x4_mul(wasm_f32x4_splat(y), EY), wasm_f32x4_mul(wasm_f32x4_splat(z), EZ)));
        const float z1 = wasm_f32x4_extract_lane(p, 2), m = wasm_f32x4_extract_lane(p, 3);
        if (z1 < 0.02f || m <= 0) continue;
        const float iz = 1 / z1; const v128_t uv = wasm_f32x4_add(wasm_f32x4_mul(p, wasm_f32x4_splat(iz * f)), M);
        const float u = wasm_f32x4_extract_lane(uv, 0), v = wasm_f32x4_extract_lane(uv, 1);
        if (!(u > 0 && v > 0 && u < wu && v < wv)) continue;
        const int s = (int)(z1 * a->steps), fold = g->fold[i], raw = g->much[i] + (pass ? 0 : a->lift[fold]), e = raw < 0 ? 0 : raw > 255 ? 255 : raw;
        float there = area * iz * iz * fade[s]; if (m < 1) there *= m;
        if (there <= 0) continue;
        const int c = (int)u, r = (int)v; const float fu = u - c, fv = v - r;
        const float li = light[e], gilt = pass ? 0 : a->gild[fold] * gold[e], wi = (ink[e] + heat[g->warm[i]] + gilt) * cool[s] * warmth;
        const v128_t E = wasm_f32x4_mul(wasm_f32x4_make(li, li * wi, hide[e], 0), wasm_f32x4_splat(there)), right = wasm_f32x4_mul(E, wasm_f32x4_splat(fu)), left = wasm_f32x4_sub(E, right), low = wasm_f32x4_splat(fv), high = wasm_f32x4_splat(1 - fv);
        float *t = L + (r * nw + c) * 4, *n = t + nw * 4;
        // (Each of the four cells it lies over: its light by what still comes through there. No grain hides more than a cell's worth.)
        #define CELL(at, w) { const v128_t have = wasm_v128_load(at); wasm_v128_store(at, wasm_f32x4_pmin(wasm_f32x4_add(have, wasm_f32x4_mul(wasm_f32x4_sub(one, wasm_i32x4_shuffle(have, have, 2, 2, 2, 2)), w)), most)); }
        // A knot has a small glow about it, on the next coarser net.
        if (gilt > 0 && net < 5) {
          a->used[deep][net + 1] = 1;
          const float gu = (u - 0.5f) * 0.5f + 0.5f, gv = (v - 0.5f) * 0.5f + 0.5f, gl = there * li * gilt * a->glow; const int gc = (int)gu, gr = (int)gv, gw = a->nw[net + 1]; const float gx = gu - gc, gy = gv - gr;
          float *b0 = a->net[deep][net + 1] + (gr * gw + gc) * 4; const v128_t G = wasm_f32x4_make(gl, gl * wi, 0, 0);
          #define GLOW(at, w) wasm_v128_store(at, wasm_f32x4_add(wasm_v128_load(at), wasm_f32x4_mul(G, wasm_f32x4_splat(w))));
          GLOW(b0, (1 - gx) * (1 - gy)) GLOW(b0 + 4, gx * (1 - gy)) GLOW(b0 + gw * 4, (1 - gx) * gy) GLOW(b0 + gw * 4 + 4, gx * gy)
        }
        CELL(t, wasm_f32x4_mul(left, high)) CELL(t + 4, wasm_f32x4_mul(right, high)) CELL(n, wasm_f32x4_mul(left, low)) CELL(n + 4, wasm_f32x4_mul(right, low))
      }
      drawn += to - from;
    }
  }
  return drawn;
}

/** One row of a finer net with what lies on the next coarser one put before it. */
static inline void under_row(const float *F, int fw, float *o, int bw, int y, int bare) {
  const v128_t one = wasm_f32x4_splat(1), fv = wasm_f32x4_splat(y & 1 ? 0.75f : 0.25f), gv = wasm_f32x4_splat(y & 1 ? 0.25f : 0.75f), part = wasm_f32x4_splat(0.25f);
  const float *p = F + (y >> 1) * fw * 4, *q = p + fw * 4;
  v128_t left = wasm_f32x4_add(wasm_f32x4_mul(wasm_v128_load(p), gv), wasm_f32x4_mul(wasm_v128_load(q), fv));
  for (int x = 0; x < bw; x += 2, o += 8) {
    const int i = ((x >> 1) + 1) * 4;
    const v128_t right = wasm_f32x4_add(wasm_f32x4_mul(wasm_v128_load(p + i), gv), wasm_f32x4_mul(wasm_v128_load(q + i), fv)), quarter = wasm_f32x4_mul(wasm_f32x4_sub(right, left), part);
    v128_t c = wasm_f32x4_add(left, quarter), e = wasm_f32x4_sub(right, quarter);
    if (!bare) { c = wasm_f32x4_add(c, wasm_f32x4_mul(wasm_v128_load(o), wasm_f32x4_sub(one, wasm_i32x4_shuffle(c, c, 2, 2, 2, 2)))); if (x + 1 < bw) e = wasm_f32x4_add(e, wasm_f32x4_mul(wasm_v128_load(o + 4), wasm_f32x4_sub(one, wasm_i32x4_shuffle(e, e, 2, 2, 2, 2)))); }
    wasm_v128_store(o, c); if (x + 1 < bw) wasm_v128_store(o + 4, e);
    left = right;
  }
}
static const float BAYER[16] = { 0.03125f, 0.53125f, 0.15625f, 0.65625f, 0.78125f, 0.28125f, 0.90625f, 0.40625f, 0.21875f, 0.71875f, 0.09375f, 0.59375f, 0.96875f, 0.46875f, 0.84375f, 0.34375f };
/** The nets laid on one another, and that in the dyes: the coarse ones first, each into the next; then the finest a row at a time, all the depth's parts of it, so that a row is done with before the next is begun. Cleared for the next picture. */
OUT void ink(All *a) {
  const v128_t one = wasm_f32x4_splat(1); const int w = a->w, h = a->h, nw = a->nw[0], cw = a->nw[1]; int coarse[3], fine[3];
  for (int deep = 0; deep < 3; deep++) {
    int k = 5; while (k >= 0 && !a->used[deep][k]) k--;
    for (; k > 1; k--) { const int fw = a->nw[k], bw = a->nw[k - 1], bh = a->nh[k - 1], bare = !a->used[deep][k - 1]; for (int y = 0; y < bh; y++) under_row(a->net[deep][k], fw, a->net[deep][k - 1] + y * bw * 4, bw, y, bare); __builtin_memset(a->net[deep][k], 0, (unsigned long)fw * a->nh[k] * 16); a->used[deep][k] = 0; a->used[deep][k - 1] = 1; }
    coarse[deep] = a->used[deep][1]; fine[deep] = a->used[deep][0];
  }
  const float top = a->inks - 1; const int wide = a->tones + 2; u32 *px = a->pixels; float *row = a->sum;
  for (int y = 0; y < h; y++) {
    __builtin_memset(row, 0, (unsigned long)w * 16);
    for (int deep = 2; deep >= 0; deep--) {
      if (!coarse[deep] && !fine[deep]) continue;
      float *N = a->net[deep][0] + (y + 1) * nw * 4;
      if (coarse[deep]) under_row(a->net[deep][1], cw, N, nw, y + 1, !fine[deep]);
      const float *p = N + 4; float *s = row; for (int x = 0; x < w; x++, p += 4, s += 4) { const v128_t c = wasm_v128_load(p); wasm_v128_store(s, wasm_f32x4_add(c, wasm_f32x4_mul(wasm_v128_load(s), wasm_f32x4_sub(one, wasm_i32x4_shuffle(c, c, 2, 2, 2, 2))))); }
      __builtin_memset(N, 0, (unsigned long)nw * 16);
    }
    const float *s = row, *dots = BAYER + (y & 3) * 4;
    for (int x = 0; x < w; x++, s += 4, px++) {
      const float l = s[0]; if (l <= 1e-6f) { *px = a->table[(int)(a->roll[0] + dots[x & 3])]; continue; }
      const float c = s[1] / l * top;
      const float t = a->roll[l < 7.99f ? (int)(l * 256) : 2047] + dots[x & 3];
      *px = a->table[(c < top ? (int)c : (int)top) * wide + (int)t];
    }
  }
  for (int deep = 0; deep < 3; deep++) {
    if (coarse[deep]) __builtin_memset(a->net[deep][1], 0, (unsigned long)cw * a->nh[1] * 16);
    // (Its margin, which no picture shows.)
    if (fine[deep]) { float *N = a->net[deep][0]; __builtin_memset(N, 0, (unsigned long)nw * 16); __builtin_memset(N + (h + 1) * nw * 4, 0, (unsigned long)nw * (a->nh[0] - h - 1) * 16); }
    a->used[deep][0] = a->used[deep][1] = 0;
  }
}
