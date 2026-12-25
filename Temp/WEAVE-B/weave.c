/* THREADS OF THEIR OWN: a rope of the web drawn as the threads that lie in it. A bench (`node Temp/WEAVE-B/run.cjs` builds and calls it).
 * 1. A thread is a LINE THROUGH THE MATTER ITSELF: from a dot on, always the way the cloth has been drawn out most (the greatest stretch of where-it-is by where-it-was). So it runs along a rope because its matter does.
 * 2. Matter in a rope moves far along it and little across. So its threads gather by their own pull ACROSS only, very fine (`h`), and the pull is evened out ALONG a thread (`along`): threads that meet run together a while, and part again.
 * 3. Each is laid down as a line with its own matter; what no thread has stays in the cloth about them, drawn as before (carried net and all).
 * Lengths: one is the picture's width. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <omp.h>
#include <stddef.h>
typedef float V __attribute__((vector_size(16)));
typedef unsigned int u32;
static inline V all(float a) { return (V){ a, a, a, a }; }
static inline float dot3(V a, V b) { V c = a * b; return c[0] + c[1] + c[2]; }
static inline V unitv(V a) { float l = sqrtf(dot3(a, a)); return l > 0 ? a / all(l) : a; }
static u32 dice(u32 i, u32 k) { u32 v = (i ^ (k * 0x9e3779b1u)) * 0x85ebca6bu; v ^= v >> 13; v *= 0xc2b2ae35u; return v ^ (v >> 16); }
static float unit(u32 v) { return (float)(v >> 8) * (1.0f / 16777216.0f); }
static int argc_; static char **argv_;
static double num(const char *n, double d) { size_t l = strlen(n); for (int i = 1; i < argc_; i++) if (!strncmp(argv_[i], n, l) && argv_[i][l] == '=') return atof(argv_[i] + l + 1); return d; }
static const char *word(const char *n, const char *d) { size_t l = strlen(n); for (int i = 1; i < argc_; i++) if (!strncmp(argv_[i], n, l) && argv_[i][l] == '=') return argv_[i] + l + 1; return d; }
static double clock0; static void say(const char *s) { fprintf(stderr, "%6.2f s  %s\n", omp_get_wtime() - clock0, s); }

/* ---- the cloth */
static int nx, ny, nz, lo[3]; static float gap, *cloth, *net; static int withnet = 1; static float netscale, netgain = 1;
static inline V here(int x, int y, int z) { return *(V *)(cloth + (((size_t)z * ny + y) * nx + x) * 4); }
static V borne(V at) {
  const int x = (int)floorf(at[0]), y = (int)floorf(at[1]), z = (int)floorf(at[2]); const float t[3] = { at[0] - x, at[1] - y, at[2] - z };
  if (x < 0 || y < 0 || z < 0 || x + 1 >= nx || y + 1 >= ny || z + 1 >= nz) return all(1e9f);
  if (x > 0 && y > 0 && z > 0 && x + 2 < nx && y + 2 < ny && z + 2 < nz) {
    float w[3][4]; for (int k = 0; k < 3; k++) { const float a = t[k], b = a * a, c = b * a; w[k][0] = 0.5f * (2 * b - c - a); w[k][1] = 0.5f * (3 * c - 5 * b) + 1; w[k][2] = 0.5f * (4 * b - 3 * c + a); w[k][3] = 0.5f * (c - b); }
    V s = all(0); for (int c = 0; c < 4; c++) { V p = all(0); for (int b = 0; b < 4; b++) { const V *l = (V *)(cloth + (((size_t)(z - 1 + c) * ny + y - 1 + b) * nx + x - 1) * 4); p += (l[0] * w[0][0] + l[1] * w[0][1] + l[2] * w[0][2] + l[3] * w[0][3]) * w[1][b]; } s += p * w[2][c]; }
    if (fabsf(s[0]) < 1e5f) return s;
  }
  V s = all(0); for (int q = 0; q < 8; q++) s += here(x + (q & 1), y + ((q >> 1) & 1), z + (q >> 2)) * ((q & 1 ? t[0] : 1 - t[0]) * ((q >> 1) & 1 ? t[1] : 1 - t[1]) * (q >> 2 ? t[2] : 1 - t[2]));
  return fabsf(s[0]) < 1e5f ? s : all(1e9f);
}
/** Where the carried net takes a place of the lattice. */
static V gone(V at) {
  if (!withnet) return at;
  const V e = (at + (V){ lo[0] + 0.5f, lo[1] + 0.5f, lo[2] + 0.5f, 0 }) * netscale - 0.5f; const int x = (int)floorf(e[0]), y = (int)floorf(e[1]), z = (int)floorf(e[2]); const float a = e[0] - x, b = e[1] - y, c = e[2] - z; V s = all(0);
  for (int q = 0; q < 8; q++) s += *(V *)(net + ((((z + (q >> 2)) & 127) * 128 + ((y + ((q >> 1) & 1)) & 127)) * 256 + ((x + (q & 1)) & 255)) * 4) * ((q & 1 ? a : 1 - a) * ((q >> 1) & 1 ? b : 1 - b) * (q >> 2 ? c : 1 - c));
  s *= netgain / netscale; s[3] = 0; return at + s;
}

/* ---- the eye */
static V look, right_, down_, ahead_, eye; static float far_ = 1, half_, zoom = 1; static int w, h, K = 48; /* the layer in so many slices, near to far */
static float layer(float t) { const float a = fabsf(2 * t - 1); return a >= 1 ? 0 : 1 - a * a * a; }
/** x, y in fine cells, how far, heat. */
static inline V seen(V p) { const V d = p - eye; const float D = dot3(d, ahead_), f = far_ * w * zoom / D; return D > 0.05f ? (V){ dot3(d, right_) * f + w * 0.5f, dot3(d, down_) * f + h * 0.5f, D, p[3] > 0 ? p[3] : 0 } : all(1e9f); }
static float *lit; /* slices of cells: matter, heat times matter; each hand at work has a sheet of its own (`own_`) */ static __thread float *own_; static float *sheets[64]; static float *star; static float per; /* what matter one weighs in a cell */
#define SIZE ((size_t)w * h * K * 2)
static void sheet(void) { const int t = omp_get_thread_num(); if (!sheets[t]) sheets[t] = calloc(SIZE, 4); own_ = sheets[t]; }
static void added(void) { for (int t = 0; t < 64; t++) if (sheets[t]) {
#pragma omp parallel for
  for (size_t i = 0; i < SIZE; i++) lit[i] += sheets[t][i]; free(sheets[t]); sheets[t] = 0; } }
static inline void put(float x, float y, float D, float m, float hot) { const int X = (int)x, Y = (int)y; if (!(x >= 0 && y >= 0 && x < w && y < h)) return; const float t = (D - far_) / (2 * half_) + 0.5f; if (!(t > 0 && t < 1)) return; const float l = m * per * layer(t) * (far_ / D) * (far_ / D); float *o = own_ + (((size_t)(int)(t * K) * h + Y) * w + X) * 2; o[0] += l; o[1] += l * hot; }

/* ---- the threads */
typedef struct { int at, n; } Line; static Line *lines; static int many, nodes; static V *P, *T, *P0; static float *M, *Rho; /* its matter; how thick it lies about it (even is 1) */ static float *Q;
/** The way the cloth is drawn out most at a place of the lattice; how much, in `*far`. */
static V drawn(V q, float e, float *far, V *step) {
  V d[3]; for (int c = 0; c < 3; c++) { V a = q, b = q; a[c] += e; b[c] -= e; const V p = borne(a), r = borne(b); if (p[0] > 1e5f || r[0] > 1e5f) { *far = -1; return q; } d[c] = (p - r) / (2 * e); }
  const float xx = dot3(d[0], d[0]), yy = dot3(d[1], d[1]), zz = dot3(d[2], d[2]), xy = dot3(d[0], d[1]), yz = dot3(d[1], d[2]), zx = dot3(d[2], d[0]); V v = unitv(xx > yy && xx > zz ? (V){ xx, xy, zx, 0 } : yy > zz ? (V){ xy, yy, yz, 0 } : (V){ zx, yz, zz, 0 });
  for (int i = 0; i < 12; i++) v = unitv((V){ xx * v[0] + xy * v[1] + zx * v[2], xy * v[0] + yy * v[1] + yz * v[2], zx * v[0] + yz * v[1] + zz * v[2], 0 });
  *step = d[0] * v[0] + d[1] * v[1] + d[2] * v[2]; *far = sqrtf(dot3(*step, *step)); return v;
}
/** How much of the fine net's own falling together a thread goes along with: its kinks. */
static float kinks;
static void threads(float pace, float length, int want, float smooth, u32 seed, float reach) {
  const int most = (int)(length / pace); size_t all_ = (size_t)nx * ny * nz; int *some = malloc(all_ * 4), have = 0;
  for (size_t i = 0; i < all_; i++) { const V p = *(V *)(cloth + i * 4); if (p[0] > 1e5f) continue; const V d = p - look; if (dot3(d, d) < reach * reach) some[have++] = (int)i; }
  lines = malloc(want * sizeof(Line)); V *p1 = aligned_alloc(64, (size_t)want * most * 16), *q1 = aligned_alloc(64, (size_t)want * most * 16); int *n1 = calloc(want, 4);
#pragma omp parallel for schedule(dynamic, 64)
  for (int i = 0; i < want; i++) {
    const int s = some[(int)(unit(dice(i, seed)) * have)]; V q0 = { s % nx + unit(dice(i, seed + 1)) - 0.5f, s / nx % ny + unit(dice(i, seed + 2)) - 0.5f, s / nx / ny + unit(dice(i, seed + 3)) - 0.5f, 0 };
    V way[2][most]; V wq[2][most]; int got[2] = { 0, 0 }; const float own = length * (0.35f + 0.65f * unit(dice(i, seed + 4)));
    for (int side = 0; side < 2; side++) { V q = q0, last = all(0); for (int k = 0; k < (int)(own / pace / 2) && got[side] < most / 2; k++) { float f; V st; const V v = drawn(q, smooth, &f, &st); if (f <= 0) break; float s1 = k ? (dot3(v, last) < 0 ? -1 : 1) : side ? -1 : 1; if (k) last = unitv(last * 0.5f + v * s1); else last = v * s1; const V p = borne(kinks ? q + (gone(q) - q) * kinks : q); if (p[0] > 1e5f) break; way[side][got[side]] = p; wq[side][got[side]++] = q; float dq = pace / f; if (dq > 0.7f) dq = 0.7f; q += last * dq; } }
    const int n = got[0] + got[1] - 1; if (n < 12) continue; int o = 0; for (int k = got[1] - 1; k > 0; k--) { p1[(size_t)i * most + o] = way[1][k]; q1[(size_t)i * most + o++] = wq[1][k]; } for (int k = 0; k < got[0]; k++) { p1[(size_t)i * most + o] = way[0][k]; q1[(size_t)i * most + o++] = wq[0][k]; } n1[i] = o;
  }
  for (int i = 0; i < want; i++) nodes += n1[i];
  P = aligned_alloc(64, (size_t)nodes * 16); P0 = aligned_alloc(64, (size_t)nodes * 16); T = aligned_alloc(64, (size_t)nodes * 16); M = calloc(nodes, 4); Rho = calloc(nodes, 4); V *QQ = aligned_alloc(64, (size_t)nodes * 16); int at = 0;
  for (int i = 0; i < want; i++) if (n1[i]) { lines[many++] = (Line){ at, n1[i] }; memcpy(P + at, p1 + (size_t)i * most, n1[i] * 16); memcpy(QQ + at, q1 + (size_t)i * most, n1[i] * 16); at += n1[i]; }
  // The matter: every piece of the lattice deals its own out among the threads that pass through it.
  const int c = 2, X = nx / c + 1, Y = ny / c + 1, Z = nz / c + 1; float *held = calloc((size_t)X * Y * Z, 4), *has = calloc((size_t)X * Y * Z, 4);
  #define PIECE(q) (((size_t)((int)((q)[2] + 0.5f) / c) * Y + (int)((q)[1] + 0.5f) / c) * X + (int)((q)[0] + 0.5f) / c)
  for (int z = 0; z < nz; z++) for (int y = 0; y < ny; y++) for (int x = 0; x < nx; x++) if (here(x, y, z)[0] < 1e5f) has[((size_t)(z / c) * Y + y / c) * X + x / c] += gap * gap * gap;
  for (int i = 0; i < nodes; i++) held[PIECE(QQ[i])] += 1;
  for (int i = 0; i < nodes; i++) { const size_t j = PIECE(QQ[i]); M[i] = has[j] / fmaxf(held[j], 3); }
  memcpy(P0, P, (size_t)nodes * 16); free(p1); free(q1); free(n1); free(some); free(held); free(has); free(QQ);
  char s[120]; sprintf(s, "%d threads, %d places on them", many, nodes); say(s);
}
static void ways(int far) {
#pragma omp parallel for schedule(static, 256)
  for (int i = 0; i < many; i++) { const Line l = lines[i]; for (int k = 0; k < l.n; k++) { const int a = k - far < 0 ? 0 : k - far, b = k + far >= l.n ? l.n - 1 : k + far; V d = P[l.at + b] - P[l.at + a]; d[3] = 0; T[l.at + k] = unitv(d); } }
}
static void evenly(V *a, int n, int r, V *room) { /* run together along a thread */
  for (int pass = 0; pass < 2; pass++) { V s = all(0); int have = 0; for (int k = 0; k < r && k < n; k++) { s += a[k]; have++; } for (int k = 0; k < n; k++) { if (k + r < n) { s += a[k + r]; have++; } if (k - r - 1 >= 0) { s -= a[k - r - 1]; have--; } room[k] = s / (float)have; } memcpy(a, room, n * 16); } }
static int S; static float cell_; static float *mesh, *mesh2;
static void blur1(float r) { /* a soft spot: three runs of a box of width 2 r + 1 (r a real number: its ends by share) each way */
  const int R = (int)r; const float e = r - R, by = 1 / (2 * r + 1);
  for (int way = 0; way < 3; way++) { const size_t st = way == 0 ? 1 : way == 1 ? S : (size_t)S * S;
#pragma omp parallel for collapse(2) schedule(static, 16)
    for (int a = 0; a < S; a++) for (int b = 0; b < S; b += 16) {
      static __thread float line[1200][16], out[1200][16]; const size_t o = way == 0 ? 0 : way == 1 ? (size_t)a * S * S + b : (size_t)a * S + b;
      for (int k = 0; k < S; k++) for (int j = 0; j < 16; j++) line[k][j] = way == 0 ? mesh[((size_t)a * S + b + j) * S + k] : mesh[o + k * st + j];
      for (int pass = 0; pass < 3; pass++) { float s[16] = { 0 }; for (int k = 0; k < R && k < S; k++) for (int j = 0; j < 16; j++) s[j] += line[k][j];
        for (int k = 0; k < S; k++) { if (k + R < S) for (int j = 0; j < 16; j++) s[j] += line[k + R][j]; if (k - R - 1 >= 0) for (int j = 0; j < 16; j++) s[j] -= line[k - R - 1][j]; const float *u = line[k + R + 1 < S ? k + R + 1 : S - 1], *v = line[k - R - 1 >= 0 ? k - R - 1 : 0]; for (int j = 0; j < 16; j++) out[k][j] = (s[j] + e * (u[j] + v[j])) * by; }
        memcpy(line, out, S * 64); }
      for (int k = 0; k < S; k++) for (int j = 0; j < 16; j++) if (way == 0) mesh[((size_t)a * S + b + j) * S + k] = line[k][j]; else mesh[o + k * st + j] = line[k][j];
    } }
}
/** The pull across: up the thickness as it is seen `hs` fine. */
static void gather(int rounds, float hs, float strength, int along) {
  const float org = -S * cell_ / 2; V *D = aligned_alloc(64, (size_t)nodes * 16);
  for (int it = 0; it < rounds; it++) {
    memset(mesh, 0, (size_t)S * S * S * 4); ways(6);
#pragma omp parallel for schedule(static, 4096)
    for (int i = 0; i < nodes; i++) { const V u = (P[i] - look - org) / cell_ - 0.5f; const int x = (int)floorf(u[0]), y = (int)floorf(u[1]), z = (int)floorf(u[2]); if (x < 1 || y < 1 || z < 1 || x > S - 3 || y > S - 3 || z > S - 3) continue; const float a = u[0] - x, b = u[1] - y, c = u[2] - z; for (int q = 0; q < 8; q++) { float *o = mesh + (((size_t)(z + (q >> 2)) * S + y + ((q >> 1) & 1)) * S + x + (q & 1)); const float v = M[i] * (q & 1 ? a : 1 - a) * ((q >> 1) & 1 ? b : 1 - b) * (q >> 2 ? c : 1 - c);
#pragma omp atomic
      *o += v; } }
    // (Three boxes of r make a soft spot of sqrt(r (r + 1)) squares.)
    const float sig = hs / cell_; blur1((sqrtf(1 + 4 * sig * sig) - 1) / 2);
#pragma omp parallel
    { V room[4096];
#pragma omp for schedule(static, 256)
      for (int i = 0; i < many; i++) { const Line l = lines[i];
        for (int k = 0; k < l.n; k++) { const V u = (P[l.at + k] - look - org) / cell_ - 0.5f; const int x = (int)floorf(u[0]), y = (int)floorf(u[1]), z = (int)floorf(u[2]); V g = all(0); if (x > 1 && y > 1 && z > 1 && x < S - 3 && y < S - 3 && z < S - 3) { const float a = u[0] - x, b = u[1] - y, c = u[2] - z; float v = 0; for (int q = 0; q < 8; q++) { const float *o = mesh + (((size_t)(z + (q >> 2)) * S + y + ((q >> 1) & 1)) * S + x + (q & 1)), wt = (q & 1 ? a : 1 - a) * ((q >> 1) & 1 ? b : 1 - b) * (q >> 2 ? c : 1 - c); v += wt * o[0]; g += (V){ o[1] - o[-1], o[S] - o[-S], o[(size_t)S * S] - o[-(ptrdiff_t)S * S], 0 } * (0.5f * wt); }
            Rho[l.at + k] = v / (cell_ * cell_ * cell_); g *= strength * hs * hs / cell_ / fmaxf(v, 1e-30f); g -= T[l.at + k] * dot3(g, T[l.at + k]); g[3] = 0; const float f = sqrtf(dot3(g, g)); if (f > hs) g *= hs / f; } D[l.at + k] = g; }
        evenly(D + l.at, l.n, along, room); for (int k = 0; k < l.n; k++) P[l.at + k] += D[l.at + k]; } }
  }
  free(D); say("gathered across");
}
static void drawThreads(float share) {
#pragma omp parallel
  { sheet();
#pragma omp for schedule(dynamic, 64)
  for (int i = 0; i < many; i++) { const Line l = lines[i]; for (int k = 0; k + 1 < l.n; k++) { const V a = seen(P[l.at + k]), b = seen(P[l.at + k + 1]); if (a[0] > 1e6f || b[0] > 1e6f) continue; if (fabsf(a[2] - far_) > half_ && fabsf(b[2] - far_) > half_) continue; const V d = b - a; const int n = (int)(3.5f * fmaxf(fabsf(d[0]), fabsf(d[1]))) + 1; if (n > 1000) continue; const float end = fminf(1, fminf(k + 1, l.n - 1 - k) / 12.0f), m = share * end * 0.5f * (M[l.at + k] + M[l.at + k + 1]) / n; for (int j = 0; j < n; j++) { const V p = a + d * ((j + 0.5f) / n); put(p[0], p[1], p[2], m, p[3]); } } } }
  added(); say("threads laid");
}
/** The cloth itself, piece by piece, each in as many parts as it is cells wide. */
static float fine_ = 1.0f;
static void drawCloth(float share, int cut) {
#pragma omp parallel
  { sheet(); V *bent = aligned_alloc(64, (cut + 1) * (cut + 1) * (cut + 1) * 16);
#pragma omp for collapse(2) schedule(dynamic, 32)
    for (int z = 0; z < nz - 1; z++) for (int y = 0; y < ny - 1; y++) for (int x = 0; x < nx - 1; x++) {
      V a = all(1e30f), b = all(-1e30f); int ok = 1; for (int q = 0; q < 8 && ok; q++) { const V p = here(x + (q & 1), y + ((q >> 1) & 1), z + (q >> 2)); if (p[0] > 1e5f) ok = 0; else { const V s = seen(p); a = __builtin_ia32_minps(a, s); b = __builtin_ia32_maxps(b, s); } } if (!ok) continue; const float big = fmaxf(b[0] - a[0], b[1] - a[1]) * 0.35f + 2;
      if (a[0] > 1e6f || b[0] < -big || b[1] < -big || a[0] > w + big || a[1] > h + big) continue; { const float t = (b[2] - a[2]) * 0.4f; if (a[2] - t > far_ + half_ || b[2] + t < far_ - half_) continue; }
      const float ext = fmaxf(b[0] - a[0], b[1] - a[1]); const int c = ext > 1.5f * cut ? cut : (int)(ext / 1.5f) + 2 > cut ? cut : (int)(ext / 1.5f) + 2, C = c + 1; /* (a piece small on the picture needs no fine cutting) */ for (int k = 0, o = 0; k <= c; k++) for (int j = 0; j <= c; j++) for (int i = 0; i <= c; i++, o++) { const V p = borne(gone((V){ x + (float)i / c, y + (float)j / c, z + (float)k / c, 0 })); bent[o] = p[0] > 1e5f ? all(1e9f) : seen(p); }
      const float mass = share * gap * gap * gap / (c * c * c);
      for (int k = 0; k < c; k++) for (int j = 0; j < c; j++) for (int i = 0; i < c; i++) { const V *g = bent + (k * C + j) * C + i; const V p[8] = { g[0], g[1], g[C], g[C + 1], g[C * C], g[C * C + 1], g[C * C + C], g[C * C + C + 1] }; V lo_ = p[0], hi = p[0]; for (int q = 1; q < 8; q++) { lo_ = __builtin_ia32_minps(lo_, p[q]); hi = __builtin_ia32_maxps(hi, p[q]); }
        if (hi[0] > 1e6f || hi[0] < 0 || hi[1] < 0 || lo_[0] > w || lo_[1] > h || lo_[2] > far_ + half_ || hi[2] < far_ - half_) continue; int m[3]; for (int q = 0; q < 3; q++) { float f = 0; for (int v = 0; v < 8; v++) if (!((v >> q) & 1)) { const V d = p[v | 1 << q] - p[v]; f = fmaxf(f, fmaxf(fabsf(d[0]), fabsf(d[1]))); } m[q] = f * fine_ > 60 ? 60 : (int)(f * fine_) + 1; } { const int q = m[0] <= m[1] && m[0] <= m[2] ? 0 : m[1] <= m[2] ? 1 : 2; if (m[q] > 2) m[q] = 2; }
        const float part = mass / (m[0] * m[1] * m[2]); for (int r = 0; r < m[2]; r++) { const float t = (r + 0.5f) / m[2]; const V p0 = p[0] + (p[4] - p[0]) * t, p1 = p[1] + (p[5] - p[1]) * t, p2 = p[2] + (p[6] - p[2]) * t, p3 = p[3] + (p[7] - p[3]) * t; for (int s = 0; s < m[1]; s++) { const float u = (s + 0.5f) / m[1]; const V q0 = p0 + (p2 - p0) * u, q1 = p1 + (p3 - p1) * u; for (int v = 0; v < m[0]; v++) { const V e = q0 + (q1 - q0) * ((v + 0.5f) / m[0]); put(e[0], e[1], e[2], part, e[3]); } } } }
    } }
  added(); say("cloth laid");
}
/** Galaxies, dealt by weight along the threads: `every` matter one; few great, very many faint. */
/* (Where it lies thicker than `crowd` it is too hot for all of it to make stars: the fewer to so much matter, by the power `tired`.) */
static float crowd, tired;
static void drawStars(float every, float bright, float share) {
  star = calloc((size_t)w * h * 2, 4);
  for (int i = 0; i < many; i++) { const Line l = lines[i]; for (int k = 0; k + 1 < l.n; k++) { const u32 id = dice(i, 977) + k * 7919u; float n = share * M[l.at + k] / every, over = Rho[l.at + k] / crowd; if (over > 1) n *= powf(over, -tired); int c = (int)n; if (unit(dice(id, 5)) < n - c) c++; for (int j = 0; j < c; j++) { const V p = seen(P[l.at + k] + (P[l.at + k + 1] - P[l.at + k]) * unit(dice(id, j * 3 + 6))); const int x = (int)floorf(p[0]), y = (int)floorf(p[1]); if (x < 0 || y < 0 || x >= w || y >= h) continue; const float la = layer((p[2] - far_) / (2 * half_) + 0.5f); if (la <= 0) continue; float v = 0.1f * bright * powf(unit(dice(id, j * 3 + 7)) + 1e-5f, -0.8f) * la; if (v > 1) v = 1; float *o = star + (y * w + x) * 2; o[0] += v; o[1] += v * unit(dice(id, j * 3 + 8)); } } }
}
#ifndef FILM
int main(int argc, char **argv) {
  argc_ = argc; argv_ = argv; clock0 = omp_get_wtime(); w = num("w", 384); h = num("h", 216); const char *kept = word("kept", "kept"); const int deep = num("deep", 3); char f[400]; int head[8]; float real[8];
  sprintf(f, "%s/cloth-%d.bin", kept, deep); FILE *in = fopen(f, "rb"); if (!in || fread(head, 4, 8, in) != 8 || fread(real, 4, 8, in) != 8) return 1; nx = head[0]; ny = head[1]; nz = head[2]; memcpy(lo, head + 4, 12); const size_t n = (size_t)nx * ny * nz; cloth = aligned_alloc(64, n * 16); if (fread(cloth, 16, n, in) != n) return 1; fclose(in);
  const float wide = real[0]; gap = real[2] / wide; for (size_t i = 0; i < n; i++) if (cloth[i * 4] < 1e5f) for (int c = 0; c < 3; c++) cloth[i * 4 + c] /= wide;
  net = aligned_alloc(64, 256 * 128 * 128 * 16); sprintf(f, "%s/net.bin", kept); in = fopen(f, "rb"); if (!in || fread(net, 16, 256 * 128 * 128, in) != 256 * 128 * 128) return 1; fclose(in); netscale = gap * num("per", 300); withnet = num("net", 1); say("cloth read");
  { const char *s = word("look", "0,0,0"), *v = word("way", "1,0,0"); float a[3], b[3]; sscanf(s, "%f,%f,%f", a, a + 1, a + 2); sscanf(v, "%f,%f,%f", b, b + 1, b + 2); look = (V){ a[0] / wide, a[1] / wide, a[2] / wide, 0 }; const V along = unitv((V){ b[0], b[1], b[2], 0 }); V side = unitv(fabsf(along[1]) < 0.8f ? (V){ -along[2], 0, along[0], 0 } : (V){ 0, along[2], -along[1], 0 }), up = { along[1] * side[2] - along[2] * side[1], along[2] * side[0] - along[0] * side[2], along[0] * side[1] - along[1] * side[0], 0 };
    const float t = num("round", 0) * M_PI / 180, end = num("end", 0) * M_PI / 180, roll = num("roll", 25) * M_PI / 180; V out = side * cosf(t) + up * sinf(t), over = up * cosf(t) - side * sinf(t); ahead_ = out * cosf(end) + along * sinf(end); const V r = along * cosf(end) - out * sinf(end); right_ = r * cosf(roll) + over * sinf(roll); down_ = over * cosf(roll) - r * sinf(roll); }
  look += right_ * (float)num("aside", 0) + down_ * (float)num("below", 0) + ahead_ * (float)num("beyond", 0); zoom = num("zoom", 1); eye = look - ahead_ * far_; half_ = num("half", 0.1); per = (float)w * w * zoom * zoom / (1.5f * half_); lit = calloc(SIZE, 4);
  const float cells = 1.0f / w; const float share = num("share", 0.6); const int want = num("lines", 16000);
  kinks = num("kinks", 0); if (want > 0) { threads(num("pace", 1.3) * cells, num("length", 1.0), want, num("smooth", 0.5), num("seed", 11), num("reach", 0.8)); S = num("mesh", 256); cell_ = num("box", 1.1) / S; mesh = aligned_alloc(64, (size_t)S * S * S * 4); gather(num("rounds", 10), num("across", 2.5) * cells, num("pull", 0.8), num("along", 14)); drawThreads(share); crowd = num("crowd", 60); tired = num("tired", 0.6); if (num("stars", deep > 3)) drawStars(num("every", 2e-6), num("bright", deep == 4 ? 0.55 : 1.3), 1); }
  if (share < 1 || want == 0) drawCloth(want > 0 ? 1 - share : 1, num("cut", deep < 3 ? 4 : deep == 3 ? 5 : deep == 4 ? 7 : 6));
  FILE *out = fopen(word("out", "/tmp/out.lit"), "wb"); fwrite(lit, 4, SIZE, out); if (!star) star = calloc((size_t)w * h * 2, 4); fwrite(star, 8, (size_t)w * h, out); fclose(out); say("done"); return 0;
}
#endif
