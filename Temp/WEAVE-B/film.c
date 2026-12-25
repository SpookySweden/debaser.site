/* ONE FLIGHT THROUGH ALL FIVE DEPTHS, threads only: each depth's threads gathered once, then as many pictures as wanted. kept/film kept=kept from=0 to=500 out=<dir>/   (raw pictures of 3 bytes a cell; run.sh's like: film.sh)
 * Between two depths matter goes over from the coarser threads to the finer, by where it lies and how near one is: never both in full. A thread's light is dealt between two slices by the ROOT of its share: as light goes by the square, it stays the same wherever it stands between them. */
#define FILM
#include "weave.c"
typedef struct { Line *lines; int many; V *P; float *M, *Rho; double look[3], wide; float across; } Patch; static Patch its[6];
static double at_[3], width_; static int only_;
static inline float ease(float t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
static float over(int k, float d) { return k < 2 || only_ ? (k < 2 ? 1 : 0) : k > 5 ? 0 : ease((d - (k - 0.9f)) / 0.8f); }
static inline void lay2(float x, float y, float D, float m, float hot) { /* between four cells and two slices */
  x -= 0.5f; y -= 0.5f; if (!(x >= 0 && y >= 0 && x < w - 1 && y < h - 1)) return; const float t = (D - far_) / (2 * half_) + 0.5f; if (!(t > 0 && t < 1)) return; const float l = m * per * layer(t) * (far_ / D) * (far_ / D), z = t * (K - 1); const int X = (int)x, Y = (int)y, Z = (int)z; const float a = x - X, b = y - Y, c = z - Z, wz[2] = { sqrtf(1 - c), sqrtf(c) };
  for (int s = 0; s < 2; s++) { float *o = own_ + (((size_t)(Z + s) * h + Y) * w + X) * 2; const float v = l * wz[s], p = v * (1 - a) * (1 - b), q = v * a * (1 - b), r = v * (1 - a) * b, u = v * a * b; o[0] += p; o[1] += p * hot; o[2] += q; o[3] += q * hot; o[w * 2] += r; o[w * 2 + 1] += r * hot; o[w * 2 + 2] += u; o[w * 2 + 3] += u * hot; } }
static float every_, bright_;
static void draw(int k, float d) {
  const Patch *p = its + k; const float s = p->wide / width_, mine = over(k, d), finer = over(k + 1, d); if (mine <= 0) return; const V off = { (p->look[0] - at_[0]) / width_, (p->look[1] - at_[1]) / width_, (p->look[2] - at_[2]) / width_, 0 }; const float s3 = s * s * s;
  const V fine = k < 5 ? (V){ (its[k + 1].look[0] - at_[0]) / width_, (its[k + 1].look[1] - at_[1]) / width_, (its[k + 1].look[2] - at_[2]) / width_, 0 } : all(0); const float rf = k < 5 ? 1 / (0.52f * (float)(its[k + 1].wide / width_)) : 0, rm = 1 / (0.52f * s);
#pragma omp parallel
  { sheet();
#pragma omp for schedule(dynamic, 64)
  for (int i = 0; i < p->many; i++) { const Line l = p->lines[i]; V a = all(1e9f); int had = 0;
    for (int j = 0; j < l.n; j++) { V q = (p->P[l.at + j] - look) * s + off; const float hot = p->P[l.at + j][3]; q[3] = hot; const V b = seen(q + look); const int ok = b[0] < 1e6f;
      if (ok && had && (fabsf(a[2] - far_) < half_ || fabsf(b[2] - far_) < half_) && !((a[0] < 0 && b[0] < 0) || (a[1] < 0 && b[1] < 0) || (a[0] > w && b[0] > w) || (a[1] > h && b[1] > h))) {
        float there = mine; if (k > 1) { const V e = q - off; there *= ease((1 - sqrtf(dot3(e, e)) * rm) * 3); } if (k < 5 && finer > 0) { const V e = q - fine; there *= 1 - finer * ease((1 - sqrtf(dot3(e, e)) * rf) * 3); } if (there > 0) {
          const V g = b - a; const int n = (int)(1.7f * fmaxf(fabsf(g[0]), fabsf(g[1]))) + 1; const float end = fminf(1, fminf(j, l.n - j) / 12.0f), whole = there * end * 0.5f * (p->M[l.at + j] + p->M[l.at + j - 1]) * s3, m = whole / n; if (n < 2000) for (int c = 0; c < n; c++) { const V v = a + g * ((c + 0.5f) / n); lay2(v[0], v[1], v[2], m, v[3]); }
          if (every_ > 0) { const u32 id = dice(i, 977 + k) + j * 7919u; const float mass = 0.5f * (p->M[l.at + j] + p->M[l.at + j - 1]) * s3, ov = p->Rho[l.at + j] / 60; float many1 = mass / every_ * (ov > 1 ? powf(ov, -0.75f) : 1); const int most = (int)many1 + 1; for (int c = 0; c < most && c < 40; c++) { /* (the nth to so much matter comes in as one nears: by its own number, slowly) */ const float in = ease((many1 / (c + unit(dice(id, c * 3 + 5)) + 1e-4f) - 1) * 2.5f); if (in <= 0) continue; const V v = a + g * unit(dice(id, c * 3 + 6)); const int x = (int)floorf(v[0]), y = (int)floorf(v[1]); if (x < 0 || y < 0 || x >= w || y >= h) continue; const float la = layer((v[2] - far_) / (2 * half_) + 0.5f) * in * there; float li = 0.1f * bright_ * powf(unit(dice(id, c * 3 + 7)) + 1e-5f, -0.8f) * la; if (li > 1) li = 1; float *o = star + (y * w + x) * 2;
#pragma omp atomic
              o[0] += li;
#pragma omp atomic
              o[1] += li * unit(dice(id, c * 3 + 8)); } } } }
      a = b; had = ok; } }
  }
}
/* ---- the inks (paint.py's, the same sums) */
static void soft2(float *a, float *b, int r) { if (r < 1) return; const float by = 1.0f / (2 * r + 1); for (int pass = 0; pass < 3; pass++) {
#pragma omp parallel for
    for (int y = 0; y < h; y++) { float s = 0; const float *l = a + y * w; for (int i = -r; i <= r; i++) s += l[i < 0 ? 0 : i]; for (int x = 0; x < w; x++) { b[y * w + x] = s * by; s += l[x + r + 1 < w ? x + r + 1 : w - 1] - l[x - r > 0 ? x - r : 0]; } }
#pragma omp parallel for
    for (int x = 0; x < w; x++) { float s = 0; for (int i = -r; i <= r; i++) s += b[(i < 0 ? 0 : i) * w + x]; for (int y = 0; y < h; y++) { a[y * w + x] = s * by; s += b[(y + r + 1 < h ? y + r + 1 : h - 1) * w + x] - b[(y - r > 0 ? y - r : 0) * w + x]; } } } }
static int up(const void *a, const void *b) { const float x = *(float *)a, y = *(float *)b; return (x > y) - (x < y); }
static float table(const float *t, float d) { int k = (int)d; if (k > 4) k = 4; if (k < 1) k = 1; return t[k] + (t[k + 1] - t[k]) * (d - k); }
static inline float cl(float v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
static float warmth[3]; static int warm_;
static void paint(float d, unsigned char *px) {
  static const float THIN[] = { 0, -2.5, -3, -3.7, -4.4, -5 }, OLD[] = { 0, 5.6, 5.7, 8.1, 8.6, 8.1 }, THICK[] = { 0, 4.2, 6.5, 9.8, 9.6, 10.5 }, HIDE[] = { 0, 1200, 120, 120, 120, 200 }, ALL[] = { 0, 1, 1, 1, .75, .42 }, SC[7][3] = { { 88, 65, 168 }, { 136, 69, 169 }, { 191, 76, 161 }, { 232, 86, 136 }, { 255, 128, 110 }, { 255, 240, 0 }, { 250, 248, 242 } }, ST[4][3] = { { 126, 166, 255 }, { 250, 248, 242 }, { 255, 147, 104 }, { 255, 92, 122 } }, GR[3] = { 3, 7, 5 }; static const int BAY[16] = { 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 };
  const int n = w * h; static float *m, *lh, *ab, *gas, *t1, *t2; if (!m) { m = malloc(n * 4); lh = malloc(n * 4); ab = malloc(n * 4); gas = malloc(n * 4); t1 = malloc(n * 4); t2 = malloc(n * 4); } const float hide = table(HIDE, d), thin = table(THIN, d), thick = table(THICK, d), old = table(OLD, d), much = table(ALL, d);
#pragma omp parallel for
  for (int i = 0; i < n; i++) { float before = 0, l2 = 0, ms = 0, hm = 0; for (int k = 0; k < K; k++) { const float *q = lit + ((size_t)k * n + i) * 2, v = q[0]; if (v <= 0) continue; l2 += v * v * expf(-(before + v * 0.5f) / hide); before += v; ms += v; hm += q[1]; } m[i] = sqrtf(l2) + 0.03f; /* (0.03 of even: the thin cloth between the threads) */ lh[i] = log2f(hm / fmaxf(ms, 1e-30f) + 1e-30f); }
  int c = 0; for (int y = 0; y < h; y += 2) for (int x = 0; x < w; x += 2) if (lh[y * w + x] > -90) t1[c++] = lh[y * w + x]; if (c > 100) { qsort(t1, c, 4, up); const float q[3] = { t1[(int)(c * 0.25f)], t1[(int)(c * 0.997f)], t1[(int)(c * 0.98f)] }; for (int i = 0; i < 3; i++) warmth[i] = warm_ ? warmth[i] + (q[i] - warmth[i]) * 0.06f : q[i]; warm_ = 1; }
  memset(gas, 0, n * 4); const float A[4] = { -6.06, -4.06, -2, 1e9 }, R[3] = { .0022, .0055, .013 }; for (int k = 0; k < 3; k++) { for (int i = 0; i < n; i++) { /* (each class goes over into the next, so no cell leaps) */ const float v = lh[i] - warmth[2], in = k == 0 ? cl((v - A[0]) * 2) : cl((v - A[k]) * 2 + 0.5f), out = k == 2 ? 0 : cl((v - A[k + 1]) * 2 + 0.5f); t1[i] = m[i] * (in - out); } soft2(t1, t2, (int)(R[k] * w + 0.5f)); for (int i = 0; i < n; i++) gas[i] += t1[i]; }
  memcpy(ab, m, n * 4); soft2(ab, t2, 2);
#pragma omp parallel for
  for (int i = 0; i < n; i++) { const float lm = log2f(m[i] + 0.02f), la = log2f(ab[i] + 0.02f), t = cl((lm - thin) / (thick - thin)), fine = cl((lm - la) / 3.2f), warm = cl((lh[i] - warmth[0]) / fmaxf(0.5f, warmth[1] - warmth[0])), skirt = cl(log2f(1 + 1.6f * gas[i]) / (7 + (thick - old) * 0.5f)), at = cl(0.2f * warm + 0.9f * powf(t, 1.55f)) * 6; const int j = at >= 6 ? 5 : (int)at;
    const float part = fminf(1, 0.055f + 1.02f * powf(t, 1.6f) + 0.3f * fine * (1 - t)), glow = 0.78f * powf(skirt, 1.7f) * (1 - 0.7f * part), tone = fminf(1, floorf((1 - (1 - part) * (1 - glow)) * much * 20 + (BAY[(i / w & 3) * 4 + (i % w & 3)] + 0.5f) / 16) / 20), g = glow / (glow + part), s = star[i * 2], gone = 1 - expf(-0.4f * s), age = cl(0.1f + 0.42f * cl((la + 1) * 0.2f) + 0.3f * (star[i * 2 + 1] / fmaxf(s, 1e-6f) - 0.5f));
    for (int q = 0; q < 3; q++) { const float ink = SC[j][q] + (SC[j + 1][q] - SC[j][q]) * (at - j), rosy = q == 0 ? 223.8f : q == 1 ? 84.4f : 141.2f, wide1 = rosy + (ST[2][q] - rosy) * 0.9f * skirt; float v = GR[q] + (ink + (wide1 - ink) * g - GR[q]) * tone; float si = ST[0][q] + (ST[1][q] - ST[0][q]) * cl(age / 0.35f); si += (ST[2][q] - si) * cl((age - 0.35f) / 0.35f); si += (ST[3][q] - si) * cl((age - 0.7f) / 0.3f); v += (2.5f * si - v) * gone; px[i * 3 + q] = v < 0 ? 0 : v > 255 ? 255 : (unsigned char)(v + 0.5f); } }
}
int main(int argc, char **argv) {
  argc_ = argc; argv_ = argv; clock0 = omp_get_wtime(); const char *kept = word("kept", "kept"); w = num("w", 384); h = num("h", 216); char f[400]; double mid[6][3], lk[6][3], way[6][3]; withnet = 1;
  { sprintf(f, "%s/places.txt", kept); FILE *in = fopen(f, "r"); if (!in) return 1; for (int k = 1; k < 6; k++) for (int c = 0; c < 9; c++) if (fscanf(in, "%lf", c < 3 ? &mid[k][c] : c < 6 ? &lk[k][c - 3] : &way[k][c - 6]) != 1) return 1; fclose(in); }
  for (int c = 0; c < 3; c++) at_[c] = mid[5][c] + lk[5][c];
  net = aligned_alloc(64, 256 * 128 * 128 * 16); { sprintf(f, "%s/net.bin", kept); FILE *in = fopen(f, "rb"); if (!in || fread(net, 16, 256 * 128 * 128, in) != 256 * 128 * 128) return 1; fclose(in); }
  const float cells = 1.0f / 384; const int want[6] = { 0, 24000, 10000, 12000, 12000, 8000 }, rounds[6] = { 0, 14, 14, 14, 10, 20 }; const int along[6] = { 0, 6, 6, 5, 20, 6 }; const float across[6] = { 0, 2, 2, 1.8, 2.5, 4 }, kink[6] = { 0, .5, .5, .5, 0, .5 }, len[6] = { 0, .5, .7, .8, 1, 1 };
  for (int k = 1; k < 6; k++) { int head[8]; float real[8]; sprintf(f, "%s/cloth-%d.bin", kept, k); FILE *in = fopen(f, "rb"); if (!in || fread(head, 4, 8, in) != 8 || fread(real, 4, 8, in) != 8) return 1; nx = head[0]; ny = head[1]; nz = head[2]; const size_t n = (size_t)nx * ny * nz; cloth = aligned_alloc(64, n * 16); if (fread(cloth, 16, n, in) != n) return 1; fclose(in); memcpy(lo, head + 4, 12); const float wide = real[0]; gap = real[2] / wide; netscale = gap * 300; kinks = kink[k]; for (size_t i = 0; i < n; i++) if (cloth[i * 4] < 1e5f) for (int c = 0; c < 3; c++) cloth[i * 4 + c] /= wide;
    // (Each depth's threads lie about the same place, the one flown to.)
    look = (V){ (at_[0] - mid[k][0]) / wide, (at_[1] - mid[k][1]) / wide, (at_[2] - mid[k][2]) / wide, 0 }; many = nodes = 0; threads(1.3f * cells, len[k], want[k], 1, 11, 0.8f); S = 256; cell_ = 1.1f / S; if (!mesh) mesh = aligned_alloc(64, (size_t)S * S * S * 4); gather(rounds[k], across[k] * cells, 0.8f, along[k]);
    for (int i = 0; i < nodes; i++) { P[i] -= look * (V){ 1, 1, 1, 0 }; } its[k] = (Patch){ lines, many, P, M, Rho, { at_[0], at_[1], at_[2] }, wide }; free(P0); free(T); free(cloth); }
  look = all(0); lit = malloc(SIZE * 4); star = malloc((size_t)w * h * 8); unsigned char *px = malloc(w * h * 3); const V axis = unitv((V){ way[5][0], way[5][1], way[5][2], 0 }); V side = unitv((V){ -axis[2], 0, axis[0], 0 }), upw = { axis[1] * side[2] - axis[2] * side[1], axis[2] * side[0] - axis[0] * side[2], axis[0] * side[1] - axis[1] * side[0], 0 };
  const int fps = num("fps", 25), fall = 12 * fps, round = 8 * fps, from = num("from", 0), to = num("to", fall + round); double spent = 0; int made = 0; only_ = 0;
  for (int i = from; i < to; i++) { float t = i < fall ? (float)i / fall : 1, r = i < fall ? 0 : (float)(i - fall) / round; const float eased = t * t * (3 - 2 * t), end = num("end", 5), d = num("depth", 1 + (end - 1) * (0.35f * eased + 0.65f * t)), turn = (num("turn", 20 + 25 * t) + 360 * (r * r * (3 - 2 * r) * 0.4f + 0.6f * r)) * M_PI / 180, roll = 25 * M_PI / 180;
    const double t0 = omp_get_wtime(); width_ = pow(4, 1 - d); ahead_ = side * cosf(turn) + upw * sinf(turn); const V ov = upw * cosf(turn) - side * sinf(turn); right_ = axis * cosf(roll) + ov * sinf(roll); down_ = ov * cosf(roll) - axis * sinf(roll); far_ = 1; half_ = 0.1f; zoom = 1; eye = look - ahead_; per = (float)w * w / (1.5f * half_);
    memset(lit, 0, SIZE * 4); memset(star, 0, (size_t)w * h * 8); const float sh = ease((d - 3.2f) / 0.8f); every_ = sh > 0 ? num("every", d < 4 ? 2.2e-5 : 2.2e-5 * pow(14, d - 4)) / fmaxf(sh, 0.02f) : 0; bright_ = d < 4 ? 0.55f : 0.55f + 0.75f * (d - 4);
    for (int k = 1; k < 6; k++) draw(k, d); added(); paint(d, px); spent += omp_get_wtime() - t0; made++; sprintf(f, "%s%04d.ppm", word("out", "/tmp/film-"), i); FILE *o = fopen(f, "wb"); fprintf(o, "P6 %d %d 255\n", w, h); fwrite(px, 3, w * h, o); fclose(o); }
  fprintf(stderr, "%.0f ms a picture (%d of them, %d by %d)\n", 1000 * spent / made, made, w, h); return 0;
}
