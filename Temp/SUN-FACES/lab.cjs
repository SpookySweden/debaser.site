/**
 * SUNS UP CLOSE, the faces by themselves (no galaxy): a sheet of suns by weight and age on near-black, with what each took to draw.
 * node Temp/SUN-FACES/lab.cjs <out folder> [film]   film: also strips of six moments, half a second to eight seconds apart
 */
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
const { load } = require('../SPARKLE/kit.cjs');
const K = load(undefined, 'now', null, [], ['engine', 'seeing/looking', 'starfieldplus/bloom', 'starfieldplus/sun-face', 'starfieldplus/quiet', 'starfieldplus/sun-now', 'starfieldplus/draw-marks']);
const F = K.at('starfieldplus/sun-face'), B = K.at('starfieldplus/bloom'), Q = K.at('starfieldplus/quiet'), E = K.at('engine'), N = K.at('starfieldplus/sun-now'), M = K.at('starfieldplus/draw-marks');
const out = process.argv[2] || 'Temp/shots/sun-faces';
fs.mkdirSync(out, { recursive: true });
const [W, H, PX, R] = [300, 260, 2, 72], GROUND = E.pixel(6, 6, 9);
const L = K.at('seeing/looking'), dyes = (heat) => L.sunInk('natural', K.palette, heat);
const way = (yaw, p) => { const f = [Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)], r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]]; return { x: 0, y: 0, z: 0, focal: 300, rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], fx: f[0], fy: f[1], fz: f[2] }; };
const heatOf = (weight, old, dealt = 0.5) => N.heatNow({ ...N.newSunNow(), state: 'shining', weight, old, clears: 0, red: 0, bare: 0 }, dealt, N.AGE_COOL);
const SUNS = [
  ['0.15 young', 0.15, 0.05, 3], ['0.3 old', 0.3, 0.9, 4], ['0.6 young', 0.6, 0.05, 5], ['0.8 middle', 0.8, 0.5, 6], ['1 young', 1, 0.02, 7], ['1 middle', 1, 0.4, 8],
  ['1 old', 1, 1, 9], ['1.3', 1.3, 0.3, 10], ['1.8', 1.8, 0.3, 11], ['2.2 patches', 2.2, 0.2, 0], ['4 thrown', 4, 0.2, 0], ['7', 7, 0.1, 14], ['14', 14, 0.1, 15], ['30', 30, 0.05, 16], ['ember', 0, 0, 17],
];
const seedFor = (weight, want) => { for (let s = 1; s < 4000; s += 1) if (want(F.faceOf(s * 7919, weight, 0.2))) return s * 7919; throw new Error('none'); };
const made = SUNS.map(([name, weight, old, seed]) => {
  const ember = name === 'ember';
  const s = name.includes('patches') ? seedFor(weight, (f) => f.patches) : name.includes('thrown') ? seedFor(weight, (f) => f.thrown) : seed * 104729;
  return { name, face: F.faceOf(s, ember ? 9 : weight, old, ember), heat: ember ? 0.95 : heatOf(weight, old), seed: s, weight, ember };
});
const spent = [];
function draw(s, clock, still = true, r = s.ember ? 20 : R, like = 'new', w = W, h = H) {
  const px = new Uint32Array(w * h), ways = way(0.5 + (s.seed % 7), -0.35), axis = [0.12 * ((s.seed % 5) - 2), 1, 0.1 * ((s.seed % 3) - 1)];
  B.bloomStart(w, h);
  B.bloomKeepNone(h);
  const t = process.hrtime.bigint();
  if (like === 'new') {
    F.drawFace(px, w, h, w / 2, h / 2, r, 8, s.face, F.faceInks(F.ownColour(dyes(s.heat), s.heat, true, 1), GROUND), clock, 1, axis, ways, 0, 0, still);
    spent.push(Number(process.hrtime.bigint() - t) / 1e6);
    F.faceGlow(5, w / 2, h / 2, r, 0.6, s.face, F.ownColour(dyes(s.heat), s.heat, true, 1), 1, clock, axis, ways);
  } else {
    Q.drawQuiet(px, w, h, w / 2, h / 2, r, 8, Q.quietLook(s.seed, s.ember ? 9 : s.weight), Q.quietInks(dyes, s.heat, GROUND), clock, 1, still);
    spent.push(Number(process.hrtime.bigint() - t) / 1e6);
    B.bloomHalo(5, w / 2, h / 2, r, r * 2.5, 0.56, 0, 1.7, dyes(s.heat), 0, 0, 0, 1, 0);
  }
  B.bloomDraw(px, w, h, GROUND, 1);
  for (let n = 0; n < px.length; n += 1) if (px[n] === 0) px[n] = GROUND;
  return px;
}
const png = (px, w, h, k) => { const b = Buffer.alloc(w * h * 3); for (let i = 0; i < w * h; i += 1) { b[i * 3] = px[i] & 255; b[i * 3 + 1] = (px[i] >>> 8) & 255; b[i * 3 + 2] = (px[i] >>> 16) & 255; } return sharp(b, { raw: { width: w, height: h, channels: 3 } }).resize(w * k, h * k, { kernel: 'nearest' }).png().toBuffer(); };
async function sheet(file, tiles, cols, w = W, h = H, k = PX) {
  const rows = Math.ceil(tiles.length / cols), put = [];
  for (let n = 0; n < tiles.length; n += 1) put.push({ input: await png(tiles[n], w, h, k), left: (n % cols) * w * k, top: Math.floor(n / cols) * h * k });
  await sharp({ create: { width: cols * w * k, height: rows * h * k, channels: 3, background: '#060609' } }).composite(put).png().toFile(path.join(out, file));
}
(async () => {
  const t0 = Date.now();
  await sheet('new.png', made.map((s) => draw(s, 100)), 5);
  await sheet('today.png', made.map((s) => draw(s, 100, true, undefined, 'today')), 5);
  if (process.argv.includes('film')) {
    const some = [made[0], made[4], made[5], made[8], made[11]];
    await sheet('strip.png', some.flatMap((s) => [0, 0.5, 2, 4, 8, 16].map((d) => draw({ ...s, face: { ...s.face, seed: s.face.seed } }, 100 + d, false))), 6, W, H, 1);
  }
  // What one costs, moving, as large as the window is high, its making with it; and today's beside it.
  if (process.argv.includes('time')) for (const s of [made[5], made[11]]) for (const r of [60, 150, 300]) {
    const sides = { new: [], today: [] };
    for (let turn = 0; turn < 6; turn += 1) for (const like of ['today', 'new']) for (let n = 0; n < 40; n += 1) {
      const was = spent.length;
      draw(s, 300 + (turn * 40 + n) / 60, false, r, like, 600, 323);
      if (n > 5 && turn > 0) sides[like].push(...spent.slice(was));
    }
    const of = (l, u) => l.sort((p, q) => p - q)[Math.floor(l.length * u)].toFixed(2);
    console.log(`${s.name}, 600x323, radius ${r}: today ${of(sides.today, 0.5)} ms (worst twentieth ${of(sides.today, 0.95)}), new ${of(sides.new, 0.5)} (${of(sides.new, 0.95)})`);
  }
  console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
})();
