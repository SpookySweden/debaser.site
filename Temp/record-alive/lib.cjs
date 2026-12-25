const X = require('../metre/lib.cjs'), path = require('node:path'), fs = require('node:fs'), B = require('./below.cjs');
/** ABOVE_PLANT='grown/record-above.ts=/tmp/x.ts': a file read in another's place, for the check's planted faults (put in in memory; what it imports is still the real folder's). */
function planted() { const p = process.env.ABOVE_PLANT; if (!p) return X.open(); const loader = require('../terrain-bake2/loader.cjs'), make = loader.makeLoader, [file, by] = p.split('='); loader.makeLoader = (o) => make({ ...o, [path.join(loader.TERRAIN, file)]: by }); try { return X.open(); } finally { loader.makeLoader = make; } }
let L = null; const open = () => (L ??= planted()), get = (n) => open().get(path.join(L.bench.TERRAIN, 'grown', `${n}.ts`));
const floats = (f) => { const b = fs.readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const sums = (name) => [0, 1, 2, 3, 4, 5].map((f) => floats(path.join(B.dirOf(name), `ball-${f}.sum`)));
const lows = (name) => fs.readFileSync(path.join(B.dirOf(name), 'low.bin'));
/** Where (f, sx, sy) of level 1's whole face begins in low.bin; its sixteen are rows of 128 samples. */
const atLow = (f, sx, sy) => (f * 256 + (sy >> 5) * 16 + (sx >> 5)) * B.PIECE + ((sy & 31) * 4 * 128 + (sx & 31) * 4) * B.SIX;
/** Below's own land and sea, as its heights make it: level 1 as most of its sixteen are, level 0 as most of those; and level 1's mean heights. */
function shore(name) { const low = lows(name); return [0, 1, 2, 3, 4, 5].map((f) => { const one = new Uint8Array(512 * 512), h = new Float32Array(512 * 512), nought = new Uint8Array(128 * 128); for (let y = 0; y < 512; y += 1) for (let x = 0; x < 512; x += 1) { const at = atLow(f, x, y); let land = 0, sum = 0; for (let v = 0; v < 4; v += 1) for (let u = 0; u < 4; u += 1) { const z = low.readInt16LE(at + (v * 128 + u) * B.SIX); sum += z; if (z > 0) land += 1; } one[y * 512 + x] = land > 8 || (land === 8 && sum > 0) ? 1 : 0; h[y * 512 + x] = land > 8 ? Math.max(2, sum / 16) : land < 8 ? Math.min(-2, sum / 16) : sum / 16; }
    for (let y = 0; y < 128; y += 1) for (let x = 0; x < 128; x += 1) { let n = 0, m = 0, sum = 0; for (let v = -2; v < 2; v += 1) for (let u = -2; u < 2; u += 1) { const a = x * 4 + u, b = y * 4 + v; if (a < 0 || b < 0) continue; m += 1; n += one[b * 512 + a]; sum += h[b * 512 + a]; } nought[y * 128 + x] = n * 2 > m || (n * 2 === m && sum > 0) ? 1 : 0; } return { one, nought, h }; }); }
/** The parts and the water of a square of level 0 or 1 by the sums from below, as Temp/land-record/record.cjs `tellBall` puts them together (its land and sea by `shore`, so that no level 1 height need be grown). */
function below(name) {
  const S = get('shares'), T = sums(name), coast = shore(name), ball = open().ball, face = L.TL.facePoint, { WIDE, REACH, K, MANY, LAND_KINDS: Q } = S, P = new Float64Array(3);
  const parts = (l, f, i, j) => { const e = l === 0 ? 4 : 1, n = l === 0 ? 128 : 512, out = new Float32Array(WIDE * WIDE * Q), water = new Uint8Array(WIDE * WIDE), one = new Float64Array(MANY); for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) { const k = y * WIDE + x; one.fill(0);
    for (let v = 0; v < e; v += 1) for (let u = 0; u < e; u += 1) { let g = f, X = (i * 128 + x - REACH) * e + u - (e >> 1), Y = (j * 128 + y - REACH) * e + v - (e >> 1); if (X < 0 || Y < 0 || X >= 512 || Y >= 512) { face(f, X / 256 - 1, Y / 256 - 1, P); g = ball.faceIn(ball.pieceAt(0, ...P)); ball.onFace(g, ...P); X = Math.min(511, Math.max(0, Math.round((ball.ON[0] + 1) * 256))); Y = Math.min(511, Math.max(0, Math.round((ball.ON[1] + 1) * 256))); } const o = (Y * 512 + X) * MANY; for (let q = 0; q < MANY; q += 1) one[q] += T[g][o + q]; }
    const X = i * 128 + x - REACH, Y = j * 128 + y - REACH, sea = X >= 0 && Y >= 0 && X < n && Y < n ? !(l === 0 ? coast[f].nought : coast[f].one)[Y * n + X] : one[K.SEA] > 8 * e * e; let all = 0; for (let q = 0; q < Q; q += 1) all += one[q]; if (sea) water[k] = K.SEA; else if (all > 0) for (let q = 0; q < Q; q += 1) out[k * Q + q] = one[q] / all; } return { parts: out, water }; };
  const had = new Map(); const shares = (l, f, i, j) => { const key = `${l}/${f}/${i}/${j}`; if (!had.has(key)) { const c = parts(l, f, i, j); had.set(key, l === 0 ? S.first(c.parts, c.water) : S.deal(shares(0, f, 0, 0), i * 32, j * 32, S.leadsOfParts(c.parts), c.water, undefined, S.ALL_OUTRIGHT)); } return had.get(key); };
  return { parts, shares, coast };
}
/** How much ground a sample is, against one in a face's middle. */
const wide = (a, b) => (1 + a * a + b * b) ** -1.5;
module.exports = { X, B, open, get, sums, below, lows, atLow, shore, wide };
