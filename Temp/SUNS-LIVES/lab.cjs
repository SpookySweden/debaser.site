/** SUNS' LIVES, the drawings alone on a made-up sky, no engine: a sheet of moments. node Temp/SUNS-LIVES/lab.cjs <out.png> [only] */
const sharp = require('sharp');
const { load } = require('../SPARKLE/kit.cjs');
const K = load(undefined, 'now', null, [], ['engine', 'seeing/looking', 'starfieldplus/bloom', 'starfieldplus/giant', 'starfieldplus/shellnear']);
const G = K.at('starfieldplus/giant'), S = K.at('starfieldplus/shellnear'), E = K.at('engine'), L = K.at('seeing/looking'), B = K.at('starfieldplus/bloom');
const [W, H, PX] = [240, 200, 3];
const ground = K.ground, white = E.pixel(255, 255, 255);
const sun = (heat) => L.sunInk('natural', K.palette, heat);
const ways = (() => { const yaw = 0.6, p = -0.45; const f = [Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)]; const r = [Math.cos(yaw), 0, -Math.sin(yaw)]; const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]]; return { rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], fx: f[0], fy: f[1], fz: f[2] }; })();
const sky = () => { const p = new Uint32Array(W * H).fill(ground); let s = 5; const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); for (let k = 0; k < 420; k += 1) p[Math.floor(rnd() * W * H)] = E.mix(ground, sun(rnd()), 0.25 + 0.6 * rnd() ** 3); return p; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const glow = (p, r, colour, a, reach) => { for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const q = Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2) / r; const l = a * Math.max(0, 1 - (q - 0.9) / reach) ** 2.2; const t = l * 16, n = Math.floor(t) + ((t % 1) * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0); if (n > 0) p[y * W + x] = E.mix(p[y * W + x], E.mix(B.deepOf(colour), colour, n / 16), Math.min(1, n / 16)); } };
const giant = (p, r, look, heat, inks, bright = 1, clock = 40) => { glow(p, r, sun(heat), 0.5, 1.6); G.drawGiant(p, W, H, W / 2, H / 2, r, look.seed, look, inks, clock, 0.3, bright, true); };
const inksFor = (heat, deep) => G.inksOf(sun, heat, deep, ground);
const none = { toward: NaN, drawn: 0 };
const ring = { seed: 7, kind: 'ring', axis: [0.3, 0.9, 0.3], waist: 0.35, uneven: 0.2 };
const lobes = { seed: 5, kind: 'lobes', axis: [0.75, 0.6, 0.1], waist: 1, uneven: 0.4 };
const torn = { seed: 11, kind: 'torn', axis: [0, 1, 0], waist: 0, uneven: 0.7 };
const shell = (p, r, which, form, m, much, hot) => S.drawShell(p, W, H, W / 2, H / 2, r, which, 0, form, m, much, ways, ground, hot);
const ember = (p, a = 1) => { const c = (W >> 1) + W * (H >> 1); for (let d = 0; d < 8; d += 1) { const l = a * (1 - d / 8) ** 1.6; for (const o of [d, -d, d * W, -d * W]) p[c + o] = E.mix(p[c + o], d === 0 ? white : sun(1), l); } for (const o of [W + 1, W - 1, -W + 1, -W - 1]) p[c + o] = E.mix(p[c + o], sun(1), 0.6 * a); };

const panels = [
  ['ours: shining', (p) => { glow(p, 9, sun(0.55), 0.8, 4); G.drawGiant(p, W, H, W / 2, H / 2, 9, 77, { seed: 3, cells: 80, uneven: 0, dust: 0, ...none }, inksFor(0.55, 0), 1, 0, 1.2, true); ember(p, 0.9); }],
  ['ours: first swelling', (p) => giant(p, 34, { seed: 3, cells: 60, uneven: 0.1, dust: 0, ...none }, 0.25, inksFor(0.25, 0))],
  ['ours: full giant', (p) => giant(p, 78, { seed: 3, cells: 34, uneven: 0.25, dust: 0, ...none }, 0.05, inksFor(0.02, 0.1))],
  ['ours: puff leaving', (p) => { shell(p, 82, 1, ring, { lit: 0, age: 0 }, 0.9, 0); giant(p, 58, { seed: 3, cells: 30, uneven: 0.4, dust: 0.3, ...none }, 0.1, inksFor(0.06, 0.1)); }],
  ['ours: lighting', (p) => { shell(p, 58, 1, ring, { lit: 0.45, age: 0.05 }, 1, 0); ember(p); }],
  ['ours: ring', (p) => { shell(p, 78, 1, ring, { lit: 1, age: 0.2 }, 1, 0); ember(p); }],
  ['ours: old ring', (p) => { shell(p, 100, 1, ring, { lit: 1, age: 0.8 }, 0.8, 0); ember(p, 0.8); }],
  ['heavy: shining', (p) => { glow(p, 9, sun(1), 1, 7); glow(p, 5, white, 1, 1.5); ember(p, 1); }],
  ['heavy: swollen', (p) => giant(p, 80, { seed: 9, cells: 9, uneven: 0.8, dust: 0, ...none }, 0, inksFor(0, 0.5))],
  ['heavy: dust', (p) => giant(p, 92, { seed: 9, cells: 8, uneven: 1, dust: 1, ...none }, 0, inksFor(0, 0.5), 0.95, 90)],
  ['heavy: lobes', (p) => { shell(p, 66, 2, lobes, { lit: 1, age: 0.1 }, 1, 0); ember(p); }],
  ['heavy: just burst', (p) => { shell(p, 50, 3, torn, { lit: 1, age: 0 }, 1, 1); glow(p, 12, white, 1, 5); ember(p); }],
  ['heavy: torn shell', (p) => shell(p, 80, 3, torn, { lit: 1, age: 0.2 }, 1, 0)],
  ['heavy: later', (p) => shell(p, 104, 3, torn, { lit: 1, age: 0.7 }, 0.9, 0)],
];
(async () => {
  const cols = 7, tiles = [];
  for (let k = 0; k < panels.length; k += 1) {
    const p = sky(); const t = Date.now(); panels[k][1](p); const ms = Date.now() - t;
    const buf = Buffer.alloc(W * H * 3); for (let i = 0; i < p.length; i += 1) { buf[i * 3] = p[i] & 255; buf[i * 3 + 1] = (p[i] >>> 8) & 255; buf[i * 3 + 2] = (p[i] >>> 16) & 255; }
    console.log(panels[k][0], ms, 'ms');
    tiles.push({ input: await sharp(buf, { raw: { width: W, height: H, channels: 3 } }).resize(W * PX, H * PX, { kernel: 'nearest' }).png().toBuffer(), left: (k % cols) * (W * PX + 6), top: Math.floor(k / cols) * (H * PX + 6) });
  }
  await sharp({ create: { width: cols * (W * PX + 6), height: Math.ceil(panels.length / cols) * (H * PX + 6), channels: 3, background: '#888' } }).composite(tiles).png().toFile(process.argv[2]);
})();
