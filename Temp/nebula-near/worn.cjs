/*
 * THE WAY IN, still by still, by the engine's own hands: the truth (every cell looked at from where the eye is), the cloud looked through anew (`kept.ts` `layAlone`), the same in the big dots of a flight, and the picture kept from 1.7 as it is laid from here.
 *   node Temp/nebula-near/worn.cjs [at=1.5,1.2,0.95,0.75,0.55] [from=1.7] [as=worn] [size=600x323]      Temp/shots/near/<as>.png: a row for each place
 */
const { ROOT, loader, cloudOf, inksOf, OUT } = require('./cloud.cjs'), { png } = require('../NEBULAE/png.cjs'), path = require('node:path'), fs = require('node:fs');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), [W, H] = (opt.size ?? '600x323').split('x').map(Number), focal = 0.9 * H, ats = (opt.at ?? '1.5,1.2,0.95,0.75,0.55').split(',').map(Number);
const L = loader(ROOT, []), K = L.of('starfieldplus/nebula/kept.ts'), A = L.of('starfieldplus/nebula/air.ts'), R = L.of('starfieldplus/nebula/march.ts'), V = L.of('starfieldplus/nebula/volume.ts'), { v, on, told } = cloudOf(L, opt), inks = inksOf(L);
const now = () => Number(process.hrtime.bigint()) / 1e6, mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
let t = now(); const [within, before] = [1, 0].map((q) => ({ n: A.SOFT_KNOTS, ...V.finish(A.airing(v, on, K.eyeWithin(inks.eye), A.SOFT_KNOTS, q)), lamps: told.lamps })), short = now() - t;
console.log(`the two small airs in ${short.toFixed(0)} ms`);
const way = [0.55, 0.12, -0.82], unit = Math.hypot(...way), camera = (off) => { const [x, y, z] = way.map((q) => (q / unit) * off), f = way.map((q) => -q / unit), l = Math.hypot(f[0], f[2]), r = [f[2] / l, 0, -f[0] / l], u = [f[1] * r[2], f[2] * r[0] - f[0] * r[2], -f[1] * r[0]]; return { x, y, z, fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal }; };
const how = { light: 1, hides: 1, scattered: true, ground: inks.ground, big: 0 }, out = (s) => Uint32Array.from(s, (q) => ((q & 0xffffff) === 0 ? 0 : (0xff000000 | (q & 0xffffff)) >>> 0)), cards = [];
const from = Number(opt.from ?? 1.7), s0 = camera(from), law = { near: true, inside: true, cell: 1 / focal }, kept = V.finish(K.paintDeep({ v, on, x: s0.x, y: s0.y, z: s0.z }, K.outside(s0.x, s0.y, s0.z, 380), inks, 1, law));
const light = (px) => { const B = 12, o = []; for (let j = 0; j + B <= H; j += B) for (let i = 0; i + B <= W; i += B) { const s = [0, 0, 0]; for (let y = 0; y < B; y += 1) for (let x = 0; x < B; x += 1) { const q = px[(j + y) * W + i + x]; s[0] += q & 255; s[1] += (q >>> 8) & 255; s[2] += (q >>> 16) & 255; } o.push(...s); } return o; };
const apart = (a, b) => { const [p, q] = [light(a), light(b)]; let [d, s] = [0, 0]; p.forEach((x, k) => { d += Math.abs(x - q[k]); s += q[k]; }); return `${((100 * d) / s).toFixed(0)}%, light ${(p.reduce((x, y) => x + y, 0) / s).toFixed(2)}`; };
for (const off of ats) {
  const c = camera(off), true_ = V.finish(K.paint([{ v, on, x: c.x, y: c.y, z: c.z }], { nx: c.fx, ny: c.fy, nz: c.fz, rx: c.rx, ry: c.ry, rz: c.rz, ux: c.ux, uy: c.uy, uz: c.uz, plane: 0, left: -W / 2 / focal, low: -H / 2 / focal, wide: W / focal, high: H / focal, w: W, h: H }, inks, 1, law));
  // (The truth as light, laid by the same tones: `laySky` with nothing moved would need 54 tiles.)
  const sky = { off, inside: R.insideAt(off), expose: 1, eye: c }, truth = new Int32Array(W * H), stack = new Int32Array(W * H);
  for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const at = (H - 1 - j) * W + i; stack[j * W + i] = true_.under[at] | ((true_.over[at] >>> 24) << 24); }
  A.layAir(truth, stack, W, H, c, null, 0, 1, { tones: K.tonesFor(off, sky.inside, 1), ground: inks.ground, light: 1, hides: 1, least: 0, most: 256, big: 0, levels: 16, scatter: K.WHICH, veil: 0x01000000, reds: 0x02000000 });
  const alone = (big = 0) => { const air = A.mixedAir(within, before, 1 - R.insideAt(off)); const s = new Int32Array(W * H), ball = { air, other: null, part: 0, x: 0, y: 0, z: 0, much: R.insideAt(off), all: true }, times = []; for (let n = 0; n < 12; n += 1) { s.fill(0); const q = now(); K.layAlone(s, W, H, c, 0, 1 + big, { ...how, big, sky: { ...sky, ball } }); times.push(now() - q); } if (big) for (let j = 0; j + 1 < H; j += 2) s.copyWithin((j + 1) * W, j * W, j * W + W); return [out(s), mid(times)]; };
  const old = new Int32Array(W * H); K.lay(old, W, H, c, kept, s0.x, s0.y, s0.z, 0, 256, 0, 1, { ...how, full: off < 1 });
  const [t0, [a, ta], [b, tb], k] = [out(truth), alone(), alone(1), out(old)];
  cards.push(t0, a, b, k);
  console.log(`${off}: other than the truth: looked through anew ${apart(a, t0)} (${ta.toFixed(1)} ms), in big dots ${apart(b, t0)} (${tb.toFixed(1)}); kept from ${from} ${apart(k, t0)}`);
}
fs.mkdirSync(OUT, { recursive: true }); png(path.join(OUT, `${opt.as ?? 'worn'}.png`), cards, 4, W, H, 1, inks.ground);
