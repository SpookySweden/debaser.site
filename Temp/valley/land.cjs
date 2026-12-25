// ONE VALLEY: what is at a place. Every asker (the picture, the shadows, a stone, a tuft, the camera's feet) asks here, so there is one land.
const { rnd, hash, clamp, smooth, lerp, noise, line, curve } = require('./num.cjs');
const { WIDE, WD, FINE, bedOf } = require('./make.cjs'), { world, PLACES } = require('./worlds.cjs');
const HALF = FINE / 2;
/** What can lie on top. */
const ON = { ROCK: 0, GRAVEL: 1, SCREE: 2, SAND: 3, SOIL: 4, GRASS: 5, DRY: 6, HEATH: 7, SEDGE: 8, REED: 9, SNOW: 10, MOSS: 11, ICE: 13, LAVA: 14, GLOW: 15, DUST: 16, MAT: 17 }; // (12: a stick)
/** What a world's own two kinds of top layer are (other.cjs `stuff`). */
const stuffOf = (W) => (W.frozen ? [0, ON.ICE, ON.SCREE] : W.lava ? [0, ON.LAVA, ON.GLOW] : [0, 0, 0]);
/** The world a valley is of. */
const worldOf = (L) => world(PLACES[L.knobs?.key] ?? L.knobs ?? PLACES.wet);

module.exports = function land(L) {
  const { seed, wide } = L, KW = worldOf(L), STUFF = stuffOf(KW), f = FINE, w = WIDE, offX = L.ox / WD, offY = L.oy / WD;
  const W = { Z: wide.Z };
  /** How much of the valley's own columns there is (1), against the wide land's (0). */
  const share = (x, y) => smooth((HALF - 12 - Math.max(Math.abs(x), Math.abs(y))) / 110);

  // THE RUNNING WATER, found quickly: every metre of every reach in the squares it can touch.
  const SQ = 8, squares = new Map(), key = (i, j) => (i + 4096) * 8192 + j + 4096;
  L.reaches.forEach((r, n) => { const step = r.name === 'above' || r.name === 'below' || r.name === 'other' ? 4 : 1; r.step = step; r.P.forEach((p, q) => { if (q === r.P.length - 1) return; const R = r.half + 4 + step; for (let j = Math.floor((p.y - R) / SQ); j <= Math.floor((p.y + R) / SQ); j += 1) for (let i = Math.floor((p.x - R) / SQ); i <= Math.floor((p.x + R) / SQ); i += 1) { const k = key(i, j); let s = squares.get(k); if (!s) squares.set(k, (s = [])); s.push(n, q); } }); });
  /** The nearest reach: which, how far along (`s`), how far to the left (`n`), half its width; `reach` -1 where there is none near. */
  const C = { reach: -1, s: 0, n: 0, half: 0, ws: 0, deep: 0, turn: 0, fall: 0 };
  function channel(x, y) {
    C.reach = -1;
    const s = squares.get(key(Math.floor(x / SQ), Math.floor(y / SQ)));
    if (s === undefined) return C;
    let best = 1e9;
    for (let m = 0; m < s.length; m += 2) {
      const r = L.reaches[s[m]], q = s[m + 1], a = r.P[q], b = r.P[q + 1], dx = b.x - a.x, dy = b.y - a.y, LL = dx * dx + dy * dy, t = clamp(((x - a.x) * dx + (y - a.y) * dy) / LL), ex = x - a.x - dx * t, ey = y - a.y - dy * t, d = ex * ex + ey * ey, mark = Math.sqrt(d) - r.half;
      if (mark < best) { best = mark; C.reach = s[m]; C.s = (q + t) * r.step; C.n = (dx * ey - dy * ex > 0 ? 1 : -1) * Math.sqrt(d); C.half = r.half; C.ws = lerp(a.ws, b.ws, t); C.deep = lerp(a.deep, b.deep, t); C.turn = lerp(a.turn, b.turn, t); C.fall = lerp(a.fall, b.fall, t); }
    }
    return C;
  }
  /** How high the bed or the bank of that reach is at (x, y): far over the ground where the reach does not cut. */
  function bedAt(c) {
    const b = Math.abs(c.turn), out = (c.turn < 0 ? -1 : 1) * c.n, big = c.half > 2.2;
    // (The outer bank is bitten unevenly.)
    const bite = (big ? 0.42 : 0.12) * noise(c.s / 2.3, c.reach + (out > 0 ? 0.5 : 7.5), seed + 201) + (big ? 0.16 : 0.05) * noise(c.s / 0.62, c.reach + (out > 0 ? 3.5 : 9.5), seed + 202);
    const e = (out + bite) / c.half, sharp = smooth(b * 1.3);
    if (!big) { const o = Math.abs(e); return o < 1 ? c.ws - c.deep * (1 - 1.3 * o * o) : c.ws + c.deep * 0.3 + (o - 1) * c.half * 1.3; }
    const k = c.deep / 0.26, deep = (g) => c.ws - (sharp > 0 ? g * (sharp * Math.max(0.55, c.deep / 1.21) + (1 - sharp) * k) : g * k);
    if (e > 1) return deep(bedOf(1, b)) + wall((e - 1) * c.half, sharp);
    if (e < -1) return deep(bedOf(-1, b)) + (-1 - e) * c.half * lerp(1.1, 0.26, sharp);
    return deep(bedOf(e, b));
  }
  /** ...the bank over it: what has fallen from it lies at its foot, over that it stands steep. */
  const wall = (d, sharp) => (sharp < 0.3 ? d * 1.1 : Math.max(d * 1.25, (d - 0.42) * 6.5));

  /** What was dug, or moved, by hands since the valley was made (matter.cjs): its own columns, asked first. */
  const M = { dug: null };

  const O = { z: 0, cut: 0, soil: 0, sand: 0, gravel: 0, wet: 0, sun: 0, snow: 0, worn: 0, slope: 0 };
  /** Rock breaks along its joints: a place on bare steep rock is read a little to one side, by blocks. */
  const J = { x: 0, y: 0 };
  function joints(x, y, bare) {
    J.x = x; J.y = y;
    if (bare <= 0) return;
    const a = noise(x / 7.3, y / 7.3, seed + 211), b = noise(x / 7.3 + 9, y / 7.3 - 4, seed + 212), c = noise(x / 1.9, y / 1.9, seed + 213), d = noise(x / 1.9 + 5, y / 1.9 + 8, seed + 214);
    J.x += bare * 1.6 * a + bare * 0.4 * c; J.y += bare * 1.6 * b + bare * 0.4 * d;
    // (Blocks: a piece of the face stands forward or back as a whole.)
    for (let n = 0; n < 2; n += 1) { const s = n === 0 ? 4.6 : 1.5, u = (x * 0.8 + y * 0.6) / s + 0.3 * a, v = (y * 0.8 - x * 0.6) / s + 0.3 * b, i = Math.floor(u), j = Math.floor(v); J.x += bare * s * 0.5 * (rnd(i, j, seed + 221 + n) - 0.5); J.y += bare * s * 0.5 * (rnd(i, j, seed + 225 + n) - 0.5); }
  }
  /** Where nothing stops what falls: small bowls of every size down to a hand's breadth, eight times as many of half the width, most of them half filled again. */
  function pits(x, y, q) { let z = 0; for (let m = 0; m < 4; m += 1) { const net = [9, 3.6, 1.4, 0.55][m]; if (q > net * 0.12) break; const i = Math.floor(x / net), j = Math.floor(y / net); for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const h = rnd(i + a, j + b, seed + 901 + m); if (h > 0.6) continue; const r = net * (0.12 + 0.3 * rnd(i + a, j + b, seed + 911 + m)), dx = (i + a + rnd(i + a, j + b, seed + 921 + m)) * net - x, dy = (j + b + rnd(i + a, j + b, seed + 931 + m)) * net - y, t = Math.sqrt(dx * dx + dy * dy) / r; if (t < 1.6) { const f2 = 0.12 + 0.88 * h * h * h * 4.6; z += r * f2 * (t < 1 ? 0.07 - 0.36 * (1 - t * t) : 0.07 * smooth((1.6 - t) / 0.6)); } } } return z; }
  const at = (A, x, y) => line(A, f, x + HALF, y + HALF);
  /** The ground at (x, y): its height, and how much of its uncut top is gone there (`cut`). */
  function ground(x, y, o = O, q = 0) { // (`q`: how far apart one asks; what is narrower than that is left out, or it would show here and not there.)
    if (M.dug !== null && M.dug.has(x, y)) return M.dug.ground(x, y, o);
    const told = (size) => (q === 0 ? 1 : smooth((size / q - 0.8) / 1.4));
    const s = share(x, y);
    let z = 0, rough = 0.03;
    if (s > 0) {
      const Zs = at(L.Z, x, y), depth = Zs - at(L.R, x, y);
      const bare = clamp(1 - depth / 0.5);
      let slope = 0;
      if (bare > 0) { const i = clamp(Math.round(x + HALF), 2, f - 3), j = clamp(Math.round(y + HALF), 2, f - 3), k = j * f + i, gx = (L.Z[k + 2] - L.Z[k - 2]) / 4, gy = (L.Z[k + 2 * f] - L.Z[k - 2 * f]) / 4; slope = Math.sqrt(gx * gx + gy * gy); }
      const b = bare * smooth((slope - 0.6) / 0.7) * told(5);
      joints(x, y, b);
      z = KW.frozen && L.stuff[clamp(Math.round(y + HALF), 0, f - 1) * f + clamp(Math.round(x + HALF), 0, f - 1)] === 1 ? at(L.Z, x, y) : curve(L.Z, f, J.x + HALF, J.y + HALF); // (Ice breaks: no curve is laid through its cracks.)
      // (Bare rock stands in ledges where its beds are; soil lies in low hummocks, gravel in shallow waves.)
      if (b > 0) { const t = (z + 0.05 * J.x) / 1.7 + 0.35 * noise(x / 11, y / 11, seed + 215), n = Math.floor(t), u = t - n; z += b * 1.7 * (smooth((u - 0.3) / 0.45) - u) * 0.75; }
      rough = 0.05 + 0.13 * bare; if (KW.lava) { const k = clamp(Math.round(y + HALF), 0, f - 1) * f + clamp(Math.round(x + HALF), 0, f - 1); if (L.stuff[k]) rough = L.stuff[k] === 2 && L.snow[k] > 85 ? 0.05 : 0.42; }
    }
    if (s < 1) { const zw = curve(W.Z, w, x / WD + offX, y / WD + offY) + 2.2 * noise(x / 31, y / 31, seed + 216) + 0.8 * noise(x / 9, y / 9, seed + 217); z = z * s + zw * (1 - s); }
    { const a = told(1.7), b = told(0.55); if (a > 0) z += rough * a * noise(x / 1.7, y / 1.7, seed + 218); if (b > 0) z += rough * b * 0.5 * noise(x / 0.55, y / 0.55, seed + 219); }
    if (KW.struck) z += pits(x, y, q);
    o.cut = 0;
    const c = channel(x, y);
    if (c.reach >= 0) { const b = bedAt(c), k = q === 0 ? 1 : c.half < 2.2 ? smooth((c.half * 1.5 / q - 4) / 3) : told(c.half * 1.5); if (b < z && k > 0) { o.cut = (z - b) * k; /* a small stream's banks are grown over down to the water */ const turf = c.half < 2.2 && b > c.ws + 0.07; z = z - o.cut +  0.02 * told(0.4) * noise(x / 0.4, y / 0.4, seed + 220); if (turf) o.cut = 0; } }
    o.z = z;
    return o;
  }
  /** The columns' tops with the running water's beds cut into them, a metre each: worked out once. */
  let CUT = null;
  function carved() {
    if (CUT !== null) return CUT;
    CUT = L.Z.slice();
    for (const r of L.reaches) if (r.step === 1) { const R = Math.ceil(r.half + 2); for (const p of r.P) { const ci = Math.round(p.x + HALF), cj = Math.round(p.y + HALF); for (let j = Math.max(1, cj - R); j <= Math.min(f - 2, cj + R); j += 1) for (let i = Math.max(1, ci - R); i <= Math.min(f - 2, ci + R); i += 1) { const k = j * f + i; if (CUT[k] !== L.Z[k]) continue; const c = channel(i - HALF, j - HALF); if (c.reach >= 0) { const b = bedAt(c); if (b < CUT[k]) CUT[k] = b; } } } }
    return CUT;
  }
  /** Its height alone, roughly and quickly (for light that goes far, and for what is mirrored). */
  function high(x, y) { const s = share(x, y); let z = 0; if (s > 0) z = at(carved(), x, y); if (s < 1) z = z * s + line(W.Z, w, x / WD + offX, y / WD + offY) * (1 - s); return z; }
  /** The matter there: how deep each kind lies (uncut), how wet, how much sun. */
  function matter(x, y, o = O) {
    o.loose = 0; o.stuff = 0;
    if (M.dug !== null && M.dug.has(x, y)) return M.dug.matter(x, y, o);
    const s = share(x, y); if (s > 0.5 && STUFF[1]) { const e = 0.55 * noise(x / 1.3, y / 1.3, seed + 940), g = 0.55 * noise(x / 1.3 + 7, y / 1.3 - 3, seed + 941); o.stuff = L.stuff[clamp(Math.round(y + g + HALF), 0, f - 1) * f + clamp(Math.round(x + e + HALF), 0, f - 1)]; }
    if (s > 0) {
      const X = x + HALF, Y = y + HALF, i = clamp(X | 0, 0, f - 2), j = clamp(Y | 0, 0, f - 2), k = j * f + i, u = X - i, v = Y - j, a = (1 - u) * (1 - v), b = u * (1 - v), c = (1 - u) * v, d = u * v, q = k + f;
      const R = L.R[k] * a + L.R[k + 1] * b + L.R[q] * c + L.R[q + 1] * d, G = L.G[k] * a + L.G[k + 1] * b + L.G[q] * c + L.G[q + 1] * d, S = L.S[k] * a + L.S[k + 1] * b + L.S[q] * c + L.S[q + 1] * d, Z = L.Z[k] * a + L.Z[k + 1] * b + L.Z[q] * c + L.Z[q + 1] * d;
      o.gravel = G - R; o.sand = S - G; o.soil = Z - S;
      o.wet = (L.wet[k] * a + L.wet[k + 1] * b + L.wet[q] * c + L.wet[q + 1] * d) / 255; o.sun = (L.sun[k] * a + L.sun[k + 1] * b + L.sun[q] * c + L.sun[q + 1] * d) / 255; o.snow = (L.snow[k] * a + L.snow[k + 1] * b + L.snow[q] * c + L.snow[q + 1] * d) / 100; o.worn = L.worn[clamp(Math.floor(Y + 0.85 * noise(x / 2.3 + 3, y / 2.3 + 9, seed + 943) + 0.35 * noise(x / 0.7 + 5, y / 0.7 + 5, seed + 945)), 0, f - 1) * f + clamp(Math.floor(X + 0.85 * noise(x / 2.3, y / 2.3, seed + 942) + 0.35 * noise(x / 0.7, y / 0.7, seed + 944)), 0, f - 1)] > 0 ? 1 : 0;
    } else { o.gravel = o.sand = o.soil = 0; o.wet = o.sun = o.snow = o.worn = 0; }
    if (s < 1) { const X = x / WD + offX, Y = y / WD + offY, r = 1 - s; o.soil = o.soil * s + (line(wide.soil, w, X, Y) / 255) * r; o.wet = o.wet * s + (line(wide.wet, w, X, Y) / 255) * r; o.sun = o.sun * s + (line(wide.sun, w, X, Y) / 255) * r; o.snow = o.snow * s + (line(wide.snow, w, X, Y) / 100) * r; o.gravel *= s; o.sand *= s; }
    return o;
  }
  /** What grows on open soil: by how deep it is, how wet, how much sun; uneven at its edges (`fine`: how small a thing the eye can still tell there, in metres). */
  // (Between two kinds there is no border: where a place suits both, they stand mixed, tuft by tuft, each by its own number, the more of one the better it suits it. From far off one sees the mean of them: shaders.cjs, `meadow`.)
  function grows(o, x, y, fine) {
    if (KW.struck) return ON.DUST;
    const jx = fine < 0.2 ? 0.26 * noise(x / 0.23, y / 0.23, seed + 461) : 0, jy = fine < 0.2 ? 0.26 * noise(x / 0.23 + 4, y / 0.23 + 4, seed + 462) : 0, i = Math.floor((x + jx) / 0.31), j = Math.floor((y + jy) / 0.31), r1 = rnd(i, j, seed + 237) - 0.5, r2 = rnd(i, j, seed + 238) - 0.5;
    let e = 0.06 * noise(x / 6.1, y / 6.1, seed + 231) + 0.16 * noise(x / 15, y / 15, seed + 456);
    if (fine < 1) e += 0.06 * noise(x / 1.6, y / 1.6, seed + 232);
    if (fine < 0.25) e += 0.07 * noise(x / 0.43, y / 0.43, seed + 233);
    const wt = o.wet + e + 0.3 * r1; if (KW.life < 2) return KW.life === 1 && o.wet + 1.6 * e + 0.1 * r1 > 0.5 ? ON.MAT : ON.SOIL; if (KW.sand && wt < 0.33) return ON.SOIL;
    if (o.soil < 0.035 + 0.1 * e) return ON.SOIL;
    if (wt > 0.93) return ON.REED;
    if (wt > 0.74) return ON.SEDGE;
    if (o.soil + e * 0.9 + 0.07 * noise(x / 17, y / 17, seed + 234) + 0.26 * r2 < 0.2 && wt < 0.55) return ON.HEATH;
    return wt > 0.36 ? ON.GRASS : ON.DRY;
  }
  const iceBy = (x, y) => { for (let n = 0; n < 4; n += 1) if (L.stuff[clamp(Math.round(y + (n < 2 ? 0 : n === 2 ? 1.6 : -1.6) + HALF), 0, f - 1) * f + clamp(Math.round(x + (n > 1 ? 0 : n ? 1.6 : -1.6) + HALF), 0, f - 1)] === 1) return true; return false; };
  /** What is on top there. `cut`: how far the ground has been cut in; `steep`: its slope. */
  function top(o, x, y, cut, steep, fine, over = 9) {
    if (o.loose > 0.03) return ON.SOIL; // (Dug out, or slumped.)
    if (KW.struck) return o.soil + 0.12 * noise(x / 0.9, y / 0.9, seed + 235) > 0.16 ? ON.DUST : ON.SCREE;
    // (The wall at the edge of the ice is ice, not the ground it stands on; and no stones lie on it.)
    if (KW.frozen && steep > 1.1 && o.stuff !== 1 && (o.stuff === 2 || iceBy(x, y))) return ON.ICE;
    if (o.stuff && !(o.stuff === 1 && KW.frozen && o.snow > 0.3)) return STUFF[o.stuff];
    if (over < 0.02 && o.worn && cut > 0.05) return noise(x / 2.9, y / 2.9, seed + 239) > 0.42 && steep < 0.35 ? ON.SAND : ON.GRAVEL; // (`over`: how high over the running water. Its bed is washed: what is fine is long gone, but for a little sand.)
    const thin = 1 + 0.75 * noise(x / 2.7, y / 2.7, seed + 240) + 0.4 * noise(x / 0.8, y / 0.8, seed + 241);
    let e = fine < 0.5 ? 0.05 * noise(x / 0.9, y / 0.9, seed + 235) : 0;
    if (fine < 0.12) e += 0.035 * noise(x / 0.21, y / 0.21, seed + 236);
    if (!KW.lava && o.snow > 0.3 + 2 * e + 0.9 * smooth((steep - 0.8) / 0.4) && cut < 0.1) return ON.SNOW;
    if (cut < 0.06 + e * 0.5) { if (o.soil * (o.worn ? 1 : thin) > (o.worn ? 0.13 : 0.06) + e) return steep > 1.15 + 4 * e ? ON.SOIL : grows(o, x, y, fine); }
    // (A film of silt between the stones is not soil yet.)
    const film = o.worn && o.soil < 0.13 && cut < 0.06 + e * 0.5;
    let c = cut + e;
    if (!film && o.soil > 0.02 && c < o.soil && (o.worn || o.soil * thin > 0.045)) return ON.SOIL;
    c -= cut < 0.06 + e * 0.5 ? cut : Math.max(0, o.soil); if (o.sand > 0.02 && c < o.sand - 0.05 + 2 * e) return ON.SAND;
    c -= Math.max(0, o.sand); if (c < o.gravel - 0.03) return o.worn ? ON.GRAVEL : steep > 0.92 + 2 * e ? ON.ROCK : ON.SCREE; // (Where it is steeper than broken stone can lie, the face itself shows.)
   
    return cut > 0.1 && o.worn ? ON.GRAVEL : ON.ROCK;
  }
  /** Where the outer bank of a reach stands at a height: for the stones that stick out of it. */
  function bank(reach, s, up, side, out) {
    const r = L.reaches[reach], q = Math.floor(s / r.step), a = r.P[q], b = r.P[q + 1]; if (b === undefined) return false;
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.sqrt(dx * dx + dy * dy) || 1, t = s / r.step - q; let [lo, hi] = [r.half * 0.9, r.half + 1.7];
    const c = { ...C, reach, s, half: r.half, ws: lerp(a.ws, b.ws, t), deep: lerp(a.deep, b.deep, t), turn: lerp(a.turn, b.turn, t) }, z = c.ws + up;
    c.n = hi * side; if (bedAt(c) < z) return false;
    for (let m = 0; m < 9; m += 1) { const h = (lo + hi) / 2; c.n = h * side; if (bedAt(c) < z) lo = h; else hi = h; }
    out[0] = a.x + dx * t - (dy / l) * hi * side; out[1] = a.y + dy * t + (dx / l) * hi * side; out[2] = z; out[3] = (dy / l) * side; out[4] = (-dx / l) * side; return true;
  }
  /** How deep the running water is at (x, y), 0 or less where there is none: asked of the river itself, not of the mesh. */
  const wetAt = (x, y) => { const c = channel(x, y); return c.reach < 0 ? 0 : c.ws - bedAt(c); };
  return { W: KW, L, M, carved, wetAt, C, bank, ground, high, matter, grows, top, channel, share, ON, seed };
};
module.exports.ON = ON; module.exports.stuffOf = stuffOf; module.exports.worldOf = worldOf;
