/* ONE HOLE, a trial: the bending of the sky (`bendCells`) and the counting of the dust (`dustOf`), the same sums in the same doubles and order. */
#include <wasm_simd128.h>
typedef unsigned int u32; typedef unsigned char u8; typedef double f64; typedef v128_t V;
#define EX(n) __attribute__((export_name(#n)))
extern u8 __heap_base; static u32 top;
EX(reset) void reset(void) { top = ((u32)&__heap_base + 15) & ~15u; }
EX(room) u32 room(u32 b) { u32 at = top; top += (b + 15) & ~15u; u32 has = __builtin_wasm_memory_size(0) << 16; if (top > has && __builtin_wasm_memory_grow(0, (top - has + 65535) >> 16) == (unsigned long)-1) return 0; return at; }
static inline f64 luck(int a, int b, int c) { u32 h = (u32)a * 374761393u ^ (u32)b * 668265263u ^ (u32)c * 2147483589u; h = (h ^ h >> 13) * 1274126177u; h ^= h >> 16; h *= 2246822519u; return (h ^ h >> 13) / 4294967296.0; }
static inline f64 c01(f64 v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
static inline f64 soft(f64 v) { f64 u = c01(v); return u * u * (3 - 2 * u); }
static inline f64 size(f64 v) { return v < 0 ? -v : v; }
static inline int down(f64 v) { return (int)__builtin_floor(v); }
#define S(x) wasm_f64x2_splat(x)
/** px: the picture; old: room for as much; lens: x, y, half width of the ring of light, each. */
EX(bend) void bend(u32 *px, u32 *old, int w, int h, const f64 *lens, int n) {
  for (int l = 0; l < n; l += 1) {
    const f64 cx = lens[l * 3], cy = lens[l * 3 + 1], ring = lens[l * 3 + 2]; if (!(ring >= 1)) continue;
    const f64 reach = ring * 3.2; int x0 = down(cx - reach), x1 = (int)__builtin_ceil(cx + reach), y0 = down(cy - reach), y1 = (int)__builtin_ceil(cy + reach), b0 = down(cy - reach * 1.1), b1 = (int)__builtin_ceil(cy + reach * 1.1);
    if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (b0 < 0) b0 = 0; if (x1 > w - 1) x1 = w - 1; if (y1 > h - 1) y1 = h - 1; if (b1 > h - 1) b1 = h - 1; if (x0 > x1 || y0 > y1) continue;
    /* (Only its own square is changed: what is asked for outside it is still on the picture.) */
    for (int y = y0; y <= y1; y += 1) { u32 *a = old + y * w, *b = px + y * w; int x = x0; for (; x + 3 <= x1; x += 4) wasm_v128_store(a + x, wasm_v128_load(b + x)); for (; x <= x1; x += 1) a[x] = b[x]; }
    const f64 e2 = ring * ring, from = ring * 1.6, from2 = from * from, r2 = reach * reach; const int fx = down(cx), fy = down(cy);
    for (int y = y0; y <= y1; y += 1) {
      const f64 dy = y + 0.5 - cy, dy2 = dy * dy; u32 *row = px + y * w;
      for (int x = x0; x <= x1; x += 2) {
        const V dx = wasm_f64x2_sub(wasm_f64x2_make(x + 0.5, x + 1.5), S(cx)), t2 = wasm_f64x2_add(wasm_f64x2_mul(dx, dx), S(dy2)); int in = wasm_i64x2_bitmask(wasm_v128_andnot(wasm_f64x2_lt(t2, S(r2)), wasm_f64x2_lt(t2, S(0.25)))); if (x == x1) in &= 1; if (!in) continue;
        V q = wasm_f64x2_div(S(e2), t2); const V outer = wasm_f64x2_gt(t2, S(from2));
        if (wasm_v128_any_true(outer)) { V u = wasm_f64x2_div(wasm_f64x2_sub(wasm_f64x2_sqrt(t2), S(from)), S(from)); u = wasm_f64x2_pmin(S(1), wasm_f64x2_pmax(S(0), u)); u = wasm_f64x2_mul(wasm_f64x2_mul(u, u), wasm_f64x2_sub(S(3), wasm_f64x2_mul(S(2), u))); q = wasm_v128_bitselect(wasm_f64x2_mul(q, wasm_f64x2_sub(S(1), u)), q, outer); }
        const V k = wasm_f64x2_sub(S(1), q), X = wasm_f64x2_add(S(cx), wasm_f64x2_mul(dx, k)), Y = wasm_f64x2_add(S(cy), wasm_f64x2_mul(S(dy), k)), at = wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_floor(X)), to = wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_floor(Y));
        for (int e = 0; e < 2; e += 1) {
          if (!(in >> e & 1)) continue; const int sx = e ? wasm_i32x4_extract_lane(at, 1) : wasm_i32x4_extract_lane(at, 0), sy = e ? wasm_i32x4_extract_lane(to, 1) : wasm_i32x4_extract_lane(to, 0), a = x + e;
          u32 ink = 0; if (sx >= 0 && sx < w && sy >= b0 && sy <= b1) ink = sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1 ? old[sy * w + sx] : px[sy * w + sx];
          if (ink == 0) { row[a] = 0; continue; }
          const f64 q1 = e ? wasm_f64x2_extract_lane(q, 1) : wasm_f64x2_extract_lane(q, 0), k1 = 1 - q1, d = a + 0.5 - cx; f64 m = size(1 - q1 * q1), v = size(k1); const f64 spread = 1 / (m > 0.02 ? m : 0.02), lng = 1 / (v > 0.02 ? v : 0.02); f64 part = 1.25 / spread; if (part > 1) part = 1;
          int there = part >= 1 || luck(a - fx, y - fy, 71) < part;
          if (there && lng > 3) { const f64 slant = size(d) + size(dy), way = dy >= 0 ? 1 - d / slant : 3 + d / slant; there = luck(down(way / 4 * 24), down(down(cx + d * k1 - cx) / 4.0), 72 + down(dy * k1 / 4)) < 0.42; }
          row[a] = there ? ink : 0;
        }
      }
    }
  }
}
/** The grains of dust, each with all its copies; `xa` to `xb`: the ways that can fall on the picture; `low`, `high`: the least and the most a place across is drawn together there. */
EX(dust) void dust(float *sum, const float *gx, const float *gy, const u8 *in, const u8 *by, int hole, int from, int step, int n, const float *falls, f64 per, int side, f64 shell, int rows, f64 s, f64 at, f64 dn, f64 edge, f64 wide, int w, int h, f64 xa, f64 xb, f64 low, f64 high) {
  for (int i = from; i < n; i += step) {
    if (in[i] == 1 && by[i] == hole) continue; const f64 far = 4.5 + (side == 1 ? gx[i] : 1.0 - gx[i]);
    for (int row = -rows; row <= rows; row += 1) {
      const f64 Y = gy[i] - 0.25 + row * 0.5, a = Y * low * s + dn, b = Y * high * s + dn; if ((a < -1 && b < -1) || (a > h + 1 && b > h + 1)) continue;
      f64 X = far + (Y > 0.25 ? 1.63 * (Y - 0.25) : Y < -0.25 ? 1.21 * (Y + 0.25) : 0); X -= __builtin_floor(X - 3.6);
      for (; X <= 6.5; X += 1) {
        if (X < xa) continue; if (X > xb) break; if (X <= shell || !(X <= 6.25 || X <= 6.5 - 0.25 * luck(i, row, 33))) continue;
        const f64 v = (X - 3.6) * per; const int k = (int)v; const f64 r = falls[k] + ((f64)falls[k + 1] - falls[k]) * (v - k), x = r * s + at, y = Y * r / X * s + dn; if (!(x >= 0 && x < w && y >= 0 && y < h)) continue;
        const f64 t = wide > 0 ? 1 - (r - edge) / wide : -9; float *c = sum + (int)y * w + (int)x; *c = (float)(*c + (t > 0.36 ? 1 - soft((t - 0.36) / 0.16) : 1));
      }
    }
  }
}
