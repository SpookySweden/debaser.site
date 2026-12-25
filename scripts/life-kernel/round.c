/* THE LIFE OF THE SHAPE, the round whole's sums (app/lib/backdrops/cyclical/life-ripples.ts, life-cloth.ts): ripples even in four directions, read on the skin of a ball one dimension up; and each chart's
   ways turned into ways on that skin. Only + - x / and the root: the same in every browser. Built by `node scripts/life-kernel/build.cjs`. */
#include <wasm_simd128.h>
typedef unsigned int u32; typedef unsigned char u8; typedef short i16;
#define OUT __attribute__((visibility("default")))
#define M 64
#define M4 (M * M * M * M)
static inline u32 mix(u32 v) { v ^= v >> 16; v *= 0x7feb352du; v ^= v >> 15; v *= 0x846ca68bu; return v ^ (v >> 16); }
/** Waves dealt: `gain` by k² (`steps` to `most`, in the lattice's own numbers of waves squared), `bell` 4096 numbers of a bell's shape, `flat` what the reading takes away along one way. */
OUT void deal(float *re, float *im, const float *gain, float per, const float *bell, const float *flat, u32 seed) {
  int i = 0;
  for (int d = 0; d < M; d++) for (int z = 0; z < M; z++) for (int y = 0; y < M; y++) for (int x = 0; x < M; x++, i++) {
    const int a = x < M / 2 ? x : x - M, b = y < M / 2 ? y : y - M, c = z < M / 2 ? z : z - M, e = d < M / 2 ? d : d - M, k2 = a * a + b * b + c * c + e * e;
    const u32 r = mix((u32)i * 0x9e3779b1u + seed), s = mix(r + 0x6d2b79f5u); const float g = gain[(int)(k2 * per)] * flat[x] * flat[y] * flat[z] * flat[d];
    re[i] = g * bell[r >> 20]; im[i] = g * bell[s >> 20];
  }
}
static v128_t A[M], B[M]; static float C[M / 2], S[M / 2]; static u8 REV[M];
static int LONG = M;
/** `n`: how many squares each way the next waves have (32 or 64). */
OUT void size(int n) { LONG = n; int bits = 0; while ((1 << bits) < n) bits++; for (int i = 0; i < n; i++) { int r = 0; for (int b = 0; b < bits; b++) if (i & (1 << b)) r |= (n >> 1) >> b; REV[i] = r; } }
OUT void turns(const float *c, const float *s) { for (int i = 0; i < M / 2; i++) { C[i] = c[i]; S[i] = s[i]; } size(M); }
static void line(void) { const int n = LONG;
  for (int i = 0; i < n; i++) { const int j = REV[i]; if (i < j) { v128_t t = A[i]; A[i] = A[j]; A[j] = t; t = B[i]; B[i] = B[j]; B[j] = t; } }
  for (int size = 2; size <= n; size <<= 1) { const int h = size >> 1, step = M / size; for (int k = 0; k < h; k++) { const v128_t c = wasm_f32x4_splat(C[k * step]), s = wasm_f32x4_splat(S[k * step]); for (int u = k; u < n; u += size) { const int v = u + h; const v128_t x = wasm_f32x4_sub(wasm_f32x4_mul(A[v], c), wasm_f32x4_mul(B[v], s)), y = wasm_f32x4_add(wasm_f32x4_mul(A[v], s), wasm_f32x4_mul(B[v], c)); A[v] = wasm_f32x4_sub(A[u], x); B[v] = wasm_f32x4_sub(B[u], y); A[u] = wasm_f32x4_add(A[u], x); B[u] = wasm_f32x4_add(B[u], y); } } }
}
/** All four ways. */
OUT void wave(float *re, float *im) { const int N = LONG, N4 = N * N * N * N;
  for (int o = 0; o < N4; o += 4 * N) { for (int i = 0; i < N; i++) { A[i] = wasm_f32x4_make(re[o + i], re[o + N + i], re[o + 2 * N + i], re[o + 3 * N + i]); B[i] = wasm_f32x4_make(im[o + i], im[o + N + i], im[o + 2 * N + i], im[o + 3 * N + i]); } line();
    for (int i = 0; i < N; i++) { re[o + i] = wasm_f32x4_extract_lane(A[i], 0); re[o + N + i] = wasm_f32x4_extract_lane(A[i], 1); re[o + 2 * N + i] = wasm_f32x4_extract_lane(A[i], 2); re[o + 3 * N + i] = wasm_f32x4_extract_lane(A[i], 3); im[o + i] = wasm_f32x4_extract_lane(B[i], 0); im[o + N + i] = wasm_f32x4_extract_lane(B[i], 1); im[o + 2 * N + i] = wasm_f32x4_extract_lane(B[i], 2); im[o + 3 * N + i] = wasm_f32x4_extract_lane(B[i], 3); } }
  for (int step = N; step < N4; step *= N) for (int up = 0; up < N4; up += step * N) for (int o = up; o < up + step; o += 4) { for (int i = 0; i < N; i++) { A[i] = wasm_v128_load(re + o + i * step); B[i] = wasm_v128_load(im + o + i * step); } line(); for (int i = 0; i < N; i++) { wasm_v128_store(re + o + i * step, A[i]); wasm_v128_store(im + o + i * step, B[i]); } }
}
/** A field read at a place, smoothly (three squares each way). */
static inline float read(const float *f, float x, float y, float z, float d, const int m) {
  const float p[4] = {x, y, z, d}; int o[4][3]; float w[4][3];
  for (int q = 0; q < 4; q++) { const float n = __builtin_floorf(p[q] + 0.5f), t = p[q] - n; const int i = (int)n; for (int k = 0; k < 3; k++) o[q][k] = (i + k - 1) & (m - 1); w[q][0] = 0.5f * (0.5f - t) * (0.5f - t); w[q][1] = 0.75f - t * t; w[q][2] = 0.5f * (0.5f + t) * (0.5f + t); }
  float s = 0;
  for (int e = 0; e < 3; e++) for (int c = 0; c < 3; c++) { const float *g = f + (o[3][e] * m + o[2][c]) * m * m; const float *g0 = g + o[1][0] * m, *g1 = g + o[1][1] * m, *g2 = g + o[1][2] * m; const v128_t wy = wasm_f32x4_make(w[1][0], w[1][1], w[1][2], 0); v128_t v = wasm_f32x4_splat(0);
    for (int k = 0; k < 3; k++) { const int i = o[0][k]; v = wasm_f32x4_add(v, wasm_f32x4_mul(wasm_f32x4_splat(w[0][k]), wasm_f32x4_make(g0[i], g1[i], g2[i], 0))); }
    v = wasm_f32x4_mul(v, wy); s += w[3][e] * w[2][c] * (wasm_f32x4_extract_lane(v, 0) + wasm_f32x4_extract_lane(v, 1) + wasm_f32x4_extract_lane(v, 2)); }
  return s;
}
/** `out` += the field on a chart of `n` squares each way, `wide` from its middle to a side; `pole` 1: about the centre, -1: about the point farthest from it. `rot`: how the skin is turned (sixteen); `per`: lattice squares to a radius. Nothing beyond `last` of the middle is read (its square). */
OUT void chart(float *out, const float *f, int n, float wide, float pole, const float *rot, float per, float last, int m) {
  const float cell = 2 * wide / n; int i = 0;
  for (int z = 0; z < n; z++) for (int y = 0; y < n; y++) { const float c = (z - n / 2) * cell, b = (y - n / 2) * cell; for (int x = 0; x < n; x++, i++) { const float a = (x - n / 2) * cell, q = a * a + b * b + c * c; if (q > last) continue; const float s = 2 / (1 + q), p[4] = {a * s, b * s, c * s, pole * (1 - q) / (1 + q)}; float r[4];
    for (int k = 0; k < 4; k++) r[k] = (rot[k * 4] * p[0] + rot[k * 4 + 1] * p[1] + rot[k * 4 + 2] * p[2] + rot[k * 4 + 3] * p[3]) * per; out[i] += m == M ? read(f, r[0], r[1], r[2], r[3], M) : read(f, r[0], r[1], r[2], r[3], 32); } }
}
/** Read at a list of places of the skin (four numbers each), and that the other way round: what lies at the places laid into the field. */
OUT void readAt(float *out, const float *f, const float *at, int many, float per, int m) { for (int i = 0; i < many; i++) out[i] += read(f, at[i * 4] * per, at[i * 4 + 1] * per, at[i * 4 + 2] * per, at[i * 4 + 3] * per, m); }
OUT void layAt(const float *v, float *f, const float *at, int many, float per, int m) {
  for (int i = 0; i < many; i++) { int o[4][3]; float w[4][3]; for (int q = 0; q < 4; q++) { const float p = at[i * 4 + q] * per, n = __builtin_floorf(p + 0.5f), t = p - n; for (int k = 0; k < 3; k++) o[q][k] = ((int)n + k - 1) & (m - 1); w[q][0] = 0.5f * (0.5f - t) * (0.5f - t); w[q][1] = 0.75f - t * t; w[q][2] = 0.5f * (0.5f + t) * (0.5f + t); }
    for (int e = 0; e < 3; e++) for (int c = 0; c < 3; c++) for (int b = 0; b < 3; b++) { float *g = f + ((o[3][e] * m + o[2][c]) * m + o[1][b]) * m; const float k = v[i] * w[3][e] * w[2][c] * w[1][b]; for (int a = 0; a < 3; a++) g[o[0][a]] += k * w[0][a]; } }
}
/** A smooth list of ways (`n` squares each way, three numbers a square) read at squares x, y, z. */
static inline void soft(const float *c, int n, float x, float y, float z, float *o) {
  const int m = n - 1; const float a = __builtin_floorf(x), b = __builtin_floorf(y), d = __builtin_floorf(z), u = x - a, v = y - b, w = z - d; const int i = (int)a & m, j = (int)b & m, k = (int)d & m, i1 = (i + 1) & m, j1 = (j + 1) & m, k1 = (k + 1) & m; o[0] = o[1] = o[2] = 0;
  for (int q = 0; q < 8; q++) { const float s = (q & 1 ? u : 1 - u) * (q & 2 ? v : 1 - v) * (q & 4 ? w : 1 - w); const float *g = c + (((q & 4 ? k1 : k) * n + (q & 2 ? j1 : j)) * n + (q & 1 ? i1 : i)) * 3; o[0] += s * g[0]; o[1] += s * g[1]; o[2] += s * g[2]; }
}
static inline void ways(const i16 *f, int n, float x, float y, float z, float *o) {
  const int m = n - 1; const float a = __builtin_floorf(x), b = __builtin_floorf(y), d = __builtin_floorf(z), u = x - a, v = y - b, w = z - d; const int i = (int)a & m, j = (int)b & m, k = (int)d & m, i1 = (i + 1) & m, j1 = (j + 1) & m, k1 = (k + 1) & m; o[0] = o[1] = o[2] = 0;
  for (int q = 0; q < 8; q++) { const float s = (q & 1 ? u : 1 - u) * (q & 2 ? v : 1 - v) * (q & 4 ? w : 1 - w); const i16 *g = f + (((q & 4 ? k1 : k) * n + (q & 2 ? j1 : j)) * n + (q & 1 ? i1 : i)) * 3; o[0] += s * g[0]; o[1] += s * g[1]; o[2] += s * g[2]; }
}
/** A way on a chart as a way on the skin (four numbers). */
static inline void skinway(float x, float y, float z, const float *d, float pole, float *t) { const float q = x * x + y * y + z * z, s = 2 / (1 + q), e = x * d[0] + y * d[1] + z * d[2], g = s * s * e; t[0] = s * d[0] - g * x; t[1] = s * d[1] - g * y; t[2] = s * d[2] - g * z; t[3] = -pole * g; }
/* Sine and cosine of a small angle (under 1.6), by their sums. */
static inline float sine(float a) { const float q = a * a; return a * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72)))); }
static inline float cosine(float a) { const float q = a * a; return 1 - q / 2 * (1 - q / 12 * (1 - q / 30 * (1 - q / 56 * (1 - q / 90)))); }
static inline float ease(float t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
/** One chart made ready to be read: every piece's way, with what a chart can't say as a slope (`mend`, `nm` squares each way) put back, goes along the skin; about the seam both charts' words go over into
 *  one another, and a piece belongs to one of them (`lit`). `off`, `other`: this chart's and the other's, `fine` steps to a square. `band`: how wide the seam is, as a share. Hands the farthest any goes, in squares. */
OUT float bake(const i16 *off, const i16 *other, const float *mend, const float *mend2, int nm, int n, float wide, float pole, float fine, float band, i16 *to, u8 *lit) {
  const float cell = 2 * wide / n, by = cell / fine, small = (float)nm / n; float far = 0; int i = 0;
  const float in = 1 - band * 0.5f, out = 1 + band * 0.5f, in2 = in * in, out2 = out * out, last = (out + 3 * cell) * (out + 3 * cell);
  for (int z = 0; z < n; z++) for (int y = 0; y < n; y++) for (int x = 0; x < n; x++, i++) {
    const float a = (x - n / 2) * cell, b = (y - n / 2) * cell, c = (z - n / 2) * cell, q = a * a + b * b + c * c; lit[i] = 0; if (q > last) { to[i * 3] = off[i * 3]; to[i * 3 + 1] = off[i * 3 + 1]; to[i * 3 + 2] = off[i * 3 + 2]; continue; }
    float d[3], t[4]; soft(mend, nm, x * small, y * small, z * small, d); d[0] += off[i * 3] * by; d[1] += off[i * 3 + 1] * by; d[2] += off[i * 3 + 2] * by; skinway(a, b, c, d, pole, t);
    float own = 1;
    if (q > in2) { const float r = __builtin_sqrtf(q); own = 1 - ease((r - in) / (out - in)); const float A = a / q, Bb = b / q, Cc = c / q, u = A / cell + n / 2, v = Bb / cell + n / 2, w = Cc / cell + n / 2; float e[3], g[3], s[4]; ways(other, n, u, v, w, e); soft(mend2, nm, u * small, v * small, w * small, g); e[0] = e[0] * by + g[0]; e[1] = e[1] * by + g[1]; e[2] = e[2] * by + g[2]; skinway(A, Bb, Cc, e, -pole, s);
      /* (The other chart says 1 - its own share there: at r it is asked at 1 / r. Both are brought to the same sum.) */
      const float r2 = 1 / r, its = 1 - ease((r2 - in) / (out - in)), sum = own + its; own = sum > 0 ? own / sum : 0.5f; for (int k = 0; k < 4; k++) t[k] = own * t[k] + (1 - own) * s[k]; }
    const float s = 2 / (1 + q), p[4] = {a * s, b * s, c * s, pole * (1 - q) / (1 + q)}, l = __builtin_sqrtf(t[0] * t[0] + t[1] * t[1] + t[2] * t[2] + t[3] * t[3]), si = l > 1e-9f ? sine(l) / l : 1, co = cosine(l); float e[4]; for (int k = 0; k < 4; k++) e[k] = p[k] * co + t[k] * si;
    const float w = 1 / (1 + pole * e[3]), g[3] = {e[0] * w - a, e[1] * w - b, e[2] * w - c};
    for (int k = 0; k < 3; k++) { float v = g[k] / by; const float o = (v < 0 ? -v : v) / fine; if (o > far && own > 0) far = o; v = v < -32767 ? -32767 : v > 32767 ? 32767 : v; to[i * 3 + k] = (i16)__builtin_floorf(v + 0.5f); }
    /* (Whose it is, by the place itself, so that both say the same: a number out of the skin's own place, the same from either side but for its last digits.) */
    lit[i] = own >= 1 ? 255 : own <= 0 ? 0 : (mix((u32)i * 0x9e3779b1u + (pole > 0 ? 17u : 71u)) >> 8) < own * 16777216.0f ? 255 : 0;
  }
  return far;
}
/** A finer chart about the same point inside a coarser one: at `at` from the middle they go over into one another. Both are changed; their ways are slopes of the same chart, only their squares differ. `a`: the coarser. */
OUT void nest(i16 *a, u8 *la, float wideA, i16 *g, u8 *lg, float wideG, int n, float fine, float at, float band) {
  const float ca = 2 * wideA / n, cg = 2 * wideG / n, in = at * (1 - band * 0.5f), out = at * (1 + band * 0.5f);
  for (int pass = 0; pass < 2; pass++) { i16 *t = pass ? a : g, *o = pass ? g : a; u8 *l = pass ? la : lg; const float c = pass ? ca : cg, co = pass ? cg : ca; int i = 0;
    /* (The finer one is changed first, against the coarser as it was; the coarser then takes the finer's word, which is already half way: so its own share is asked of what was.) */
    for (int z = 0; z < n; z++) for (int y = 0; y < n; y++) for (int x = 0; x < n; x++, i++) {
      const float p[3] = {(x - n / 2) * c, (y - n / 2) * c, (z - n / 2) * c}, r = __builtin_sqrtf(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]), its = ease((r - in) / (out - in)), own = pass ? its : 1 - its; if (own >= 1) continue; if (r > out && !pass) { l[i] = 0; continue; } if (pass && r < in) { l[i] = 0; continue; }
      float e[3]; ways(o, n, p[0] / co + n / 2, p[1] / co + n / 2, p[2] / co + n / 2, e);
      if (!pass) for (int k = 0; k < 3; k++) t[i * 3 + k] = (i16)__builtin_floorf(t[i * 3 + k] * own + e[k] * (co / c) * (1 - own) + 0.5f);
      else for (int k = 0; k < 3; k++) t[i * 3 + k] = (i16)__builtin_floorf(e[k] * (co / c) + 0.5f);
      if (l[i]) l[i] = (mix((u32)i * 0x9e3779b1u + (pass ? 5u : 23u)) >> 8) < own * 16777216.0f ? 255 : 0;
    } }
}

static inline float expo(float x) { /* e to the x, for x under 0 */ if (x < -40) return 0; const float k = __builtin_floorf(x * 1.44269504f + 0.5f), r = x - k * 0.69314718f; union { u32 i; float f; } a = {(u32)(127 + (int)k) << 23}; return a.f * (1 + r * (1 + r * (0.5f + r * (0.16666667f + r * (0.041666667f + r * 0.0083333333f))))); }
/** The angle whose cosine is c, for c from 0.2 to 1. */
static inline float angle(float c) { const float s = __builtin_sqrtf(1 - c < 0 ? 0 : (1 - c) / (1 + c)), q = s * s; /* 2 atan s, s to 0.82 */ float t = s, o = 0; if (s > 0.41421356f) { t = (s - 1) / (s + 1); o = 0.78539816f; } const float t2 = t * t; (void)q; return 2 * (o + t * (1 - t2 * (0.33333333f - t2 * (0.2f - t2 * (0.14285714f - t2 * (0.11111111f - t2 * (0.09090909f - t2 * 0.07692308f))))))); }
/** What is gathered: the potential less its level, over the scale squared, dying away from `calm` to the chart's side; and what makes up the nearest true slope (`mend`: `nm` squares each way), in place. */
OUT void push(float *phi, const float *more, int nm, int n, float wide, float calm, float level, float by) {
  const float cell = 2 * wide / n, small = (float)nm / n; const int m = nm - 1; int i = 0;
  for (int z = 0; z < n; z++) for (int y = 0; y < n; y++) { const float c = (z - n / 2) * cell, b = (y - n / 2) * cell, bc = b * b + c * c, w = z * small, v = y * small; const int k0 = (int)w, j0 = (int)v; const float fw = w - k0, fv = v - j0; const float *A = more + (k0 * nm + j0) * nm, *B = more + (k0 * nm + ((j0 + 1) & m)) * nm, *C2 = more + (((k0 + 1) & m) * nm + j0) * nm, *D = more + (((k0 + 1) & m) * nm + ((j0 + 1) & m)) * nm;
    for (int x = 0; x < n; x++, i++) { const float a = (x - n / 2) * cell, q = a * a + bc; const float u = x * small; const int i0 = (int)u, i1 = (i0 + 1) & m; const float fu = u - i0;
      const float k = (1 - fw) * ((1 - fv) * (A[i0] + fu * (A[i1] - A[i0])) + fv * (B[i0] + fu * (B[i1] - B[i0]))) + fw * ((1 - fv) * (C2[i0] + fu * (C2[i1] - C2[i0])) + fv * (D[i0] + fu * (D[i1] - D[i0])));
      if (q >= wide * wide) { phi[i] = k; continue; } float part = 1; if (q > calm * calm) part = 1 - ease((__builtin_sqrtf(q) - calm) / (wide - calm)); phi[i] = (phi[i] - level) * by * (1 + q) * (1 + q) * 0.25f * part + k; } }
}
/** The centre's own mass on a chart's potential (squares²), growing: about `at` (four numbers). */
OUT void mass(float *T, int n, float wide, float pole, const float *at, float radius, float much, float fades, float soft2) {
  const float cell = 2 * wide / n; int i = 0; for (int z = 0; z < n; z++) for (int y = 0; y < n; y++) { const float c = (z - n / 2) * cell, b = (y - n / 2) * cell, bc = b * b + c * c; for (int x = 0; x < n; x++, i++) { const float a = (x - n / 2) * cell, q = a * a + bc, s = 2 / (1 + q), along = (a * at[0] + b * at[1] + c * at[2]) * s + pole * (1 - q) / (1 + q) * at[3]; if (along < 0.2f) continue; const float d = radius * angle(along > 1 ? 1 : along); T[i] += much * expo(-d * d * fades) / (__builtin_sqrtf(d * d + soft2) * radius * radius * s * s * cell * cell); } }
}
/** The map's own block over the free waves on a chart, in place. `at`, `way`: its middle on the skin and its long side's way there (four numbers; the other two are the chart's own second and third). `half`: half its sides; it goes over within `seam`. */
OUT void block(float *list, int n, float wide, float pole, const float *a0, int nx, int ny, int nz, float level, const float *at, const float *way, float by, const float *half, float seam, float far) {
  const float cell = 2 * wide / n; int i = 0; const float ux = nx / (2 * half[0]), uy = ny / (2 * half[1]), uz = nz / (2 * half[2]);
  for (int z = 0; z < n; z++) for (int y = 0; y < n; y++) { const float c = (z - n / 2) * cell, b = (y - n / 2) * cell, bc = b * b + c * c; for (int x = 0; x < n; x++, i++) {
    const float a = (x - n / 2) * cell, q = a * a + bc, s = 2 / (1 + q), last = pole * (1 - q) / (1 + q), near = a * s * at[0] + last * at[3]; if (near < far) continue; const float t = by / (1 + near), X = (a * s * way[0] + last * way[3]) * t, Y = b * s * t, Z = c * s * t;
    float off = (X < 0 ? -X : X) - half[0]; const float oy = (Y < 0 ? -Y : Y) - half[1], oz = (Z < 0 ? -Z : Z) - half[2]; off = off > oy ? off : oy; off = off > oz ? off : oz; const float w = 1 - ease(off / seam); if (w <= 0) continue;
    const float u = (X + half[0]) * ux, v = (Y + half[1]) * uy, r = (Z + half[2]) * uz, fu0 = __builtin_floorf(u), fv0 = __builtin_floorf(v), fw0 = __builtin_floorf(r), fu = u - fu0, fv = v - fv0, fw = r - fw0; const int i0 = (int)fu0 & (nx - 1), i1 = (i0 + 1) & (nx - 1), j0 = ((int)fv0 & (ny - 1)) * nx, j1 = (((int)fv0 + 1) & (ny - 1)) * nx, k0 = ((int)fw0 & (nz - 1)) * ny * nx, k1 = (((int)fw0 + 1) & (nz - 1)) * ny * nx;
    const float g = (1 - fw) * ((1 - fv) * ((1 - fu) * a0[k0 + j0 + i0] + fu * a0[k0 + j0 + i1]) + fv * ((1 - fu) * a0[k0 + j1 + i0] + fu * a0[k0 + j1 + i1])) + fw * ((1 - fv) * ((1 - fu) * a0[k1 + j0 + i0] + fu * a0[k1 + j0 + i1]) + fv * ((1 - fu) * a0[k1 + j1 + i0] + fu * a0[k1 + j1 + i1])); list[i] += w * (g + level - list[i]); } }
}
