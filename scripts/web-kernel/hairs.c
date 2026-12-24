/*
 * THE WEB IN DEPTH, ITS HAIRS: a thin layer of the web before the eye, gathered as finely as the picture can show, wherever one looks and however near. The same closed form as web-hull.ts ("what meets, sticks"),
 * read where matter ENDS UP and not where it began: with T the push's potential times the growth, up(x) = least over q of T(q) + |x - q|^2 / 2; what lies at x began at q(x) = x - slope of up; and so much
 * lies in a cell as its corner of q is large: the determinant of q's own stretch. Its three stretches say what it is: one large, a wall; two, a hair or a thread; three, a knot. No dots, no steps in time.
 * The layer lies as the eye does, across, down, deep; T is read out of the block's own lattice (smoothly) and out of a small tile of finer ripples (web-hairs.ts). + - x / alone: alike in every browser.
 * Built by `node scripts/web-kernel/build.cjs` (clang) into web-hairs-kernel.ts.
 */
#include <wasm_simd128.h>
typedef unsigned int u32; typedef unsigned char u8;
typedef struct { float *c; int nx, ny, nz; float cell, from[3], by; } Field;
typedef struct {
  int ex, ey, ez, lx, ly, lz, ox, oy, oz, fields; float h; /* the cloth's own piece: how many cells each way, and which cell of it is the layer's first */ float at[3], right[3], down[3], ahead[3];
  Field f[4];
  float *a, *b, *t; int *hull; float *mass, *two, *three; float *rows;
} All;
#define OUT __attribute__((visibility("default")))
OUT u32 size_of(void) { return sizeof(All); }
static inline int wrap(int v, int n) { return v & (n - 1); }
static inline void weights(float t, float *w) { const float s = 1 - t; w[0] = s * s * s / 6; w[1] = (3 * t * t * t - 6 * t * t + 4) / 6; w[2] = (3 * s * s * s - 6 * s * s + 4) / 6; w[3] = t * t * t / 6; }
/** A field at a place (its squares' sizes are powers of two; it goes round), by cubic splines. */
static float read(const Field *f, float x, float y, float z) {
  const float k = 1 / f->cell; x = (x - f->from[0]) * k; y = (y - f->from[1]) * k; z = (z - f->from[2]) * k;
  const float a = __builtin_floorf(x), b = __builtin_floorf(y), c = __builtin_floorf(z); const int i = (int)a, j = (int)b, l = (int)c; float wx[4], wy[4], wz[4]; weights(x - a, wx); weights(y - b, wy); weights(z - c, wz);
  const int i0 = wrap(i - 1, f->nx), whole = i0 + 3 < f->nx; const v128_t WX = wasm_v128_load(wx); v128_t sum = wasm_f32x4_splat(0);
  for (int q = 0; q < 4; q++) { const u32 zz = (u32)wrap(l - 1 + q, f->nz) * f->ny; for (int p = 0; p < 4; p++) { const float *row = f->c + (zz + wrap(j - 1 + p, f->ny)) * f->nx; const v128_t v = whole ? wasm_v128_load(row + i0) : wasm_f32x4_make(row[i0], row[wrap(i, f->nx)], row[wrap(i + 1, f->nx)], row[wrap(i + 2, f->nx)]); sum = wasm_f32x4_add(sum, wasm_f32x4_mul(v, wasm_f32x4_splat(wz[q] * wy[p]))); } }
  sum = wasm_f32x4_mul(sum, WX); return (wasm_f32x4_extract_lane(sum, 0) + wasm_f32x4_extract_lane(sum, 1) + wasm_f32x4_extract_lane(sum, 2) + wasm_f32x4_extract_lane(sum, 3)) * f->by;
}
/** Along one line of `n`, of which the places from `lo` on, `many` of them, are wanted. */
static void line(const float *f, int n, int lo, int many, float *out, int stride, int *at, float *from) {
  int k = 0; at[0] = 0; from[0] = -1e30f; from[1] = 1e30f;
  for (int q = 1; q < n; q++) {
    float s; for (;;) { const int p = at[k]; s = (f[q] - f[p]) / (q - p) + 0.5f * (q + p); if (s > from[k] || k == 0) break; k--; }
    if (s <= from[k]) { at[k] = q; from[k + 1] = 1e30f; continue; }
    k++; at[k] = q; from[k] = s; from[k + 1] = 1e30f;
  }
  k = 0; for (int x = 0; x < many; x++) { const int X = x + lo; while (from[k + 1] < X) k++; const int p = at[k]; const float d = X - p; out[x * stride] = f[p] + 0.5f * d * d; }
}
static inline v128_t mix4(v128_t a, v128_t b, v128_t c, v128_t d, const float *w) { return wasm_f32x4_add(wasm_f32x4_add(wasm_f32x4_mul(a, wasm_f32x4_splat(w[0])), wasm_f32x4_mul(b, wasm_f32x4_splat(w[1]))), wasm_f32x4_add(wasm_f32x4_mul(c, wasm_f32x4_splat(w[2])), wasm_f32x4_mul(d, wasm_f32x4_splat(w[3])))); }
/** Through four places in a row, a quarter of the way and so on between the middle two. */
static inline void through(float t, float *w) { w[0] = -t * (t - 1) * (t - 2) / 6; w[1] = (t + 1) * (t - 1) * (t - 2) / 2; w[2] = -(t + 1) * t * (t - 2) / 2; w[3] = (t + 1) * t * (t - 1) / 6; }
/** A field on the cloth's piece, added to `a` ([y][x][z], lz a row): read at every `s`th place each way and run smoothly between, for a field is far smoother than the cells are small. */
static void spread(All *g, const Field *f, int s) {
  const int lx = g->lx, ly = g->ly, lz = g->lz, nx = (lx - 1) / s + 4, ny = (ly - 1) / s + 4, nz = (lz - 1) / s + 4, wide = (lz + 3) & ~3; const float h = g->h; float *A = g->a, *T = g->t;
  // Read: coarse in y and x and z; kept a slab of four y's at a time.
  float *plane[4]; const u32 one = (u32)nx * wide; for (int k = 0; k < 4; k++) plane[k] = T + one * k; float *raw = T + one * 4, *row = raw + (nz + 8) * 4;
  int had = -1; float w[4];
  for (int y = 0; y < ly; y++) {
    const int cy = y / s; while (had < cy + 3) {
      had++; float *to = plane[had & 3]; const float v = ((had - 1) * s - g->oy - 0.5f * g->ey) * h;
      for (int x = 0; x < nx; x++) { const float u = ((x - 1) * s - g->ox - 0.5f * g->ex) * h; float p[3], d[3]; for (int q = 0; q < 3; q++) { p[q] = g->at[q] + u * g->right[q] + v * g->down[q]; d[q] = g->ahead[q] * h; }
        float *r = to + (u32)x * wide; for (int z = 0; z < nz; z++) { const float o = (z - 1) * s - g->oz - 0.5f * g->ez; raw[z] = read(f, p[0] + o * d[0], p[1] + o * d[1], p[2] + o * d[2]); }
        if (s == 1) __builtin_memcpy(r, raw + 1, lz * 4); else for (int k = 0; k < s; k++) { through((float)k / s, w); for (int z = k, c = 0; z < lz; z += s, c++) r[z] = raw[c] * w[0] + raw[c + 1] * w[1] + raw[c + 2] * w[2] + raw[c + 3] * w[3]; }
      }
    }
    const float *a = plane[cy & 3], *b = plane[(cy + 1) & 3], *c = plane[(cy + 2) & 3], *d = plane[(cy + 3) & 3]; float wy[4]; through((float)(y - cy * s) / s, wy);
    if (s == 1) { float *o = A + (u32)y * lx * wide; const float *q = b + wide; for (u32 i = 0; i < (u32)lx * wide; i += 4) wasm_v128_store(o + i, wasm_f32x4_add(wasm_v128_load(o + i), wasm_v128_load(q + i))); continue; }
    for (u32 i = 0; i < one; i += 4) wasm_v128_store(row + i, mix4(wasm_v128_load(a + i), wasm_v128_load(b + i), wasm_v128_load(c + i), wasm_v128_load(d + i), wy));
    for (int x = 0; x < lx; x++) { const int cx = x / s; through((float)(x - cx * s) / s, w); const float *q = row + (u32)cx * wide; float *o = A + ((u32)y * lx + x) * wide; for (int z = 0; z < wide; z += 4) wasm_v128_store(o + z, wasm_f32x4_add(wasm_v128_load(o + z), mix4(wasm_v128_load(q + z), wasm_v128_load(q + wide + z), wasm_v128_load(q + 2 * wide + z), wasm_v128_load(q + 3 * wide + z), w))); }
  }
}
/** The whole of it: `b` comes to hold up() for ey by ex by ez places. */
OUT void gather(All *g) {
  const int ex = g->ex, ey = g->ey, ez = g->ez, lx = g->lx, ly = g->ly, lz = g->lz, wide = (lz + 3) & ~3; float *A = g->a, *col = g->rows, *from = col + 8192, *in = from + 8192; int *at = g->hull;
  __builtin_memset(A, 0, (unsigned long)lx * ly * wide * 4);
  for (int k = 0; k < g->fields; k++) { int s = (int)(g->f[k].cell / g->h / 1.4f); s = s < 1 ? 1 : s > 16 ? 16 : s; spread(g, &g->f[k], s); }
  // Depth first, and only the layer's own depth is kept on: A[y][x][z], ez a row.
  for (u32 r = 0; r < (u32)lx * ly; r++) { __builtin_memcpy(in, A + r * wide, lz * 4); line(in, lz, g->oz, ez, col, 1, at, from); __builtin_memcpy(A + r * ez, col, ez * 4); }
  for (int y = 0; y < ly; y++) for (int z = 0; z < ez; z++) { float *r = A + (u32)y * lx * ez + z; for (int x = 0; x < lx; x++) in[x] = r[x * ez]; line(in, lx, g->ox, ex, col, 1, at, from); for (int x = 0; x < ex; x++) r[x * ez] = col[x]; }
  for (int x = 0; x < ex; x++) for (int z = 0; z < ez; z++) { for (int y = 0; y < ly; y++) in[y] = A[((u32)y * lx + x) * ez + z]; line(in, ly, g->oy, ey, g->b + (u32)x * ez + z, ex * ez, at, from); }
}
/** Which piece of the cloth ends up in the layer: the least and the most of q, each way, in cells from the layer's first (six numbers into `mass`). */
OUT void whence(All *g) {
  const int ex = g->ex, ey = g->ey, ez = g->ez, n[3] = { ex, ey, ez }; const u32 step[3] = { ez, (u32)ex * ez, 1 }; float lo[3] = { 1e9f, 1e9f, 1e9f }, hi[3] = { -1e9f, -1e9f, -1e9f };
  for (int y = 0; y < ey; y++) for (int x = 0; x < ex; x++) for (int z = 0; z < ez; z++) { const int p[3] = { x, y, z }; const u32 i = ((u32)y * ex + x) * ez + z; for (int q = 0; q < 3; q++) { const int a = p[q] > 0, b = p[q] < n[q] - 1; const float v = p[q] - (g->b[i + b * step[q]] - g->b[i - a * step[q]]) / (a + b); if (v < lo[q]) lo[q] = v; if (v > hi[q]) hi[q] = v; } }
  for (int q = 0; q < 3; q++) { g->mass[q * 2] = lo[q]; g->mass[q * 2 + 1] = hi[q]; }
}
/** How much lies in each cell, and its light: by how many ways it has fallen in. A wall (one way) has hardly any, a hair or a thread (two) all of it. The stretch is read over `s` cells each way, for q goes in whole steps. */
OUT void lies(All *g, int s, float wall, float from, float to) {
  const int ex = g->ex, ey = g->ey, ez = g->ez, X = ez * s, Y = ex * ez * s; const float *u = g->b, k1 = 1.0f / (s * s), k2 = k1 / 4;
  __builtin_memset(g->mass, 0, (unsigned long)ex * ey * ez * 4); __builtin_memset(g->two, 0, (unsigned long)ex * ey * ez * 4);
  for (int y = s; y < ey - s; y++) for (int x = s; x < ex - s; x++) for (int z = 1; z < ez - 1; z++) {
    const int sz = z < s ? z : z >= ez - s ? ez - 1 - z : s; const float kz = 1.0f / (sz * sz), kxz = 1.0f / (4 * s * sz);
    const u32 i = ((u32)y * ex + x) * ez + z; const float c = u[i], a = 1 - (u[i + X] - 2 * c + u[i - X]) * k1, b = 1 - (u[i + Y] - 2 * c + u[i - Y]) * k1, d = 1 - (u[i + sz] - 2 * c + u[i - sz]) * kz;
    const float e = -(u[i + X + Y] - u[i + X - Y] - u[i - X + Y] + u[i - X - Y]) * k2, f = -(u[i + X + sz] - u[i + X - sz] - u[i - X + sz] + u[i - X - sz]) * kxz, k = -(u[i + Y + sz] - u[i + Y - sz] - u[i - Y + sz] + u[i - Y - sz]) * kxz;
    const float two = a * b - e * e + a * d - f * f + b * d - k * k, three = a * (b * d - k * k) - e * (e * d - k * f) + f * (e * k - b * f), one = a + b + d; if (three <= 0) continue;
    // (Two over one: about two in a wall however thick it is, and as much as the lesser of its two in a thread.)
    float t = (two / (one + 1e-6f) - from) / (to - from); t = t < 0 ? 0 : t > 1 ? 1 : t; g->mass[i] = three; g->two[i] = three * (wall + (1 - wall) * t * t * (3 - 2 * t));
  }
}
