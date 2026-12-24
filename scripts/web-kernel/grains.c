/*
 * THE WEB IN DEPTH, the kernel of its helper: the sums of `grainsOf` in app/lib/backdrops/cyclical/web-grains.ts, which says what they mean and is what they are held against
 * (Temp/check-omega-web-depth.cjs). One slice of boxes at a time: `slice` lays the cloth into its cubes, `emit` makes grains of them. Every browser runs these sums alike, to the last digit.
 * Built by `node scripts/web-kernel/build.cjs` (clang) into web-grains-kernel.ts.
 */
#include <wasm_simd128.h>
typedef unsigned int u32; typedef unsigned short u16; typedef unsigned char u8;
typedef struct {
  short *off; u16 *hot; u8 *fold, *lit; u16 *more; short *span; float *cube, *extra;
  u32 *at; u8 *much, *warm, *folds; u32 *boxes;
  int nx, ny, nz, whole, per, side, cx, cy, deep, round_z, tall, wide, bx, by, room;
  float each, turn, ox, oy, oz, share, edge, least, thread, thin, back, far_from;
  float far[256];
} All;
#define OUT __attribute__((visibility("default")))
#define SEG 16
static inline float ease(float t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
static inline float minf(float a, float b) { return a < b ? a : b; }
static inline int up(int v, int n) { return v + 1 < n ? v + 1 : 0; }
OUT u32 size_of(void) { return sizeof(All); }

/** How deep each stretch of a row of cells reaches (its least and its most, as moved): so that a slice passes by what never comes there. And how often each cell is read each way (four bits each): more along the way it is stretched. And how far each dot's cloth has fallen in (`foldsOf`). */
#define DOT(i) wasm_v128_load64_zero(off + (i) * 3)
OUT int spans(All *a, float stretch) {
  const int nx = a->nx, ny = a->ny, nz = a->nz, rows = a->whole ? ny : ny - 1, last = a->whole ? nx : nx - 1; const short *off = a->off; int torn = 0;
  for (int z = 0; z < (a->whole ? nz : nz - 1); z++) for (int y = 0; y < rows; y++) {
    const int r0 = (z * ny + y) * nx, r1 = (z * ny + up(y, ny)) * nx, r2 = (up(z, nz) * ny + y) * nx, r3 = (up(z, nz) * ny + up(y, ny)) * nx;
    for (int s = 0; s * SEG < last; s++) {
      int lo = 32767, hi = -32768; const int end = (s + 1) * SEG < last ? (s + 1) * SEG : last;
      for (int x = s * SEG; x <= end; x++) { const int q = x < nx ? x : 0; const int rs[4] = { r0, r1, r2, r3 }; for (int k = 0; k < 4; k++) { const int v = off[(rs[k] + q) * 3 + 2]; if (v < lo) lo = v; if (v > hi) hi = v; } }
      short *sp = a->span + ((z * ny + y) * (nx / SEG) + s) * 2; sp[0] = lo; sp[1] = hi;
      for (int x = s * SEG; x < end; x++) {
        const int xu = up(x, nx); const v128_t c[8] = { DOT(r0 + x), DOT(r0 + xu), DOT(r1 + x), DOT(r1 + xu), DOT(r2 + x), DOT(r2 + xu), DOT(r3 + x), DOT(r3 + xu) }; int packed = 0;
        for (int w = 0; w < 3; w++) {
          static const u8 PAIRS[3][8] = { { 0, 1, 2, 3, 4, 5, 6, 7 }, { 0, 2, 1, 3, 4, 6, 5, 7 }, { 0, 4, 1, 5, 2, 6, 3, 7 } }; const u8 *o = PAIRS[w]; v128_t most = wasm_i16x8_splat(0);
          for (int k = 0; k < 8; k += 2) most = wasm_i16x8_max(most, wasm_i16x8_abs(wasm_i16x8_sub(c[o[k]], c[o[k + 1]])));
          int l = wasm_i16x8_extract_lane(most, 0); if (wasm_i16x8_extract_lane(most, 1) > l) l = wasm_i16x8_extract_lane(most, 1); if (wasm_i16x8_extract_lane(most, 2) > l) l = wasm_i16x8_extract_lane(most, 2);
          const float wide = a->each + l * a->turn; int m = a->per; if (wide >= stretch * a->per) { m = (int)__builtin_ceilf(wide / 1.1f); if (m > 15) m = 15; torn++; }
          packed |= m << (4 * w);
        }
        a->more[r0 + x] = packed;
      }
    }
  }
  return torn;
}
/** How many of each dot's three directions have fallen in: `foldsOf` in web-grains.ts. `wall`, `knot`, `soft` as there. */
OUT void folds(All *a, float wall, float knot, float begin, float soft) {
  const int nx = a->nx, ny = a->ny, nz = a->nz; const short *off = a->off; const float by = 0.5f / 256, by2 = by / 2, to = 255.0f / (wall + 1 + knot);
  for (int z = 0, i = 0; z < nz; z++) { const int zu = (z + 1 < nz ? 1 : 1 - nz) * nx * ny * 3, zd = (z > 0 ? -1 : nz - 1) * nx * ny * 3;
    for (int y = 0; y < ny; y++) { const int yu = (y + 1 < ny ? 1 : 1 - ny) * nx * 3, yd = (y > 0 ? -1 : ny - 1) * nx * 3;
      for (int x = 0; x < nx; x++, i++) {
        const short *o = off + i * 3; const int xu = x + 1 < nx ? 3 : 3 - nx * 3, xd = x > 0 ? -3 : nx * 3 - 3;
        const float A = 1 + by * (o[xu] - o[xd]), D = 1 + by * (o[yu + 1] - o[yd + 1]), F = 1 + by * (o[zu + 2] - o[zd + 2]);
        const float b = by2 * (o[yu] - o[yd] + o[xu + 1] - o[xd + 1]), e = by2 * (o[zu] - o[zd] + o[xu + 2] - o[xd + 2]), g = by2 * (o[zu + 1] - o[zd + 1] + o[yu + 2] - o[yd + 2]);
        const float q = (A + D + F) / 3, p = __builtin_sqrtf(((A - q) * (A - q) + (D - q) * (D - q) + (F - q) * (F - q) + 2 * (b * b + e * e + g * g)) / 6) + 1e-9f, ip = 1 / p;
        const float d0 = (A - q) * ip, d1 = (D - q) * ip, d2 = (F - q) * ip, b1 = b * ip, e1 = e * ip, g1 = g * ip;
        float h = (d0 * (d1 * d2 - g1 * g1) - b1 * (b1 * d2 - g1 * e1) + e1 * (b1 * g1 - d1 * e1)) / 2; h = h < -1 ? -1 : h > 1 ? 1 : h;
        // The cosine of a third of the angle whose cosine is h: by the cubic it solves (4c^3 - 3c = h), no table and no library.
        float c = 0.5f + 0.5f * __builtin_sqrtf((1 + h) / 2); for (int k = 0; k < 4; k++) c -= (4 * c * c * c - 3 * c - h) / (12 * c * c - 3 + 1e-6f); c = c < 0.5f ? 0.5f : c > 1 ? 1 : c;
        const float most = q + 2 * p * c, least = q + 2 * p * (-0.5f * c - 0.8660254f * __builtin_sqrtf(1 - c * c)), middle = 3 * q - most - least;
        a->fold[i] = (u8)((wall + 1 - ease((middle - begin) / soft) + knot * (1 - ease((most - begin) / soft))) * to + 0.5f);
      } } }
}
static inline v128_t corner(const All *a, int row, int x, int nx) { const v128_t v = wasm_v128_load(a->off + (row + (x < nx ? x : 0)) * 3); return wasm_f32x4_mul(wasm_f32x4_convert_i32x4(wasm_i32x4_extend_low_i16x8(v)), wasm_f32x4_splat(a->turn)); }

/** One slice's cubes, `from` cubes deep in the box: each cell of the cloth read `more` times each way between its eight dots. */
OUT void slice(All *a, int from) {
  const int nx = a->nx, ny = a->ny, nz = a->nz, whole = a->whole, last = whole ? nx : nx - 1, cx = a->cx, cy = a->cy, deep = a->deep; const float each = a->each, turn = a->turn;
  __builtin_memset(a->cube, 0, (unsigned long)cx * cy * deep * 16); __builtin_memset(a->extra, 0, (unsigned long)cx * cy * deep * 8);
  for (int turnz = whole ? -1 : 0; turnz <= (whole ? 1 : 0); turnz++) for (int z = 0; z < (whole ? nz : nz - 1); z++) {
    const float Z0 = a->oz + z * each - from + turnz * a->round_z;
    for (int y = 0; y < (whole ? ny : ny - 1); y++) {
      const int r0 = (z * ny + y) * nx, r1 = (z * ny + up(y, ny)) * nx, r2 = (up(z, nz) * ny + y) * nx, r3 = (up(z, nz) * ny + up(y, ny)) * nx; const float Y0 = a->oy + y * each;
      for (int s = 0; s * SEG < last; s++) {
        const short *sp = a->span + ((z * ny + y) * (nx / SEG) + s) * 2;
        if (Z0 + each + sp[1] * turn < 0 || Z0 + sp[0] * turn >= deep) continue;
        const int end = (s + 1) * SEG < last ? (s + 1) * SEG : last; int x = s * SEG;
        const v128_t up1 = wasm_f32x4_make(0, each, 0, 0), up2 = wasm_f32x4_make(0, 0, each, 0), right = wasm_f32x4_make(each, 0, 0, 0);
        v128_t base = wasm_f32x4_make(a->ox + x * each, Y0, Z0, 0);
        v128_t A = wasm_f32x4_add(base, corner(a, r0, x, nx)), B = wasm_f32x4_add(wasm_f32x4_add(base, up1), corner(a, r1, x, nx)), C = wasm_f32x4_add(wasm_f32x4_add(base, up2), corner(a, r2, x, nx)), D = wasm_f32x4_add(wasm_f32x4_add(wasm_f32x4_add(base, up1), up2), corner(a, r3, x, nx));
        for (; x < end; x++) {
          base = wasm_f32x4_make(a->ox + (x + 1) * each, Y0, Z0, 0);
          const v128_t E = wasm_f32x4_add(base, corner(a, r0, x + 1, nx)), F = wasm_f32x4_add(wasm_f32x4_add(base, up1), corner(a, r1, x + 1, nx)), G = wasm_f32x4_add(wasm_f32x4_add(base, up2), corner(a, r2, x + 1, nx)), H = wasm_f32x4_add(wasm_f32x4_add(wasm_f32x4_add(base, up1), up2), corner(a, r3, x + 1, nx));
          const v128_t A0 = A, B0 = B, C0 = C, D0 = D; A = E; B = F; C = G; D = H;
          const v128_t lo = wasm_f32x4_min(wasm_f32x4_min(wasm_f32x4_min(A0, B0), wasm_f32x4_min(C0, D0)), wasm_f32x4_min(wasm_f32x4_min(E, F), wasm_f32x4_min(G, H))), hi = wasm_f32x4_max(wasm_f32x4_max(wasm_f32x4_max(A0, B0), wasm_f32x4_max(C0, D0)), wasm_f32x4_max(wasm_f32x4_max(E, F), wasm_f32x4_max(G, H)));
          if (wasm_f32x4_extract_lane(hi, 2) < 0 || wasm_f32x4_extract_lane(lo, 2) >= deep) continue;
          const int dot = r0 + x, packed = a->more[dot], n = packed & 15, nj = (packed >> 4) & 15, nk = packed >> 8;
          float own = a->share / (float)(n * nj * nk); if (a->lit) own *= a->lit[dot] / 255.0f; if (own == 0) continue;
          // (To its faces a lattice says less and less, as the coarser one says more: each way by itself, the least of them counts.)
          int fading = 0; if (a->edge > 0) { const float g = 1.0f / a->edge; float m = minf(minf(minf(x, nx - 1 - x), minf(y, ny - 1 - y)), minf(z, nz - 1 - z)); fading = m * g < 1; }
          const float heat = a->hot[dot], fell = a->fold[dot], step = 1.0f / n, stepj = 1.0f / nj, stepk = 1.0f / nk;
          for (int k = 0; k < nk; k++) { const float fz = (k + 0.5f) * stepk; const v128_t wz = wasm_f32x4_splat(fz);
            const v128_t P0 = wasm_f32x4_add(A0, wasm_f32x4_mul(wasm_f32x4_sub(C0, A0), wz)), P1 = wasm_f32x4_add(B0, wasm_f32x4_mul(wasm_f32x4_sub(D0, B0), wz)), Q0 = wasm_f32x4_add(E, wasm_f32x4_mul(wasm_f32x4_sub(G, E), wz)), Q1 = wasm_f32x4_add(F, wasm_f32x4_mul(wasm_f32x4_sub(H, F), wz));
            for (int j = 0; j < nj; j++) { const float fy = (j + 0.5f) * stepj; const v128_t wy = wasm_f32x4_splat(fy);
              const v128_t L = wasm_f32x4_add(P0, wasm_f32x4_mul(wasm_f32x4_sub(P1, P0), wy)), R = wasm_f32x4_add(Q0, wasm_f32x4_mul(wasm_f32x4_sub(Q1, Q0), wy)), along = wasm_f32x4_mul(wasm_f32x4_sub(R, L), wasm_f32x4_splat(step));
              v128_t p = wasm_f32x4_add(L, wasm_f32x4_mul(along, wasm_f32x4_splat(0.5f)));
              for (int i = 0; i < n; i++, p = wasm_f32x4_add(p, along)) {
                const v128_t f = wasm_f32x4_floor(p), c = wasm_i32x4_trunc_sat_f32x4(f);
                const int w = wasm_i32x4_extract_lane(c, 2); if (w < 0 || w >= deep) continue;
                int u = wasm_i32x4_extract_lane(c, 0), v = wasm_i32x4_extract_lane(c, 1);
                if (whole) { if (u < 0) u += cx; else if (u >= cx) u -= cx; if (v < 0) v += cy; else if (v >= cy) v -= cy; }
                if (u < 0 || v < 0 || u >= cx || v >= cy) continue;
                float m = own;
                if (fading) { const float X = x + (i + 0.5f) * step, Y = y + fy, Z = z + fz; m *= ease(minf(minf(minf(X, nx - X), minf(Y, ny - Y)), minf(Z, nz - Z)) / a->edge); }
                const u32 o = (w * cy + v) * cx + u; const v128_t part = wasm_f32x4_sub(p, f);
                float *q = a->cube + o * 4; wasm_v128_store(q, wasm_f32x4_add(wasm_v128_load(q), wasm_f32x4_mul(wasm_f32x4_replace_lane(part, 3, 1.0f), wasm_f32x4_splat(m))));
                a->extra[o * 2] += m * heat; a->extra[o * 2 + 1] += m * fell;
              }
            }
          }
        }
      }
    }
  }
}
/** The logarithm to two, to a thousandth and better, of + - x / alone. */
static inline float log2of(float v) { union { float f; u32 i; } a = { v }; int e = (int)(a.i >> 23) - 127; a.i = (a.i & 0x7fffff) | 0x3f800000; if (a.f > 1.41421356f) { a.f *= 0.5f; e++; } const float t = (a.f - 1) / (a.f + 1), t2 = t * t; return e + 2.88539008f * t * (1 + t2 * (0.33333333f + t2 * (0.2f + t2 * 0.142857143f))); }
static inline u8 byte_of(float v, float from, float steps) { const float t = __builtin_floorf((log2of(v) - from) * steps + 0.5f); return t < 1 ? 1 : t > 255 ? 255 : (u8)t; }
static inline u32 clip(float v) { return v > 1023 ? 1023 : (u32)v; }

/** The slice's boxes from number `box` on, until the room for their grains is full: what comes to `at`, `much`, `warm`, `folds`; three numbers a box (how many are seen from far, how many are grains of their own, how many in all) in `boxes`. Hands the box to go on with. */
OUT int emit(All *a, int box, int boxes) {
  const int S = a->side, w = a->wide, hs = S / w, most = S * S * S + hs * hs * hs, cx = a->cx, cy = a->cy; const float to = 1024.0f / S, big = 1.0f / (w * w * w);
  static u32 rest[8000]; static u8 rm[8000], rw[8000], rf[8000]; static float hm[4096 * 6]; int n = 0;
  for (; box < boxes; box++) {
    if (n + most > a->room) return box;
    const int bx = box % a->bx, by = (box / a->bx) % a->by, bz = box / (a->bx * a->by), begin = n; int others = 0; __builtin_memset(hm, 0, hs * hs * hs * 20);
    for (int z = 0; z < S; z++) for (int y = 0; y < S; y++) { const u32 row = ((bz * S + z) * cy + by * S + y) * cx + bx * S; for (int x = 0; x < S; x++) {
      const float *q = a->cube + (row + x) * 4, *e = a->extra + (row + x) * 2, m = q[3]; if (m == 0) continue;
      const float X = x + q[0] / m, Y = y + q[1] / m, Z = z + q[2] / m;
      const u8 mu = byte_of(m, -4, 16), fo = (u8)(e[1] / m + 0.5f); const int seen = m >= a->thread && mu + a->far[fo] > a->far_from;
      if (m < a->least && !seen) { float *h = hm + (((z / w) * hs + y / w) * hs + x / w) * 5; h[0] += m; h[1] += m * X; h[2] += m * Y; h[3] += m * Z; h[4] += e[0]; continue; }
      const u32 at = (clip(Z * to) << 20) | (clip(Y * to) << 10) | clip(X * to); const u8 wa = byte_of(e[0] / m * a->back + 1e-9f, -14, 20);
      if (seen) { a->at[n] = at; a->much[n] = mu; a->warm[n] = wa; a->folds[n++] = fo; } else { rest[others] = at; rm[others] = mu; rw[others] = wa; rf[others++] = fo; }
    } }
    u32 *said = a->boxes + box * 3; said[0] = n - begin;
    for (int i = 0; i < others; i++) { a->at[n] = rest[i]; a->much[n] = rm[i]; a->warm[n] = rw[i]; a->folds[n++] = rf[i]; }
    said[1] = n - begin;
    for (int h = 0; h < hs * hs * hs; h++) { const float *q = hm + h * 5, m = q[0], v = m * big; if (v < a->thin) continue; a->at[n] = (clip(q[3] / m * to) << 20) | (clip(q[2] / m * to) << 10) | clip(q[1] / m * to); a->much[n] = byte_of(v, -4, 16); a->warm[n] = byte_of(q[4] / m * a->back + 1e-9f, -14, 20); a->folds[n++] = 0; }
    said[2] = n - begin;
  }
  return box;
}
