/*
 * THE FALL'S GRAVITY (Temp/WHOLE/nested.cjs), law for law: lattices in lattices, all falling together, each pulled by all the others; what meets slows to its neighbours. Four numbers at a
 * time. Every place is kept as its way from the place one falls to: so short numbers are fine enough at any depth. Built by Temp/FAST/build.sh.
 */
#include <wasm_simd128.h>
typedef float f32; typedef v128_t V; typedef unsigned u32; typedef unsigned char u8;
#define EX(n) __attribute__((export_name(#n)))
#define S(x) wasm_f32x4_splat(x)
#define A(a, b) wasm_f32x4_add(a, b)
#define D(a, b) wasm_f32x4_sub(a, b)
#define M(a, b) wasm_f32x4_mul(a, b)
#define L(p) wasm_v128_load(p)
#define P(p, v) wasm_v128_store(p, v)
extern unsigned char __heap_base; static u32 top = 0;
EX(room) void *room(u32 b) { if (!top) top = ((u32)&__heap_base + 15) & ~15u; u32 at = top; top += (b + 15) & ~15u; u32 have = __builtin_wasm_memory_size(0) << 16; if (top > have) __builtin_wasm_memory_grow(0, (top - have + 65535) >> 16); return (void *)at; }

/* ---- the transform: two halvings a walk, a strip of columns at a time (a strip stays in the quick memory) */
#define STRIP 16
#define TW(k) V k##r = S(tw[2 * (k)]), k##i = S(tw[2 * (k) + 1])
static void downStrip(f32 *re, f32 *im, int n, const f32 *tw) {
  const int wide = STRIP, c = 0; { int size = n;
    for (; size >= 4; size >>= 2) { int q = size >> 2, st = n / size;
      for (int k = 0; k < q; k++) { int i1 = k * st, i2 = 2 * i1, i3 = 3 * i1; V r1 = S(tw[2 * i1]), m1 = S(tw[2 * i1 + 1]), r2 = S(tw[2 * i2]), m2 = S(tw[2 * i2 + 1]), r3 = S(tw[2 * i3]), m3 = S(tw[2 * i3 + 1]);
        for (int s = k; s < n; s += size) { f32 *ar = re + s * wide + c, *ai = im + s * wide + c; int o = q * wide;
          for (int x = 0; x < STRIP; x += 4, ar += 4, ai += 4) { V a = L(ar), b = L(ar + o), e = L(ar + 2 * o), d = L(ar + 3 * o), ia = L(ai), ib = L(ai + o), ie = L(ai + 2 * o), id = L(ai + 3 * o);
            V a1 = A(a, e), j1 = A(ia, ie), c1 = D(a, e), l1 = D(ia, ie), b1 = A(b, d), k1 = A(ib, id), d1 = D(ib, id), n1 = D(d, b); /* times -i */
            P(ar, A(a1, b1)); P(ai, A(j1, k1)); V p = D(a1, b1), t = D(j1, k1); P(ar + o, D(M(p, r2), M(t, m2))); P(ai + o, A(M(p, m2), M(t, r2)));
            p = A(c1, d1); t = A(l1, n1); P(ar + 2 * o, D(M(p, r1), M(t, m1))); P(ai + 2 * o, A(M(p, m1), M(t, r1))); p = D(c1, d1); t = D(l1, n1); P(ar + 3 * o, D(M(p, r3), M(t, m3))); P(ai + 3 * o, A(M(p, m3), M(t, r3))); } } } }
    if (size == 2) for (int s = 0; s < n; s += 2) { f32 *ar = re + s * wide + c, *ai = im + s * wide + c; for (int x = 0; x < STRIP; x += 4, ar += 4, ai += 4) { V a = L(ar), b = L(ar + wide), e = L(ai), d = L(ai + wide); P(ar, A(a, b)); P(ar + wide, D(a, b)); P(ai, A(e, d)); P(ai + wide, D(e, d)); } }
  }
}
static void upStrip(f32 *re, f32 *im, int n, const f32 *tw) {
  const int wide = STRIP, c = 0;
  int first = 4; { int t = n; while (t > 2) t >>= 2; if (t == 2) first = 2; }
  {
    if (first == 2) for (int s = 0; s < n; s += 2) { f32 *ar = re + s * wide + c, *ai = im + s * wide + c; for (int x = 0; x < STRIP; x += 4, ar += 4, ai += 4) { V a = L(ar), b = L(ar + wide), e = L(ai), d = L(ai + wide); P(ar, A(a, b)); P(ar + wide, D(a, b)); P(ai, A(e, d)); P(ai + wide, D(e, d)); } }
    for (int size = first == 2 ? 8 : 4; size <= n; size <<= 2) { int q = size >> 2, st = n / size;
      for (int k = 0; k < q; k++) { int i1 = k * st, i2 = 2 * i1, i3 = 3 * i1; V r1 = S(tw[2 * i1]), m1 = S(-tw[2 * i1 + 1]), r2 = S(tw[2 * i2]), m2 = S(-tw[2 * i2 + 1]), r3 = S(tw[2 * i3]), m3 = S(-tw[2 * i3 + 1]);
        for (int s = k; s < n; s += size) { f32 *ar = re + s * wide + c, *ai = im + s * wide + c; int o = q * wide;
          for (int x = 0; x < STRIP; x += 4, ar += 4, ai += 4) { V a = L(ar), ia = L(ai), t = L(ar + o), u = L(ai + o), b = D(M(t, r2), M(u, m2)), ib = A(M(t, m2), M(u, r2)); t = L(ar + 2 * o); u = L(ai + 2 * o); V e = D(M(t, r1), M(u, m1)), ie = A(M(t, m1), M(u, r1)); t = L(ar + 3 * o); u = L(ai + 3 * o); V d = D(M(t, r3), M(u, m3)), id = A(M(t, m3), M(u, r3));
            V a1 = A(a, b), j1 = A(ia, ib), b1 = D(a, b), k1 = D(ia, ib), c1 = A(e, d), l1 = A(ie, id), d1 = D(id, ie), n1 = D(e, d); /* times i */
            P(ar, A(a1, c1)); P(ai, A(j1, l1)); P(ar + 2 * o, D(a1, c1)); P(ai + 2 * o, D(j1, l1)); P(ar + o, A(b1, d1)); P(ai + o, A(k1, n1)); P(ar + 3 * o, D(b1, d1)); P(ai + 3 * o, D(k1, n1)); } } } }
  }
}
static f32 oneR[STRIP * 2048] __attribute__((aligned(64))), oneI[STRIP * 2048] __attribute__((aligned(64)));
static void strips(f32 *re, f32 *im, int wide, int n, const f32 *tw, int back) {
  for (int c = 0; c < wide; c += STRIP) {
    for (int y = 0; y < n; y++) for (int x = 0; x < STRIP; x += 4) { P(oneR + y * STRIP + x, L(re + y * wide + c + x)); P(oneI + y * STRIP + x, L(im + y * wide + c + x)); }
    if (back) upStrip(oneR, oneI, n, tw); else downStrip(oneR, oneI, n, tw);
    for (int y = 0; y < n; y++) for (int x = 0; x < STRIP; x += 4) { P(re + y * wide + c + x, L(oneR + y * STRIP + x)); P(im + y * wide + c + x, L(oneI + y * STRIP + x)); }
  }
}
static inline void down(f32 *re, f32 *im, int wide, int n, const f32 *tw) { strips(re, im, wide, n, tw, 0); }
static inline void up(f32 *re, f32 *im, int wide, int n, const f32 *tw) { strips(re, im, wide, n, tw, 1); }
static void turn(const f32 *a, f32 *b, int w, int h) { /* w by h in, h by w out */
  for (int Y = 0; Y < h; Y += 32) for (int X = 0; X < w; X += 32) for (int y = Y; y < Y + 32; y += 4) for (int x = X; x < X + 32; x += 4) {
    V r0 = L(a + y * w + x), r1 = L(a + (y + 1) * w + x), r2 = L(a + (y + 2) * w + x), r3 = L(a + (y + 3) * w + x), t0 = wasm_i32x4_shuffle(r0, r1, 0, 4, 1, 5), t1 = wasm_i32x4_shuffle(r2, r3, 0, 4, 1, 5), t2 = wasm_i32x4_shuffle(r0, r1, 2, 6, 3, 7), t3 = wasm_i32x4_shuffle(r2, r3, 2, 6, 3, 7);
    P(b + x * h + y, wasm_i64x2_shuffle(t0, t1, 0, 2)); P(b + (x + 1) * h + y, wasm_i64x2_shuffle(t0, t1, 1, 3)); P(b + (x + 2) * h + y, wasm_i64x2_shuffle(t2, t3, 0, 2)); P(b + (x + 3) * h + y, wasm_i64x2_shuffle(t2, t3, 1, 3)); }
}

/* ---- lattices and grids */
typedef struct { int n; f32 area; f32 *x, *y, *vx, *vy, *hot; u8 *skip; } Level;
typedef struct { int w, h; f32 x0, y0, sx, sy; f32 *lies, *pull, *kx, *ky, *ax, *ay, *bx, *by, *tw, *th; } Grid;
static Level lev[12]; static Grid gr[12]; static int levels, grids; static f32 *re, *im, *tr, *ti; static f32 PX, PY;
EX(begin) void begin(int most, f32 px, f32 py) { levels = grids = 0; PX = px; PY = py; re = room(most * 4); im = room(most * 4); tr = room(most * 4); ti = room(most * 4); }
EX(level) u32 *level(int n, f32 area) { static u32 at[6]; Level *l = lev + levels++; l->n = n; l->area = area; int b = n * 4; l->x = room(b); l->y = room(b); l->vx = room(b); l->vy = room(b); l->hot = room(b); l->skip = room(n); __builtin_memset(l->hot, 0, b); at[0] = (u32)l->x; at[1] = (u32)l->y; at[2] = (u32)l->vx; at[3] = (u32)l->vy; at[4] = (u32)l->hot; at[5] = (u32)l->skip; return at; }
/* a grid's tables, for JS to fill: waves both ways where the transform leaves them, how much of the pull is this grid's (two falls, each split in its two ways), the turns */
EX(grid) u32 *grid(int w, int h) { static u32 at[8]; Grid *g = gr + grids++; g->w = w; g->h = h; g->lies = room(w * h * 16); g->pull = room(w * h * 8); f32 **t = &g->kx; for (int k = 0; k < 8; k++) { int n = k == 6 ? 2 * w : k == 7 ? 2 * h : (k & 1) ? h : w; t[k] = room(n * 4); at[k] = (u32)t[k]; } return at; }
EX(put) void put(int m, f32 x0, f32 y0, f32 sx, f32 sy) { Grid *g = gr + m; g->x0 = x0; g->y0 = y0; g->sx = sx; g->sy = sy; }
static inline f32 fold(f32 v, f32 s) { f32 h = s * 0.5f; return v >= h ? v - s : v < -h ? v + s : v; }
EX(drift) void drift(f32 by) { V b = S(by); for (int k = 0; k < levels; k++) { Level *l = lev + k; for (int i = 0; i < l->n; i += 4) { P(l->x + i, A(L(l->x + i), M(b, L(l->vx + i)))); P(l->y + i, A(L(l->y + i), M(b, L(l->vy + i)))); } if (k == 0) for (int i = 0; i < l->n; i++) { l->x[i] = fold(l->x[i], 1.f); l->y[i] = fold(l->y[i], 0.5f); } } }
/* everything laid on grid m: how much, and its two flows */
EX(lay) void lay(int m) {
  Grid *g = gr + m; int w = g->w, h = g->h; f32 su = w / g->sx, sv = h / g->sy, cell = (g->sx / w) * (g->sy / h); __builtin_memset(g->lies, 0, w * h * 16);
  for (int k = 0; k < levels; k++) { Level *l = lev + k; f32 mass = l->area / cell;
    for (int i = 0; i < l->n; i++) { if (l->skip[i]) continue; f32 u = (l->x[i] - g->x0) * su - 0.5f, v = (l->y[i] - g->y0) * sv - 0.5f; int ix, iy, r = 1, d = w;
      if (m == 0) { f32 fu = __builtin_floorf(u), fv = __builtin_floorf(v); ix = (int)fu; iy = (int)fv; u -= fu; v -= fv; ix &= w - 1; iy &= h - 1; if (ix == w - 1) r = 1 - w; if (iy == h - 1) d = -w * (h - 1); }
      else { if (!(u >= 0 && v >= 0 && u < w - 1 && v < h - 1)) continue; ix = (int)u; iy = (int)v; u -= ix; v -= iy; }
      f32 *a = g->lies + 4 * (iy * w + ix), *b = a + 4 * r, *c = a + 4 * d, *e = c + 4 * r; V q = M(wasm_f32x4_make(1, l->vx[i], l->vy[i], 0), S(mass)), hi = M(q, S(v)), lo = D(q, hi), U = S(u), lr = M(lo, U), hr = M(hi, U);
      P(a, A(L(a), D(lo, lr))); P(b, A(L(b), lr)); P(c, A(L(c), D(hi, hr))); P(e, A(L(e), hr)); } }
}
EX(pull) void pull(int m) {
  Grid *g = gr + m; int w = g->w, h = g->h, n = w * h; for (int i = 0; i < n; i += 4) { V a = L(g->lies + 4 * i), b = L(g->lies + 4 * i + 4), c = L(g->lies + 4 * i + 8), d = L(g->lies + 4 * i + 12); P(re + i, wasm_i64x2_shuffle(wasm_i32x4_shuffle(a, b, 0, 4, 0, 4), wasm_i32x4_shuffle(c, d, 0, 4, 0, 4), 0, 2)); } __builtin_memset(im, 0, n * 4);
  down(re, im, w, h, g->th); turn(re, tr, w, h); turn(im, ti, w, h); down(tr, ti, h, w, g->tw);
  f32 by = 1.f / n; /* now rows are waves across (kx), columns waves down (ky) */
  for (int x = 0; x < w; x++) { V kx = S(g->kx[x]), ax = S(g->ax[x] * by), bx = S(g->bx[x] * by); for (int y = 0; y < h; y += 4) { int i = x * h + y; V ky = L(g->ky + y), k2 = A(M(kx, kx), M(ky, ky)), q = D(M(ax, L(g->ay + y)), M(bx, L(g->by + y))); q = wasm_v128_and(wasm_f32x4_div(q, k2), wasm_f32x4_gt(k2, S(0))); V a = M(L(tr + i), q), b = M(L(ti + i), q); P(tr + i, wasm_f32x4_neg(A(M(kx, b), M(ky, a)))); P(ti + i, D(M(kx, a), M(ky, b))); } }
  up(tr, ti, h, w, g->tw); turn(tr, re, h, w); turn(ti, im, h, w); up(re, im, w, h, g->th);
  for (int i = 0; i < n; i += 4) { V a = L(re + i), b = L(im + i); P(g->pull + 2 * i, wasm_i32x4_shuffle(a, b, 0, 4, 1, 5)); P(g->pull + 2 * i + 4, wasm_i32x4_shuffle(a, b, 2, 6, 3, 7)); }
}
/* exp(-x), x from 0 up: short sums, good to a few parts in a million */
static inline f32 fades(f32 x) { if (x > 60) return 0; f32 y = 1 - x * (1.f / 64) + x * x * (1.f / 8192) - x * x * x * (1.f / 1572864) + x * x * x * x * (1.f / 402653184); y *= y; y *= y; y *= y; y *= y; y *= y; y *= y; return y; }
/* every dot asks all its grids at once: its pull, and what it meets */
EX(kick) void kick(f32 keep, f32 by, f32 stick, f32 cools) {
  f32 SU[12], SV[12]; for (int m = 0; m < grids; m++) { SU[m] = gr[m].w / gr[m].sx; SV[m] = gr[m].h / gr[m].sy; }
  for (int k = 0; k < levels; k++) { Level *l = lev + k; for (int i = 0; i < l->n; i++) { f32 X = l->x[i], Y = l->y[i], vx = l->vx[i], vy = l->vy[i], hot = l->hot[i] * cools, fx = 0, fy = 0;
    for (int m = 0; m < grids; m++) { Grid *g = gr + m; int w = g->w, h = g->h, ix, iy, r = 1, d = w; f32 u = (X - g->x0) * SU[m] - 0.5f, v = (Y - g->y0) * SV[m] - 0.5f;
      if (m == 0) { f32 fu = __builtin_floorf(u), fv = __builtin_floorf(v); ix = (int)fu; iy = (int)fv; u -= fu; v -= fv; ix &= w - 1; iy &= h - 1; if (ix == w - 1) r = 1 - w; if (iy == h - 1) d = -w * (h - 1); }
      else { if (!(u >= 6 && v >= 6 && u < w - 7 && v < h - 7)) continue; ix = (int)u; iy = (int)v; u -= ix; v -= iy; }
      int a = iy * w + ix; f32 wd = u * v, wb = u - wd, wc = v - wd, wa = 1 - u - wc; const f32 *p = g->pull; fx += wa * p[2 * a] + wb * p[2 * (a + r)] + wc * p[2 * (a + d)] + wd * p[2 * (a + d + r)]; fy += wa * p[2 * a + 1] + wb * p[2 * (a + r) + 1] + wc * p[2 * (a + d) + 1] + wd * p[2 * (a + d + r) + 1];
      const f32 *z = g->lies; V t = A(A(M(S(wa), L(z + 4 * a)), M(S(wb), L(z + 4 * (a + r)))), A(M(S(wc), L(z + 4 * (a + d))), M(S(wd), L(z + 4 * (a + d + r))))); f32 m1 = wasm_f32x4_extract_lane(t, 0); if (m1 < 1.5f) continue;
      f32 o = 1 / m1, wx = wasm_f32x4_extract_lane(t, 1) * o, wy = wasm_f32x4_extract_lane(t, 2) * o, s = (m1 - 1.5f) / 3; if (s > 1) s = 1; f32 holds = fades(stick * s), dx = vx - wx, dy = vy - wy; vx = wx + dx * holds; vy = wy + dy * holds; hot += (dx * dx + dy * dy) * (1 - holds * holds); }
    l->vx[i] = vx * keep + by * fx; l->vy[i] = vy * keep + by * fy; l->hot[i] = hot; } }
}
