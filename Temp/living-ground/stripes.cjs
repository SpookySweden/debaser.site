// THIRST AS A LAW OF THE PLACE: stripes, mazes and spots asked for one point at a time (no rounds, no margin, no joint), beside the law it stands in for (causes.cjs `thirst`).
//   node Temp/living-ground/stripes.cjs [--out folder] [--plant way|face]
// Near where such a pattern first appears it is a sum of waves of one length. So: at places fixed to the ground stand short trains of waves, all of one length, each
// running uphill where the ground slopes and any way where it is flat (Lagae's sparse Gabor noise, 2009; made even by its own strength: Tricard's phasor noise, 2019). Rain
// only moves the line over which a place is green: much rain leaves gaps, less mazes or bands, little spots.
const G = require('./grid.cjs'); const C = require('./causes.cjs'); const { hash, smooth, clamp } = G;
const LONG = 0.0065;

/** `slopeAt(q)`: uphill along the ground, as long as it is steep (1: as steep as makes clean bands). `wetAt(q)`: 0 no rain to speak of, 1 enough for all. */
function makeStripes(T, { slopeAt, wetAt, long = LONG, plant = null }) {
  const V = new Float64Array(3), step = long * 0.8, M = Math.round(2 / step), S = long * 0.72, CUT = 2.3 * S, K = 6.283185307179586 / long;
  const point = (f, a, b) => { T.facePoint(f, a, b, V); return [V[0], V[1], V[2]]; };
  const seeds = new Map(), round = new Map();
  const cell = (q) => { T.faceOf(q[0], q[1], q[2]); const [f, a, b] = [T.FA[0], T.FA[1], T.FA[2]]; return ((f * M + clamp(Math.floor(((b + 1) / 2) * M), 0, M - 1)) * M) + clamp(Math.floor(((a + 1) / 2) * M), 0, M - 1); };
  const seed = (k) => { let s = seeds.get(k); if (s === undefined) {
    const i = k % M, j = Math.floor(k / M) % M, f = Math.floor(k / (M * M)); const q = point(f, ((i + hash(k, 1, 7)) / M) * 2 - 1, ((j + hash(k, 2, 7)) / M) * 2 - 1);
    const l = Math.hypot(q[0], q[2]) || 1; const e = [q[2] / l, 0, -q[0] / l], n = [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]];
    const up = slopeAt(q), ue = up[0] * e[0] + up[1] * e[1] + up[2] * e[2], un = up[0] * n[0] + up[1] * n[1] + up[2] * n[2], much = smooth(0.08, 0.45, Math.hypot(ue, un));
    const free = hash(k, 3, 7) * 3.141592653589793, a = plant === 'way' ? free : much > 0 ? Math.atan2(un, ue) + (1 - much) * (hash(k, 4, 7) - 0.5) * 3.14159 : free;
    s = { q, d: [0, 1, 2].map((m) => (Math.cos(a) * e[m] + Math.sin(a) * n[m]) * K), p: hash(k, 5, 7) * 6.283185307179586, much }; seeds.set(k, s); } return s; };
  const near = (k) => { let l = round.get(k); if (l === undefined) { const i = k % M, j = Math.floor(k / M) % M, f = Math.floor(k / (M * M)); const R = 3, found = new Set(), inside = i > R && j > R && i < M - 1 - R && j < M - 1 - R; for (let y = -R; y <= R; y += inside ? 1 : 0.5) for (let x = -R; x <= R; x += inside ? 1 : 0.5) { const u = i + 0.5 + x, v = j + 0.5 + y; if (u >= 0 && v >= 0 && u < M && v < M) found.add((f * M + Math.floor(v)) * M + Math.floor(u)); else if (plant !== 'face') found.add(cell(point(f, (u / M) * 2 - 1, (v / M) * 2 - 1))); } l = [...found].map(seed); round.set(k, l); } return l; };
  /** Over 0 green, under 0 bare; about how far from the edge in units of the wave. */
  function at(q) {
    const wet = wetAt(q); if (wet >= 0.86) return 1; if (wet <= 0.14) return -1;
    let re = 0, im = 0, all = 0, much = 0;
    for (const s of near(cell(q))) { const x = q[0] - s.q[0], y = q[1] - s.q[1], z = q[2] - s.q[2], d2 = x * x + y * y + z * z; if (d2 > CUT * CUT) continue; const w = Math.exp(-d2 / (2 * S * S)) - 0.071, a = x * s.d[0] + y * s.d[1] + z * s.d[2] + s.p; re += w * Math.cos(a); im += w * Math.sin(a); all += w * w; much += w * w * s.much; }
    much /= all || 1; const A = Math.sqrt((re * re + im * im) / (all || 1)) + 0.2, v = (re / Math.sqrt(all || 1)) / A ** (0.45 + 0.45 * much);
    return v - (0.5 - wet) * 2.5;
  }
  return { at, seeds };
}
module.exports = { makeStripes, LONG };

if (require.main === module) (async () => {
  const fs = require('node:fs'), path = require('node:path'); const args = process.argv.slice(2); const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; }; const OUT = path.resolve(opt('out', 'Temp/living-ground/out/pan')); fs.mkdirSync(OUT, { recursive: true }); const plant = opt('plant', null);
  const { square } = require('./pan.cjs'); const { terrain } = require('./round-world.cjs'); const T = terrain(), w = T.worldOf(); const lines = []; const say = (t) => { console.log(t); lines.push(t); fs.writeFileSync(path.join(OUT, `stripes${plant ? '-' + plant : ''}.txt`), lines.join('\n')); }; let bad = 0; const claim = (ok, t) => { if (!ok) bad += 1; say(`${ok ? 'ok  ' : 'RED '} ${t}`); };
  // A made-up square of ground over a cube's edge: rain falls short from left to right, hills in the lower half, flat above.
  const n = 640, s = LONG / 26, half = (n * s) / 2; const c = (() => { const V = new Float64Array(3); T.facePoint(0, 1, 0.2, V); return [V[0], V[1], V[2]]; })(); const Q = square(c, half, n);
  const flat = (q) => { const k = q[0] * c[0] + q[1] * c[1] + q[2] * c[2]; const p = q.map((v) => v / k); return [((p[0] * Q.e[0] + p[1] * Q.e[1] + p[2] * Q.e[2]) / half + 1) * n / 2, ((p[0] * Q.n[0] + p[1] * Q.n[1] + p[2] * Q.n[2]) / half + 1) * n / 2]; };
  const hill = (x, y) => 90 * G.fbm(x / 260, y / 260, 5, 1) * smooth(0.45, 0.6, y / n); const grad = (x, y) => [(hill(x + 2, y) - hill(x - 2, y)) / 4 * 2.2, (hill(x, y + 2) - hill(x, y - 2)) / 4 * 2.2];
  const wetOf = (x) => 0.84 - 0.68 * (x / n);
  const P = makeStripes(T, { plant, slopeAt: (q) => { const [x, y] = flat(q); const [gx, gy] = grad(x, y); return [0, 1, 2].map((m) => gx * Q.e[m] + gy * Q.n[m]); }, wetAt: (q) => wetOf(flat(q)[0]) });
  let t0 = process.hrtime.bigint(); const mine = new Float32Array(n * n); for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) mine[y * n + x] = P.at(Q.q(x, y)); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  t0 = process.hrtime.bigint(); const map = (f) => Float32Array.from({ length: n * n }, (_, i) => f(i % n, (i / n) | 0)); const old = C.thirst(n, { wet: map((x) => wetOf(x)), sx: map((x, y) => grad(x, y)[0]), sy: map((x, y) => grad(x, y)[1]), near: 4, far: 11, rounds: 40 }); const msOld = Number(process.hrtime.bigint() - t0) / 1e6;
  say(`time, this machine only: the place's law ${(ms * 1000 / n / n).toFixed(2)} microseconds a sample (a tile of 289: ${(ms * 289 / n / n).toFixed(2)} ms), the rounds ${(msOld * 1000 / n / n).toFixed(2)}`);
  // Do bands lie along the slope? By the pattern's own fall, gathered over a wave.
  const lie = (g) => { let good = 0, all = 0; for (let y = Math.round(n * 0.62); y < n - 30; y += 12) for (let x = 60; x < n - 60; x += 12) { const [gx, gy] = grad(x, y); if (Math.hypot(gx, gy) < 0.45) continue; let xx = 0, yy = 0, xy = 0; for (let b = -14; b <= 14; b += 1) for (let a = -14; a <= 14; a += 1) { const i = (y + b) * n + x + a; const u = g[i + 1] - g[i - 1], v = g[i + n] - g[i - n]; xx += u * u; yy += v * v; xy += u * v; } if (xx + yy < 1e-6) continue; let d = Math.abs(0.5 * Math.atan2(2 * xy, xx - yy) - Math.atan2(gy, gx)) % Math.PI; d = Math.min(d, Math.PI - d); all += 1; if (d < 0.436) good += 1; } return [good, all]; };
  const [g1, a1] = lie(mine), [g0, a0] = lie(old.map((v) => v - 0.5)); claim(g1 / a1 > 0.85, `bands along the slope within 25 degrees: ${(100 * g1 / a1).toFixed(0)}% of ${a1} places (the rounds ${(100 * g0 / a0).toFixed(0)}% of ${a0})`);
  // From left to right on the flat: gaps in green, then neither alone, then spots of green.
  const parts = (g, x0, x1, kind) => { const seen = new Uint8Array(n * n); let k = 0; for (let y = 20; y < n * 0.42; y += 1) for (let x = x0; x < x1; x += 1) { const i = y * n + x; if (seen[i] || g[i] > 0 !== kind) continue; const l = [i]; seen[i] = 1; let rim = false; for (let a = 0; a < l.length; a += 1) { const u = l[a] % n, v = (l[a] / n) | 0; if (u <= x0 || u >= x1 - 1 || v <= 20 || v >= n * 0.42) { rim = true; continue; } for (const j of [l[a] - 1, l[a] + 1, l[a] - n, l[a] + n]) if (!seen[j] && g[j] > 0 === kind) { seen[j] = 1; l.push(j); } } if (!rim && l.length > 20) k += 1; } return k; };
  const tell = []; for (let k = 0; k < 5; k += 1) { const x0 = Math.round(n * (0.1 + 0.16 * k)), x1 = x0 + Math.round(n * 0.16); let green = 0; for (let y = 20; y < n * 0.42; y += 1) for (let x = x0; x < x1; x += 1) green += mine[y * n + x] > 0 ? 1 : 0; tell.push({ green: green / ((x1 - x0) * (n * 0.42 - 20)), gaps: parts(mine, x0, x1, false), spots: parts(mine, x0, x1, true) }); }
  claim(tell.every((v, k) => k === 0 || v.green < tell[k - 1].green) && tell[0].gaps > 2 * tell[0].spots && tell[4].spots > 2 * tell[4].gaps, `as rain falls short: ${tell.map((v) => `${(100 * v.green).toFixed(0)}% green, ${v.gaps} gaps, ${v.spots} spots`).join(' | ')}`);
  // (Between two trains of waves that cancel out the pattern turns fast anywhere: so the walk over the edge is held beside one in open ground.)
  const walk = (mid) => { let top = 0, jump = 0; for (let y = 8; y < n; y += 9) { let was = null; for (let x = mid - 30; x < mid + 30; x += 0.05) { const v = P.at(Q.q(x, y)); if (was !== null) { const d = Math.abs(v - was); if (d > top) top = d; if (d > 0.12) jump += 1; } was = v; } } return [jump, top]; }; const [j1, m1] = walk(n / 2), [j0, m0] = walk(n / 2 - 70); claim(j1 <= j0 + 1 && m1 < 0.2, `walked over the cube's edge the pattern jumps no more than in open ground: ${j1} jumps, the most ${m1.toFixed(3)}; open ground ${j0}, ${m0.toFixed(3)}`);
  const crumbs = (g) => { const seen = new Uint8Array(n * n); let few = 0; for (let i = 0; i < n * n; i += 1) { if (seen[i]) continue; const kind = g[i] > 0; const l = [i]; seen[i] = 1; for (let a = 0; a < l.length; a += 1) { const u = l[a] % n; for (const j of [u > 0 ? l[a] - 1 : -1, u < n - 1 ? l[a] + 1 : -1, l[a] - n, l[a] + n]) if (j >= 0 && j < n * n && !seen[j] && g[j] > 0 === kind) { seen[j] = 1; l.push(j); } } if (l.length < 40) few += l.length; } return (100 * few) / (n * n); }; say(`in patches under a sixteenth of a wave's square: ${crumbs(mine).toFixed(2)}% (the rounds ${crumbs(old.map((v) => v - 0.5)).toFixed(2)}%)`);
  if (!plant) {
    const sharp = require('sharp'); const px = Buffer.alloc((2 * n + 8) * n * 3); for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { px.set(old[y * n + x] > 0.5 ? [58, 96, 62] : [208, 176, 128], (y * (2 * n + 8) + x) * 3); px.set(mine[y * n + x] > 0 ? [58, 96, 62] : [208, 176, 128], (y * (2 * n + 8) + n + 8 + x) * 3); } await sharp(px, { raw: { width: 2 * n + 8, height: n, channels: 3 } }).png().toFile(path.join(OUT, 'stripes.png'));
  }
  say(bad === 0 ? 'ALL HOLD' : `${bad} RED`); process.exit(plant ? (bad > 0 ? 0 : 1) : bad > 0 ? 1 : 0);
})();
