// ONE VALLEY: the long sums of make.cjs, said again for the processor's own speed (WebAssembly: every browser has it, and its + - * / and root give the same bits everywhere). Each function here is the one of the same name in
// num.cjs or make.cjs, step by step in the same order; law.cjs asks that both ways make the same valley to the last bit.   Put together by quick/build.cjs.
#define OUT(n) __attribute__((export_name(#n)))
typedef unsigned int u32; typedef unsigned char u8;
extern u8 __heap_base; static u32 top = 0;
OUT(room) u32 room(u32 bytes) { if (!top) top = ((u32)&__heap_base + 15) & ~15u; u32 at = top; top += (bytes + 15) & ~15u; u32 need = (top + 65535) >> 16, has = __builtin_wasm_memory_size(0); if (need > has) __builtin_wasm_memory_grow(0, need - has); return at; }
OUT(mark) u32 mark(void) { return room(0); }
OUT(back) void back(u32 at) { top = at; }
static double CUTS = 1, STANDS = 1; OUT(knobs) void knobs(double cuts, double stands) { CUTS = cuts; STANDS = stands; }
static double fl(double v) { return __builtin_floor(v); }
static double rt(double v) { return __builtin_sqrt(v); }
static double ab(double v) { return __builtin_fabs(v); }
static double mx(double a, double b) { return a > b ? a : b; }
static double mn(double a, double b) { return a < b ? a : b; }
static double cl(double v, double a, double b) { return v < a ? a : v > b ? b : v; }
static double sm(double t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); }
static double lerp(double a, double b, double t) { return a + (b - a) * t; }
static u32 hash(int a, int b, int c) { u32 h = ((u32)a ^ 0x9e3779b9u) * 0x85ebca6bu; h = (h ^ (h >> 13) ^ (u32)b) * 0xc2b2ae35u; h = (h ^ (h >> 16) ^ ((u32)c * 0x27d4eb2fu)) * 0x165667b1u; return h ^ (h >> 15); }
static double rnd(int a, int b, int c) { return hash(a, b, c) / 4294967296.0; }
static const double WX[16] = { 1, 12.0 / 13, 4.0 / 5, 8.0 / 17, 0, -8.0 / 17, -4.0 / 5, -12.0 / 13, -1, -12.0 / 13, -4.0 / 5, -8.0 / 17, 0, 8.0 / 17, 4.0 / 5, 12.0 / 13 };
static const double WY[16] = { 0, 5.0 / 13, 3.0 / 5, 15.0 / 17, 1, 15.0 / 17, 3.0 / 5, 5.0 / 13, 0, -5.0 / 13, -3.0 / 5, -15.0 / 17, -1, -15.0 / 17, -3.0 / 5, -5.0 / 13 };
static double noise(double x, double y, int seed) {
  double I = fl(x), J = fl(y), u = x - I, v = y - J; int i = (int)I, j = (int)J;
  int a = hash(i, j, seed) & 15, b = hash(i + 1, j, seed) & 15, c = hash(i, j + 1, seed) & 15, d = hash(i + 1, j + 1, seed) & 15;
  double p = u * u * u * (u * (u * 6 - 15) + 10), q = v * v * v * (v * (v * 6 - 15) + 10);
  double n0 = WX[a] * u + WY[a] * v, n1 = WX[b] * (u - 1) + WY[b] * v, n2 = WX[c] * u + WY[c] * (v - 1), n3 = WX[d] * (u - 1) + WY[d] * (v - 1), m0 = n0 + (n1 - n0) * p, m1 = n2 + (n3 - n2) * p;
  return (m0 + (m1 - m0) * q) * 1.5;
}
static double many(double x, double y, int seed, int sizes) { double s = 0, a = 1, t = 0; for (int n = 0; n < sizes; n++) { s += noise(x, y, seed + n * 101) * a; t += a; a *= 0.5; x = x * 2 + 17.3; y = y * 2 - 9.1; } return s / t; }
static double line(const float *A, int n, double x, double y) { x = x < 0 ? 0 : x > n - 1.001 ? n - 1.001 : x; y = y < 0 ? 0 : y > n - 1.001 ? n - 1.001 : y; int i = (int)x, j = (int)y, k = j * n + i; double u = x - i, v = y - j, a = A[k] + ((double)A[k + 1] - A[k]) * u, b = A[k + n] + ((double)A[k + n + 1] - A[k + n]) * u; return a + (b - a) * v; }
static double curve(const float *A, int n, double x, double y) {
  x = x < 1 ? 1 : x > n - 2.001 ? n - 2.001 : x; y = y < 1 ? 1 : y > n - 2.001 ? n - 2.001 : y; int i = (int)x, j = (int)y; double u = x - i, v = y - j;
  double a0 = u * (-0.5 + u * (1 - 0.5 * u)), a1 = 1 + u * u * (1.5 * u - 2.5), a2 = u * (0.5 + u * (2 - 1.5 * u)), a3 = u * u * (0.5 * u - 0.5), b0 = v * (-0.5 + v * (1 - 0.5 * v)), b1 = 1 + v * v * (1.5 * v - 2.5), b2 = v * (0.5 + v * (2 - 1.5 * v)), b3 = v * v * (0.5 * v - 0.5);
  int k = (j - 1) * n + i - 1;
#define ROW (A[k] * a0 + A[k + 1] * a1 + A[k + 2] * a2 + A[k + 3] * a3)
  double s = b0 * ROW; k += n; s += b1 * ROW; k += n; s += b2 * ROW; k += n; return s + b3 * ROW;
}
static const int DI[8] = { 1, 1, 0, -1, -1, -1, 0, 1 }, DJ[8] = { 0, 1, 1, 1, 0, -1, -1, -1 };
#define ROOT2 1.4142135623730951

/* Noise over a whole net at once: `x0 + i * step` over `size`. */
OUT(noises) void noises(double *out, int n, double x0, double y0, double step, double size, int seed, int from, int to) { for (int j = from; j < to; j++) for (int i = 0; i < n; i++) out[j * n + i] = noise((x0 + i * step) / size, (y0 + j * step) / size, seed); }
OUT(manies) void manies(double *out, int n, double x0, double y0, double step, double size, int seed, int sizes) { for (int j = 0; j < n; j++) for (int i = 0; i < n; i++) out[j * n + i] = many((x0 + i * step) / size, (y0 + j * step) / size, seed, sizes); }

/* How hard the stone is (bedsOf): the two noises of the place are worked out once (N1, N2) and not at every step of time. */
typedef struct { double from, to, hard; } Bed;
static double hardAt(const Bed *beds, int count, double tx, double ty, double x, double y, double z, double n1, double n2) {
  double p = z - tx * x - ty * y - 22 * n1; int a = 0, b = count - 1; while (a < b) { int m = (a + b + 1) >> 1; if (beds[m].from <= p) a = m; else b = m - 1; }
  double lo = p - beds[a].from, hi = beds[a].to - p, edge = mn(lo, hi), next = beds[lo < hi ? (a - 1 > 0 ? a - 1 : 0) : (a + 1 < count - 1 ? a + 1 : count - 1)].hard;
  return lerp((beds[a].hard + next) / 2, beds[a].hard, cl(edge, 0, 1)) * sm(n2 * 2.2 + 0.42);
}
OUT(told) void told(float *st, double *wide, const float *h, int n, double x0, double y0, double cell, const Bed *beds, int count, double tx, double ty, const double *N1, const double *N2) { for (int j = 0; j < n; j++) for (int i = 0; i < n; i++) { int k = j * n + i; double v = hardAt(beds, count, tx, ty, x0 + i * cell, y0 + j * cell, h[k], N1[k], N2[k]); if (st) st[k] = v; if (wide) wide[k] = v; } }

/* makeFlow's `run`: hollows fill until they spill; the same heap, its heights beside its places. */
typedef struct { double v; int k; } Spot;
OUT(flood) int flood(const float *h, double *full, int *order, int *to, u8 *seen, Spot *heap, const u8 *open, int n) {
  int N = n * n, size = 0, got = 0; for (int k = 0; k < N; k++) seen[k] = 0;
#define PUSH(K) { int kk = (K); double v = full[kk]; int i = ++size; while (i > 1) { int p = i >> 1; if (heap[p].v <= v) break; heap[i] = heap[p]; i = p; } heap[i].v = v; heap[i].k = kk; }
  for (int k = 0; k < N; k++) if (open[k]) { full[k] = h[k]; to[k] = k; seen[k] = 1; PUSH(k) }
  while (size > 0) {
    int k = heap[1].k; { Spot last = heap[size--]; int i = 1; for (;;) { int c = i * 2; if (c > size) break; if (c < size && heap[c + 1].v < heap[c].v) c++; if (heap[c].v >= last.v) break; heap[i] = heap[c]; i = c; } heap[i] = last; }
    int i = k % n, j = k / n; order[got++] = k;
    if (to[k] != k) { double best = 0, me = full[k]; for (int d = 0; d < 8; d++) { int a = i + DI[d], b = j + DJ[d]; if (a < 0 || b < 0 || a >= n || b >= n) continue; int q = b * n + a; if (seen[q] != 2) continue; double fall = me - full[q]; if (fall * 1.55 <= best * 0.999999) continue; double s = (fall / (d & 1 ? ROOT2 : 1)) * (0.45 + 1.1 * rnd(a, b, 77)); if (s > best) { best = s; to[k] = q; } } }
    seen[k] = 2; double up = full[k] + 1e-4;
    for (int d = 0; d < 8; d++) { int a = i + DI[d], b = j + DJ[d]; if (a < 0 || b < 0 || a >= n || b >= n) continue; int q = b * n + a; if (seen[q]) continue; seen[q] = 1; to[q] = k; full[q] = mx(h[q], up); PUSH(q) }
  }
  return got;
}
/* The same `full` and `to` without the heap, for the many times when the order from low to high is not asked for, only that the lower comes before the higher. `full` is the one answer of: my own height, or a hair over my lowest
 * neighbour, whichever is more; so it may be come at from any side. Begun from the ways water ran the time before (nearly right), then put right where it is not. */
OUT(table) void table(double *R, int n) { for (int j = 0; j < n; j++) for (int i = 0; i < n; i++) R[j * n + i] = 0.45 + 1.1 * rnd(i, j, 77); }
OUT(runoff) int runoff(const float *h, double *full, int *order, int *to, u8 *in, int *queue, const u8 *open, const double *R, int n) {
  int N = n * n, head = 0, tail = 0, more = 0; for (int o = 0; o < N; o++) { int k = order[o], t = to[k]; full[k] = open[k] ? h[k] : mx(h[k], full[t] + 1e-4); in[k] = 0; }
  const int D[8] = { 1, n + 1, n, n - 1, -1, -n - 1, -n, -n + 1 };
#define LOWEST(k) ({ double lo; if (k % n == 0 || k % n == n - 1 || k < n || k >= N - n) { lo = 1e30; int i = k % n, j = k / n; for (int d = 0; d < 8; d++) { int a = i + DI[d], b = j + DJ[d]; if (a < 0 || b < 0 || a >= n || b >= n) continue; lo = mn(lo, full[b * n + a]); } } else { double p = mn(full[k - 1], full[k + 1]), q = mn(full[k - n], full[k + n]), r = mn(full[k - n - 1], full[k - n + 1]), s = mn(full[k + n - 1], full[k + n + 1]); lo = mn(mn(p, q), mn(r, s)); } lo; })
  for (int k = 0; k < N; k++) if (!open[k] && full[k] > h[k]) { double v = mx(h[k], LOWEST(k) + 1e-4); if (v < full[k]) { queue[tail++] = k; in[k] = 1; } }
  while (head != tail) { int k = queue[head++]; if (head == N) head = 0; in[k] = 0; double v = mx(h[k], LOWEST(k) + 1e-4); if (v >= full[k]) continue; full[k] = v; more++; int i = k % n, j = k / n; for (int d = 0; d < 8; d++) { int a = i + DI[d], b = j + DJ[d]; if (a < 0 || b < 0 || a >= n || b >= n) continue; int q = b * n + a; if (in[q] || open[q] || full[q] <= h[q] || full[q] <= v + 1e-4) continue; in[q] = 1; queue[tail++] = q; if (tail == N) tail = 0; } }
  for (int j = 0; j < n; j++) for (int i = 0; i < n; i++) { int k = j * n + i; if (open[k]) { to[k] = k; continue; } double best = 0, me = full[k]; int t = k, edge = i == 0 || j == 0 || i == n - 1 || j == n - 1; for (int d = 0; d < 8; d++) { if (edge) { int a = i + DI[d], b = j + DJ[d]; if (a < 0 || b < 0 || a >= n || b >= n) continue; } int q = k + D[d]; double fall = me - full[q]; if (fall <= 0) continue; double v = (d & 1 ? fall / ROOT2 : fall) * R[q]; if (v > best) { best = v; t = q; } } to[k] = t; }
  /* The lower before the higher: everyone waits for all that drain to it, from the last to the first; `in` counts them. */
  for (int k = 0; k < N; k++) in[k] = 0; for (int k = 0; k < N; k++) if (to[k] != k) in[to[k]]++;
  int at = N; for (int s = 0; s < N; s++) { int k = s; if (in[k]) continue; for (;;) { order[--at] = k; in[k] = 255; int t = to[k]; if (t == k || --in[t]) break; k = t; if (k > s) break; } }
  return at == 0 ? more : -1 - at;
}
OUT(gather) void gather(const int *order, const int *to, double *area, int N) { for (int o = N - 1; o >= 0; o--) { int k = order[o], t = to[k]; if (t != k) area[t] += area[k]; } }
/* `soft` of a place: how readily water cuts it, by how much of it there is (`least`: under that it does not run) and by the stone. */
OUT(soften) void soften(double *soft, double *steep, const double *area, const float *st, int N, double least, double hard, double a, double b) { for (int k = 0; k < N; k++) { double v = area[k], r = v < least ? (v / least) * (v / least) : 1; soft[k] = (r / (0.75 + hard * st[k])) * CUTS; steep[k] = a + b * STANDS * st[k]; } }
OUT(wear) void wear(const int *order, const int *to, const double *full, float *h, const double *area, int n, double cell, double dt, const float *rise, const double *soft, const double *steep, double flat, const u8 *fixed) {
  for (int o = 0; o < n * n; o++) { int k = order[o], t = to[k]; if (t == k || (fixed && fixed[k])) continue; int e = k - t < 0 ? t - k : k - t; double far = e % n == 0 || e == 1 ? cell : cell * ROOT2, f = soft ? (dt * soft[k] * rt(area[k])) / far : (dt * 0 * rt(area[k])) / far, up = rise ? rise[k] : 0, v = (h[k] + up * dt + f * h[t]) / (1 + f); if (full[k] > h[k] + 0.01 && v < h[k]) v = h[k]; double most = h[t] + (steep ? steep[k] : flat) * far; h[k] = v > most ? most : v; }
}
static double stand(double a, double b, double cell) { double s = a > b ? a : b; return (s > 0.45 ? 0.62 + (s - 0.45) * 5 * STANDS : 0.5 + 0.27 * s * STANDS) * cell; }
static double over(double d, double l) { return d > l ? (d - l) * 0.17 : d < -l ? (d + l) * 0.17 : 0; }
OUT(creep) void creep(float *h, const float *stone, int n, int times, double rate, double cell, float *ea, float *so, float *la, float *lo, float *up) {
  for (int k = 0; k < n * n; k++) ea[k] = so[k] = la[k] = lo[k] = 0;
  for (int k = 0; k < n * n - n; k++) { ea[k] = rate * (1 - 0.96 * mx(stone[k], stone[k + 1])); so[k] = rate * (1 - 0.96 * mx(stone[k], stone[k + n])); }
  if (cell > 0) for (int k = 0; k < n * n - n; k++) { la[k] = stand(stone[k], stone[k + 1], cell); lo[k] = stand(stone[k], stone[k + n], cell); }
  /* (All the times go down the land together, each two rows behind the one before it: so a row is worked on while it is still at hand. Row by row it is the same sum.) */
  static double A[4096], B[4096]; static float U[32][4096]; if (times > 32) __builtin_trap(); (void)up;
  for (int t = 0; t < times; t++) for (int i = 0; i < n; i++) U[t][i] = 0;
  for (int w = 0; w < n - 1 + 2 * times; w++) for (int t = 0; t < times; t++) {
    int j = w - 2 * t; if (j < 0) break; if (j > n - 2) continue; float *restrict u = U[t], *restrict p = h + j * n; const float *restrict q = p + n, *restrict e = ea + j * n, *restrict s = so + j * n, *restrict l = la + j * n, *restrict m = lo + j * n; A[0] = 0; double *restrict R = A + 1;
    if (cell > 0) for (int i = 0; i < n; i++) { double v = p[i], dx = v - (i < n - 1 ? p[i + 1] : p[i]), dy = v - q[i], x = l[i], y = m[i], ox = dx > x ? dx - x : 0, oy = dy > y ? dy - y : 0; ox = dx < -x ? dx + x : ox; oy = dy < -y ? dy + y : oy; R[i] = dx * e[i] + ox * 0.17; B[i] = dy * s[i] + oy * 0.17; }
    else for (int i = 0; i < n; i++) { double v = p[i]; R[i] = (v - (i < n - 1 ? p[i + 1] : p[i])) * e[i]; B[i] = (v - q[i]) * s[i]; }
    for (int i = 0; i < n; i++) { p[i] = (double)p[i] + A[i] + u[i] - A[i + 1] - B[i]; u[i] = B[i]; }
    if (j == n - 2) for (int i = 0; i < n; i++) h[(n - 1) * n + i] += u[i];
  }
}
OUT(spread) void spread(const float *A, int n, float *B, int m) { double k = (n - 1) / (double)(m - 1); for (int j = 0; j < m; j++) for (int i = 0; i < m; i++) B[j * m + i] = curve(A, n, i * k, j * k); }
/* `plane`: the floor beside a river, no higher than it and a little rise away. P: x, y, its water's height, how wide. */
OUT(plane) void plane(float *H, int m, double c, double x0, double y0, const double *P, int count, double down, float *low) {
  for (int k = 0; k < m * m; k++) low[k] = 1e9;
  for (int q = 0; q < count; q++, P += 4) { double w = P[3], r = w + 40, ci = (P[0] - x0) / c, cj = (P[1] - y0) / c, R = __builtin_ceil(r / c); 
    for (double j = mx(0, fl(cj) - R); j <= mn(m - 1, cj + R); j += 1) for (double i = mx(0, fl(ci) - R); i <= mn(m - 1, ci + R); i += 1) { double dx = (i - ci) * c, dy = (j - cj) * c, d = rt(dx * dx + dy * dy); if (d > r) continue; double z = P[2] - down + d * 0.012 + (d > w ? (d - w) * 0.55 : 0); int k = (int)j * m + (int)i; if (z < low[k]) low[k] = z; } }
  for (int k = 0; k < m * m; k++) if (low[k] < H[k]) H[k] = low[k];
}
OUT(midland) void midland(float *mid, int m, const float *h, int n, double x0, double ox, double oy, double WD, double MD, int seed) { for (int j = 0; j < m; j++) for (int i = 0; i < m; i++) { double x = x0 + i * MD, y = x0 + j * MD; int e = i < j ? i : j, a = m - 1 - i, b = m - 1 - j; e = e < a ? e : a; e = e < b ? e : b; mid[j * m + i] = curve(h, n, (x + ox) / WD, (y + oy) / WD) + sm(e / 60.0) * (3.4 * many(x / 46, y / 46, seed + 31, 4)); } }
/* Loose stone slides until it lies at its own angle; from the highest place to the lowest. */
OUT(falls) void falls(float *loose, const float *mid, const int *order, int m, double MD, int times) {
  int N = m * m; for (int t = 0; t < times; t++) for (int o = N - 1; o >= 0; o--) { int k = order[o]; if (loose[k] < 0.02) continue; int i = k % m, j = k / m; if (i < 2 || j < 2 || i > m - 3 || j > m - 3) continue; double z = (double)mid[k] + loose[k], top_ = 0.7; int to = -1; for (int d = 0; d < 8; d++) { int q = k + DI[d] + DJ[d] * m; double s = (z - mid[q] - loose[q]) / (d & 1 ? MD * ROOT2 : MD); if (s > top_) { top_ = s; to = q; } } if (to < 0) continue; int e = to - k < 0 ? k - to : to - k; double far = e == 1 || e == m ? MD : MD * ROOT2, move = mn(loose[k], ((top_ - 0.7) * far) / 2); loose[k] -= move; loose[to] += move; }
}
OUT(fine) void fine(const float *mid, const float *loose, int m, float *R, float *G, float *S, float *Z, int f) { for (int j = 0; j < f; j++) for (int i = 0; i < f; i++) { int k = j * f + i; R[k] = curve(mid, m, i / 2.0, j / 2.0); G[k] = S[k] = Z[k] = R[k] + line(loose, m, i / 2.0, j / 2.0); } }
OUT(olden) void olden(float *G, float *S, float *Z, u8 *worn, const float *level, int f, double x0, int seed) { for (int j = 2; j < f - 2; j++) for (int i = 2; i < f - 2; i++) { int k = j * f + i; if (level[k] < -1e8) continue; double x = x0 + i, y = x0 + j, t = level[k] + 0.9 + 0.35 * many(x / 38, y / 38, seed + 51, 3); if (Z[k] < t - 0.3) { G[k] = mx(G[k], t - 0.75 + 0.3 * noise(x / 21, y / 21, seed + 53)); S[k] = mx(G[k], t - 0.42 + 0.2 * noise(x / 15, y / 15, seed + 54)); Z[k] = mx(S[k], t); worn[k] = 255; } } }
static double bedOf(double e, double b) { double straight = 0.26 * (1 - 1.25 * e * e), bend = e < 0.62 ? (e + 0.3) * 1.2 : 1.1 * (1 - (e - 0.62) * 0.9); return straight + (bend - straight) * sm(b * 1.4); }
/* The river cuts and lays down. P: x, y, the way it goes there (two), how it turns, its level. */
OUT(cut) void cut(float *R, float *G, float *S, float *Z, u8 *worn, int f, double x0, double half, const double *P, int count, int done) {
  int r = (int)__builtin_ceil(half + 3); for (int q = 0; q < count; q++, P += 6) { double px = P[0], py = P[1], tx = P[2], ty = P[3], turn = P[4], lv = P[5]; if (lv < -1e8) continue; int ci = (int)fl(px - x0 + 0.5), cj = (int)fl(py - x0 + 0.5); double tb = ab(turn);
    for (int j = cj - r; j <= cj + r; j++) for (int i = ci - r; i <= ci + r; i++) { if (!(i > 1 && j > 1 && i < f - 2 && j < f - 2)) continue; double dx = x0 + i - px, dy = x0 + j - py, along = dx * tx + dy * ty; if (along > 3.2 || along < -3.2) continue; double e = ((-dx * ty + dy * tx) / half) * (turn < 0 ? -1 : 1); int k = j * f + i; if (e < -1.5 || e > 1) continue; double z = lv - bedOf(e, tb); if (Z[k] > z) { Z[k] = z; if (S[k] > z) S[k] = z; if (G[k] > z) G[k] = z; if (R[k] > z) R[k] = z; } else if (e < 1 && !done && Z[k] < z) { G[k] = S[k] = Z[k] = z; worn[k] = 255; } } }
}
/* A flood, and what it leaves: sand near by, mud farther off. `far` is all 1e9 before and after. */
OUT(floods) void floods(float *S, float *Z, u8 *worn, const float *level, float *far, int *list, int f, double x0, double half, double HB, const double *P, int count, int seed) {
  static int L0[4096], L1[4096]; for (int j = 0; j < f; j++) { L0[j] = f; L1[j] = 0; } (void)list;
  for (int q = 0; q < count; q++) { int ci = (int)fl(P[q * 6] - x0 + 0.5), cj = (int)fl(P[q * 6 + 1] - x0 + 0.5), j0 = cj - 44 > 2 ? cj - 44 : 2, j1 = cj + 44 < f - 2 ? cj + 44 : f - 2, i0 = ci - 44 > 2 ? ci - 44 : 2, i1 = ci + 44 < f - 2 ? ci + 44 : f - 2; if (i1 <= i0) continue; for (int j = j0; j < j1; j++) { if (i0 < L0[j]) L0[j] = i0; if (i1 > L1[j]) L1[j] = i1; float *restrict p = far + j * f; float dj = (j - cj) * (j - cj); for (int i = i0; i < i1; i++) { float di = i - ci, d = di * di + dj; p[i] = d < p[i] ? d : p[i]; } } }
  for (int y = 0; y < f; y++) for (int x = L0[y]; x < L1[y]; x++) { int k = y * f + x; if (far[k] > 1e8f) continue; double d = rt(far[k]); far[k] = 1e9; if (d < half + 0.5 || level[k] < -1e8) continue; double open_ = level[k] + HB + 0.25 - Z[k] + 0.2; if (open_ <= 0) continue; double room_ = level[k] + HB + 0.25 * noise(x / 13.0, y / 13.0, seed + 63) - Z[k]; if (room_ <= 0) continue; double sand = cl(1.25 - d / 16, 0, 1) * 0.05 * room_, mud = 0.045 * room_ * cl((d - half - 3.5) / 9, 0, 1); S[k] += (double)Z[k] - S[k] < 0.12 ? sand : 0; Z[k] = mx(Z[k], S[k]) + mud; worn[k] = 255; }
}
OUT(levels) void levels(float *level, float *near, int f, double x0, const double *P, int count) { for (int k = 0; k < f * f; k++) near[k] = 1e9; for (int q = 0; q < count; q++, P += 4) { double w = P[3] + 26, ci = P[0] - x0, cj = P[1] - x0, r = __builtin_ceil(w); for (double j = mx(0, fl(cj - r)); j < mn(f, cj + r); j += 1) for (double i = mx(0, fl(ci - r)); i < mn(f, ci + r); i += 1) { double d = (i - ci) * (i - ci) + (j - cj) * (j - cj); int k = (int)j * f + (int)i; if (d < w * w && d < near[k]) { near[k] = d; level[k] = P[2]; } } } }
/* Soil, how wet, how much sun. */
OUT(skinM) void skinM(const float *g, float *blur, float *b, const float *loose, const double *am, float *soil, float *sunM, float *wetM, int m) {
  int N = m * m; for (int k = 0; k < N; k++) blur[k] = g[k]; for (int t = 0; t < 8; t++) { for (int k = 0; k < N; k++) b[k] = blur[k]; for (int k = m + 1; k < N - m - 1; k++) blur[k] = ((double)b[k] * 4 + b[k - 1] + b[k + 1] + b[k - m] + b[k + m]) / 8; }
  for (int j = 1; j < m - 1; j++) for (int i = 1; i < m - 1; i++) { int k = j * m + i; double dx = ((double)blur[k + 1] - blur[k - 1]) / 4, dy = ((double)blur[k + m] - blur[k - m]) / 4, s = rt(dx * dx + dy * dy), hollow = (double)blur[k] - g[k]; soil[k] = cl(1.3 - s / 0.8, 0, 1) * (0.55 + 0.5 * cl(hollow * 1.6 + 0.2, -0.6, 1.2)) * cl(0.85 - loose[k] * 1.4, 0, 1); double L = rt(1 + s * s); sunM[k] = cl(((1 + dy * 1.15) / L) * 0.5, 0, 1); double a = rt(am[k]) / (4 + 160 * s); wetM[k] = cl(a * 1.1, 0, 1) * 0.75; }
  for (int t = 0; t < 7; t++) { for (int k = 0; k < N; k++) b[k] = wetM[k]; for (int k = m + 1; k < N - m - 1; k++) wetM[k] = ((double)b[k] * 2 + b[k - 1] + b[k + 1] + b[k - m] + b[k + m]) / 6; }
}
static double rnd0(double v) { return fl(v + 0.5); }
OUT(skin) void skin(float *Z, const float *level, const u8 *worn, u8 *wet, u8 *sun, u8 *snow, const float *soil, const float *sunM, const float *wetM, const float *blur, const float *g, int f, int m, double x0, double base, int seed) {
  for (int j = 1; j < f - 1; j++) for (int i = 1; i < f - 1; i++) { int k = j * f + i; double x = x0 + i, y = x0 + j, u = i / 2.0, v = j / 2.0; int floor_ = level[k] > -1e8 && (double)Z[k] - level[k] < 2.4 && worn[k] > 0; double o = line(soil, m, u, v) * (0.8 + 0.5 * many(x / 9, y / 9, seed + 81, 3)); if (!floor_ && o > 0.02) Z[k] += o * 0.9;
    double ov = level[k] > -1e8 ? cl(1.15 - ((double)Z[k] - level[k]) / 1.25, 0, 1) : 0, s = line(sunM, m, u, v); sun[k] = (u8)rnd0(255 * s); wet[k] = (u8)rnd0(255 * cl(mx(line(wetM, m, u, v), ov * 0.95) + 0.34 - (s - 0.42) * 1.15 + 0.12 * many(x / 24, y / 24, seed + 83, 3), 0, 1));
    snow[k] = (u8)rnd0(100 * cl(((double)Z[k] - base - 215) / 90 + (0.42 - s) * 2.2 + line(blur, m, u, v) - line(g, m, u, v) - 1.1, 0, 1.5)); }
}

/* ---- Other worlds (other.cjs says why). Both makers call these, so they are written once. */
/* Sand and wind: a handful at a time hops on by `hop` cells, comes to rest more readily on sand than on stones, lies still in the lee of what stands higher, and slides where it is too steep. */
static float *DB, *DS; static int DN;
static const float *WXF, *WYF;
static int lee(int i, int j, float z, const float *fall) { float wx = WXF[j * DN + i], wy = WYF[j * DN + i]; for (int r = 0; r < 12; r++) { int x = (int)(i - wx * (r + 1) + 0.5f), y = (int)(j - wy * (r + 1) + 0.5f); if (x < 0 || y < 0 || x >= DN || y >= DN) return 0; int q = y * DN + x; if (DB[q] + DS[q] - z > fall[r]) return 1; } return 0; }
static void slide(int i, int j, float rest, float slab) { static const int a[4] = { 1, -1, 0, 0 }, b[4] = { 0, 0, 1, -1 }; for (int t = 0; t < 16; t++) { int q = j * DN + i, to = -1; float z = DB[q] + DS[q], d = rest; for (int m = 0; m < 4; m++) { int x = i + a[m], y = j + b[m]; if (x < 1 || y < 1 || x > DN - 2 || y > DN - 2) continue; float e = z - DB[y * DN + x] - DS[y * DN + x]; if (e > d) { d = e; to = m; } } if (to < 0) return; float move = (d - rest) / 2 + 0.01f; if (move > slab) move = slab; if (move > DS[q]) move = DS[q]; if (move <= 0) return; DS[q] -= move; i += a[to]; j += b[to]; DS[j * DN + i] += move; } }
OUT(wind) void wind(float *base, float *sand, int *list, int n, double c, const float *wxf, const float *wyf, double hop, double slab_, int rounds, int seed) {
  DB = base; DS = sand; DN = n; WXF = wxf; WYF = wyf; int many_ = 0; float fall[12], slab = slab_, rest = 0.62 * c; for (int r = 0; r < 12; r++) fall[r] = (r + 1) * c * 0.268;
  for (int t = 0; t < rounds; t++) { if (t % 4 == 0) { many_ = 0; for (int k = 0; k < n * n; k++) if (sand[k] >= 0.02f) list[many_++] = k; }
    for (int p = 0; p < many_ / 2; p++) { u32 h = hash(p, t, seed + 821); int q0 = list[h % (u32)many_], i = q0 % n, j = q0 / n; if (sand[q0] < 0.02f || i < 3 || j < 3 || i > n - 4 || j > n - 4) continue; float z = base[q0] + sand[q0]; if (lee(i, j, z, fall)) continue; double wx = wxf[q0], wy = wyf[q0], fx = i, fy = j;
      float take = sand[q0] < slab ? sand[q0] : slab; sand[q0] -= take; int x = i, y = j; for (int k = 1; k <= 24; k++) { u32 g = hash(p, k, t); double off = ((g & 255) / 255.0 - 0.5) * 1.5; fx += wx * hop - wy * off; fy += wy * hop + wx * off; int nx = (int)fl(fx + 0.5), ny = (int)fl(fy + 0.5); if (nx < 3 || ny < 3 || nx > n - 4 || ny > n - 4) { nx = nx < 3 ? nx + n - 7 : nx > n - 4 ? nx - n + 7 : nx; ny = ny < 3 ? ny + n - 7 : ny > n - 4 ? ny - n + 7 : ny; int q = ny * n + nx; float e = base[q] - base[q0]; if (e < 45 && e > -45 && sand[q] > 0) { x = nx; y = ny; } break; }
          int q = ny * n + nx; if (base[q] - base[y * n + x] > hop * c * 0.34) break; /* (up a steep side it does not go) */ x = nx; y = ny; wx = wxf[q]; wy = wyf[q]; float e = base[q] + sand[q]; if (((g >> 8) & 1023) / 1023.0 < (sand[q] > 0.06f ? 0.6 : 0.3) || lee(x, y, e, fall)) break; }
      sand[y * n + x] += take; slide(x, y, rest, slab); static const int a[4] = { 1, -1, 0, 0 }, b[4] = { 0, 0, 1, -1 }; for (int m = 0; m < 4; m++) { int q = (j + b[m]) * n + i + a[m]; if (sand[q] > 0.05f && base[q] + sand[q] - base[q0] - sand[q0] > rest) slide(i + a[m], j + b[m], rest, slab); } } }
}
/* Lava: it leaves a place only where its thickness times its slope is more than its strength over its weight (Y); what no longer moves cools and stiffens. */
OUT(pour) void pour(const float *z, float *T, float *cold, float *ran, int n, double c, int vi, int vj, double each, int pours, int rest, double stiff) {
  int i0 = vi - 2, j0 = vj - 2, i1 = vi + 2, j1 = vj + 2; const double far[2] = { 1 / c, 1 / (c * ROOT2) };
  for (int t = 0; t < pours + rest; t++) { if (t < pours) for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) T[(vj + b) * n + vi + a] += each / 9; int back = t & 1, a0 = i0, b0 = j0, a1 = i1, b1 = j1;
    for (int jj = j0; jj <= j1; jj++) for (int ii = i0; ii <= i1; ii++) { int j = back ? j0 + j1 - jj : jj, i = back ? i0 + i1 - ii : ii, k = j * n + i; double h = T[k]; if (h < 0.05) continue; if (i < 3 || j < 3 || i > n - 4 || j > n - 4) { T[k] = 0; continue; }
      double me = z[k] + h, Y = stiff * (0.05 + 1.6 * cold[k] * cold[k]), sum = 0, most = 0, e[8]; for (int d = 0; d < 8; d++) { int q = k + DI[d] + DJ[d] * n; double drop = me - z[q] - T[q]; e[d] = drop * far[d & 1]; if (e[d] > 0 && h * e[d] > Y) { sum += e[d]; if (drop > most) most = drop; } else e[d] = 0; }
      if (sum <= 0) { cold[k] = mn(1, cold[k] + 0.006); continue; } double go = mn(h * 0.6, most * 0.34); for (int d = 0; d < 8; d++) if (e[d] > 0) { int q = k + DI[d] + DJ[d] * n; double m = go * e[d] / sum; T[q] += m; ran[q] += m; } T[k] -= go; cold[k] = mx(0, cold[k] - go * 0.02); if (i < a0) a0 = i; if (i > a1) a1 = i; if (j < b0) b0 = j; if (j > b1) b1 = j; }
    i0 = a0 > 3 ? a0 - 1 : 2; j0 = b0 > 3 ? b0 - 1 : 2; i1 = a1 < n - 4 ? a1 + 1 : n - 3; j1 = b1 < n - 4 ? b1 + 1 : n - 3; }
}
