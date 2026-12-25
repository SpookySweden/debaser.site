// The land out of kept squares, read by a unit way and a wanted fineness: height between two levels, what lies there as a KIND (never a colour), rivers as lines. Plain and quick; no card.
const fs = require('node:fs'), path = require('node:path'); const R = 6371000, SIDE = 136, EDGE = 4, CORE = 128, N2 = SIDE * SIDE, SIZE0 = (2 * R) / CORE;
const FACES = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0]];
const OUT = { f: 0, a: 0, b: 0 };
function face(x, y, z) { const X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z); let f, a, b; if (X >= Y && X >= Z) { f = x > 0 ? 0 : 1; a = (x > 0 ? -z : z) / X; b = y / X; } else if (Y >= Z) { f = y > 0 ? 2 : 3; a = x / Y; b = (y > 0 ? -z : z) / Y; } else { f = z > 0 ? 4 : 5; a = (z > 0 ? x : -x) / Z; b = y / Z; } OUT.f = f; OUT.a = (a + 1) / 2; OUT.b = (b + 1) / 2; }
function open(dir, { most = 7, only = null } = {}) {
  const maps = Array.from({ length: most + 1 }, () => new Map()), lastK = new Float64Array(most + 1).fill(-1), lastS = new Array(most + 1).fill(null);
  for (const n of fs.readdirSync(dir)) { const m = /^(\d+)-(\d)-(\d+)-(\d+)\.bin$/.exec(n); if (!m) continue; const [l, f, i, j] = m.slice(1).map(Number); if (l > most || (only && !only(l))) continue; maps[l].set((f * 4 ** l + j) * 4 ** l + i, path.join(dir, n)); }
  const loadOne = (l, k, v) => { const b = fs.readFileSync(v), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), at = N2 * 7 + ((4 - ((N2 * 3) % 4)) % 4), lines = new Float32Array(a, at), step = SIZE0 / 4 ** l; const S = { h: new Float32Array(a, 0, N2), kind: new Uint8Array(a, N2 * 4, N2), wet: new Uint8Array(a, N2 * 5, N2), cover: new Uint8Array(a, N2 * 6, N2), lines, step, l };
    // (Rivers by eights of the square, so that a look asks only those near it.)
    S.near = Array.from({ length: 256 }, () => []); for (let c = 0; c < lines.length; c += 6) { const r = 4, x0 = Math.min(lines[c], lines[c + 2]) - r, x1 = Math.max(lines[c], lines[c + 2]) + r, y0 = Math.min(lines[c + 1], lines[c + 3]) - r, y1 = Math.max(lines[c + 1], lines[c + 3]) + r; for (let y = Math.max(0, Math.floor(y0 / 8)); y <= Math.min(15, Math.floor(y1 / 8)); y += 1) for (let x = Math.max(0, Math.floor(x0 / 8)); x <= Math.min(15, Math.floor(x1 / 8)); x += 1) S.near[y * 16 + x].push(c); } maps[l].set(k, S); return S; };
  /** The square a face place lies in at a level, or null. Leaves the place in samples in Q. */
  const Q = { x: 0, y: 0, l: 0 };
  function square(l) { const t = 4 ** l, x = Math.min(t - 1e-9, Math.max(0, OUT.a * t)), y = Math.min(t - 1e-9, Math.max(0, OUT.b * t)), i = Math.floor(x), j = Math.floor(y), k = (OUT.f * t + j) * t + i; Q.x = (x - i) * CORE; Q.y = (y - j) * CORE; Q.l = l; if (lastK[l] === k) return lastS[l]; let S = maps[l].get(k) ?? null; if (typeof S === 'string') S = loadOne(l, k, S); lastK[l] = k; lastS[l] = S; return S; }
  /** The finest square there is at a level or above it. */
  const best = (l) => { for (let m = Math.min(most, l); m >= 0; m -= 1) { const S = square(m); if (S !== null) return S; } return null; };
  const bil = (S) => { const x = Q.x + EDGE, y = Q.y + EDGE, c = x | 0, r = y | 0, u = x - c, v = y - r, k = r * SIDE + c, h = S.h; return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + SIDE] * (1 - u) + h[k + SIDE + 1] * u) * v; };
  /** Height, metres, of a unit way; `want`: metres a sample should have at the most. */
  function height(x, y, z, want) { face(x, y, z); const L = Math.min(most, Math.max(0, Math.log2(SIZE0 / want) / 2)), l = Math.floor(L), t = L - l; let S = best(l); if (S === null) return 0; const h0 = bil(S); if (t < 0.02 || l >= most) return h0; const T = square(l + 1); if (T === null) return h0; const w = t * t * (3 - 2 * t); return h0 + (bil(T) - h0) * w; }
  return { height, face: (x, y, z) => { face(x, y, z); return OUT; }, square, best, Q, maps, bil };
}
module.exports = { open, R, SIDE, EDGE, CORE, FACES, SIZE0, face, OUT };
