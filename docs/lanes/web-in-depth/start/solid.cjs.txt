/*
 * THE WHOLE, a bench: the fabric as a block, from THE BLOCK's own ripples (`block-fields.ts`, whose cut at depth 0 is the map's), let gather
 * by its own weight in all three ways. Seen thin, thick, turned, and from a place inside it.
 *   node Temp/WHOLE/solid.cjs <out folder> [--n 456] [--minute 27] [--dots 256] [--steps 26] [--gain 0.3] [--fine 1.2] [--stick 3] [--w 600]
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const B = require('./fabric.cjs');
const { lib, random } = require('../THE-VIEW/load.cjs');
const BF = lib('cyclical/block-fields.ts');
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const out = process.argv[2], n = Number(opt('n', 456)), f = Number(opt('minute', 27)) / 60, NX = Number(opt('dots', 256)), NY = NX / 2, NZ = NX / 2, N = NX * NY * NZ, w = Number(opt('w', 600));
const stick = Number(opt('stick', 3)), gain = Number(opt('gain', 0.3)), steps = Number(opt('steps', 26)), fine = Number(opt('fine', 1.2)), top = gain * B.C.growthAt(f), first = Math.min(0.03, top / 3);
fs.mkdirSync(out, { recursive: true });
const t0 = Date.now(), say = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s  ${s}`);
const cycle = B.R.makeCycle(0, n), F = BF.makeFields(cycle);
say('the block\'s ripples made');
const K = (i, m, span) => (2 * Math.PI * (i < m / 2 ? i : i - m)) / span, KX = Array.from({ length: NX }, (_, i) => K(i, NX, 1)), KY = Array.from({ length: NY }, (_, i) => K(i, NY, 0.5)), KZ = Array.from({ length: NZ }, (_, i) => K(i, NZ, 0.5));
function pull3(re, im, keep) {
  const a = new Float64Array(N), b = new Float64Array(N), c = new Float64Array(N), d = new Float64Array(N);
  for (let z = 0, i = 0; z < NZ; z += 1) for (let y = 0; y < NY; y += 1) for (let x = 0; x < NX; x += 1, i += 1) {
    if (i === 0 || x === NX / 2 || y === NY / 2 || z === NZ / 2) continue;
    const kx = KX[x], ky = KY[y], kz = KZ[z], k2 = kx * kx + ky * ky + kz * kz, q = keep(k2) / k2, p = re[i] * q, r = im[i] * q;
    a[i] = -kx * r - ky * p; b[i] = kx * p - ky * r; c[i] = -kz * r; d[i] = kz * p;
  }
  BF.fft3(a, b, NX, NY, NZ, true); BF.fft3(c, d, NX, NY, NZ, true);
  return [a, b, c];
}
const P = [new Float32Array(N), new Float32Array(N), new Float32Array(N)], V = [new Float32Array(N), new Float32Array(N), new Float32Array(N)], hot = new Float32Array(N), span = [1, 0.5, 0.5], dim = [NX, NY, NZ];
{ // Finer ripples than the block holds (it is made calm on purpose), of the same slope as the flat bench's.
  const re = new Float64Array(N), im = new Float64Array(N), r = random(B.R.hash(B.R.CYCLICAL_SEED, 43, n));
  for (let i = 0; i < N; i += 1) re[i] = Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(2 * Math.PI * r());
  BF.fft3(re, im, NX, NY, NZ, false);
  let sum = 0; const g = new Float64Array(N);
  for (let z = 0, i = 0; z < NZ; z += 1) for (let y = 0; y < NY; y += 1) for (let x = 0; x < NX; x += 1, i += 1) { const k2 = KX[x] ** 2 + KY[y] ** 2 + KZ[z] ** 2; if (i === 0) continue; g[i] = Math.sqrt((k2 ** -1.35) * (1 - Math.exp(-k2 * 0.02 * 0.02))); sum += g[i] * g[i]; }
  const by = (fine * Math.sqrt(N)) / Math.sqrt(sum); for (let i = 0; i < N; i += 1) { re[i] *= g[i] * by; im[i] *= g[i] * by; }
  const own = pull3(re, im, () => 1), amp = B.R.AMP.base * cycle.constants.gravity;
  for (let z = 0, i = 0; z < NZ; z += 1) for (let y = 0; y < NY; y += 1) for (let x = 0; x < NX; x += 1, i += 1) {
    const q = [(x + 0.5) / NX, ((y + 0.5) / NY) * 0.5, ((z + 0.5) / NZ - 0.5) * 0.5], p = BF.pushAt(F, q[0], q[1], q[2]);
    for (let k = 0; k < 3; k += 1) { V[k][i] = p[k] + amp * own[k][i]; P[k][i] = q[k] + first * V[k][i]; }
  }
}
say('set out');
const dep = new Int32Array(8), wt = new Float64Array(8);
const corners = (i) => { const c = [0, 0, 0], fr = [0, 0, 0]; for (let k = 0; k < 3; k += 1) { const u = (P[k][i] / span[k]) * dim[k] - 0.5, a = Math.floor(u); fr[k] = u - a; c[k] = ((a % dim[k]) + dim[k]) % dim[k]; } for (let q = 0; q < 8; q += 1) { const x = (c[0] + (q & 1)) % NX, y = (c[1] + ((q >> 1) & 1)) % NY, z = (c[2] + (q >> 2)) % NZ; dep[q] = (z * NY + y) * NX + x; wt[q] = (q & 1 ? fr[0] : 1 - fr[0]) * ((q >> 1) & 1 ? fr[1] : 1 - fr[1]) * (q >> 2 ? fr[2] : 1 - fr[2]); } };
let g = first, thick = null;
const count = () => { const re = new Float64Array(N); for (let i = 0; i < N; i += 1) { corners(i); for (let q = 0; q < 8; q += 1) re[dep[q]] += wt[q]; } return re; };
for (let s = 1; s <= steps; s += 1) {
  const to = first * (top / first) ** (s / steps), mid = Math.sqrt(g * to);
  for (let k = 0; k < 3; k += 1) for (let i = 0; i < N; i += 1) P[k][i] += (mid - g) * V[k][i];
  const re = count(), lies = Float32Array.from(re), im = new Float64Array(N); BF.fft3(re, im, NX, NY, NZ, false);
  const A = pull3(re, im, () => 1), keep = (g / to) ** 1.5, by = (1 - keep) / mid, M = [new Float32Array(N), new Float32Array(N), new Float32Array(N)], over = Math.log(to / g);
  for (let i = 0; i < N; i += 1) { corners(i); for (let k = 0; k < 3; k += 1) { let a = 0; for (let q = 0; q < 8; q += 1) a += A[k][dep[q]] * wt[q]; V[k][i] = V[k][i] * keep + by * a; for (let q = 0; q < 8; q += 1) M[k][dep[q]] += wt[q] * V[k][i]; } }
  for (let i = 0; i < N; i += 1) { corners(i); let m = 0; for (let q = 0; q < 8; q += 1) m += lies[dep[q]] * wt[q]; hot[i] *= Math.exp(-0.5 * over); if (m < 2) continue; const holds = Math.exp(-stick * over * Math.min(1, (m - 2) / 6)); for (let k = 0; k < 3; k += 1) { let c = 0; for (let q = 0; q < 8; q += 1) c += M[k][dep[q]] * wt[q]; c /= m; const d = V[k][i] - c; V[k][i] = c + d * holds; hot[i] += d * d * (1 - holds * holds); } }
  for (let k = 0; k < 3; k += 1) for (let i = 0; i < N; i += 1) P[k][i] += (to - mid) * V[k][i];
  g = to;
}
thick = count();
say(`gathered: ${N} dots, ${steps} steps`);
const size = new Float32Array(N); // How far apart dots are about each: what is thin is drawn wide and soft, so that hollows are clean.
for (let i = 0; i < N; i += 1) { corners(i); let m = 0; for (let q = 0; q < 8; q += 1) m += thick[dep[q]] * wt[q]; size[i] = Math.min(3.2, 0.75 / Math.cbrt(Math.max(m, 0.02))) / NX; }
function save(name, h, put) {
  const mass = new Float32Array(w * h), heat = new Float32Array(w * h), lit = new Float32Array(w * h);
  const add = (x, y, r, m, q) => { const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(w - 1, Math.floor(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(h - 1, Math.floor(y + r)); if (x1 < x0 || y1 < y0) return; let all = 0; const ov = (a, c) => Math.max(0, Math.min(c + 1, a + r) - Math.max(c, a - r)); for (let v = y0; v <= y1; v += 1) for (let u = x0; u <= x1; u += 1) all += 0; void all; const area = 4 * r * r; for (let v = y0; v <= y1; v += 1) { const p = ov(y, v); for (let u = x0; u <= x1; u += 1) { const e = (m * p * ov(x, u)) / area; mass[v * w + u] += e; heat[v * w + u] += e * q; } } };
  put(add, h);
  const all = Buffer.alloc(8 + w * h * 8); all.writeUInt32LE(w, 0); all.writeUInt32LE(h, 4);
  for (let i = 0; i < mass.length; i += 1) if (mass[i] > 0) heat[i] /= mass[i];
  [mass, heat, lit, lit].forEach((a, z) => { for (let i = 0; i < a.length; i += 1) all.writeUInt16LE(a[i] <= 0 ? 0 : Math.max(1, Math.min(65535, Math.round((Math.log2(a[i]) + 20) * 1638))), 8 + (z * a.length + i) * 2); });
  fs.writeFileSync(path.join(out, `${name}.map.gz`), zlib.gzipSync(all, { level: 5 })); say(name);
}
const each = (w * w) / (NX * NX); // (A cell's fair share, for a view as wide as the block and one lattice deep.)
const cut = (deg, half, fade) => (add, h) => { const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180), whole = (2 * half * NX); for (let i = 0; i < N; i += 1) { const y0 = B.near(P[1][i] - 0.25, 0.5), z0 = B.near(P[2][i], 0.5), x = B.fold(P[0][i], 1); for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) { const y = y0 + a * 0.5, z = z0 + b * 0.5, v = y * c + z * s, d = -y * s + z * c; if (Math.abs(v) > 0.25 || Math.abs(d) > half) continue; add(x * w, (v + 0.25) * w, Math.max(0.5, size[i] * w), (each * (fade ? 1.6 - 1.2 * (d / half + 1) / 2 : 1)) / whole, hot[i]); } } };
save('thin', w / 2, cut(0, 1 / 48, false));
save('thick', w / 2, cut(0, 0.25, true));
save('turned', w / 2, cut(35, 0.25, true));
save('turned-thin', w / 2, cut(35, 1 / 48, false));
// From inside: the emptiest place one looks from, towards the thickest within reach.
let eye = 0, goal = 0; for (let z = 4; z < NZ - 4; z += 6) for (let y = 4; y < NY - 4; y += 6) for (let x = 4; x < NX - 4; x += 6) { let m = 0; for (let k = -3; k <= 3; k += 3) for (let j = -3; j <= 3; j += 3) for (let i = -3; i <= 3; i += 3) m += thick[((z + k) * NY + y + j) * NX + x + i]; const at = (z * NY + y) * NX + x; if (eye === 0 || m < eye[0]) eye = [m, x / NX, (y / NY) * 0.5, (z / NZ) * 0.5, at]; }
for (let i = 0; i < N; i += 1) { const x = (i % NX) / NX, y = ((((i / NX) | 0) % NY) / NY) * 0.5, z = (((i / NX / NY) | 0) / NZ) * 0.5, d = Math.hypot(B.near(x - eye[1], 1), B.near(y - eye[2], 0.5), B.near(z - eye[3], 0.5)); if (d > 0.08 && d < 0.2 && (goal === 0 || thick[i] > goal[0])) goal = [thick[i], x, y, z]; }
{ const look = [B.near(goal[1] - eye[1], 1), B.near(goal[2] - eye[2], 0.5), B.near(goal[3] - eye[3], 0.5)], L = Math.hypot(...look), fw = look.map((v) => v / L), side = Math.hypot(fw[0], fw[2]), rt = [fw[2] / side, 0, -fw[0] / side], up = [fw[1] * rt[2] - fw[2] * rt[1], fw[2] * rt[0] - fw[0] * rt[2], fw[0] * rt[1] - fw[1] * rt[0]];
  
  save('inside', Math.round((w * 9) / 16), (add, h) => { const focal = w * 0.6; for (let i = 0; i < N; i += 1) { const a = B.near(P[0][i] - eye[1], 1), b0 = B.near(P[1][i] - eye[2], 0.5), c0 = B.near(P[2][i] - eye[3], 0.5); for (let j = -1; j <= 1; j += 1) for (let k = -1; k <= 1; k += 1) { const b = b0 + j * 0.5, c = c0 + k * 0.5, d = a * fw[0] + b * fw[1] + c * fw[2]; if (d < 0.012 || d > 0.45) continue; const X = a * rt[0] + b * rt[1] + c * rt[2], Y = a * up[0] + b * up[1] + c * up[2], t = focal / d; if (Math.abs(X * t) > w * 0.6 || Math.abs(Y * t) > h * 0.6) continue; add(X * t + w / 2, h / 2 - Y * t, Math.min(26, Math.max(0.5, size[i] * t)), ((t * t) / (NX * NX * NX)) * 6 * (1 - d / 0.46), hot[i]); } } }); }
