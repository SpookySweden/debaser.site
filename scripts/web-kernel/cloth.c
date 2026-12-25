/*
 * THE WEB'S CLOTHS, the kernel of their gathering and of their laying down: lane C's way (`Temp/WEAVE-C/cloth.py`, `look.py`), four sums at a time. A cloth is a piece of the even beginning, `ns` dots along the rope by `nt` across it, every dot with a
 * weight of its own. The coarse web pushes it all three ways; what that web's mesh can't hold, the cloth's own gravity does, strip by strip, on a mesh about a cell wide. What meets is slowed to its neighbours' speed.
 * All lengths in picture widths about the place looked at. The transforms (`waves`) and the drift are `zoom.c`'s. No library is borrowed; every sum is one that all browsers do alike.
 */
#include "zoom.c"
typedef struct { int nx, ny, nz, round; float ox, oy, oz, by; } Box; /* as Mesh: where it begins, squares to one */
static inline void spline(V t, V *w0, V *w1, V *w2, V *w3) { const V s = SUB(ALL(1), t), t2 = MUL(t, t), s2 = MUL(s, s), S6 = ALL(1.0f / 6), H = ALL(0.5f), D = ALL(2.0f / 3); *w0 = MUL(MUL(s2, s), S6); *w3 = MUL(MUL(t2, t), S6); *w1 = ADD(MUL(t2, SUB(MUL(t, H), ALL(1))), D); *w2 = ADD(MUL(s2, SUB(MUL(s, H), ALL(1))), D); }
static inline float total(V v) { const V a = ADD(v, wasm_i32x4_shuffle(v, v, 2, 3, 0, 1)); return X_(a) + Y_(a); }
/** Down the slope of a potential (one number a square), read as one smooth hill through 4 x 4 x 4 squares: 0 outside. */
static inline int downhill(const Box *m, const float *p, V at, V *out) {
  V u = MUL(SUB(at, wasm_f32x4_make(m->ox, m->oy, m->oz, 0)), ALL(m->by)); u = SUB(u, ALL(0.5f)); const V f = wasm_f32x4_floor(u), t = SUB(u, f); int a = (int)X_(f) - 1, b = (int)Y_(f) - 1, c = (int)Z_(f) - 1; const int nx = m->nx, flat = nx * m->ny;
  if (!m->round && (a < 2 || b < 2 || c < 2 || a + 6 > nx || b + 6 > m->ny || c + 6 > m->nz)) return 0;
  V w0, w1, w2, w3; spline(t, &w0, &w1, &w2, &w3); const V s = SUB(ALL(1), t), H = ALL(0.5f), d0 = MUL(MUL(s, s), ALL(-0.5f)), d3 = MUL(MUL(t, t), H), d1 = MUL(t, SUB(MUL(t, ALL(1.5f)), ALL(2))), d2 = SUB(ALL(0), ADD(ADD(d0, d1), d3));
  float wy[4] = { Y_(w0), Y_(w1), Y_(w2), Y_(w3) }, wz[4] = { Z_(w0), Z_(w1), Z_(w2), Z_(w3) }, dy[4] = { Y_(d0), Y_(d1), Y_(d2), Y_(d3) }, dz[4] = { Z_(d0), Z_(d1), Z_(d2), Z_(d3) };
  V A = ALL(0), B = A, C = A;
  if (!m->round || (a >= 0 && a + 4 <= nx)) { for (int k = 0; k < 4; k += 1) { const int zz = m->round ? ((c + k) & (m->nz - 1)) * flat : (c + k) * flat; V r = ALL(0), q = r; for (int j = 0; j < 4; j += 1) { const V v = GET(p + zz + (m->round ? ((b + j) & (m->ny - 1)) : b + j) * nx + a); r = ADD(r, MUL(v, ALL(wy[j]))); q = ADD(q, MUL(v, ALL(dy[j]))); } A = ADD(A, MUL(r, ALL(wz[k]))); B = ADD(B, MUL(q, ALL(wz[k]))); C = ADD(C, MUL(r, ALL(dz[k]))); } }
  else for (int k = 0; k < 4; k += 1) { const int zz = ((c + k) & (m->nz - 1)) * flat; V r = ALL(0), q = r; for (int j = 0; j < 4; j += 1) { const float *l = p + zz + ((b + j) & (m->ny - 1)) * nx; const int M = nx - 1; const V v = wasm_f32x4_make(l[a & M], l[(a + 1) & M], l[(a + 2) & M], l[(a + 3) & M]); r = ADD(r, MUL(v, ALL(wy[j]))); q = ADD(q, MUL(v, ALL(dy[j]))); } A = ADD(A, MUL(r, ALL(wz[k]))); B = ADD(B, MUL(q, ALL(wz[k]))); C = ADD(C, MUL(r, ALL(dz[k]))); }
  const V wx = wasm_f32x4_make(X_(w0), X_(w1), X_(w2), X_(w3)), dx = wasm_f32x4_make(X_(d0), X_(d1), X_(d2), X_(d3));
  *out = wasm_f32x4_make(-m->by * total(MUL(A, dx)), -m->by * total(MUL(B, wx)), -m->by * total(MUL(C, wx)), 0); return 1;
}
/* ---- a cloth lies in BLOCKS of 32 by 32 dots, each whole in the memory: only those are there that end near the picture. `b`: two whole numbers a block, along and across. */
#define SIDE 32
#define BLOCK (SIDE * SIDE)
/** Dots set out evenly: `q0` where the cloth's first one began, `ds`, `dt` from one to the next; `weight` (one a row, how much a dot there stands for) goes along in `go`'s fourth. */
OUT void even(const int *b, int blocks, const float *q0, const float *ds, const float *dt, const float *weight, float *at, float *go) {
  for (int k = 0; k < blocks; k += 1, b += 2) for (int j = 0; j < SIDE; j += 1) for (int i = 0; i < SIDE; i += 1, at += 4, go += 4) { const float u = b[0] * SIDE + i, v = b[1] * SIDE + j; for (int c = 0; c < 3; c += 1) { at[c] = q0[c] + u * ds[c] + v * dt[c]; go[c] = 0; } at[3] = 0; go[3] = weight[b[1] * SIDE + j]; }
}
static inline V smooth3(const float *tile, int nx, int ny, int nz, const double *e) {
  int k[3]; float t[3]; for (int c = 0; c < 3; c += 1) { const double f = __builtin_floor(e[c]); k[c] = (int)f - 1; t[c] = (float)(e[c] - f); }
  V w[4]; spline(wasm_f32x4_make(t[0], t[1], t[2], 0), w, w + 1, w + 2, w + 3); V sum = ALL(0);
  for (int c = 0; c < 4; c += 1) { const int zz = ((k[2] + c) & (nz - 1)) * ny; for (int b = 0; b < 4; b += 1) { const float *row = tile + (zz + ((k[1] + b) & (ny - 1))) * nx * 4; V s = ALL(0); for (int a = 0; a < 4; a += 1) s = ADD(s, MUL(GET(row + ((k[0] + a) & (nx - 1)) * 4), wasm_i32x4_shuffle(w[a], w[a], 0, 0, 0, 0))); sum = ADD(sum, MUL(s, ALL(Y_(w[b]) * Z_(w[c])))); } }
  return sum;
}
/** What a tile of ripples (its slope, four numbers a square, goes round) pushes each dot. `mid`: the place, in the tile's own lengths; `per`: its lengths to one of ours. `skip` 1, 2, 4 or 8: a tile whose squares are many dots wide is read at every so many a dot and a cubic drawn between. */
OUT void rippled(const float *tile, int nx, int ny, int nz, float cell, const double *mid, double per, const float *at, float *go, int blocks, float gain, int skip, const float *ds, const float *dt) {
  const V G = ALL(gain), DS = GET(ds), DT = GET(dt); static V node[36 * 36];
  for (int k = 0; k < blocks; k += 1, at += BLOCK * 4, go += BLOCK * 4) {
    if (skip == 1) { for (int i = 0; i < BLOCK * 4; i += 4) { const double e[3] = { (at[i] * per + mid[0]) / cell, (at[i + 1] * per + mid[1]) / cell, (at[i + 2] * per + mid[2]) / cell }; PUT(go + i, ADD(GET(go + i), wasm_f32x4_replace_lane(MUL(smooth3(tile, nx, ny, nz, e), G), 3, 0))); } continue; }
    const int m = SIDE / skip + 3; const V O = GET(at); for (int j = 0; j < m; j += 1) for (int i = 0; i < m; i += 1) { const V p = ADD(O, ADD(MUL(DS, ALL((float)((i - 1) * skip))), MUL(DT, ALL((float)((j - 1) * skip))))); const double e[3] = { (X_(p) * per + mid[0]) / cell, (Y_(p) * per + mid[1]) / cell, (Z_(p) * per + mid[2]) / cell }; node[j * m + i] = wasm_f32x4_replace_lane(MUL(smooth3(tile, nx, ny, nz, e), G), 3, 0); }
    float w[8][4]; for (int q = 0; q < skip; q += 1) { const float t = (float)q / skip; w[q][0] = -t * (t - 1) * (t - 2) / 6; w[q][1] = (t + 1) * (t - 1) * (t - 2) / 2; w[q][2] = -(t + 1) * t * (t - 2) / 2; w[q][3] = (t + 1) * t * (t - 1) / 6; }
    for (int j = 0; j < SIDE; j += 1) { V row[36]; const float *v = w[j % skip]; const V *n = node + (j / skip) * m; for (int i = 0; i < m; i += 1) row[i] = ADD(ADD(MUL(n[i], ALL(v[0])), MUL(n[i + m], ALL(v[1]))), ADD(MUL(n[i + 2 * m], ALL(v[2])), MUL(n[i + 3 * m], ALL(v[3]))));
      for (int i = 0; i < SIDE; i += 1) { const float *u = w[i % skip]; const V *r = row + i / skip; float *g = go + (j * SIDE + i) * 4; PUT(g, ADD(GET(g), ADD(ADD(MUL(r[0], ALL(u[0])), MUL(r[1], ALL(u[1]))), ADD(MUL(r[2], ALL(u[2])), MUL(r[3], ALL(u[3])))))); } }
  }
}
/** The first half of a step: every dot goes on, and what pushes it there: the coarse web's hill (`p`; outside it the one round that, `p2`). And what meets the coarse web's own flow (`flow`: x, y, z, how much; 0: none) is slowed. `hill`, `runs`: from the web's own lengths to the cloth's.
 * Both are far smoother than the cloth: they are read at every fourth dot of a block and its last, and drawn straight between. */
OUT void coarse(float *at, float *go, float *push, int blocks, float on, const Box *m, const float *p, const Box *m2, const float *p2, const float *flow, float hill, float runs, const float *hold, float from, float full, float cools) {
  const V b = wasm_f32x4_make(on, on, on, 0), HILL = ALL(hill); const float per = 63.0f / (full - from); V A[81], F[81];
  for (int k = 0; k < blocks; k += 1, at += BLOCK * 4, go += BLOCK * 4, push += BLOCK * 4) {
    for (int i = 0; i < BLOCK * 4; i += 4) { const V P = ADD(GET(at + i), MUL(b, GET(go + i))); PUT(at + i, wasm_f32x4_replace_lane(P, 3, W_(P) * cools)); }
    int thick = 0; for (int j = 0; j < 9; j += 1) for (int i = 0; i < 9; i += 1) { const V P = GET(at + ((j < 8 ? j * 4 : SIDE - 1) * SIDE + (i < 8 ? i * 4 : SIDE - 1)) * 4); V a = ALL(0), f = a; if (!downhill(m, p, P, &a)) downhill(m2, p2, P, &a); else if (flow) { int c[8]; float w[8]; if (about((const Mesh *)m, P, c, w)) { f = read8(flow, c, w); const float q = W_(f); f = q > 0.05f ? wasm_f32x4_replace_lane(MUL(f, ALL(runs / q)), 3, q) : ALL(0); } } A[j * 9 + i] = MUL(a, HILL); F[j * 9 + i] = f; thick |= W_(f) > from; }
    for (int j = 0; j < SIDE; j += 1) { const int j0 = j / 4; const V v = ALL(j0 < 7 ? (j & 3) * 0.25f : (j - 28) / 3.0f); V ra[9], rf[9]; for (int i = 0; i < 9; i += 1) { ra[i] = MIX(A[j0 * 9 + i], A[j0 * 9 + 9 + i], v); rf[i] = MIX(F[j0 * 9 + i], F[j0 * 9 + 9 + i], v); }
      for (int i = 0; i < SIDE; i += 1) { const int i0 = i / 4, o = (j * SIDE + i) * 4; const V u = ALL(i0 < 7 ? (i & 3) * 0.25f : (i - 28) / 3.0f); PUT(push + o, MIX(ra[i0], ra[i0 + 1], u)); if (!thick) continue;
        const V f = MIX(rf[i0], rf[i0 + 1], u); const float q = W_(f); if (q <= from) continue; const float t = (q - from) * per, h = hold[t < 63 ? (int)t : 63]; const V old = GET(go + o), mean = f, d = wasm_f32x4_replace_lane(SUB(old, mean), 3, 0); PUT(go + o, wasm_f32x4_replace_lane(ADD(mean, MUL(d, ALL(h))), 3, W_(old))); at[o + 3] += total(MUL(d, d)) * (1 - h * h); } }
  }
}
/** How a strip (`list`: its blocks) lies in its own plane: least and most both ways, but for a few in a thousand; every thirty-first dot is looked at. */
OUT void spans(const float *at, const int *list, int blocks, const float *es, const float *et, float part, float *out) {
  const V S = GET(es), T = GET(et); float lo[2] = { 1e30f, 1e30f }, hi[2] = { -1e30f, -1e30f }; static int count[2][1024]; __builtin_memset(count, 0, sizeof count); int many = 0;
  for (int pass = 0; pass < 2; pass += 1) for (int k = 0; k < blocks; k += 1) for (int i = (k * 7) % 31; i < BLOCK; i += 31) { const V p = wasm_f32x4_replace_lane(GET(at + (list[k] * BLOCK + i) * 4), 3, 0); const float u[2] = { total(MUL(p, S)), total(MUL(p, T)) }; for (int c = 0; c < 2; c += 1) { if (!pass) { if (u[c] < lo[c]) lo[c] = u[c]; if (u[c] > hi[c]) hi[c] = u[c]; } else { const int q = (int)((u[c] - lo[c]) / (hi[c] - lo[c] + 1e-9f) * 1023.99f); count[c][q & 1023] += 1; } } many += !pass; }
  for (int c = 0; c < 2; c += 1) { const int few = (int)(part * many); const float one = (hi[c] - lo[c]) / 1024; int k = 0, s = 0; while (k < 1023 && s + count[c][k] <= few) s += count[c][k++]; out[c * 2] = lo[c] + k * one; k = 1023; s = 0; while (k > 0 && s + count[c][k] <= few) s += count[c][k--]; out[c * 2 + 1] = lo[c] + (k + 1) * one; }
}
/** A strip of a cloth laid into its mesh: `m` how much, `f` (four a square) its flow and its height times that. `w`: the strip's share of each row of the cloth, `b`: which block lies where. */
OUT void strip(const float *at0, const float *go0, const int *list, int blocks, const int *b, const float *w, const float *es, const float *et, const float *en, float os, float ot, float by, int nx, int ny, float mass, float *m, float *f) {
  __builtin_memset(m, 0, (u32)nx * ny * 4); __builtin_memset(f, 0, (u32)nx * ny * 16); const V S = GET(es), T = GET(et), N = GET(en);
  for (int k = 0; k < blocks; k += 1) { const float *at = at0 + list[k] * BLOCK * 4, *go = go0 + list[k] * BLOCK * 4; const float *own = w + b[list[k] * 2 + 1] * SIDE; for (int j = 0; j < SIDE; j += 1, at += SIDE * 4, go += SIDE * 4) { const float share = own[j] * mass; if (share == 0) continue; for (int i = 0; i < SIDE * 4; i += 4) {
    const V p = wasm_f32x4_replace_lane(GET(at + i), 3, 0), v = GET(go + i); const float u = (total(MUL(p, S)) - os) * by - 0.5f, t = (total(MUL(p, T)) - ot) * by - 0.5f; const float fu = __builtin_floorf(u), ft = __builtin_floorf(t); const int a = (int)fu, c = (int)ft; if ((u32)a >= (u32)(nx - 1) || (u32)c >= (u32)(ny - 1)) continue;
    const float x = u - fu, y = t - ft, q = share * W_(v), k1 = q * y, k0 = q - k1, w1 = k0 * x, w0 = k0 - w1, w3 = k1 * x, w2 = k1 - w3; const V it = wasm_f32x4_replace_lane(v, 3, total(MUL(p, N))); float *h = m + c * nx + a, *g = f + (c * nx + a) * 4;
    h[0] += w0; h[1] += w1; h[nx] += w2; h[nx + 1] += w3; PUT(g, ADD(GET(g), MUL(it, ALL(w0)))); PUT(g + 4, ADD(GET(g + 4), MUL(it, ALL(w1)))); g += nx * 4; PUT(g, ADD(GET(g), MUL(it, ALL(w2)))); PUT(g + 4, ADD(GET(g + 4), MUL(it, ALL(w3))));
  } } }
}
/** What lies thicker than `most` pulls by its logarithm, and all of it into `re`. */
OUT void eased(const float *m, float *re, float *im, int n, float most) {
  for (int i = 0; i < n; i += 4) { V v = GET(m + i); if (most > 0) { const V M = ALL(most), over = wasm_f32x4_gt(v, M); if (wasm_v128_any_true(over)) { float q[4]; PUT(q, v); for (int k = 0; k < 4; k += 1) if (q[k] > most) { union { float f; int i; } b = { q[k] / most }; union { int i; float f; } c = { (b.i & 0x7fffff) | 0x3f800000 }; const float z = (c.f - 1) / (c.f + 1), z2 = z * z; q[k] = most * (1 + (float)((b.i >> 23) - 127) * 0.69314718f + 2 * z * (1 + z2 * (0.33333333f + z2 * (0.2f + z2 * 0.14285714f)))); } v = GET(q); } } PUT(re + i, v); PUT(im + i, ALL(0)); }
}
/** The strip's own pull from its waves, both ways at once: along in `re`, across in `im` (as one number and its other half). Without what the coarse web already gives (`ax`, `ay`: that, a product). */
OUT void weighs(float *re, float *im, int nx, int ny, const float *kx, const float *ky, const float *ax, const float *ay, float by) {
  for (int y = 0, i = 0; y < ny; y += 1) { const V Y = ALL(ky[y]), A = ALL(ay[y]), one = ALL(1), B = ALL(by); for (int x = 0; x < nx; x += 4, i += 4) {
    const V X = GET(kx + x), k2 = wasm_f32x4_max(ADD(MUL(X, X), MUL(Y, Y)), ALL(1e-20f)), g = MUL(B, wasm_f32x4_div(SUB(one, MUL(A, GET(ax + x))), k2)), r = GET(re + i), m = GET(im + i), a = MUL(g, X), b = MUL(g, Y);
    /* (i kx h) + i (i ky h) = h (i kx - ky) */ PUT(re + i, SUB(SUB(ALL(0), MUL(m, a)), MUL(r, b))); PUT(im + i, SUB(MUL(r, a), MUL(m, b))); } }
  re[0] = im[0] = 0;
}
/** What a strip's mesh does to its dots: the push into `push`, and what meets is slowed; each by the square of the strip's share. `near`, `most`: how it draws together in height as well. */
OUT void told(const float *at0, const float *go0, float *push0, float *slow0, const int *list, int blocks, const int *b, const float *w, const float *es, const float *et, const float *en, float os, float ot, float by, int nx, int ny, const float *m, const float *f, const float *pa, const float *pb, const float *hold, float from, float full, float near, float most) {
  const V S = GET(es), T = GET(et), N = GET(en); const float per = 63.0f / (full - from), in2 = 1 / (near * near);
  for (int k0 = 0; k0 < blocks; k0 += 1) { const int o0 = list[k0] * BLOCK * 4; const float *at = at0 + o0, *go = go0 + o0, *own = w + b[list[k0] * 2 + 1] * SIDE; float *push = push0 + o0, *slow = slow0 + o0; for (int j = 0; j < SIDE; j += 1, at += SIDE * 4, go += SIDE * 4, push += SIDE * 4, slow += SIDE * 4) { const float s = own[j], s2 = s * s; if (s == 0) continue; for (int i = 0; i < SIDE * 4; i += 4) {
    const V P = wasm_f32x4_replace_lane(GET(at + i), 3, 0); const float u = (total(MUL(P, S)) - os) * by - 0.5f, t = (total(MUL(P, T)) - ot) * by - 0.5f; const float fu = __builtin_floorf(u), ft = __builtin_floorf(t); const int a = (int)fu, c = (int)ft; if ((u32)a >= (u32)(nx - 1) || (u32)c >= (u32)(ny - 1)) continue;
    const float x = u - fu, y = t - ft; const int o = c * nx + a; const float w3 = x * y, w1 = x - w3, w2 = y - w3, w0 = 1 - x - w2;
    #define FOUR_(q) (w0 * (q)[o] + w1 * (q)[o + 1] + w2 * (q)[o + nx] + w3 * (q)[o + nx + 1])
    V A = ADD(MUL(S, ALL(s * FOUR_(pa))), MUL(T, ALL(s * FOUR_(pb)))); const float k = FOUR_(m);
    if (k > 1.2f) { const float *g = f + o * 4; const V F = MUL(ADD(ADD(MUL(GET(g), ALL(w0)), MUL(GET(g + 4), ALL(w1))), ADD(MUL(GET(g + nx * 4), ALL(w2)), MUL(GET(g + nx * 4 + 4), ALL(w3)))), ALL(1 / k)); const float z = total(MUL(P, N)) - W_(F), z2 = z * z * in2;
      if (z2 < 20) { const float e = (k - 1) / 3; A = ADD(A, MUL(N, ALL(-s2 * z * two_e(-z2) * (e < most ? e : most)))); }
      if (k > from) { const float q = (k - from) * per, h = hold[q < 63 ? (int)q : 63]; const V d = wasm_f32x4_replace_lane(SUB(GET(go + i), F), 3, 0); PUT(slow + i, ADD(GET(slow + i), wasm_f32x4_replace_lane(MUL(d, ALL(-s2 * (1 - h))), 3, s2 * total(MUL(d, d)) * (1 - h * h)))); } }
    PUT(push + i, ADD(GET(push + i), A));
  } } }
}
/** The second half of a step. */
OUT void moved(float *at, float *go, float *push, float *slow, int n, float keep, float by, float on) {
  for (int i = 0; i < n * 4; i += 4) { const V v = GET(go + i), s = GET(slow + i), k = wasm_f32x4_make(keep, keep, keep, 1), v1 = ADD(MUL(ADD(v, wasm_f32x4_replace_lane(s, 3, 0)), k), MUL(wasm_f32x4_replace_lane(GET(push + i), 3, 0), ALL(by))); PUT(go + i, v1); PUT(at + i, ADD(GET(at + i), wasm_f32x4_replace_lane(MUL(v1, ALL(on)), 3, W_(s)))); PUT(slow + i, ALL(0)); }
}
