/*
 * LAYING THE WEB. `lay`: a flat sheet of dots laid as patches on the drawn squares (Temp/WHOLE/fabric.cjs `lay`, the whole view). `sheets`: a block's dots, turned as asked, laid on several sheets one
 * behind another. All amounts of a square lie side by side, so a drop is four sums at a time. Built by Temp/FAST/compile.sh.
 */
#include <wasm_simd128.h>
typedef float f32; typedef v128_t V; typedef unsigned u32;
#define EX(n) __attribute__((export_name(#n)))
#define S(x) wasm_f32x4_splat(x)
#define A(a, b) wasm_f32x4_add(a, b)
#define D(a, b) wasm_f32x4_sub(a, b)
#define M(a, b) wasm_f32x4_mul(a, b)
#define L(p) wasm_v128_load(p)
#define P(p, v) wasm_v128_store(p, v)
extern unsigned char __heap_base; static u32 top = 0;
EX(room) void *room(u32 b) { if (!top) top = ((u32)&__heap_base + 15) & ~15u; u32 at = top; top += (b + 15) & ~15u; u32 have = __builtin_wasm_memory_size(0) << 16; if (top > have) __builtin_wasm_memory_grow(0, (top - have + 65535) >> 16); return (void *)at; }
static inline f32 near1(f32 d, f32 s) { return d - s * __builtin_floorf(d / s + 0.5f); }
static inline f32 big(f32 a, f32 b) { return a > b ? a : b; }
static inline int up1(f32 v) { int i = (int)v; return i < v ? i + 1 : i; }

/* a: x y vx vy hot there light left, each nx * ny long. to: two fours a square: how much, both flows, their squares; light, left. */
EX(lay) void lay(const f32 *a, int nx, int ny, f32 *to, int w, int h) {
  int n = nx * ny; const f32 *x = a, *y = a + n, *vx = a + 2 * n, *vy = a + 3 * n, *hot = a + 4 * n, *there = a + 5 * n, *light = a + 6 * n, *left = a + 7 * n; f32 weight = (1.f / nx) * (0.5f / ny) * w * w, sc = w; __builtin_memset(to, 0, w * h * 32);
  for (int r = 0; r < ny; r++) for (int c = 0; c < nx; c++) {
    int i = r * nx + c, b = r * nx + (c + 1 == nx ? 0 : c + 1), d = (r + 1 == ny ? 0 : r + 1) * nx, e = d + (c + 1 == nx ? 0 : c + 1); d += c; f32 t = there[i]; if (t <= 0.004f) continue;
    f32 ax = x[i] * sc, ay = y[i] * sc, bx = near1(x[b] - x[i], 1) * sc, by = near1(y[b] - y[i], 0.5f) * sc, dx = near1(x[d] - x[i], 1) * sc, dy = near1(y[d] - y[i], 0.5f) * sc, ex = near1(x[e] - x[i], 1) * sc, ey = near1(y[e] - y[i], 0.5f) * sc;
    f32 l1 = big(bx * bx + by * by, (ex - dx) * (ex - dx) + (ey - dy) * (ey - dy)), l2 = big(dx * dx + dy * dy, (ex - bx) * (ex - bx) + (ey - by) * (ey - by)); int nu = up1(1.3f * __builtin_sqrtf(l1)), nv = up1(1.3f * __builtin_sqrtf(l2)); nu = nu < 1 ? 1 : nu > 64 ? 64 : nu; nv = nv < 1 ? 1 : nv > 64 ? 64 : nv;
    f32 each = weight * t / (nu * nv), su = 1.f / nu, sv = 1.f / nv; V more = wasm_f32x4_make(light[i] * each, left[i] * each, 0, 0);
    for (int j = 0; j < nv; j++) for (int k = 0; k < nu; k++) {
      f32 u = (k + 0.5f) * su, v = (j + 0.5f) * sv, we = u * v, wb = u - we, wd = v - we, wa = 1 - u - wd, X = ax + bx * wb + dx * wd + ex * we - 0.5f, Y = ay + by * wb + dy * wd + ey * we - 0.5f, VX = vx[i] * wa + vx[b] * wb + vx[d] * wd + vx[e] * we, VY = vy[i] * wa + vy[b] * wb + vy[d] * wd + vy[e] * we;
      f32 fu = __builtin_floorf(X), fv = __builtin_floorf(Y); int gx = (int)fu, gy = (int)fv; f32 p = X - fu, q = Y - fv; if (gx < 0) gx += w; else if (gx >= w) gx -= w; if (gy < 0) gy += h; else if (gy >= h) gy -= h; int hx = gx + 1 == w ? 0 : gx + 1, hy = gy + 1 == h ? 0 : gy + 1;
      V what = M(wasm_f32x4_make(1, VX, VY, VX * VX + VY * VY + hot[i]), S(each)); f32 *g[4] = {to + 8 * (gy * w + gx), to + 8 * (gy * w + hx), to + 8 * (hy * w + gx), to + 8 * (hy * w + hx)}; f32 z[4] = {(1 - p) * (1 - q), p * (1 - q), (1 - p) * q, p * q};
      for (int m = 0; m < 4; m++) { V zz = S(z[m]); P(g[m], A(L(g[m]), M(what, zz))); P(g[m] + 4, A(L(g[m] + 4), M(more, zz))); }
    }
  }
}
/* The four maps out of it; the warmth over a square and its neighbours, as the long way has it. out: mass heat light left */
EX(maps) void maps(const f32 *to, int w, int h, f32 *out) {
  int n = w * h; for (int i = 0; i < n; i++) { out[i] = to[8 * i]; out[2 * n + i] = to[8 * i + 4]; out[3 * n + i] = to[8 * i + 5]; }
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { V s = S(0); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) s = A(s, L(to + 8 * (((y + j + h) % h) * w + (x + i + w) % w))); f32 a = wasm_f32x4_extract_lane(s, 0), b = wasm_f32x4_extract_lane(s, 1), c = wasm_f32x4_extract_lane(s, 2), d = wasm_f32x4_extract_lane(s, 3), v = a > 1e-6f ? d / a - (b * b + c * c) / (a * a) : 0; out[n + y * w + x] = v > 0 ? v : 0; }
}

/*
 * a: x y z (round nought, a block 1 by 0.5 by 0.5 that goes on for ever), hot, size (half a dot's breadth, in the block's widths). R: right, up, ahead (three each) and where the eye's middle is.
 * `wide`: squares a width. Sheets lie one behind another from -deep to deep; a dot between two is shared. What is thin is drawn wide: on sheets of half and of quarter fineness, added at the end.
 * to: many sheets of w by h, two amounts a square (how much, how much times its warmth); then the same at half, then at a quarter.
 */
EX(sheets) void sheets(const f32 *a, int n, const f32 *R, f32 wide, f32 deep, f32 *to, int w, int h, int many, f32 each) {
  const f32 *x = a, *y = a + n, *z = a + 2 * n, *hot = a + 3 * n, *size = a + 4 * n; int area = w * h, off[3] = {0, 2 * many * area, 2 * many * area + 2 * many * (area / 4)}; __builtin_memset(to, 0, 8 * (many * area + many * (area / 4) + many * (area / 16)));
  f32 X0 = w * 0.5f / wide + 4.f / wide, Y0 = h * 0.5f / wide + 4.f / wide, by = (many - 1) / (2 * deep);
  for (int cz = -1; cz <= 1; cz++) for (int cy = -1; cy <= 1; cy++) for (int cx = -1; cx <= 1; cx++) {
    f32 ox = cx - R[9], oy = cy * 0.5f - R[10], oz = cz * 0.5f - R[11], hx = __builtin_fabsf(R[0]) * 0.5f + __builtin_fabsf(R[1]) * 0.25f + __builtin_fabsf(R[2]) * 0.25f, hy = __builtin_fabsf(R[3]) * 0.5f + __builtin_fabsf(R[4]) * 0.25f + __builtin_fabsf(R[5]) * 0.25f, hd = __builtin_fabsf(R[6]) * 0.5f + __builtin_fabsf(R[7]) * 0.25f + __builtin_fabsf(R[8]) * 0.25f;
    f32 mx = R[0] * ox + R[1] * oy + R[2] * oz, my = R[3] * ox + R[4] * oy + R[5] * oz, md = R[6] * ox + R[7] * oy + R[8] * oz; if (__builtin_fabsf(mx) > hx + X0 || __builtin_fabsf(my) > hy + Y0 || __builtin_fabsf(md) > hd + deep) continue; /* this copy of the block is nowhere in sight */
    for (int i = 0; i < n; i += 4) {
      V px = L(x + i), py = L(y + i), pz = L(z + i), u = A(A(M(px, S(R[0])), M(py, S(R[1]))), A(M(pz, S(R[2])), S(mx))), v = A(A(M(px, S(R[3])), M(py, S(R[4]))), A(M(pz, S(R[5])), S(my))), d = A(A(M(px, S(R[6])), M(py, S(R[7]))), A(M(pz, S(R[8])), S(md)));
      V in = wasm_v128_and(wasm_v128_and(wasm_f32x4_lt(wasm_f32x4_abs(u), S(X0)), wasm_f32x4_lt(wasm_f32x4_abs(v), S(Y0))), wasm_f32x4_lt(wasm_f32x4_abs(d), S(deep))); int m = wasm_i32x4_bitmask(in); if (!m) continue;
      f32 U[4], W[4], Z[4]; P(U, A(M(u, S(wide)), S(w * 0.5f))); P(W, A(M(v, S(wide)), S(h * 0.5f))); P(Z, M(A(d, S(deep)), S(by)));
      for (int k = 0; k < 4; k++) { if (!(m >> k & 1)) continue; f32 r = size[i + k] * wide; int mip = r < 1 ? 0 : r < 2 ? 1 : 2, ww = w >> mip, hh = h >> mip; f32 f = 1.f / (1 << mip), a0 = U[k] * f - 0.5f, b0 = W[k] * f - 0.5f, fa = __builtin_floorf(a0), fb = __builtin_floorf(b0); int ix = (int)fa, iy = (int)fb; if (ix < 0 || iy < 0 || ix >= ww - 1 || iy >= hh - 1) continue; f32 p = a0 - fa, q = b0 - fb; int l = (int)Z[k]; if (l > many - 2) l = many - 2; f32 s = Z[k] - l, e = each * f * f, warm = hot[i + k];
        f32 *g = to + off[mip] + 2 * (l * ww * hh + iy * ww + ix), *g2 = g + 2 * ww * hh; f32 z0 = e * (1 - p) * (1 - q), z1 = e * p * (1 - q), z2 = e * (1 - p) * q, z3 = e * p * q; V lo = wasm_f32x4_make(z0, z0 * warm, z1, z1 * warm), hi = wasm_f32x4_make(z2, z2 * warm, z3, z3 * warm), s1 = S(s), s0 = S(1 - s);
        P(g, A(L(g), M(lo, s0))); P(g + 2 * ww, A(L(g + 2 * ww), M(hi, s0))); P(g2, A(L(g2), M(lo, s1))); P(g2 + 2 * ww, A(L(g2 + 2 * ww), M(hi, s1))); }
    }
  }
  /* The coarse sheets, softly, onto the finer ones: a quarter onto a half, a half onto the whole. */
  for (int mip = 2; mip >= 1; mip--) { int sw = w >> mip, sh = h >> mip, dw = sw * 2, dh = sh * 2; for (int l = 0; l < many; l++) { const f32 *s = to + off[mip] + 2 * l * sw * sh; f32 *d = to + off[mip - 1] + 2 * l * dw * dh;
    for (int yy = 0; yy < dh; yy++) { f32 v = yy * 0.5f - 0.25f; int iy = (int)(v < 0 ? 0 : v); f32 q = v < 0 ? 0 : v - iy; int jy = iy + 1 < sh ? iy + 1 : iy; for (int xx = 0; xx < dw; xx++) { f32 u = xx * 0.5f - 0.25f; int ix = (int)(u < 0 ? 0 : u); f32 p = u < 0 ? 0 : u - ix; int jx = ix + 1 < sw ? ix + 1 : ix; for (int k = 0; k < 2; k++) d[2 * (yy * dw + xx) + k] += (s[2 * (iy * sw + ix) + k] * (1 - p) + s[2 * (iy * sw + jx) + k] * p) * (1 - q) + (s[2 * (jy * sw + ix) + k] * (1 - p) + s[2 * (jy * sw + jx) + k] * p) * q; } } } }
}
