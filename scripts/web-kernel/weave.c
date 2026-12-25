/*
 * THE WEAVE ON THE PAGE: what `cloth.c` (lane A) gathers, cut into parts and thrown onto a picture, every part knowing two places: its own, and where the same bit of matter stands in the leaf of the depth before (`web-weave.ts`, `web-throw.ts`).
 * So a finer leaf begins as the coarser one it lies in, to the cell, and goes over into itself; nothing is there twice and nothing fades. Every sum is one that all browsers do alike.
 */
#include "cloth.c"
/** A part: eight whole numbers. Its place (three, over `reach` each way), its heat and its matter by their logarithm (1024 to a doubling, from -40), and the place it comes from (three, over twice `reach`); till that is known (`joined`), where on its leaf it is: along and across, sixteen to a dot, from the leaf's first square on. */
#define PART 8
#define WHERE(P) (((u32)whole(Z_(P)) * boxes >> 16) * boxes + ((u32)whole(Y_(P)) * boxes >> 16)) * boxes + ((u32)whole(X_(P)) * boxes >> 16)
/** A leaf's parts; as `parted` in cloth.c. `b`: its squares, counted from its first. */
OUT int cut(const float *at0, const float *go0, const int *b0, const int *next, int blocks, float each, const Mesh *box, const float *m, float cells, float per, float reach, int boxes, u16 *out, u16 *where, int room) {
  int many = 0, c[8]; float w[8]; const V TO = ALL(65536 / (2 * reach)), R = ALL(reach); for (int k = 0; k < blocks; k += 1) {
    const int own[4] = { k, next[k * 3], next[k * 3 + 1], next[k * 3 + 2] }; const float *go = go0 + k * BLOCK * 4;
    for (int j = 0; j < SIDE; j += 1) { /* (What is left over at a row's beginning goes by dice: begun at a half, a row worth less than half a part would never give any, and where matter lies thickest most of it would be lost.) */ float left = unit(dice((u32)(b0[k * 2] * 73856093) ^ (u32)((b0[k * 2 + 1] * SIDE + j) * 19349663), 5)); const int J = j == SIDE - 1; for (int i = 0; i < SIDE; i += 1) { const int I = i == SIDE - 1; const int b1 = own[I], b2 = own[J * 2], b3 = own[I + J * 2]; if (b1 < 0 || b2 < 0 || b3 < 0) continue;
      const int o0 = (k * BLOCK + j * SIDE + i) * 4, o1 = (b1 * BLOCK + j * SIDE + ((i + 1) & 31)) * 4, o2 = (b2 * BLOCK + ((j + 1) & 31) * SIDE + i) * 4, o3 = (b3 * BLOCK + ((j + 1) & 31) * SIDE + ((i + 1) & 31)) * 4;
      const V a = GET(at0 + o0), b = GET(at0 + o1), d = GET(at0 + o2), e = GET(at0 + o3), v = GET(go + (j * SIDE + i) * 4); const float U = b0[k * 2] * SIDE + i, W1 = b0[k * 2 + 1] * SIDE + j;
      if (X_(a) * X_(a) + Y_(a) * Y_(a) + Z_(a) * Z_(a) > reach * reach) continue; float heat = W_(a), lies = 0; if (about(box, a, c, w)) { const V f = read8(m, c, w); lies = W_(f); if (lies > 0) { const V o = wasm_f32x4_replace_lane(SUB(v, MUL(f, ALL(1 / lies))), 3, 0); heat += total(MUL(o, o)); } }
      const V s = wasm_f32x4_replace_lane(SUB(b, a), 3, 0), s1 = wasm_f32x4_replace_lane(SUB(e, d), 3, 0), t = wasm_f32x4_replace_lane(SUB(d, a), 3, 0), t1 = wasm_f32x4_replace_lane(SUB(e, b), 3, 0); float l = total(MUL(s, s)), l1 = total(MUL(s1, s1)), h = total(MUL(t, t)), h1 = total(MUL(t1, t1)); if (l1 > l) l = l1; if (h1 > h) h = h1;
      int nu = (int)(__builtin_sqrtf(l) * cells * 1.3f) + 1, nv = (int)(__builtin_sqrtf(h) * cells * 1.3f) + 1; if (nu > 200) nu = 200; if (nv > 200) nv = 200; const float whole1 = each * W_(v), part = whole1 / (nu * nv), least = lies / (cells * cells * per); const u16 hot = whole((lb_(heat + 1e-12f) + 40) * 1024);
      #define SET_(P0, fx, fy, much) { const V P = MUL(ADD(P0, R), TO); u16 *u = out + PART * many; u[0] = whole(X_(P)); u[1] = whole(Y_(P)); u[2] = whole(Z_(P)); u[3] = hot; u[4] = much; u[5] = whole((U + (fx)) * 16); u[6] = whole((W1 + (fy)) * 16); u[7] = 0; where[many++] = (u16)(WHERE(P)); }
      if (part >= least) { const u16 much = whole((lb_(part) + 40) * 1024); for (int y = 0; y < nv; y += 1) { const V T = ALL((y + 0.5f) / nv), p = MID(a, d, T), q = MID(b, e, T) ; for (int x = 0; x < nu && many < room; x += 1) { SET_(MID(p, q, ALL((x + 0.5f) / nu)), (x + 0.5f) / nu, (y + 0.5f) / nv, much) } } }
      else { left += whole1 / least; const u16 much = whole((lb_(least) + 40) * 1024); const int stay = (int)left; left -= stay; for (int x = 0; x < stay && many < room; x += 1) { const float fx = (x + 0.5f) / stay, fy = unit((u32)(many * 2654435761u) * 0x85ebca6bu); const V X = ALL(fx), Y = ALL(fy); SET_(MID(MID(a, b, X), MID(d, e, X), Y), fx, fy, much) } } } }
  }
  return many;
}
/** The balls the parts of each box lie in: their own places (`s` 0), or where they come from. */
static void balls_(const u16 *out, int R, const int *first, int boxes3, float reach, float *ball, int s) {
  for (int k = 0; k < boxes3; k += 1) { float far = 0; const float by = (s ? 4 : 2) * reach / 65536, off = (s ? 2 : 1) * reach; float *b = ball + k * 8 + s * 4; for (int c = 0; c < 3; c += 1) { const u16 *q = out + (s ? 5 + c : c) * R; int lo = 65535, hi = 0; for (int i = first[k]; i < first[k + 1]; i += 1) { if (q[i] < lo) lo = q[i]; if (q[i] > hi) hi = q[i]; } b[c] = (lo + hi) * 0.5f * by - off; const float h = (hi - lo) * 0.5f * by; far += h * h; } b[3] = __builtin_sqrtf(far); }
}
/** A place on a leaf, read between its four dots: 0 where it has none. */
static inline int onleaf_(const short *at, const int *ids, int nx, int ny, float u, float v, float *p) {
  const float fu = __builtin_floorf(u), fv = __builtin_floorf(v), x = u - fu, y = v - fv; const int a = (int)fu, b = (int)fv; p[0] = p[1] = p[2] = 0;
  for (int q = 0; q < 4; q += 1) { const int i = a + (q & 1), j = b + (q >> 1), bx = i >> 5, by = j >> 5; if (bx < 0 || by < 0 || bx >= nx || by >= ny) return 0; const int k = ids[by * nx + bx]; if (k < 0) return 0; const short *s = at + (k * BLOCK + (j & 31) * SIDE + (i & 31)) * 4; const float w = (q & 1 ? x : 1 - x) * (q >> 1 ? y : 1 - y); for (int c = 0; c < 3; c += 1) p[c] += w * s[c]; }
  return 1;
}
/** Parts put in order by their boxes, in rows of their own (made up to four); `first`: where each box begins; `ball`: eight numbers a box, the ball its parts lie in, and room for the one they come from (`joined`). */
OUT void seated(const u16 *in, const u16 *where, int n, int boxes3, float reach, int *first, u16 *out, float *ball) {
  const int R = (n + 7) & ~3; for (int i = 0; i <= boxes3; i += 1) first[i] = 0; for (int i = 0; i < n; i += 1) first[where[i] + 1] += 1; for (int i = 0; i < boxes3; i += 1) first[i + 1] += first[i];
  for (int i = 0; i < n; i += 1) { const u16 *a = in + i * PART; const int o = first[where[i]]++; for (int c = 0; c < PART; c += 1) out[c * R + o] = a[c]; } for (int i = boxes3; i > 0; i -= 1) first[i] = first[i - 1]; first[0] = 0;
  balls_(out, R, first, boxes3, reach, ball, 0);
}
/** The leaf of the depth before is there: every part is told where it stands on that one. `at`: that leaf's dots, four each (`afresh`), `keeps` to a picture's width of its own; `ids`: which of its squares lies where (`nx` by `ny` of them), -1 none; `u0`, `v0`: this leaf's first dot on that one's lattice, `per` of those to one of these; `by`, `off`: from that one's measure to this one's. A part with nothing there comes from where it is. */
OUT void joined(u16 *parts, int n, const int *first, int boxes3, float reach, float *ball, const short *at, const int *ids, int nx, int ny, float keeps, float per, float u0, float v0, float by, const float *off) {
  const int R = (n + 7) & ~3; u16 *F = parts + 5 * R, *G = F + R, *H = G + R; const float own = 2 * reach / 65536, to = 65536 / (4 * reach);
  for (int i = 0; i < n; i += 1) { float p[3]; if (!onleaf_(at, ids, nx, ny, u0 + F[i] * (0.0625f * per), v0 + G[i] * (0.0625f * per), p)) for (int c = 0; c < 3; c += 1) p[c] = parts[c * R + i] * own - reach; else for (int c = 0; c < 3; c += 1) p[c] = p[c] / keeps * by + off[c]; F[i] = whole((p[0] + 2 * reach) * to); G[i] = whole((p[1] + 2 * reach) * to); H[i] = whole((p[2] + 2 * reach) * to); }
  balls_(parts, R, first, boxes3, reach, ball, 1);
}
/** The same for its galaxies: where on the leaf each is lies in its fifth and sixth. */
OUT void joinedstars(float *stars, int n, const short *at, const int *ids, int nx, int ny, float keeps, float per, float u0, float v0, float by, const float *off) {
  for (int i = 0; i < n; i += 1, stars += 8) { float p[3]; const int there = onleaf_(at, ids, nx, ny, u0 + stars[4] * per, v0 + stars[5] * per, p); for (int c = 0; c < 3; c += 1) stars[4 + c] = there ? p[c] / keeps * by + off[c] : stars[c]; }
}
/** DRAWN TOGETHER ACROSS THE TIDE (`web-strands.ts`). First how thick matter lies: `n` parts into a mesh of `N` squares a way over `reach` each way, . */
OUT void heaped(const u16 *in, int n, int N, float *m) {
  const int NN = N * N, all = N * NN; __builtin_memset(m, 0, (u32)all * 4); const float to = N / 65536.0f;
  for (int i = 0; i < n; i += 1, in += PART) { const float x = in[0] * to - 0.5f, y = in[1] * to - 0.5f, z = in[2] * to - 0.5f; if (!(x >= 0 && y >= 0 && z >= 0 && x < N - 1 && y < N - 1 && z < N - 1)) continue; const int a = (int)x, b = (int)y, c = (int)z; const float u = x - a, v = y - b, w = z - c, q = two_e((in[4] * (1.0f / 1024) - 40) * 0.69314718f), q1 = q * w, q0 = q - q1; float *o = m + c * NN + b * N + a;
    o[0] += q0 * (1 - v) * (1 - u); o[1] += q0 * (1 - v) * u; o[N] += q0 * v * (1 - u); o[N + 1] += q0 * v * u; o += NN; o[0] += q1 * (1 - v) * (1 - u); o[1] += q1 * (1 - v) * u; o[N] += q1 * v * (1 - u); o[N + 1] += q1 * v * u; }
}
/** A mesh evened out `soft` times (`spare`: as large). */
OUT void softer(float *m, int N, int soft, float *spare) {
  const int NN = N * N, all = N * NN;
  for (int pass = 0; pass < soft; pass += 1) for (int c = 0; c < 3; c += 1) { const int step = c == 0 ? 1 : c == 1 ? N : NN; __builtin_memcpy(spare, m, (u32)all * 4); for (int i = step; i + step + 4 <= all; i += 4) PUT(m + i, ADD(MUL(GET(spare + i), ALL(0.5f)), MUL(ADD(GET(spare + i - step), GET(spare + i + step)), ALL(0.25f)))); }
}
/** The tide at a place (the mesh's squares, from its first one's middle): the way it presses least, how much of the law holds there, and how surely a leaf is torn there everywhere. `tide`: eight numbers a node, `tn` a way over the same room. */
static inline float tidal_(const float *p, int N, const float *tide, int tn, float *d, float *torn) {
  const float per = (float)(tn - 1) / N, x = (p[0] + 0.5f) * per, y = (p[1] + 0.5f) * per, z = (p[2] + 0.5f) * per; if (!(x >= 0 && y >= 0 && z >= 0 && x < tn - 1 && y < tn - 1 && z < tn - 1)) return 0; const int a = (int)x, b = (int)y, c = (int)z; const float u = x - a, v = y - b, w = z - c; V t = ALL(0), r = t;
  for (int q = 0; q < 8; q += 1) { const V s = ALL((q & 1 ? u : 1 - u) * (q & 2 ? v : 1 - v) * (q & 4 ? w : 1 - w)); const float *o = tide + (((c + (q >> 2)) * tn + b + ((q >> 1) & 1)) * tn + a + (q & 1)) * 8; t = ADD(t, MUL(GET(o), s)); r = ADD(r, MUL(GET(o + 4), s)); } const float xx = X_(t), yy = Y_(t), zz = Z_(t), xy = W_(t), xz = X_(r), yz = Y_(r), holds = Z_(r); if (holds < 0.02f) return 0; *torn = W_(r);
  float d0, d1, d2; if (xx >= yy && xx >= zz) { d0 = xx; d1 = xy; d2 = xz; } else if (yy >= zz) { d0 = xy; d1 = yy; d2 = yz; } else { d0 = xz; d1 = yz; d2 = zz; }
  for (int k = 0; k < 2; k += 1) { const float e0 = xx * d0 + xy * d1 + xz * d2, e1 = xy * d0 + yy * d1 + yz * d2, e2 = xz * d0 + yz * d1 + zz * d2, l = 1 / __builtin_sqrtf(e0 * e0 + e1 * e1 + e2 * e2 + 1e-30f); d0 = e0 * l; d1 = e1 * l; d2 = e2 * l; } d[0] = d0; d[1] = d1; d[2] = d2; return holds;
}
/** The mesh evened out ALONG the tide, over `along` places before and behind, `far` squares apart: so a ridge is one that runs that way. Into `to`. */
OUT void combed(const float *m, int N, const float *tide, int tn, int along, float far, float *to) {
  const int NN = N * N; for (int c = 0, i = 0; c < N; c += 1) for (int b = 0; b < N; b += 1) for (int a = 0; a < N; a += 1, i += 1) { const float p[3] = { a, b, c }; float d[3], torn; if (m[i] <= 0 && !(a > 0 && m[i - 1] > 0)) { to[i] = m[i]; continue; } if (tidal_(p, N, tide, tn, d, &torn) <= 0) { to[i] = m[i]; continue; } float all = 0; int many = 0;
    for (int k = -along; k <= along; k += 1) { const float px = a + k * far * d[0], py = b + k * far * d[1], pz = c + k * far * d[2]; if (!(px >= 0 && py >= 0 && pz >= 0 && px < N - 1 && py < N - 1 && pz < N - 1)) continue; const int a1 = (int)px, b1 = (int)py, c1 = (int)pz; const float f = px - a1, g = py - b1, h = pz - c1; const float *o = m + c1 * NN + b1 * N + a1, *q = o + NN; many += 1; all += ((o[0] + (o[1] - o[0]) * f) * (1 - g) + (o[N] + (o[N + 1] - o[N]) * f) * g) * (1 - h) + ((q[0] + (q[1] - q[0]) * f) * (1 - g) + (q[N] + (q[N + 1] - q[N]) * f) * g) * h; }
    to[i] = many ? all / many : 0; }
}
/** Whether what lies in a square runs on as a thread, whichever way: of thirteen ways the one along which the least that lies 3 and 6 squares before and behind is most, against what lies here (0 to 1). */
static inline float runs_(const float *m, int N, int x, int y, int z) {
  static const signed char ways[13][3] = { { 1, 0, 0 }, { 0, 1, 0 }, { 0, 0, 1 }, { 1, 1, 0 }, { 1, -1, 0 }, { 1, 0, 1 }, { 1, 0, -1 }, { 0, 1, 1 }, { 0, 1, -1 }, { 1, 1, 1 }, { 1, 1, -1 }, { 1, -1, 1 }, { 1, -1, -1 } }; if (x < 7 || y < 7 || z < 7 || x >= N - 7 || y >= N - 7 || z >= N - 7) return 1; float best = 0; const float here = m[(z * N + y) * N + x] + 1e-20f;
  for (int w = 0; w < 13; w += 1) { const int k = w < 3 ? 3 : 2, d = ((ways[w][2] * N + ways[w][1]) * N + ways[w][0]) * k; float low = 1e30f; for (int j = -2; j <= 2; j += 1) { if (!j) continue; /* (A thread seldom lies just on one of thirteen ways: the most of the square and its two neighbours counts.) */ const float *o = m + (z * N + y) * N + x + d * j; float v = o[0]; const int side[6] = { 1, -1, N, -N, N * N, -N * N }; for (int q = 0; q < 6; q += 1) if (o[side[q]] > v) v = o[side[q]]; if (v < low) low = v; } if (low > best) best = low; }
  best /= here; return best > 1 ? 1 : best;
}
/** One place drawn to the ridge beside it, across the tide. `p`: in the mesh's squares from its first one's middle. `e`: turns, how far it goes in the first turn and in the last, how soon it goes so far; and `e[4]`, `e[5]`: where the mesh evened out along the tide (`m`) holds less than that share of what lay there before (`own`) something lies ATHWART the tide: if it runs on some other way (`runs_`) it is a thread with a way of its own, and keeps it; if none, a clump, and is drawn out. */
static inline void ridge_(float *p, const float *m, const float *own, int N, const float *tide, int tn, const float *e) {
  float d[3], torn, holds = tidal_(p, N, tide, tn, d, &torn); if (holds <= 0) return; { const int x = (int)(p[0] + 0.5f), y = (int)(p[1] + 0.5f), z = (int)(p[2] + 0.5f), i = (z * N + y) * N + x; float a = (m[i] / (own[i] + 1e-20f) - e[4]) / (e[5] - e[4]); if (a < 1 && torn < 1) { a = a > 0 ? a * a * (3 - 2 * a) : 0; float t = (runs_(own, N, x, y, z) - e[6]) / (e[7] - e[6]); t = t < 0 ? 0 : t > 1 ? 1 : t; holds *= 1 - (1 - a) * t * (1 - torn); if (holds < 0.02f) return; } } const int NN = N * N, turns = (int)e[0]; float X = p[0], Y = p[1], Z = p[2], most = e[1]; const float d0 = d[0], d1 = d[1], d2 = d[2], less = (e[2] - e[1]) / (turns > 1 ? turns - 1 : 1);
  /* (Read as one smooth hill, through three squares each way: read straight between two, every ridge would lie along the mesh's own lines, a stair instead of a strand.) */
  for (int turn = 0; turn < turns; turn += 1, most += less) { if (!(X >= 0.5f && Y >= 0.5f && Z >= 0.5f && X < N - 3 && Y < N - 3 && Z < N - 3)) break; const int a1 = (int)(X + 0.5f), b1 = (int)(Y + 0.5f), c1 = (int)(Z + 0.5f); const float f = X - a1, g = Y - b1, h = Z - c1; const float *o = m + (c1 - 1) * NN + (b1 - 1) * N + a1 - 1;
    #define THREE_(t) { 0.5f * (0.5f - t) * (0.5f - t), 0.75f - t * t, 0.5f * (0.5f + t) * (0.5f + t) }
    #define SLOPES_(t) { t - 0.5f, -2 * t, t + 0.5f }
    const float wy[3] = THREE_(g), wz[3] = THREE_(h), sy[3] = SLOPES_(g), sz[3] = SLOPES_(h); V A = ALL(0), B = A, C = A; for (int k = 0; k < 3; k += 1, o += NN) { const V r0 = GET(o), r1 = GET(o + N), r2 = GET(o + 2 * N), r = ADD(ADD(MUL(r0, ALL(wy[0])), MUL(r1, ALL(wy[1]))), MUL(r2, ALL(wy[2]))), q = ADD(ADD(MUL(r0, ALL(sy[0])), MUL(r1, ALL(sy[1]))), MUL(r2, ALL(sy[2]))); A = ADD(A, MUL(r, ALL(wz[k]))); B = ADD(B, MUL(q, ALL(wz[k]))); C = ADD(C, MUL(r, ALL(sz[k]))); }
    const V wx = wasm_f32x4_make(0.5f * (0.5f - f) * (0.5f - f), 0.75f - f * f, 0.5f * (0.5f + f) * (0.5f + f), 0), sx = wasm_f32x4_make(f - 0.5f, -2 * f, f + 0.5f, 0); const float by = 1 / (total(MUL(A, wx)) + 1e-20f); float g0 = total(MUL(A, sx)) * by, g1 = total(MUL(B, wx)) * by, g2 = total(MUL(C, wx)) * by;
    const float go = g0 * d0 + g1 * d1 + g2 * d2; g0 -= go * d0; g1 -= go * d1; g2 -= go * d2; const float l = __builtin_sqrtf(g0 * g0 + g1 * g1 + g2 * g2), s = l * e[3] < most ? e[3] : most / l; X += g0 * s; Y += g1 * s; Z += g2 * s; }
  p[0] += holds * (X - p[0]); p[1] += holds * (Y - p[1]); p[2] += holds * (Z - p[2]);
}
/** All parts of a leaf, and which box each is in then. */
OUT void ridged(u16 *in, u16 *where, int n, int boxes, const float *m, const float *own, int N, const float *tide, int tn, const float *e) {
  const float to = N / 65536.0f, back = 65536.0f / N; for (int i = 0; i < n; i += 1, in += PART) { float p[3]; for (int c = 0; c < 3; c += 1) p[c] = in[c] * to - 0.5f; ridge_(p, m, own, N, tide, tn, e); for (int c = 0; c < 3; c += 1) in[c] = whole((p[c] + 0.5f) * back); where[i] = (u16)((((u32)in[2] * boxes >> 16) * boxes + ((u32)in[1] * boxes >> 16)) * boxes + ((u32)in[0] * boxes >> 16)); }
}
/** And places of their own, `stride` numbers each, over `reach`: the leaf's galaxies, and its dots. */
OUT void ridgedat(float *at, int n, int stride, float reach, const float *m, const float *own, int N, const float *tide, int tn, const float *e) {
  const float by = N / (2 * reach), back = 1 / by; for (int i = 0; i < n; i += 1, at += stride) { float p[3]; for (int c = 0; c < 3; c += 1) p[c] = (at[c] + reach) * by - 0.5f; ridge_(p, m, own, N, tide, tn, e); for (int c = 0; c < 3; c += 1) at[c] = (p[c] + 0.5f) * back - reach; }
}
/** One leaf's parts thrown onto a picture, four at once; `e` as in `thrown` (cloth.c), and `e[19]`: into so many slices the layer is cut, each a picture of its own in `lit`, one behind another; `e[20]`: how far the parts have gone from where they come from to their own places (0 to 1); `e[21]`: above 0, each is laid softly over so many cells to every side of its own (the leaf is seen from so near that its parts lie farther apart than the cells); `e[22]` to `e[24]`: the middle of the ball; `e[25]`: the slices reach so far before and behind (picture widths). Hands how many were thrown. */
OUT int glided(const u16 *in, int n, const int *first, const float *ball, int boxes3, float reach, const float *e, int w, int h, float *lit) {
  if (!powers) { for (int i = 0; i < 4096; i += 1) power[i] = two_e((i / 64.0f - 40) * 0.69314718f); powers = 1; }
  const int R = (n + 7) & ~3; const u16 *X = in, *Y = in + R, *Z = in + 2 * R, *H = in + 3 * R, *G = in + 4 * R, *X2 = in + 5 * R, *Y2 = in + 6 * R, *Z2 = in + 7 * R; const float t = e[20], FAR = e[12], hw = e[13], hh = e[14], wide = e[15], in1 = 1 / e[16], gain = e[17] * wide * wide, s1 = t * 2 * reach / 65536, s2 = (1 - t) * 4 * reach / 65536, off = -reach * t - 2 * reach * (1 - t); int all = 0; const int gone = t >= 1, slices = (int)e[19], page = (w * h + 1) * 4, softly = (int)e[21];
  #define ROWS_(o) const V A##o = ALL(e[o]), B##o = ALL(e[4 + o]), C##o = ALL(e[8 + o]);
  ROWS_(0) ROWS_(1) ROWS_(2) const V A3 = ALL(e[3]), B3 = ALL(e[7]), C3 = ALL(e[11]), S1 = ALL(s1), S2 = ALL(s2), OFF = ALL(off), F = ALL(FAR), WIDE = ALL(wide * FAR), HW = ALL(hw), HV = ALL(hh), GAIN = ALL(gain / (wide * wide)), IN = ALL(in1), DEEP = ALL(0.5f / e[25] * slices), HALF = ALL(0.5f * slices), NEAREST = ALL(2.25f * wide * wide), ONE = ALL(1), TWO = ALL(2), THREE = ALL(3), NONE = ALL(0), LEAST = ALL(0.1f);
  const float R2 = e[18] * e[18]; const V MX = ALL(e[22]), MY = ALL(e[23]), MZ = ALL(e[24]); const int cut1 = e[18] > 0 ? 1 : e[18] < 0 ? -1 : 0; const V BALL2 = ALL(R2), BB = ALL(1 / (0.36f * R2 + 1e-9f)); const v128_t W = wasm_i32x4_splat(w), HH = wasm_i32x4_splat(h), OUTSIDE = wasm_i32x4_splat(w * h), LAST = wasm_i32x4_splat(slices - 1), ZERO = wasm_i32x4_splat(0), PAGE = wasm_i32x4_splat(page);
  for (int k = 0; k < boxes3; k += 1) { const int from = first[k], to = first[k + 1]; if (from == to) continue; const float *b = ball + k * 8; const float x0 = b[0] * t + b[4] * (1 - t), y0 = b[1] * t + b[5] * (1 - t), z0 = b[2] * t + b[6] * (1 - t), br = b[3] * t + b[7] * (1 - t);
    const float x = e[3] + x0 * e[0] + y0 * e[1] + z0 * e[2], y = e[7] + x0 * e[4] + y0 * e[5] + z0 * e[6], z = e[11] + x0 * e[8] + y0 * e[9] + z0 * e[10], az = __builtin_fabsf(z); /* (the picture may be nearer than the leaf's own: `e` holds that in its rows) */
    const float grow = __builtin_sqrtf(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]), r = br * grow; if (az - r >= 2 * e[16] || z + r + FAR < 0.1f) continue; const float ed = (z + r + FAR) / FAR; if (__builtin_fabsf(x) - r > hw / wide * ed || __builtin_fabsf(y) - r > hh / wide * ed) continue;
    if (cut1) { const float dx = x0 - e[22], dy = y0 - e[23], dz = z0 - e[24], o = __builtin_sqrtf(dx * dx + dy * dy + dz * dz), big = __builtin_fabsf(e[18]); if (cut1 > 0 ? o - br > big : o + br < 0.8f * big) continue; } all += to - from;
    for (int i = from; i < to; i += 4) {
      #define READ_(a) wasm_f32x4_convert_i32x4(wasm_u32x4_load16x4(a + i))
      V p = ADD(MUL(READ_(X), S1), OFF), q = ADD(MUL(READ_(Y), S1), OFF), u = ADD(MUL(READ_(Z), S1), OFF); if (!gone) { p = ADD(p, MUL(READ_(X2), S2)); q = ADD(q, MUL(READ_(Y2), S2)); u = ADD(u, MUL(READ_(Z2), S2)); }
      const V D = ADD(ADD(C3, MUL(p, C0)), ADD(MUL(q, C1), MUL(u, C2))), f = wasm_f32x4_div(WIDE, wasm_f32x4_max(ADD(D, F), LEAST));
      const V xs = ADD(MUL(ADD(ADD(A3, MUL(p, A0)), ADD(MUL(q, A1), MUL(u, A2))), f), HW), ys = ADD(MUL(ADD(ADD(B3, MUL(p, B0)), ADD(MUL(q, B1), MUL(u, B2))), f), HV); const v128_t a = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor(xs)), c1 = wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_floor(ys));
      const v128_t in4 = wasm_v128_and(wasm_u32x4_lt(a, W), wasm_u32x4_lt(c1, HH)); if (!wasm_v128_any_true(in4)) continue; /* (What stands close before the eye would cover many cells with few parts: it counts for no more than what is half as near again as what one looks at.) */ const V f2 = wasm_f32x4_pmin(MUL(f, f), NEAREST); V l = MUL(MUL(f2, GAIN), wasm_f32x4_pmax(NONE, wasm_f32x4_pmin(ONE, SUB(TWO, MUL(wasm_f32x4_abs(D), IN)))));
      if (cut1) { const V p1 = SUB(p, MX), q1 = SUB(q, MY), u1 = SUB(u, MZ); V o = wasm_f32x4_pmax(NONE, wasm_f32x4_pmin(ONE, MUL(SUB(BALL2, ADD(ADD(MUL(p1, p1), MUL(q1, q1)), MUL(u1, u1))), BB))); o = MUL(MUL(o, o), SUB(THREE, ADD(o, o))); l = MUL(l, cut1 > 0 ? o : SUB(ONE, o)); }
      const v128_t slice = wasm_i32x4_min(LAST, wasm_i32x4_max(ZERO, wasm_i32x4_trunc_sat_f32x4(ADD(MUL(D, DEEP), HALF)))), cell = wasm_v128_bitselect(wasm_i32x4_add(wasm_i32x4_mul(c1, W), a), OUTSIDE, in4), at = wasm_i32x4_add(wasm_i32x4_shl(cell, 2), wasm_i32x4_mul(slice, PAGE));
      if (softly) { float X9[4], Y9[4], L9[4]; int S9[4]; PUT(X9, xs); PUT(Y9, ys); PUT(L9, l); wasm_v128_store(S9, slice);
        for (int j = 0; j < 4 && i + j < to; j += 1) { const int cx = (int)X9[j], cy = (int)Y9[j]; if (!(X9[j] >= softly && Y9[j] >= softly && cx < w - softly && cy < h - softly) || L9[j] <= 0) continue; const float fx = X9[j] - cx - 0.5f, fy = Y9[j] - cy - 0.5f; float wx[9], wy[9], sx = 0, sy = 0; const int many9 = 2 * softly + 1; for (int c = 0; c < many9; c += 1) { const float in9 = 1 / ((softly + 0.5f) * (softly + 0.5f)); float a9 = 1 - (c - softly - fx) * (c - softly - fx) * in9, b9 = 1 - (c - softly - fy) * (c - softly - fy) * in9; a9 = a9 > 0 ? a9 * a9 : 0; b9 = b9 > 0 ? b9 * b9 : 0; wx[c] = a9; wy[c] = b9; sx += a9; sy += b9; } const V it = MUL(ALL(power[G[i + j] >> 4] * L9[j] / (sx * sy)), wasm_f32x4_make(1, power[H[i + j] >> 4], 0, 0));
          for (int y9 = 0; y9 < many9; y9 += 1) { float *o = lit + S9[j] * page + ((cy - softly + y9) * w + cx - softly) * 4; for (int x9 = 0; x9 < many9; x9 += 1, o += 4) wasm_v128_store64_lane(o, ADD(wasm_v128_load64_zero(o), MUL(it, ALL(wx[x9] * wy[y9]))), 0); } }
        continue; }
      #define THROW_(j) if (i + j < to) { const float g = power[G[i + j] >> 4] * wasm_f32x4_extract_lane(l, j); float *o = lit + wasm_i32x4_extract_lane(at, j); wasm_v128_store64_lane(o, ADD(wasm_v128_load64_zero(o), MUL(ALL(g), wasm_f32x4_make(1, power[H[i + j] >> 4], 0, 0))), 0); }
      THROW_(0) THROW_(1) THROW_(2) THROW_(3)
    } }
  return all;
}
/** A LEAF DRAWN AFRESH, straight from its dots, for one who stands much nearer than it was cut for: every piece between four dots is laid whole over the cells it covers, softly shared among those beside each place; so however near one is there are threads and no grain. `at`: its dots, four each: place (`keeps` to a picture's width of its own) and heat (256 to a doubling, from -64). `ids`: which of its squares lies where. `each`: what a piece is worth, `stands`: for so many leaves. The rest as `glided`, all its parts at their own places. */
OUT void afresh(const short *at, const int *ids, int nx, int ny, float keeps, float each, const float *e, int w, int h, float *lit) {
  if (!powers) { for (int i = 0; i < 4096; i += 1) power[i] = two_e((i / 64.0f - 40) * 0.69314718f); powers = 1; }
  const float FAR = e[12], hw = e[13], hh = e[14], wide = e[15], in1 = 1 / e[16], gain = e[17] * wide * wide * each, R2 = e[18] * e[18], by = 1 / keeps, SL = e[19] * 0.5f / e[25], HF = 0.5f * e[19]; const int slices = (int)e[19], page = (w * h + 1) * 4, cut1 = e[18] > 0 ? 1 : e[18] < 0 ? -1 : 0;
  static float sx[33 * 33], sy[33 * 33], sz[33 * 33], sl[33 * 33]; static float hot[33 * 33];
  for (int q = 0; q < ny; q += 1) for (int p = 0; p < nx; p += 1) { const int k = ids[q * nx + p]; if (k < 0) continue;
    const int kx = p + 1 < nx ? ids[q * nx + p + 1] : -1, ky = q + 1 < ny ? ids[(q + 1) * nx + p] : -1, kz = p + 1 < nx && q + 1 < ny ? ids[(q + 1) * nx + p + 1] : -1;
    int out = 0; for (int c = 0; c < 9; c += 1) { const short *s = at + (k * BLOCK + (c / 3 ? (c / 3 == 1 ? 15 : 31) : 0) * SIDE + (c % 3 ? (c % 3 == 1 ? 15 : 31) : 0)) * 4; const float x = s[0] * by, y = s[1] * by, z = s[2] * by, D = e[8] * x + e[9] * y + e[10] * z + e[11], f = (D + FAR) / FAR; if (__builtin_fabsf(D) > 2 * e[16] + 0.25f || f < 0 || __builtin_fabsf(e[0] * x + e[1] * y + e[2] * z + e[3]) > hw / wide * f + 0.35f || __builtin_fabsf(e[4] * x + e[5] * y + e[6] * z + e[7]) > hh / wide * f + 0.35f) out += 1; } if (out == 9) continue;
    for (int j = 0; j < 33; j += 1) for (int i = 0; i < 33; i += 1) { const int b = i < 32 ? (j < 32 ? k : ky) : (j < 32 ? kx : kz), o = j * 33 + i; if (b < 0) { sl[o] = -1; continue; } const short *s = at + (b * BLOCK + (j & 31) * SIDE + (i & 31)) * 4; const float x = s[0] * by, y = s[1] * by, z = s[2] * by, D = e[8] * x + e[9] * y + e[10] * z + e[11], d = D + FAR; if (d < 0.25f) { sl[o] = -1; continue; } const float f = FAR / d * wide; sx[o] = (e[0] * x + e[1] * y + e[2] * z + e[3]) * f + hw; sy[o] = (e[4] * x + e[5] * y + e[6] * z + e[7]) * f + hh; sz[o] = D; hot[o] = s[3];
      float l = 2 - __builtin_fabsf(D) * in1; l = l < 0 ? 0 : l > 1 ? 1 : l; const float g = f / wide; l *= g * g < 2.25f ? g * g : 2.25f; if (cut1) { const float dx = x - e[22], dy = y - e[23], dz = z - e[24]; float m = (R2 - dx * dx - dy * dy - dz * dz) / (0.36f * R2); m = m < 0 ? 0 : m > 1 ? 1 : m; m = m * m * (3 - 2 * m); l *= cut1 > 0 ? m : 1 - m; } sl[o] = l; }
    for (int j = 0; j < 32; j += 1) for (int i = 0; i < 32; i += 1) { const int a = j * 33 + i, b = a + 1, c = a + 33, d = a + 34; if (sl[a] < 0 || sl[b] < 0 || sl[c] < 0 || sl[d] < 0) continue; const float lights = (sl[a] + sl[b] + sl[c] + sl[d]) * 0.25f; if (lights <= 0) continue;
      const float x0 = sx[a], x1 = sx[b], x2 = sx[c], x3 = sx[d], y0 = sy[a], y1 = sy[b], y2 = sy[c], y3 = sy[d]; if ((x0 < 1 && x1 < 1 && x2 < 1 && x3 < 1) || (x0 > w - 2 && x1 > w - 2 && x2 > w - 2 && x3 > w - 2) || (y0 < 1 && y1 < 1 && y2 < 1 && y3 < 1) || (y0 > h - 2 && y1 > h - 2 && y2 > h - 2 && y3 > h - 2)) continue;
      const float u1 = (x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0), u2 = (x3 - x2) * (x3 - x2) + (y3 - y2) * (y3 - y2), v1 = (x2 - x0) * (x2 - x0) + (y2 - y0) * (y2 - y0), v2 = (x3 - x1) * (x3 - x1) + (y3 - y1) * (y3 - y1); int nu = (int)(__builtin_sqrtf(u1 > u2 ? u1 : u2) * 1.3f) + 1, nv = (int)(__builtin_sqrtf(v1 > v2 ? v1 : v2) * 1.3f) + 1; if (nu > 120) nu = 120; if (nv > 120) nv = 120;
      const float g = gain * lights / (nu * nv), hh1 = (hot[a] + 16384) * (1.0f / 256); const int hi = (int)((hh1 - 24) * 64), deep = (int)((sz[a] + sz[d]) * 0.5f * SL + HF); const V it = MUL(ALL(g), wasm_f32x4_make(1, power[hi < 0 ? 0 : hi > 4095 ? 4095 : hi], 0, 0)); float *base = lit + (deep < 0 ? 0 : deep >= slices ? slices - 1 : deep) * page;
      for (int y = 0; y < nv; y += 1) { const float t = (y + 0.5f) / nv, lx = x0 + (x2 - x0) * t, ly = y0 + (y2 - y0) * t, dx = (x1 + (x3 - x1) * t - lx) / nu, dy = (y1 + (y3 - y1) * t - ly) / nu; for (int x = 0; x < nu; x += 1) { const float X = lx + dx * (x + 0.5f) - 0.5f, Y = ly + dy * (x + 0.5f) - 0.5f; if (!(X >= 0 && Y >= 0 && X < w - 1.01f && Y < h - 1.01f)) continue; const int cx = (int)X, cy = (int)Y; const float fx = X - cx, fy = Y - cy; float *o = base + (cy * w + cx) * 4;
        #define ADD2_(o, s) wasm_v128_store64_lane(o, ADD(wasm_v128_load64_zero(o), MUL(it, ALL(s))), 0);
        ADD2_(o, (1 - fx) * (1 - fy)) ADD2_(o + 4, fx * (1 - fy)) ADD2_(o + w * 4, (1 - fx) * fy) ADD2_(o + w * 4 + 4, fx * fy) } } }
  }
}
/** THE SLICES of a layer put together, one behind another: light goes by the square of how thick matter lies, as hot gas shines. So one dense thread outshines the many thin ones before and behind it, where a plain sum would make a wash of them; and what lies in one slice adds up as it is. ADDED to `lit` (matter, heat times matter; the galaxies' two as they are) and `far`. */
OUT void sliced(const float *in, int cells, int slices, float *lit, float *far) {
  const int page = (cells + 1) * 4; for (int i = 0; i < cells; i += 1) { float all = 0, hot = 0, deep = 0; const float *a = in + i * 4; lit[i * 4 + 2] += a[2]; lit[i * 4 + 3] += a[3]; for (int b = 0; b < slices; b += 1, a += page) { const float m = a[0]; if (m <= 0) continue; const float q = m * m; all += q; hot += a[1] * m; deep += q * (b + 0.5f); } if (all <= 0) continue; const float m = __builtin_sqrtf(all), by = 1 / m; lit[i * 4] += m; lit[i * 4 + 1] += hot * by; far[i] += deep * by / slices; }
}
/** IN A GREAT HEAP what is near takes the light of what is behind (lane C's law, `HAZE` in Temp/WEAVE-C/look.py): all light is divided by one and how thick matter lies on average `r` cells about, against `haze`. So the thickest keeps its drawing; where little lies nothing changes. (The average is one of doublings: else one bright clot would stand in a dark hollow of its own making.) `far`: how deep each lies times its matter, so it goes with that: else a dimmed cell would seem to lie elsewhere, and a picture be torn when it is carried along. `room`: two numbers a cell. */
OUT void hazed(float *lit, float *far, int w, int h, int r, float haze, float *room) {
  float *a = room, *b = room + w * h; for (int i = 0; i < w * h; i += 1) a[i] = lb_(1 + lit[i * 4] / haze); const float by = 1.0f / (2 * r + 1);
  for (int pass = 0; pass < 3; pass += 1) {
    for (int y = 0; y < h; y += 1) { const float *p = a + y * w; float *q = b + y * w, s = p[0] * (r + 1); for (int x = 1; x <= r; x += 1) s += p[x < w ? x : w - 1]; for (int x = 0; x < w; x += 1) { q[x] = s * by; s += p[x + r + 1 < w ? x + r + 1 : w - 1] - p[x - r > 0 ? x - r : 0]; } }
    for (int x = 0; x < w; x += 1) { float s = b[x] * (r + 1); for (int y = 1; y <= r; y += 1) s += b[(y < h ? y : h - 1) * w + x]; for (int y = 0; y < h; y += 1) { a[y * w + x] = s * by; s += b[(y + r + 1 < h ? y + r + 1 : h - 1) * w + x] - b[(y - r > 0 ? y - r : 0) * w + x]; } }
  }
  for (int i = 0; i < w * h; i += 1) { const float m = a[i] > 0 ? a[i] : 0; const float by1 = two_e(-0.69314718f * m); PUT(lit + i * 4, MUL(GET(lit + i * 4), ALL(by1))); far[i] *= by1; }
}
/** `a` run together over `r` cells to every side, `passes` times; `b`: as much room. */
static void run_together(float *a, float *b, int w, int h, int r, int passes) { const float by = 1.0f / (2 * r + 1);
  for (int pass = 0; pass < passes; pass += 1) {
    for (int y = 0; y < h; y += 1) { const float *p = a + y * w; float *q = b + y * w, s = p[0] * (r + 1); for (int x = 1; x <= r; x += 1) s += p[x < w ? x : w - 1]; for (int x = 0; x < w; x += 1) { q[x] = s * by; s += p[x + r + 1 < w ? x + r + 1 : w - 1] - p[x - r > 0 ? x - r : 0]; } }
    for (int x = 0; x < w; x += 1) { float s = b[x] * (r + 1); for (int y = 1; y <= r; y += 1) s += b[(y < h ? y : h - 1) * w + x]; for (int y = 0; y < h; y += 1) { a[y * w + x] = s * by; s += b[(y + r + 1 < h ? y + r + 1 : h - 1) * w + x] - b[(y - r > 0 ? y - r : 0) * w + x]; } }
  } }
/** THE VEIL. In a great heap a leaf has gone through itself many times over: folds without end, each of them thin, make one even glow, and the threads are lost in it. So in a heap the light goes by how far a place stands out from what lies about it (`r` cells to every side, by doublings): what is no thicker than that keeps `least` of its light, from `out` times as thick on it keeps all. How much of a heap it is: half, where `heap` lies on average. `far` as in `hazed`. `room`: three numbers a cell. */
OUT void veiled(float *lit, float *far, int w, int h, int r, float heap, float out, float least, float *room) {
  const int n = w * h; float *own = room, *about = room + n, *spare = room + 2 * n; float most = 0; for (int i = 0; i < n; i += 1) { own[i] = about[i] = lb_(1 + lit[i * 4]); if (lit[i * 4] > most) most = lit[i * 4]; } if (most < 0.25f * heap) return;
  run_together(own, spare, w, h, 1, 1); run_together(about, spare, w, h, r, 2); const float top = lb_(out);
  for (int i = 0; i < n; i += 1) { const float k = about[i], lies = two_e(k * 0.69314718f) - 1, share = lies * lies / (lies * lies + heap * heap); if (share < 0.004f) continue; float t = (own[i] - k) / top; t = t < 0 ? 0 : t > 1 ? 1 : t; t = t * t * (3 - 2 * t); const float by1 = 1 - share * (1 - least) * (1 - t); PUT(lit + i * 4, MUL(GET(lit + i * 4), ALL(by1))); far[i] *= by1; }
}
/** What lies side by side is carried side by side while one moves: how deep each cell lies (`far`, times its matter) is evened out over `r` cells to every side, by matter. `room`: three numbers a cell. */
OUT void evened(const float *lit, float *far, int w, int h, int r, float *room) {
  float *a = room, *b = room + w * h, *t = room + 2 * w * h; for (int i = 0; i < w * h; i += 1) { a[i] = lit[i * 4] + 1e-6f; b[i] = far[i] + 0.5e-6f; }
  for (int k = 0; k < 2; k += 1) { float *g = k ? b : a;
    for (int y = 0; y < h; y += 1) { const float *p = g + y * w; float *q = t + y * w, s = p[0] * (r + 1); for (int x = 1; x <= r; x += 1) s += p[x < w ? x : w - 1]; for (int x = 0; x < w; x += 1) { q[x] = s; s += p[x + r + 1 < w ? x + r + 1 : w - 1] - p[x - r > 0 ? x - r : 0]; } }
    for (int x = 0; x < w; x += 1) { float s = t[x] * (r + 1); for (int y = 1; y <= r; y += 1) s += t[(y < h ? y : h - 1) * w + x]; for (int y = 0; y < h; y += 1) { g[y * w + x] = s; s += t[(y + r + 1 < h ? y + r + 1 : h - 1) * w + x] - t[(y - r > 0 ? y - r : 0) * w + x]; } }
  }
  for (int i = 0; i < w * h; i += 1) { const float v = a[i] > 0 ? b[i] / a[i] : 0.5f; far[i] = lit[i * 4] * (v < 0 ? 0 : v > 1 ? 1 : v); }
}
/** A leaf's galaxies: eight numbers each, its place, its luck, the place it comes from, its dice. The rest as `glided`; `bright`: how much, by depth; `upto`: only those with less luck than that are seen as yet (the brightest have least). */
OUT void starred(const float *in, int n, const float *e, float bright, float upto, int w, int h, float *lit) {
  const float FAR = e[12], R2 = e[18] * e[18], t = e[20]; for (int i = 0; i < n; i += 1, in += 8) { float up = 2 * (1 - in[3] / upto); if (up <= 0) continue; if (up > 1) up = 1; const float x = in[4] + (in[0] - in[4]) * t, y = in[5] + (in[1] - in[5]) * t, z = in[6] + (in[2] - in[6]) * t, D = e[8] * x + e[9] * y + e[10] * z + e[11]; float l = 2 - __builtin_fabsf(D) / e[16]; if (l <= 0 || D + FAR < 0.1f) continue; if (l > 1) l = 1; const float f = FAR / (D + FAR) * e[15], u = (e[0] * x + e[1] * y + e[2] * z + e[3]) * f + e[13], v = (e[4] * x + e[5] * y + e[6] * z + e[7]) * f + e[14]; if (!(u >= 0 && v >= 0 && u < w && v < h)) continue;
    float m = 1; if (e[18] != 0) { const float dx = x - e[22], dy = y - e[23], dz = z - e[24]; m = (R2 - dx * dx - dy * dy - dz * dz) / (0.36f * R2); m = m < 0 ? 0 : m > 1 ? 1 : m; m = m * m * (3 - 2 * m); if (e[18] < 0) m = 1 - m; } const float g = shone(in[3], bright * up * l * m); float *o = lit + ((int)v * w + (int)u) * 4; o[2] += g; o[3] += g * in[7]; }
}
