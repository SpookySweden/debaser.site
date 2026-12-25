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
/** HOW ROUND what lies thick is at a place: 1 a knot, that has a middle; 0 a rope or a wall, that has a way along. By how its thickness curves each way: their product against their sum. `s`: how far off it is looked at. */
static inline float lies_(const Mesh *m, const float *flow, V p) { int c[8]; float w[8]; if (!about(m, p, c, w)) return 0; const V f = read8(flow, c, w); return W_(f); }
static float roundish(const Mesh *m, const float *flow, V p, float s) {
  const V X = wasm_f32x4_make(s, 0, 0, 0), Y = wasm_f32x4_make(0, s, 0, 0), Z = wasm_f32x4_make(0, 0, s, 0); const float o = 2 * lies_(m, flow, p);
  #define BOTH_(D) (lies_(m, flow, ADD(p, D)) + lies_(m, flow, SUB(p, D)))
  const float xx = o - BOTH_(X), yy = o - BOTH_(Y), zz = o - BOTH_(Z), xy = (BOTH_(SUB(X, Y)) - BOTH_(ADD(X, Y))) * 0.25f, xz = (BOTH_(SUB(X, Z)) - BOTH_(ADD(X, Z))) * 0.25f, yz = (BOTH_(SUB(Y, Z)) - BOTH_(ADD(Y, Z))) * 0.25f;
  const float sum = xx + yy + zz, pairs = xx * yy + xx * zz + yy * zz - xy * xy - xz * xz - yz * yz, all = xx * (yy * zz - yz * yz) - xy * (xy * zz - yz * xz) + xz * (xy * yz - yy * xz); if (sum <= 0 || pairs <= 0 || all <= 0) return 0;
  const float q = 27 * all / (sum * sum * sum); return q > 1 ? 1 : q;
}
/** The first half of a step: every dot goes on, and what pushes it there: the coarse web's hill (`p`; outside it the one round that, `p2`). And what meets the coarse web's own flow (`flow`: x, y, z, how much; 0: none) is slowed, by `hold`, and as far as it lies round there (thicker than `thick1`), by `rest`. `hill`, `runs`: from the web's own lengths to the cloth's.
 * Both are far smoother than the cloth: they are read at every fourth dot of a block and its last, and drawn straight between. */
OUT void coarse(float *at, float *go, float *push, int blocks, float on, const Box *m, const float *p, const Box *m2, const float *p2, const float *flow, float hill, float runs, const float *hold, const float *rest, float thick1, float from, float full, float cools) {
  const V b = wasm_f32x4_make(on, on, on, 0), HILL = ALL(hill); const float per = 63.0f / (full - from), off = 1.5f / m->by; V A[81], F[81]; float K[81];
  for (int k = 0; k < blocks; k += 1, at += BLOCK * 4, go += BLOCK * 4, push += BLOCK * 4) {
    for (int i = 0; i < BLOCK * 4; i += 4) { const V P = ADD(GET(at + i), MUL(b, GET(go + i))); PUT(at + i, wasm_f32x4_replace_lane(P, 3, W_(P) * cools)); }
    int thick = 0, knot = 0; for (int j = 0; j < 9; j += 1) for (int i = 0; i < 9; i += 1) { const V P = GET(at + ((j < 8 ? j * 4 : SIDE - 1) * SIDE + (i < 8 ? i * 4 : SIDE - 1)) * 4); V a = ALL(0), f = a; if (!downhill(m, p, P, &a)) downhill(m2, p2, P, &a); else if (flow) { int c[8]; float w[8]; if (about((const Mesh *)m, P, c, w)) { f = read8(flow, c, w); const float q = W_(f); f = q > 0.05f ? wasm_f32x4_replace_lane(MUL(f, ALL(runs / q)), 3, q) : ALL(0); } } A[j * 9 + i] = MUL(a, HILL); F[j * 9 + i] = f; thick |= W_(f) > from; const float k1 = rest && W_(f) > thick1 ? roundish((const Mesh *)m, flow, P, off) : 0; K[j * 9 + i] = k1; knot |= k1 > 0; }
    for (int j = 0; j < SIDE; j += 1) { const int j0 = j / 4; const V v = ALL(j0 < 7 ? (j & 3) * 0.25f : (j - 28) / 3.0f); V ra[9], rf[9]; for (int i = 0; i < 9; i += 1) { ra[i] = MIX(A[j0 * 9 + i], A[j0 * 9 + 9 + i], v); rf[i] = MIX(F[j0 * 9 + i], F[j0 * 9 + 9 + i], v); }
      for (int i = 0; i < SIDE; i += 1) { const int i0 = i / 4, o = (j * SIDE + i) * 4; const V u = ALL(i0 < 7 ? (i & 3) * 0.25f : (i - 28) / 3.0f); PUT(push + o, MIX(ra[i0], ra[i0 + 1], u)); if (!thick) continue;
        const V f = MIX(rf[i0], rf[i0 + 1], u); const float q = W_(f); if (q <= from) continue; const float t = (q - from) * per, h0 = hold[t < 63 ? (int)t : 63]; float h = h0; if (knot) { const float *k0 = K + j0 * 9 + i0, a1 = X_(u), b1 = X_(v), k1 = (k0[0] * (1 - a1) + k0[1] * a1) * (1 - b1) + (k0[9] * (1 - a1) + k0[10] * a1) * b1; h = h0 + (rest[t < 63 ? (int)t : 63] - h0) * k1; } const V old = GET(go + o), mean = f, d = wasm_f32x4_replace_lane(SUB(old, mean), 3, 0); PUT(go + o, wasm_f32x4_replace_lane(ADD(mean, MUL(d, ALL(h))), 3, W_(old))); at[o + 3] += total(MUL(d, d)) * (1 - h * h); } }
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

/* ---- LAID DOWN: a cloth becomes PARTS once, and every picture only throws those. A part: five whole numbers (x, y, z over `reach`, its heat and its matter by their logarithm, 1024 to a doubling from -40). */
typedef unsigned short u16;
static inline float lb_(float v) { union { float f; int i; } a = { v }; union { int i; float f; } c = { (a.i & 0x7fffff) | 0x3f800000 }; return (float)((a.i >> 23) - 127) + (c.f - 1) * (1.33718944f + 0.33718944f * (1 - c.f)); }
static inline u16 whole(float v) { return v <= 0 ? 0 : v >= 65535 ? 65535 : (u16)(v + 0.5f); }
/** All dots of a cloth into a loose mesh: their matter in `m`'s fourth, that times their speed in its first three. `each`: what a dot of weight 1 is worth there. */
OUT void loose(const Mesh *box, const float *at, const float *go, int n, float each, float *m) { int c[8]; float w[8]; for (int i = 0; i < n * 4; i += 4) if (X_(GET(at + i)) < 1e8f && about(box, GET(at + i), c, w)) { const V v = GET(go + i), it = MUL(wasm_f32x4_replace_lane(v, 3, 1), ALL(each * W_(v))); for (int q = 0; q < 8; q += 1) { float *o = m + c[q] * 4; PUT(o, ADD(GET(o), MUL(it, ALL(w[q])))); } } }
/** A cloth's parts. `next`: for each block the one after it along, the one across, the one after both (-1: none). Every piece between four dots is laid whole, a part to a cell (`cells` to a picture's width); where parts lie far closer than one can see (more than `per` to a cell of what lies there: `m`, looked through `deep` of its squares) only so many stay, each worth as much more: what is left over goes on to the next along the thread, so none is lost and no thread gets grain.
 * `boxes` a way: which box each part falls in goes to `where`. Hands how many. */
OUT int parted(const float *at0, const float *go0, const int *next, int blocks, float each, const Mesh *box, const float *m, float deep, float cells, float per, float reach, int boxes, u16 *out, u16 *where, int room) {
  int many = 0, c[8]; float w[8]; const float to = 65536 / (2 * reach); 
  for (int k = 0; k < blocks; k += 1) {
    const float *at[4] = { at0 + k * BLOCK * 4, next[k * 3] < 0 ? 0 : at0 + next[k * 3] * BLOCK * 4, next[k * 3 + 1] < 0 ? 0 : at0 + next[k * 3 + 1] * BLOCK * 4, next[k * 3 + 2] < 0 ? 0 : at0 + next[k * 3 + 2] * BLOCK * 4 }, *go = go0 + k * BLOCK * 4;
    for (int j = 0; j < SIDE; j += 1) { float left = 0.5f; const int J = j == SIDE - 1; for (int i = 0; i < SIDE; i += 1) { const int I = i == SIDE - 1; const float *q1 = at[I], *q2 = at[J * 2], *q3 = at[I + J * 2]; if (!q1 || !q2 || !q3) continue;
      const V a = GET(at[0] + (j * SIDE + i) * 4), b = GET(q1 + (j * SIDE + ((i + 1) & 31)) * 4), d = GET(q2 + (((j + 1) & 31) * SIDE + i) * 4), e = GET(q3 + (((j + 1) & 31) * SIDE + ((i + 1) & 31)) * 4), v = GET(go + (j * SIDE + i) * 4);
      if (X_(a) * X_(a) + Y_(a) * Y_(a) + Z_(a) * Z_(a) > reach * reach) continue; float heat = W_(a), lies = 0; if (about(box, a, c, w)) { const V f = read8(m, c, w); lies = W_(f) * deep; if (lies > 0) { const V o = wasm_f32x4_replace_lane(SUB(v, MUL(f, ALL(deep / lies))), 3, 0); heat += total(MUL(o, o)); } }
      const V s = wasm_f32x4_replace_lane(SUB(b, a), 3, 0), s1 = wasm_f32x4_replace_lane(SUB(e, d), 3, 0), t = wasm_f32x4_replace_lane(SUB(d, a), 3, 0), t1 = wasm_f32x4_replace_lane(SUB(e, b), 3, 0); float l = total(MUL(s, s)), l1 = total(MUL(s1, s1)), h = total(MUL(t, t)), h1 = total(MUL(t1, t1)); if (l1 > l) l = l1; if (h1 > h) h = h1;
      int nu = (int)(__builtin_sqrtf(l) * cells * 1.3f) + 1, nv = (int)(__builtin_sqrtf(h) * cells * 1.3f) + 1; if (nu > 200) nu = 200; if (nv > 200) nv = 200; const float whole1 = each * W_(v), part = whole1 / (nu * nv), least = lies / (cells * cells * per); const u16 hot = whole((lb_(heat + 1e-12f) + 40) * 1024);
      if (part >= least) { const u16 much = whole((lb_(part) + 40) * 1024); for (int y = 0; y < nv; y += 1) { const V T = ALL((y + 0.5f) / nv), p = MID(a, d, T), q = MID(b, e, T); for (int x = 0; x < nu && many < room; x += 1) { const V P = MUL(ADD(MID(p, q, ALL((x + 0.5f) / nu)), ALL(reach)), ALL(to)); u16 *u = out + 5 * many; u[0] = whole(X_(P)); u[1] = whole(Y_(P)); u[2] = whole(Z_(P)); u[3] = hot; u[4] = much; where[many++] = (u16)(((u[2] * boxes >> 16) * boxes + (u[1] * boxes >> 16)) * boxes + (u[0] * boxes >> 16)); } } }
      else { left += whole1 / least; const u16 much = whole((lb_(least) + 40) * 1024); const int stay = (int)left; left -= stay; for (int x = 0; x < stay && many < room; x += 1) { const u32 r = (u32)(many * 2654435761u); const V P = MUL(ADD(MID(MID(a, b, ALL((x + 0.5f) / stay)), MID(d, e, ALL((x + 0.5f) / stay)), ALL(unit(r * 0x85ebca6bu))), ALL(reach)), ALL(to)); u16 *u = out + 5 * many; u[0] = whole(X_(P)); u[1] = whole(Y_(P)); u[2] = whole(Z_(P)); u[3] = hot; u[4] = much; where[many++] = (u16)(((u[2] * boxes >> 16) * boxes + (u[1] * boxes >> 16)) * boxes + (u[0] * boxes >> 16)); } } } }
  }
  return many;
}
/** Parts put in order by their boxes: `first` (one more than there are boxes) where each begins. `out`: five rows of `n` (made up to four), one behind another: x, y, z, heat, matter. */
OUT void inboxes(const u16 *in, const u16 *where, int n, int boxes3, int *first, u16 *out) { const int R = (n + 7) & ~3; for (int i = 0; i <= boxes3; i += 1) first[i] = 0; for (int i = 0; i < n; i += 1) first[where[i] + 1] += 1; for (int i = 0; i < boxes3; i += 1) first[i + 1] += first[i]; for (int i = 0; i < n; i += 1) { const u16 *a = in + i * 5; const int o = first[where[i]]++; for (int c = 0; c < 5; c += 1) out[c * R + o] = a[c]; } for (int i = boxes3; i > 0; i -= 1) first[i] = first[i - 1]; first[0] = 0; }
static float power[4096]; static int powers = 0;
/** One cloth's parts thrown onto a picture, four at once. `e`: across 4, down 4, ahead 4 (the fourth: what is added), how far the eye stands, half the width and height in cells, cells to a picture width, half the layer in full light (it dies away over as much again), the cloth's share, and the ball it is seen in: above 0 it thins away over its last fifth, below 0 only what that leaves out is seen, 0 all of it. ADDED to `lit`, four numbers a cell (matter, heat times matter, and two for galaxies: `shining`), and to `far` how deep in the layer (0 near, 1 far) times matter; both with one cell more for what falls beside the picture. Hands how many were thrown.
 * Within one box how much nearer things look is taken as changing evenly: at most a twelfth of a cell off, and no part divides. */
OUT int thrown(const u16 *in, int n, const int *first, int boxes, float reach, const float *e, int w, int h, float *lit, float *far) {
  if (!powers) { for (int i = 0; i < 4096; i += 1) power[i] = two_e((i / 64.0f - 40) * 0.69314718f); powers = 1; }
  const int R = (n + 7) & ~3; const u16 *X = in, *Y = in + R, *Z = in + 2 * R, *H = in + 3 * R, *G = in + 4 * R; const float s = 2 * reach / 65536, FAR = e[12], hw = e[13], hh = e[14], wide = e[15], in1 = 1 / e[16], gain = e[17] * wide * wide, bw = 2 * reach / boxes, br = bw * 0.8660254f; int all = 0;
  const float a3 = e[3] - reach * (e[0] + e[1] + e[2]), b3 = e[7] - reach * (e[4] + e[5] + e[6]), c3 = e[11] - reach * (e[8] + e[9] + e[10]);
  #define ROW_(o) const V A##o = ALL(e[o] * s), B##o = ALL(e[4 + o] * s), C##o = ALL(e[8 + o] * s);
  ROW_(0) ROW_(1) ROW_(2)
  const float ball = __builtin_fabsf(e[18]) / s, bb = 1 / (0.36f * ball * ball + 1e-9f); const int cut = e[18] > 0 ? 1 : e[18] < 0 ? -1 : 0; const V MIDDLE = ALL(32768), BALL2 = ALL(ball * ball), BB = ALL(bb), DEEP = ALL(0.25f * in1), HALF = ALL(0.5f), THREE = ALL(3); const V TWO = ALL(2), ONE = ALL(1), NONE = ALL(0), IN = ALL(in1); const v128_t W = wasm_i32x4_splat(w), HH = wasm_i32x4_splat(h), OUTSIDE = wasm_i32x4_splat(w * h);
  for (int k = 0, bz = 0; bz < boxes; bz += 1) for (int by = 0; by < boxes; by += 1) for (int bx = 0; bx < boxes; bx += 1, k += 1) { const int from = first[k], to = first[k + 1]; if (from == to) continue;
    const float mx = (bx + 0.5f) * bw, my = (by + 0.5f) * bw, mz = (bz + 0.5f) * bw, x = a3 + mx * e[0] + my * e[1] + mz * e[2], y = b3 + mx * e[4] + my * e[5] + mz * e[6], z = c3 + mx * e[8] + my * e[9] + mz * e[10], az = __builtin_fabsf(z); if (az - br >= 2 * e[16] || z + FAR < 0.1f) continue; const float ed = (z + br + FAR) / FAR; if (__builtin_fabsf(x) - br > hw / wide * ed || __builtin_fabsf(y) - br > hh / wide * ed) continue;
    all += to - from; const float f0 = FAR / (z + FAR), f1 = -f0 / (z + FAR); const V F0 = ALL(f0 - f1 * z), F1 = ALL(f1), A3 = ALL(a3), B3 = ALL(b3), C3 = ALL(c3), WIDE = ALL(wide), HW = ALL(hw), HV = ALL(hh), GAIN = ALL(gain); const int full = az + br <= e[16];
    for (int i = from; i < to; i += 4) {
      const V p = wasm_f32x4_convert_i32x4(wasm_u32x4_load16x4(X + i)), q = wasm_f32x4_convert_i32x4(wasm_u32x4_load16x4(Y + i)), r = wasm_f32x4_convert_i32x4(wasm_u32x4_load16x4(Z + i)), D = ADD(ADD(C3, MUL(p, C0)), ADD(MUL(q, C1), MUL(r, C2))), f = ADD(F0, MUL(D, F1)), m = MUL(f, WIDE);
      const v128_t a = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor(ADD(MUL(ADD(ADD(A3, MUL(p, A0)), ADD(MUL(q, A1), MUL(r, A2))), m), HW))), b = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor(ADD(MUL(ADD(ADD(B3, MUL(p, B0)), ADD(MUL(q, B1), MUL(r, B2))), m), HV)));
      const v128_t in4 = wasm_v128_and(wasm_u32x4_lt(a, W), wasm_u32x4_lt(b, HH)), at = wasm_v128_bitselect(wasm_i32x4_add(wasm_i32x4_mul(b, W), a), OUTSIDE, in4); V l = MUL(MUL(f, f), GAIN); if (!full) l = MUL(l, wasm_f32x4_pmax(NONE, wasm_f32x4_pmin(ONE, SUB(TWO, MUL(wasm_f32x4_abs(D), IN)))));
      if (cut) { const V x1 = SUB(p, MIDDLE), y1 = SUB(q, MIDDLE), z1 = SUB(r, MIDDLE); V t = wasm_f32x4_pmax(NONE, wasm_f32x4_pmin(ONE, MUL(SUB(BALL2, ADD(ADD(MUL(x1, x1), MUL(y1, y1)), MUL(z1, z1))), BB))); t = MUL(MUL(t, t), SUB(THREE, ADD(t, t))); l = MUL(l, cut > 0 ? t : SUB(ONE, t)); }
      const V deep = ADD(MUL(D, DEEP), HALF);
      #define PART_(j) if (i + j < to) { const int c = wasm_i32x4_extract_lane(at, j); float *o = lit + 4 * c; const float g = power[G[i + j] >> 4] * wasm_f32x4_extract_lane(l, j); wasm_v128_store64_lane(o, ADD(wasm_v128_load64_zero(o), MUL(ALL(g), wasm_f32x4_make(1, power[H[i + j] >> 4], 0, 0))), 0); far[c] += g * wasm_f32x4_extract_lane(deep, j); }
      PART_(0) PART_(1) PART_(2) PART_(3)
    } }
  return all;
}
/** A cloth's galaxies, dealt by weight, each by where on the even beginning it stands (`name`: the cloth's own number): the same ones for everybody, from every side and at every depth that has the same lattice. `rate`: to a dot of weight 1. Five numbers each: x, y, z, luck, dice. */
OUT int dealt(const float *at0, const float *go, const int *b, const int *next, int blocks, int name, float rate, float reach, float *out, int room) {
  int many = 0; for (int k = 0; k < blocks; k += 1) for (int j = 0; j < SIDE; j += 1) for (int i = 0; i < SIDE; i += 1) {
    const int I = i == SIDE - 1, J = j == SIDE - 1, n1 = next[k * 3], n2 = next[k * 3 + 1], n3 = next[k * 3 + 2]; const int o = (j * SIDE + i) * 4; const float want = rate * go[k * BLOCK * 4 + o + 3]; const u32 id = (u32)((b[k * 2] * SIDE + i) * 73856093) ^ (u32)((b[k * 2 + 1] * SIDE + j) * 19349663) ^ (u32)(name * 83492791); int num = (int)want; if (unit(dice(id, 71)) < want - num) num += 1; if (num == 0 || (I && n1 < 0) || (J && n2 < 0) || (I && J && n3 < 0)) continue;
    const V a = GET(at0 + k * BLOCK * 4 + o), c = GET(at0 + ((I ? n1 : k) * BLOCK + j * SIDE + ((i + 1) & 31)) * 4), d = GET(at0 + ((J ? n2 : k) * BLOCK + ((j + 1) & 31) * SIDE + i) * 4), e = GET(at0 + ((I ? (J ? n3 : n1) : (J ? n2 : k)) * BLOCK + ((j + 1) & 31) * SIDE + ((i + 1) & 31)) * 4); if (total(MUL(wasm_f32x4_replace_lane(a, 3, 0), a)) > reach * reach) continue;
    for (int q = 0; q < num && many < room; q += 1) { const V u = ALL(unit(dice(id, q * 4))), v = ALL(unit(dice(id, q * 4 + 1))); float *p = out + 5 * many++; PUT(p, MID(MID(a, c, u), MID(d, e, u), v)); p[3] = unit(dice(id, q * 4 + 2)); p[4] = unit(dice(id, q * 4 + 3)); } }
  return many;
}
/** They shine: `bright`: how much, by depth; the rest as `thrown`. */
OUT void shining(const float *in, int n, const float *e, float bright, int w, int h, float *lit) {
  const float FAR = e[12], R2 = e[18] * e[18]; for (int i = 0; i < n; i += 1, in += 5) { const float x = in[0], y = in[1], z = in[2], D = e[8] * x + e[9] * y + e[10] * z + e[11]; float t = 2 - __builtin_fabsf(D) / e[16]; if (t <= 0 || D + FAR < 0.1f) continue; if (t > 1) t = 1; const float f = FAR / (D + FAR) * e[15], u = (e[0] * x + e[1] * y + e[2] * z + e[3]) * f + e[13], v = (e[4] * x + e[5] * y + e[6] * z + e[7]) * f + e[14]; if (!(u >= 0 && v >= 0 && u < w && v < h)) continue;
    float m = 1; if (e[18] != 0) { m = (R2 - x * x - y * y - z * z) / (0.36f * R2); m = m < 0 ? 0 : m > 1 ? 1 : m; m = m * m * (3 - 2 * m); if (e[18] < 0) m = 1 - m; } const float l = shone(in[3], bright * t * m); float *o = lit + ((int)v * w + (int)u) * 4; o[2] += l; o[3] += l * in[4]; }
}
