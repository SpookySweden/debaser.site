/*
 * ONE HOLE's bend, the same sums as `wayAt` (`one-hole.ts`), in the same single-precision numbers and the same order, four cells at a time: how far off each cell of a hole's box has its light from, added to what the other holes of the picture do;
 * and then the picture, cell by cell from there. Built by build.sh. Only + - * / and roots.
 */
#include <wasm_simd128.h>
typedef float F;
typedef v128_t V;
#define PUT(name) __attribute__((export_name(name)))
#define STEPS 32
#define WIDE 4096
/* `BEHIND` and what each step adds; the smooth step across six cells; one bend's own numbers (`wayOf`). */
static F behind[STEPS + 1], more[STEPS + 1], num[24], six[6];
static F across[WIDE], a0[WIDE], b0[WIDE], c0[WIDE], d0[WIDE];
PUT("where") void *where(int k) {
  void *all[] = {behind, num, six, 0};
  return all[k];
}
extern unsigned char __heap_base;
/** Where the picture's own room begins; and room for so many bytes of it. */
PUT("room") int room(int bytes) {
  const int from = ((int)&__heap_base + 15) & ~15, want = from + bytes, have = __builtin_wasm_memory_size(0) * 65536;
  if (want > have && __builtin_wasm_memory_grow(0, (want - have + 65535) / 65536) == -1) return 0;
  return from;
}
static inline unsigned hashed(int a, int b, int c) {
  unsigned h = ((unsigned)a * 374761393u) ^ ((unsigned)b * 668265263u) ^ ((unsigned)c * 2147483589u);
  h = (h ^ (h >> 13)) * 1274126177u;
  h ^= h >> 16;
  h *= 2246822519u;
  return h ^ (h >> 13);
}
/* (A luck by its first 24 bits: a whole number of them in a single-precision number.) */
static inline F luck(int a, int b, int c) { return (F)(hashed(a, b, c) >> 8) * 0x1p-24f; }
static inline F lowest(F v) { return __builtin_floorf(v); }
#define S(v) wasm_f32x4_splat(v)
#define ADD wasm_f32x4_add
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
static inline V soft4(V v) {
  const V u = wasm_f32x4_pmin(S(1), wasm_f32x4_pmax(S(0), v));
  return MUL(MUL(u, u), SUB(S(3), MUL(S(2), u)));
}
/* Right behind a hole: only some of the ways round (`gap`). */
static int gap(int x, int y, int sx, F k, F share, int sectors) {
  const int slant = (x < 0 ? -x : x) + (y < 0 ? -y : y);
  const F part = (F)x / (F)slant, round = y >= 0 ? 1 - part : 3 + part;
  return luck((int)lowest(round * 0.25f * (F)sectors), sx >> 2, 72 + (int)lowest((F)y * k * 0.25f)) >= share;
}
/* One hole's ways: the box from `x0` to `x1` and `y0` to `y1` (not included) from its middle, into a picture `w` wide, the box's first cell being `first`. */
PUT("ways") void ways(int *of, unsigned char *how, int w, int first, int x0, int x1, int y0, int y1, int thins) {
  const F reach2 = num[0], from = num[1], from2 = num[2], ring2 = num[3], over = num[4], limit = num[5], perReach = num[6], last = num[7], perQ = num[8], share = num[9], top = num[10];
  const int sectors = (int)num[11], wide = x1 - x0;
  if (wide <= 0 || wide > WIDE - 8) return;
  for (int k = 0; k < STEPS; k += 1) more[k] = behind[k + 1] - behind[k];
  if (thins) for (int i = 0; i < wide; i += 1) { const int x = x0 + i, c = x >= 0 ? x / 6 : -((5 - x) / 6); across[i] = six[x - c * 6]; }
  int row = 1 << 30;
  for (int y = y0; y < y1; y += 1) {
    const int i0 = first + (y - y0) * w;
    const F left = reach2 - (F)(y * y);
    if (left <= 0) continue;
    /* (Beyond its round reach nothing is bent.) */
    const int half = (int)__builtin_sqrtf(left) + 2;
    const int a = x0 > -half ? x0 : -half, b = x1 < half + 1 ? x1 : half + 1;
    if (a >= b) continue;
    F v = 0;
    if (thins) {
      const int r = y >= 0 ? y / 6 : -((5 - y) / 6);
      v = six[y - r * 6];
      if (r != row) {
        row = r;
        int had = 1 << 30;
        F p = 0, q = 0, s = 0, t = 0;
        for (int i = 0; i < wide; i += 1) {
          const int x = x0 + i, c = x >= 0 ? x / 6 : -((5 - x) / 6);
          if (c != had) {
            if (c == had + 1) { p = q; s = t; } else { p = luck(c, r, 81); s = luck(c, r + 1, 81); }
            q = luck(c + 1, r, 81); t = luck(c + 1, r + 1, 81);
            had = c;
          }
          a0[i] = p; b0[i] = q; c0[i] = s; d0[i] = t;
        }
      }
    }
    const V yy = S((F)(y * y)), fy = S((F)y), hashY = wasm_i32x4_splat((int)(((unsigned)y * 668265263u) ^ (71u * 2147483589u))), v4 = S(v), v1 = S(1 - v);
    for (int x = a; x < b; x += 4) {
      const V ix = wasm_i32x4_add(wasm_i32x4_splat(x), wasm_i32x4_make(0, 1, 2, 3));
      const V fx = wasm_f32x4_convert_i32x4(ix);
      const V t2 = ADD(MUL(fx, fx), yy);
      V in = wasm_v128_and(wasm_f32x4_lt(t2, S(reach2)), wasm_f32x4_gt(t2, S(0)));
      in = wasm_v128_and(in, wasm_i32x4_lt(ix, wasm_i32x4_splat(b)));
      if (!wasm_v128_any_true(in)) continue;
      const V q = wasm_f32x4_div(S(ring2), t2), far = wasm_f32x4_sqrt(t2);
      const V Q = wasm_f32x4_pmin(S(top), MUL(q, S(perQ))), step = wasm_f32x4_floor(Q);
      const V k4 = wasm_i32x4_trunc_sat_f32x4(step);
      const int k0 = wasm_i32x4_extract_lane(k4, 0), k1 = wasm_i32x4_extract_lane(k4, 1), k2 = wasm_i32x4_extract_lane(k4, 2), k3 = wasm_i32x4_extract_lane(k4, 3);
      const V base = wasm_f32x4_make(behind[k0], behind[k1], behind[k2], behind[k3]), adds = wasm_f32x4_make(more[k0], more[k1], more[k2], more[k3]);
      const V bends = ADD(base, MUL(adds, SUB(Q, step)));
      const V fades = wasm_v128_bitselect(S(1), SUB(S(1), soft4(MUL(SUB(far, S(from)), S(over)))), wasm_f32x4_le(t2, S(from2)));
      const V k = SUB(S(1), MUL(MUL(q, bends), fades));
      const V sx = wasm_f32x4_floor(ADD(S(0.5f), MUL(fx, k))), sy = wasm_f32x4_floor(ADD(S(0.5f), MUL(fy, k)));
      const V none = wasm_v128_or(wasm_f32x4_gt(q, S(last)), wasm_f32x4_gt(ADD(MUL(sx, sx), MUL(sy, sy)), S(limit)));
      V part = wasm_f32x4_pmin(S(1), MUL(S(1.25f), wasm_f32x4_pmax(S(0.02f), wasm_f32x4_abs(SUB(S(1), MUL(q, q))))));
      if (thins) {
        const int i = x - x0;
        const V u = wasm_v128_load(across + i), u1 = SUB(S(1), u);
        const V l0 = ADD(MUL(wasm_v128_load(a0 + i), v1), MUL(wasm_v128_load(c0 + i), v4)), l1 = ADD(MUL(wasm_v128_load(b0 + i), v1), MUL(wasm_v128_load(d0 + i), v4));
        const V wisp = ADD(MUL(l0, u1), MUL(l1, u));
        part = MUL(part, soft4(ADD(SUB(MUL(far, S(perReach)), S(0.62f)), MUL(S(0.85f), wisp))));
      }
      V h = wasm_v128_xor(wasm_i32x4_mul(ix, wasm_i32x4_splat(374761393)), hashY);
      h = wasm_i32x4_mul(wasm_v128_xor(h, wasm_u32x4_shr(h, 13)), wasm_i32x4_splat(1274126177));
      h = wasm_v128_xor(h, wasm_u32x4_shr(h, 16));
      h = wasm_i32x4_mul(h, wasm_i32x4_splat((int)2246822519u));
      h = wasm_v128_xor(h, wasm_u32x4_shr(h, 13));
      const V lucky = MUL(wasm_f32x4_convert_i32x4(wasm_u32x4_shr(h, 8)), S(0x1p-24f));
      V thin = wasm_v128_and(wasm_f32x4_lt(part, S(1)), wasm_f32x4_ge(lucky, part));
      const V right = wasm_v128_and(wasm_v128_andnot(in, none), wasm_f32x4_lt(wasm_f32x4_abs(k), S(1.0f / 3)));
      const V ax = wasm_i32x4_trunc_sat_f32x4(sx), ay = wasm_i32x4_trunc_sat_f32x4(sy);
      int bits = wasm_i32x4_bitmask(wasm_v128_andnot(right, thin));
      if (bits) {
        int xs[4]; F ks[4]; int own[4];
        wasm_v128_store(xs, ax); wasm_v128_store(ks, k); wasm_v128_store(own, thin);
        for (int e = 0; e < 4; e += 1) if ((bits >> e) & 1 && gap(x + e, y, xs[e], ks[e], share, sectors)) own[e] = -1;
        thin = wasm_v128_load(own);
      }
      const V goes = wasm_v128_andnot(in, none);
      const V way = wasm_i32x4_add(wasm_i32x4_sub(ax, ix), wasm_i32x4_shl(wasm_i32x4_sub(ay, wasm_i32x4_splat(y)), 14));
      const int i = i0 + x - x0;
      /* (Three cells past the end of a row are of the next one, or past the picture: only those that are asked for are written.) */
      if (x + 4 <= b) {
        wasm_v128_store(of + i, wasm_i32x4_add(wasm_v128_load(of + i), wasm_v128_and(way, goes)));
        const V says = wasm_v128_or(wasm_v128_and(wasm_v128_and(thin, goes), wasm_i32x4_splat(1)), wasm_v128_and(wasm_v128_and(none, in), wasm_i32x4_splat(2)));
        how[i] |= wasm_i32x4_extract_lane(says, 0); how[i + 1] |= wasm_i32x4_extract_lane(says, 1); how[i + 2] |= wasm_i32x4_extract_lane(says, 2); how[i + 3] |= wasm_i32x4_extract_lane(says, 3);
      } else {
        int ws[4], ts[4], ns[4], gs[4];
        wasm_v128_store(ws, way); wasm_v128_store(ts, thin); wasm_v128_store(ns, wasm_v128_and(none, in)); wasm_v128_store(gs, goes);
        for (int e = 0; x + e < b; e += 1) {
          if (gs[e]) { of[i + e] += ws[e]; if (ts[e]) how[i + e] |= 1; }
          if (ns[e]) how[i + e] |= 2;
        }
      }
    }
  }
}
static inline int shaped(const unsigned *cells, int a, int w) {
  if (cells[a] == 0) return 0;
  return (cells[a - w - 1] != 0) + (cells[a - w] != 0) + (cells[a - w + 1] != 0) + (cells[a - 1] != 0) + (cells[a + 1] != 0) + (cells[a + w - 1] != 0) + (cells[a + w] != 0) + (cells[a + w + 1] != 0) >= 3;
}
/* Every cell of a box as it is seen: from `sky`, the picture as it was, into `out`. (`sky` has a row and more of nothing before it and after it: what is asked beside the picture is empty.) */
PUT("look") void look(const unsigned *sky, unsigned *out, const int *of, const unsigned char *how, int w, int h, int x0, int x1, int y0, int y1, int shapes) {
  for (int y = y0; y < y1; y += 1) for (int x = x0, i = y * w + x0; x < x1; x += 1, i += 1) {
    const int v = of[i], is = how[i];
    if (v == 0 && is == 0) { out[i] = sky[i]; continue; }
    const int right = (v << 18) >> 18, up = (v - right) >> 14, down = (up << 18) >> 18, sx = x + right, sy = y + down;
    unsigned ink = 0;
    if (is < 2 && up == down && sx >= 0 && sx < w && sy >= 0 && sy < h) {
      const int a = sy * w + sx;
      if (is == 0 || (shapes && shaped(sky, a, w))) ink = sky[a];
    }
    out[i] = ink;
  }
}
