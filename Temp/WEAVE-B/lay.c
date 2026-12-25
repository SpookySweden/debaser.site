/* The flight's layer: a cloth whose dots are on their way from their place in the coarser one to their own, laid down whole, piece by piece, on many cores (what lane C's look.py `lay` does). gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC lay.c -o kept/lay.so */
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <omp.h>
/* e: 0 right 3, 3 down 3, 6 ahead 3, 9 how large this cloth's measure is in the picture, 10 how far the eye stands, 11 half the layer, 12 how far its own dots have come (0 to 1), 13 how far the finer one has taken over (0 or 1), 14 what a dot weighs, 15 at 3. `slices`: K sheets one behind another through the layer, each what lies there (between two of them by the ROOT of its share: its light goes by the square, so it stays the same wherever it stands) */
void lay(int nt, int ns, int st, const float *A, const float *B, const float *hA, const float *hB, const float *w, const float *cov, const float *inner, const float *e, int W, int H, float *m, float *mh, int K, float *slices) {
  const int rows = (nt - 1) / st, cols = (ns - 1) / st; const float s = e[9], far = e[10], layer = e[11], g = e[12], fin = e[13], mass = e[14] * st * st * s * s * s * W * W; /* (its piece of cloth, and how thick a layer it stands for, both in the measure of this picture) */ const int T = omp_get_max_threads(); float **own = calloc(T, sizeof(float *));
#pragma omp parallel
  { float *o = calloc((size_t)W * H * (2 + K), 4), *deep = o + (size_t)W * H * 2, *line[2]; own[omp_get_thread_num()] = o; line[0] = malloc((cols + 1) * 16); line[1] = malloc((cols + 1) * 16); int have = -2;
#pragma omp for schedule(static, 32)
    for (int r = 0; r < rows; r++) {
      for (int q = 0; q < 2; q++) { if (q == 0 && have == r) { float *x = line[0]; line[0] = line[1]; line[1] = x; continue; }
        const size_t y = (size_t)(r + q) * st * ns; for (int c = 0; c <= cols; c++) { const size_t i = y + (size_t)c * st; const float k = g * cov[i]; float p[3]; for (int j = 0; j < 3; j++) p[j] = (A[i * 3 + j] + k * (B[i * 3 + j] - A[i * 3 + j])) * s - e[15 + j]; const float z = p[0] * e[6] + p[1] * e[7] + p[2] * e[8], n = far / fmaxf(z + far, 0.25f * far); float *l = line[q] + c * 4; l[0] = (p[0] * e[0] + p[1] * e[1] + p[2] * e[2]) * n * W + W * 0.5f - 0.5f; l[1] = (p[0] * e[3] + p[1] * e[4] + p[2] * e[5]) * n * W + H * 0.5f - 0.5f; l[2] = z; l[3] = n; } }
      have = r + 1;
      const float *a = line[0], *b = line[1];
      for (int c = 0; c < cols; c++, a += 4, b += 4) {
        const float x0 = fminf(fminf(a[0], a[4]), fminf(b[0], b[4])), x1 = fmaxf(fmaxf(a[0], a[4]), fmaxf(b[0], b[4])), y0 = fminf(fminf(a[1], a[5]), fminf(b[1], b[5])), y1 = fmaxf(fmaxf(a[1], a[5]), fmaxf(b[1], b[5])); if (x1 < 0 || y1 < 0 || x0 >= W || y0 >= H) continue;
        const float lit = 2 - fabsf(a[2]) / layer; if (lit <= 0 || a[2] < -0.8f * far) continue; const size_t i = (size_t)r * st * ns + (size_t)c * st; const float there = w[i] * cov[i] * (1 - fin * inner[i]) * (lit > 1 ? 1 : lit) * a[3] * a[3]; if (there <= 0) continue;
        const float lu = fmaxf(hypotf(a[4] - a[0], a[5] - a[1]), hypotf(b[4] - b[0], b[5] - b[1])), lv = fmaxf(hypotf(b[0] - a[0], b[1] - a[1]), hypotf(b[4] - a[4], b[5] - a[5])); int nu = (int)(1.3f * lu) + 1, nv = (int)(1.3f * lv) + 1; if (nu > 1500) nu = 1500; if (nv > 1500) nv = 1500;
        const float each = mass * there / (nu * nv), at_ = fminf(0.9999f, fmaxf(0, a[2] / (4 * layer) + 0.5f)) * (K - 1); const int zi = (int)at_; const float zf = at_ - zi, z0 = each * sqrtf(1 - zf), z1 = each * sqrtf(zf); float *d0 = deep + (size_t)zi * W * H, *d1 = d0 + (size_t)W * H; const float heat = each * s * s * (hA[i] + g * cov[i] * (hB[i] - hA[i]));
        for (int j = 0; j < nv; j++) { const float v = (j + 0.5f) / nv, lx = a[0] + (b[0] - a[0]) * v, ly = a[1] + (b[1] - a[1]) * v, rx = a[4] + (b[4] - a[4]) * v, ry = a[5] + (b[5] - a[5]) * v; const float dx = (rx - lx) / nu, dy = (ry - ly) / nu; float x = lx + dx * 0.5f, y = ly + dy * 0.5f;
          for (int k = 0; k < nu; k++, x += dx, y += dy) { if (!(x >= 0 && y >= 0 && x < W - 1 && y < H - 1)) continue; const int X = (int)x, Y = (int)y; const float fx = x - X, fy = y - Y; float *t = o + ((size_t)Y * W + X) * 2, *u = t + W * 2; const float p00 = (1 - fx) * (1 - fy), p10 = fx * (1 - fy), p01 = (1 - fx) * fy, p11 = fx * fy; t[0] += each * p00; t[1] += heat * p00; t[2] += each * p10; t[3] += heat * p10; u[0] += each * p01; u[1] += heat * p01; u[2] += each * p11; u[3] += heat * p11; const size_t w0 = (size_t)Y * W + X; d0[w0] += z0 * p00; d0[w0 + 1] += z0 * p10; d0[w0 + W] += z0 * p01; d0[w0 + W + 1] += z0 * p11; d1[w0] += z1 * p00; d1[w0 + 1] += z1 * p10; d1[w0 + W] += z1 * p01; d1[w0 + W + 1] += z1 * p11; } } } }
    free(line[0]); free(line[1]);
#pragma omp for schedule(static)
    for (int y = 0; y < H; y++) for (int t = 0; t < T; t++) if (own[t]) { const float *q = own[t] + (size_t)y * W * 2; for (int x = 0; x < W; x++) { m[(size_t)y * W + x] += q[x * 2]; mh[(size_t)y * W + x] += q[x * 2 + 1]; } for (int k = 0; k < K; k++) { const size_t at = ((size_t)k * H + y) * W; const float *g1 = own[t] + (size_t)W * H * 2 + at; for (int x = 0; x < W; x++) slices[at + x] += g1[x]; } }
    free(o); }
  free(own);
}
