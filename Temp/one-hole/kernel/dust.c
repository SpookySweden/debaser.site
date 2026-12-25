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
static F num[40];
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
  /* Which copies can fall into the picture at all (`copiesIn`): of the first, second and third width of the map, from how far off to how far, and how far across. */
  const F *in = num + 16;
  F least = in[2], most = in[3];
  for (int k = 1; k < 3; k += 1) { if (in[k * 4 + 2] < least) least = in[k * 4 + 2]; if (in[k * 4 + 3] > most) most = in[k * 4 + 3]; }
  for (int i = part; i < n; i += parts) {
    if (no[i]) continue;
    const F far = far0 + (right ? (F)gx[i] : W - (F)gx[i]);
    for (int row = -rows; row <= rows; row += 1) {
      const F Y = gy[i] - H / 2 + row * H;
      if (Y < least || Y > most) continue;
      F X = far + (Y > H / 2 ? under * (Y - H / 2) : Y < -H / 2 ? up * (Y + H / 2) : 0);
      X -= __builtin_floor(X - from);
      const F *one = in;
      for (; X <= end; X += 1, one += 4) {
        if ((X < one[0]) | (X > one[1]) | (Y < one[2]) | (Y > one[3]) | (X <= shell)) continue;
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
