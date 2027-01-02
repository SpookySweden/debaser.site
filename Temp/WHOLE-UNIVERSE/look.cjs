/* THE WHOLE, a first look: the run of `make.cjs` seen from outside. Every cloth piece between eight dots gives points by how large it has become; light by thickness, ink by thickness and heat.
   node Temp/WHOLE-UNIVERSE/look.cjs --in dir --n 674 --k 5 --out dir [--w 600 --h 323] [--only name,name] */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const dir = opt('in', path.join(__dirname, 'out')), n = opt('n', '674'), k = +opt('k', 5), W = +opt('w', 600), H = +opt('h', 323), out = opt('out', path.join(dir, 'look')), by = +opt('by', 3);
const meta = JSON.parse(fs.readFileSync(path.join(dir, `${n}.json`), 'utf8')), L = meta.p, P = L ** 3, D = meta.side / L;
const own = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), sheet = new Int16Array(own(fs.readFileSync(path.join(dir, `${n}-${k}.sheet`)))), heat = new Float32Array(own(fs.readFileSync(path.join(dir, `${n}-${k}.hot`))));
const t0 = performance.now(), say = (...a) => console.log(((performance.now() - t0) / 1000).toFixed(1), ...a);
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
fs.mkdirSync(out, { recursive: true });
// Where each dot stands, counted from the box's middle (the map's own), not folded: the piece of cloth between two dots is never torn.
const at = new Float32Array(P * 3); for (let z = 0, i = 0; z < L; z++) for (let y = 0; y < L; y++) for (let x = 0; x < L; x++, i++) { at[i * 3] = (x + 0.25) * D - 1 + sheet[i * 3] / 65536; at[i * 3 + 1] = (y + 0.25) * D - 1 + sheet[i * 3 + 1] / 65536; at[i * 3 + 2] = (z + 0.25) * D - 1 + sheet[i * 3 + 2] / 65536; }
// The points of the cloth. A lattice piece at the box's far side hangs by the first row again, a whole box on.
let seed = 7; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const MOST = +opt('points', 9e6), pts = new Float32Array(MOST * 3), much = new Float32Array(MOST), hot = new Float32Array(MOST), rim = new Float32Array(MOST); let m = 0;
const STROKE = +opt('stroke', 0.008), corner = new Float64Array(24);
/** The body's edge goes by where matter began: a ball, uneven by slow waves, so threads thin out and nothing is cut. */
const edgeOf = (x, y, z) => { const r = Math.hypot(x, y, z), wob = 0.07 * (Math.sin(5.1 * x + 1.3) * Math.sin(4.3 * y + 0.4) + Math.sin(4.7 * z + 2.1) * Math.sin(5.6 * x + 0.9)); return 1 - ease((r + wob - 0.72) / 0.26); };
for (let z = 0; z < L; z++) for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
  const e = edgeOf((x + 0.5) * D - 1, (y + 0.5) * D - 1, (z + 0.5) * D - 1); if (e <= 0) continue;
  let long = 0, h = 0;
  for (let c = 0; c < 8; c++) { const X = x + (c & 1), Y = y + ((c >> 1) & 1), Z = z + (c >> 2), i = ((Z % L) * L + (Y % L)) * L + (X % L); corner[c * 3] = at[i * 3] + (X === L ? 2 : 0); corner[c * 3 + 1] = at[i * 3 + 1] + (Y === L ? 2 : 0); corner[c * 3 + 2] = at[i * 3 + 2] + (Z === L ? 2 : 0); h += heat[i] / 8; }
  for (const c of [1, 2, 4, 7]) long = Math.max(long, Math.hypot(corner[c * 3] - corner[0], corner[c * 3 + 1] - corner[1], corner[c * 3 + 2] - corner[2]));
  const q = Math.max(1, Math.min(12, Math.round((long / STROKE) ** 1.3)));
  for (let s = 0; s < q && m < MOST; s++) { const u = rnd(), v = rnd(), w = rnd(); for (let a = 0; a < 3; a++) { const A = corner[a] * (1 - u) + corner[3 + a] * u, B = corner[6 + a] * (1 - u) + corner[9 + a] * u, C = corner[12 + a] * (1 - u) + corner[15 + a] * u, E = corner[18 + a] * (1 - u) + corner[21 + a] * u; pts[m * 3 + a] = (A * (1 - v) + B * v) * (1 - w) + (C * (1 - v) + E * v) * w; } much[m] = e / q; rim[m] = e; hot[m++] = h; }
}
say('points', m);
// How thick matter lies about each, in squares of a 128th of a map, run together over a step.
const G = 256, mesh = new Float32Array(G ** 3), cellOf = (v) => ((Math.floor((v + 1) * G / 2) % G) + G) % G, where = new Int32Array(m);
for (let i = 0; i < m; i++) { const c = (cellOf(pts[i * 3 + 2]) * G + cellOf(pts[i * 3 + 1])) * G + cellOf(pts[i * 3]); where[i] = c; mesh[c] += (much[i] / Math.max(0.05, rim[i])) * 8; }
let thick = mesh; for (const s of [1, G, G * G]) { const a = new Float32Array(G ** 3); for (let i = 0; i < a.length; i++) a[i] = 0.25 * (thick[i - s] ?? 0) + 0.5 * thick[i] + 0.25 * (thick[i + s] ?? 0); thick = a; }
const rho = new Float32Array(m); for (let i = 0; i < m; i++) rho[i] = thick[where[i]];
const some = Float32Array.from({ length: 40000 }, (_, i) => rho[Math.floor((i * m) / 40000)]).sort(); say('thickness where matter is, in 100: 10', some[4000].toFixed(1), '50', some[20000].toFixed(1), '90', some[36000].toFixed(1), '99', some[39600].toFixed(1));
const hs = Float32Array.from({ length: 40000 }, (_, i) => hot[Math.floor((i * m) / 40000)]).sort(), HOT = [hs[16000], hs[39800]]; say('heat', HOT.map((v) => v.toPrecision(3)).join(' '));

const SCALE = [[88, 65, 168], [136, 69, 169], [191, 76, 161], [232, 86, 136], [255, 128, 110], [255, 240, 0], [250, 248, 242]], GROUND = [3, 7, 5], BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const along = (t) => { const v = clamp(t) * 6, i = Math.min(5, Math.floor(v)), f = v - i; return [0, 1, 2].map((c) => SCALE[i][c] + (SCALE[i + 1][c] - SCALE[i][c]) * f); };
const blur = (a, r, times) => { let now = a; for (let t = 0; t < times; t++) for (const [s, len, lines, jump] of [[1, W, H, W], [W, H, W, 1]]) { const b = new Float32Array(now.length); for (let l = 0; l < lines; l++) { let sum = 0; const o = l * jump; for (let i = -r; i < len; i++) { if (i + r < len) sum += now[o + (i + r) * s]; if (i - r - 1 >= 0) sum -= now[o + (i - r - 1) * s]; if (i >= 0) b[o + i * s] = sum / (2 * r + 1); } } now = b; } return now; };
/** One picture. `size`: map widths down the window. `power`: how steeply light goes by thickness. `slabs`: the depth in so many, each standing before the next. */
function paint({ turn = 0.35, tip = 0.21, size = 2.0, power = 0.45, slabs = 5, cover = 0.5, back = 0.45, thin = -1.2, top = 7.2, curve = 1.5, floor = 0.05, warmth = 0.22, hairs = 0.3, glow = 0.7, lens = 2.6, share = 1 }) {
  const cells = W * H, S = Array.from({ length: slabs }, () => new Float32Array(cells)), T = Array.from({ length: slabs }, () => new Float32Array(cells)), far = lens * size, ct = Math.cos(turn), st = Math.sin(turn), cp = Math.cos(tip), sp = Math.sin(tip), per = (H / size) * far, unit = (size / H) ** 2 * 64 * 64;
  const t1 = performance.now(), upto = Math.floor(m * share);
  for (let i = 0; i < upto; i++) { const x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2], X = x * ct + z * st, Z0 = z * ct - x * st, Y = y * cp - Z0 * sp, Z = Z0 * cp + y * sp, d = far + Z; if (d < 0.05) continue; const g = per / d, cx = Math.floor(W / 2 + X * g), cy = Math.floor(H / 2 + Y * g); if (cx < 0 || cy < 0 || cx >= W || cy >= H) continue;
    const s = Math.max(0, Math.min(slabs - 1, Math.floor(((Z + 1) / 2) * slabs))), l = (much[i] * Math.min(40, rho[i]) ** power) / share, c = cy * W + cx; S[s][c] += l; T[s][c] += l * clamp(Math.log(hot[i] / HOT[0] + 1e-9) / Math.log(HOT[1] / HOT[0])); }
  const ms = performance.now() - t1; void unit;
  const red = new Float32Array(cells), green = new Float32Array(cells), blue = new Float32Array(cells), left = new Float32Array(cells).fill(1);
  for (let s = 0; s < slabs; s++) { const a = S[s], near = 1 - (1 - back) * (s / Math.max(1, slabs - 1)), about = blur(a, 2, 3), warm = glow > 0 ? blur(T[s], 4, 2) : null;
    for (let i = 0; i < cells; i++) { const v = a[i], g = glow > 0 ? clamp(Math.log2(1 + 1.2 * warm[i]) / 6) : 0; if (v <= 0 && g <= 0) continue; const lg = Math.log2(v * slabs + 0.02), t = clamp((lg - thin) / (top - thin)), fine = clamp((lg - Math.log2(about[i] * slabs + 0.02)) / 3.2), h = v > 0 ? T[s][i] / v : 0;
      const ink = along(warmth * h + 0.9 * t ** curve - (1 - near) * 0.18), part = Math.min(1, floor * (v > 0 ? 1 : 0) + 1.02 * t ** 1.6 + hairs * fine * (1 - t) * (t > 0 ? 1 : 0)) * near, skirt = glow * g ** 1.7 * (1 - 0.7 * part) * near, all = 1 - (1 - part) * (1 - skirt), m2 = skirt / (skirt + part + 1e-9), w = left[i];
      red[i] += w * all * (ink[0] + ((232 * 0.5 + 150 * 0.5) - ink[0]) * m2); green[i] += w * all * (ink[1] + (88 - ink[1]) * m2); blue[i] += w * all * (ink[2] + (120 - ink[2]) * m2); left[i] *= 1 - cover * all; } }
  const px = Buffer.alloc(cells * 3);
  for (let i = 0; i < cells; i++) { const b = BAYER[((Math.floor(i / W) & 3) << 2) | (i % W & 3)], v = [red[i], green[i], blue[i]], most = Math.max(...v, 1e-6), all = Math.min(1, most / 255), step = Math.min(1, Math.floor(all * 20 + b) / 20), f = (step * 255) / most; for (let c = 0; c < 3; c++) px[i * 3 + c] = Math.min(255, Math.round(GROUND[c] * (1 - step) + v[c] * f)); }
  return { px, ms };
}
function png(file, px) { const w = W * by, h = H * by, raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (Math.floor(y / by) * W + Math.floor(x / by)) * 3; px.copy(raw, y * (w * 3 + 1) + 1 + x * 3, i, i + 3); }
  const crcT = Array.from({ length: 256 }, (_, v) => { for (let b = 0; b < 8; b++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1; return v >>> 0; }), crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }, part = (t, d) => { const b = Buffer.concat([Buffer.from(t, 'latin1'), d]), o = Buffer.alloc(8 + b.length); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), 4 + b.length); return o; }, head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', zlib.deflateSync(raw)), part('IEND', Buffer.alloc(0))])); }
const LOOKS = { first: {}, plain: { slabs: 1, cover: 0 }, steep: { power: 0.8, top: 9 }, calm: { power: 0.6, top: 8.2, thin: 0, glow: 0.45 }, near: { size: 1.1, turn: 0.1, tip: 0.05 }, side: { turn: 1.57, tip: 0 }, tenth: { share: 0.15 } };
const only = opt('only', '') ? opt('only').split(',') : Object.keys(LOOKS);
for (const name of only) { const { px, ms } = paint(LOOKS[name]); png(path.join(out, `${n}-${k}-${name}.png`), px); say(name, 'points laid in', ms.toFixed(0), 'ms'); }
