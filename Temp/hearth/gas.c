/*
 * THE GAS OF ONE GALAXY (Temp/GALAXY/gas.cjs), its moving part, four numbers at a time. WebAssembly's own sums are the same bit for bit on every machine, so what comes
 * out is the same for everybody, as long as the beginnings are. Built by Temp/FAST/build.sh (clang, no library).
 *  - a square's three or four amounts lie side by side, so a dot lays and asks all of them in one go;
 *  - the pull: one transform there and one back, never put in order (the kernel is kept in the scrambled order instead);
 *  - a sun, once born, pulls on nothing: it is moved only when somebody looks, in long steps.
 */
#include <wasm_simd128.h>
typedef float f32; typedef unsigned u32;
#define EX(n) __attribute__((export_name(#n)))
extern unsigned char __heap_base;
static u32 top = 0;
EX(room) void *room(u32 bytes) { if (!top) top = ((u32)&__heap_base + 15) & ~15u; u32 at = top; top += (bytes + 15) & ~15u; u32 have = __builtin_wasm_memory_size(0) << 16; if (top > have) __builtin_wasm_memory_grow(0, (top - have + 65535) >> 16); return (void *)at; }
EX(forget) void forget(void) { top = 0; }

/* ---- the transform: whole rows at once, so four columns a sum */
static void turn(const f32 *a, f32 *b, int M) { /* transposed */
  for (int y = 0; y < M; y += 4) for (int x = 0; x < M; x += 4) {
    v128_t r0 = wasm_v128_load(a + y * M + x), r1 = wasm_v128_load(a + (y + 1) * M + x), r2 = wasm_v128_load(a + (y + 2) * M + x), r3 = wasm_v128_load(a + (y + 3) * M + x);
    v128_t t0 = wasm_i32x4_shuffle(r0, r1, 0, 4, 1, 5), t1 = wasm_i32x4_shuffle(r2, r3, 0, 4, 1, 5), t2 = wasm_i32x4_shuffle(r0, r1, 2, 6, 3, 7), t3 = wasm_i32x4_shuffle(r2, r3, 2, 6, 3, 7);
    wasm_v128_store(b + x * M + y, wasm_i64x2_shuffle(t0, t1, 0, 2)); wasm_v128_store(b + (x + 1) * M + y, wasm_i64x2_shuffle(t0, t1, 1, 3));
    wasm_v128_store(b + (x + 2) * M + y, wasm_i64x2_shuffle(t2, t3, 0, 2)); wasm_v128_store(b + (x + 3) * M + y, wasm_i64x2_shuffle(t2, t3, 1, 3));
  }
}
/* Down: in order in, scrambled out. `tw`: cos, -sin for k of M/2. */
static void down(f32 *re, f32 *im, int M, const f32 *tw) {
  for (int size = M; size >= 2; size >>= 1) { int half = size >> 1, st = M / size;
    for (int k = 0; k < half; k++) { v128_t wr = wasm_f32x4_splat(tw[2 * k * st]), wi = wasm_f32x4_splat(tw[2 * k * st + 1]);
      for (int s = k; s < M; s += size) { f32 *ar = re + s * M, *ai = im + s * M, *br = ar + half * M, *bi = ai + half * M;
        for (int x = 0; x < M; x += 4) { v128_t a = wasm_v128_load(ar + x), b = wasm_v128_load(br + x), c = wasm_v128_load(ai + x), d = wasm_v128_load(bi + x), p = wasm_f32x4_sub(a, b), q = wasm_f32x4_sub(c, d);
          wasm_v128_store(ar + x, wasm_f32x4_add(a, b)); wasm_v128_store(ai + x, wasm_f32x4_add(c, d));
          wasm_v128_store(br + x, wasm_f32x4_sub(wasm_f32x4_mul(p, wr), wasm_f32x4_mul(q, wi))); wasm_v128_store(bi + x, wasm_f32x4_add(wasm_f32x4_mul(p, wi), wasm_f32x4_mul(q, wr))); } } } }
}
/* Up: scrambled in, in order out (the way back; the size is in the kernel). */
static void up(f32 *re, f32 *im, int M, const f32 *tw) {
  for (int size = 2; size <= M; size <<= 1) { int half = size >> 1, st = M / size;
    for (int k = 0; k < half; k++) { v128_t wr = wasm_f32x4_splat(tw[2 * k * st]), wi = wasm_f32x4_splat(-tw[2 * k * st + 1]);
      for (int s = k; s < M; s += size) { f32 *ar = re + s * M, *ai = im + s * M, *br = ar + half * M, *bi = ai + half * M;
        for (int x = 0; x < M; x += 4) { v128_t b = wasm_v128_load(br + x), d = wasm_v128_load(bi + x), p = wasm_f32x4_sub(wasm_f32x4_mul(b, wr), wasm_f32x4_mul(d, wi)), q = wasm_f32x4_add(wasm_f32x4_mul(b, wi), wasm_f32x4_mul(d, wr)), a = wasm_v128_load(ar + x), c = wasm_v128_load(ai + x);
          wasm_v128_store(br + x, wasm_f32x4_sub(a, p)); wasm_v128_store(bi + x, wasm_f32x4_sub(c, q)); wasm_v128_store(ar + x, wasm_f32x4_add(a, p)); wasm_v128_store(ai + x, wasm_f32x4_add(c, q)); } } } }
}

/* ---- the state */
typedef struct {
  int M, N, most, suns, bubbles, step; u32 seed;
  f32 box, dt, W, core2, cut, spinC, spinS, scale, c2, blow, time, stick;
  f32 *px, *pz, *vx, *vz;            /* the gas */
  f32 *lies, *pull;                  /* a square: how much, its two flows; and its push both ways, how thick (smooth) */
  f32 *still, *limit, *luck;         /* the arms' pull, two a square; over how much suns are born; how readily */
  f32 *re, *im, *tr, *ti, *kr, *ki, *tw, *smooth, *tmp;
  f32 *sx, *sz, *svx, *svz, *born;   /* the suns as they were born */
  f32 *bub;                          /* x, z, until, reach, push */
} Gas;
#define BUB 512
static Gas g;
EX(state) Gas *state(void) { return &g; }
static f32 *floats(int n) { return room(n * 4); }
EX(begin) void begin(int M, int N, int most) {
  int n = M * M; g.M = M; g.N = N; g.most = most; g.suns = g.bubbles = g.step = 0; g.time = 0;
  g.px = floats(N); g.pz = floats(N); g.vx = floats(N); g.vz = floats(N); g.lies = floats(4 * n); g.pull = floats(4 * n); g.still = floats(2 * n); g.limit = floats(n); g.luck = floats(n);
  g.re = floats(n); g.im = floats(n); g.tr = floats(n); g.ti = floats(n); g.kr = floats(n); g.ki = floats(n); g.tw = floats(M); g.smooth = floats(n); g.tmp = floats(n);
  g.sx = floats(most); g.sz = floats(most); g.svx = floats(most); g.svz = floats(most); g.born = floats(most); g.bub = floats(5 * BUB);
}
static inline u32 deal(void) { u32 s = g.seed; s ^= s << 13; s ^= s >> 17; s ^= s << 5; return g.seed = s; }
static inline f32 share(void) { return (f32)(deal() >> 8) * (1.f / 16777216.f); }
static inline f32 bell(void) { return (share() + share() + share() + share() - 2.f) * 1.7320508f; }

EX(lay) void lay(void) {
  int M = g.M, n = 4 * M * M; f32 by = M / g.box, half = M * 0.5f - 0.5f;
  __builtin_memset(g.lies, 0, n * 4);
  for (int i = 0; i < g.N; i++) {
    f32 u = g.px[i] * by + half, v = g.pz[i] * by + half; if (!(u >= 0 && v >= 0 && u < M - 1 && v < M - 1)) continue;
    int x = (int)u, y = (int)v; f32 p = u - x, q = v - y, *a = g.lies + 4 * (y * M + x), *b = a + 4 * M;
    v128_t what = wasm_f32x4_make(1.f, g.vx[i], g.vz[i], 0.f), hi = wasm_f32x4_mul(what, wasm_f32x4_splat(q)), lo = wasm_f32x4_sub(what, hi), P = wasm_f32x4_splat(p), l1 = wasm_f32x4_mul(lo, P), h1 = wasm_f32x4_mul(hi, P);
    wasm_v128_store(a, wasm_f32x4_add(wasm_v128_load(a), wasm_f32x4_sub(lo, l1))); wasm_v128_store(a + 4, wasm_f32x4_add(wasm_v128_load(a + 4), l1));
    wasm_v128_store(b, wasm_f32x4_add(wasm_v128_load(b), wasm_f32x4_sub(hi, h1))); wasm_v128_store(b + 4, wasm_f32x4_add(wasm_v128_load(b + 4), h1));
  }
}
/* 1 2 1 both ways, twice; round the edges as the long way does. */
static void even(f32 *a, f32 *b, int M) {
  for (int t = 0; t < 2; t++) {
    for (int y = 0; y < M; y++) { f32 *s = a + y * M, *d = b + y * M; d[0] = 0.5f * s[0] + 0.25f * (s[1] + s[M - 1]); for (int x = 1; x < M - 1; x++) d[x] = 0.5f * s[x] + 0.25f * (s[x + 1] + s[x - 1]); d[M - 1] = 0.5f * s[M - 1] + 0.25f * (s[0] + s[M - 2]); }
    for (int y = 0; y < M; y++) { f32 *u = b + ((y + 1) & (M - 1)) * M, *d = b + ((y + M - 1) & (M - 1)) * M, *s = b + y * M, *o = a + y * M; for (int x = 0; x < M; x++) o[x] = 0.5f * s[x] + 0.25f * (u[x] + d[x]); }
  }
}
EX(forces) void forces(void) {
  int M = g.M, n = M * M; f32 *re = g.re, *im = g.im, *s = g.smooth, cell = g.box / M;
  for (int i = 0; i < n; i++) s[i] = g.lies[4 * i] * g.scale;
  even(s, g.tmp, M);
  for (int i = 0; i < n; i++) { re[i] = s[i]; im[i] = 0; }
  down(re, im, M, g.tw); turn(re, g.tr, M); turn(im, g.ti, M); down(g.tr, g.ti, M, g.tw);
  for (int i = 0; i < n; i++) { f32 a = g.tr[i], b = g.ti[i], p = g.kr[i], q = g.ki[i]; g.tr[i] = a * p - b * q; g.ti[i] = a * q + b * p; }
  up(g.tr, g.ti, M, g.tw); turn(g.tr, re, M); turn(g.ti, im, M); up(re, im, M, g.tw);
  f32 *o = g.pull, w0 = g.c2 / (2 * cell); __builtin_memset(o, 0, n * 16);
  for (int y = 1; y < M - 1; y++) for (int x = 1; x < M - 1; x++) { int i = y * M + x; f32 w = w0 / (s[i] + 0.0012f); o[4 * i] = g.still[2 * i] + re[i] - (s[i + 1] - s[i - 1]) * w; o[4 * i + 1] = g.still[2 * i + 1] + im[i] - (s[i + M] - s[i - M]) * w; o[4 * i + 2] = s[i]; }
  for (int k = 0; k < g.bubbles; k++) { f32 *b = g.bub + 5 * k, u = (b[0] / g.box + 0.5f) * M, v = (b[1] / g.box + 0.5f) * M, q = b[3] / cell; int x0 = (int)(u - q), x1 = (int)(u + q) + 1, y0 = (int)(v - q), y1 = (int)(v + q) + 1; if (x0 < 1) x0 = 1; if (y0 < 1) y0 = 1; if (x1 > M - 2) x1 = M - 2; if (y1 > M - 2) y1 = M - 2;
    for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) { f32 dx = x + 0.5f - u, dy = y + 0.5f - v, d2 = dx * dx + dy * dy; if (d2 >= q * q || d2 < 0.09f) continue; f32 d = __builtin_sqrtf(d2), p = b[4] * (1 - d / q) / d; o[4 * (y * M + x)] += dx * p; o[4 * (y * M + x) + 1] += dy * p; } }
}
EX(go) void go(int steps) {
  int M = g.M; f32 by = M / g.box, half = M * 0.5f - 0.5f, dt = g.dt, W2 = g.W * g.W;
  for (int s = 0; s < steps; s++) {
    g.time += dt; g.step++;
    for (int i = 0; i < g.N; i++) {
      f32 x = g.px[i], z = g.pz[i], VX = g.vx[i], VZ = g.vz[i], u = x * by + half, v = z * by + half, fx = 0, fz = 0, ux = VX, uz = VZ, thick = 0; int k = -1;
      if (u >= 0 && v >= 0 && u < M - 1 && v < M - 1) {
        int X = (int)u, Y = (int)v; f32 p = u - X, q = v - Y; k = Y * M + X; const f32 *a = g.pull + 4 * k, *b = a + 4 * M, *c = g.lies + 4 * k, *d = c + 4 * M;
        v128_t P = wasm_f32x4_splat(p), Q = wasm_f32x4_splat(q), w3 = wasm_f32x4_mul(P, Q), w1 = wasm_f32x4_sub(P, w3), w2 = wasm_f32x4_sub(Q, w3), w0 = wasm_f32x4_sub(wasm_f32x4_sub(wasm_f32x4_splat(1.f), P), w2);
        v128_t F = wasm_f32x4_add(wasm_f32x4_add(wasm_f32x4_mul(w0, wasm_v128_load(a)), wasm_f32x4_mul(w1, wasm_v128_load(a + 4))), wasm_f32x4_add(wasm_f32x4_mul(w2, wasm_v128_load(b)), wasm_f32x4_mul(w3, wasm_v128_load(b + 4))));
        v128_t D = wasm_f32x4_add(wasm_f32x4_add(wasm_f32x4_mul(w0, wasm_v128_load(c)), wasm_f32x4_mul(w1, wasm_v128_load(c + 4))), wasm_f32x4_add(wasm_f32x4_mul(w2, wasm_v128_load(d)), wasm_f32x4_mul(w3, wasm_v128_load(d + 4))));
        fx = wasm_f32x4_extract_lane(F, 0); fz = wasm_f32x4_extract_lane(F, 1); thick = wasm_f32x4_extract_lane(F, 2); f32 m = wasm_f32x4_extract_lane(D, 0);
        if (m > 0) { f32 o = 1.f / m; ux = wasm_f32x4_extract_lane(D, 1) * o; uz = wasm_f32x4_extract_lane(D, 2) * o; }
      }
      f32 c0 = W2 - 1.f / (x * x + z * z + g.core2), wx = VX + (ux - VX) * g.cut + (fx + x * c0) * dt, wz = VZ + (uz - VZ) * g.cut + (fz + z * c0) * dt;
      f32 nx = wx * g.spinC - wz * g.spinS, nz = wx * g.spinS + wz * g.spinC; g.vx[i] = nx; g.vz[i] = nz; g.px[i] = x + nx * dt; g.pz[i] = z + nz * dt;
      if (k >= 0 && thick > g.limit[k] && g.step > 25) { f32 over = thick / g.limit[k], more = over * over; if (more > 6) more = 6;
        if (share() < g.luck[k] * more) { int j = g.suns % g.most; g.suns++; g.sx[j] = g.px[i]; g.sz[j] = g.pz[i]; g.svx[j] = nx + bell() * 0.022f; g.svz[j] = nz + bell() * 0.022f; g.born[j] = g.time;
          if (share() < 0.006f && g.bubbles < BUB) { f32 *b = g.bub + 5 * g.bubbles++, r = share(); b[0] = g.px[i]; b[1] = g.pz[i]; b[2] = g.time + 0.1f; b[3] = 0.02f + 0.05f * r * r; b[4] = 4 * g.blow; } } }
    }
    for (int k = g.bubbles - 1; k >= 0; k--) if (g.bub[5 * k + 2] < g.time) { g.bubbles--; for (int j = 0; j < 5; j++) g.bub[5 * k + j] = g.bub[5 * g.bubbles + j]; }
    lay(); forces();
  }
}
/* Where the suns are now, into sx, sz: moved in steps of about `long_`. (Only the arms' pull and the heart's; as the long way does.) */
EX(suns) void suns(f32 *ox, f32 *oz, f32 longest) {
  int M = g.M, many = g.suns < g.most ? g.suns : g.most; f32 by = M / g.box, half = M * 0.5f - 0.5f, W2 = g.W * g.W;
  for (int i = 0; i < many; i++) {
    f32 age = g.time - g.born[i], x = g.sx[i], z = g.sz[i], VX = g.svx[i], VZ = g.svz[i]; int n = (int)(age / longest) + 1; f32 dt = age / n, t = g.W * dt, c = (1 - t * t) / (1 + t * t), s = -2 * t / (1 + t * t);
    for (int k = 0; k < n; k++) {
      x += 0.5f * dt * VX; z += 0.5f * dt * VZ;
      f32 u = x * by + half, v = z * by + half, ex = 0, ez = 0;
      if (u >= 0 && v >= 0 && u < M - 1 && v < M - 1) { int X = (int)u, Y = (int)v; f32 p = u - X, q = v - Y, *a = g.still + 2 * (Y * M + X), *b = a + 2 * M; ex = (a[0] * (1 - p) + a[2] * p) * (1 - q) + (b[0] * (1 - p) + b[2] * p) * q; ez = (a[1] * (1 - p) + a[3] * p) * (1 - q) + (b[1] * (1 - p) + b[3] * p) * q; }
      f32 c0 = W2 - 1.f / (x * x + z * z + g.core2), hx = VX + 0.5f * dt * (ex + x * c0), hz = VZ + 0.5f * dt * (ez + z * c0), wx = hx * c - hz * s, wz = hx * s + hz * c; VX = wx + 0.5f * dt * (ex + x * c0); VZ = wz + 0.5f * dt * (ez + z * c0);
      x += 0.5f * dt * VX; z += 0.5f * dt * VZ;
    }
    ox[i] = x; oz[i] = z;
  }
}
