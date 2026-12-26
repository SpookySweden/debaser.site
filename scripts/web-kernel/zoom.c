/*
 * THE WEB'S STRANDS AND HAIRS, the kernel of its gathering: dots that fall together by their own weight, on a mesh of their own, with the coarser web's push carried in. What each sum
 * means is told in app/lib/backdrops/cyclical/web-zoom.ts, which calls them and lays out the memory. No library is borrowed.
 * Built by `node scripts/web-kernel/build.cjs` (clang) into web-zoom-kernel.ts.
 */
#include <wasm_simd128.h>
typedef unsigned int u32;
typedef unsigned char u8;
#define OUT __attribute__((visibility("default")))
#define V v128_t
#define ADD wasm_f32x4_add
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
#define ALL wasm_f32x4_splat
#define GET wasm_v128_load
#define PUT wasm_v128_store

/* ---- waves: one line of n, eight rows of it at once (Stockham, four at a time) */
#define ROWS 8
static V bufs[4][1024 * 2];
/** `t`: cosines then sines of 2 pi i / n, i under n. The answer lies in what is handed back (0 or 1). */
static int line(int n, const float *t) {
  V *xr = bufs[0], *xi = bufs[1], *yr = bufs[2], *yi = bufs[3];
  int s = 1, m = n, turned = 0;
  while (m >= 4) {
    const int q4 = m / 4;
    for (int p = 0; p < q4; p += 1) {
      const V c1 = ALL(t[p * s]), s1 = ALL(-t[n + p * s]), c2 = ALL(t[2 * p * s]), s2 = ALL(-t[n + 2 * p * s]), c3 = ALL(t[3 * p * s]), s3 = ALL(-t[n + 3 * p * s]);
      for (int k = 0; k < s * 2; k += 1) {
        const int a = p * s * 2 + k, b = a + q4 * s * 2, c = b + q4 * s * 2, d = c + q4 * s * 2, o = 4 * p * s * 2 + k;
        const V pr = ADD(xr[a], xr[c]), pi = ADD(xi[a], xi[c]), mr = SUB(xr[a], xr[c]), mi = SUB(xi[a], xi[c]);
        const V qr = ADD(xr[b], xr[d]), qi = ADD(xi[b], xi[d]), jr = SUB(xi[d], xi[b]), ji = SUB(xr[b], xr[d]);
        yr[o] = ADD(pr, qr); yi[o] = ADD(pi, qi);
        const V ar = SUB(mr, jr), ai = SUB(mi, ji), br = SUB(pr, qr), bi = SUB(pi, qi), er = ADD(mr, jr), ei = ADD(mi, ji);
        yr[o + s * 2] = SUB(MUL(ar, c1), MUL(ai, s1)); yi[o + s * 2] = ADD(MUL(ar, s1), MUL(ai, c1));
        yr[o + s * 4] = SUB(MUL(br, c2), MUL(bi, s2)); yi[o + s * 4] = ADD(MUL(br, s2), MUL(bi, c2));
        yr[o + s * 6] = SUB(MUL(er, c3), MUL(ei, s3)); yi[o + s * 6] = ADD(MUL(er, s3), MUL(ei, c3));
      }
    }
    m = q4; s *= 4;
    V *r = xr, *i = xi; xr = yr; xi = yi; yr = r; yi = i; turned ^= 1;
  }
  if (m == 2) {
    for (int k = 0; k < s * 2; k += 1) {
      const V ar = xr[k], ai = xi[k], br = xr[k + s * 2], bi = xi[k + s * 2];
      yr[k] = ADD(ar, br); yi[k] = ADD(ai, bi); yr[k + s * 2] = SUB(ar, br); yi[k + s * 2] = SUB(ai, bi);
    }
    turned ^= 1;
  }
  return turned;
}
static void swap4(V *a, V *b, V *c, V *d) {
  const V p = wasm_i32x4_shuffle(*a, *b, 0, 4, 1, 5), q = wasm_i32x4_shuffle(*c, *d, 0, 4, 1, 5), r = wasm_i32x4_shuffle(*a, *b, 2, 6, 3, 7), s = wasm_i32x4_shuffle(*c, *d, 2, 6, 3, 7);
  *a = wasm_i64x2_shuffle(p, q, 0, 2); *b = wasm_i64x2_shuffle(p, q, 1, 3); *c = wasm_i64x2_shuffle(r, s, 0, 2); *d = wasm_i64x2_shuffle(r, s, 1, 3);
}
/** There (back: hand `im` for `re` and `re` for `im`). Not divided. */
OUT void waves(float *re, float *im, int nx, int ny, int nz, const float *tx, const float *ty, const float *tz) {
  const int flat = nx * ny;
  for (int row = 0; row < ny * nz; row += ROWS) {
    float *r = re + row * nx, *i = im + row * nx;
    for (int k = 0; k < 2; k += 1) for (int x = 0; x < nx; x += 4) for (int w = 0; w < 2; w += 1) {
      const float *f = (w ? i : r) + k * 4 * nx + x;
      V a = GET(f), b = GET(f + nx), c = GET(f + 2 * nx), d = GET(f + 3 * nx);
      swap4(&a, &b, &c, &d);
      V *to = bufs[w] + x * 2 + k; to[0] = a; to[2] = b; to[4] = c; to[6] = d;
    }
    const int at = line(nx, tx) * 2;
    for (int k = 0; k < 2; k += 1) for (int x = 0; x < nx; x += 4) for (int w = 0; w < 2; w += 1) {
      float *f = (w ? i : r) + k * 4 * nx + x;
      const V *from = bufs[at + w] + x * 2 + k;
      V a = from[0], b = from[2], c = from[4], d = from[6];
      swap4(&a, &b, &c, &d);
      PUT(f, a); PUT(f + nx, b); PUT(f + 2 * nx, c); PUT(f + 3 * nx, d);
    }
  }
  for (int way = 0; way < 2; way += 1) {
    const int n = way ? nz : ny, step = way ? flat : nx, outer = way ? ny : nz, wide = way ? nx : flat;
    for (int o = 0; o < outer; o += 1) for (int x = 0; x < nx; x += ROWS) {
      float *r = re + o * wide + x, *i = im + o * wide + x;
      for (int y = 0; y < n; y += 1) { bufs[0][y * 2] = GET(r + y * step); bufs[0][y * 2 + 1] = GET(r + y * step + 4); bufs[1][y * 2] = GET(i + y * step); bufs[1][y * 2 + 1] = GET(i + y * step + 4); }
      const int at = line(n, way ? tz : ty) * 2;
      for (int y = 0; y < n; y += 1) { PUT(r + y * step, bufs[at][y * 2]); PUT(r + y * step + 4, bufs[at][y * 2 + 1]); PUT(i + y * step, bufs[at + 1][y * 2]); PUT(i + y * step + 4, bufs[at + 1][y * 2 + 1]); }
    }
  }
}

/** A thickness's waves become two potentials at once: all of it (less what the coarser web has of it) in `re`'s place, and what a finer web takes from here in `im`'s.
 * `kx`..: each way's wave number squared; `ax`..: what the coarser one has, a product of three; `bx`..: what a finer one takes. `by`: divided by so much. */
OUT void bands(float *re, float *im, int nx, int ny, int nz, const float *kx, const float *ky, const float *kz, const float *ax, const float *ay, const float *az, const float *bx, const float *by_, const float *bz, float by) {
  int i = 0;
  for (int z = 0; z < nz; z += 1) for (int y = 0; y < ny; y += 1) {
    const V k = ALL(ky[y] + kz[z]), a = ALL(ay[y] * az[z]), b = ALL(by_[y] * bz[z]), one = ALL(1), s = ALL(-by);
    for (int x = 0; x < nx; x += 4, i += 4) {
      const V k2 = wasm_f32x4_max(ADD(k, GET(kx + x)), ALL(1e-20f)), f = MUL(wasm_f32x4_div(s, k2), SUB(one, MUL(a, GET(ax + x)))), l = MUL(f, MUL(b, GET(bx + x)));
      const V r = GET(re + i), m = GET(im + i);
      PUT(re + i, SUB(MUL(r, f), MUL(m, l))); PUT(im + i, ADD(MUL(m, f), MUL(r, l)));
    }
  }
  re[0] = im[0] = 0;
}
/** The slope of a potential, from its waves: x's into `ar`, y's into `ai` (packed as one), z's into `br`, whose other half is nothing. `kx`: wave numbers. */
OUT void slopes(const float *re, const float *im, float *ar, float *ai, float *br, float *bi, int nx, int ny, int nz, const float *kx, const float *ky, const float *kz, float by) {
  int i = 0;
  for (int z = 0; z < nz; z += 1) for (int y = 0; y < ny; y += 1) for (int x = 0; x < nx; x += 1, i += 1) {
    const float X = kx[x] * by, Y = ky[y] * by, Z = kz[z] * by, r = re[i], m = im[i];
    ar[i] = -X * m - Y * r; ai[i] = X * r - Y * m; br[i] = -Z * m; bi[i] = Z * r;
  }
}

/* ---- dots: `at` (x, y, z, what it gave up), `go` (x, y, z a unit of growth, nothing) */
OUT void drift(float *at, const float *go, int n, float by) {
  const V b = wasm_f32x4_make(by, by, by, 0);
  for (int i = 0; i < n * 4; i += 4) PUT(at + i, ADD(GET(at + i), MUL(b, GET(go + i))));
}
/** How far they reach, each way: least and most into `out`. */
OUT void reach(const float *at, int n, float *out) {
  V a = ALL(1e30f), b = ALL(-1e30f);
  for (int i = 0; i < n * 4; i += 4) { const V p = GET(at + i); a = wasm_f32x4_pmin(a, p); b = wasm_f32x4_pmax(b, p); }
  PUT(out, a); PUT(out + 4, b);
}
typedef struct { int nx, ny, nz, round; float ox, oy, oz, by; } Mesh;
/** The square a dot is in and its eight shares; 0 outside. */
static inline int about(const Mesh *m, V p, int *at, float *w) {
  const V u = SUB(MUL(SUB(p, wasm_f32x4_make(m->ox, m->oy, m->oz, 0)), ALL(m->by)), ALL(0.5f)), f = wasm_f32x4_floor(u), t = SUB(u, f), c = wasm_i32x4_trunc_sat_f32x4(f);
  int a = wasm_i32x4_extract_lane(c, 0), b = wasm_i32x4_extract_lane(c, 1), d = wasm_i32x4_extract_lane(c, 2), a1, b1, d1;
  if (m->round) { a &= m->nx - 1; b &= m->ny - 1; d &= m->nz - 1; a1 = (a + 1) & (m->nx - 1); b1 = (b + 1) & (m->ny - 1); d1 = (d + 1) & (m->nz - 1); }
  else { if ((u32)a >= (u32)(m->nx - 1) || (u32)b >= (u32)(m->ny - 1) || (u32)d >= (u32)(m->nz - 1)) return 0; a1 = a + 1; b1 = b + 1; d1 = d + 1; }
  const int flat = m->nx * m->ny, y0 = b * m->nx, y1 = b1 * m->nx, z0 = d * flat, z1 = d1 * flat;
  at[0] = z0 + y0 + a; at[1] = z0 + y0 + a1; at[2] = z0 + y1 + a; at[3] = z0 + y1 + a1; at[4] = z1 + y0 + a; at[5] = z1 + y0 + a1; at[6] = z1 + y1 + a; at[7] = z1 + y1 + a1;
  const float x = wasm_f32x4_extract_lane(t, 0), y = wasm_f32x4_extract_lane(t, 1), z = wasm_f32x4_extract_lane(t, 2), X = 1 - x, Y = 1 - y, Z = 1 - z, YZ = Y * Z, yZ = y * Z, Yz = Y * z, yz = y * z;
  w[0] = X * YZ; w[1] = x * YZ; w[2] = X * yZ; w[3] = x * yZ; w[4] = X * Yz; w[5] = x * Yz; w[6] = X * yz; w[7] = x * yz;
  return 1;
}
/** Each dot's matter laid into the mesh (a dot is `mass` squares' worth). */
OUT void laid(const Mesh *m, const float *at, int n, float mass, float *into) {
  int c[8]; float w[8];
  __builtin_memset(into, 0, (u32)(m->nx * m->ny * m->nz) * 4);
  for (int i = 0; i < n; i += 1) if (about(m, GET(at + i * 4), c, w)) for (int q = 0; q < 8; q += 1) into[c[q]] += w[q] * mass;
}
/** What lies thicker than `most` pulls by less and less (a square of 4 times it as 2.4 times): so a thread pulls its strands together and isn't eaten by its own beads. Hands the sum. */
OUT float tamed(float *a, int n, float most) {
  const V M = ALL(most); V sum = ALL(0);
  for (int i = 0; i < n; i += 4) { const V v = GET(a + i), r = wasm_f32x4_sqrt(MUL(v, M)), t = wasm_v128_bitselect(SUB(ADD(r, r), M), v, wasm_f32x4_gt(v, M)); PUT(a + i, t); sum = ADD(sum, t); }
  return wasm_f32x4_extract_lane(sum, 0) + wasm_f32x4_extract_lane(sum, 1) + wasm_f32x4_extract_lane(sum, 2) + wasm_f32x4_extract_lane(sum, 3);
}
/** The push at every square: down the slope of a potential, over two squares each way (four numbers a square). `one`: a square's width. */
OUT void pushes(const float *p, const Mesh *m, float one, float *out) {
  const int nx = m->nx, ny = m->ny, nz = m->nz, flat = nx * ny;
  const float a = -8.0f / 12.0f / one, b = 1.0f / 12.0f / one;
  for (int z = 0; z < nz; z += 1) {
    const int z1 = ((z + 1) & (nz - 1)) * flat, z2 = ((z + 2) & (nz - 1)) * flat, z3 = ((z - 1) & (nz - 1)) * flat, z4 = ((z - 2) & (nz - 1)) * flat, z0 = z * flat;
    for (int y = 0; y < ny; y += 1) {
      const int y1 = ((y + 1) & (ny - 1)) * nx, y2 = ((y + 2) & (ny - 1)) * nx, y3 = ((y - 1) & (ny - 1)) * nx, y4 = ((y - 2) & (ny - 1)) * nx, y0 = y * nx, o = z0 + y0;
      for (int x = 0; x < nx; x += 1) {
        const int x1 = (x + 1) & (nx - 1), x2 = (x + 2) & (nx - 1), x3 = (x - 1) & (nx - 1), x4 = (x - 2) & (nx - 1);
        PUT(out + (o + x) * 4, wasm_f32x4_make(a * (p[o + x1] - p[o + x3]) + b * (p[o + x2] - p[o + x4]), a * (p[z0 + y1 + x] - p[z0 + y3 + x]) + b * (p[z0 + y2 + x] - p[z0 + y4 + x]), a * (p[z1 + y0 + x] - p[z3 + y0 + x]) + b * (p[z2 + y0 + x] - p[z4 + y0 + x]), 0));
      }
    }
  }
}
static inline V read8(const float *a, const int *c, const float *w) {
  V s = MUL(GET(a + c[0] * 4), ALL(w[0]));
  for (int q = 1; q < 8; q += 1) s = ADD(s, MUL(GET(a + c[q] * 4), ALL(w[q])));
  return s;
}
/** Pushed; and what goes there with it laid into `flow` (x, y, z, how much), for `meets`. A dot outside this mesh is pushed by the coarser web alone (`o`, `wide`; 0: there is none). */
OUT void pushed(const Mesh *m, const float *at, float *go, int n, const float *push, const Mesh *o, const float *wide, float keep, float by, float mass, float *flow) {
  int c[8]; float w[8];
  const V K = ALL(keep), B = ALL(by);
  __builtin_memset(flow, 0, (u32)(m->nx * m->ny * m->nz) * 16);
  for (int i = 0; i < n * 4; i += 4) {
    if (!about(m, GET(at + i), c, w)) { V v = MUL(GET(go + i), K); if (o && about(o, GET(at + i), c, w)) v = ADD(v, MUL(read8(wide, c, w), B)); PUT(go + i, v); continue; }
    const V v = ADD(MUL(GET(go + i), K), MUL(read8(push, c, w), B)), it = wasm_f32x4_replace_lane(v, 3, 1);
    PUT(go + i, v);
    for (int q = 0; q < 8; q += 1) { float *f = flow + c[q] * 4; PUT(f, ADD(GET(f), MUL(it, ALL(w[q] * mass)))); }
  }
}
/** The same without a list of all squares' pushes: each is worked out where a dot asks for it, by the very sums of `pushes` (a and b as there). Few dots ask: so it takes no room of its own. */
static inline V downat(const float *p, const Mesh *m, int i, float a, float b) {
  const int nx = m->nx, ny = m->ny, nz = m->nz, flat = nx * ny, x = i & (nx - 1), y = (i / nx) & (ny - 1), z = i / flat, row = i - x, line = z * flat + x, up = y * nx + x;
  return wasm_f32x4_make(a * (p[row + ((x + 1) & (nx - 1))] - p[row + ((x - 1) & (nx - 1))]) + b * (p[row + ((x + 2) & (nx - 1))] - p[row + ((x - 2) & (nx - 1))]),
    a * (p[line + ((y + 1) & (ny - 1)) * nx] - p[line + ((y - 1) & (ny - 1)) * nx]) + b * (p[line + ((y + 2) & (ny - 1)) * nx] - p[line + ((y - 2) & (ny - 1)) * nx]),
    a * (p[up + ((z + 1) & (nz - 1)) * flat] - p[up + ((z - 1) & (nz - 1)) * flat]) + b * (p[up + ((z + 2) & (nz - 1)) * flat] - p[up + ((z - 2) & (nz - 1)) * flat]), 0);
}
static inline V down8(const float *p, const Mesh *m, const int *c, const float *w, float a, float b) {
  V s = MUL(downat(p, m, c[0], a, b), ALL(w[0]));
  for (int q = 1; q < 8; q += 1) s = ADD(s, MUL(downat(p, m, c[q], a, b), ALL(w[q])));
  return s;
}
/** The dots the mesh doesn't hold, pushed by the coarser web alone (`p`: its hill, `one`: its square's width): first of the two, for its hill needn't lie there any more when the others are pushed. */
OUT void pushedout(const Mesh *m, const float *at, float *go, int n, const float *p, const Mesh *o, float one, float keep, float by) {
  int c[8]; float w[8]; const V K = ALL(keep), B = ALL(by); const float a = -8.0f / 12.0f / one, b = 1.0f / 12.0f / one;
  for (int i = 0; i < n * 4; i += 4) if (!about(m, GET(at + i), c, w)) { V v = MUL(GET(go + i), K); if (about(o, GET(at + i), c, w)) v = ADD(v, MUL(down8(p, o, c, w, a, b), B)); PUT(go + i, v); }
}
/** And those it holds, by its own (`push`: of every square). */
OUT void pushedin(const Mesh *m, const float *at, float *go, int n, const float *push, float keep, float by, float mass, float *flow) {
  int c[8]; float w[8]; const V K = ALL(keep), B = ALL(by);
  __builtin_memset(flow, 0, (u32)(m->nx * m->ny * m->nz) * 16);
  for (int i = 0; i < n * 4; i += 4) {
    if (!about(m, GET(at + i), c, w)) continue;
    const V v = ADD(MUL(GET(go + i), K), MUL(read8(push, c, w), B)), it = wasm_f32x4_replace_lane(v, 3, 1);
    PUT(go + i, v);
    for (int q = 0; q < 8; q += 1) { float *f = flow + c[q] * 4; PUT(f, ADD(GET(f), MUL(it, ALL(w[q] * mass)))); }
  }
}
/** How thick matter lies, by steps of thickness: `from`: where each of the 256 begins (`thickOf` in web-zoom.ts); what lies in each into `steps`, all of it handed back. */
OUT double thicks(const float *f, int n, const float *from, double *steps) {
  double all = 0;
  for (int i = 0; i < n; i += 1) {
    const float v = f[i]; if (v <= 0) continue;
    union { float f; int i; } a = { v }; int k = ((a.i >> 20) - (127 << 3) + 64); k = k < 0 ? 0 : k > 255 ? 255 : k; /* (near it, by its doubling and an eighth: then to the very step) */
    while (k < 255 && v >= from[k + 1]) k += 1; while (k > 0 && v < from[k]) k -= 1;
    steps[k] += v; all += v;
  }
  return all;
}
/** What meets slows to its neighbours' common speed, the more the thicker it lies; `hold`: how much of its own is left where it is thickest (a table over thickness, 64 steps to `full`). */
OUT void meets(const Mesh *m, float *at, float *go, int n, const float *flow, const float *hold, float from, float full, float cools) {
  int c[8]; float w[8];
  const float per = 63.0f / (full - from);
  for (int i = 0; i < n * 4; i += 4) {
    at[i + 3] *= cools;
    if (!about(m, GET(at + i), c, w)) continue;
    const V f = read8(flow, c, w); const float thick = wasm_f32x4_extract_lane(f, 3);
    if (thick <= from) continue;
    const float t = (thick - from) * per, h = hold[t < 63 ? (int)t : 63];
    const V mean = wasm_f32x4_div(f, ALL(thick)), d = SUB(GET(go + i), mean), e = MUL(d, d);
    PUT(go + i, wasm_f32x4_replace_lane(ADD(mean, MUL(d, ALL(h))), 3, 0));
    at[i + 3] += (wasm_f32x4_extract_lane(e, 0) + wasm_f32x4_extract_lane(e, 1) + wasm_f32x4_extract_lane(e, 2)) * (1 - h * h);
  }
}

/** One way of a mesh read into another, smoothly: `which`, `w`: for each new row its four old ones and their shares. `inside`, `outside`: how the rows lie. */
OUT void reread(const float *from, float *to, int n, const int *which, const float *w, int inside, int outside, int old) {
  for (int o = 0; o < outside; o += 1) for (int i = 0; i < n; i += 1) {
    const float *f = from + o * old * inside, *p = f + which[i * 4] * inside, *q = f + which[i * 4 + 1] * inside, *r = f + which[i * 4 + 2] * inside, *s = f + which[i * 4 + 3] * inside;
    float *t = to + (o * n + i) * inside; const float a = w[i * 4], b = w[i * 4 + 1], c = w[i * 4 + 2], d = w[i * 4 + 3];
    int k = 0;
    for (; k + 4 <= inside; k += 4) PUT(t + k, ADD(ADD(MUL(GET(p + k), ALL(a)), MUL(GET(q + k), ALL(b))), ADD(MUL(GET(r + k), ALL(c)), MUL(GET(s + k), ALL(d)))));
    for (; k < inside; k += 1) t[k] = p[k] * a + q[k] * b + r[k] * c + s[k] * d;
  }
}

/** Dots set out: for each of `n` parents (whole numbers `q`, three each, on a lattice of `one` squares of the tile), `r` each way; what the tile (four numbers a square, goes round) pushes each added to `go`. `off`: where a parent's first child is, in tile squares. */
OUT void ripple(const float *tile, int nx, int ny, int nz, const int *q, int n, int r, float per, float shift, float *go, float gain) {
  const V G = ALL(gain);
  for (int i = 0, o = 0; i < n; i += 1) for (int z = 0; z < r; z += 1) for (int y = 0; y < r; y += 1) for (int x = 0; x < r; x += 1, o += 4) {
    const double ux = (q[i * 3] * r + x) * (double)per + shift, uy = (q[i * 3 + 1] * r + y) * (double)per + shift, uz = (q[i * 3 + 2] * r + z) * (double)per + shift;
    const double fx = __builtin_floor(ux), fy = __builtin_floor(uy), fz = __builtin_floor(uz);
    const float tt[3] = { (float)(ux - fx), (float)(uy - fy), (float)(uz - fz) };
    const int at[3] = { (int)fx - 1, (int)fy - 1, (int)fz - 1 };
    float w[3][4];
    for (int k = 0; k < 3; k += 1) { const float t = tt[k], s = 1 - t; w[k][0] = s * s * s / 6; w[k][1] = (3 * t * t * t - 6 * t * t + 4) / 6; w[k][2] = (3 * s * s * s - 6 * s * s + 4) / 6; w[k][3] = t * t * t / 6; }
    V sum = ALL(0);
    for (int c = 0; c < 4; c += 1) { const int zz = ((at[2] + c) & (nz - 1)) * ny; for (int b = 0; b < 4; b += 1) {
      const float *row = tile + (zz + ((at[1] + b) & (ny - 1))) * nx * 4; V s = ALL(0);
      for (int a = 0; a < 4; a += 1) s = ADD(s, MUL(GET(row + ((at[0] + a) & (nx - 1)) * 4), ALL(w[0][a])));
      sum = ADD(sum, MUL(s, ALL(w[1][b] * w[2][c])));
    } }
    PUT(go + o, ADD(GET(go + o), MUL(sum, G)));
  }
}

/* ---- seen: the cloth between the dots, as single points (what the benches draw; the page's own are `sown` below) */
static inline u32 dice(u32 i, u32 k) { u32 v = (i ^ (k * 0x9e3779b1u)) * 0x85ebca6bu; v ^= v >> 13; v *= 0xc2b2ae35u; return v ^ (v >> 16); }
static inline float unit(u32 v) { return (float)(v >> 8) * (1.0f / 16777216.0f); }
/** The eight corners of a piece of cloth, as dots; 0 where one is missing. `beside`: for each parent its seven neighbours (x, y, xy, z, ...), -1 none. */
static inline int corners(const int *beside, int i, int r, int x, int y, int z, int *c) {
  const int rrr = r * r * r;
  for (int q = 0; q < 8; q += 1) {
    int X = x + (q & 1), Y = y + ((q >> 1) & 1), Z = z + (q >> 2), way = 0, j = i;
    if (X == r) { X = 0; way |= 1; } if (Y == r) { Y = 0; way |= 2; } if (Z == r) { Z = 0; way |= 4; }
    if (way) { j = beside[i * 7 + way - 1]; if (j < 0) return 0; }
    c[q] = j * rrr + (Z * r + Y) * r + X;
  }
  return 1;
}
/** `eye`: at 3, right 3, down 3, ahead 3, focal (cells), near, from, haze, round (points farther than this from the middle thin away), middle 3; a finer run's middle 3, its round, how much of it is there; how much of this one. Into `lit` three numbers a cell: matter, its heat, bright ones. Hands how many points. */
OUT int cast(const float *at, const int *beside, int n, int r, int many, float share, const float *e, int w, int h, float *lit, const float *fade, float bright, int seed) {
  const V E = wasm_f32x4_make(e[0], e[1], e[2], 0); int c[8], drawn = 0;
  for (int i = 0; i < n; i += 1) for (int z = 0; z < r; z += 1) for (int y = 0; y < r; y += 1) for (int x = 0; x < r; x += 1) {
    if (!corners(beside, i, r, x, y, z, c)) continue;
    if (e[25] <= 0) return 0;
    const u32 id = (u32)(((i * r + z) * r + y) * r + x) + (u32)seed;
    V p[8]; for (int q = 0; q < 8; q += 1) p[q] = GET(at + c[q] * 4);
    for (int k = 0; k < many; k += 1) {
      const V a = ALL(unit(dice(id, k * 5))), b = ALL(unit(dice(id, k * 5 + 1))), d = ALL(unit(dice(id, k * 5 + 2)));
      #define MIX(s, t, u) ADD(s, MUL(SUB(t, s), u))
      const V P = MIX(MIX(MIX(p[0], p[1], a), MIX(p[2], p[3], a), b), MIX(MIX(p[4], p[5], a), MIX(p[6], p[7], a), b), d);
      const float hot = wasm_f32x4_extract_lane(P, 3), X = wasm_f32x4_extract_lane(P, 0), Y = wasm_f32x4_extract_lane(P, 1), Z = wasm_f32x4_extract_lane(P, 2);
      const float mx = X - e[17], my = Y - e[18], mz = Z - e[19], off = (mx * mx + my * my + mz * mz) / (e[16] * e[16]);
      if (off >= 1) continue;
      const V q = SUB(P, E); const float qx = wasm_f32x4_extract_lane(q, 0), qy = wasm_f32x4_extract_lane(q, 1), qz = wasm_f32x4_extract_lane(q, 2);
      const float D = qx * e[9] + qy * e[10] + qz * e[11]; if (D <= e[13]) continue;
      const float s = e[12] / D, u = (qx * e[3] + qy * e[4] + qz * e[5]) * s + w * 0.5f, v = (qx * e[6] + qy * e[7] + qz * e[8]) * s + h * 0.5f;
      if (!(u >= 0 && v >= 0 && u < w && v < h)) continue;
      float there = e[25] * (off > 0.6f ? (1 - off) * 2.5f : 1);
      if (e[24] > 0) { const float fx = X - e[20], fy = Y - e[21], fz = Z - e[22], in = (fx * fx + fy * fy + fz * fz) / (e[23] * e[23]); if (in < 1) there *= 1 - e[24] * (in > 0.6f ? (1 - in) * 2.5f : 1); }
      const float t = (D - e[14]) * e[15]; const float g = share / many * s * s * fade[t <= 0 ? 0 : t >= 255 ? 255 : (int)t] * there;
      float *o = lit + ((int)v * w + (int)u) * 3; o[0] += g; o[1] += g * hot; if (unit(dice(id, k * 5 + 3)) < bright) o[2] += there; drawn += 1;
    }
  }
  return drawn;
}

/* ---- THE FINE NET, carried by the coarse cloth (app/lib/backdrops/cyclical/web-net.ts, which says why) */
#define X_(v) wasm_f32x4_extract_lane(v, 0)
#define Y_(v) wasm_f32x4_extract_lane(v, 1)
#define Z_(v) wasm_f32x4_extract_lane(v, 2)
#define W_(v) wasm_f32x4_extract_lane(v, 3)
#define MID(p, q, t) ADD(p, MUL(SUB(q, p), t))
/** A run's dots, `share` of the way from `at` to `on`. */
OUT void between(const float *at, const float *on, float share, int n, float *out) { const V S = ALL(share); for (int i = 0; i < n * 4; i += 4) PUT(out + i, MID(GET(at + i), GET(on + i), S)); }
/** Which parent is where, on their lattice (`dim` each way, from `lo` on); -1: none. */
OUT void placed(const int *q, int n, const int *lo, const int *dim, int *ids) {
  for (int i = 0; i < dim[0] * dim[1] * dim[2]; i += 1) ids[i] = -1;
  for (int i = 0; i < n; i += 1) ids[((q[i * 3 + 2] - lo[2]) * dim[1] + q[i * 3 + 1] - lo[1]) * dim[0] + q[i * 3] - lo[0]] = i;
}
/** What carries: `all` a run's dots, parent by parent; `ids` which parent is where, `lo` the first, `dim` how many; `r` dots each way to one; `net` how far each of the net's dots has gone, in its own dots, and its heat, `nd` how many (powers of two, it goes round), `scale` of them to one of the run's, `gain` how far it has come. Places are counted in the run's dots, from the first parent's first. */
typedef struct { const float *all; const float *net; const int *ids; int lo[3], dim[3], nd[3], r; float scale, gain; } Carrier;
/** Where the net takes a place. */
static inline V netted(const Carrier *k, float ux, float uy, float uz) {
  const double s = k->scale; const double e[3] = { ((double)ux + k->lo[0] * k->r + 0.5) * s - 0.5, ((double)uy + k->lo[1] * k->r + 0.5) * s - 0.5, ((double)uz + k->lo[2] * k->r + 0.5) * s - 0.5 };
  const double fx = __builtin_floor(e[0]), fy = __builtin_floor(e[1]), fz = __builtin_floor(e[2]);
  const int nx = k->nd[0], ny = k->nd[1], nz = k->nd[2], X = (int)fx, Y = (int)fy, Z = (int)fz, x0 = (X & (nx - 1)) * 4, x1 = ((X + 1) & (nx - 1)) * 4, y0 = (Y & (ny - 1)) * nx * 4, y1 = ((Y + 1) & (ny - 1)) * nx * 4, z0 = (Z & (nz - 1)) * nx * ny * 4, z1 = ((Z + 1) & (nz - 1)) * nx * ny * 4;
  const V a = ALL((float)(e[0] - fx)), b = ALL((float)(e[1] - fy)), c = ALL((float)(e[2] - fz)); const float *n = k->net;
  return MUL(MID(MID(MID(GET(n + z0 + y0 + x0), GET(n + z0 + y0 + x1), a), MID(GET(n + z0 + y1 + x0), GET(n + z0 + y1 + x1), a), b), MID(MID(GET(n + z1 + y0 + x0), GET(n + z1 + y0 + x1), a), MID(GET(n + z1 + y1 + x0), GET(n + z1 + y1 + x1), a), b), c), ALL(k->gain / k->scale));
}
/** The four shares of a cubic through four dots, each way (x, y, z in the lanes). */
static inline void shares(V t, V *w) { const V t2 = MUL(t, t), t3 = MUL(t2, t), H = ALL(0.5f); w[0] = MUL(H, SUB(SUB(ADD(t2, t2), t3), t)); w[1] = ADD(MUL(H, SUB(MUL(ALL(3), t3), MUL(ALL(5), t2))), ALL(1)); w[2] = MUL(H, ADD(SUB(MUL(ALL(4), t2), MUL(ALL(3), t3)), t)); w[3] = MUL(H, SUB(t3, t2)); }
#define LANE(v, i) wasm_i32x4_shuffle(v, v, i, i, i, i)
/** Where a cloth has carried a place, its dots lying in a box (`nx` by `ny` by `nz`): a cubic through them, straight between the eight next where not all are there (one that isn't has 1e9); 1e9: nowhere. */
static inline V borne(const float *all, int nx, int ny, int nz, V at) {
  const V f = wasm_f32x4_floor(at), t = SUB(at, f); const int x = (int)X_(f) - 1, y = (int)Y_(f) - 1, z = (int)Z_(f) - 1, flat = nx * ny; if (x < 0 || y < 0 || z < 0 || x + 3 >= nx || y + 3 >= ny || z + 3 >= nz) return ALL(1e9f);
  V w[4]; shares(t, w); const float *g = all + (z * flat + y * nx + x) * 4; V sum = ALL(0); const V a0 = LANE(w[0], 0), a1 = LANE(w[1], 0), a2 = LANE(w[2], 0), a3 = LANE(w[3], 0), wy[4] = { LANE(w[0], 1), LANE(w[1], 1), LANE(w[2], 1), LANE(w[3], 1) }, wz[4] = { LANE(w[0], 2), LANE(w[1], 2), LANE(w[2], 2), LANE(w[3], 2) };
  for (int c = 0; c < 4; c += 1) { V in = ALL(0); for (int b = 0; b < 4; b += 1) { const float *l = g + (c * flat + b * nx) * 4; in = ADD(in, MUL(ADD(ADD(MUL(GET(l), a0), MUL(GET(l + 4), a1)), ADD(MUL(GET(l + 8), a2), MUL(GET(l + 12), a3))), wy[b])); } sum = ADD(sum, MUL(in, wz[c])); }
  if (__builtin_fabsf(X_(sum)) < 1e6f) return sum;
  g += (flat + nx + 1) * 4; const V a = LANE(t, 0), b = LANE(t, 1), c = LANE(t, 2);
  sum = MID(MID(MID(GET(g), GET(g + 4), a), MID(GET(g + nx * 4), GET(g + nx * 4 + 4), a), b), MID(MID(GET(g + flat * 4), GET(g + flat * 4 + 4), a), MID(GET(g + (flat + nx) * 4), GET(g + (flat + nx) * 4 + 4), a), b), c);
  return __builtin_fabsf(X_(sum)) < 1e6f ? sum : ALL(1e9f);
}
/** The dots about a place put into a box of `n` each way from `x0`, `y0`, `z0` on (in dots): the whole lattice of a cloth from far apart would be larger than any memory. */
static void boxed(const Carrier *k, const float *dots, int x0, int y0, int z0, int n, float *out) {
  const int r = k->r, rr = r * r, rrr = rr * r;
  for (int z = 0; z < n;) { const int Z = z0 + z, pz = Z < 0 ? -1 : Z / r, cz = Z < 0 ? 0 : Z - pz * r, mz = Z < 0 ? (-Z < n - z ? -Z : n - z) : (r - cz < n - z ? r - cz : n - z);
    for (int y = 0; y < n;) { const int Y = y0 + y, py = Y < 0 ? -1 : Y / r, cy = Y < 0 ? 0 : Y - py * r, my = Y < 0 ? (-Y < n - y ? -Y : n - y) : (r - cy < n - y ? r - cy : n - y);
      for (int x = 0; x < n;) { const int X = x0 + x, px = X < 0 ? -1 : X / r, cx = X < 0 ? 0 : X - px * r, mx = X < 0 ? (-X < n - x ? -X : n - x) : (r - cx < n - x ? r - cx : n - x), id = px < 0 || py < 0 || pz < 0 || px >= k->dim[0] || py >= k->dim[1] || pz >= k->dim[2] ? -1 : k->ids[(pz * k->dim[1] + py) * k->dim[0] + px];
        for (int c = 0; c < mz; c += 1) for (int b = 0; b < my; b += 1) { float *to = out + (((z + c) * n + y + b) * n + x) * 4; if (id < 0) for (int a = 0; a < mx; a += 1) PUT(to + a * 4, ALL(1e9f)); else __builtin_memcpy(to, dots + (id * rrr + (cz + c) * rr + (cy + b) * r + cx) * 4, mx * 16); }
        x += mx; }
      y += my; }
    z += mz; }
}
static float few[4 * 4 * 4 * 4];
/** The same for one place alone. */
static inline V found(const Carrier *k, const float *dots, V at) { if (__builtin_fabsf(X_(at)) > 1e6f) return ALL(1e9f); const V f = wasm_f32x4_floor(at); boxed(k, dots, (int)X_(f) - 1, (int)Y_(f) - 1, (int)Z_(f) - 1, 4, few); return borne(few, 4, 4, 4, ADD(SUB(at, f), ALL(1))); }
static inline V gone(const Carrier *k, float x, float y, float z) { return wasm_f32x4_replace_lane(ADD(wasm_f32x4_make(x, y, z, 0), netted(k, x, y, z)), 3, 0); }
OUT int carrier_size(void) { return sizeof(Carrier); }

/**
 * THE CLOTH LAID INTO A PICTURE: every piece between eight places, in as many parts as it is cells wide, so that a hollow is a cloth stretched thin and not a few grains. `q`: `n` of the run's parents, `s`: into how many each is cut each way.
 * `e`: eye 3, right 3, down 3, ahead 3, focal, near, from, step (how deep the layer is: 0 to 1), what a cell's even matter weighs, galaxies to so much matter as one parent, how bright they are, half the picture's width and height, a ball's middle 3 and its radius: within it the cloth is drawn, thinning towards its end, or (the radius less than nothing) only what lies beyond. Into `lit` four numbers a cell: matter, heat times matter, and its galaxies' light and that times their dice; and into `far` how deep in the layer that matter lies, times it. `fine`, `top`: into how many a parent is cut where matter is even, and at the most (`sought`).
 */
static V bent[33 * 33 * 33];
static float theirs[33 * 33 * 33];
#define AROUND 5
static float near1[(16 + 2 * AROUND) * (16 + 2 * AROUND) * (16 + 2 * AROUND) * 4];
/** e to the x, near enough for how finely a piece is cut. */
static inline float two_e(float x) { const float l = x * 1.44269504f, f = l - __builtin_floorf(l); union { int i; float f; } b; b.i = (int)((l + 127 + 0.3437f * f * (f - 1)) * 8388608.0f); return b.f; }
static inline float layer(float t) { const float a = __builtin_fabsf(2 * t - 1); return 1 - a * a * a; }
/** A galaxy's light by its luck: few are great, very many faint. As it adds up in a cell (`web-cast.ts`): how much is left of what was there, on the logarithm. */
static inline float power8(float v) { /* v ^ -0.8 */ union { float f; int i; } a = { v }; const float l = (float)(a.i - 1064866805) * 1.1920929e-7f * -0.8f; const float f = l - __builtin_floorf(l); union { int i; float f; } b; b.i = (int)((l + 127 + 0.3437f * f * (f - 1)) * 8388608.0f); return b.f; }
static inline float shone(float luck, float bright) { const float l = 0.1f * bright * power8(luck + 1e-5f), v = l > 0.95f ? 0.95f : l; return 0.4f * v * (1 + 0.2f * v * (1 + 0.2667f * v)); }
OUT int weft(const Carrier *k, const int *q, const u8 *s, int n, const float *e, int w, int h, float *lit, float *far, int most, float fine, int top) {
  int all = 0; if (fine > top) fine = top; const V E = wasm_f32x4_make(e[0], e[1], e[2], 0);
  for (int i = 0; i < n; i += 1) {
    const int c = s[i], C = c + 1, CC = C * C; if (c == 0) continue;
    // (Where it lies thick many pieces lie over one another: each may be laid in fewer parts.)
    const float f0 = 1.2f * c / fine, sharp = f0 > 1.2f ? 1.2f : f0 < 0.3f ? 0.3f : f0;
    const float by = (float)k->r / c, x0 = (q[i * 3] - k->lo[0]) * k->r - 0.5f, y0 = (q[i * 3 + 1] - k->lo[1]) * k->r - 0.5f, z0 = (q[i * 3 + 2] - k->lo[2]) * k->r - 0.5f;
    // (All dots its net may take it to, once for the piece; those few beyond are looked up by themselves.)
    const int many = c > 2, bx0 = (int)(x0 + 0.5f) - AROUND, by0 = (int)(y0 + 0.5f) - AROUND, bz0 = (int)(z0 + 0.5f) - AROUND, bn = k->r + 2 * AROUND; if (many) boxed(k, k->all, bx0, by0, bz0, bn, near1); const V corner = wasm_f32x4_make(bx0, by0, bz0, 0);
    for (int z = 0, o = 0; z < C; z += 1) for (int y = 0; y < C; y += 1) for (int x = 0; x < C; x += 1, o += 1) {
      const float ux = x0 + x * by, uy = y0 + y * by, uz = z0 + z * by; const V to = gone(k, ux, uy, uz); V P = many ? borne(near1, bn, bn, bn, SUB(to, corner)) : ALL(1e9f); if (X_(P) > 1e6f) P = found(k, k->all, to); const V d = SUB(P, E); const float qx = X_(d), qy = Y_(d), qz = Z_(d), D = qx * e[9] + qy * e[10] + qz * e[11], f = e[12] / D;
      bent[o] = D > e[13] && D < 1e6f ? wasm_f32x4_make((qx * e[3] + qy * e[4] + qz * e[5]) * f + e[19], (qx * e[6] + qy * e[7] + qz * e[8]) * f + e[20], D, W_(P)) : ALL(1e9f);
      const float bx = X_(P) - e[21], by1 = Y_(P) - e[22], bz = Z_(P) - e[23], off = (bx * bx + by1 * by1 + bz * bz) / (e[24] * e[24]), in = off >= 1 ? 0 : off > 0.6f ? (1 - off) * 2.5f : 1; theirs[o] = e[24] < 0 ? 1 - in : in;
    }
    const float mass1 = e[16] / (c * c * c), rate1 = e[17] / (c * c * c);
    for (int z = 0; z < c; z += 1) for (int y = 0; y < c; y += 1) for (int x = 0; x < c; x += 1) {
      const V *g = bent + z * CC + y * C + x; const V p[8] = { g[0], g[1], g[C], g[C + 1], g[CC], g[CC + 1], g[CC + C], g[CC + C + 1] };
      const float *f8 = theirs + z * CC + y * C + x, own1 = 0.125f * (f8[0] + f8[1] + f8[C] + f8[C + 1] + f8[CC] + f8[CC + 1] + f8[CC + C] + f8[CC + C + 1]); if (own1 <= 0.004f) continue; const float mass = mass1 * own1, rate = rate1 * own1;
      V a = p[0], b = p[0]; for (int j = 1; j < 8; j += 1) { a = wasm_f32x4_pmin(a, p[j]); b = wasm_f32x4_pmax(b, p[j]); }
      if (X_(b) < 0 || Y_(b) < 0 || X_(a) >= w || Y_(a) >= h || Z_(b) > 1e6f || (Z_(b) - e[14]) * e[15] <= 0 || (Z_(a) - e[14]) * e[15] >= 1) continue;
      int m[3]; for (int j = 0; j < 3; j += 1) { V big = ALL(0); for (int v = 0; v < 8; v += 1) if (!((v >> j) & 1)) big = wasm_f32x4_pmax(big, wasm_f32x4_abs(SUB(p[v | 1 << j], p[v]))); const float f = X_(big) > Y_(big) ? X_(big) : Y_(big); m[j] = f * sharp >= most ? most : (int)(f * sharp) + 1; }
      // (Seen flat, two of its three ways fill it: along the shortest one a pair is enough.)
      { const int j = m[0] <= m[1] && m[0] <= m[2] ? 0 : m[1] <= m[2] ? 1 : 2; if (m[j] > 2) m[j] = 2; }
      const float part = mass / (m[0] * m[1] * m[2]);
      // GALAXIES, dealt by weight onto the cloth, each by a number of its own: so they stand along the threads.
      if (rate > 0) { const u32 id = (u32)(q[i * 3] * 73856093) ^ (u32)(q[i * 3 + 1] * 19349663) ^ (u32)(q[i * 3 + 2] * 83492791) ^ (u32)(((z * 64 + y) * 64 + x) * 64 + c); int many = (int)rate; if (unit(dice(id, 71)) < rate - many) many += 1;
        for (int j = 0; j < many; j += 1) { const V A = ALL(unit(dice(id, j * 4))), B = ALL(unit(dice(id, j * 4 + 1))), D = ALL(unit(dice(id, j * 4 + 2))), P = MIX(MIX(MIX(p[0], p[1], A), MIX(p[2], p[3], A), B), MIX(MIX(p[4], p[5], A), MIX(p[6], p[7], A), B), D); const float u = X_(P), v = Y_(P), t = (Z_(P) - e[14]) * e[15]; if (!(u >= 0 && v >= 0 && u < w && v < h && t > 0 && t < 1)) continue;
          const u32 own = dice(id, j * 4 + 3); const float l = shone(unit(own), e[18] * layer(t)); float *o = lit + ((int)v * w + (int)u) * 4; o[2] += l; o[3] += l * unit(own * 2654435761u); } }
      for (int c1 = 0; c1 < m[2]; c1 += 1) { const V T = ALL((c1 + 0.5f) / m[2]), p0 = MID(p[0], p[4], T), p1 = MID(p[1], p[5], T), p2 = MID(p[2], p[6], T), p3 = MID(p[3], p[7], T);
        for (int b1 = 0; b1 < m[1]; b1 += 1) { const V B = ALL((b1 + 0.5f) / m[1]), q0 = MID(p0, p2, B), q1 = MID(p1, p3, B), d = MUL(SUB(q1, q0), ALL(1.0f / m[0])); V P = ADD(q0, MUL(d, ALL(0.5f)));
          for (int a1 = 0; a1 < m[0]; a1 += 1, P = ADD(P, d)) { const float u = X_(P), v = Y_(P), D = Z_(P), t = (D - e[14]) * e[15]; if (!(u >= 0 && v >= 0 && u < w && v < h && t > 0 && t < 1)) continue; const float l = part * layer(t) / (D * D); const int at = (int)v * w + (int)u; float *o = lit + at * 4; o[0] += l; o[1] += l * W_(P); far[at] += l * t; all += 1; } } }
    }
  }
  return all;
}
/** Which of a run's parents come into a picture (`e` as above, `room`: how much farther than its own dots a piece may reach, in shares of them), and into how many each is cut (`s`, 0: not in it): `fine` cells to one of a piece where matter is even, fewer where it lies thick (`thick`, on mesh `m`). Hands the sum of all their places. */
OUT double sought(const Carrier *k, const int *q, int n, const float *e, int w, int h, const Mesh *m, const float *thick, float fine, float less, int top, u8 *s) {
  double all = 0; int c[8]; float g[8]; const V E = wasm_f32x4_make(e[0], e[1], e[2], 0); const int r = k->r, rrr = r * r * r;
  for (int i = 0; i < n; i += 1) {
    // (Its own dots and its neighbours' first ones: how far it reaches.)
    const int x0 = q[i * 3] - k->lo[0], y0 = q[i * 3 + 1] - k->lo[1], z0 = q[i * 3 + 2] - k->lo[2]; V a = ALL(1e30f), b = ALL(-1e30f), sum = ALL(0); int have = 0; s[i] = 0;
    for (int j = 0; j < rrr; j += 1) { const V P = GET(k->all + (i * rrr + j) * 4); a = wasm_f32x4_pmin(a, P); b = wasm_f32x4_pmax(b, P); sum = ADD(sum, P); have += 1; }
    for (int j = 0; j < 6; j += 1) { const int way = j >> 1, X = x0 + (way == 0 ? (j & 1) * 2 - 1 : 0), Y = y0 + (way == 1 ? (j & 1) * 2 - 1 : 0), Z = z0 + (way == 2 ? (j & 1) * 2 - 1 : 0); if (X < 0 || Y < 0 || Z < 0 || X >= k->dim[0] || Y >= k->dim[1] || Z >= k->dim[2]) continue; const int id = k->ids[(Z * k->dim[1] + Y) * k->dim[0] + X]; if (id < 0) continue; const V P = GET(k->all + (id * rrr + (j & 1 ? 0 : rrr - 1)) * 4); a = wasm_f32x4_pmin(a, P); b = wasm_f32x4_pmax(b, P); }
    if (have == 0) continue;
    const V mid = MUL(ADD(a, b), ALL(0.5f)), d = MUL(SUB(b, a), ALL(0.75f)), o = SUB(mid, E); const float R = __builtin_sqrtf(X_(d) * X_(d) + Y_(d) * Y_(d) + Z_(d) * Z_(d)), D = X_(o) * e[9] + Y_(o) * e[10] + Z_(o) * e[11];
    #define REACH_(j) (__builtin_fabsf(e[j]) * X_(d) + __builtin_fabsf(e[j + 1]) * Y_(d) + __builtin_fabsf(e[j + 2]) * Z_(d))
    const float deep = REACH_(9); if (D + deep <= e[13] || (D + deep - e[14]) * e[15] <= 0 || (D - deep - e[14]) * e[15] >= 1) continue; (void)R;
    const float far = D + deep < e[14] + 1 / e[15] ? D + deep : e[14] + 1 / e[15], u = __builtin_fabsf(X_(o) * e[3] + Y_(o) * e[4] + Z_(o) * e[5]) - REACH_(3), v = __builtin_fabsf(X_(o) * e[6] + Y_(o) * e[7] + Z_(o) * e[8]) - REACH_(6); if (u * e[12] > e[19] * far || v * e[12] > e[20] * far) continue;
    float t = 0.3f; if (about(m, MUL(sum, ALL(1.0f / have)), c, g)) { float l = 0; for (int j = 0; j < 8; j += 1) l += g[j] * thick[c[j]]; if (l > t) t = l; }
    // (t to the minus `less`, by its logarithm.)
    union { float f; int i; } l2 = { t }; const float want = fine * two_e((float)(l2.i - 1064866805) * 1.1920929e-7f * -0.69314718f * less);
    int f = 1; while (f < top && want >= f * 1.41421356f) f *= 2; s[i] = (u8)f; all += (double)(f + 1) * (f + 1) * (f + 1);
  }
  return all;
}
/** Points sown on the cloth for a patch: `many[i]` in parent i, each anywhere in it, carried as above; where it is (`out`: x, y, z, heat) and where a step of growth further (`on`), by the dots `later` and with the net come so far as `grown` (0: none). One that is nowhere has 1e9. */
OUT int sown(const Carrier *k, const float *later, float grown, const int *q, const u8 *many, int n, float *out, float *on) {
  int o = 0; Carrier then = *k; then.gain = grown; const float r = k->r;
  for (int i = 0; i < n; i += 1) { const u32 id = (u32)(q[i * 3] * 73856093) ^ (u32)(q[i * 3 + 1] * 19349663) ^ (u32)(q[i * 3 + 2] * 83492791);
    for (int j = 0; j < many[i]; j += 1, o += 4) { const float x = (q[i * 3] - k->lo[0] + unit(dice(id, j * 3))) * r - 0.5f, y = (q[i * 3 + 1] - k->lo[1] + unit(dice(id, j * 3 + 1))) * r - 0.5f, z = (q[i * 3 + 2] - k->lo[2] + unit(dice(id, j * 3 + 2))) * r - 0.5f; PUT(out + o, found(k, k->all, gone(k, x, y, z))); if (later) PUT(on + o, found(k, later, gone(&then, x, y, z))); } }
  return o / 4;
}

/**
 * A run made ready for the page: single points, in boxes of 1 / `side` of its ball's width, each box's by rank (`web-points.ts`, `Grains`). How many a piece of cloth has, how much light each
 * stands for and its ink go by how thick it lies there (`tables`: 256 steps, eight to a doubling, from 2^-12 on: how many; light and ink as bytes): a thread's heart is not a lamp, and a hollow has a stray one.
 * `p`: the ball's middle (3), its width, a galaxy to a piece of cloth, how thin a hollow is, and how much longer than the others its long way must be for a stroke, how much dimmer a dot is (steps of its byte). First with `write` 0: `next` counts; then with 1: `next` says where each begins.
 */
OUT int strew(const float *at, const int *beside, int n, int r, const Mesh *m, const float *thick, const float *p, int side, const float *many, const u8 *light, const u8 *inks, int star, u32 *next, u32 *out, u8 *much, u8 *fold, int write, const float *on, u32 *go, u32 *way) {
  int c[8], all = 0, sq[8]; float w[8]; const float by = 1 / p[3]; const V mid = wasm_f32x4_make(p[0], p[1], p[2], 0);
  for (int i = 0; i < n; i += 1) for (int z = 0; z < r; z += 1) for (int y = 0; y < r; y += 1) for (int x = 0; x < r; x += 1) {
    if (!corners(beside, i, r, x, y, z, c)) continue;
    V q[8]; for (int k = 0; k < 8; k += 1) q[k] = SUB(GET(at + c[k] * 4), mid);
    const u32 id = (u32)(((i * r + z) * r + y) * r + x);
    // How thick it lies at the piece's own middle.
    V s = q[0]; for (int k = 1; k < 8; k += 1) s = ADD(s, q[k]);
    if (!about(m, ADD(MUL(s, ALL(0.125f)), mid), sq, w)) continue;
    float t = 0; for (int k = 0; k < 8; k += 1) t += w[k] * thick[sq[k]];
    union { float f; int i; } a = { t }; int b = (a.i >> 20) - 920; b = b < 0 ? 0 : b > 255 ? 255 : b;
    const float want = many[b]; int count = (int)want; if (unit(dice(id, 90)) < want - count) count += 1;
    const int stars = unit(dice(id, 91)) < p[4];
    // THE ROOM A POINT FILLS: its piece of cloth is stretched along a strand and hardly across it. The long way of its three edges, and how much longer it is than the others (a sheet's or a knot's is none); the fewer points to a piece, the farther to the next.
    u32 lies = 512u << 20 | 512u << 10 | 512u; int dimmer = 0;
    if (write && way && count + stars > 0) {
      V e[3]; for (int g = 0; g < 3; g += 1) { V a1 = ALL(0); for (int j = 0; j < 8; j += 1) a1 = (j >> g) & 1 ? ADD(a1, q[j]) : SUB(a1, q[j]); e[g] = wasm_f32x4_replace_lane(MUL(a1, ALL(0.25f)), 3, 0); }
      #define DOT(a, b) ({ const V m_ = MUL(a, b); wasm_f32x4_extract_lane(m_, 0) + wasm_f32x4_extract_lane(m_, 1) + wasm_f32x4_extract_lane(m_, 2); })
      const float l0 = DOT(e[0], e[0]), l1 = DOT(e[1], e[1]), l2 = DOT(e[2], e[2]), all2 = l0 + l1 + l2; V v = l0 >= l1 && l0 >= l2 ? e[0] : l1 >= l2 ? e[1] : e[2]; float most = 0;
      if (all2 > 1e-24f) { for (int g = 0; g < 5; g += 1) { v = MUL(v, ALL(1 / __builtin_sqrtf(DOT(v, v) + 1e-30f))); v = ADD(ADD(MUL(e[0], ALL(DOT(e[0], v))), MUL(e[1], ALL(DOT(e[1], v)))), MUL(e[2], ALL(DOT(e[2], v)))); } const float len = __builtin_sqrtf(DOT(v, v)); v = MUL(v, ALL(1 / (len + 1e-30f))); most = len; }
      const float more = most - (all2 - most), few = want < 0.25f ? 4 : want < 1 ? 1 / want : 1, side1 = (more / (all2 + 1e-30f) - p[6]) / 0.4f, dense = (t / p[5] - 0.5f) / 1.5f;
      // (As long as its direction is sure: one long way of three, and enough about it to be a strand at all. Else it stays a dot.)
      const float a1 = side1 < 0 ? 0 : side1 > 1 ? 1 : side1, a2 = dense < 0 ? 0 : dense > 1 ? 1 : dense, half = more > 0 ? 0.5f * __builtin_sqrtf(more) * few * a1 * a2 : 0;
      // (A dot's gas lies all about it: of its light only a part is in its own cell. Fourteen steps are a half.)
      dimmer = (int)(p[7] * (1 - a1 * a2));
      const V d = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor(ADD(wasm_f32x4_max(ALL(-511), wasm_f32x4_min(ALL(511), MUL(v, ALL(half * by * side * 128)))), ALL(512.5f))));
      lies = ((u32)wasm_i32x4_extract_lane(d, 2) << 20) | ((u32)wasm_i32x4_extract_lane(d, 1) << 10) | (u32)wasm_i32x4_extract_lane(d, 0);
    }
    for (int k = 0; k < count + stars; k += 1) {
      const V A = ALL(unit(dice(id, k * 5))), B = ALL(unit(dice(id, k * 5 + 1))), D = ALL(unit(dice(id, k * 5 + 2)));
      const V P = MIX(MIX(MIX(q[0], q[1], A), MIX(q[2], q[3], A), B), MIX(MIX(q[4], q[5], A), MIX(q[6], q[7], A), B), D), Q = MUL(P, P);
      // (Towards the ball's end they thin away.)
      const float off = (wasm_f32x4_extract_lane(Q, 0) + wasm_f32x4_extract_lane(Q, 1) + wasm_f32x4_extract_lane(Q, 2)) * by * by * 4;
      if (off >= 1 || (off > 0.6f && unit(dice(id, k * 5 + 3)) > (1 - off) * 2.5f)) continue;
      const V u = MUL(ADD(MUL(P, ALL(by)), ALL(0.5f)), ALL((float)side)), f = wasm_f32x4_floor(u), e = wasm_i32x4_trunc_sat_f32x4(MUL(SUB(u, f), ALL(1024))), o = wasm_i32x4_trunc_sat_f32x4(f);
      const int X = wasm_i32x4_extract_lane(o, 0), Y = wasm_i32x4_extract_lane(o, 1), Z = wasm_i32x4_extract_lane(o, 2); if ((u32)X >= (u32)side || (u32)Y >= (u32)side || (u32)Z >= (u32)side) continue;
      const int zeros = __builtin_clz(dice(id, k * 5 + 4) | 1), box = ((Z * side + Y) * side + X) * 7 + 6 - (zeros > 6 ? 6 : zeros);
      all += 1;
      if (!write) { next[box] += 1; continue; }
      const u32 to = next[box]++;
      out[to] = ((u32)wasm_i32x4_extract_lane(e, 2) << 20) | ((u32)wasm_i32x4_extract_lane(e, 1) << 10) | (u32)wasm_i32x4_extract_lane(e, 0);
      if (way) way[to] = lies;
      if (on) {
        // (Where the same bit of cloth is a step of growth on: from here, in 128ths of a box.)
        V h[8]; for (int j = 0; j < 8; j += 1) h[j] = SUB(GET(on + c[j] * 4), mid);
        const V N = MIX(MIX(MIX(h[0], h[1], A), MIX(h[2], h[3], A), B), MIX(MIX(h[4], h[5], A), MIX(h[6], h[7], A), B), D);
        const V d = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor(ADD(wasm_f32x4_max(ALL(-511), wasm_f32x4_min(ALL(511), MUL(SUB(N, P), ALL(by * side * 128)))), ALL(512.5f))));
        go[to] = ((u32)wasm_i32x4_extract_lane(d, 2) << 20) | ((u32)wasm_i32x4_extract_lane(d, 1) << 10) | (u32)wasm_i32x4_extract_lane(d, 0);
      }
      const int l1 = light[b] - dimmer; much[to] = k < count ? (u8)(l1 < 1 ? 1 : l1) : (u8)star; fold[to] = k < count ? inks[b] : 255;
    }
  }
  return all;
}
