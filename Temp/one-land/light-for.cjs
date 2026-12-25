/*
 * THE LIGHT OF A LAND, to be asked at any point of it. Plain JS, no card, no care for time (a bench's).
 *   const light = lightFor({ height, at, sun, R, tall, finest, reach });
 *     height(x, y, z, want)  metres over the sea at a unit way from the world's middle, told as finely as `want` metres; WITH what stands there as a mass (a wood as a raised sheet, or its crowns): only what is in it throws shade
 *     at       the unit way of the place one looks at (the squares lie round it, finest in the middle)
 *     sun      the unit way to the sun, in the world's own axes (`sunFrom` makes it: 15 degrees high, 60 to the left of the way one looks)
 *     R        the world's radius, metres.  `tall`: how many times taller than true the land is DRAWN at this post: the shade goes by what is drawn, or shape and shade fall out
 *     opens    how far the eye opens to the shade (1: as a camera sees it, near black; 1.7 as one stands in it: chosen by looking)
 *     finest, reach   metres of the finest sample; how far from `at` it goes (0.98 R at the most: the whole near side; the evening line comes by itself, for the squares know the world is round)
 *   light.shadeOver(u)      how high the shade stands over the land there, metres as drawn (under 0: lit, by so much)
 *   light.lit(u, z)         0 to 1: how much of the sun's disc is seen from height `z` there (z as drawn, over the sea; left out: from the ground). A crown over a dark trunk, haze over a dark floor: the same question
 *   light.sky(u)            0 to 1: how much of the sky the ground there sees
 *   light.on(u, n, z)       [r, g, b]: the light that falls there on what faces the unit way `n`: its ink times this is its tone (linear)
 *   light.air(eye, p, tone, how)   that tone seen from `eye`: eye and p in metres from the world's middle, tone linear. how: { dust, wet, lid, lidAt, mist, deep, jitter }: dust: what hangs in the air, 1 / km at the sea (0.01 clear,
 *                           0.04 a fine evening, 0.1 hazy); lid: 1 / km more under a lid of warm air `lidAt` metres over the valley's floor (a still morning or evening: 0.2 to 0.5); mist: 1 / km in thin sheets
 *                           over the lowest ground, `deep` metres deep in all (3 to 15); jitter 0 to 1: where in its step each look falls (the cell's own dither), so no bands show
 *   light.behind(d)         the sky one sees along the unit way d from the ground at `at`
 *   light.shown(tone)       linear to 0..255, exposed for this sun: once, at the very end
 */
const AIR = [0.049, 0.098, 0.22], RAY = [5.8e-6, 13.5e-6, 33.1e-6];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The way to a sun so high (degrees) over the place `at`, so far to the left of the way one looks (`ahead`: any way there, its part over the ground counts). */
function sunFrom(at, ahead, high = 15, left = 60) { const up = unit(at), f = unit(ahead.map((v, c) => v - dot(ahead, up) * up[c])), l = cross(up, f), a = (left * Math.PI) / 180, e = (high * Math.PI) / 180; return [0, 1, 2].map((c) => (f[c] * Math.cos(a) + l[c] * Math.sin(a)) * Math.cos(e) + up[c] * Math.sin(e)); }
/** Sunlight and the sky's, by how high the sun stands: what the air takes out of the one, half comes down again as the other. */
function lights(sinUp, dust = 0.1) { const deg = Math.max(-1.5, (Math.asin(sinUp) * 180) / Math.PI), m = 1 / (Math.sin(Math.max(0, (deg * Math.PI) / 180)) + 0.50572 * (deg + 6.07995) ** -1.6364), sun = AIR.map((a) => Math.exp(-(a + dust) * m)); return { sun, sky: sun.map((s, c) => [0.74, 0.95, 1.18][c] * (0.5 * Math.max(0.02, sinUp) * (1 - s) + 0.006)) }; }
function lightFor({ height, at, sun, R = 6371000, tall = 1, finest = 30, reach = 300000, n: N = 512, opens = 1.7, kept = null }) {
  const up = unit(at), e = unit(cross(Math.abs(up[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], up)), no = cross(up, e), S = [dot(sun, e), dot(sun, no), dot(sun, up)], flat = Math.max(1e-6, Math.hypot(S[0], S[1])), to = [S[0] / flat, S[1] / flat], rise = S[2] / flat;
  // The squares lie flat under the place, as seen from right over it; how high a point stands is told from that flat: the world's own bend is in it, and one sun's way is the same all over it.
  const uOf = (a, b) => { const q = Math.max(0, 1 - (a * a + b * b) / (R * R)), z = Math.sqrt(q); return [0, 1, 2].map((c) => (a / R) * e[c] + (b / R) * no[c] + z * up[c]); }, bend = (a, b) => R * (Math.sqrt(Math.max(0, 1 - (a * a + b * b) / (R * R))) - 1), placeOf = (u) => [dot(u, e) * R, dot(u, no) * R], cosAt = (a, b) => Math.sqrt(Math.max(0.0004, 1 - (a * a + b * b) / (R * R)));
  const squares = []; for (let cell = finest; ; cell *= 2) { const half = (N / 2) * cell; squares.push({ n: N, cell }); if (half >= Math.min(reach, 0.98 * R)) break; }
  const read = (s, f, a, b) => { const gx = Math.max(0, Math.min(N - 1.001, a / s.cell + N / 2 - 0.5)), gy = Math.max(0, Math.min(N - 1.001, b / s.cell + N / 2 - 0.5)), i = gx | 0, j = gy | 0, p = gx - i, q = gy - j, o = j * N + i; return (f[o] * (1 - p) + f[o + 1] * p) * (1 - q) + (f[o + N] * (1 - p) + f[o + N + 1] * p) * q; };
  const holds = (s, a, b, by = 2) => Math.abs(a) < (N / 2 - by) * s.cell && Math.abs(b) < (N / 2 - by) * s.cell && a * a + b * b < 0.995 * R * R, pick = (a, b, want = 0) => { let q = 0; while (q < squares.length - 1 && (squares[q].cell * 1.5 < want || !holds(squares[q], a, b))) q += 1; return squares[q]; };
  const ALBEDO = 0.32;
  for (const s of squares) { s.z = new Float32Array(N * N); for (let j = 0, o = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, o += 1) { const a = (i - N / 2 + 0.5) * s.cell, b = (j - N / 2 + 0.5) * s.cell; if (a * a + b * b >= 0.995 * R * R) { s.z[o] = -R; continue; } const u = uOf(a, b); s.z[o] = bend(a, b) + height(u[0], u[1], u[2], s.cell) * tall * cosAt(a, b); } }
  // The shade's height, by doubling, the coarsest square first.
  for (let k = squares.length - 1; k >= 0; k -= 1) {
    const s = squares[k], over = squares[k + 1] ?? null; let top = new Float32Array(N * N).fill(-1e9), from = new Float32Array(N * N);
    const step = (dist, src, first) => { const out = top.slice(), outFrom = from.slice(); for (let j = 0, o = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, o += 1) { const a = (i - N / 2 + 0.5) * s.cell + to[0] * dist, b = (j - N / 2 + 0.5) * s.cell + to[1] * dist; let h, f; if (holds(s, a, b)) { h = read(s, src, a, b); f = first ? 0 : read(s, from, a, b); } else if (over !== null && holds(over, a, b)) { h = Math.max(read(over, over.z, a, b), read(over, over.top, a, b)); f = read(over, over.from, a, b); } else continue; h -= dist * rise; if (h > out[o]) { out[o] = h; outFrom[o] = f + dist; } } top = out; from = outFrom; };
    step(s.cell, s.z, true); for (let d = s.cell; d < s.cell * N * 1.5; d *= 2) step(d, top, false); s.top = top; s.from = from;
  }
  /*
   * THE SAME OUT OF A HORIZON KEPT FOR EACH PLACE (SWIFT GROUND's way: made once, good for any sun): `kept` { ways, rings, turn }. Each way keeps the steepest thing (how steep, how far off): the shade a sun of slope `rise` lets it
   * throw stands `far * (steep - rise)` over the place. That is too low wherever something farther and higher stands behind a small near thing; with `rings` the way is cut into rings of distance, each four times the last, and each
   * keeps its own steepest: the highest of them counts. With `suns` (heights in degrees) a way keeps no steepest thing, but for each of those few suns the highest shade and how far off its thrower stands: for a sun
   * between them that shade less `far * (the sun's slope - the kept one's)`: never too high, and right at the kept ones. The sun stands between two ways: evenly between the two. `turn` 0 to 1: how far the sun is from the one toward the other.
   */
  if (kept !== null) for (const s of squares) {
    const top = new Float32Array(N * N), from = new Float32Array(N * N), wide = (2 * Math.PI) / kept.ways, sunWay = Math.atan2(to[1], to[0]), ways = [sunWay - kept.turn * wide, sunWay + (1 - kept.turn) * wide].map((t) => [Math.cos(t), Math.sin(t)]);
    for (let j = 0, o = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, o += 1) {
      const a = (i - N / 2 + 0.5) * s.cell, b = (j - N / 2 + 0.5) * s.cell, z = s.z[o]; if (z <= -R) continue; const over = [0, 0], off = [0, 0], refs = (kept.suns ?? []).map((v) => Math.tan((v * Math.PI) / 180));
      for (let w = 0; w < 2; w += 1) { let best = -1e9, bestFar = 0, steep = -1e9, far = 0, ring = 16 * s.cell; const tops = refs.map(() => -1e9), fars = refs.map(() => 0); const end = () => { const h = far * (steep - rise); if (steep > -1e8 && h > best) { best = h; bestFar = far; } steep = -1e9; };
        for (let d = s.cell; d < reach * 1.5; d += Math.max(s.cell * 0.7, d * 0.045)) { if (kept.rings && d > ring) { end(); ring *= 4; } const x = a + ways[w][0] * d, y = b + ways[w][1] * d; let g = null; for (const q of squares) if (q.cell >= s.cell && q.cell > d * 0.02 && holds(q, x, y)) { g = q; break; } if (g === null) { if (Math.hypot(x, y) > reach) break; continue; } const up2 = read(g, g.z, x, y) - z, m = up2 / d; if (m > steep) { steep = m; far = d; } for (let k = 0; k < refs.length; k += 1) if (up2 - d * refs[k] > tops[k]) { tops[k] = up2 - d * refs[k]; fars[k] = d; } }
        end(); if (refs.length > 0) { best = -1e9; for (let k = 0; k < refs.length; k += 1) { const h = tops[k] - fars[k] * (rise - refs[k]); if (h > best) { best = h; bestFar = fars[k]; } } } over[w] = best; off[w] = bestFar; }
      top[o] = z + over[0] * (1 - kept.turn) + over[1] * kept.turn; from[o] = off[0] * (1 - kept.turn) + off[1] * kept.turn;
    }
    s.truth = s.top; s.top = top; s.from = from;
  }
  // How much sky a place sees: the highest thing each of eight ways.
  for (let k = squares.length - 1; k >= 0; k -= 1) { const s = squares[k]; s.sky = new Float32Array(N * N); s.back = new Float32Array(N * N); for (let j = 0, o = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, o += 1) { const a = (i - N / 2 + 0.5) * s.cell, b = (j - N / 2 + 0.5) * s.cell, z = s.z[o]; if (z <= -R) continue; const la = -a / R / cosAt(a, b), lb = -b / R / cosAt(a, b); let sum = 0, thrown = 0; for (let w = 0; w < 8; w += 1) { const t = (w + 0.5 * ((i + j) & 1)) * 0.7853982, dx = Math.cos(t), dy = Math.sin(t), level = la * dx + lb * dy; let most = 0, has = 0; for (const f of [1.5, 3, 7, 16, 40, 100]) { const d = f * s.cell, g = pick(a + dx * d, b + dy * d, d / 24); if (!holds(g, a + dx * d, b + dy * d)) break; const zz = read(g, g.z, a + dx * d, b + dy * d), t2 = (zz - z) / d - level; if (t2 > most) { most = t2; has = zz >= read(g, g.top, a + dx * d, b + dy * d) - 0.5 * g.cell * Math.max(0.05, rise) ? 1 : 0; } } const free = 1 / (1 + most * most); sum += free; thrown += (1 - free) * has * Math.max(0, (S[2] - dx * S[0] - dy * S[1]) * 0.7071); } s.sky[o] = sum / 8; s.back[o] = thrown / 8; } }
  // WHERE COLD AIR LIES: the lowest ground within a kilometre and a half, evened out: its floor is a lake's, level from side to side and falling with the valley.
  const pool = (() => { const s = squares.find((q) => q.cell * N >= 14000) ?? squares[squares.length - 1], far = Math.max(1, Math.round(1500 / s.cell)), low = new Float32Array(N * N), tmp = new Float32Array(N * N); for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { let m = 1e9; for (let p = Math.max(0, i - far); p <= Math.min(N - 1, i + far); p += 1) m = Math.min(m, s.z[j * N + p]); tmp[j * N + i] = m; } for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { let m = 1e9; for (let p = Math.max(0, j - far); p <= Math.min(N - 1, j + far); p += 1) m = Math.min(m, tmp[p * N + i]); low[j * N + i] = m; } for (let turn = 0; turn < 2; turn += 1) for (const step of [1, N]) { tmp.set(low); for (let q = 0; q < N; q += 1) { const from = step === 1 ? q * N : q; let sum = 0, n = 0; for (let p = 0; p <= far && p < N; p += 1) { sum += tmp[from + p * step]; n += 1; } for (let p = 0; p < N; p += 1) { low[from + p * step] = sum / n; if (p + far + 1 < N) { sum += tmp[from + (p + far + 1) * step]; n += 1; } if (p - far >= 0) { sum -= tmp[from + (p - far) * step]; n -= 1; } } } } return { s, low }; })();
  const poolAt = (a, b) => read(pool.s, pool.low, a, b);
  const hash2 = (i, j) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, soft = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return (hash2(i, j) * (1 - u) + hash2(i + 1, j) * u) * (1 - v) + (hash2(i, j + 1) * (1 - u) + hash2(i + 1, j + 1) * u) * v; };
  const flatAt = (a, b, z) => bend(a, b) + z * cosAt(a, b), lit_ = (h) => { const l = lights(h); return { sun: l.sun, sky: l.sky.map((v) => v * opens) }; }, here = lit_(S[2]), sunAt = (u) => lit_(dot(u, sun));
  const clear = (a, b, Z, want = 0) => { const s = pick(a, b, want), half = Math.max(0.15 * s.cell * Math.max(0.02, rise), read(s, s.from, a, b) * 0.0047 * (1 + rise * rise)); return smooth(-half, half, Z - read(s, s.top, a, b)); };
  const shadeOver = (u) => { const [a, b] = placeOf(u), s = pick(a, b); return (read(s, s.top, a, b) - read(s, s.z, a, b)) / cosAt(a, b); };
  const lit = (u, z) => { const [a, b] = placeOf(u), s = pick(a, b); return clear(a, b, z === undefined ? read(s, s.z, a, b) + 0.02 * s.cell : flatAt(a, b, z)); };
  const sky = (u) => { const [a, b] = placeOf(u), s = pick(a, b); return read(s, s.sky, a, b); };
  const thrownAt = (u) => { const [a, b] = placeOf(u), s = pick(a, b); return read(s, s.back, a, b); };
  const on = (u, n, z) => { const l = sunAt(u), open = sky(u), h = dot(n, u), f = Math.max(0, dot(n, sun)) * lit(u, z), low = Math.max(0, dot(u, sun)); return [0, 1, 2].map((c) => l.sun[c] * f + l.sky[c] * (open * (0.5 + 0.5 * h) + (1 - open) * 0.25 * low) + l.sun[c] * ([1.12, 1, 0.8][c] * ALBEDO * opens * (thrownAt(u) * (1.2 - 0.5 * h) + 0.25 * (1 - h) * low * open))); };
  const lobe = (g, c) => (1 - g * g) / (1 + g * g - 2 * g * c) ** 1.5, forward = (c) => Math.min(1.1, 0.25 * (0.55 * lobe(0.72, c) + 0.45 * lobe(0.05, c)));
  /** Mist: two or three thin sheets over the cold floor, each with its own gaps, the lowest the thickest. */
  const misty = (a, b, over, deep) => { if (over > deep * 1.3 || over < -deep) return 0; let sum = 0; for (let k = 0; k < 3; k += 1) { const mid = deep * (0.12 + 0.38 * k) + deep * 0.16 * (soft(a / 900 + k * 17, b / 900) - 0.5), wide = deep * (0.15 - 0.03 * k), q = (over - mid) / wide, some = smooth(0.3 + 0.12 * k, 0.62 + 0.08 * k, 0.6 * soft(a / 640 + k * 31, b / 420 + k * 7) + 0.4 * soft(a / 170 + k * 5, b / 130 - k * 9)); sum += Math.exp(-q * q) * some * (1 - 0.25 * k); } return sum; };
  /** The air is true whatever the land is drawn: its thickness goes by height over the sea undone by `tall`. */
  function air(eye, p, tone, { dust = 0.03, wet = 1300, lid = 0, lidAt = 350, mist = 0, deep = 45, jitter = 0.5, looks = 24 } = {}) {
    const way = [0, 1, 2].map((c) => p[c] - eye[c]), long = Math.hypot(...way), d = way.map((v) => v / long), c = dot(d, sun), ph = forward(c), out = tone.slice(), high = Math.hypot(...eye) - R;
    // (Where the way first comes into the air, if one stands over it.)
    const q = dot(eye, d), roof = (R + 60000) ** 2, in_ = high > 60000 ? Math.max(0, -q - Math.sqrt(Math.max(0, q * q - dot(eye, eye) + roof))) : 0;
    const at_ = (v) => in_ + (long - in_) * (v / looks) ** (high > 20000 ? 1 : 1.8);
    for (let m = looks - 1; m >= 0; m -= 1) {
      const t0 = at_(m), t1 = at_(m + 1), t = t0 + (t1 - t0) * jitter, x = [0, 1, 2].map((k) => eye[k] + d[k] * t), l = Math.hypot(...x), u = x.map((v) => v / l), z = Math.max(0, l - R), [a, b] = placeOf(u), front = dot(u, up) > 0.1;
      const light = sunAt(u), true_ = z / tall, thin = Math.exp(-true_ / 8000), over = lid > 0 || mist > 0 ? (z * cosAt(a, b) + bend(a, b) - poolAt(a, b)) / tall : 0, haze = (dust / 1000) * Math.exp(-true_ / wet) + (lid > 0 ? (lid / 1000) * (1 - smooth(0.7 * lidAt, 1.25 * lidAt, over)) : 0) + (mist > 0 ? (mist / 1000) * misty(a, b, over, deep) : 0), sunny = front ? clear(a, b, flatAt(a, b, z), t * 0.0015) * smooth(-0.09, 0.02, dot(u, sun)) : 0;
      for (let k = 0; k < 3; k += 1) { const r = RAY[k] * thin, gone = Math.exp(-(r + haze) * (t1 - t0)), add = (r * (0.19 * (1 + c * c) * light.sun[k] * sunny + light.sky[k] * 0.9) + haze * (light.sun[k] * sunny * ph + light.sky[k] * 0.8)) / (r + haze + 1e-12); out[k] = out[k] * gone + add * (1 - gone); }
    }
    return out;
  }
  const behind = (d) => { const h = Math.max(0, dot(d, up)), low = (1 - h) ** 6, f = forward(dot(d, sun)) * 0.1; return [0, 1, 2].map((k) => here.sky[k] * ([0.36, 0.62, 1.05][k] * (1 - low) + [1.25, 1.3, 1.35][k] * low) + here.sun[k] * f); };
  const key = 1.05 / (here.sun[1] * (0.35 + 0.6 * S[2]) + here.sky[1]), shown = (tone) => tone.map((v) => { v *= key; v = (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14); return Math.max(0, Math.min(255, Math.round(255 * Math.max(0, v) ** (1 / 2.2)))); });
  return { shadeOver, lit, sky, on, air, behind, shown, sun: here.sun, skyLight: here.sky, squares, poolAt: (u) => poolAt(...placeOf(u)), heightDrawn: (u) => { const [a, b] = placeOf(u), s = pick(a, b); return (read(s, s.z, a, b) - bend(a, b)) / cosAt(a, b); }, wayAt: uOf };
}
module.exports = { lightFor, sunFrom, lights };
/* By itself: against a shadow ray walked step by step, on a made-up land, at three posts. */
if (require.main === module) {
  const { many } = require('../ONE-LAND-LIGHT/land.cjs'), R = 6371000, at = unit([0.3, 0.5, 0.8]), e = unit(cross([0, 1, 0], at)), no = cross(at, e); let bad = 0;
  for (const [name, finest, reach, tall, stands] of [['valley', 8, 12000, 1, 760], ['country', 120, 200000, 1.5, 5200], ['ball', 24000, 6200000, 10, 14000]]) {
    const height = (x, y, z, want) => { const a = (x * e[0] + y * e[1] + z * e[2]) * R, b = (x * no[0] + y * no[1] + z * no[2]) * R; return Math.max(0, stands * (0.1 + 1.6 * many(a, b, (name === 'ball' ? 30 : 60) * finest, want, 5, 0.42))); }, sun = sunFrom(at, no, 15, 60), t = Date.now(), L = lightFor({ height, at, sun, R, tall, finest, reach, n: 256 }), made = Date.now() - t;
    let [same, all, shadeAll, edge] = [0, 0, 0, 0]; for (let k = 0; k < 1500; k += 1) { const r = (k % 3 === 0 ? 0.9 : 0.3) * Math.min(reach, 0.9 * R) * Math.sqrt(((k * 7919) % 3001) / 3001), w = k * 2.399963, u = L.wayAt(r * Math.cos(w), r * Math.sin(w)), g = L.squares.find((q) => q.cell * 126 > Math.max(Math.abs(r * Math.cos(w)), Math.abs(r * Math.sin(w)))).cell, P = u.map((v) => v * (R + height(u[0], u[1], u[2], g) * tall + g * 0.1)); // (Both on the same land: as fine as the square there.)
      let dark = false; for (let s = g; s < reach * 3 && !dark; s *= 1.006, s += g * 0.25) { const Q = P.map((v, c) => v + sun[c] * s), l = Math.hypot(...Q); if (l - R > 26000 * tall) break; const q = Q.map((v) => v / l); if (l < R + height(q[0], q[1], q[2], g) * tall) dark = true; } const got = L.lit(u); all += 1; shadeAll += Number(dark); if (Math.abs(got - (dark ? 0 : 1)) < 0.5) same += 1; else if (Math.abs(L.shadeOver(u)) < g * 0.6) edge += 1; }
    const wrong = all - same - edge, ok = wrong / all < 0.03 && shadeAll > 0.1 * all && shadeAll < 0.9 * all; if (!ok) bad += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: the shade carried once and a ray walked step by step agree at ${((100 * same) / all).toFixed(1)}% of ${all} places; ${((100 * edge) / all).toFixed(1)}% differ at the shade's own edge (under a sample), ${((100 * wrong) / all).toFixed(2)}% elsewhere (${((100 * shadeAll) / all).toFixed(0)}% in shade); made in ${made} ms`);
  }
  process.exit(bad);
}
