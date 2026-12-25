/* ONE HOLE, a trial: the bending again, four cells at a time and no guess about any of them; and the stars of the rings (`ringOf`, `starsOf`, `thrown`). The same sums in the same doubles and order. (Beside two.c, whose helpers it uses.) */
#include "two.c"
static inline V softs(V u) { u = wasm_f64x2_pmin(S(1), wasm_f64x2_pmax(S(0), u)); return wasm_f64x2_mul(wasm_f64x2_mul(u, u), wasm_f64x2_sub(S(3), wasm_f64x2_mul(S(2), u))); }
/** `old`: a copy of all the picture, which is kept one. */
EX(bend4) void bend4(u32 *px, u32 *old, int w, int h, const f64 *lens, int n) {
  for (int l = 0; l < n; l += 1) {
    const f64 cx = lens[l * 3], cy = lens[l * 3 + 1], ring = lens[l * 3 + 2]; if (!(ring >= 1)) continue;
    const f64 reach = ring * 3.2; int x0 = down(cx - reach), x1 = (int)__builtin_ceil(cx + reach), y0 = down(cy - reach), y1 = (int)__builtin_ceil(cy + reach), b0 = down(cy - reach * 1.1), b1 = (int)__builtin_ceil(cy + reach * 1.1);
    if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (b0 < 0) b0 = 0; if (x1 > w - 1) x1 = w - 1; if (y1 > h - 1) y1 = h - 1; if (b1 > h - 1) b1 = h - 1; if (x0 > x1 || y0 > y1) continue;
    const f64 e2 = ring * ring, from = ring * 1.6, from2 = from * from, r2 = reach * reach; const int fx = down(cx), fy = down(cy);
    const V zero = wasm_i32x4_splat(0), W = wasm_i32x4_splat(w), B0 = wasm_i32x4_splat(b0), BN = wasm_i32x4_splat(b1 - b0 + 1), C1 = wasm_i32x4_splat(71 * (int)2147483589u);
    for (int y = y0; y <= y1; y += 1) {
      const f64 dy = y + 0.5 - cy, dy2 = dy * dy; u32 *row = px + y * w; int xa = x0, xb = x1;
      { /* (The square's corners lie outside the round.) */ const f64 half = r2 - dy2; if (half <= 0) continue; const f64 e = __builtin_sqrt(half) + 2; if (cx - e > xa) xa = (int)(cx - e); if (cx + e < xb) xb = (int)(cx + e); }
      const V luckY = wasm_v128_xor(wasm_i32x4_splat((int)((u32)(y - fy) * 668265263u)), C1);
      for (int x = xa; x <= xb; x += 4) {
        const int left = xb - x + 1; const V last = left >= 4 ? wasm_i32x4_splat(-1) : wasm_i32x4_lt(wasm_i32x4_make(0, 1, 2, 3), wasm_i32x4_splat(left));
        V in[2], q[2], k[2], at[2], to[2], dx[2];
        for (int e = 0; e < 2; e += 1) {
          dx[e] = wasm_f64x2_sub(wasm_f64x2_make(x + 2 * e + 0.5, x + 2 * e + 1.5), S(cx)); const V t2 = wasm_f64x2_add(wasm_f64x2_mul(dx[e], dx[e]), S(dy2)); in[e] = wasm_v128_andnot(wasm_f64x2_lt(t2, S(r2)), wasm_f64x2_lt(t2, S(0.25)));
          V v = wasm_f64x2_div(S(e2), t2); const V outer = wasm_f64x2_gt(t2, S(from2)); if (wasm_v128_any_true(outer)) v = wasm_v128_bitselect(wasm_f64x2_mul(v, wasm_f64x2_sub(S(1), softs(wasm_f64x2_div(wasm_f64x2_sub(wasm_f64x2_sqrt(t2), S(from)), S(from))))), v, outer);
          q[e] = v; k[e] = wasm_f64x2_sub(S(1), v); at[e] = wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_floor(wasm_f64x2_add(S(cx), wasm_f64x2_mul(dx[e], k[e])))); to[e] = wasm_i32x4_trunc_sat_f64x2_zero(wasm_f64x2_floor(wasm_f64x2_add(S(cy), wasm_f64x2_mul(S(dy), k[e]))));
        }
        const V mine = wasm_v128_and(last, wasm_i32x4_shuffle(in[0], in[1], 0, 2, 4, 6)); if (!wasm_v128_any_true(mine)) continue;
        const V sx = wasm_i64x2_shuffle(at[0], at[1], 0, 2), sy = wasm_i64x2_shuffle(to[0], to[1], 0, 2), ok = wasm_v128_and(wasm_u32x4_lt(sx, W), wasm_u32x4_lt(wasm_i32x4_sub(sy, B0), BN)), i = wasm_v128_and(ok, wasm_i32x4_add(wasm_i32x4_mul(sy, W), sx));
        V ink = wasm_v128_and(ok, wasm_u32x4_make(old[wasm_i32x4_extract_lane(i, 0)], old[wasm_i32x4_extract_lane(i, 1)], old[wasm_i32x4_extract_lane(i, 2)], old[wasm_i32x4_extract_lane(i, 3)]));
        const V was = wasm_v128_load(row + x);
        if (!wasm_v128_any_true(ink)) { wasm_v128_store(row + x, wasm_v128_andnot(was, mine)); continue; }
        V u = wasm_v128_xor(wasm_i32x4_mul(wasm_i32x4_add(wasm_i32x4_splat(x - fx), wasm_i32x4_make(0, 1, 2, 3)), wasm_i32x4_splat(374761393)), luckY); u = wasm_i32x4_mul(wasm_v128_xor(u, wasm_u32x4_shr(u, 13)), wasm_i32x4_splat(1274126177)); u = wasm_v128_xor(u, wasm_u32x4_shr(u, 16)); u = wasm_i32x4_mul(u, wasm_i32x4_splat((int)2246822519u)); u = wasm_v128_xor(u, wasm_u32x4_shr(u, 13));
        V there[2], behind[2]; for (int e = 0; e < 2; e += 1) {
          const V one = S(1), m = wasm_f64x2_pmax(S(0.02), wasm_f64x2_abs(wasm_f64x2_sub(one, wasm_f64x2_mul(q[e], q[e])))), part = wasm_f64x2_pmin(one, wasm_f64x2_div(S(1.25), wasm_f64x2_div(one, m))), own = wasm_f64x2_mul(wasm_f64x2_convert_low_u32x4(e ? wasm_i64x2_shuffle(u, u, 1, 1) : u), S(1 / 4294967296.0));
          there[e] = wasm_v128_or(wasm_f64x2_ge(part, one), wasm_f64x2_lt(own, part)); behind[e] = wasm_f64x2_gt(wasm_f64x2_div(one, wasm_f64x2_pmax(S(0.02), wasm_f64x2_abs(k[e]))), S(3));
        }
        V shown = wasm_v128_and(ink, wasm_i32x4_shuffle(there[0], there[1], 0, 2, 4, 6)); const V deep = wasm_v128_and(wasm_v128_and(mine, wasm_i32x4_shuffle(behind[0], behind[1], 0, 2, 4, 6)), wasm_i32x4_ne(shown, zero));
        if (wasm_v128_any_true(deep)) { const int bits = wasm_i32x4_bitmask(deep); u32 s4[4]; f64 k4[4]; wasm_v128_store(s4, shown); wasm_v128_store(k4, k[0]); wasm_v128_store(k4 + 2, k[1]); for (int e = 0; e < 4; e += 1) if (bits >> e & 1) { const f64 d = x + e + 0.5 - cx, k1 = k4[e], slant = size(d) + size(dy), way = dy >= 0 ? 1 - d / slant : 3 + d / slant; if (!(luck(down(way / 4 * 24), down(down(cx + d * k1 - cx) / 4.0), 72 + down(dy * k1 / 4)) < 0.42)) s4[e] = 0; } shown = wasm_v128_load(s4); }
        wasm_v128_store(row + x, wasm_v128_bitselect(shown, was, mine));
      }
    }
    for (int y = y0; y <= y1; y += 1) { u32 *a = old + y * w, *b = px + y * w; int x = x0; for (; x + 3 <= x1; x += 4) wasm_v128_store(a + x, wasm_v128_load(b + x)); for (; x <= x1; x += 1) a[x] = b[x]; }
  }
}

/* ---------------- the stars */
#define RING 2.75
#define LIFE 0.012
#define LONGER 0.13
#define LAG 0.3
#define TURN 8.0
#define EVERY 1.6
#define FAR 8.0
#define SPEED 2.0
enum { STEPS = 32, PER = 24, EACH = 12, OF = 8 };
static f64 angle[STEPS + 1], ways[PER * PER + 2]; static int waysMade; static u32 heat[65];
static f64 *same; static int *slots, slotN, slotMost;
EX(heats) u32 *heats(void) { return heat; }
EX(stars0) void stars0(f64 *table, int *of, int most) { same = table; slots = of; slotMost = most; slotN = 0; }
static f64 sinTurn(f64 u) { f64 v = u - __builtin_floor(u + 0.5); if (v > 0.25) v = 0.5 - v; else if (v < -0.25) v = -0.5 - v; const f64 x = v * 6.283185307179586, q = x * x; return x * (1 + q * (-1.0 / 6 + q * (1.0 / 120 + q * (-1.0 / 5040 + q * (1.0 / 362880 - q / 39916800))))); }
static inline f64 cosTurn(f64 u) { return sinTurn(u + 0.25); }
static inline f64 root(f64 v) { return __builtin_sqrt(v); }
static inline f64 most(f64 a, f64 b) { return a > b ? a : b; }
static inline f64 least2(f64 a, f64 b) { return a < b ? a : b; }
static inline f64 inward(f64 u) { return soft(u * (0.45 + 0.55 * u)); }
static inline f64 turning(f64 rho) { return RING * root(RING) / (TURN * rho * root(rho)); }
static f64 rounds(f64 D) { angle[0] = 0; for (int k = 1; k <= STEPS; k += 1) { const f64 v = (k - 0.5) / STEPS, rho = most(1.2, D + (RING - D) * inward(v)); angle[k] = angle[k - 1] + turning(rho) * soft(v * 1.6) / STEPS; } return angle[STEPS]; }
static f64 wayRound(f64 D) { if (!waysMade) { for (int k = 0; k < PER * PER + 2; k += 1) ways[k] = rounds((f64)k / PER * ((f64)k / PER)); waysMade = 1; } const f64 v = least2(PER * PER, root(D) * PER); const int k = (int)v; return ways[k] + (ways[k + 1] - ways[k]) * (v - k); }
static inline f64 rnd(f64 v) { const f64 f = __builtin_floor(v); return v - f >= 0.5 ? f + 1 : f; }
static inline u32 mix(u32 a, u32 b, f64 part) { const f64 t = least2(1, most(0, part)); u32 out = 0xff000000u; for (int s = 0; s < 24; s += 8) { const f64 p = a >> s & 255, q = b >> s & 255; out |= (u32)rnd(p + (q - p) * t) << s; } return out; }
static inline u32 heated(u32 ink, f64 h) { return mix(ink, heat[(int)rnd(64 * c01(h))], soft(h * 3.2)); }
/* what a hole says: 0 x y r, 3 the plane (6), 9 hx hy, 11 feast, 12 off, 13 pulls: 0 no, 1 by the edge: 14 side w ex r drawn middle gone y */
static const f64 *H; static const float *line; static int tall;
static f64 *outX, *outY; static float *outZ, *outL; static u32 *outI; static int *outW, outN, outMost;
EX(dots) void dots(f64 *x, f64 *y, float *z, float *l, u32 *i, int *who, int n) { outX = x; outY = y; outZ = z; outL = l; outI = i; outW = who; outMost = n; outN = 0; }
EX(dotsN) int dotsN(void) { return outN; }
static inline void dot(f64 x, f64 y, f64 z, u32 ink, f64 light, int who) { if (!(light > 0.03) || outN >= outMost) return; outX[outN] = x; outY[outN] = y; outZ[outN] = (float)z; outL[outN] = (float)light; outI[outN] = ink; outW[outN++] = who; }
static f64 pull(f64 *px, f64 *py) {
  const f64 *p = H + 14; const int side = (int)p[0]; const f64 w = p[1], ex = p[2], r = p[3], drawn = p[4], middle = p[5], gone = p[6], y = p[7], e = (side == 1 ? *px : w - *px) - ex; if (drawn <= 0 && e > 4 * r) return 1;
  const f64 g = drawn * soft((middle * r + 2.6 * r - e) / (5.2 * r)), drew = e - g * most(0, e) * 0.62, to = ex + drew; *px = side == 1 ? to : w - to; *py += (y - *py) * 0.3 * g;
  f64 f = __builtin_floor(*py); if (!(f > 0)) f = 0; int row = f > tall - 1 ? tall - 1 : (int)f; const f64 over = drew + ex - line[row]; return (1 - drawn + drawn * soft(over / (1.1 * r))) * gone * (over > 0 ? 1 : 0);
}
static inline f64 sinceAll(f64 u, f64 fall, f64 beam) { return (u - 1 - 1.2 * LAG) * fall - (beam > 0 ? EVERY * 1.2 + FAR / (0.9 * SPEED) : 0); }
static inline int isOver(int id, int q, f64 least, f64 stay, f64 cycle) { const f64 l = luck(id, q, 6); return least > ((stay - q - luck(id, q, 8)) * 8 + 0.5 > 0 ? (LIFE + LONGER * l * l) * cycle : 1.1 * TURN); }
static int anyLeft(int id, f64 least, f64 stay, f64 all, f64 cycle) { for (int q = 0; q < all; q += 1) if (!isOver(id, q, least, stay, cycle)) return 1; return 0; }
static void starInto(f64 *o, int id, int q) { const f64 a = luck(id, q, 1), b = luck(id, q, 2), c = luck(id, q, 3), out = a < 0.22 ? a * 0.9 : (a - 0.22) / 0.78, rd = a < 0.22 ? b : (b < 0.5 ? 0 : 0.5) + 0.42 * out + 0.13 * (c - 0.5) + id * 0.37; o[0] = a; o[1] = b; o[2] = c; o[3] = out * cosTurn(rd); o[4] = out * sinTurn(rd); o[5] = 0.6 * (luck(id, q, 4) + luck(id, q, 5) - 1); o[6] = luck(id, q, 6); o[7] = luck(id, q, 8); }
static void thrown(int id, f64 beam, u32 ink, int q, f64 from, f64 now) {
  const f64 r = H[2], *p = H + 3, lump = __builtin_ceil(from / EVERY), age = now - (lump + 0.22 * luck(id, q, 11)) * EVERY; if (age <= 0) return; const f64 along = 0.7 + SPEED * age * (0.9 + 0.2 * luck(id, q, 12)), u = along / FAR; if (u >= 1) return;
  const f64 nx = p[1] * p[5] - p[2] * p[4], ny = p[2] * p[3] - p[0] * p[5], nz = p[0] * p[4] - p[1] * p[3], side = luck(id, q, 13) < 0.5 ? -1 : 1, all = 1.5 * (1 - u) * (1 - u) * (nz * side > 0 ? 1 : 0.6);
  for (int e = 0; e < 5; e += 1) { const f64 at = along + 0.5 * (luck(id, q, 20 + e) - 0.5) * (1 + along * 0.12), wide = 0.07 + 0.045 * at + 0.12 / r, g = wide * (luck(id, q, 30 + e) + luck(id, q, 40 + e) - 1), d = wide * (luck(id, q, 50 + e) + luck(id, q, 60 + e) - 1), bx = nx * side * at + p[0] * g + p[3] * d, by = ny * side * at + p[1] * g + p[4] * d; if (bx * bx + by * by < 1.2) continue; f64 X = H[0] + r * bx, Y = H[1] + r * by; const f64 light = all * (H[13] != 0 ? pull(&X, &Y) : 1); dot(X, Y, nz * side * at, heated(ink, 1 - 0.75 * u), light, id); }
}
static void starsOf(int id, f64 at, f64 fall, f64 dx, f64 dy, f64 big, u32 ink, f64 stars, f64 stay, f64 beam, f64 now, f64 cycle) {
  const f64 r = H[2], *P = H + 3, u = (now - at) / fall + 1; if (u < 0 || !(r > 0)) return; if (u - 1 - LAG > ((LIFE + LONGER) * cycle + (EVERY * 1.2 + FAR / SPEED)) / fall) return;
  const f64 sheet[6] = { 1, 0, 0, 0, P[4] < 0 ? -1 : 1, 0 }, D = most(0.3, root(dx * dx + dy * dy) / r), c0 = dx / r / D, s0 = dy / r / D * sheet[4]; const int falling = u - 1.3 * LAG < 1; const f64 stretch = soft(u * 1.1), room = 1 + 2.4 / most(1, r), away = most(0.45, 0.72 * (1 - soft((r - 6) / 40))), feast = H[11], brief = 1.1 * TURN;
  const f64 all = (u - 1 - 1.2 * LAG) * fall > brief ? least2(stars, __builtin_ceil(stay + 0.1)) : stars, least = sinceAll(u, fall, beam); if (least > 0 && !anyLeft(id, least, stay, all, cycle)) return;
  const f64 came = wayRound(D) * fall; if (falling) { rounds(D); const f64 scale = angle[STEPS] > 0 ? came / angle[STEPS] : 0; for (int k = 1; k <= STEPS; k += 1) angle[k] *= scale; }
  const f64 hx = H[9] / r, hy = H[10] / r, lean = luck(id, 77, 0), lc = cosTurn(lean), ls = sinTurn(lean); const u32 WHITE = 0xffffffffu; const u32 inks[3] = { mix(ink, WHITE, 0.45), ink, mix(ink, WHITE, 0.15) };
  f64 *table = 0, one[8]; if (all <= EACH && slotN < slotMost) { if (slots[id] < 0) { slots[id] = slotN++; for (int q = 0; q < EACH; q += 1) starInto(same + (slots[id] * EACH + q) * OF, id, q); } table = same + slots[id] * EACH * OF; }
  for (int q = 0; q < all; q += 1) {
    if (least > 0 && isOver(id, q, least, stay, cycle)) continue; const f64 *s = table ? table + q * OF : one; if (!table) starInto(one, id, q); const f64 l1 = s[0], l2 = s[1], l3 = s[2], gx = s[3], gy0 = s[4] * 0.45, ox = (gx * lc - gy0 * ls) * big, oy = (gx * ls + gy0 * lc) * big;
    const f64 ahead = -(ox * dx + oy * dy) / (most(1e-6, big) * D * r), own = u + stretch * LAG * (0.8 * ahead + 0.4 * (l2 + l3 - 1)), rho0 = RING + s[5]; f64 rho, turns, hot = 0, light = 1, on = 1;
    if (own < 1) { const f64 v = most(0, own); rho = D + (rho0 - D) * inward(v); int k = (int)__builtin_floor(v * STEPS); if (k > STEPS - 1) k = STEPS - 1; turns = angle[k] + (angle[k + 1] - angle[k]) * (v * STEPS - k); on = soft(v * 1.25); }
    else {
      const f64 age = (own - 1) * fall, l = s[6], kept = c01((stay - q - s[7]) * 8 + 0.5), life = kept > 0 ? (LIFE + LONGER * l * l) * cycle : brief * (0.5 + 0.5 * l), p0 = root(rho0), p1 = root(1.5), pace = (p0 - p1) / life;
      if (age >= life) { if (kept > 0 && luck(id, q, 7) < beam) thrown(id, beam, ink, q, now - (age - life), now); continue; }
      if (H[12] != 0 && (own - 1) * fall > 1.5) continue; const f64 p = p0 - pace * age; rho = p * p; turns = came + turning(1) / (2 * pace) * (1 / rho - 1 / rho0); hot = c01((RING + 0.6 - rho) / (RING + 0.6 - 1.5)) * soft(age / (0.4 * TURN)); light = soft((life - age) / (0.1 * life)); if (kept > 0 && kept < 1 && age > brief * 0.5) light *= kept;
    }
    const f64 c = cosTurn(turns), n = sinTurn(turns), a = rho * (c0 * c - s0 * n), b = rho * (s0 * c + c0 * n); f64 mid[6]; const f64 *f = on >= 1 ? P : on <= 0 ? sheet : mid; if (f == mid) for (int k = 0; k < 6; k += 1) mid[k] = sheet[k] + (P[k] - sheet[k]) * on;
    const f64 lift = 0.05 * (l3 - 0.5) * rho * on, keep = 1 - soft(own * 1.15); f64 x = a * f[0] + b * f[3] + ox * keep / r - lift * f[3] * 0.4 + hx * (1 - on), y = a * f[1] + b * f[4] + oy * keep / r + lift + hy * (1 - on); const f64 z = a * f[2] + b * f[5];
    if (z < 0) { const f64 beta = most(1e-4, root(x * x + y * y)), e2 = 2.2 * 2.2 * (-z / (-z + 4.5)), far = (beta + root(beta * beta + 4 * e2)) / 2; x *= far / beta; y *= far / beta; }
    x *= 1 + (room - 1) * on; y *= 1 + (room - 1) * on; const f64 toward = -(-n * (c0 * f[2] + s0 * f[5]) + c * (c0 * f[5] - s0 * f[2])); light *= least2(1, stars - q); const f64 glows = hot > 0 ? hot * (0.5 + 0.5 * feast) * (1.08 - 0.2 * toward) : 0;
    light *= 1 + on * on * on * ((0.5 - 0.5 * toward) * (0.5 - 0.5 * toward) * (1 - away) * 1.2 + away - 1); f64 X = H[0] + x * r, Y = H[1] + y * r; if (H[13] != 0) light *= pull(&X, &Y); if (!(light > 0.03)) continue;
    const u32 i = l1 < 0.22 ? inks[0] : l3 < 0.55 ? inks[1] : inks[2]; dot(X, Y, z, glows > 0 ? heated(i, glows) : i, least2(1, light), id);
  }
}
/** Which of a hole's meals are still to be seen, into `out`; how many. `ask`: f, fall (share), seconds, stay, off: 1 and beams reach no picture 2. */
EX(meals) int mealsOf(const float *beam, const int *who, const f64 *when, int from, int to, f64 f, f64 fall, f64 seconds, f64 stay, int off, f64 away, f64 beams, int *out) {
  int n = 0; for (int q = from; q < to; q += 1) { const f64 t = when[q]; if (off && (beam[q] <= 0 || away > beams) && f - t > fall * 0.5) continue; if (t < 0.25) continue; const f64 least = sinceAll((f - t) / fall + 1, fall * seconds, beam[q]); if (least > 1.1 * TURN && !anyLeft(who[q] + 1, least, stay, __builtin_ceil(stay + 0.1), seconds)) continue; out[n++] = q; }
  return n;
}
/** Those stars: `list` of meals with their inks (0: not to be drawn) and sizes; where each fell from in `fell`. */
EX(ring) void ring(const f64 *hole, const float *edge, int h, const float *beam, const int *who, const f64 *when, const int *list, int n, const u32 *ink, const f64 *big, const f64 *fell, f64 f, f64 fall, f64 seconds, f64 stay, f64 each, f64 ux, f64 uy) {
  H = hole; line = edge; tall = h; for (int k = 0; k < n; k += 1) { if (ink[k] == 0) continue; const int q = list[k]; const f64 s = big[k], stars = most(stay + 1, least2(1000, each + 3 * most(0, s * s - 1))); starsOf(who[q] + 1, when[q] * seconds, fall * seconds, fell[q * 2] * ux, fell[q * 2 + 1] * uy, s, ink[k], stars, stay, beam[q], f * seconds, seconds); }
}
