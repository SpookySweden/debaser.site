/* THE WEB IN DEPTH: `app/lib/backdrops/cyclical/web-gather.ts`'s own sums: what has met draws together in small steps, each piece up the slope of what lies near by. Built by build.cjs. No fused sums, so every browser has the same. */
#include <wasm_simd128.h>
typedef unsigned int u32;
typedef signed short i16;
#define EXPORT __attribute__((visibility("default")))
static inline int down(float v) { return (int)__builtin_floorf(v); }
static inline float least(float a, float b) { return a < b ? a : b; }
static inline float most(float a, float b) { return a > b ? a : b; }

/** How much lies in each square; or, `wide` 2, in squares twice as wide. */
static void laid(const i16 *off, float *lies, int sx, int sy, int sz, int round, int wide) {
  const int nx = sx / wide, ny = sy / wide, nz = sz / wide, flat = nx * ny, n = flat * nz, mx = nx - 1, my = ny - 1, mz = nz - 1;
  const v128_t scale = wasm_f32x4_splat(1.0f / wide);
  __builtin_memset(lies, 0, (unsigned long)n * 4);
  const float by = 1.0f / 256;
  const i16 *o = off;
  for (int z = 0; z < sz; z += 1) for (int y = 0; y < sy; y += 1) for (int x = 0; x < sx; x += 1, o += 3) {
    const v128_t p = wasm_f32x4_mul(wasm_f32x4_add(wasm_f32x4_make(x, y, z, 0), wasm_f32x4_mul(wasm_f32x4_convert_i32x4(wasm_i32x4_make(o[0], o[1], o[2], 0)), wasm_f32x4_splat(by))), scale), whole = wasm_f32x4_floor(p), part = wasm_f32x4_sub(p, whole), at = wasm_i32x4_trunc_sat_f32x4(whole);
    const int a = wasm_i32x4_extract_lane(at, 0), b = wasm_i32x4_extract_lane(at, 1), c = wasm_i32x4_extract_lane(at, 2);
    if (!round && (a < 0 || b < 0 || c < 0 || a >= mx || b >= my || c >= mz)) continue;
    const float fu = wasm_f32x4_extract_lane(part, 0), fv = wasm_f32x4_extract_lane(part, 1), fw = wasm_f32x4_extract_lane(part, 2);
    const int a0 = a & mx, a1 = (a + 1) & mx, b0 = (b & my) * nx, b1 = ((b + 1) & my) * nx, c0 = (c & mz) * flat, c1 = ((c + 1) & mz) * flat;
    // (Two rows' two squares each, before and behind.)
    const v128_t q = wasm_f32x4_mul(wasm_f32x4_make(1 - fu, fu, 1 - fu, fu), wasm_f32x4_make(1 - fv, 1 - fv, fv, fv)), n0 = wasm_f32x4_mul(q, wasm_f32x4_splat(1 - fw)), n1 = wasm_f32x4_mul(q, wasm_f32x4_splat(fw));
    if (a1 == a0 + 1) {
#define PAIR(place, v, half) { float *t = lies + (place); wasm_v128_store64_lane(t, wasm_f32x4_add(wasm_v128_load64_lane(t, v, half), v), half); }
      PAIR(c0 + b0 + a0, n0, 0) PAIR(c0 + b1 + a0, n0, 1) PAIR(c1 + b0 + a0, n1, 0) PAIR(c1 + b1 + a0, n1, 1)
      continue;
    }
    lies[c0 + b0 + a0] += wasm_f32x4_extract_lane(n0, 0); lies[c0 + b0 + a1] += wasm_f32x4_extract_lane(n0, 1); lies[c0 + b1 + a0] += wasm_f32x4_extract_lane(n0, 2); lies[c0 + b1 + a1] += wasm_f32x4_extract_lane(n0, 3);
    lies[c1 + b0 + a0] += wasm_f32x4_extract_lane(n1, 0); lies[c1 + b0 + a1] += wasm_f32x4_extract_lane(n1, 1); lies[c1 + b1 + a0] += wasm_f32x4_extract_lane(n1, 2); lies[c1 + b1 + a1] += wasm_f32x4_extract_lane(n1, 3);
  }
}
EXPORT void lies(const i16 *off, float *out, int nx, int ny, int nz, int round, int wide) { laid(off, out, nx, ny, nz, round, wide); }
static inline int wrap(int i, int n, int round) { return round ? i & (n - 1) : i < 0 ? 0 : i >= n ? n - 1 : i; }
#define LONG 512
/* A slice of `n` rows of `nx`, run together over `r` squares three times down it, whole rows added up at once. (Nothing is carried along, so no rounding piles up.) */
static float slice[2][LONG * LONG] __attribute__((aligned(16)));
static int down3(int now, int nx, int n, int r, int round) {
  const v128_t by = wasm_f32x4_splat(1.0f / (2 * r + 1));
  for (int pass = 0; pass < 3; pass += 1, now ^= 1) for (int i = 0; i < n; i += 1) {
    const float *at[17];
    for (int j = -r; j <= r; j += 1) at[j + r] = slice[now] + wrap(i + j, n, round) * nx;
    float *t = slice[now ^ 1] + i * nx;
    for (int x = 0; x < nx; x += 4) {
      v128_t s = wasm_v128_load(at[0] + x);
      for (int j = 1; j <= 2 * r; j += 1) s = wasm_f32x4_add(s, wasm_v128_load(at[j] + x));
      wasm_v128_store(t + x, wasm_f32x4_mul(s, by));
    }
  }
  return now;
}
static void across3(float *row, int nx, int r, int round) {
  const v128_t by = wasm_f32x4_splat(1.0f / (2 * r + 1));
  float line[LONG + 32];
  for (int pass = 0; pass < 3; pass += 1) {
    __builtin_memcpy(line + 16, row, nx * 4);
    for (int i = 1; i <= r; i += 1) { line[16 - i] = row[wrap(-i, nx, round)]; line[15 + nx + i] = row[wrap(nx - 1 + i, nx, round)]; }
    for (int x = 0; x < nx; x += 4) {
      v128_t s = wasm_v128_load(line + 16 + x - r);
      for (int j = 1 - r; j <= r; j += 1) s = wasm_f32x4_add(s, wasm_v128_load(line + 16 + x + j));
      wasm_v128_store(row + x, wasm_f32x4_mul(s, by));
    }
  }
}
/* All of it, in place: a slice across and down, while it is at hand; then the third way. */
static void together_run(float *a, int nx, int ny, int nz, int r, int round) {
  const int flat = nx * ny;
  for (int z = 0; z < nz; z += 1) {
    float *own = a + z * flat;
    __builtin_memcpy(slice[0], own, flat * 4);
    for (int y = 0; y < ny; y += 1) across3(slice[0] + y * nx, nx, r, round);
    __builtin_memcpy(own, slice[down3(0, nx, ny, r, round)], flat * 4);
  }
  for (int y = 0; y < ny; y += 1) {
    for (int z = 0; z < nz; z += 1) __builtin_memcpy(slice[0] + z * nx, a + z * flat + y * nx, nx * 4);
    const float *got = slice[down3(0, nx, nz, r, round)];
    for (int z = 0; z < nz; z += 1) __builtin_memcpy(a + z * flat + y * nx, got + z * nx, nx * 4);
  }
}

/* One step. `off`: three to a dot, 256ths of a square; `lies`: room for a number a dot. */
EXPORT void together(i16 *off, float *lies, int nx, int ny, int nz, int round, int reach, float part, float far, float from, float over) {
  const int flat = nx * ny, mx = nx - 1, my = ny - 1, mz = nz - 1;
  laid(off, lies, nx, ny, nz, round, 1);
  together_run(lies, nx, ny, nz, reach, round);
  const float *a0 = lies;
  const float by = 1.0f / 256;
  i16 *o = off;
  const v128_t reach4 = wasm_f32x4_splat(far), back4 = wasm_f32x4_splat(-far), half = wasm_f32x4_splat(0.5f);
  for (int z = 0; z < nz; z += 1) for (int y = 0; y < ny; y += 1) for (int x = 0; x < nx; x += 1, o += 3) {
    const v128_t was = wasm_i32x4_make(o[0], o[1], o[2], 0), p = wasm_f32x4_add(wasm_f32x4_add(wasm_f32x4_make(x, y, z, 0), wasm_f32x4_mul(wasm_f32x4_convert_i32x4(was), wasm_f32x4_splat(by))), half), whole = wasm_f32x4_floor(p), at = wasm_i32x4_trunc_sat_f32x4(whole);
    const int a = wasm_i32x4_extract_lane(at, 0), b = wasm_i32x4_extract_lane(at, 1), c = wasm_i32x4_extract_lane(at, 2);
    if (!round && (a < 1 || b < 1 || c < 1 || a >= mx || b >= my || c >= mz)) continue;
    const int A = a & mx, B = (b & my) * nx, E = (c & mz) * flat;
    const float m = a0[E + B + A];
    if (m <= from) continue;
    const float k = part * least(1, (m - from) / over) / m;
    const v128_t hi = wasm_f32x4_make(a0[E + B + ((a + 1) & mx)], a0[E + ((b + 1) & my) * nx + A], a0[((c + 1) & mz) * flat + B + A], 0), lo = wasm_f32x4_make(a0[E + B + ((a - 1) & mx)], a0[E + ((b - 1) & my) * nx + A], a0[((c - 1) & mz) * flat + B + A], 0);
    // (The slope at the place itself: it leans from this square's middle by how it bends.)
    const v128_t past = wasm_f32x4_sub(wasm_f32x4_sub(p, whole), half), bend = wasm_f32x4_sub(wasm_f32x4_add(hi, lo), wasm_f32x4_splat(2 * m)), slope = wasm_f32x4_add(wasm_f32x4_sub(hi, lo), wasm_f32x4_mul(wasm_f32x4_add(past, past), bend));
    const v128_t goes = wasm_f32x4_pmax(back4, wasm_f32x4_pmin(reach4, wasm_f32x4_mul(wasm_f32x4_splat(k), slope)));
    const v128_t to = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor(wasm_f32x4_add(wasm_f32x4_add(wasm_f32x4_convert_i32x4(was), wasm_f32x4_mul(goes, wasm_f32x4_splat(256))), half)));
    const v128_t kept = wasm_i16x8_narrow_i32x4(to, to);
    o[0] = wasm_i16x8_extract_lane(kept, 0); o[1] = wasm_i16x8_extract_lane(kept, 1); o[2] = wasm_i16x8_extract_lane(kept, 2);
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

/*
 * THE SAME STEP IN LITTLE ROOM, for the far lattice (17 million dots, a tab's memory is what is short): the same sums, bit for bit. `T0`, the ripples, stays as it is and is the only copy there is; its potential
 * (times `by`, and what the centre pulls, `pull`) is reckoned slice by slice where it is wanted; and the places are written over the hull behind the reader. So `off` begins 2 n + 4 nx ny + 16 bytes before `hull`:
 * six bytes to a dot after four, and never past the slice that is still to be read.
 * `pull`: null, or doubles: mass, soft; each square's distance^2 from it by x, y, z; how it dies away by x, y, z.
 */
#define FLAT (256 * 256)
static float slices[3][FLAT], hull0[FLAT];
static void slice_of(const float *T0, double by, const double *pull, int nx, int ny, int nz, int z, float *out) {
  const float *from = T0 + (long)z * nx * ny;
  const double *DX = pull ? pull + 2 : 0, *DY = DX + nx, *DZ = DY + ny, *EX = DZ + nz, *EY = EX + nx, *EZ = EY + ny;
  for (int y = 0, i = 0; y < ny; y += 1) {
    for (int x = 0; x < nx; x += 1) out[i + x] = (float)((double)from[i + x] * by);
    const double far = pull ? DZ[z] + DY[y] : 1;
    if (far < 0.6) {
      const double much = pull[0] * EZ[z] * EY[y];
      for (int x = 0; x < nx; x += 1) { const double q = far + DX[x]; if (q < 0.6) out[i + x] = (float)((double)out[i + x] + much * EX[x] / __builtin_sqrt(q + pull[1])); }
    }
    i += nx;
  }
}
EXPORT float gather_lean(const float *T0, double by, const double *pull, float *hull, i16 *off, unsigned short *hot, int nx, int ny, int nz, int round, int R, float keep) {
  const int flat = nx * ny, n = flat * nz;
  if (flat > FLAT) return -1;
  for (int i = 1; i < MOST; i += 1) under[i] = 1.0 / i;
  for (int z = 0; z < nz; z += 1) slice_of(T0, by, pull, nx, ny, nz, z, hull + (long)z * flat);
  least3(hull, nx, ny, nz, R, round);
  for (int i = 0; i < n; i += 1) hull[i] = -hull[i];
  least3(hull, nx, ny, nz, R, round);
  __builtin_memcpy(hull0, hull, flat * 4);
  float far = 0;
  const v128_t half = wasm_f32x4_splat(0.5f), to = wasm_f32x4_splat(256);
  float *before = slices[0], *now = slices[1], *after = slices[2];
  slice_of(T0, by, pull, nx, ny, nz, round ? nz - 1 : 0, before);
  slice_of(T0, by, pull, nx, ny, nz, 0, now);
  for (int z = 0, i = 0; z < nz; z += 1) {
    const int last = z == nz - 1;
    slice_of(T0, by, pull, nx, ny, nz, last ? (round ? 0 : z) : z + 1, after);
    const int zd = z > 0 ? -flat : round ? n - flat : 0;
    for (int y = 0, p = 0; y < ny; y += 1) {
      const int yu = y < ny - 1 ? nx : round ? nx - flat : 0, yd = y > 0 ? -nx : round ? flat - nx : 0;
      for (int x = 0; x < nx; x += 1, i += 1, p += 1) {
        const int xu = x < nx - 1 ? 1 : round ? 1 - nx : 0, xd = x > 0 ? -1 : round ? nx - 1 : 0;
        const float behind = last ? (round ? hull0[p] : hull[i]) : hull[i + flat];
        const float past = now[p] + hull[i], free = past < 0.02f ? 1 - past * 50 : 0, k = free + (1 - free) * keep;
        const v128_t h = wasm_f32x4_mul(half, wasm_f32x4_sub(wasm_f32x4_make(hull[i + xd], hull[i + yd], hull[i + zd], 0), wasm_f32x4_make(hull[i + xu], hull[i + yu], behind, 0)));
        const v128_t g = wasm_f32x4_sub(wasm_f32x4_mul(half, wasm_f32x4_sub(wasm_f32x4_make(now[p + xu], now[p + yu], after[p], 0), wasm_f32x4_make(now[p + xd], now[p + yd], before[p], 0))), h);
        const v128_t d = wasm_f32x4_add(h, wasm_f32x4_mul(g, wasm_f32x4_splat(k))), a = wasm_f32x4_abs(d), g2 = wasm_f32x4_mul(g, g);
        far = most(far, most(wasm_f32x4_extract_lane(a, 0), most(wasm_f32x4_extract_lane(a, 1), wasm_f32x4_extract_lane(a, 2))));
        const v128_t r = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor(wasm_f32x4_add(wasm_f32x4_mul(d, to), half)));
        const float gone = __builtin_floorf(__builtin_sqrtf(wasm_f32x4_extract_lane(g2, 0) + wasm_f32x4_extract_lane(g2, 1) + wasm_f32x4_extract_lane(g2, 2)) * 256 + 0.5f);
        off[i * 3] = (i16)wasm_i32x4_extract_lane(r, 0); off[i * 3 + 1] = (i16)wasm_i32x4_extract_lane(r, 1); off[i * 3 + 2] = (i16)wasm_i32x4_extract_lane(r, 2);
        hot[i] = (unsigned short)(int)least(65535, gone);
      }
    }
    float *was = before; before = now; now = after; after = was;
  }
  return far;
}
