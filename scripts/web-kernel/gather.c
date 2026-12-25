/* THE WEB IN DEPTH: `app/lib/backdrops/cyclical/web-gather.ts`'s own sums: what has met draws together in small steps, each piece up the slope of what lies near by. Built by build.cjs. No fused sums, so every browser has the same. */
#include <wasm_simd128.h>
typedef unsigned int u32;
typedef signed short i16;
#define EXPORT __attribute__((visibility("default")))
static inline int down(float v) { return (int)__builtin_floorf(v); }
static inline float least(float a, float b) { return a < b ? a : b; }
static inline float most(float a, float b) { return a > b ? a : b; }

static void laid(const i16 *off, float *lies, int nx, int ny, int nz, int round) {
  const int flat = nx * ny, n = flat * nz, mx = nx - 1, my = ny - 1, mz = nz - 1;
  __builtin_memset(lies, 0, (unsigned long)n * 4);
  const float by = 1.0f / 256;
  const i16 *o = off;
  for (int z = 0; z < nz; z += 1) for (int y = 0; y < ny; y += 1) for (int x = 0; x < nx; x += 1, o += 3) {
    const float u = x + o[0] * by, v = y + o[1] * by, w = z + o[2] * by;
    const int a = down(u), b = down(v), c = down(w);
    if (!round && (a < 0 || b < 0 || c < 0 || a >= mx || b >= my || c >= mz)) continue;
    const float fu = u - a, fv = v - b, fw = w - c;
    const int a0 = a & mx, a1 = (a + 1) & mx, b0 = (b & my) * nx, b1 = ((b + 1) & my) * nx, c0 = (c & mz) * flat, c1 = ((c + 1) & mz) * flat;
    const float p = (1 - fu) * (1 - fv), q = fu * (1 - fv), r = (1 - fu) * fv, s = fu * fv, gw = 1 - fw;
    lies[c0 + b0 + a0] += p * gw; lies[c0 + b0 + a1] += q * gw; lies[c0 + b1 + a0] += r * gw; lies[c0 + b1 + a1] += s * gw;
    lies[c1 + b0 + a0] += p * fw; lies[c1 + b0 + a1] += q * fw; lies[c1 + b1 + a0] += r * fw; lies[c1 + b1 + a1] += s * fw;
  }
}
static inline int wrap(int i, int n, int round) { return round ? i & (n - 1) : i < 0 ? 0 : i >= n ? n - 1 : i; }
/* Whole rows added up at once. `r` at most 8: nothing is carried along a row of squares, so no rounding piles up. */
static void rows(const float *from, float *to, int nx, int n, int step, int outer, int wide, int r, int round) {
  const v128_t by = wasm_f32x4_splat(1.0f / (2 * r + 1));
  for (int q = 0; q < outer; q += 1) for (int i = 0; i < n; i += 1) {
    const float *at[17];
    for (int j = -r; j <= r; j += 1) at[j + r] = from + q * wide + wrap(i + j, n, round) * step;
    float *t = to + q * wide + i * step;
    for (int x = 0; x < nx; x += 4) {
      v128_t s = wasm_v128_load(at[0] + x);
      for (int j = 1; j <= 2 * r; j += 1) s = wasm_f32x4_add(s, wasm_v128_load(at[j] + x));
      wasm_v128_store(t + x, wasm_f32x4_mul(s, by));
    }
  }
}
static void across(const float *from, float *to, int nx, int many, int r, int round) {
  const v128_t by = wasm_f32x4_splat(1.0f / (2 * r + 1));
  float line[1024 + 32];
  for (int o = 0; o < many; o += 1, from += nx, to += nx) {
    for (int i = -r; i < nx + r; i += 1) line[i + 16] = from[wrap(i, nx, round)];
    for (int x = 0; x < nx; x += 4) {
      v128_t s = wasm_v128_load(line + 16 + x - r);
      for (int j = 1 - r; j <= r; j += 1) s = wasm_f32x4_add(s, wasm_v128_load(line + 16 + x + j));
      wasm_v128_store(to + x, wasm_f32x4_mul(s, by));
    }
  }
}
static inline i16 kept(float v) { return (i16)(int)__builtin_floorf(most(-32768, least(32767, v)) + 0.5f); }

/* One step. `off`: three to a dot, 256ths of a square; `lies`, `other`: room for a number a dot each. */
EXPORT void together(i16 *off, float *lies, float *other, int nx, int ny, int nz, int round, int reach, float part, float far, float from, float over) {
  const int flat = nx * ny, n = flat * nz, mx = nx - 1, my = ny - 1, mz = nz - 1;
  laid(off, lies, nx, ny, nz, round);
  float *a0 = lies, *b0 = other;
  for (int pass = 0; pass < 3; pass += 1) {
    float *t;
    across(a0, b0, nx, ny * nz, reach, round); t = a0; a0 = b0; b0 = t;
    rows(a0, b0, nx, ny, nx, nz, flat, reach, round); t = a0; a0 = b0; b0 = t;
    rows(a0, b0, nx, nz, flat, ny, nx, reach, round); t = a0; a0 = b0; b0 = t;
  }
  (void)n;
  const float by = 1.0f / 256;
  i16 *o = off;
  for (int z = 0; z < nz; z += 1) for (int y = 0; y < ny; y += 1) for (int x = 0; x < nx; x += 1, o += 3) {
    const float u = x + o[0] * by + 0.5f, v = y + o[1] * by + 0.5f, w = z + o[2] * by + 0.5f;
    const int a = down(u), b = down(v), c = down(w);
    if (!round && (a < 1 || b < 1 || c < 1 || a >= mx || b >= my || c >= mz)) continue;
    const int A = a & mx, B = (b & my) * nx, E = (c & mz) * flat;
    const float m = a0[E + B + A];
    if (m <= from) continue;
    const float k = part * least(1, (m - from) / over) / m;
    const float hi[3] = { a0[E + B + ((a + 1) & mx)], a0[E + ((b + 1) & my) * nx + A], a0[((c + 1) & mz) * flat + B + A] };
    const float lo[3] = { a0[E + B + ((a - 1) & mx)], a0[E + ((b - 1) & my) * nx + A], a0[((c - 1) & mz) * flat + B + A] };
    const float past[3] = { u - a - 0.5f, v - b - 0.5f, w - c - 0.5f };
    for (int q = 0; q < 3; q += 1) {
      const float slope = hi[q] - lo[q] + 2 * past[q] * (hi[q] + lo[q] - 2 * m);
      o[q] = kept(o[q] + most(-far, least(far, k * slope)) * 256);
    }
  }
}

/*
 * THE ONE STEP before them: `gatherAtOnce` in `web-hull.ts`, which says what it means. The lists are floats, for a far lattice has 17 million dots; along a line the sums are doubles.
 */
#define MOST 1024
static double line_f[MOST], line_g[MOST], from_[MOST + 2], under[MOST];
static int at_[MOST + 1];
/** Along one line of `n`: g[x] = least over q of f[q] + (x - q)^2 / 2. */
static void line_of(int n) {
  double *f = line_f, *g = line_g, *from = from_; int *at = at_;
  int k = 0;
  at[0] = 0; from[0] = -1e30; from[1] = 1e30;
  for (int q = 1; q < n; q += 1) {
    const double fq = f[q] + 0.5 * q * q;
    double s;
    for (;;) {
      const int p = at[k];
      s = (fq - f[p] - 0.5 * p * p) * under[q - p];
      if (s > from[k] || k == 0) break;
      k -= 1;
    }
    if (s <= from[k]) { at[k] = q; from[k + 1] = 1e30; continue; }
    k += 1;
    at[k] = q; from[k] = s; from[k + 1] = 1e30;
  }
  k = 0;
  for (int x = 0; x < n; x += 1) {
    while (from[k + 1] < x) k += 1;
    const int p = at[k];
    const double d = x - p;
    g[x] = f[p] + 0.5 * d * d;
  }
}
/** A line of `n` with `R` more on each side: round, or as its ends are. */
static void line(float *box, int n, int R, int round) {
  for (int i = 0; i < n; i += 1) line_f[i + R] = box[i];
  for (int i = 0; i < R; i += 1) { line_f[i] = round ? line_f[n + i] : box[0]; line_f[n + R + i] = round ? line_f[R + i] : box[n - 1]; }
  line_of(n + 2 * R);
  for (int i = 0; i < n; i += 1) box[i] = (float)line_g[i + R];
}
#define BOX 16
static float box[BOX * 512];
static void least3(float *a, int nx, int ny, int nz, int R, int round) {
  const int flat = nx * ny, all = flat * nz;
  for (int o = 0; o < all; o += nx) line(a + o, nx, R, round);
  for (int way = 0; way < 2; way += 1) {
    const int n = way ? nz : ny, step = way ? flat : nx, outer = way ? ny : nz, wide = way ? nx : flat;
    for (int z = 0; z < outer; z += 1) for (int x = 0; x < nx; x += BOX) {
      const int o = z * wide + x;
      for (int y = 0; y < n; y += 1) for (int b = 0; b < BOX; b += 1) box[b * n + y] = a[o + y * step + b];
      for (int b = 0; b < BOX; b += 1) line(box + b * n, n, R, round);
      for (int y = 0; y < n; y += 1) for (int b = 0; b < BOX; b += 1) a[o + y * step + b] = box[b * n + y];
    }
  }
}
/** `T`: the push's potential times the growth, in squares^2. Hands back the farthest any goes, in squares. */
EXPORT float gather(float *T, float *hull, i16 *off, unsigned short *hot, int nx, int ny, int nz, int round, int R, float keep) {
  const int flat = nx * ny, n = flat * nz;
  for (int i = 1; i < MOST; i += 1) under[i] = 1.0 / i;
  __builtin_memcpy(hull, T, (unsigned long)n * 4);
  least3(hull, nx, ny, nz, R, round);
  for (int i = 0; i < n; i += 1) hull[i] = -hull[i];
  least3(hull, nx, ny, nz, R, round);
  float far = 0;
  const v128_t half = wasm_f32x4_splat(0.5f), to = wasm_f32x4_splat(256);
  for (int z = 0, i = 0; z < nz; z += 1) {
    const int zu = z < nz - 1 ? flat : round ? flat - n : 0, zd = z > 0 ? -flat : round ? n - flat : 0;
    for (int y = 0; y < ny; y += 1) {
      const int yu = y < ny - 1 ? nx : round ? nx - flat : 0, yd = y > 0 ? -nx : round ? flat - nx : 0;
      for (int x = 0; x < nx; x += 1, i += 1) {
        const int xu = x < nx - 1 ? 1 : round ? 1 - nx : 0, xd = x > 0 ? -1 : round ? nx - 1 : 0;
        const float past = T[i] + hull[i], free = past < 0.02f ? 1 - past * 50 : 0, k = free + (1 - free) * keep;
        const v128_t h = wasm_f32x4_mul(half, wasm_f32x4_sub(wasm_f32x4_make(hull[i + xd], hull[i + yd], hull[i + zd], 0), wasm_f32x4_make(hull[i + xu], hull[i + yu], hull[i + zu], 0)));
        const v128_t g = wasm_f32x4_sub(wasm_f32x4_mul(half, wasm_f32x4_sub(wasm_f32x4_make(T[i + xu], T[i + yu], T[i + zu], 0), wasm_f32x4_make(T[i + xd], T[i + yd], T[i + zd], 0))), h);
        const v128_t d = wasm_f32x4_add(h, wasm_f32x4_mul(g, wasm_f32x4_splat(k))), a = wasm_f32x4_abs(d), g2 = wasm_f32x4_mul(g, g);
        far = most(far, most(wasm_f32x4_extract_lane(a, 0), most(wasm_f32x4_extract_lane(a, 1), wasm_f32x4_extract_lane(a, 2))));
        const v128_t r = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor(wasm_f32x4_add(wasm_f32x4_mul(d, to), half)));
        off[i * 3] = (i16)wasm_i32x4_extract_lane(r, 0); off[i * 3 + 1] = (i16)wasm_i32x4_extract_lane(r, 1); off[i * 3 + 2] = (i16)wasm_i32x4_extract_lane(r, 2);
        const float gone = __builtin_floorf(__builtin_sqrtf(wasm_f32x4_extract_lane(g2, 0) + wasm_f32x4_extract_lane(g2, 1) + wasm_f32x4_extract_lane(g2, 2)) * 256 + 0.5f);
        hot[i] = (unsigned short)(int)least(65535, gone);
      }
    }
  }
  return far;
}
