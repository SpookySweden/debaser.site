/* ONE MORE ROLL OUT: `app/lib/backdrops/cyclical/out-gather.ts`'s own sums: what has met draws together in small steps, each piece up the slope of what lies near by. Built by build.cjs. No fused sums, so every browser has the same. */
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
