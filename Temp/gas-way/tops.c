/*
 * INTO A GAS WORLD, the blocks that are nothing but the tops far off (`levelsOf` and `topsBlock` in starfieldplus/gas/draw.ts), four cells at a time. The same sums in the same order, but in single numbers: a cell in some ten thousand falls on the other side of a step. Our own few sums, no library.
 * `tops.ts` lays all it reads into its memory; where a level's square keeps its tone, light and height in one word (`tops.ts` packs them): 10 bits of ink, 8 of light, 8 of height.
 */
#include <wasm_simd128.h>
typedef unsigned char u8;
typedef unsigned int u32;
#define SIDE 512
#define EDGE 511
#define MOST 11
extern unsigned char __heap_base;
/** One level: its squares, what stands where (tiles), its corner, how wide a tile is, whether it is there. */
typedef struct { const u32 *all; const u8 *stands; int x, y, tile, here; } Level;
static Level levels[MOST];
/** The picture: `tops.ts` names each. */
static double P[48];
enum { W, STEP, INV, X0, X1, Y0, Y1, COLS, BLACK, HR, HG, HB, MAPW, MAPH, CARVE, FINEST, HEIGHT, LX0, LY0, NARROW, DEEP, HOP, RING, INNER, OUTER, BLUR, DARK0, DARK1, TONES };
__attribute__((export_name("heap"))) u32 heap(void) { return ((u32)&__heap_base + 15) & ~15u; }
__attribute__((export_name("asks"))) double *asks(void) { return P; }
__attribute__((export_name("rungs"))) Level *rungs(void) { return levels; }
__attribute__((export_name("grow"))) int grow(u32 end) {
  u32 has = __builtin_wasm_memory_size(0) << 16;
  return end <= has || __builtin_wasm_memory_grow(0, (end - has + 65535) >> 16) != (unsigned long)-1;
}
/** Where the lists lie: the picture, the net's (`N_`), the blocks, the inks (four numbers each), the ringlets and their sums. */
static u32 *px;
static float *net[12];
static const int *list;
static const float *ink, *ringlet, *sums;
enum { N_X, N_Y, N_L, N_T, N_Q, N_FR, N_FG, N_FB, N_R, N_G, N_B, N_A };
__attribute__((export_name("lies"))) void lies(u32 pixels, u32 nets, u32 each, u32 blocks, u32 inks, u32 ringlets, u32 ringsums) {
  px = (u32 *)pixels; list = (const int *)blocks; ink = (const float *)inks; ringlet = (const float *)ringlets; sums = (const float *)ringsums;
  for (int n = 0; n < 12; n += 1) net[n] = (float *)(nets + n * each);
}
#define F(v) wasm_f32x4_splat(v)
#define I(v) wasm_i32x4_splat(v)
#define ADD(a, b) wasm_f32x4_add(a, b)
#define SUB(a, b) wasm_f32x4_sub(a, b)
#define MUL(a, b) wasm_f32x4_mul(a, b)
#define MAXF(a, b) wasm_f32x4_pmax(a, b)
#define PICK(a, b, m) wasm_v128_bitselect(a, b, m)
#define INT(v) wasm_i32x4_trunc_sat_f32x4(v)
#define AND(a, b) wasm_v128_and(a, b)
#define OR(a, b) wasm_v128_or(a, b)
static const float BAY[16] = { 0.5f/16, 8.5f/16, 2.5f/16, 10.5f/16, 12.5f/16, 4.5f/16, 14.5f/16, 6.5f/16, 3.5f/16, 11.5f/16, 1.5f/16, 9.5f/16, 15.5f/16, 7.5f/16, 13.5f/16, 5.5f/16 };
/** The pattern and its three other turnings, for four cells beginning at each place of a row: `[which][row * 4 + at]`. */
static v128_t bays[4][16];
static int readied;
static void ready(void) {
  readied = 1;
  for (int row = 0; row < 4; row += 1) for (int at = 0; at < 4; at += 1) {
    float v[4][4];
    for (int k = 0; k < 4; k += 1) {
      const int n = row * 4 + ((at + k) & 3);
      v[0][k] = BAY[n]; v[1][k] = BAY[((n + 1) & 3) + (((n >> 2) + 2) & 3) * 4]; v[2][k] = BAY[((n >> 2) & 3) + (((n & 3) + 1) & 3) * 4]; v[3][k] = BAY[((n + 2) & 3) + (((n >> 2) + 1) & 3) * 4];
    }
    for (int m = 0; m < 4; m += 1) bays[m][row * 4 + at] = wasm_v128_load(v[m]);
  }
}
static inline double mind(double a, double b) { return a < b ? a : b; }
static inline double maxd(double a, double b) { return a > b ? a : b; }
static inline double absd(double a) { return __builtin_fabs(a); }
static inline int floori(double v) { return (int)__builtin_floor(v); }
/*
 * The blocks of nothing but the sky's own haze (`skyBlock` in draw.ts), a cell at a time and in double numbers, the same sums in the same order: the same picture to the last cell.
 * `skylies`: where their list lies, and draw.ts's own tables: the light's steps by its root (`ROOT`), how light each is (`TONE`), the two patterns (`BAYER`, `AIRY`).
 */
static const int *skylist; static const float *ROOT, *BAYER, *AIRY; static const double *TONE;
__attribute__((export_name("skylies"))) void skylies(u32 blocks, u32 root, u32 tone, u32 bayer, u32 airy) { skylist = (const int *)blocks; ROOT = (const float *)root; TONE = (const double *)tone; BAYER = (const float *)bayer; AIRY = (const float *)airy; }
static inline u32 inkof(double r, double g, double b, double kr, double kg, double kb) { return 0xff000000u | (u32)(int)(b > kb ? b : kb) << 16 | (u32)(int)(g > kg ? g : kg) << 8 | (u32)(int)(r > kr ? r : kr); }
static inline u32 between(u32 a, u32 b, double f) { return 0xff000000u | (u32)(int)((a >> 16 & 255) * (1 - f) + (b >> 16 & 255) * f) << 16 | (u32)(int)((a >> 8 & 255) * (1 - f) + (b >> 8 & 255) * f) << 8 | (u32)(int)((a & 255) * (1 - f) + (b & 255) * f); }
__attribute__((export_name("skies"))) void skies(int many, u32 black, u32 ground) {
  const int w = (int)P[W], step = (int)P[STEP], x0 = (int)P[X0], x1 = (int)P[X1], y0 = (int)P[Y0], y1 = (int)P[Y1], cols = (int)P[COLS];
  const double inv = P[INV], kr = black & 255, kg = black >> 8 & 255, kb = black >> 16 & 255;
  const float *R = net[N_R], *G = net[N_G], *B = net[N_B], *A = net[N_A];
  for (int n0 = 0; n0 < many; n0 += 1) {
    const int g = skylist[n0], j = g / cols, bx = x0 + (g - j * cols) * step, by = y0 + j * step, xe = bx + step - 1 < x1 ? bx + step - 1 : x1, ye = by + step - 1 < y1 ? by + step - 1 : y1, g1 = g + 1, g2 = g + cols, g3 = g2 + 1;
    const double r = ((double)R[g] + R[g1] + R[g2] + R[g3]) / 4, gr = ((double)G[g] + G[g1] + G[g2] + G[g3]) / 4, b = ((double)B[g] + B[g1] + B[g2] + B[g3]) / 4, most = maxd(maxd(r, gr), maxd(b, 1e-6)), cr = r / most, cg = gr / most, cb = b / most;
    const double s0 = maxd(R[g], maxd(G[g], B[g])), s1 = maxd(R[g1], maxd(G[g1], B[g1])), s2 = maxd(R[g2], maxd(G[g2], B[g2])), s3 = maxd(R[g3], maxd(G[g3], B[g3]));
    for (int y = by; y <= ye; y += 1) {
      const double ty = (y - by) * inv, uy = 1 - ty, aa = A[g] * uy + A[g2] * ty, ad = (A[g1] * uy + A[g3] * ty - aa) * inv, sa = s0 * uy + s2 * ty, sd = (s1 * uy + s3 * ty - sa) * inv;
      const float *bay = BAYER + ((y & 3) << 2), *airy = AIRY + ((y & 7) << 3); u32 *line = px + y * w;
      const double half = (xe - bx) / 2.0, mid = aa + ad * half, full = sa + sd * half, light = mid < 0.97 ? full / maxd(1e-3, mid) : full;
      if (light < 0.5) { for (int x = bx; x <= xe; x += 1) { const double hides = aa + ad * (x - bx); if (hides >= 0.97 || airy[x & 7] < hides) line[x] = black; } continue; }
      const double q = ROOT[light >= 255 ? 1024 : (int)(light * 4.0157)]; const int n = (int)q; const double k0 = TONE[n], k1 = TONE[n + 1], from = 1 - (q - n);
      const u32 low = inkof(cr * k0, cg * k0, cb * k0, kr, kg, kb), high = inkof(cr * k1, cg * k1, cb * k1, kr, kg, kb);
      const double f0 = (mid - 0.35) * 1.6, f = mid < 0.35 ? 0 : f0 > 1 ? 1 : f0 * f0; const u32 over = f > 0 ? between(ground, low, f) : 0, overs = f > 0 ? between(ground, high, f) : 0;
      for (int x = bx; x <= xe; x += 1) {
        const double hides = aa + ad * (x - bx); const int up = bay[x & 3] >= from;
        if (hides >= 0.97 || airy[x & 7] < hides) line[x] = up ? high : low;
        else if (f > 0) { const u32 was = line[x]; line[x] = was == 0 ? (up ? overs : over) : between(was, up ? high : low, f); }
      }
    }
  }
}
static int fits(int l, double a, double b, double c, double d) {
  const Level *v = &levels[l]; const double s = 1 << l;
  return v->here && (a - 1) * s >= v->x && (b + 2) * s < v->x + SIDE && (c - 1) * s >= v->y && (d + 2) * s < v->y + SIDE;
}
/** `calm` (skin.ts). */
static int calm(const Level *v, double s, double x0, double x1, double y0, double y1, double dx, double dy, double top) {
  const int many = SIDE >> v->tile; const double k = s / (1 << v->tile), wide = (x1 - x0) * k, high = (y1 - y0) * k;
  if (v->stands == 0 || wide > 5 || high > 5) return 0;
  const double steps = __builtin_ceil(maxd(absd(dx), absd(dy)) * k);
  for (double n = 0; n <= steps; n += 1) {
    const double u = steps == 0 ? 0 : n / steps, over = maxd(0, u - 1 / steps) * top;
    const int ax = floori((x0 + dx * u) * k), bx = floori((x1 + dx * u) * k), ay = floori((y0 + dy * u) * k), by = floori((y1 + dy * u) * k);
    for (int b = ay; b <= by; b += 1) for (int a = ax; a <= bx; a += 1) if (v->stands[(b & (many - 1)) * many + (a & (many - 1))] > over) return 0;
  }
  return 1;
}
/** How much light the ring lets through at `d` (`ringLets`). */
static float upto(float at) { if (at <= 0) return 0; if (at >= 340) return sums[340]; const int i = (int)at; return sums[i] + ringlet[i] * (at - (float)i); }
static float lets(float d) {
  const float per = 340 / (float)(P[OUTER] - P[INNER]), n = (d - (float)P[INNER]) * per, h = (float)P[BLUR] * per, half = h > 0.5f ? h : 0.5f;
  if (n + half <= 0 || n - half >= 340) return 1;
  const float v = 0.9f * (upto(n + half) - upto(n - half)) / (2 * half);
  return 1 - (v < 0.85f ? v : 0.85f);
}
/** A number from 0 to a million, its rest cut off (the quick way: a plain cut asks after numbers that are none, and there are none here). */
#define CUT(v) wasm_i32x4_sub(ADD(SUB(v, F(0.49999f)), F(12582912)), I(0x4b400000))
/** The light in steps, evener to the eye by its root (`ROOT`, `TONE`): how light the step is that a light is on. */
static inline v128_t toned(v128_t light, v128_t bay, float tones) {
  const v128_t at = SUB(ADD(SUB(MUL(light, F(4.0157f)), F(0.49999f)), F(12582912)), F(12582912)), root = MUL(wasm_f32x4_sqrt(MUL(at, F(1.0f / 1024))), F(tones));
  const v128_t up = wasm_f32x4_pmin(F(1), wasm_f32x4_div(wasm_f32x4_floor(ADD(root, bay)), F(tones)));
  return MUL(MUL(up, up), F(255));
}
static inline v128_t packed(v128_t r, v128_t g, v128_t b, v128_t kr, v128_t kg, v128_t kb) {
  return OR(OR(I((int)0xff000000), wasm_i32x4_shl(CUT(MAXF(b, kb)), 16)), OR(wasm_i32x4_shl(CUT(MAXF(g, kg)), 8), CUT(MAXF(r, kr))));
}
static const int ONLY[5][4] = { { 0, 0, 0, 0 }, { -1, 0, 0, 0 }, { -1, -1, 0, 0 }, { -1, -1, -1, 0 }, { -1, -1, -1, -1 } };
static const float ALONG[4] = { 0, 1, 2, 3 };

__attribute__((export_name("tops"))) void tops(int many) {
  if (!readied) ready();
  const int w = (int)P[W], step = (int)P[STEP], x0 = (int)P[X0], x1 = (int)P[X1], y0 = (int)P[Y0], y1 = (int)P[Y1], cols = (int)P[COLS], mapw = (int)P[MAPW], maph = (int)P[MAPH], black = (int)P[BLACK];
  const double inv = P[INV], carve = P[CARVE]; const float tones = (float)P[TONES];
  const v128_t kr = F(black & 255), kg = F(black >> 8 & 255), kb = F(black >> 16 & 255), BLACKS = I(black), CARVES = F(carve), along = wasm_v128_load(ALONG);
  const float *X = net[N_X], *Y = net[N_Y], *L = net[N_L], *T = net[N_T], *Q = net[N_Q], *FR = net[N_FR], *FG = net[N_FG], *FB = net[N_FB];
  for (int b = 0; b < many; b += 1) {
    const int g = list[b], j = g / cols, bx = x0 + (g - j * cols) * step, by = y0 + j * step, xe = bx + step - 1 < x1 ? bx + step - 1 : x1, ye = by + step - 1 < y1 ? by + step - 1 : y1, g1 = g + 1, g2 = g + cols, g3 = g2 + 1;
    // Which two levels it is read from (`levelsOf`).
    const double ax = X[g], bx1 = X[g1], cx = X[g2], dx = X[g3], ay = Y[g], by1 = Y[g1], cy = Y[g2], dy = Y[g3];
    const double least = mind(mind(ax, bx1), mind(cx, dx)), most = maxd(maxd(ax, bx1), maxd(cx, dx)), low = mind(mind(ay, by1), mind(cy, dy)), high = maxd(maxd(ay, by1), maxd(cy, dy));
    const double f = maxd(0, mind(P[FINEST], L[g]));
    int l1 = (int)f, l2 = l1 + 1 < MOST - 1 ? l1 + 1 : MOST - 1;
    const float share = (float)(f - l1);
    while (l1 > 0 && !fits(l1, least, most, low, high)) l1 -= 1;
    while (l2 > l1 && !fits(l2, least, most, low, high)) l2 -= 1;
    const double k1 = 1 << l1, k2 = 1 << l2;
    int stood = 0; double v0 = 0, v1 = 0;
    if (carve > 0) {
      const double ex = (P[LX0] - (least + most) / 2) * P[NARROW], ey = P[LY0] - (low + high) / 2, ground = __builtin_sqrt(ex * ex + ey * ey) + 1e-6, gd = ground * P[DEEP], lie = (carve * mind(3.2, gd / maxd(1e-6, P[HEIGHT] + gd * gd / 2) * (1 + gd * gd))) / ground;
      v0 = (ex * lie) / P[NARROW]; v1 = ey * lie;
      stood = l2 > 1 && (l1 > 5 || !calm(&levels[l1 > 0 ? l1 : l2], l1 > 0 ? k1 : k2, least, most, low, high, v0 * 0.95, v1 * 0.95, 240));
    }
    // What is one for so small a block (`topsBlock`).
    const float tt = (T[g] + T[g1] + T[g2] + T[g3]) / 4, own = 1 - tt, f0 = FG[g], f1 = FG[g1], f2 = FG[g2], f3 = FG[g3], lr = (FR[g] + FR[g1] + FR[g2] + FR[g3]) / 4, lg = (f0 + f1 + f2 + f3) / 4, lb = (FB[g] + FB[g1] + FB[g2] + FB[g3]) / 4;
    const float even = lg > 0.004f ? 1 / lg : 0; const int slopes = __builtin_fabsf(f0 - f3) + __builtin_fabsf(f1 - f2) > lg * 0.03f;
    const int shaded = P[RING] > 0 && maxd(maxd(Q[g], Q[g1]), maxd(Q[g2], Q[g3])) > P[DARK0] && mind(mind(Q[g], Q[g1]), mind(Q[g2], Q[g3])) < P[DARK1];
    const v128_t br = F(own * lr), bg = F(own * lg), bb = F(own * lb), ar = F((float)P[HR] * tt * lr), ag = F((float)P[HG] * tt * lg), ab = F((float)P[HB] * tt * lb);
    // (Counted from the block's own corner, or single numbers would not hold a square of the finest level.)
    const double ox1 = __builtin_floor(ax * k1), oy1 = __builtin_floor(ay * k1), ox2 = __builtin_floor(ax * k2), oy2 = __builtin_floor(ay * k2);
    const v128_t second_x = F(ax * k2 - ox2 + k2 * 0.5 - 0.5), second_y = F(ay * k2 - oy2 + k2 * 0.5 - 0.5), first_x = F(ax * k1 - ox1 + k1 * 0.5 - 0.5), first_y = F(ay * k1 - oy1 + k1 * 0.5 - 0.5);
    const v128_t cx1 = I((int)ox1), cy1 = I((int)oy1), cx2 = I((int)ox2), cy2 = I((int)oy2), K1 = F(k1), K2 = F(k2), SHARE = F(share), EDGES = I(EDGE);
    const u32 *all1 = levels[l1].all, *all2 = levels[l2].all;
    // (Everything goes on evenly from corner to corner: along the row, and down.)
    const float xa = (bx1 - ax) * inv, xb = (cx - ax) * inv, xc = (dx - bx1 - cx + ax) * inv * inv, ya = (by1 - ay) * inv, yb = (cy - ay) * inv, yc = (dy - by1 - cy + ay) * inv * inv, iv = inv;
    const float d0 = slopes ? f0 * even : 1, da = slopes ? (f1 - f0) * even * iv : 0, db = slopes ? (f2 - f0) * even * iv : 0, dc = slopes ? (f3 - f1 - f2 + f0) * even * iv * iv : 0;
    for (int x = bx; x <= xe; x += 4) {
      const int left = xe - x + 1; const v128_t f4 = ADD(F(x - bx), along), xx0 = MUL(F(xa), f4), xx1 = ADD(F(xb), MUL(F(xc), f4)), yy0 = MUL(F(ya), f4), yy1 = ADD(F(yb), MUL(F(yc), f4)), day0 = ADD(F(d0), MUL(F(da), f4)), day1 = ADD(F(db), MUL(F(dc), f4));
      for (int y = by; y <= ye; y += 1) {
        const int row = ((y & 3) << 2) + (x & 3); const v128_t fy = F(y - by), bay = bays[0][row], bay3 = bays[2][row];
        const v128_t second = wasm_f32x4_gt(SHARE, bays[1][row]), s = PICK(K2, K1, second);
        const v128_t mx = ADD(ADD(MUL(ADD(xx0, MUL(xx1, fy)), s), PICK(second_x, first_x, second)), bay), my = ADD(ADD(MUL(ADD(yy0, MUL(yy1, fy)), s), PICK(second_y, first_y, second)), bay3);
        const v128_t cornerx = PICK(cx2, cx1, second), cornery = PICK(cy2, cy1, second);
        v128_t at = OR(wasm_i32x4_shl(AND(wasm_i32x4_add(cornery, INT(wasm_f32x4_floor(my))), EDGES), 9), AND(wasm_i32x4_add(cornerx, INT(wasm_f32x4_floor(mx))), EDGES));
        const u32 sec = wasm_i32x4_bitmask(second);
        if (l1 == 0) {
          // (The whole ball has no window: it goes round, and ends at the poles.)
          const v128_t ny = wasm_i32x4_max(I(0), wasm_i32x4_min(I(maph - 1), wasm_i32x4_add(cornery, INT(wasm_f32x4_floor(my))))), nx = AND(wasm_i32x4_add(cornerx, INT(wasm_f32x4_floor(mx))), I(mapw - 1)), whole = wasm_i32x4_add(wasm_i32x4_mul(ny, I(mapw)), nx);
          at = l2 == 0 ? whole : PICK(at, whole, second);
        }
        if (stood) {
          // (`topsAt`: the first thing that stands as high as the line is there.)
          const v128_t vx = MUL(s, F(v0 / 255)), vy = MUL(s, F(v1 / 255)), hop = F(P[HOP]);
          v128_t z = SUB(F(240), MUL(SUB(F(0.75f), MUL(F(0.75f), bays[3][row])), hop)), asks = wasm_f32x4_ge(s, F(4));
          const int t1 = levels[l1].tile, t2 = levels[l2].tile; const u8 *s1 = levels[l1].stands, *s2 = levels[l2].stands;
          for (;;) {
            asks = AND(asks, wasm_f32x4_gt(z, F(0)));
            u32 who = wasm_i32x4_bitmask(asks);
            if (who == 0) break;
            const v128_t ny = AND(wasm_i32x4_add(cornery, INT(wasm_f32x4_floor(ADD(my, MUL(vy, z))))), EDGES), nx = AND(wasm_i32x4_add(cornerx, INT(wasm_f32x4_floor(ADD(mx, MUL(vx, z))))), EDGES);
            int nys[4], nxs[4], ats[4], did[4] = { 0, 0, 0, 0 }; float zs[4];
            wasm_v128_store(nys, ny); wasm_v128_store(nxs, nx); wasm_v128_store(zs, z); wasm_v128_store(ats, at);
            int any = 0;
            for (; who; who &= who - 1) {
              const int n = __builtin_ctz(who), two = sec >> n & 1, tile = two ? t2 : t1;
              if ((two ? s2 : s1)[(nys[n] >> tile) * (SIDE >> tile) + (nxs[n] >> tile)] < zs[n]) continue;
              const int q = nys[n] * SIDE + nxs[n];
              if (((two ? all2 : all1)[q] >> 18) >= zs[n]) { ats[n] = q; did[n] = -1; any = 1; }
            }
            if (any) { at = wasm_v128_load(ats); asks = wasm_v128_andnot(asks, wasm_v128_load(did)); }
            z = SUB(z, hop);
          }
        }
        int a[4]; wasm_v128_store(a, at);
        const u32 w0 = (sec & 1 ? all2 : all1)[a[0]], w1 = (sec & 2 ? all2 : all1)[a[1]], w2 = (sec & 4 ? all2 : all1)[a[2]], w3 = (sec & 8 ? all2 : all1)[a[3]];
        const v128_t words = wasm_u32x4_make(w0, w1, w2, w3), i0 = wasm_v128_load(ink + (w0 & 1023) * 4), i1 = wasm_v128_load(ink + (w1 & 1023) * 4), i2 = wasm_v128_load(ink + (w2 & 1023) * 4), i3 = wasm_v128_load(ink + (w3 & 1023) * 4);
        const v128_t p = wasm_i32x4_shuffle(i0, i1, 0, 4, 1, 5), q = wasm_i32x4_shuffle(i2, i3, 0, 4, 1, 5), u = wasm_i32x4_shuffle(i0, i1, 2, 6, 3, 7), v = wasm_i32x4_shuffle(i2, i3, 2, 6, 3, 7);
        const v128_t ir = wasm_i64x2_shuffle(p, q, 0, 2), ig = wasm_i64x2_shuffle(p, q, 1, 3), ib = wasm_i64x2_shuffle(u, v, 0, 2);
        const v128_t lit = wasm_f32x4_convert_i32x4(AND(wasm_u32x4_shr(words, 10), I(255)));
        v128_t li = MUL(ADD(F(1), MUL(SUB(MUL(lit, F(0.0078125f)), F(1)), CARVES)), ADD(day0, MUL(day1, fy)));
        if (shaded) { const float ty = (y - by) * iv, uy = 1 - ty, met = Q[g] * uy + Q[g2] * ty, metd = (Q[g1] * uy + Q[g3] * ty - met) * iv, m = met + metd * (x - bx); li = MUL(li, wasm_f32x4_make(lets(m), lets(m + metd), lets(m + metd * 2), lets(m + metd * 3))); }
        const v128_t r = MUL(ADD(MUL(ir, br), ar), li), gr = MUL(ADD(MUL(ig, bg), ag), li), bl = MUL(ADD(MUL(ib, bb), ab), li), light = MAXF(MAXF(r, gr), bl);
        const v128_t k = wasm_f32x4_div(toned(wasm_f32x4_pmin(light, F(255)), bay, tones), light);
        const v128_t out = PICK(BLACKS, packed(MUL(r, k), MUL(gr, k), MUL(bl, k), kr, kg, kb), wasm_f32x4_lt(light, F(0.5f)));
        u32 *to = px + y * w + x;
        wasm_v128_store(to, left >= 4 ? out : PICK(out, wasm_v128_load(to), wasm_v128_load(ONLY[left])));
      }
    }
  }
}
