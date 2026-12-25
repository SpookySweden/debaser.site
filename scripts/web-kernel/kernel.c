/*
 * THE WEB IN DEPTH, the kernel of its picture: the sums of `lay` and `ink` in app/lib/backdrops/cyclical/web-paint.ts, four at a time. That file says what they mean and
 * is what they are held against (Temp/check-omega-web-depth.cjs). Nothing is borrowed: no library, no memory of its own but what the page lays out.
 * Built by `node scripts/web-kernel/build.cjs` (clang) into web-kernel.ts.
 */
#include <wasm_simd128.h>
typedef unsigned int u32;
typedef unsigned char u8;
typedef struct { u32 *at; u8 *much, *fold; float *box; u32 *first; float *held, *fall; u32 boxes; float brick; int level, late; /** Where each point goes from here (three tens of bits, 128ths of a box, 512 is none; 0: they stand), how far on its way it is, and the farthest any goes. */ u32 *go; float runs, wide; /** Along what each lies and how far each way (as `go`; 0: they are dots). */ u32 *way; } Reading;
typedef struct {
  float eye[3], right[3], down[3], ahead[3], about[3], cut[4];
  float focal, lens, lensY, sideX, sideY, near, last, open, side, steps;
  float full0, gone0, full1, gone1, inks, turned, gain, dot, hide, cap, all[3], budget, fewer, measure;
  int w, h, readings, has_cut, tones, count;
  Reading r[8];
  float *fade, *cool, *there, *worth, *ink, *glow, *thick; u32 *keys, *order, *bins; float *part; float *net; float *roll; u32 *table; u32 *pixels;
  /** 1: laid on what is there already (a finer run's points, each run in a measure of its own). */ int on;
  /** How many cells in a row a point of a strand lies in at most. */ int row;
  /** A cell is no warmer than `lone` with no light about it, as warm as it will with `crowd` times its own in the eight beside it (`LONE` in web-cast.ts); 0: as warm as it is. */
  float lone, crowd;
} All;
#define OUT __attribute__((visibility("default")))
static inline float ease(float t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
static inline float nearest(float d, float side) { return d - side * __builtin_floorf(d / side + 0.5f); }
static inline float maxf(float a, float b) { return a > b ? a : b; }
/** Each box goes from the moment before to the one after at a time of its own. */
static inline float dice(const float *o, float brick, float side) { const int n = (int)(side / brick + 0.5f), x = (int)__builtin_floorf(o[0] / brick + 0.5f) & (n - 1), y = (int)__builtin_floorf(o[1] / brick + 0.5f) & (n - 1), z = (int)__builtin_floorf(o[2] / brick + 0.5f) & (n - 1); return (float)(int)((((u32)(x * 73856093) ^ (u32)(y * 19349663) ^ (u32)(z * 83492791)) * 0x9e3779b1u) >> 20) / 4096.0f; }
static inline float log2of(float v) { union { float f; u32 i; } a = { v }; int e = (int)(a.i >> 23) - 127; a.i = (a.i & 0x7fffff) | 0x3f800000; if (a.f > 1.41421356f) { a.f *= 0.5f; e++; } const float t = (a.f - 1) / (a.f + 1), t2 = t * t; return e + 2.88539008f * t * (1 + t2 * (0.33333333f + t2 * (0.2f + t2 * 0.142857143f))); }
/** Two to the minus e, for e from 0 to 24. */
static inline float half_of(float e) { const int n = (int)e; const float t = (e - n) * -0.69314718f; union { u32 i; float f; } a = { (u32)(127 - n) << 23 }; return a.f * (1 + t * (1 + t * (0.5f + t * (0.16666667f + t * 0.041666667f)))); }
static inline float thin_at(const All *a, int level, float d, float part) { return maxf(0, 2 * log2of(maxf(1e-6f, d) / a->all[level])) - (part < 1 ? log2of(part) : 0); }
OUT u32 size_of(void) { return sizeof(All); }

/** The boxes in sight, sorted by depth (sixteen bits of it; those alike in the order they stand). */
OUT int look(All *a) {
  int n = 0; double sum = 0;
  u32 *bins = a->bins; for (int i = 0; i < 65537; i++) bins[i] = 0;
  for (int k = 0; k < a->readings; k++) {
    Reading *g = &a->r[k]; const float half = g->brick / 2, round = half * 1.7320508f + g->wide;
    for (u32 b = 0; b < g->boxes; b++) {
      if (g->fall && a->open <= 0) { float *f = g->fall + b * 4; if (f[0] + maxf(0, f[1]) + maxf(0, f[2]) + maxf(0, f[3]) <= 0) continue; }
      const float *o = g->box + b * 3;
      if ((dice(o, g->brick, a->side) < a->turned) != g->late) continue;
      const float x = nearest(o[0] + half - a->about[0], a->side) + a->about[0] - a->eye[0], y = nearest(o[1] + half - a->about[1], a->side) + a->about[1] - a->eye[1], z = nearest(o[2] + half - a->about[2], a->side) + a->about[2] - a->eye[2];
      const float d = x * a->ahead[0] + y * a->ahead[1] + z * a->ahead[2];
      if (d < a->near - round || d > a->last + round) continue;
      if (__builtin_fabsf(x * a->right[0] + y * a->right[1] + z * a->right[2]) - d * a->lens > round * a->sideX) continue;
      if (__builtin_fabsf(x * a->down[0] + y * a->down[1] + z * a->down[2]) - d * a->lensY > round * a->sideY) continue;
      const float f0 = 1 - ease((d - a->full0) / (a->gone0 - a->full0)), f1 = 1 - ease((d - a->full1) / (a->gone1 - a->full1));
      const float ox = __builtin_fabsf(x + a->eye[0] - a->about[0]), oy = __builtin_fabsf(y + a->eye[1] - a->about[1]), oz = __builtin_fabsf(z + a->eye[2] - a->about[2]);
      const float part = ease((a->side / 2 - maxf(ox, maxf(oy, oz))) / 0.14f) * (g->level == 0 ? 1 - g->held[b] * f0 : g->level == 1 ? f0 * (1 - g->held[b] * f1) : f0 * f1);
      if (part <= 0.004f) continue;
      u32 q = (u32)((d + 1) * 4681.0f); if (q > 65535) q = 65535;
      a->keys[n * 2] = q; a->keys[n * 2 + 1] = ((u32)k << 18) | b; a->part[n] = part; sum += (g->first[b * 7 + 7] - g->first[b * 7]) * half_of(thin_at(a, g->level, d, part)); bins[q + 1]++; n++;
    }
  }
  for (int i = 0; i < 65536; i++) bins[i + 1] += bins[i];
  for (int i = 0; i < n; i++) a->order[bins[a->keys[i * 2]]++] = i;
  a->count = n; a->fewer = sum > a->budget ? log2of((float)sum / a->budget) : 0;
  return n;
}

/** The points, each into one cell; from near to far, each by what still comes through there. */
OUT int lay(All *a) {
  int drawn = 0; const int w = a->w + 2; const float wu = a->w, wv = a->h, *worth = a->worth, *inks = a->ink, *glows = a->glow, *fade = a->fade, *cool = a->cool, *there = a->there; float *net = a->net;
  const v128_t MU = wasm_f32x4_splat(a->w * 0.5f), MV = wasm_f32x4_splat(a->h * 0.5f), WU = wasm_f32x4_splat(wu), WV = wasm_f32x4_splat(wv), none = wasm_f32x4_splat(0), one = wasm_f32x4_splat(1), least1 = wasm_f32x4_splat(0.02f), steps = wasm_f32x4_splat(a->steps), across = wasm_i32x4_splat(w);
  const float hide = a->hide;
  if (!a->on) __builtin_memset(net, 0, (unsigned long)w * (a->h + 2) * 16);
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
    // One step along each way of the box: right, down, ahead, and how much of the shape is drawn there; four points at a time.
    #define STEP(v, k) const v128_t v##x = wasm_f32x4_splat(a->v[0] * dot * (k)), v##y = wasm_f32x4_splat(a->v[1] * dot * (k)), v##z = wasm_f32x4_splat(a->v[2] * dot * (k)), v##0 = wasm_f32x4_splat((X * a->v[0] + Y * a->v[1] + Z * a->v[2] + 0.5f * dot * (a->v[0] + a->v[1] + a->v[2])) * (k));
    STEP(right, a->focal) STEP(down, a->focal) STEP(ahead, 1)
    const v128_t M0 = wasm_f32x4_splat(m0 + 0.5f * (m1 + m2 + m3)), M1 = wasm_f32x4_splat(m1), M2 = wasm_f32x4_splat(m2), M3 = wasm_f32x4_splat(m3), C0 = wasm_f32x4_splat(c0 + 0.5f * (c1 + c2 + c3)), C1 = wasm_f32x4_splat(c1), C2 = wasm_f32x4_splat(c2), C3 = wasm_f32x4_splat(c3);
    // From far the first few stand for all (`ranksAt`).
    const float d = (X + half) * a->ahead[0] + (Y + half) * a->ahead[1] + (Z + half) * a->ahead[2]; float e = thin_at(a, g->level, d, part) + a->fewer, worthy = 1, next = 0; int whole = 7;
    if (e > 0) { if (e > 6) e = 6; const int r = (int)e; next = 1 - (e - r); whole = 6 - r; worthy = (float)(2 << r) / (1 + next); }
    const float gain = a->gain * worthy;
    const u32 from = g->first[b * 7], own1 = g->first[b * 7 + whole], to = next > 0 ? g->first[b * 7 + whole + 1] : own1; const u32 *places = g->at, *goes = g->go, *ways = g->way; const v128_t runs = wasm_f32x4_splat(g->runs * 8), none512 = wasm_f32x4_splat(512); const u8 *much = g->much, *folds = g->fold;
    for (u32 i4 = from; i4 < to; i4 += 4) {
      const v128_t q = wasm_v128_load(places + i4), low = wasm_i32x4_splat(1023); v128_t x = wasm_f32x4_convert_i32x4(wasm_v128_and(q, low)), y = wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(q, 10), low)), z = wasm_f32x4_convert_i32x4(wasm_u32x4_shr(q, 20));
      if (goes) { const v128_t p = wasm_v128_load(goes + i4); x = wasm_f32x4_add(x, wasm_f32x4_mul(runs, wasm_f32x4_sub(wasm_f32x4_convert_i32x4(wasm_v128_and(p, low)), none512))); y = wasm_f32x4_add(y, wasm_f32x4_mul(runs, wasm_f32x4_sub(wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(p, 10), low)), none512))); z = wasm_f32x4_add(z, wasm_f32x4_mul(runs, wasm_f32x4_sub(wasm_f32x4_convert_i32x4(wasm_u32x4_shr(p, 20)), none512))); }
      #define ALONG(o, p, q1, r) wasm_f32x4_add(wasm_f32x4_add(o, wasm_f32x4_mul(x, p)), wasm_f32x4_add(wasm_f32x4_mul(y, q1), wasm_f32x4_mul(z, r)))
      const v128_t far = ALONG(ahead0, aheadx, aheady, aheadz), iz = wasm_f32x4_div(one, far), u = wasm_f32x4_add(wasm_f32x4_mul(ALONG(right0, rightx, righty, rightz), iz), MU), v = wasm_f32x4_add(wasm_f32x4_mul(ALONG(down0, downx, downy, downz), iz), MV), m = ALONG(M0, M1, M2, M3);
      v128_t in = wasm_v128_and(wasm_v128_and(wasm_v128_and(wasm_f32x4_ge(u, none), wasm_f32x4_lt(u, WU)), wasm_v128_and(wasm_f32x4_ge(v, none), wasm_f32x4_lt(v, WV))), wasm_v128_and(wasm_f32x4_ge(far, least1), wasm_f32x4_gt(m, none)));
      if (cuts) in = wasm_v128_and(in, wasm_f32x4_le(ALONG(C0, C1, C2, C3), none));
      int left = wasm_i32x4_bitmask(in); if (to - i4 < 4) left &= (1 << (to - i4)) - 1; if (left == 0) continue;
      int S[4], O[4]; float G[4], P[4], D[4], U[4], VV[4], DU[4], DV[4]; wasm_v128_store(D, far);
      wasm_v128_store(S, wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_mul(far, steps))); wasm_v128_store(O, wasm_i32x4_add(wasm_i32x4_mul(wasm_i32x4_trunc_sat_f32x4(v), across), wasm_i32x4_trunc_sat_f32x4(u)));
      wasm_v128_store(G, wasm_f32x4_mul(wasm_f32x4_mul(iz, iz), wasm_f32x4_splat(gain))); wasm_v128_store(P, wasm_f32x4_mul(wasm_f32x4_pmin(m, one), wasm_f32x4_splat(part)));
      if (ways) {
        const v128_t p = wasm_v128_load(ways + i4), eight = wasm_f32x4_splat(8), dx = wasm_f32x4_mul(eight, wasm_f32x4_sub(wasm_f32x4_convert_i32x4(wasm_v128_and(p, low)), none512)), dy = wasm_f32x4_mul(eight, wasm_f32x4_sub(wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(p, 10), low)), none512)), dz = wasm_f32x4_mul(eight, wasm_f32x4_sub(wasm_f32x4_convert_i32x4(wasm_u32x4_shr(p, 20)), none512));
        #define TURN(c, d1, e1) wasm_f32x4_add(wasm_f32x4_add(wasm_f32x4_mul(dx, c), wasm_f32x4_mul(dy, d1)), wasm_f32x4_mul(dz, e1))
        const v128_t da = TURN(aheadx, aheady, aheadz);
        wasm_v128_store(U, u); wasm_v128_store(VV, v);
        wasm_v128_store(DU, wasm_f32x4_mul(wasm_f32x4_sub(TURN(rightx, righty, rightz), wasm_f32x4_mul(wasm_f32x4_sub(u, MU), da)), iz)); wasm_v128_store(DV, wasm_f32x4_mul(wasm_f32x4_sub(TURN(downx, downy, downz), wasm_f32x4_mul(wasm_f32x4_sub(v, MV), da)), iz));
      }
      do {
        const int e4 = __builtin_ctz(left); left &= left - 1; const u32 i = i4 + e4;
        float *t = net + (O[e4] + w + 1) * 4; const float through = 1 - t[2]; if (through <= 0 && !ways) continue;
        const int s = S[e4]; const u32 f = folds[i]; float li = worth[much[i]] * G[e4]; if (li > a->dot) li = a->dot; li *= P[e4]; if (i >= own1) li *= next;
        if (ways) {
          // A point of a strand is as long as the room it fills: up to `row` cells in a row, the same light in all.
          const float du = DU[e4], dv = DV[e4], au = du < 0 ? -du : du, av = dv < 0 ? -dv : dv, long1 = au > av ? au : av; int k = (int)(2 * long1 + 0.5f); if (k > a->row) k = a->row;
          if (k > 1) {
            const float by = 1.0f / k, shrink = 2 * long1 > a->row ? a->row * 0.5f / long1 : 1; li *= by;
            const float own = li * fade[s]; const v128_t lays = wasm_f32x4_make(own, own * inks[f] * cool[s], li * hide * there[s], own * D[e4] * a->measure);
            const float sx = 2 * du * shrink * by, sy = 2 * dv * shrink * by; float x1 = U[e4] + du * shrink * (by - 1), y1 = VV[e4] + dv * shrink * (by - 1);
            for (int c = 0; c < k; c++, x1 += sx, y1 += sy) { if (!(x1 >= 0 && y1 >= 0 && x1 < wu && y1 < wv)) continue; float *t1 = net + (((int)y1 + 1) * w + (int)x1 + 1) * 4; const v128_t was = wasm_v128_load(t1); const float open1 = 1 - wasm_f32x4_extract_lane(was, 2); if (open1 > 0) wasm_v128_store(t1, wasm_f32x4_add(was, wasm_f32x4_mul(lays, wasm_f32x4_splat(open1)))); }
            continue;
          }
          if (through <= 0) continue;
        }
        const float own = through * li * fade[s], warm = own * inks[f] * cool[s], glow = glows[f]; t[0] += own; t[1] += warm; t[3] += own * D[e4] * a->measure; t[2] += through * li * hide * there[s];
        // A knot's point gives the four cells beside it a little.
        if (glow > 0) { const float g0 = own * glow, g1 = warm * glow; t[-4] += g0; t[-3] += g1; t[4] += g0; t[5] += g1; t[-w * 4] += g0; t[1 - w * 4] += g1; t[w * 4] += g0; t[1 + w * 4] += g1; }
      } while (left);
    }
    drawn += to - from;
  }
  return drawn;
}

/** Galaxies light the gas near them: `stars` five each (where, light, age, how far off). `lit`: room for three numbers a cell. A cell's gas is as far off as its points are in the mean, by their light; what lies far before or behind a galaxy gets nothing. The gas's own light goes down to `dim` of it. No cell gets more than `most` by this alone. */
#define REACH 8
OUT void glow(All *a, const float *stars, int count, float *lit, float focal, float dim, float much, float most) {
  const int w = a->w + 2, cells = w * (a->h + 2); float *net = a->net;
  for (int i = 0; i < cells; i++) { const float g = net[i * 4]; lit[i * 3] = 0; lit[i * 3 + 1] = 0; const float r = __builtin_sqrtf(g < 1 ? g : 1); lit[i * 3 + 2] = r * __builtin_sqrtf(r); }
  for (int s = 0; s < count; s++, stars += 5) {
    const int x = (int)stars[0] + 1, y = (int)stars[1] + 1; const float per = focal / stars[4], light = stars[2] * much * maxf(0, 1 - net[(y * w + x) * 4 + 2]), age = stars[3], warm = 0.16f + 0.62f * age;
    for (int v = -REACH; v <= REACH; v++) { if (y + v < 1 || y + v > a->h) continue; for (int u = -REACH; u <= REACH; u++) {
      if (x + u < 1 || x + u > a->w) continue; const float flat = u * u + v * v; if (flat >= REACH * REACH) continue;
      const int o = (y + v) * w + x + u; const float g = net[o * 4]; if (g <= 1e-6f) continue;
      const float deep = (net[o * 4 + 3] / g - stars[4]) * per, d = flat + deep * deep; if (d >= REACH * REACH) continue;
      const float end = 1 - d / (REACH * REACH), add = light * lit[o * 3 + 2] / (6 + d) * end * end; lit[o * 3] += add; lit[o * 3 + 1] += add * warm;
    } }
  }
  for (int i = 0; i < cells; i++) { float *t = net + i * 4; const float l = lit[i * 3], by = l > 0 ? most * l / (most + l) / l : 0; t[0] = t[0] * dim + l * by; t[1] = t[1] * dim + lit[i * 3 + 1] * by; }
}

static const float BAYER[16] = { 0.03125f, 0.53125f, 0.15625f, 0.65625f, 0.78125f, 0.28125f, 0.90625f, 0.40625f, 0.21875f, 0.71875f, 0.09375f, 0.59375f, 0.96875f, 0.46875f, 0.84375f, 0.34375f };
/** That in the dyes. */
OUT void ink(All *a) {
  const float top = a->inks - 1; const int wide = a->tones + 2, w = a->w; u32 *px = a->pixels;
  for (int y = 0; y < a->h; y++) { const float *s = a->net + ((y + 1) * (w + 2) + 1) * 4, *dots = BAYER + (y & 3) * 4; for (int x = 0; x < w; x++, s += 4, px++) {
    const float all = s[0], l = all < a->cap ? all : a->cap; if (all <= 1e-6f) { *px = a->table[(int)(a->roll[0] + dots[x & 3])]; continue; }
    const int j = l < 7.99f ? (int)(l * 256) : 2047; float warm = s[1] / all;
    if (a->lone > 0 && warm > a->lone) { const float *u = s - (w + 2) * 4, *d = s + (w + 2) * 4, near = (s[-4] + s[4] + u[-4] + u[0] + u[4] + d[-4] + d[0] + d[4]) / (a->crowd * all); if (near < 1 && warm > a->lone + (1 - a->lone) * near) warm = a->lone + (1 - a->lone) * near; }
    const float c = (warm + a->thick[j]) * top;
    *px = a->table[(c < top ? (int)c : (int)top) * wide + (int)(a->roll[j] + dots[x & 3])];
  } }
}
