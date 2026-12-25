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
/** Dots set out evenly: `q0` where the first one began, `ds`, `dt` from one to the next; `weight` (one a row, how much a dot there stands for) goes along in `go`'s fourth. */
OUT void even(const float *q0, const float *ds, const float *dt, int ns, int nt, const float *weight, float *at, float *go) {
  for (int j = 0, o = 0; j < nt; j += 1) for (int i = 0; i < ns; i += 1, o += 4) { for (int c = 0; c < 3; c += 1) { at[o + c] = q0[c] + (float)i * ds[c] + (float)j * dt[c]; go[o + c] = 0; } at[o + 3] = 0; go[o + 3] = weight[j]; }
}
/** What a tile of ripples (its slope, four numbers a square, goes round) pushes each dot. `mid`: the place, in the tile's own lengths; `per`: its lengths to one of ours. */
OUT void rippled(const float *tile, int nx, int ny, int nz, float cell, const double *mid, double per, const float *at, float *go, int n, float gain) {
  for (int i = 0; i < n * 4; i += 4) {
    double e[3]; int k[3]; float t[3]; for (int c = 0; c < 3; c += 1) { e[c] = (at[i + c] * per + mid[c]) / cell; const double f = __builtin_floor(e[c]); k[c] = (int)f - 1; t[c] = (float)(e[c] - f); }
    V w[4]; spline(wasm_f32x4_make(t[0], t[1], t[2], 0), w, w + 1, w + 2, w + 3); V sum = ALL(0);
    for (int c = 0; c < 4; c += 1) { const int zz = ((k[2] + c) & (nz - 1)) * ny; for (int b = 0; b < 4; b += 1) { const float *row = tile + (zz + ((k[1] + b) & (ny - 1))) * nx * 4; V s = ALL(0); for (int a = 0; a < 4; a += 1) s = ADD(s, MUL(GET(row + ((k[0] + a) & (nx - 1)) * 4), wasm_i32x4_shuffle(w[a], w[a], 0, 0, 0, 0))); sum = ADD(sum, MUL(s, ALL(Y_(w[b]) * Z_(w[c])))); } }
    PUT(go + i, ADD(GET(go + i), wasm_f32x4_replace_lane(MUL(sum, ALL(gain)), 3, 0)));
  }
}
/** The first half of a step: every dot goes on, and what pushes it there: the coarse web's hill (`p`; outside it the one round that, `p2`). And what meets the coarse web's own flow (`flow`: x, y, z, how much; 0: none) is slowed. */
OUT void coarse(float *at, float *go, float *push, int n, float on, const Box *m, const float *p, const Box *m2, const float *p2, const float *flow, const float *hold, float from, float full, float cools) {
  const V b = wasm_f32x4_make(on, on, on, 0); int c[8]; float w[8]; const float per = 63.0f / (full - from);
  for (int i = 0; i < n * 4; i += 4) {
    V P = ADD(GET(at + i), MUL(b, GET(go + i))); P = wasm_f32x4_replace_lane(P, 3, W_(P) * cools); PUT(at + i, P); V a = ALL(0); const int in = downhill(m, p, P, &a); if (!in) downhill(m2, p2, P, &a); PUT(push + i, a);
    if (!in || !flow || !about((const Mesh *)m, P, c, w)) continue; float k = 0; for (int q = 0; q < 8; q += 1) k += w[q] * flow[c[q] * 4 + 3]; if (k <= from) continue;
    const V f = read8(flow, c, w); const float t = (k - from) * per, h = hold[t < 63 ? (int)t : 63]; const V old = GET(go + i), mean = MUL(f, ALL(1 / k)), d = SUB(old, mean); PUT(go + i, wasm_f32x4_replace_lane(ADD(mean, MUL(d, ALL(h))), 3, W_(old))); const V e = MUL(d, d); at[i + 3] += (X_(e) + Y_(e) + Z_(e)) * (1 - h * h);
  }
}
/** How a strip lies in its own plane: least and most both ways, but for a few in a thousand (`some`: every so many a dot is looked at; counted into 1,024 steps of its whole reach). */
OUT void spans(const float *at, int n, int some, const float *es, const float *et, float part, float *out) {
  const V S = GET(es), T = GET(et); float lo[2] = { 1e30f, 1e30f }, hi[2] = { -1e30f, -1e30f }; int count[2][1024] = { { 0 } }, many = 0;
  for (int i = 0; i < n; i += some) { const V p = wasm_f32x4_replace_lane(GET(at + i * 4), 3, 0); const float u[2] = { total(MUL(p, S)), total(MUL(p, T)) }; for (int c = 0; c < 2; c += 1) { if (u[c] < lo[c]) lo[c] = u[c]; if (u[c] > hi[c]) hi[c] = u[c]; } many += 1; }
  for (int i = 0; i < n; i += some) { const V p = wasm_f32x4_replace_lane(GET(at + i * 4), 3, 0); const float u[2] = { total(MUL(p, S)), total(MUL(p, T)) }; for (int c = 0; c < 2; c += 1) { int k = (int)((u[c] - lo[c]) / (hi[c] - lo[c] + 1e-9f) * 1023.99f); count[c][k & 1023] += 1; } }
  for (int c = 0; c < 2; c += 1) { const int few = (int)(part * many); const float one = (hi[c] - lo[c]) / 1024; int k = 0, s = 0; while (k < 1023 && s + count[c][k] <= few) s += count[c][k++]; out[c * 2] = lo[c] + k * one; k = 1023; s = 0; while (k > 0 && s + count[c][k] <= few) s += count[c][k--]; out[c * 2 + 1] = lo[c] + (k + 1) * one; }
}
/** A strip of a cloth laid into its mesh: `m` how much, `f` (four a square) its flow and its height times that. `w`: the strip's share of each row of `ns` dots. */
OUT void strip(const float *at, const float *go, int ns, int rows, const float *w, const float *es, const float *et, const float *en, float os, float ot, float by, int nx, int ny, float mass, float *m, float *f) {
  __builtin_memset(m, 0, (u32)nx * ny * 4); __builtin_memset(f, 0, (u32)nx * ny * 16); const V S = GET(es), T = GET(et), N = GET(en);
  for (int j = 0; j < rows; j += 1) { const float share = w[j] * mass; for (int i = 0; i < ns; i += 1, at += 4, go += 4) {
    const V p = wasm_f32x4_replace_lane(GET(at), 3, 0), v = GET(go); const float u = (total(MUL(p, S)) - os) * by - 0.5f, t = (total(MUL(p, T)) - ot) * by - 0.5f; const float fu = __builtin_floorf(u), ft = __builtin_floorf(t); const int a = (int)fu, b = (int)ft; if ((u32)a >= (u32)(nx - 1) || (u32)b >= (u32)(ny - 1)) continue;
    const float x = u - fu, y = t - ft, k = share * W_(v), k1 = k * y, k0 = k - k1, w1 = k0 * x, w0 = k0 - w1, w3 = k1 * x, w2 = k1 - w3; const V it = wasm_f32x4_replace_lane(v, 3, total(MUL(p, N))); float *q = m + b * nx + a, *g = f + (b * nx + a) * 4;
    q[0] += w0; q[1] += w1; q[nx] += w2; q[nx + 1] += w3; PUT(g, ADD(GET(g), MUL(it, ALL(w0)))); PUT(g + 4, ADD(GET(g + 4), MUL(it, ALL(w1)))); g += nx * 4; PUT(g, ADD(GET(g), MUL(it, ALL(w2)))); PUT(g + 4, ADD(GET(g + 4), MUL(it, ALL(w3))));
  } }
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
OUT void told(const float *at, const float *go, float *push, float *slow, int ns, int rows, const float *w, const float *es, const float *et, const float *en, float os, float ot, float by, int nx, int ny, const float *m, const float *f, const float *pa, const float *pb, const float *hold, float from, float full, float near, float most) {
  const V S = GET(es), T = GET(et), N = GET(en); const float per = 63.0f / (full - from), in2 = 1 / (near * near);
  for (int j = 0; j < rows; j += 1) { const float s = w[j], s2 = s * s; for (int i = 0; i < ns; i += 1, at += 4, go += 4, push += 4, slow += 4) {
    const V P = wasm_f32x4_replace_lane(GET(at), 3, 0); const float u = (total(MUL(P, S)) - os) * by - 0.5f, t = (total(MUL(P, T)) - ot) * by - 0.5f; const float fu = __builtin_floorf(u), ft = __builtin_floorf(t); const int a = (int)fu, b = (int)ft; if ((u32)a >= (u32)(nx - 1) || (u32)b >= (u32)(ny - 1)) continue;
    const float x = u - fu, y = t - ft; const int o = b * nx + a; const float w3 = x * y, w1 = x - w3, w2 = y - w3, w0 = 1 - x - w2;
    #define FOUR_(q) (w0 * (q)[o] + w1 * (q)[o + 1] + w2 * (q)[o + nx] + w3 * (q)[o + nx + 1])
    V A = ADD(MUL(S, ALL(s * FOUR_(pa))), MUL(T, ALL(s * FOUR_(pb)))); const float k = FOUR_(m);
    if (k > 1.2f) { const float *g = f + o * 4; const V F = MUL(ADD(ADD(MUL(GET(g), ALL(w0)), MUL(GET(g + 4), ALL(w1))), ADD(MUL(GET(g + nx * 4), ALL(w2)), MUL(GET(g + nx * 4 + 4), ALL(w3)))), ALL(1 / k)); const float z = total(MUL(P, N)) - W_(F), z2 = z * z * in2;
      if (z2 < 20) { const float e = (k - 1) / 3; A = ADD(A, MUL(N, ALL(-s2 * z * two_e(-z2) * (e < most ? e : most)))); }
      if (k > from) { const float q = (k - from) * per, h = hold[q < 63 ? (int)q : 63]; const V d = wasm_f32x4_replace_lane(SUB(GET(go), F), 3, 0), e = MUL(d, d); PUT(slow, ADD(GET(slow), wasm_f32x4_replace_lane(MUL(d, ALL(-s2 * (1 - h))), 3, s2 * total(e) * (1 - h * h)))); } }
    PUT(push, ADD(GET(push), A));
  } }
}
/** The second half of a step. */
OUT void moved(float *at, float *go, float *push, float *slow, int n, float keep, float by, float on) {
  for (int i = 0; i < n * 4; i += 4) { const V v = GET(go + i), s = GET(slow + i), k = wasm_f32x4_make(keep, keep, keep, 1), v1 = ADD(MUL(ADD(v, wasm_f32x4_replace_lane(s, 3, 0)), k), MUL(wasm_f32x4_replace_lane(GET(push + i), 3, 0), ALL(by))); PUT(go + i, v1); PUT(at + i, ADD(GET(at + i), wasm_f32x4_replace_lane(MUL(v1, ALL(on)), 3, W_(s)))); PUT(slow + i, ALL(0)); }
}
