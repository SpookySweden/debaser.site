/*
 * ONE HOLE's stars, the same sums as `starsOf` and `settled` (`one-hole.ts`), in the same doubles and the same order: many galaxies of one ring in one call.
 * Only for a ring seen from afar (a galaxy is a few dots). What is on the picture comes back; its ink is mixed outside.
 * Built by build.sh. Only + - * / and roots.
 */
#include <wasm_simd128.h>
typedef double F;
typedef v128_t V;
#define PUT(name) __attribute__((export_name(name)))
#define IDS 18432
#define EACH 8
#define OF 12
#define MEALS 1024
#define STEPS 32
/* A star's lucks and place in its galaxy, as `starInto` has them (written outside, once asked for). */
static float same[IDS * EACH * OF];
/* `wayRound`'s table; the ring's numbers; the galaxies: when, where from, how much thrown out, which. */
static F ways[24 * 24 + 2], direct[13 * 25], other[13 * 25], num[96], movesx[MEALS], movesy[MEALS], at[MEALS], dx[MEALS], dy[MEALS], beam[MEALS], lean[MEALS * 2], manys[MEALS], stays1[MEALS], sizes[MEALS]; /* (the last three: how many stars, how many of them stay, how big it was) */
static int who[MEALS];
/* What comes back: place, how far toward us, light, heat, how pressed; which galaxy (its place in the list), which star, which of its inks (3: one to be thrown out, since `ox`; 4 more: its second light, in the rim). */
#define OUT (MEALS * EACH * 8) /* (each star may be a stroke of five) */
static F ox[OUT], oy[OUT];
static float oz[OUT];
static F ol[OUT];
static F oh[OUT], op[OUT];
static int om[OUT], oq[OUT], ok[OUT];
static F angle[STEPS + 1];
PUT("where") void *where(int k) {
  void *all[] = {same, ways, num, at, dx, dy, beam, lean, who, ox, oy, oz, ol, oh, op, om, oq, ok, manys, stays1, sizes, direct, other, movesx, movesy};
  return all[k];
}
static inline F root(F v) { return __builtin_sqrt(v); }
static inline F c01(F v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
static inline F soft(F v) { F u = c01(v); return u * u * (3 - 2 * u); }
static inline F most(F a, F b) { return a > b ? a : b; }
static inline F least2(F a, F b) { return a < b ? a : b; }
static inline F sine(F u) {
  F v = u - __builtin_floor(u + 0.5);
  if (v > 0.25) v = 0.5 - v; else if (v < -0.25) v = -0.5 - v;
  F x = v * 6.283185307179586, q = x * x;
  return x * (1 + q * (-1.0 / 6 + q * (1.0 / 120 + q * (-1.0 / 5040 + q * (1.0 / 362880 - q / 39916800)))));
}
static inline F cosine(F u) { return sine(u + 0.25); }
static inline F inward(F u) { return soft(u * (0.45 + 0.55 * u)); }
#define N(name, k) const F name = num[k]
/* THE WAYS OF LIGHT (`one-hole-light.ts`): the number at `t` and 1 / R in one of its two tables. */
#define NEARS 12
#define TURNS 24
static inline F lightAt(const F *table, F t, F u, F MOST) {
  const F x = least2(TURNS - 1e-9, most(0, t * TURNS)), y = least2(NEARS - 1e-9, most(0, (u / MOST) * NEARS));
  const F k = __builtin_floor(x), n = __builtin_floor(y), a = x - k, b = y - n;
  const F *i = table + (int)n * (TURNS + 1) + (int)k;
  return (i[0] * (1 - a) + i[1] * a) * (1 - b) + (i[TURNS + 1] * (1 - a) + i[TURNS + 2] * a) * b;
}
/* Two near each other (`one-hole-pair.ts`): `turnOf`, `outAt`, `roundBoth`, sum for sum. */
static inline F whole(F v) { return __builtin_floor(v + 0.5); }
static F turnOf(F x, F y) {
  const F a = __builtin_fabs(x), b = __builtin_fabs(y), m = most(a, b);
  if (!(m > 0)) return 0;
  const F v = least2(a, b) / m, q = v * v;
  const F eighth = (v * (0.99997726 + q * (-0.33262347 + q * (0.19354346 + q * (-0.11643287 + q * (0.05265332 - q * 0.01172120)))))) / 6.283185307179586;
  const F quarter = a >= b ? eighth : 0.25 - eighth, half = x >= 0 ? quarter : 0.5 - quarter;
  return y >= 0 ? half : half == 0 ? 0 : 1 - half;
}
static F outAt(F own, F second, F far, F pull, F c, F s, F q) {
  for (int k = 0; k < 9; k += 1) {
    const F ex = q * c - far, ey = q * s;
    q *= (own / q + second / root(ex * ex + ey * ey + 1e-6)) / pull;
  }
  return q;
}
static struct { F a, b, light; int other; } round2;
static void roundBoth(F rho, F c, F s, F turns, F fx, F fy, F faces, F weight, F pulls, F settles, F SAME) {
  const F apart = root(fx * fx + fy * fy);
  const F ux = apart > 1e-9 ? fx / apart : 1, uy = apart > 1e-9 ? fy / apart : 0;
  const F far = most(1e-3, apart / most(1e-3, pulls));
  const F pull = 1 / rho + weight / root(far * far + rho * rho), rt = root(weight), between = ((1 + rt) * (1 + rt)) / far;
  const F ca = c * ux + s * uy, sa = s * ux - c * uy;
  const F own = turnOf(ca, sa);
  const int odd = ((int)whole(turns - faces - own) & 1) != 0;
  round2.light = odd ? soft(__builtin_fabs(pull / between - 1) / SAME) : 1;
  round2.other = 0;
  F x, y;
  if (pull >= between) {
    const F q = outAt(1, weight, far, pull, ca, sa, rho);
    x = q * ca; y = q * sa;
  } else {
    const F xa = far / (1 + rt), xb = (far * rt) / (1 + rt);
    F d = most(xa, rho);
    for (int k = 0; k < 9; k += 1) {
      const F high2 = most(0, d * d - xa * xa);
      d *= (1 / d + weight / root(xb * xb + high2 + 1e-6)) / pull;
    }
    const F high = root(most(0, d * d - xa * xa)), from = turnOf(odd ? xb : xa, high), at = from + (1 - 2 * from) * own;
    const F cb = cosine(at), sb = sine(at);
    const F q = odd ? outAt(weight, 1, far, pull, cb, sb, rho) : outAt(1, weight, far, pull, cb, sb, rho);
    if (settles > 0) {
      const F seen = odd ? at + 0.5 : at, off = own - seen - whole(own - seen), to = seen + off * settles, wide = q + (rho - q) * settles;
      round2.light = 1 - 4 * settles * (1 - settles) * soft((__builtin_fabs(off) - 0.42) / 0.08);
      x = wide * cosine(to); y = wide * sine(to);
    } else {
      x = odd ? -q * cb : q * cb; y = odd ? -q * sb : q * sb;
      round2.other = odd;
    }
  }
  round2.a = x * ux - y * uy;
  round2.b = x * uy + y * ux;
}
/* A thing's own luck, and a star's own numbers, as `luck` and `starInto` (`one-hole.ts`) have them: for a galaxy near enough to have more stars than are kept. (`PIECES`: 48 to 52.) */
static inline F luck(int a, int b, int c) {
  unsigned h = ((unsigned)a * 374761393u) ^ ((unsigned)b * 668265263u) ^ ((unsigned)c * 2147483589u);
  h = (h ^ (h >> 13)) * 1274126177u;
  h ^= h >> 16;
  h *= 2246822519u;
  return (F)(h ^ (h >> 13)) / 4294967296.0;
}
/* Whether it is gone by now is asked first: most are. (0: it is.) */
static int starInto(float *to, int id, int q, F least, F stay, F brief, F cycle, F share) {
  N(UN, 24); N(LIFE, 27); N(LONG, 28); N(pshare, 48); N(pmany, 49); N(poff, 50); N(plives, 51); N(papart, 52);
  const F l1 = luck(id, q, 1), role = luck(id, q, 14);
  F l2 = luck(id, q, 2), l3 = luck(id, q, 3);
  const int piece = role >= pshare ? -1 : (int)__builtin_floor(l1 * l1 * pmany) * 2 + (l2 < 0.5 ? 0 : 1);
  const F l6 = luck(id, q, 6), l8 = luck(id, q, 8);
  to[6] = (float)(piece < 0 ? l6 : plives * luck(id, 100003 + piece, 6));
  to[7] = (float)l8; to[8] = (float)role; to[10] = (float)l6;
  if (least > 0) {
    const F l = !((F)to[8] < share) ? to[10] : to[6];
    if (least > ((stay - q - to[7]) * 8 + 0.5 > 0 ? (LIFE + LONG * l * l) * cycle : brief)) return 0;
  }
  if (piece >= 0) {
    l2 = l2 < 0.5 ? 0.25 + (l2 - 0.25) * papart : 0.75 + (l2 - 0.75) * papart;
    l3 = 0.55 + (l3 - 0.55) * papart;
  }
  const F out = l1 < 0.22 ? l1 * 0.9 : (l1 - 0.22) / 0.78;
  const F round = l1 < 0.22 ? l2 : (l2 < 0.5 ? 0 : 0.5) + 0.42 * out + 0.13 * (l3 - 0.5) + id * 0.37;
  const F off = luck(id, q, 4) + luck(id, q, 5) - 1;
  to[0] = (float)l1; to[1] = (float)l2; to[2] = (float)l3;
  to[3] = (float)(out * cosine(round)); to[4] = (float)(out * sine(round));
  to[5] = (float)(UN * (piece < 0 ? off : (luck(id, 100003 + piece, 4) + luck(id, 100003 + piece, 5) - 1) * (1 - poff) + poff * off));
  to[9] = (float)(UN * off);
  return 1;
}
PUT("stars") int stars(int n, int off) {
  N(x0, 0); N(y0, 1); N(r, 2); N(ax, 3); N(ay, 4); N(az, 5); N(bx, 6); N(by, 7); N(bz, 8); N(hx, 9); N(hy, 10); N(now, 11); N(fall, 12); N(cycle, 13);
  N(room, 17); N(away, 18); N(glow, 19); N(broad, 20); N(wide, 21); N(high, 22);
  /* RING, BEND, BEAM */
  N(RR, 23); N(UN, 24); N(IN, 25); N(TURN, 26); N(LIFE, 27); N(LONG, 28); N(LAG, 29); N(THICK, 30); N(m4, 31); N(MOST, 32); N(beamed, 33); N(flat, 34);
  /* SMALL */
  N(share, 38); N(small, 39); N(dim, 40); N(sone, 41); N(stwo, 42); N(leastStroke, 43);
  N(lit, 53); N(rim, 54); N(rimLeast, 55); N(LAPS, 56);
  /* The other of a pair: whether there is one; where, how large, how much of it is felt, how it faces, how far all is settled, how much farther out its ring stands. */
  N(paired, 57); N(pdx, 58); N(pdy, 59); N(pr, 60); N(ppulls, 61); N(pfaces, 62); N(psettles, 63); N(proom, 64);
  const F turn3 = RR * root(RR), brief = 1.1 * TURN, p1 = root(IN), outer = RR + UN;
#define TURNING(rho) (turn3 / (TURN * (rho) * root(rho)))
  const F turn1 = TURNING(1.0);
  int out = 0;
  for (int m = 0; m < n; m += 1) {
    if (who[m] < 0) continue;
    const F many = manys[m], stay = stays1[m], size = sizes[m];
    const F u = (now - at[m]) / fall + 1;
    if (u < 0) continue;
    const int falling = u - 1.3 * LAG < 1;
    const F least = (u - 1 - 1.2 * LAG) * fall - (beam[m] > 0 ? beamed : 0);
    if (!falling && least > (LIFE + LONG) * cycle) continue;
    const int all = (int)__builtin_ceil((u - 1 - 1.2 * LAG) * fall > brief ? least2(many, __builtin_ceil(stay + 0.1)) : many);
    const float *kept = same + who[m] * EACH * OF;
    float made[OF];
    F D = 0, c0 = 0, s0 = 0, came = 0, over = 0, stretch = 1, t0 = 0;
    int known = 0;
    for (int q = 0; q < all; q += 1) {
      const float *from = q < EACH ? kept + q * OF : made;
      if (q >= EACH && !starInto(made, who[m], q, least, stay, brief, cycle, share)) continue;
      const int body = !((F)from[8] < share);
      const F l = body ? from[10] : from[6], part = (stay - q - from[7]) * 8 + 0.5;
      const F stays = (LIFE + LONG * l * l) * cycle;
      if (least > 0 && least > (part > 0 ? stays : brief)) continue;
      if (!known) {
        known = 1;
        D = most(0.3, root(dx[m] * dx[m] + dy[m] * dy[m]) / r);
        c0 = dx[m] / r / D;
        s0 = (dy[m] / r / D) * (by < 0 ? -1 : 1);
        const F v = least2(24 * 24, root(D) * 24);
        const int k = (int)v;
        came = (ways[k] + (ways[k + 1] - ways[k]) * (v - k)) * fall;
        over = most(1e-6, size) * D * r;
        if (paired > 0) t0 = turnOf(c0, s0);
        if (falling) {
          stretch = soft(u * 1.1);
          /* (Each step's own turn first, two at a time; then summed up in order.) */
          static F turn[STEPS + 1], part1[STEPS + 1], part2[STEPS + 1];
          static int made = 0;
          if (!made) { made = 1; for (int e = 1; e <= STEPS; e += 1) { const F w = (e - 0.5) / STEPS; part1[e] = inward(w); part2[e] = soft(w * 1.6); } }
          for (int e = 1; e <= STEPS; e += 1) { const F rho = most(1.2, D + (RR - D) * part1[e]); turn[e] = (TURNING(rho) * part2[e]) / STEPS; }
          angle[0] = 0;
          for (int e = 1; e <= STEPS; e += 1) angle[e] = angle[e - 1] + turn[e];
          const F scale = angle[STEPS] > 0 ? came / angle[STEPS] : 0;
          for (int e = 1; e <= STEPS; e += 1) angle[e] *= scale;
        }
      }
      const F l1 = from[0], l2 = from[1], l3 = from[2], gx = from[3], gy = (F)from[4] * flat, lc = lean[m * 2], ls = lean[m * 2 + 1];
      const F px = (gx * lc - gy * ls) * size, py = (gx * ls + gy * lc) * size;
      const F ahead = -(px * dx[m] + py * dy[m]) / over;
      const F own = falling ? u + stretch * LAG * (0.8 * ahead + 0.4 * (l2 + l3 - 1)) : u + LAG * (0.8 * ahead + 0.4 * (l2 + l3 - 1));
      const F rho0 = RR + (body ? from[9] : from[5]);
      F rho, turns, hot = 0, light = 1, strokes = 0, x, y, z;
      F a, b, c, s, fax = ax, fay = ay, faz = az, fbx = bx, fby = by, fbz = bz, on = 1;
      if (own < 1) {
        const F v = most(0, own);
        rho = D + (IN + (rho0 - IN) * broad - D) * inward(v);
        const int k = (int)least2(STEPS - 1, __builtin_floor(v * STEPS));
        turns = angle[k] + (angle[k + 1] - angle[k]) * (v * STEPS - k);
        on = soft(v * 1.25);
      } else {
        const F age = (own - 1) * fall;
        const F kept = c01(part);
        const F life = kept > 0 ? stays : brief * (0.5 + 0.5 * l);
        if (age >= life) {
          /* To be thrown out, if it is one of those: asked outside. */
          if (kept > 0 && beam[m] > 0) { ox[out] = now - (age - life); om[out] = m; oq[out] = q; ok[out] = 3; out += 1; }
          continue;
        }
        if (off && age > 1.5) continue;
        const F p0 = root(rho0), pace = (p0 - p1) / life, p = p0 - pace * age, near = p * p;
        turns = came + (turn1 / (2 * pace)) * (1 / near - 1 / rho0);
        hot = c01((outer - near) / (outer - IN)) * soft(age / (0.4 * TURN));
        rho = IN + (near - IN) * broad;
        light = soft((life - age) / (0.1 * life));
        if (kept > 0 && kept < 1 && age > brief * 0.5) light *= kept;
        if (body) light *= 1 - dim * small;
        strokes = soft(age / (0.4 * TURN));
        light *= 1 + (lit - 1) * strokes;
      }
      const F apart = least2(0.5, 1 / (rho * r * room)), /* (WIDEST) */ c1 = cosine(turns), s1 = sine(turns), own1 = light, thin = strokes * light;
      const int most1 = thin * stwo > leastStroke ? 4 : thin * sone > leastStroke ? 2 : 0;
      for (int e = 0; e <= most1; e += 1) {
      if (e > 0 && on >= 1 && !(paired > 0)) {
        /* The rest of a stroke, a cell to either side of it at once: the same sums as below, where all that is nothing for a star in the ring is left out. */
#define D2(v) wasm_f64x2_splat(v)
#define AD wasm_f64x2_add
#define SB wasm_f64x2_sub
#define ML wasm_f64x2_mul
#define DV wasm_f64x2_div
        const F k = (e + 1) >> 1, own2 = (thin * (e > 2 ? stwo : sone)) * least2(1, many - q);
        const V v = wasm_f64x2_make(-k * apart, k * apart), vv = ML(v, v);
        const V cv = SB(D2(1), ML(vv, SB(D2(0.5), DV(vv, D2(24))))), sv = ML(v, SB(D2(1), DV(vv, D2(6))));
        const V c2 = SB(ML(D2(c1), cv), ML(D2(s1), sv)), s2 = AD(ML(D2(s1), cv), ML(D2(c1), sv));
        const V a2 = ML(D2(rho), SB(ML(D2(c0), c2), ML(D2(s0), s2))), b2 = ML(D2(rho), AD(ML(D2(s0), c2), ML(D2(c0), s2)));
        const F lift = THICK * (l3 - 0.5) * rho;
        V x2 = SB(AD(ML(a2, D2(ax)), ML(b2, D2(bx))), D2(lift * bx * 0.4)), y2 = AD(AD(ML(a2, D2(ay)), ML(b2, D2(by))), D2(lift));
        const V z2 = AD(ML(a2, D2(az)), ML(b2, D2(bz)));
        const V beta = wasm_f64x2_pmax(D2(1e-4), wasm_f64x2_sqrt(AD(ML(x2, x2), ML(y2, y2)))), R = wasm_f64x2_sqrt(AD(ML(beta, beta), ML(z2, z2)));
        const V t = SB(D2(0.5), DV(ML(D2(0.5), z2), R)), u1 = DV(D2(1), R);
        const V ways2 = wasm_f64x2_make(lightAt(direct, wasm_f64x2_extract_lane(t, 0), wasm_f64x2_extract_lane(u1, 0), MOST), lightAt(direct, wasm_f64x2_extract_lane(t, 1), wasm_f64x2_extract_lane(u1, 1), MOST));
        const V bends = ML(ML(ML(ML(D2(m4), R), t), t), ways2);
        const V far = ML(DV(AD(beta, wasm_f64x2_sqrt(AD(ML(beta, beta), ML(D2(4), bends)))), D2(2)), D2(1 + (room - 1)));
        const V X2 = AD(D2(x0), ML(ML(DV(x2, beta), far), D2(r))), Y2 = AD(D2(y0), ML(ML(DV(y2, beta), far), D2(r)));
        const V toward = wasm_f64x2_neg(AD(ML(wasm_f64x2_neg(s2), D2(c0 * az + s0 * bz)), ML(c2, D2(c0 * bz - s0 * az))));
        const V half = SB(D2(0.5), ML(D2(0.5), toward));
        const V shine = ML(D2(own2), AD(D2(1), SB(AD(ML(ML(ML(half, half), D2(1 - away)), D2(1.2)), D2(away)), D2(1))));
        const V glows2 = hot > 0 ? ML(D2(hot * glow), SB(D2(1.08), ML(D2(0.2), toward))) : D2(0);
        F Xs[2], Ys[2], Zs[2], Ls[2], Gs[2];
        wasm_v128_store(Xs, X2); wasm_v128_store(Ys, Y2); wasm_v128_store(Zs, z2); wasm_v128_store(Ls, shine); wasm_v128_store(Gs, glows2);
        const int kind = l1 < 0.22 ? 0 : l3 < 0.55 ? 1 : 2;
        for (int n2 = 0; n2 < 2; n2 += 1) {
          if (wide > 0 && (Xs[n2] < 0 || Ys[n2] < 0 || Xs[n2] >= wide || Ys[n2] >= high)) continue;
          if (!(Ls[n2] > 0.03)) continue;
          ox[out] = Xs[n2]; oy[out] = Ys[n2]; oz[out] = (float)Zs[n2]; ol[out] = Ls[n2]; oh[out] = Gs[n2]; op[out] = hot; om[out] = m; oq[out] = q; ok[out] = kind; out += 1;
        }
        e += 1;
        continue;
      }
      const F v = e == 0 ? 0 : (e & 1) == 1 ? -((e + 1) >> 1) * apart : ((e + 1) >> 1) * apart;
      const F cv = 1 - v * v * (0.5 - (v * v) / 24), sv = v * (1 - (v * v) / 6);
      light = e == 0 ? own1 : thin * (e > 2 ? stwo : sone);
      c = c1 * cv - s1 * sv; s = s1 * cv + c1 * sv;
      a = rho * (c0 * c - s0 * s); b = rho * (s0 * c + c0 * s);
      if (on < 1) {
        const F sy = by < 0 ? -1 : 1;
        if (on <= 0) { fax = 1; fay = 0; faz = 0; fbx = 0; fby = sy; fbz = 0; }
        else { fax = 1 + (ax - 1) * on; fay = 0 + (ay - 0) * on; faz = 0 + (az - 0) * on; fbx = 0 + (bx - 0) * on; fby = sy + (by - sy) * on; fbz = 0 + (bz - 0) * on; }
      }
      F cx = x0, cy = y0, cr = r, croom = room;
      if (paired > 0 && on > 0) {
        roundBoth(rho, a / rho, b / rho, turns + t0, pdx / (r * room), (pdy / (r * room)) * (by < 0 ? -1 : 1), pfaces, pr / r, ppulls * on * on, psettles, LAPS);
        light *= round2.light;
        F as = 1;
        if (round2.other) { cx = x0 + pdx; cy = y0 + pdy; cr = pr; croom = proom; as = (r * room) / (pr * proom); }
        a = round2.a * as; b = round2.b * as;
      }
      const F lift = THICK * (l3 - 0.5) * rho * on;
      const F keep = 1 - soft(own * 1.15);
      x = a * fax + b * fbx + ((px + movesx[m]) * keep) / r - lift * fbx * 0.4 + hx * (1 - on);
      y = a * fay + b * fby + ((py + movesy[m]) * keep) / r + lift + hy * (1 - on);
      z = a * faz + b * fbz;
      const F beta = most(1e-4, root(x * x + y * y)), R = root(beta * beta + z * z), t = 0.5 - (0.5 * z) / R, ex = x / beta, ey = y / beta;
      const F bends = m4 * R * t * t * lightAt(direct, t, 1 / R, MOST);
      const F far = ((beta + root(beta * beta + 4 * on * bends)) / 2) * (1 + (croom - 1) * on);
      x = ex * far; y = ey * far;
      const F toward = paired > 0 ? (b * faz - a * fbz) / most(1e-6, root(a * a + b * b)) : -(-s * (c0 * faz + s0 * fbz) + c * (c0 * fbz - s0 * faz));
      light *= least2(1, many - q);
      const int kind = l1 < 0.22 ? 0 : l3 < 0.55 ? 1 : 2;
      if (rim > 0 && e == 0 && on >= 1) {
        /* (`rimDot`.) */
        const F out1 = most(cr * (1 + lightAt(other, t, 1 / R, MOST)), cr + rimLeast), back = -toward;
        const F RX = cx - ex * out1, RY = cy - ey * out1;
        const F rl = light * rim * (away + (0.5 - 0.5 * back) * (0.5 - 0.5 * back) * (1 - away) * 1.2);
        if (rl > 0.03 && !(wide > 0 && (RX < 0 || RY < 0 || RX >= wide || RY >= high))) {
          ox[out] = RX; oy[out] = RY; oz[out] = -1; ol[out] = rl; oh[out] = hot > 0 ? hot * glow * (1.08 - 0.2 * back) : 0; op[out] = hot; om[out] = m; oq[out] = q; ok[out] = kind + 4; out += 1;
        }
      }
      const F X = cx + x * cr, Y = cy + y * cr;
      if (wide > 0 && (X < 0 || Y < 0 || X >= wide || Y >= high)) continue;
      const F glows = hot > 0 ? hot * glow * (1.08 - 0.2 * toward) : 0;
      light *= 1 + on * on * on * ((0.5 - 0.5 * toward) * (0.5 - 0.5 * toward) * (1 - away) * 1.2 + away - 1);
      if (!(light > 0.03)) continue;
#define LAID(px, py, pl) { ox[out] = px; oy[out] = py; oz[out] = (float)z; ol[out] = pl; oh[out] = glows; op[out] = hot; om[out] = m; oq[out] = q; ok[out] = kind; out += 1; }
      LAID(X, Y, light)
      }
    }
  }
  return out;
}
