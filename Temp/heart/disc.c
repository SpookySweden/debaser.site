/*
 * A GREAT HOLE'S DISC (`drawGrand` in starfieldplus/grand.ts): its blocks of cells, between lines of sight laid there. The same sums as `block`, `blockEmpty`, `layPairs`, `layFours`, `matterAt` and `layVeils`, in the same order and
 * the same doubles (no sine, no cosine: only + - * / and rounding down), so the same cells in every browser. A block its corners do not tell enough of is left to grand.ts, and named. Our own sums, no library.
 */
typedef unsigned int u32;
typedef unsigned char u8;
#define EXPORT(n) __attribute__((export_name(n)))
enum { NODE = 10, BLOCK = 8, BANDS = 128, ROUND = 1024, WAVES = 256, BY_U = 1024, SHADES = 48, VEIL = 64 };
static float noise[BANDS * ROUND], grainRoof[BANDS * ROUND], wave[BANDS * WAVES], laneRoof[BANDS * WAVES], fallen[BANDS], turned[BANDS], veiledAt[VEIL * VEIL], veiledBy[VEIL * VEIL];
static double levels[16], asks;
static u8 bandOfU[BY_U + 1];
static u32 shades[SHADES + 1], lights[SHADES + 1], veils[SHADES + 1];
extern u8 __heap_base;
static u32 *px;
static float *nodes;
static int *left;
EXPORT("table") const void *table(int n) {
  static void *const all[] = { noise, grainRoof, wave, laneRoof, fallen, turned, veiledAt, veiledBy, levels, &asks, bandOfU, shades, lights, veils };
  return all[n];
}
/** Room for the picture, the lines of sight (numbers) and the blocks left; where it is, one after another. 0: none to be had. */
EXPORT("make") u32 make(u32 cells, u32 numbers, u32 blocks) {
  u32 at = ((u32)&__heap_base + 15) & ~15u, end = at + (cells + numbers + blocks) * 4, has = __builtin_wasm_memory_size(0) << 16;
  if (end > has && __builtin_wasm_memory_grow(0, (end - has + 65535) >> 16) == (unsigned long)-1) return 0;
  px = (u32 *)at, nodes = (float *)(px + cells), left = (int *)(nodes + numbers);
  return at;
}
#define PI 3.141592653589793
static const double UIN = 1 / 2.7, UOUT = 1 / 13.0, U_STEP = BY_U / (1 / 2.7 - 1 / 13.0), TURN_STEP = ROUND / (PI * 2), WAVE_STEP = WAVES / (PI * 2), RIM = 1 / (1 / 2.7 - 1 / 3.1);
static const double THIN = 0.1, NOTHING = 0.028, NEAR_BY = 0.045, SOLID = 0.1, HIDES_FROM = 0.04;
static inline double least(double a, double b) { return a < b ? a : b; }
static inline double most(double a, double b) { return a > b ? a : b; }
static inline double size(double a) { return a < 0 ? -a : a; }
static inline double around(double turn) { return turn > PI ? turn - PI * 2 : turn < -PI ? turn + PI * 2 : turn; }
static inline int laneOf(double turn) { return (int)((turn + PI * 4) * WAVE_STEP) & (WAVES - 1); }
static inline double matterAt(double u, double turn, double glow) {
  const int band = bandOfU[(int)((u - UOUT) * U_STEP)];
  const double a = turn * TURN_STEP + ROUND * 4 - turned[band];
  const int n = (int)a, row = band * ROUND;
  const double f = a - n, one = noise[row + (n & (ROUND - 1))];
  const double lit = (double)fallen[band] * wave[band * WAVES + laneOf(turn)] * (one + (noise[row + ((n + 1) & (ROUND - 1))] - one) * f) * glow - THIN;
  return lit > 0 ? lit : 0;
}
/** A crossing across a block: 1 / how far off, how far round, how bright; each at its left and right, and how it goes down. */
static double share[24];
static void shareOut(int hit, const float *a, const float *b, const float *d, const float *e) {
  const int n = 2 + hit * 4, o = hit * 12;
  for (int k = 0; k < 3; k += 1) {
    const double p = a[n + k], q = b[n + k], r = d[n + k], s = e[n + k];
    double *at = share + o + k * 4;
    at[0] = p;
    if (k == 1) at[1] = p + around(q - p), at[2] = around(r - p), at[3] = around(s - q);
    else at[1] = q, at[2] = r - p, at[3] = s - q;
  }
}
static int emptyThere(double uLow, double uHigh, double turn, double half, double glow) {
  if (uHigh <= UOUT || uLow >= UIN) return 1;
  if (half > NEAR_BY) return 0;
  int from = 0, to = BY_U;
  if (uLow > UOUT) from = (int)((uLow - UOUT) * U_STEP) - 1, from = from < 0 ? 0 : from;
  if (uHigh < UIN) to = (int)((uHigh - UOUT) * U_STEP) + 1, to = to > BY_U ? BY_U : to;
  const int last = bandOfU[from], lane = laneOf(turn);
  const double grain = turn * TURN_STEP + ROUND * 4, enough = (NOTHING + THIN) / (glow * 1.001);
  for (int b = bandOfU[to]; b <= last; b += 1) if ((double)laneRoof[b * WAVES + lane] * grainRoof[b * ROUND + ((int)(grain - turned[b]) & (ROUND - 1))] > enough) return 0;
  return 1;
}
static int blockEmpty(int o, int meets) {
  if (!meets) return 1;
  const double *s = share + o;
  const double a = s[0], b = s[1], c = a + s[2], d = b + s[3], ta = s[4], tb = s[5], tc = ta + s[6], td = tb + s[7], ga = s[8], gb = s[9], gc = ga + s[10], gd = gb + s[11];
  const double low = least(least(ta, tb), least(tc, td)), high = most(most(ta, tb), most(tc, td));
  return emptyThere(least(least(a, b), least(c, d)), most(most(a, b), most(c, d)), (low + high) / 2, (high - low) / 2, most(most(ga, gb), most(gc, gd)));
}
static int askAt[3 * 80];
static double askOf[5 * 80];
static void layVeils(int w, int asked, double loose) {
  for (int n = 0; n < asked; n += 1) {
    const double *of = askOf + n * 5, turn = of[2], glow = of[3], grain = turn * TURN_STEP + ROUND * 4;
    const int lane = laneOf(turn);
    for (int open = askAt[n * 3 + 2], k = 0; open > 0; open >>= 1, k += 1) {
      if ((open & 1) == 0) continue;
      const int x = askAt[n * 3] + (k & 1), y = askAt[n * 3 + 1] + (k >> 1), at = (y & (VEIL - 1)) * VEIL + (x & (VEIL - 1));
      const double u = of[0] + ((k & 1) == 0 ? 0 : of[1]) + (k < 2 ? 0 : of[4]), by = u * (1 + veiledBy[at] * loose);
      const int band = bandOfU[(int)((by < UOUT ? 0 : by > UIN ? UIN - UOUT : by - UOUT) * U_STEP)], row = band * ROUND;
      const double a = grain - turned[band];
      const int g = (int)a;
      const double one = noise[row + (g & (ROUND - 1))];
      const double bright = (double)fallen[band] * wave[band * WAVES + lane] * (one + (noise[row + ((g + 1) & (ROUND - 1))] - one) * (a - g)) * glow - THIN, rim = (UIN - u) * RIM;
      if (bright <= HIDES_FROM || (rim < 1 ? bright * rim : bright) <= veiledAt[at]) continue;
      px[y * w + x] = veils[bright >= 1 ? SHADES : (int)(bright * SHADES)];
    }
  }
}
static inline u32 inkOf(const u32 *inks, double bright) { return inks[bright >= 1 ? SHADES : (int)(bright * SHADES)]; }
/** The rows of a block, `ACROSS` cells to one look at the matter (2: `layPairs`; 4: `layFours`). */
static inline __attribute__((always_inline)) void lay(const int ACROSS, int w, int bx, int by, int xEnd, int yEnd, int hits, int dark, int veiled, int coarse, u32 black) {
  const u32 *inks = dark ? shades : lights;
  const int thins = veiled && !dark;
  const double wide = BLOCK, uDown = (share[2] + share[3] * 0.5) / wide, vDown = (share[14] + share[15] * 0.5) / wide;
  const double loose = most(asks, most((hits & 1) ? (3 * size(uDown)) / most(UOUT, share[0]) : 0, (hits & 2) ? (3 * size(vDown)) / most(UOUT, share[12]) : 0));
  int asked = 0;
  for (int y = by; y <= yEnd; y += coarse ? 2 : 1) {
    const double v = (y - by) / wide, *lines[2] = { levels + ((y & 3) << 2), levels + (((y + 1) & 3) << 2) };
    const int rows = coarse && y < yEnd ? 2 : 1;
    u32 *to = px + y * w + bx;
    double u0 = 0, us = 0, t0 = 0, ts = 0, g0 = 0, gs = 0, v0 = 0, vs = 0, q0 = 0, qs = 0, k0 = 0, ks = 0;
    if (hits & 1) {
      u0 = share[0] + share[2] * v, us = (share[1] + share[3] * v - u0) / wide;
      t0 = share[4] + share[6] * v, ts = (share[5] + share[7] * v - t0) / wide;
      g0 = share[8] + share[10] * v, gs = (share[9] + share[11] * v - g0) / wide;
    }
    if (hits & 2) {
      v0 = share[12] + share[14] * v, vs = (share[13] + share[15] * v - v0) / wide;
      q0 = share[16] + share[18] * v, qs = (share[17] + share[19] * v - q0) / wide;
      k0 = share[20] + share[22] * v, ks = (share[21] + share[23] * v - k0) / wide;
    }
    us *= ACROSS, ts *= ACROSS, gs *= ACROSS, vs *= ACROSS, qs *= ACROSS, ks *= ACROSS;
    if (ACROSS == 4) u0 += us * 0.375, t0 += ts * 0.375, g0 += gs * 0.375, v0 += vs * 0.375, q0 += qs * 0.375, k0 += ks * 0.375;
    for (int x = bx; x <= xEnd; x += ACROSS, to += ACROSS, u0 += us, t0 += ts, g0 += gs, v0 += vs, q0 += qs, k0 += ks) {
      const double front = u0 > UOUT && u0 < UIN ? matterAt(u0, t0, g0) : 0;
      double bright = front;
      int solid = dark || bright > SOLID;
      if (bright <= SOLID && (ACROSS == 4 || bright <= lines[0][x & 3] || bright <= lines[0][(x + 1) & 3]) && v0 > UOUT && v0 < UIN) {
        bright = matterAt(v0, q0, k0);
        if (bright > SOLID) solid = 1;
      }
      const int first = front >= bright;
      const double much = first ? front : bright;
      /* (Dimmer than the dither's lowest step, and hiding nothing.) */
      if (much <= NOTHING && !solid) continue;
      const u32 inkFront = inkOf(inks, front), inkBright = inkOf(inks, bright);
      const int across = xEnd - x + 1 < ACROSS ? xEnd - x + 1 : ACROSS;
      int open = 0;
      for (int k = 0; k < across; k += 1) for (int row = 0; row < rows; row += 1) {
        const double level = lines[row][(x + k) & 3];
        u32 *cell = to + row * w + k;
        if (front > level) *cell = inkFront;
        else if (bright > level) *cell = inkBright;
        else if (!thins) {
          if (solid) *cell = black;
        } else if (ACROSS == 2) open |= 1 << (k + row * 2);
        else if (much > HIDES_FROM) {
          const double own = (k - 1.5) / 4;
          int *at = askAt + asked * 3;
          double *of = askOf + asked * 5;
          asked += 1;
          at[0] = x + k, at[1] = y + row, at[2] = 1;
          of[0] = first ? u0 + us * own + uDown * row : v0 + vs * own + vDown * row;
          of[2] = first ? t0 + ts * own : q0 + qs * own;
          of[3] = first ? g0 : k0;
        }
      }
      if (ACROSS == 4 || open == 0 || much <= HIDES_FROM) continue;
      int *at = askAt + asked * 3;
      double *of = askOf + asked * 5;
      asked += 1;
      at[0] = x, at[1] = y, at[2] = open;
      of[0] = first ? u0 : v0, of[1] = first ? us * 0.5 : vs * 0.5, of[2] = first ? t0 : q0, of[3] = first ? g0 : k0, of[4] = first ? uDown : vDown;
    }
  }
  if (asked > 0) layVeils(w, asked, loose);
}
/** All its blocks, from (`x0`, `y0`) to (`x1`, `y1`); how many are left to grand.ts (which, in `left`). */
EXPORT("lay") int layAll(int w, int x0, int y0, int x1, int y1, int cols, int rows, int coarse, int four, int veiled, u32 black) {
  int many = 0;
  const int stride = (cols + 1) * NODE;
  for (int r = 0; r < rows; r += 1) for (int c = 0; c < cols; c += 1) {
    const float *a = nodes + r * stride + c * NODE, *b = a + NODE, *d = a + stride, *e = d + NODE;
    const double low = least(least(a[0], b[0]), least(d[0], e[0])), high = most(most(a[0], b[0]), most(d[0], e[0]));
    /* (`INSIDE`, 64 paths, with `EXACT_OUT` and `EXACT_IN` either side.) */
    int one = low < 64 + 12 && high > 64 - 6, hits = 0;
    for (int hit = 0; hit < 2 && !one; hit += 1) {
      const int u = 2 + hit * 4, n = u + 3;
      if (most(most(a[u], b[u]), most(d[u], e[u])) <= UOUT || least(least(a[u], b[u]), least(d[u], e[u])) >= UIN) continue;
      hits |= 1 << hit;
      if (size((double)a[n] - b[n]) > 0.8 || size((double)a[n] - d[n]) > 0.8 || size((double)a[n] - e[n]) > 0.8) one = 1;
    }
    if (one) {
      left[many++] = r * cols + c;
      continue;
    }
    const int bx = x0 + c * BLOCK, by = y0 + r * BLOCK, xEnd = x1 < bx + BLOCK - 1 ? x1 : bx + BLOCK - 1, yEnd = y1 < by + BLOCK - 1 ? y1 : by + BLOCK - 1, dark = a[1] > 0;
    if (hits & 1) shareOut(0, a, b, d, e);
    if (hits & 2) shareOut(1, a, b, d, e);
    if (blockEmpty(0, hits & 1) && blockEmpty(12, hits & 2)) {
      if (dark) for (int y = by; y <= yEnd; y += 1) for (int x = bx; x <= xEnd; x += 1) px[y * w + x] = black;
      continue;
    }
    if (four) lay(4, w, bx, by, xEnd, yEnd, hits, dark, veiled, coarse, black);
    else lay(2, w, bx, by, xEnd, yEnd, hits, dark, veiled, coarse, black);
  }
  return many;
}
