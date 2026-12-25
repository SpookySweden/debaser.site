/* THE LIFE OF THE SHAPE, its picture (app/lib/backdrops/cyclical/life-cast.ts): the points of the round whole, each into ONE cell, near ones first.
   A point is sixteen bytes: its way from the centre (three i16), how far round it began (u16, pi is 65536), what it stands for, its fold, how wide its piece is, how uneven the end is that way. They lie in boxes (a stretch of the
   way round by a piece of the sky about the centre), in each box by rank: so a box that is far, thin, gone or out of sight costs nothing. ALL THAT GOES BY HOW FAR ROUND A PLACE BEGAN IS A TABLE of `N` rows (`row`): that is
   where the dark is (life-dark.ts), and it moves at every picture. */
#include <wasm_simd128.h>
typedef unsigned int u32; typedef unsigned short u16; typedef unsigned char u8; typedef short i16;
#define OUT __attribute__((visibility("default")))
#define N 2048
typedef struct { i16 d[3]; u16 x; u8 much, fold, size, uneven; u8 spare[4]; } Point;
/* One moment's points: `first` 8 to a box (where each rank begins, and the end), `mid` 8 floats a box: its middle on the skin as a way (3), how far round (1), half its width round (1), half its width across (1), its piece (1), its dice (1). */
typedef struct { Point *at; u32 *first; float *mid; int boxes; int late; } Moment;
typedef struct {
  int w, h, readings; Moment r[2]; float turned;
  float eye[3], right[3], down[3], ahead[3]; float focal, lens, lensY, near;
  /* The drawing: map widths to a radian; the turn of its middle (cos, sin) toward `way`; whether it is turned at all. */
  float k, ct, st, way[3]; int moved;
  float edge, seen0, seen1; float gain, dot, hide, haze, from, budget, spread, most;
  /* Tables. row: per step of the way round, 8: where it has fallen to, its light, gold, red; its sine and cosine there, and two free. open: 1024 over (1 - cosine): r / sin r. */
  float *row, *opens, *worth, *ink, *glow, *cool, *thick, *roll; u32 *table; int inks, tones; float cap; u32 ground;
  float goldInk[3], redInk[3], back[3];
  float *net, *net2, *veil; u32 *pixels; u32 *keys, *order; float *part; int count; int warm2;
} All;
OUT u32 size_of(void) { return sizeof(All); }
static inline float ease(float t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
static inline float maxf(float a, float b) { return a > b ? a : b; }
static inline float minf(float a, float b) { return a < b ? a : b; }
static inline float absf(float a) { return a < 0 ? -a : a; }
static inline float log2of(float v) { union { float f; u32 i; } a = { v }; int e = (int)(a.i >> 23) - 127; a.i = (a.i & 0x7fffff) | 0x3f800000; if (a.f > 1.41421356f) { a.f *= 0.5f; e++; } const float t = (a.f - 1) / (a.f + 1), t2 = t * t; return e + 2.88539008f * t * (1 + t2 * (0.33333333f + t2 * (0.2f + t2 * 0.14285714f))); }
static inline float half_of(float e) { const int n = (int)e; const float t = (e - n) * -0.69314718f; union { u32 i; float f; } a = { (u32)(127 - n) << 23 }; return a.f * (1 + t * (1 + t * (0.5f + t * (0.16666667f + t * 0.041666667f)))); }
/** r / sin r by the cosine: fine where it runs away (near the far side). */
static inline float opened(const All *a, float c) { const float s = __builtin_sqrtf(maxf(0, (1 + c) * 0.5f)) * 1023; const int i = s >= 1022 ? 1022 : (int)s; const float f = s - i; return a->opens[i] + (a->opens[i + 1] - a->opens[i]) * f; }
/** Where a place of the skin stands in the drawing: `v` its way (of length sin g) and `c` = cos g; into `p`. Hands r / sin r. */
static inline float stand(const All *a, float vx, float vy, float vz, float c, float *p) {
  const float e = vx * a->way[0] + vy * a->way[1] + vz * a->way[2], along = c * a->ct + e * a->st, turn = -c * a->st + e * a->ct - e, o = opened(a, along), m = o * a->k;
  p[0] = (vx + a->way[0] * turn) * m; p[1] = (vy + a->way[1] * turn) * m; p[2] = (vz + a->way[2] * turn) * m; return o;
}
/** WHERE EACH LINE OF SIGHT COMES INTO THE DARK, a body that ends it (a depth for every cell; far off: it never does). It has no light and no line. */
OUT void veil(All *a) {
  const int w = a->w, h = a->h; const v128_t far = wasm_f32x4_splat(1e9f); for (int i = 0; i < w * h; i += 4) wasm_v128_store(a->veil + i, far); if (a->edge <= 0) return;
  if (!a->moved) { const float R = a->edge * a->k, ex = -(a->eye[0] * a->right[0] + a->eye[1] * a->right[1] + a->eye[2] * a->right[2]), ey = -(a->eye[0] * a->down[0] + a->eye[1] * a->down[1] + a->eye[2] * a->down[2]), ez = -(a->eye[0] * a->ahead[0] + a->eye[1] * a->ahead[1] + a->eye[2] * a->ahead[2]), cc = ex * ex + ey * ey + ez * ez - R * R;
    for (int y = 0; y < h; y++) { const float v = (y + 0.5f - h * 0.5f) / a->focal; for (int x = 0; x < w; x++) { const float u = (x + 0.5f - w * 0.5f) / a->focal, A = u * u + v * v + 1, B = u * ex + v * ey + ez, D = B * B - A * cc; if (D > 0) { const float z = (B - __builtin_sqrtf(D)) / A; if (z > 0) a->veil[y * w + x] = z; else if (cc < 0) a->veil[y * w + x] = 0; } } }
    return; }
  /* (Turned: the dark is no ball in the drawing. Each line of sight is walked, for every third cell both ways, by the angle from the centre.) */
  const int S = 3, steps = 40;
  for (int y = 0; y < h; y += S) for (int x = 0; x < w; x += S) {
    const float u = (x + S * 0.5f - w * 0.5f) / a->focal, v = (y + S * 0.5f - h * 0.5f) / a->focal; float d[3], z = 1e9f; for (int q = 0; q < 3; q++) d[q] = a->ahead[q] + a->right[q] * u + a->down[q] * v;
    const float last = a->from + 3.2f * a->k; float before = 0; for (int s = 0; s < steps; s++) { const float t = last * (s + 0.5f) / steps; float p[3]; for (int q = 0; q < 3; q++) p[q] = a->eye[q] + d[q] * t; const float r2 = p[0] * p[0] + p[1] * p[1] + p[2] * p[2], r = __builtin_sqrtf(r2) / a->k; if (r >= 3.1415926f) { before = t; continue; }
        /* (The angle from the centre of a place r off the drawing's middle: its cosine.) */
        const float r21 = r * r; float cr, sr; { const float q2 = (r - 1.5707963f); const float q3 = q2 * q2; sr = 1 - q3 / 2 * (1 - q3 / 12 * (1 - q3 / 30 * (1 - q3 / 56))); cr = -q2 * (1 - q3 / 6 * (1 - q3 / 20 * (1 - q3 / 42 * (1 - q3 / 72)))); } (void)r21;
        const float e = r > 1e-6f ? (p[0] * a->way[0] + p[1] * a->way[1] + p[2] * a->way[2]) / (r * a->k) : 0, c = cr * a->ct - sr * e * a->st; if (c > a->seen0 /* the edge's cosine is put here when the middle has moved */) { z = (before + t) * 0.5f; break; } before = t; }
    if (z < 1e8f) for (int j = 0; j < S && y + j < h; j++) for (int i = 0; i < S && x + i < w; i++) a->veil[(y + j) * w + x + i] = z;
  }
}
static inline float thin_at(const All *a, const float *m, float open, float d) { const float c = m[6] * open / maxf(1e-3f, d); return -2 * log2of(c); }
/** The boxes in sight, near ones first; and how many of their points there is room for. */
OUT int look(All *a) {
  int n = 0; float top = 0; const float sx = __builtin_sqrtf(1 + a->lens * a->lens), sy = __builtin_sqrtf(1 + a->lensY * a->lensY);
  for (int k = 0; k < a->readings; k++) { const Moment *g = &a->r[k]; for (int b = 0; b < g->boxes; b++) {
    const u32 *first = g->first + b * 8; if (first[7] == first[0]) continue; const float *m = g->mid + b * 8; if ((m[7] < a->turned) == g->late) {} else if (a->readings > 1) continue;
    const float lo = maxf(0, m[3] - m[4]), hi = minf(3.14159f, m[3] + m[4]), u1 = hi * (N / 3.14159265f), u = m[3] * (N / 3.14159265f); const float *rh = a->row + (int)minf(N, u1 + 1) * 8, *rl = a->row + (int)(lo * (N / 3.14159265f)) * 8, *r = a->row + (int)u * 8; if (rh[0] <= a->edge && a->edge > 0) continue; if (!a->moved && rl[0] * 0.9f > a->seen1) continue;
    float p[3]; const float g0 = maxf(r[0], a->edge); const float s = r[0] > a->edge ? r[4] : rh[4], c = r[0] > a->edge ? r[5] : rh[5]; (void)g0; const float open = stand(a, m[0] * s, m[1] * s, m[2] * s, c, p);
    /* (How far any of its points can lie from its middle in the drawing: across, as the drawing opens there, and along.) */
    const float round = a->k * ((rh[0] - rl[0]) * 0.75f + m[5] * minf(3.2f, s * open * 1.25f + 0.1f) * (a->moved ? 1.6f : 1.15f)) + (a->moved && open > 3 ? a->k * open * 0.4f : 0);
    const float x = p[0] - a->eye[0], y = p[1] - a->eye[1], z = p[2] - a->eye[2], d = x * a->ahead[0] + y * a->ahead[1] + z * a->ahead[2]; if (d < a->near - round) continue;
    if (absf(x * a->right[0] + y * a->right[1] + z * a->right[2]) - d * a->lens > round * sx) continue; if (absf(x * a->down[0] + y * a->down[1] + z * a->down[2]) - d * a->lensY > round * sy) continue;
    a->keys[n * 2] = ((u32)k << 24) | b; a->part[n * 2] = d; a->part[n * 2 + 1] = thin_at(a, m, open, maxf(d, a->near * 2)); n++; } }
  /* How thin all of it must be: found by halving. */
  float low = -40, high = 40; for (int q = 0; q < 14; q++) { const float c = (low + high) * 0.5f; float sum = 0; for (int i = 0; i < n; i++) { const u32 key = a->keys[i * 2]; const u32 *f = a->r[key >> 24].first + (key & 0xffffff) * 8; const float e = minf(6, maxf(0, a->part[i * 2 + 1] + c)); /* (All of the rank that is coming in is drawn, dimmer: it costs as much.) */ sum += f[e > 0 ? 7 - (int)e : 7] - f[0]; } if (sum > a->budget) low = c; else high = c; } a->most = high;
  (void)top; const int bins = 4096; u32 *bin = a->order + n; for (int i = 0; i <= bins; i++) bin[i] = 0; float near = 1e9f, last = 0; for (int i = 0; i < n; i++) { near = minf(near, a->part[i * 2]); last = maxf(last, a->part[i * 2]); } const float per = (bins - 1) / maxf(1e-6f, last - near);
  for (int i = 0; i < n; i++) { const int q = (int)((a->part[i * 2] - near) * per); a->keys[i * 2 + 1] = q; bin[q + 1]++; } for (int i = 0; i < bins; i++) bin[i + 1] += bin[i]; for (int i = 0; i < n; i++) a->order[bin[a->keys[i * 2 + 1]]++] = i; a->count = n; return n;
}
OUT int lay(All *a) {
  const int w = a->w, h = a->h, wide = w + 2; __builtin_memset(a->net, 0, (u32)wide * (h + 2) * 16); if (a->warm2) __builtin_memset(a->net2, 0, (u32)wide * (h + 2) * 8);
  const float fx = a->focal, cx = w * 0.5f, cy = h * 0.5f, W = w, H = h, focal2 = a->focal * a->focal, by = N / 65536.0f, unit = 1 / 32767.0f, e2 = 1 / (a->seen1 - a->seen0); int drawn = 0; const float *right = a->right, *down = a->down, *ahead = a->ahead; const float hz = 1 / a->haze;
  for (int q = 0; q < a->count; q++) {
    const int i = a->order[q]; const u32 key = a->keys[i * 2]; const Moment *g = &a->r[key >> 24]; const u32 *first = g->first + (key & 0xffffff) * 8; const float e = minf(6, maxf(0, a->part[i * 2 + 1] + a->most));
    int whole = 7; float worth = 1, next = 0; if (e > 0) { const int k = (int)e; next = 1 - (e - k); whole = 6 - k; worth = half_of(0) * (float)(1 << (k + 1)) / (1 + next); }
    const Point *p = g->at + first[0], *sure = g->at + first[whole], *end = next > 0 ? g->at + first[whole + 1] : sure; drawn += end - p;
    for (; p < end; p++) {
      const float X = p->x * by; const int j = (int)X; const v128_t f = wasm_f32x4_splat(X - j), A = wasm_v128_load(a->row + j * 8), B = wasm_v128_load(a->row + j * 8 + 8), T = wasm_f32x4_add(A, wasm_f32x4_mul(wasm_f32x4_sub(B, A), f)); const float to = wasm_f32x4_extract_lane(T, 0); if (to <= a->edge) continue;
      float dx = p->d[0] * unit, dy = p->d[1] * unit, dz = p->d[2] * unit, seen = 1, px, py, pz, open;
      if (!a->moved) { const float v = (to * (0.75f + p->uneven * (0.5f / 255)) - a->seen0) * e2; if (v >= 1) continue; if (v > 0) seen = 1 - v * v * (3 - 2 * v); const float m = to * a->k; px = dx * m; py = dy * m; pz = dz * m; open = 0; }
      else { const float *u = a->row + j * 8 + 4, t = X - j, s = u[0] + (u[8] - u[0]) * t, c = u[1] + (u[9] - u[1]) * t; float o[3]; open = stand(a, dx * s, dy * s, dz * s, c, o); px = o[0]; py = o[1]; pz = o[2]; }
      px -= a->eye[0]; py -= a->eye[1]; pz -= a->eye[2]; const float z = px * ahead[0] + py * ahead[1] + pz * ahead[2]; if (z < a->near) continue; const float iz = 1 / z, u = (px * right[0] + py * right[1] + pz * right[2]) * iz * fx + cx, v = (px * down[0] + py * down[1] + pz * down[2]) * iz * fx + cy; if (!(u >= 0 && v >= 0 && u < W && v < H)) continue;
      const int U = (int)u, V = (int)v; if (z > a->veil[V * w + U]) continue; float *L = a->net + ((V + 1) * wide + U + 1) * 4; const float through = 1 - L[2]; if (through <= 0) continue;
      float li = a->worth[p->much] * a->thick[p->fold] * wasm_f32x4_extract_lane(T, 1) * (a->moved ? open / (1 + open * 0.125f) : 1) * a->gain * iz * iz * worth * seen; (void)focal2; if (li > a->dot) li = a->dot; if (p >= sure) li *= next; li *= minf(1, (z - a->near) / a->near);
      const float deep = maxf(0, z - a->from) * hz; const int c = deep >= 4 ? 255 : (int)(deep * 64); const float *cool = a->cool + c * 2, own = through * li * cool[0], warm = a->ink[p->fold] * cool[1];
      wasm_v128_store(L, wasm_f32x4_add(wasm_v128_load(L), wasm_f32x4_make(own, own * warm, through * li * a->hide, 0)));
      const float gold = wasm_f32x4_extract_lane(T, 2), red = wasm_f32x4_extract_lane(T, 3), glow = a->glow[p->fold] * own; const int two = a->warm2 && gold + red > 0; float *R = a->net2 + ((V + 1) * wide + U + 1) * 2; if (two) { R[0] += own * gold; R[1] += own * red; }
      if (glow > 0) { const int beside[4] = {-1, 1, -wide, wide}; for (int b = 0; b < 4; b++) { float *l = L + beside[b] * 4; l[0] += glow; l[1] += glow * warm; if (two) { float *r = R + beside[b] * 2; r[0] += glow * gold; r[1] += glow * red; } } }
    } }
  return drawn;
}
static const float BAYER[16] = {0.03125f, 0.53125f, 0.15625f, 0.65625f, 0.78125f, 0.28125f, 0.90625f, 0.40625f, 0.21875f, 0.71875f, 0.09375f, 0.59375f, 0.96875f, 0.46875f, 0.84375f, 0.34375f};
OUT void ink(All *a, const float *warmer) {
  const int w = a->w, wide = a->tones + 2; const float top = a->inks - 1; u32 *px = a->pixels;
  for (int y = 0; y < a->h; y++) { const float *s = a->net + ((y + 1) * (w + 2) + 1) * 4, *r = a->net2 + ((y + 1) * (w + 2) + 1) * 2, *dots = BAYER + (y & 3) * 4; for (int x = 0; x < w; x++, s += 4, r += 2, px++) {
    const float all = s[0]; if (all <= 1e-6f) { *px = a->ground; continue; } const float l = all < a->cap ? all : a->cap; const int j = l < 7.99f ? (int)(l * 256) : 2047, t = (int)(a->roll[j] + dots[x & 3]); if (t <= 0) { *px = a->ground; continue; }
    const float c = (s[1] / all + warmer[j]) * top; u32 v = a->table[(c < top ? (int)c : (int)top) * wide + t];
    if (a->warm2 && r[0] + r[1] > 0.005f * all) { const float gold = r[0] / all * ease((l - 0.12f) / 0.9f), red = r[1] / all, b = minf(1, (float)t / a->tones); u32 out = 0xff000000u; for (int q = 0; q < 3; q++) { float n = (v >> (q * 8)) & 255; n += (a->back[q] + (a->goldInk[q] - a->back[q]) * b - n) * gold; n += (a->back[q] + (a->redInk[q] - a->back[q]) * b - n) * red; out |= (u32)(n + 0.5f) << (q * 8); } v = out; }
    *px = v; } }
}
/** POINTS LAID IN THEIR BOXES (the helper's side). `from`: 7 floats a point as it is read (four numbers on the skin; how much; its piece; fold and rank as one: fold + 256 x rank), `n` of them. `shells` by `sides`² by 6 boxes. Two walks: count, then lay. */
static inline int box_of(const float *p, int shells, int sides, float *dir, float *x) {
  const float s = __builtin_sqrtf(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]), is = s > 1e-9f ? 1 / s : 0; for (int q = 0; q < 3; q++) dir[q] = p[q] * is;
  /* The angle, by its half's tangent: the same in every browser. */
  const float c = p[3]; float t = c >= 0 ? s / (1 + c) : (1 - c) / maxf(1e-9f, s); int turned = 0; if (t > 1) { t = 1 / t; turned = 1; } int off = 0; if (t > 0.41421356f) { t = (t - 1) / (t + 1); off = 1; } const float t2 = t * t; float an = t * (1 - t2 * (0.33333333f - t2 * (0.2f - t2 * (0.14285714f - t2 * (0.11111111f - t2 * (0.09090909f - t2 * 0.07692308f)))))); if (off) an += 0.78539816f; if (turned) an = 1.5707963f - an; *x = 2 * an;
  int sh = (int)(*x * (shells / 3.14159274f)); if (sh >= shells) sh = shells - 1; if (sh < 0) sh = 0; const float ax = absf(dir[0]), ay = absf(dir[1]), az = absf(dir[2]); int f; float u, v, m; if (ax >= ay && ax >= az) { f = dir[0] < 0; u = dir[1]; v = dir[2]; m = ax; } else if (ay >= az) { f = 2 + (dir[1] < 0); u = dir[0]; v = dir[2]; m = ay; } else { f = 4 + (dir[2] < 0); u = dir[0]; v = dir[1]; m = az; }
  m = maxf(m, 1e-9f); int a = (int)((u / m + 1) * 0.5f * sides), b = (int)((v / m + 1) * 0.5f * sides); a = a >= sides ? sides - 1 : a < 0 ? 0 : a; b = b >= sides ? sides - 1 : b < 0 ? 0 : b; return ((sh * 6 + f) * sides + a) * sides + b;
}
static inline u8 log8(float v, float from, float steps) { const float t = (log2of(v) - from) * steps + 0.5f; return t < 1 ? 1 : t > 255 ? 255 : (u8)t; }
OUT void boxed(const float *from, int n, int shells, int sides, u32 *first, float *mid, Point *to, float much0, float steps, const float *uneven, int un) {
  const int boxes = shells * 6 * sides * sides; for (int i = 0; i < boxes * 8; i++) first[i] = 0; float *sum = mid; for (int i = 0; i < boxes * 8; i++) sum[i] = 0; float d[3], x;
  for (int i = 0; i < n; i++) { const float *p = from + i * 7; const int b = box_of(p, shells, sides, d, &x), rank = (int)p[6] >> 8; first[b * 8 + rank]++; float *m = mid + b * 8; m[0] += d[0]; m[1] += d[1]; m[2] += d[2]; m[6] += p[5]; m[5] += 1; }
  u32 at = 0; for (int b = 0; b < boxes; b++) { u32 *f = first + b * 8; for (int k = 0; k < 7; k++) { const u32 c = f[k]; f[k] = at; at += c; } f[7] = at; float *m = mid + b * 8; if (m[5] > 0) { m[6] /= m[5]; const float l = 1 / __builtin_sqrtf(maxf(1e-12f, m[0] * m[0] + m[1] * m[1] + m[2] * m[2])); m[0] *= l; m[1] *= l; m[2] *= l; } m[3] = ((b / (6 * sides * sides)) + 0.5f) * (3.14159265f / shells); m[4] = 0.5f * 3.14159265f / shells; m[5] = 0; u32 r = (u32)b * 0x9e3779b1u; r ^= r >> 15; r *= 0x85ebca6bu; r ^= r >> 13; m[7] = (r >> 12) / 1048576.0f; }
  for (int i = 0; i < n; i++) { const float *p = from + i * 7; const int b = box_of(p, shells, sides, d, &x), v = (int)p[6], rank = v >> 8; Point *o = to + first[b * 8 + rank]++; for (int q = 0; q < 3; q++) o->d[q] = (i16)__builtin_floorf(d[q] * 32767 + 0.5f); const float X = x * (65536 / 3.14159274f); o->x = X >= 65535 ? 65535 : (u16)X; o->much = log8(p[4], much0, steps); o->fold = v & 255; o->size = log8(p[5], -6, 24);
    const int iu = (int)((d[0] + 1) * 0.5f * (un - 1) + 0.5f), iv = (int)((d[1] + 1) * 0.5f * (un - 1) + 0.5f), iw = (int)((d[2] + 1) * 0.5f * (un - 1) + 0.5f); const float e = (uneven[(iw * un + iv) * un + iu] - 0.75f) * 510; o->uneven = e < 0 ? 0 : e > 255 ? 255 : (u8)e; float *m = mid + b * 8; const float a2 = (d[0] - m[0]) * (d[0] - m[0]) + (d[1] - m[1]) * (d[1] - m[1]) + (d[2] - m[2]) * (d[2] - m[2]); if (a2 > m[5]) m[5] = a2; }
  /* (Each rank's beginning has been walked to its end: back again.) */
  for (int b = boxes - 1; b >= 0; b--) { u32 *f = first + b * 8; for (int k = 6; k > 0; k--) f[k] = f[k - 1]; f[0] = b > 0 ? first[(b - 1) * 8 + 7] : 0; mid[b * 8 + 5] = __builtin_sqrtf(mid[b * 8 + 5]); }
}
