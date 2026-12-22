/*
 * NEBULAE's bench: one nebula alone on the black, from the real makers and the real look, at Luke's size (600 x 322 cells of 4).
 *   node Temp/NEBULAE/bench.cjs <out.png> kind=birth seed=3 age=0.5 from=0,0,-1.6 at=0,0,0 lamps=x,y,z,heat,power;... off=0 waist=0 size=600x322
 */
const path = require('node:path');
const { loader } = require('../SPLIT-OMEGA/same-sky.cjs');
const { png, dyes } = require('./png.cjs');
const L = loader(path.join(__dirname, '..', '..'));
const [M, V, K] = ['makers', 'volume', 'march'].map((f) => L.of(`starfieldplus/nebula/${f}.ts`));
const opt = Object.fromEntries(process.argv.slice(3).map((a) => a.split('=')));
const nums = (s) => s.split(',').map(Number);
const [W, H] = (opt.size ?? '300x161').split('x').map(Number);
const D = dyes(), mid = (a, b) => a.map((q, n) => (q + b[n]) / 2);
const inks = { hydrogen: mid(D('rose'), D('salmon')), oxygen: mid(D('mint'), D('light-blue')), skin: mid(D('tangerine'), D('vellum')), dust: D('vellum') };
const lamps = (opt.lamps ?? '0.1,0.25,0,0.95,1').split(';').map((s) => { const [x, y, z, heat, power = 1] = nums(s); const c = heat >= 0.7 ? [0.72, 0.84, 1] : heat > 0.45 ? [0.85, 0.92, 1] : [1, 0.7, 0.4]; return { x, y, z, heat, power, red: c[0], green: c[1], blue: c[2] }; });
const kind = opt.kind ?? 'birth';
let t = process.hrtime.bigint();
const ms = () => { const n = process.hrtime.bigint(); const d = Number(n - t) / 1e6; t = n; return d.toFixed(0) + ' ms'; };
const v = V.finish(M.makeNebula({ kind, seed: Number(opt.seed ?? 3), along: Number(opt.along ?? 0.5), lamps: opt.lamps === 'none' ? [] : lamps, waist: Number(opt.waist ?? 0), side: Number(opt.side ?? 64) }));
const made = ms();
const on = lamps.map(() => opt.off !== '1');
V.finish(V.lightVolume(v, Number(opt.age ?? 0.5), (k) => on[k]));
const lit = ms();
const eye = nums(opt.from ?? '0,0.1,-1.7'), at = nums(opt.at ?? '0,0,0');
const norm = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); };
const f = norm(at.map((q, i) => q - eye[i])), r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
const focal = Number(opt.focal ?? 0.9) * H;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const px = new Uint32Array(W * H), s = K.newSeen();
for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
  const a = i + 0.5 - W / 2, b = H / 2 - j - 0.5, d = norm([0, 1, 2].map((q) => f[q] * focal + r[q] * a + u[q] * b));
  const dot = BAYER[(i & 3) + ((j & 3) << 2)];
  K.look(v, inks, on, ...eye, ...d, (52.9829189 * ((0.06711056 * i + 0.00583715 * j) % 1)) % 1, s);
  const c = [s.red, s.green, s.blue].map((q) => 1 - Math.exp(-q)), most = Math.max(...c);
  const tone = Math.min(9, Math.floor(most * 9 + dot));
  if (tone > 0) px[j * W + i] = 0xff000000 | c.reduce((p, q, n) => p | (Math.round((q / most) * (tone / 9) * 255) << (8 * n)), 0);
}
png(process.argv[2], [px], 1, W, H, W < 400 ? 3 : 2);
console.log(`${kind} seed ${opt.seed ?? 3}: made in ${made}, lit in ${lit}, looked at in ${ms()}`);
