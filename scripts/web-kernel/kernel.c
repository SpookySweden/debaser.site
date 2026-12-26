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
  /** THE GLIDE (web-glide.ts): four numbers a place, places each way, where the first lies and so many to a map width, how far on their way the points are; `strays`: the farthest any goes. 0: they stand. */
  const float *glide; int gx, gy, gz; float from[3], per, glides, strays;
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
    Reading *g = &a->r[k]; const float half = g->brick / 2, round = half * 1.7320508f + g->wide + a->strays;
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

/** How far each corner of a box goes by the glide's field, made ready to be read anywhere in the box: neighbours share their corners, so nothing tears between them. */
static void field_in(const All *a, const float *o, float brick, float half, v128_t out[8][3]) {
  const int n[3] = { a->gx, a->gy, a->gz }; int i0[3][2]; float t[3][2], c[8][3]; const float by = a->glides * 1024 / brick;
  for (int q = 0; q < 3; q++) for (int e = 0; e < 2; e++) {
    // (Where it lies among the field's places, by the shortest way round to their middle.)
    float u = (nearest(o[q] + half - a->from[q] - (n[q] - 1) * 0.5f / a->per, a->side) - half + e * brick) * a->per + (n[q] - 1) * 0.5f;
    u = u < 0 ? 0 : u > n[q] - 1.001f ? n[q] - 1.001f : u; i0[q][e] = (int)u; t[q][e] = u - i0[q][e];
  }
  for (int k = 0; k < 8; k++) { const int x = k & 1, y = (k >> 1) & 1, z = k >> 2; const float *f = a->glide + ((i0[2][z] * n[1] + i0[1][y]) * n[0] + i0[0][x]) * 4;
    for (int q = 0; q < 3; q++) { c[k][q] = 0; for (int e = 0; e < 8; e++) c[k][q] += f[(((e >> 2) * n[1] + ((e >> 1) & 1)) * n[0] + (e & 1)) * 4 + q] * (e & 1 ? t[0][x] : 1 - t[0][x]) * (e & 2 ? t[1][y] : 1 - t[1][y]) * (e & 4 ? t[2][z] : 1 - t[2][z]); }
  }
  for (int s = 1; s < 8; s *= 2) for (int k = 0; k < 8; k++) if (k & s) for (int q = 0; q < 3; q++) c[k][q] -= c[k ^ s][q];
  for (int k = 0; k < 8; k++) { const float share = by * ((k & 1 ? 1 / 1024.0f : 1) * (k & 2 ? 1 / 1024.0f : 1) * (k & 4 ? 1 / 1024.0f : 1)); for (int q = 0; q < 3; q++) out[k][q] = wasm_f32x4_splat(c[k][q] * share); }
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
    // The field at the box's eight corners, and so between them for each point: x, y, z and what goes by two and by all three of them (in the points' own steps, 0 to 1024).
    v128_t W8[8][3]; if (a->glide) field_in(a, o, g->brick, half, W8);
    for (u32 i4 = from; i4 < to; i4 += 4) {
      const v128_t q = wasm_v128_load(places + i4), low = wasm_i32x4_splat(1023); v128_t x = wasm_f32x4_convert_i32x4(wasm_v128_and(q, low)), y = wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(q, 10), low)), z = wasm_f32x4_convert_i32x4(wasm_u32x4_shr(q, 20));
      if (goes) { const v128_t p = wasm_v128_load(goes + i4); x = wasm_f32x4_add(x, wasm_f32x4_mul(runs, wasm_f32x4_sub(wasm_f32x4_convert_i32x4(wasm_v128_and(p, low)), none512))); y = wasm_f32x4_add(y, wasm_f32x4_mul(runs, wasm_f32x4_sub(wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(p, 10), low)), none512))); z = wasm_f32x4_add(z, wasm_f32x4_mul(runs, wasm_f32x4_sub(wasm_f32x4_convert_i32x4(wasm_u32x4_shr(p, 20)), none512))); }
      if (a->glide) {
        #define WAY1(c) wasm_f32x4_add(wasm_f32x4_mul(wasm_f32x4_add(wasm_f32x4_mul(wasm_f32x4_add(wasm_f32x4_mul(W8[7][c], z), W8[3][c]), y), wasm_f32x4_add(wasm_f32x4_mul(W8[5][c], z), W8[1][c])), x), wasm_f32x4_add(wasm_f32x4_mul(wasm_f32x4_add(wasm_f32x4_mul(W8[6][c], z), W8[2][c]), y), wasm_f32x4_add(wasm_f32x4_mul(W8[4][c], z), W8[0][c])))
        const v128_t dx = WAY1(0), dy = WAY1(1), dz = WAY1(2); x = wasm_f32x4_add(x, dx); y = wasm_f32x4_add(y, dy); z = wasm_f32x4_add(z, dz);
      }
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

/* ---- A FINER RUN AS MATTER, and the inks of it (app/lib/backdrops/cyclical/web-cast.ts, `web-still.ts`): four numbers a cell, whether points lay them down while one moves or the cloth itself at rest. */
#define SPLAT wasm_f32x4_splat
#define ADD wasm_f32x4_add
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
#define LOAD wasm_v128_load
#define STORE wasm_v128_store
static inline float layer(float t) { const float a = __builtin_fabsf(2 * t - 1); return 1 - a * a * a; }
/** Two to the x. */
static inline float two(float x) { const float f = x - __builtin_floorf(x); union { int i; float f; } b; b.i = (int)((x + 127 + 0.3437f * f * (f - 1)) * 8388608.0f); return b.f; }
static inline u32 mixed(u32 v) { v = (v ^ (v >> 15)) * 0x85ebca6bu; v = (v ^ (v >> 13)) * 0xc2b2ae35u; return v ^ (v >> 16); }
static inline float unit(u32 v) { return (float)(v >> 8) * (1.0f / 16777216.0f); }
/** A galaxy's light by its luck, as `shone` in zoom.c. */
static inline float shone(float luck, float bright) { const float l = 0.1f * bright * two(-0.8f * log2of(luck + 1e-5f)), v = l > 0.95f ? 0.95f : l; return 0.4f * v * (1 + 0.2f * v * (1 + 0.2667f * v)); }
/** The points in sight laid down as matter, over what lies there: each adds what it stands for, and galaxies as many as that matter has. `p`: what even matter weighs in a cell, where the layer begins and one over how deep it is, galaxies to a point's matter of 1, how bright. `heats`: heat by the byte. */
OUT int matter(All *a, float *lit, const float *p, const float *heats) {
  int drawn = 0; const float wu = a->w, wv = a->h, *worth = a->worth; const int w = a->w;
  const v128_t MU = SPLAT(a->w * 0.5f), MV = SPLAT(a->h * 0.5f), WU = SPLAT(wu), WV = SPLAT(wv), none = SPLAT(0), one = SPLAT(1), across = wasm_i32x4_splat(w), FROM = SPLAT(p[1]), PER = SPLAT(p[2]);
  for (int j = 0; j < a->count; j++) {
    const u32 at = a->order[j], key = a->keys[at * 2 + 1], k = key >> 18, b = key & 262143;
    Reading *g = &a->r[k]; const float dot = g->brick / 1024.0f, half = g->brick / 2, *o = g->box + b * 3, part = a->part[at];
    const float X = nearest(o[0] + half - a->about[0], a->side) + a->about[0] - a->eye[0] - half, Y = nearest(o[1] + half - a->about[1], a->side) + a->about[1] - a->eye[1] - half, Z = nearest(o[2] + half - a->about[2], a->side) + a->about[2] - a->eye[2] - half;
    STEP(right, a->focal) STEP(down, a->focal) STEP(ahead, 1)
    float e = (part < 1 ? -log2of(part) : 0) + a->fewer, worthy = 1, next = 0; int whole = 7;
    if (e > 0) { if (e > 6) e = 6; const int r = (int)e; next = 1 - (e - r); whole = 6 - r; worthy = (float)(2 << r) / (1 + next); }
    const u32 from = g->first[b * 7], own1 = g->first[b * 7 + whole], to = next > 0 ? g->first[b * 7 + whole + 1] : own1; const u32 *places = g->at, *goes = g->go; const v128_t runs = SPLAT(g->runs * 8), none512 = SPLAT(512); const u8 *much = g->much, *folds = g->fold;
    const float gain = p[0] * worthy * part, rate = p[3] * worthy * part;
    for (u32 i4 = from; i4 < to; i4 += 4) {
      const v128_t q = LOAD(places + i4), low = wasm_i32x4_splat(1023); v128_t x = wasm_f32x4_convert_i32x4(wasm_v128_and(q, low)), y = wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(q, 10), low)), z = wasm_f32x4_convert_i32x4(wasm_u32x4_shr(q, 20));
      if (goes) { const v128_t s = LOAD(goes + i4); x = ADD(x, MUL(runs, SUB(wasm_f32x4_convert_i32x4(wasm_v128_and(s, low)), none512))); y = ADD(y, MUL(runs, SUB(wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(s, 10), low)), none512))); z = ADD(z, MUL(runs, SUB(wasm_f32x4_convert_i32x4(wasm_u32x4_shr(s, 20)), none512))); }
      const v128_t far = ALONG(ahead0, aheadx, aheady, aheadz), iz = wasm_f32x4_div(one, far), u = ADD(MUL(ALONG(right0, rightx, righty, rightz), iz), MU), v = ADD(MUL(ALONG(down0, downx, downy, downz), iz), MV), t = MUL(SUB(far, FROM), PER);
      const v128_t in = wasm_v128_and(wasm_v128_and(wasm_v128_and(wasm_f32x4_ge(u, none), wasm_f32x4_lt(u, WU)), wasm_v128_and(wasm_f32x4_ge(v, none), wasm_f32x4_lt(v, WV))), wasm_v128_and(wasm_f32x4_gt(t, none), wasm_f32x4_lt(t, one)));
      int left = wasm_i32x4_bitmask(in); if (to - i4 < 4) left &= (1 << (to - i4)) - 1; if (left == 0) continue;
      const v128_t c = wasm_f32x4_abs(SUB(ADD(t, t), one)), fall = SUB(one, MUL(MUL(c, c), c)); int O[4]; float G[4], L[4];
      STORE(O, wasm_i32x4_add(wasm_i32x4_mul(wasm_i32x4_trunc_sat_f32x4(v), across), wasm_i32x4_trunc_sat_f32x4(u))); STORE(G, MUL(MUL(MUL(iz, iz), fall), SPLAT(gain))); STORE(L, fall);
      do {
        const int e4 = __builtin_ctz(left); left &= left - 1; const u32 i = i4 + e4; const float m = worth[much[i]] * (i >= own1 ? next : 1), l = m * G[e4]; float *s = lit + O[e4] * 4; s[0] += l; s[1] += l * heats[folds[i]];
        if (rate > 0) { const float want = m * rate; const u32 id = mixed(i + 1); int many = (int)want; if (unit(id) < want - many) many++; if (many > 8) many = 8; for (int n = 0; n < many; n++) { const u32 own = mixed(id + n + 1); const float g1 = shone(unit(own), p[4] * L[e4]); s[2] += g1; s[3] += g1 * unit(own * 2654435761u); } }
      } while (left);
    }
    drawn += to - from;
  }
  return drawn;
}
/** Run together over `r` rows each way, three times, down the columns. `w`: eights. `sum`: room for sixteen columns. Eight columns at a time, so that they stay in the nearest memory. */
static void downs(const float *a, float *b, float *sum, int w, int h, int r) {
  const v128_t by = SPLAT(1.0f / (2 * r + 1));
  // (The ends stand for all beyond them.)
  for (int x = 0; x < w; x += 8) {
    #define PASS(from, step, to, tstep) { v128_t s0 = SPLAT(0), s1 = SPLAT(0); for (int i = -r; i <= r; i++) { const int y = i < 0 ? 0 : i >= h ? h - 1 : i; s0 = ADD(s0, LOAD((const float *)(from) + y * (step))); s1 = ADD(s1, LOAD((const float *)(from) + y * (step) + 4)); } \
      for (int y = 0; y < h; y++) { STORE((float *)(to) + y * (tstep), MUL(s0, by)); STORE((float *)(to) + y * (tstep) + 4, MUL(s1, by)); const float *in = (const float *)(from) + (y + r + 1 < h ? y + r + 1 : h - 1) * (step), *out = (const float *)(from) + (y - r > 0 ? y - r : 0) * (step); s0 = ADD(s0, SUB(LOAD(in), LOAD(out))); s1 = ADD(s1, SUB(LOAD(in + 4), LOAD(out + 4))); } }
    PASS(a + x, w, sum, 8) PASS(sum, 8, sum + 8 * h, 8) PASS(sum + 8 * h, 8, b + x, w)
  }
}
static void turns(const float *a, float *b, int w, int h) {
  for (int y = 0; y < h; y += 4) for (int x = 0; x < w; x += 4) { const v128_t p = LOAD(a + y * w + x), q = LOAD(a + (y + 1) * w + x), r = LOAD(a + (y + 2) * w + x), s = LOAD(a + (y + 3) * w + x), t0 = wasm_i32x4_shuffle(p, q, 0, 4, 1, 5), t1 = wasm_i32x4_shuffle(p, q, 2, 6, 3, 7), t2 = wasm_i32x4_shuffle(r, s, 0, 4, 1, 5), t3 = wasm_i32x4_shuffle(r, s, 2, 6, 3, 7);
    STORE(b + x * h + y, wasm_i64x2_shuffle(t0, t2, 0, 2)); STORE(b + (x + 1) * h + y, wasm_i64x2_shuffle(t0, t2, 1, 3)); STORE(b + (x + 2) * h + y, wasm_i64x2_shuffle(t1, t3, 0, 2)); STORE(b + (x + 3) * h + y, wasm_i64x2_shuffle(t1, t3, 1, 3)); }
}
/** All round: what comes out lies in `a`. `w`, `h`: eights. */
static void soft(float *a, float *b, float *sum, int w, int h, int r) { downs(a, b, sum, w, h, r); turns(b, a, w, h); downs(a, b, sum, h, w, r); turns(b, a, h, w); }
/** The same over two cells each way, written out: thirteen neighbours by their shares, down and then along; no turning, so for so small a reach it takes a third of the time. `from` stays; `row`: one row and sixteen more. */
static void softly2(const float *from, float *to, float *row, int w, int h) {
  const float s[7] = { 19 / 125.0f, 18 / 125.0f, 15 / 125.0f, 10 / 125.0f, 6 / 125.0f, 3 / 125.0f, 1 / 125.0f }; const v128_t S0 = SPLAT(s[0]), S1 = SPLAT(s[1]), S2 = SPLAT(s[2]), S3 = SPLAT(s[3]), S4 = SPLAT(s[4]), S5 = SPLAT(s[5]), S6 = SPLAT(s[6]);
  for (int y = 0; y < h; y++) {
    const float *u[13]; for (int k = 0; k < 13; k++) { const int j = y + k - 6; u[k] = from + (j < 0 ? 0 : j >= h ? h - 1 : j) * w; }
    #define BOTH(k) ADD(LOAD(u[6 - k] + x), LOAD(u[6 + k] + x))
    for (int x = 0; x < w; x += 4) STORE(row + 8 + x, ADD(ADD(ADD(MUL(LOAD(u[6] + x), S0), MUL(BOTH(1), S1)), ADD(MUL(BOTH(2), S2), MUL(BOTH(3), S3))), ADD(MUL(BOTH(4), S4), ADD(MUL(BOTH(5), S5), MUL(BOTH(6), S6)))));
    for (int k = 0; k < 8; k++) { row[k] = row[8]; row[8 + w + k] = row[7 + w]; }
    #define SIDES(k) ADD(LOAD(c - k), LOAD(c + k))
    for (int x = 0; x < w; x += 4) { const float *c = row + 8 + x; STORE(to + y * w + x, ADD(ADD(ADD(MUL(LOAD(c), S0), MUL(SIDES(1), S1)), ADD(MUL(SIDES(2), S2), MUL(SIDES(3), S3))), ADD(MUL(SIDES(4), S4), ADD(MUL(SIDES(5), S5), MUL(SIDES(6), S6))))); }
  }
}
/** The logarithm to two of four, and two to four; both good to a hundredth. */
static inline v128_t logs(v128_t v) { const v128_t e = wasm_f32x4_convert_i32x4(wasm_i32x4_sub(wasm_u32x4_shr(v, 23), wasm_i32x4_splat(127))), m = wasm_v128_or(wasm_v128_and(v, wasm_i32x4_splat(0x7fffff)), wasm_i32x4_splat(0x3f800000)); return ADD(e, ADD(SPLAT(-2.1545013f), MUL(m, ADD(SPLAT(3.0445242f), MUL(m, ADD(SPLAT(-1.0464090f), MUL(m, SPLAT(0.1563861f)))))))); }
/* (The plain `min`, `max` and rounding of WebAssembly look after numbers that are none, and cost seven steps for one: here there are none such.) */
#define LEAST(a, b) wasm_f32x4_pmin(a, b)
#define MOST(a, b) wasm_f32x4_pmax(a, b)
/** The whole part of what is 0 or more and under eight million. */
#define WHOLE(v) wasm_v128_and(ADD(wasm_f32x4_floor(v), SPLAT(8388608)), wasm_i32x4_splat(0x7fffff))
static inline v128_t twos(v128_t x) { const v128_t e = wasm_f32x4_floor(x), f = SUB(x, e); return MUL(wasm_i32x4_shl(ADD(e, SPLAT(8388608 + 127)), 23), ADD(ADD(SPLAT(1), f), MUL(SPLAT(0.3437f), MUL(f, SUB(f, SPLAT(1)))))); }
static inline v128_t clamped(v128_t v) { return MOST(SPLAT(0), LEAST(SPLAT(1), v)); }
/**
 * The inks of the originals. `lit`: four numbers a cell. `p`: from and to on the scale of thickness (doublings), how much of its own light the web has, how much of this there is over the picture that stands in `px` (0 to 1), three heats: cold, hot and the most; 0: read from this picture, which are written to `p` + 8 in any case; the minute of the hour, and at 11 how much of the hot gas is shown; by the minute its galaxies light up in the knots first, then along the ropes, last in the hollows.
 * `scale`: seven inks, `inks`: the skirt's two, a young galaxy's, a pale, an amber and a rose one, and the ground; three numbers each, in fours. `room`: for six pictures of rows and columns made full eights, sixteen columns, and 1,040 more.
 */
OUT void woven(const float *lit, u32 *px, int w, int h, float *p, const float *scale, const float *inks, float *room) {
  const int W = (w + 7) & ~7, H = (h + 7) & ~7, n = W * H, L = W > H ? W : H; float *mass = room, *about = room + n, *gas = room + 2 * n, *some = room + 3 * n, *spare = room + 4 * n, *sum = room + 5 * n, *ramp = sum + 16 * L; int bins[512]; float all = 0;
  for (int i = 0; i < 512; i++) bins[i] = 0;
  for (int i = 0; i < 260; i++) { const float at = (i < 255 ? i : 255) / 255.0f * 6; int k = (int)at; if (k > 5) k = 5; STORE(ramp + i * 4, ADD(LOAD(scale + k * 4), MUL(SUB(LOAD(scale + k * 4 + 4), LOAD(scale + k * 4)), SPLAT(at - k)))); }
  // (What a bit of its matter has of heat, on the logarithm.)
  float *hot = ramp + 260 * 4, *heats = hot; const v128_t least1 = SPLAT(1e-30f);
  for (int y = 0; y < H; y++) { const float *l = lit + (y < h ? y : h - 1) * w * 4; float *m = mass + y * W, *q = heats + y * W; int x = 0;
    for (; x + 4 <= w; x += 4, l += 16) { const v128_t p0 = LOAD(l), p1 = LOAD(l + 4), p2 = LOAD(l + 8), p3 = LOAD(l + 12), lo = wasm_i32x4_shuffle(p0, p1, 0, 4, 1, 5), hi = wasm_i32x4_shuffle(p2, p3, 0, 4, 1, 5), m1 = wasm_i64x2_shuffle(lo, hi, 0, 2), q1 = wasm_i64x2_shuffle(lo, hi, 1, 3); STORE(m + x, m1); STORE(q + x, SUB(logs(MOST(q1, least1)), logs(MOST(m1, least1)))); }
    for (; x < W; x++) { const float *c = lit + ((y < h ? y : h - 1) * w + (x < w ? x : w - 1)) * 4; m[x] = c[0]; q[x] = log2of(c[1] > 1e-30f ? c[1] : 1e-30f) - log2of(c[0] > 1e-30f ? c[0] : 1e-30f); }
    if (y < h) for (x = 0; x < w; x += 3) if (m[x] > 1e-20f) { const int b = (int)((q[x] + 60) * 8); bins[b < 0 ? 0 : b > 511 ? 511 : b]++; all++; }
  }
  { const float at[3] = { 0.25f, 0.997f, 0.9995f }; int b = 0; float t = 0; for (int k = 0; k < 3; k++) { while (b < 511 && t + bins[b] < at[k] * all) t += bins[b++]; p[8 + k] = b / 8.0f - 60; if (p[4 + k] == 0) p[4 + k] = p[8 + k]; } }
  const float wideness = p[11], thin = p[0], glow = p[2], much = p[3], cold = p[4]; const v128_t top = SPLAT(p[6]);
  // THE HOT GAS stands wide: what lost more speed where it stopped, the wider. Two classes, in squares of two by two cells: it is soft in any case.
  __builtin_memset(gas, 0, n * 4);
  if (wideness > 0.02f) {
    const int W2 = (W / 2 + 7) & ~7, H2 = (H / 2 + 7) & ~7; const v128_t least = ADD(top, SPLAT(-6.06f)), most = ADD(top, SPLAT(-2)), quarter = SPLAT(0.25f);
    for (int k = 0; k < 2; k++) {
      __builtin_memset(some, 0, W2 * H2 * 4); v128_t any = SPLAT(0);
      for (int y = 0; y < H; y += 2) for (int x = 0; x < W; x += 8) { v128_t two1[2]; for (int j = 0; j < 2; j++) { const int i = y * W + x + j * 4; v128_t sum1 = SPLAT(0); for (int v = 0; v < 2; v++) { const v128_t q = LOAD(hot + i + v * W), in = k ? wasm_f32x4_ge(q, most) : wasm_v128_and(wasm_f32x4_ge(q, least), wasm_f32x4_lt(q, most)); sum1 = ADD(sum1, wasm_v128_and(LOAD(mass + i + v * W), in)); } two1[j] = sum1; }
        const v128_t pair = MUL(ADD(wasm_i32x4_shuffle(two1[0], two1[1], 0, 2, 4, 6), wasm_i32x4_shuffle(two1[0], two1[1], 1, 3, 5, 7)), quarter); any = wasm_v128_or(any, pair); STORE(some + (y / 2) * W2 + x / 2, pair); }
      if (!wasm_v128_any_true(any)) continue;
      const int r = (int)((k ? 0.013f : 0.0045f) * w / 2 + 0.5f); soft(some, spare, sum, W2, H2, r < 1 ? 1 : r);
      for (int y = 0; y < H; y++) for (int x = 0; x < W; x += 8) { const v128_t v = LOAD(some + (y / 2) * W2 + x / 2); float *g = gas + y * W + x; STORE(g, ADD(LOAD(g), wasm_i32x4_shuffle(v, v, 0, 0, 1, 1))); STORE(g + 4, ADD(LOAD(g + 4), wasm_i32x4_shuffle(v, v, 2, 2, 3, 3))); }
    }
  }
  softly2(mass, about, spare, W, H);
  const v128_t THIN = SPLAT(thin), PER = SPLAT(1 / (p[1] - p[0])), COLD = SPLAT(cold), HEAT = SPLAT(1 / (p[5] - p[4] > 0.5f ? p[5] - p[4] : 0.5f)), one = SPLAT(1), tiny = SPLAT(0.02f), low = SPLAT(0), high = SPLAT(255), GR = SPLAT(inks[24]), GG = SPLAT(inks[25]), GB = SPLAT(inks[26]);
  const int stride = w; float edge[16];
  for (int y = 0; y < h; y++) { const v128_t dots = LOAD(BAYER + (y & 3) * 4); for (int x = 0; x < w; x += 4) {
    const int i = y * W + x; u32 *to = px + y * stride + x; const v128_t own = logs(ADD(LOAD(mass + i), tiny)), wide = logs(ADD(LOAD(about + i), tiny)), t = clamped(MUL(SUB(own, THIN), PER)), lt = logs(MOST(t, SPLAT(1e-4f))), fine = clamped(MUL(SUB(own, wide), SPLAT(0.3125f))), warmth = clamped(MUL(SUB(LOAD(hot + i), COLD), HEAT));
    const v128_t skirt = clamped(MUL(logs(ADD(one, MUL(LOAD(gas + i), SPLAT(1.6f)))), SPLAT(wideness / 7))), at = clamped(ADD(MUL(SPLAT(0.2f), warmth), MUL(SPLAT(0.9f), twos(MUL(lt, SPLAT(1.55f)))))), part = LEAST(one, ADD(ADD(MUL(SPLAT(0.076f), clamped(MUL(SUB(wide, SPLAT(thin - 1.5f)), SPLAT(0.6f)))), MUL(SPLAT(1.02f), twos(MUL(lt, SPLAT(1.6f))))), MUL(MUL(SPLAT(0.3f), fine), SUB(one, t))));
    const v128_t g = wasm_v128_any_true(skirt) ? MUL(MUL(SPLAT(0.78f), twos(MUL(logs(MOST(skirt, SPLAT(1e-4f))), SPLAT(1.7f)))), SUB(one, MUL(SPLAT(0.7f), part))) : low, sum1 = MUL(SUB(one, MUL(SUB(one, part), SUB(one, g))), SPLAT(glow)), tone = LEAST(one, MUL(wasm_f32x4_floor(ADD(MUL(sum1, SPLAT(20)), dots)), SPLAT(0.05f)));
    const v128_t k = WHOLE(MUL(at, SPLAT(255))), r0 = LOAD(ramp + wasm_i32x4_extract_lane(k, 0) * 4), r1 = LOAD(ramp + wasm_i32x4_extract_lane(k, 1) * 4), r2 = LOAD(ramp + wasm_i32x4_extract_lane(k, 2) * 4), r3 = LOAD(ramp + wasm_i32x4_extract_lane(k, 3) * 4), a0 = wasm_i32x4_shuffle(r0, r1, 0, 4, 1, 5), a1 = wasm_i32x4_shuffle(r2, r3, 0, 4, 1, 5);
    const v128_t share = wasm_f32x4_div(g, ADD(g, part)), w9 = MUL(skirt, SPLAT(0.9f));
    #define HUE(ink, c, gr) ({ const v128_t i1 = ink, h1 = ADD(SPLAT(inks[c]), MUL(w9, SPLAT(inks[4 + c] - inks[c]))), v1 = ADD(i1, MUL(SUB(h1, i1), share)); ADD(gr, MUL(SUB(v1, gr), tone)); })
    v128_t R = HUE(wasm_i64x2_shuffle(a0, a1, 0, 2), 0, GR), G = HUE(wasm_i64x2_shuffle(a0, a1, 1, 3), 1, GG), B = HUE(wasm_i64x2_shuffle(wasm_i32x4_shuffle(r0, r1, 2, 6, 2, 6), wasm_i32x4_shuffle(r2, r3, 2, 6, 2, 6), 0, 2), 2, GB);
    // ITS GALAXIES, added to what is there, each on top of the last, in the ink of their age: young in a hollow, half burnt in a rope; and they light up in the knots first.
    { const float *c = lit + (y * w + x) * 4; if (x + 4 > w) { for (int j = 0; j < 16; j++) edge[j] = j < (w - x) * 4 ? c[j] : 0; c = edge; } const v128_t p0 = LOAD(c), p1 = LOAD(c + 4), p2 = LOAD(c + 8), p3 = LOAD(c + 12), l0 = wasm_i32x4_shuffle(p0, p1, 2, 6, 3, 7), l1 = wasm_i32x4_shuffle(p2, p3, 2, 6, 3, 7), S = wasm_i64x2_shuffle(l0, l1, 0, 2);
      if (wasm_v128_any_true(wasm_f32x4_gt(S, SPLAT(1e-3f)))) {
        const v128_t lies = clamped(MUL(ADD(wide, one), SPLAT(0.2f))), e1 = clamped(MUL(ADD(SPLAT(p[7] - 22), MUL(SPLAT(7), lies)), SPLAT(0.25f))), lights = MUL(MUL(e1, e1), SUB(SPLAT(3), ADD(e1, e1))), gone = SUB(one, twos(MUL(MUL(S, lights), SPLAT(-1.44269504f))));
        const v128_t dice = wasm_f32x4_div(wasm_i64x2_shuffle(l0, l1, 1, 3), MOST(S, SPLAT(1e-6f))), old = clamped(ADD(ADD(SPLAT(0.1f + 0.02f * (p[7] - 27)), MUL(SPLAT(0.42f), lies)), MUL(SPLAT(0.3f), SUB(dice, SPLAT(0.5f))))), u0 = clamped(MUL(old, SPLAT(1 / 0.35f))), u1 = clamped(MUL(SUB(old, SPLAT(0.35f)), SPLAT(1 / 0.35f))), u2 = clamped(MUL(SUB(old, SPLAT(0.7f)), SPLAT(1 / 0.3f)));
        #define STAR(v, c) v = ADD(v, MUL(SUB(MUL(SPLAT(2.5f), ADD(SPLAT(inks[8 + c]), ADD(MUL(u0, SPLAT(inks[12 + c] - inks[8 + c])), ADD(MUL(u1, SPLAT(inks[16 + c] - inks[12 + c])), MUL(u2, SPLAT(inks[20 + c] - inks[16 + c])))))), v), gone));
        STAR(R, 0) STAR(G, 1) STAR(B, 2)
      } }
    R = MOST(low, LEAST(high, R)); G = MOST(low, LEAST(high, G)); B = MOST(low, LEAST(high, B)); u32 last[4]; const int whole = x + 4 <= w;
    if (much < 1) { v128_t was; if (whole) was = LOAD(to); else { for (int j = 0; j < 4; j++) last[j] = j < w - x ? to[j] : 0; was = LOAD(last); }
      #define UNDER(v, by) v = ({ const v128_t b1 = wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(was, by), wasm_i32x4_splat(255))); ADD(b1, MUL(SUB(v, b1), SPLAT(much))); });
      UNDER(R, 0) UNDER(G, 8) UNDER(B, 16) }
    #define BYTE(v) WHOLE(ADD(v, SPLAT(0.5f)))
    const v128_t out = wasm_v128_or(wasm_v128_or(wasm_i32x4_splat((int)0xff000000), BYTE(R)), wasm_v128_or(wasm_i32x4_shl(BYTE(G), 8), wasm_i32x4_shl(BYTE(B), 16)));
    if (whole) STORE(to, out); else { STORE(last, out); for (int j = 0; j < w - x; j++) to[j] = last[j]; }
  } }
}
/**
 * A PICTURE CARRIED ALONG: `lit` (`w` by `h`) becomes so `much` of `rest` (`w0` by `h0`), each cell of it read where that place was seen then. `m`: a cell's way (x, y, 1) as the other eye has it: ahead 3, right 3, down 3; how far this eye stands from that one, by its right, down and ahead; its focal, how far off it looked, and half how deep its layer is.
 * `far`: how deep in the layer (0 to 1) each cell's matter lay: first as if it lay in the middle, then where it did: so what is near slides past what is far. Beside it, thinning over its last cells, `lit` stays.
 */
OUT void over(float *lit, int w, int h, const float *rest, const float *far, int w0, int h0, const float *m, float much) {
  const v128_t F0 = SPLAT(m[12]), size = SPLAT(m[13]), half = SPLAT(m[14]), hw = SPLAT(w0 * 0.5f), hh = SPLAT(h0 * 0.5f), W0 = SPLAT(w0 - 0.01f), H0 = SPLAT(h0 - 0.01f), none = SPLAT(0), one = SPLAT(1), OX = SPLAT(m[9]), OY = SPLAT(m[10]), OZ = SPLAT(m[11]), wide = wasm_i32x4_splat(w0); const int softly = w0 < w; /* (One with fewer cells than the window is read between its cells.) */
  for (int y = 0; y < h; y++, lit += w * 4) for (int x = 0; x < w; x += 4) {
    const v128_t X = ADD(SPLAT(x + 0.5f), wasm_f32x4_make(0, 1, 2, 3)); const float Y = y + 0.5f;
    #define WAY(i) ADD(MUL(X, SPLAT(m[i])), SPLAT(m[i + 1] * Y + m[i + 2]))
    const v128_t d = wasm_f32x4_div(one, WAY(0)), r = MUL(WAY(3), d), s = MUL(WAY(6), d);
    #define FIND(q, u, v) const v128_t u##t = SUB(q, OZ), u##g = wasm_f32x4_div(F0, q), u = ADD(MUL(ADD(OX, MUL(u##t, r)), u##g), hw), v = ADD(MUL(ADD(OY, MUL(u##t, s)), u##g), hh);
    #define INSIDE(u, v) wasm_v128_and(wasm_v128_and(wasm_f32x4_ge(u, none), wasm_f32x4_lt(u, W0)), wasm_v128_and(wasm_f32x4_ge(v, none), wasm_f32x4_lt(v, H0)))
    #define CELL(u, v) wasm_i32x4_add(wasm_i32x4_mul(WHOLE(v), wide), WHOLE(u))
    FIND(size, u0, v0) const v128_t in0 = INSIDE(u0, v0); if (!wasm_v128_any_true(in0)) continue; int A[4]; STORE(A, wasm_v128_and(CELL(u0, v0), in0));
    const v128_t deep = ADD(size, MUL(SUB(MUL(wasm_f32x4_make(far[A[0]], far[A[1]], far[A[2]], far[A[3]]), SPLAT(2)), one), half)); FIND(deep, u1, v1) const v128_t in = wasm_v128_and(in0, INSIDE(u1, v1)); if (!wasm_v128_any_true(in)) continue; STORE(A, wasm_v128_and(CELL(u1, v1), in));
    const v128_t near = LEAST(LEAST(u1, SUB(SPLAT(w0), u1)), MUL(SPLAT(1.7778f), LEAST(v1, SUB(SPLAT(h0), v1)))); float part[4]; STORE(part, wasm_v128_and(in, MUL(SPLAT(much), LEAST(one, MUL(near, SPLAT(0.05f))))));
    if (softly) { float U[4], T[4]; STORE(U, u1); STORE(T, v1); for (int j = 0; j < 4 && x + j < w; j++) if (part[j] > 0) { float fu = U[j] - 0.5f, fv = T[j] - 0.5f; fu = fu < 0 ? 0 : fu > w0 - 1.001f ? w0 - 1.001f : fu; fv = fv < 0 ? 0 : fv > h0 - 1.001f ? h0 - 1.001f : fv; const int a0 = (int)fu, b0 = (int)fv; const float p = fu - a0, q = fv - b0, *c = rest + (b0 * w0 + a0) * 4; float *to = lit + (x + j) * 4; const v128_t a = LOAD(to), it = ADD(MUL(ADD(MUL(LOAD(c), SPLAT(1 - p)), MUL(LOAD(c + 4), SPLAT(p))), SPLAT(1 - q)), MUL(ADD(MUL(LOAD(c + w0 * 4), SPLAT(1 - p)), MUL(LOAD(c + w0 * 4 + 4), SPLAT(p))), SPLAT(q))); STORE(to, ADD(a, MUL(SUB(it, a), SPLAT(part[j])))); } continue; }
    // (Away from its edges all four count alike; and one that is all there is only taken over.)
    if (x + 4 <= w && part[0] == much && part[1] == much && part[2] == much && part[3] == much) { float *to = lit + x * 4; const float *r0 = rest + A[0] * 4, *r1 = rest + A[1] * 4, *r2 = rest + A[2] * 4, *r3 = rest + A[3] * 4;
      if (much >= 1) { STORE(to, LOAD(r0)); STORE(to + 4, LOAD(r1)); STORE(to + 8, LOAD(r2)); STORE(to + 12, LOAD(r3)); } else { const v128_t MU = SPLAT(much);
        #define BLEND(o, q) { const v128_t a = LOAD(to + o); STORE(to + o, ADD(a, MUL(SUB(LOAD(q), a), MU))); }
        BLEND(0, r0) BLEND(4, r1) BLEND(8, r2) BLEND(12, r3) } continue; }
    for (int j = 0; j < 4 && x + j < w; j++) if (part[j] > 0) { float *to = lit + (x + j) * 4; const v128_t a = LOAD(to); STORE(to, ADD(a, MUL(SUB(LOAD(rest + A[j] * 4), a), SPLAT(part[j])))); }
  }
}
/**
 * THE SAME FOR A PICTURE THAT IS INKED ALREADY (`carry` in web-cast.ts): `rest` and `px` are colours. `deep`: how deep each cell's matter lay, 0 to 255. Where it lies under nothing yet (`px` is `empty` there) it stands at once, however new it is: else what is beside an older
 * picture would come up out of black. And its soft rim is for what lies beneath: over nothing it would be a dark frame.
 */
/** (`own`: room for the numbers of so many columns, twice, and 512 more.) */
#define COLUMNS 2048
/** Every cell of one colour in another. */
OUT void turned(u32 *px, int n, u32 from, u32 to) { const v128_t F = wasm_i32x4_splat((int)from), T = wasm_i32x4_splat((int)to); int i = 0; for (; i + 4 <= n; i += 4) { const v128_t v = LOAD(px + i), is = wasm_i32x4_eq(v, F); if (wasm_v128_any_true(is)) STORE(px + i, wasm_v128_bitselect(T, v, is)); } for (; i < n; i++) if (px[i] == from) px[i] = to; }
OUT void carried(u32 *px, int w, int h, const u32 *rest, const u8 *deep, int w0, int h0, const float *m, float much, u32 empty, float *own) {
  const v128_t F0 = SPLAT(m[12]), size = SPLAT(m[13]), half = SPLAT(m[14] / 127.5f), least = SPLAT(m[13] - m[14]), hw = SPLAT(w0 * 0.5f), hh = SPLAT(h0 * 0.5f), W0 = SPLAT(w0 - 0.05f), H0 = SPLAT(h0 - 0.05f), none = SPLAT(0), one = SPLAT(1), OX = SPLAT(m[9]), OY = SPLAT(m[10]), OZ = SPLAT(m[11]), wide = wasm_i32x4_splat(w0), M = SPLAT(much), ALL4 = SPLAT(256), EMPTY = wasm_i32x4_splat((int)empty), FULL = wasm_i32x4_splat(256), OPAQUE = wasm_i32x4_splat((int)0xff000000), low = wasm_i16x8_splat(256), SIZEZ = SUB(size, OZ), SIZEF = wasm_f32x4_div(F0, size), WW = SPLAT(w0), HE = SPLAT(h0), TALL = SPLAT(1.7778f), RIM = SPLAT(0.05f);
  // (An eye that looks the same way as the other: a cell's way is one number a row and one a column.)
  const int straight = m[0] == 0 && m[1] == 0; const v128_t D = SPLAT(1 / m[2]);
  u32 last[4];
  // (Whole numbers out of small ones that aren't below 0, by adding so much that their last bit is a whole: far quicker than asking for them, and this is done for every cell of the window. A little less than a half is taken off first: a picture often lies just half a cell off, and a half is rounded to the even one: every other row twice.)
  const v128_t BIG = SPLAT(12582912.0f), DOWN = SPLAT(0.484375f), BITS = wasm_i32x4_splat(0x3fffff);
  #define FLOORED(v) SUB(ADD(SUB(v, DOWN), BIG), BIG)
  #define AT(u, v) wasm_v128_and(ADD(ADD(MUL(FLOORED(v), WW), FLOORED(u)), BIG), BITS)
  // (Then all that goes by the row or the column alone is reckoned once, and of how deep a cell lies there are 256: to the last bit the same numbers as below, a third sooner.)
  if (straight && m[3 + 1] == 0 && m[6] == 0 && w <= COLUMNS && (w & 3) == 0) {
    float *way = own, *deeps = own + COLUMNS; int *first = (int *)(own + COLUMNS + 512);
    int x0 = w, x1 = 0;
    for (int x = 0; x < w; x += 4) {
      const v128_t X = ADD(SPLAT(x + 0.5f), wasm_f32x4_make(0, 1, 2, 3)); const float Y = 0.5f; const v128_t r = MUL(WAY(3), D), u0 = ADD(MUL(ADD(OX, MUL(SIZEZ, r)), SIZEF), hw), in = wasm_v128_and(wasm_f32x4_ge(u0, none), wasm_f32x4_lt(u0, W0)); STORE(way + x, r);
      STORE(first + x, wasm_v128_bitselect(wasm_v128_and(ADD(FLOORED(u0), BIG), BITS), wasm_i32x4_splat(-1), in)); if (wasm_v128_any_true(in)) { if (x < x0) x0 = x; x1 = x + 4; }
    }
    for (int i = 0; i < 256; i += 4) { const v128_t z = ADD(least, MUL(wasm_f32x4_convert_i32x4(wasm_i32x4_make(i, i + 1, i + 2, i + 3)), half)), t = SUB(z, OZ), g = wasm_f32x4_div(F0, z); STORE(deeps + i * 2, wasm_i32x4_shuffle(t, g, 0, 4, 1, 5)); STORE(deeps + i * 2 + 4, wasm_i32x4_shuffle(t, g, 2, 6, 3, 7)); }
    for (int y = 0; y < h; y++, px += w) {
      const v128_t X = SPLAT(0); const float Y = y + 0.5f; const v128_t s = MUL(WAY(6), D), v0 = ADD(MUL(ADD(OY, MUL(SIZEZ, s)), SIZEF), hh); if (!wasm_v128_any_true(wasm_v128_and(wasm_f32x4_ge(v0, none), wasm_f32x4_lt(v0, H0)))) continue;
      const u8 *row = deep + wasm_i32x4_extract_lane(wasm_v128_and(ADD(FLOORED(v0), BIG), BITS), 0) * w0;
      for (int x = x0; x < x1; x += 4) {
        const int *A = first + x; const v128_t in0 = wasm_i32x4_ge(LOAD(A), wasm_i32x4_splat(0)), r = LOAD(way + x);
        #define DEEP(j) wasm_v128_load64_zero(deeps + 2 * row[A[j] < 0 ? 0 : A[j]])
        const v128_t a = wasm_i64x2_shuffle(DEEP(0), DEEP(1), 0, 2), b = wasm_i64x2_shuffle(DEEP(2), DEEP(3), 0, 2), t = wasm_i32x4_shuffle(a, b, 0, 2, 4, 6), g = wasm_i32x4_shuffle(a, b, 1, 3, 5, 7);
        const v128_t u1 = ADD(MUL(ADD(OX, MUL(t, r)), g), hw), v1 = ADD(MUL(ADD(OY, MUL(t, s)), g), hh), in = wasm_v128_and(in0, INSIDE(u1, v1)); if (!wasm_v128_any_true(in)) continue;
        const v128_t near = MUL(wasm_f32x4_pmin(one, MUL(wasm_f32x4_pmin(wasm_f32x4_pmin(u1, SUB(WW, u1)), MUL(TALL, wasm_f32x4_pmin(v1, SUB(HE, v1)))), RIM)), ALL4), was = LOAD(px + x);
        const v128_t p = wasm_v128_and(in, wasm_v128_and(ADD(wasm_v128_bitselect(ALL4, MUL(near, M), wasm_i32x4_eq(was, EMPTY)), BIG), BITS)), B = wasm_v128_and(AT(u1, v1), in);
        v128_t it = wasm_v128_load32_lane(rest + wasm_i32x4_extract_lane(B, 3), wasm_v128_load32_lane(rest + wasm_i32x4_extract_lane(B, 2), wasm_v128_load32_lane(rest + wasm_i32x4_extract_lane(B, 1), wasm_v128_load32_zero(rest + wasm_i32x4_extract_lane(B, 0)), 1), 2), 3);
        if (!wasm_i32x4_all_true(wasm_i32x4_eq(p, FULL))) {
          const v128_t p1 = wasm_i8x16_shuffle(p, p, 0, 1, 0, 1, 0, 1, 0, 1, 4, 5, 4, 5, 4, 5, 4, 5), p2 = wasm_i8x16_shuffle(p, p, 8, 9, 8, 9, 8, 9, 8, 9, 12, 13, 12, 13, 12, 13, 12, 13);
          it = wasm_v128_or(OPAQUE, wasm_u8x16_narrow_i16x8(wasm_u16x8_shr(wasm_i16x8_add(wasm_i16x8_mul(wasm_u16x8_extend_low_u8x16(it), p1), wasm_i16x8_mul(wasm_u16x8_extend_low_u8x16(was), wasm_i16x8_sub(low, p1))), 8), wasm_u16x8_shr(wasm_i16x8_add(wasm_i16x8_mul(wasm_u16x8_extend_high_u8x16(it), p2), wasm_i16x8_mul(wasm_u16x8_extend_high_u8x16(was), wasm_i16x8_sub(low, p2))), 8)));
        }
        STORE(px + x, it);
      }
    }
    return;
  }
  for (int y = 0; y < h; y++, px += w) for (int x = 0; x < w; x += 4) {
    const v128_t X = ADD(SPLAT(x + 0.5f), wasm_f32x4_make(0, 1, 2, 3)); const float Y = y + 0.5f;
    const v128_t d = straight ? D : wasm_f32x4_div(one, WAY(0)), r = MUL(WAY(3), d), s = MUL(WAY(6), d);
    const v128_t u0 = ADD(MUL(ADD(OX, MUL(SIZEZ, r)), SIZEF), hw), v0 = ADD(MUL(ADD(OY, MUL(SIZEZ, s)), SIZEF), hh), in0 = INSIDE(u0, v0); if (!wasm_v128_any_true(in0)) continue;
    const v128_t A = wasm_v128_and(AT(u0, v0), in0); const v128_t z = ADD(least, MUL(wasm_f32x4_convert_i32x4(wasm_i32x4_make(deep[wasm_i32x4_extract_lane(A, 0)], deep[wasm_i32x4_extract_lane(A, 1)], deep[wasm_i32x4_extract_lane(A, 2)], deep[wasm_i32x4_extract_lane(A, 3)])), half));
    FIND(z, u1, v1) const v128_t in = wasm_v128_and(in0, INSIDE(u1, v1)); if (!wasm_v128_any_true(in)) continue;
    const v128_t near = MUL(wasm_f32x4_pmin(one, MUL(wasm_f32x4_pmin(wasm_f32x4_pmin(u1, SUB(WW, u1)), MUL(TALL, wasm_f32x4_pmin(v1, SUB(HE, v1)))), RIM)), ALL4);
    const int whole = x + 4 <= w; v128_t was; if (whole) was = LOAD(px + x); else { for (int j = 0; j < 4; j++) last[j] = j < w - x ? px[x + j] : empty; was = LOAD(last); }
    const v128_t p = wasm_v128_and(in, wasm_v128_and(ADD(wasm_v128_bitselect(ALL4, MUL(near, M), wasm_i32x4_eq(was, EMPTY)), BIG), BITS)), B = wasm_v128_and(AT(u1, v1), in);
    const v128_t it = wasm_v128_load32_lane(rest + wasm_i32x4_extract_lane(B, 3), wasm_v128_load32_lane(rest + wasm_i32x4_extract_lane(B, 2), wasm_v128_load32_lane(rest + wasm_i32x4_extract_lane(B, 1), wasm_v128_load32_zero(rest + wasm_i32x4_extract_lane(B, 0)), 1), 2), 3); v128_t out = it;
    if (!wasm_i32x4_all_true(wasm_i32x4_eq(p, FULL))) {
      const v128_t p1 = wasm_i8x16_shuffle(p, p, 0, 1, 0, 1, 0, 1, 0, 1, 4, 5, 4, 5, 4, 5, 4, 5), p2 = wasm_i8x16_shuffle(p, p, 8, 9, 8, 9, 8, 9, 8, 9, 12, 13, 12, 13, 12, 13, 12, 13);
      const v128_t a = wasm_u16x8_shr(wasm_i16x8_add(wasm_i16x8_mul(wasm_u16x8_extend_low_u8x16(it), p1), wasm_i16x8_mul(wasm_u16x8_extend_low_u8x16(was), wasm_i16x8_sub(low, p1))), 8), b = wasm_u16x8_shr(wasm_i16x8_add(wasm_i16x8_mul(wasm_u16x8_extend_high_u8x16(it), p2), wasm_i16x8_mul(wasm_u16x8_extend_high_u8x16(was), wasm_i16x8_sub(low, p2))), 8);
      out = wasm_v128_or(OPAQUE, wasm_u8x16_narrow_i16x8(a, b));
    }
    if (whole) STORE(px + x, out); else { STORE(last, out); for (int j = 0; j < w - x; j++) px[x + j] = last[j]; }
  }
}
