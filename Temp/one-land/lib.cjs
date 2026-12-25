// What passes.cjs kept, read again: every cell's place on the ball, its ink, its level. And the test: two heights laid over one another.
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), R = 6371000, SIDE = 136, EDGE = 4, CORE = 128, N2 = SIDE * SIDE;
const FACES = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const NAMES = ['GRASS', 'STRAW', 'MOSS', 'MARSH', 'BROAD', 'NEEDLE', 'CRUST', 'SOIL', 'ROCK', 'SAND', 'SNOW', 'ICE', 'SALT', 'FRESH', 'SHALLOWS', 'SEA', 'DEEP', 'GRAVEL', 'SCREE', 'HEATH', 'SEDGE', 'REED'];
function open(dir) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, 'eyes.json'))), raw = (n, k) => zlib.gunzipSync(fs.readFileSync(path.join(dir, `${n}-${String(k).padStart(2, '0')}.raw.gz`)));
  const frames = j.eyes.map((e, k) => {
    const { w, h } = e, far = raw('far', k), ink = raw('ink', k), told = raw('told', k), n = w * h, U = new Float64Array(n * 3), H = new Float32Array(n), D = new Float64Array(n);
    for (let c = 0; c < n; c += 1) { const code = far[c * 3] * 65536 + far[c * 3 + 1] * 256 + far[c * 3 + 2]; if (code === 0) { D[c] = 0; continue; } const d = 0.25 * 2 ** ((code / 16777215) * 28), a = ((c % w) + 0.5 - w / 2) * e.cell, b = (((c / w) | 0) + 0.5 - h / 2) * e.cell, l = Math.sqrt(1 + a * a + b * b); D[c] = d; const p = [0, 1, 2].map((i) => e.at[i] + (d * (e.ahead[i] + a * e.right[i] + b * e.down[i])) / l), m = Math.hypot(...p); for (let i = 0; i < 3; i += 1) U[c * 3 + i] = p[i] / m; H[c] = (m - R) / e.tall; }
    return { k, e, w, h, up: j.up[k], U, H, D, ink, told, level: (c) => told[c * 3] >> 4, own: (c) => (told[c * 3] & 15) / 15 };
  });
  return { ...j, frames, dir };
}
/** Where a place (unit way, true height) stands in a picture: cell and distance; null behind or outside. */
function put(f, u, h, slack = 0) { const r = R + h * f.e.tall, v = [0, 1, 2].map((i) => u[i] * r - f.e.at[i]), z = dot(v, f.e.ahead); if (z <= 0) return null; const x = dot(v, f.e.right) / z / f.e.cell + f.w / 2, y = dot(v, f.e.down) / z / f.e.cell + f.h / 2; if (x < -slack || y < -slack || x >= f.w + slack || y >= f.h + slack) return null; return { x, y, d: Math.hypot(...v) }; }
const faceOf = (u) => { let f = 0, top = -1; FACES.forEach((F, k) => { const d = dot(u, F.slice(0, 3)); if (d > top) { top = d; f = k; } }); const F = FACES[f]; return [f, dot(u, F.slice(3, 6)) / top, dot(u, F.slice(6, 9)) / top]; };
/** What a level's own square says of a place. */
function asker(dir) {
  const had = new Map(), square = (n) => { if (had.has(n)) return had.get(n); const p = path.join(dir, 'squares', `${n.replaceAll('/', '-')}.bin`); let s = null; if (fs.existsSync(p)) { const b = fs.readFileSync(p), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); s = { h: new Float32Array(a, 0, N2), kind: new Uint8Array(a, N2 * 4, N2), wet: new Uint8Array(a, N2 * 5, N2), cover: new Uint8Array(a, N2 * 6, N2), lines: new Float32Array(a, N2 * 7 + ((4 - ((N2 * 3) % 4)) % 4)) }; } had.set(n, s); return s; };
  return (u, l) => { const [f, a, b] = faceOf(u), t = 4 ** l, x = ((a + 1) / 2) * t, y = ((b + 1) / 2) * t, i = Math.floor(x), j = Math.floor(y), S = square(`${l}/${f}/${i}/${j}`); if (!S) return null; const p = (x - i) * CORE, q = (y - j) * CORE, k = (Math.round(q) + EDGE) * SIDE + Math.round(p) + EDGE, step = ((2 / t) * R) / CORE;
    const kind = S.kind[k], cover = S.cover[k] & 127, slope = Math.hypot(S.h[k + 1] - S.h[k - 1], S.h[k + SIDE] - S.h[k - SIDE]) / (2 * step); let river = null; for (let c = 0; c < S.lines.length; c += 6) { const L = S.lines, dx = L[c + 2] - L[c], dy = L[c + 3] - L[c + 1], m = Math.max(1e-6, dx * dx + dy * dy), s = Math.min(1, Math.max(0, ((p - L[c]) * dx + (q - L[c + 1]) * dy) / m)), d = Math.hypot(p - L[c] - s * dx, q - L[c + 1] - s * dy) * step; const drawn = Math.sqrt(L[c + 5]) / step >= 8; if (drawn && (river === null || d < river.off)) river = { off: d, half: L[c + 4], water: L[c + 5] }; }
    return { kind: NAMES[kind], cover, needle: S.cover[k] >= 128, h: S.h[k], slope, step, river, wet: S.wet[k] / 255 }; };
}
const FAMILY = { water: [[34, 70, 136], [58, 118, 178], [112, 174, 208], [22, 42, 92]] };
module.exports = { open, put, asker, faceOf, FACES, NAMES, R, FAMILY, dot };
