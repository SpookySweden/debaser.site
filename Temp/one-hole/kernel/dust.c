/*
 * THE DRAWING OUT's dust, the same sums as `dustOf` (`mass-draw.ts`), in the same doubles and the same order: every grain with all its copies, counted a cell each.
 * Before anything else a copy is asked whether it can fall into the picture at all. Built by build.sh. Only + - * /.
 */
typedef double F;
typedef unsigned int U;
#define PUT(name) __attribute__((export_name(name)))
#define GRAINS 102400
#define CELLS (1 << 20)
static float gx[GRAINS], gy[GRAINS], falls[2050], sum[CELLS];
static unsigned char no[GRAINS];
static F num[20];
PUT("where") void *where(int k) { void *all[] = {gx, gy, falls, sum, no, num}; return all[k]; }
static inline F soft(F v) { F u = v < 0 ? 0 : v > 1 ? 1 : v; return u * u * (3 - 2 * u); }
static inline F luck(int a, int b, int c) {
  U h = (U)a * 374761393u ^ (U)b * 668265263u ^ (U)c * 2147483589u;
  h = (h ^ (h >> 13)) * 1274126177u;
  h ^= h >> 16;
  h = h * 2246822519u;
  return (F)(h ^ (h >> 13)) / 4294967296.0;
}
PUT("dust") void dust(int n, int part, int parts, int rows, int right, int w, int h) {
  const F s = num[0], at = num[1], down = num[2], shell = num[3], edge = num[4], wide = num[5], H = num[6], W = num[7], far0 = num[8], from = num[9], end = num[10], thins = num[11], per = num[12], up = num[13], under = num[14];
  /* The first and the last distance that falls into the picture, a step to spare each way. */
  const F r0 = (0 - at) / s, r1 = (w - at) / s;
  int a = 0, b = 2049;
  while (a < 2049 && falls[a + 1] < r0) a += 1;
  while (b > 0 && falls[b - 1] > r1) b -= 1;
  const F lo = from + (a - 1) / per, hi = from + (b + 1) / per;
  for (int i = part; i < n; i += parts) {
    if (no[i]) continue;
    const F far = far0 + (right ? (F)gx[i] : W - (F)gx[i]);
    for (int row = -rows; row <= rows; row += 1) {
      const F Y = gy[i] - H / 2 + row * H;
      F X = far + (Y > H / 2 ? under * (Y - H / 2) : Y < -H / 2 ? up * (Y + H / 2) : 0);
      X -= __builtin_floor(X - from);
      for (; X <= end; X += 1) {
        if (X < lo || X > hi || X <= shell) continue;
        const F v = (X - from) * per;
        const int k = (int)v;
        const F r = falls[k] + ((F)falls[k + 1] - falls[k]) * (v - k);
        const F x = r * s + at;
        if (!(x >= 0 && x < w)) continue;
        const F y = ((Y * r) / X) * s + down;
        if (!(y >= 0 && y < h)) continue;
        if (!(X <= end - thins || X <= end - thins * luck(i, row, 33))) continue;
        const F t = wide > 0 ? 1 - (r - edge) / wide : -9;
        float *cell = sum + (int)y * w + (int)x;
        *cell = (float)((F)*cell + (t > 0.36 ? 1 - soft((t - 0.36) / 0.16) : 1));
      }
    }
  }
}
