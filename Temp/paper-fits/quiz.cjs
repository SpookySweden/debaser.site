// THE BLIND VIEWER: a picture with pairs of marked points, and the truth beside it. Whoever answers sees only the picture.
//   HIGHER  two places about as far off: which stands higher?   NEARER  two places in nearly the same row: which is nearer?   STEEP  two places: at which is the ground steeper?
// The same points are asked of every way of drawing the same ground, so only the drawing differs.
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp');
function quiz({ D, P, kind, W, H, seed }) {
  let s = seed; const roll = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; const high = (i) => Math.hypot(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) - 1; const ok = (i) => D[i] < 1e8 && !Number.isNaN(P[i * 3]) && kind[i] < 9;
  // (A place counts only where the ground about it is one ground: no point on an edge.)
  const calm = (i) => { for (let b = -3; b <= 3; b += 1) for (let a = -3; a <= 3; a += 1) { const j = i + b * W + a; if (!ok(j) || Math.abs(D[j] / D[i] - 1) > 0.12) return false; } return true; };
  const lean = (i) => { const u = [0, 1, 2].map((k) => P[(i + 3) * 3 + k] - P[(i - 3) * 3 + k]), v = [0, 1, 2].map((k) => P[(i + 3 * W) * 3 + k] - P[(i - 3 * W) * 3 + k]); const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n), r = Math.hypot(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); return Math.acos(Math.min(1, Math.abs(n[0] * P[i * 3] + n[1] * P[i * 3 + 1] + n[2] * P[i * 3 + 2]) / l / r)); };
  const pts = []; while (pts.length < 900) { const x = 12 + Math.floor(roll() * (W - 24)), y = 70 + Math.floor(roll() * (H - 82)), i = y * W + x; if (ok(i) && calm(i)) pts.push(i); }
  const out = []; const used = []; const free = (i) => used.every((u) => Math.hypot((u % W) - (i % W), ((u / W) | 0) - ((i / W) | 0)) > 20);
  const take = (name, want, good) => { let n = 0; for (let t = 0; t < 60000 && n < want; t += 1) { const a = pts[Math.floor(roll() * pts.length)], b = pts[Math.floor(roll() * pts.length)]; const dx = Math.abs((a % W) - (b % W)); if (a === b || dx < 26 || dx > 190 || !free(a) || !free(b)) continue; const r = good(a, b); if (r === 0) continue; used.push(a, b); out.push({ ask: name, a, b, truth: r > 0 ? 'first' : 'second' }); n += 1; } };
  take('HIGHER', 5, (a, b) => { const far = Math.max(D[a], D[b]) / Math.min(D[a], D[b]); const h = high(a) - high(b); return far < 1.3 && Math.abs(h) > 0.0011 ? h : 0; });
  take('NEARER', 4, (a, b) => { const row = Math.abs(((a / W) | 0) - ((b / W) | 0)); const r = D[b] / D[a]; return row < 8 && (r > 1.25 || r < 0.8) ? Math.log(r) : 0; });
  take('STEEPER', 5, (a, b) => { const p = lean(a), q = lean(b); return Math.max(p, q) > 0.42 && Math.min(p, q) < 0.14 ? p - q : 0; });
  return out;
}
async function draw(img, q, W, H, file, rgb) {
  const Z = 4; let text = ''; q.forEach((one, n) => { [one.a, one.b].forEach((i, k) => { const x = ((i % W) + 0.5) * Z, y = (((i / W) | 0) + 0.5) * Z; text += '<circle cx="' + x + '" cy="' + y + '" r="9" fill="#fff" stroke="#000" stroke-width="4"/><text x="' + (x + 14) + '" y="' + (y - 10) + '" font-family="DejaVu Sans, Arial" font-size="30" font-weight="bold" fill="#fff" stroke="#000" stroke-width="7" paint-order="stroke">' + (n + 1) + (k === 0 ? 'a' : 'b') + '</text>'; }); });
  const o = Uint32Array.from(img); for (let i = 0; i < o.length; i += 1) if (o[i] === 0) o[i] = 0xff000000;
  await sharp(rgb(o, W, H, Z), { raw: { width: W * Z, height: H * Z, channels: 3 } }).composite([{ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="' + W * Z + '" height="' + H * Z + '">' + text + '</svg>'), top: 0, left: 0 }]).png().toFile(file);
}
module.exports = { quiz, draw };
void fs; void path;
