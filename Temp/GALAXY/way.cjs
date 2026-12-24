/*
 * THE WAY IN: from a galaxy three dots wide in its cluster, down to one spark on one arm, one light all the way and nothing swapped.
 *   node Temp/GALAXY/way.cjs stamps <out.cells>                     the neighbours in the same light, in the form THE WHOLE's film takes them (60 x 60, 27 wide)
 *   node Temp/GALAXY/way.cjs frames <out> --part 0 --parts 16 [--only 620,700] [--behind <folder of f-0000.png>]
 * Picture k is THE WHOLE's own picture k up to 779, where its fall ends; the same rate goes on after it.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { png } = require('../THE-VIEW/load.cjs'), { read } = require('./gas.cjs'), { who } = require('./who.cjs'), { seeAll, sampler } = require('./light.cjs'), { paint } = require('./looks.cjs');
const opt = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i === -1 ? or : process.argv[i + 1]; }, MAPS = path.join(__dirname, 'maps');
const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const WAY = { from: 620, meet: 779, end: 1305, last: 1330, far: 32, near: 0.012, patch: 5974, map: opt('map', 'o') };
const RATE = Math.log((8 / 9) / 1.4e-5) / 731;
/** The spark one steers at: the place on an arm where most is being born just now, not too near the heart. */
function sparkOf(m) { const M = m.M, a = Float32Array.from(m.spark), { blur } = require('./gas.cjs'); blur(a, M, 5); let best = 0, at = null; for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const X = ((x + 0.5) / M - 0.5) * m.box, Z = ((y + 0.5) / M - 0.5) * m.box, r = Math.hypot(X, Z); if (r < 0.42 || r > 0.62) continue; if (a[y * M + x] > best) { best = a[y * M + x]; at = { x: X, z: Z, r }; } } return at; }
/** Where one is at picture `k`: always nearer to the spark by the same share, coming down from a slant to just over the disc, the heart behind the spark. */
function eyeAt(k, S, given) {
  const t = Math.min(k, WAY.end), D = given ?? Math.max(WAY.near, WAY.far * Math.exp(-RATE * (t - WAY.meet))), low = ease(Math.log(3.2), Math.log(0.35), Math.log(D)), up = ((38 - 22 * low) * Math.PI) / 180, turn = Math.atan2(S.z, S.x) + 0.5 * (1 - low), to = ease(Math.log(5), Math.log(0.9), Math.log(D));
  const aim = [S.x * to, 0.004 * to, S.z * to], from = [aim[0] + D * Math.cos(up) * Math.cos(turn), aim[1] + D * Math.sin(up), aim[2] + D * Math.cos(up) * Math.sin(turn)];
  return { D, view: { from, to: [aim[0], aim[1] + 0.05 * low * Math.min(1, D), aim[2]], roll: ((-16 + 10 * low) * Math.PI) / 180, focal: 1.242 - 0.44 * low }, eye: ease(Math.log(2.2), Math.log(0.4), Math.log(D)), dots: ease(Math.log(9), Math.log(2.5), Math.log(D)), /* the eye opens as the glow one came through goes: the galaxy is the brightest thing left */ light: 1 + 1.5 * ease(Math.log(9), Math.log(110), Math.log(D)), /* the spark gives way to its cloud */ cloud: ease(Math.log(0.3), Math.log(0.17), Math.log(D)) };
}
const pixels = async (file) => { const sharp = require(require.resolve('sharp', { paths: [__dirname, process.cwd(), path.join(process.cwd(), '..', '..', '..')] })), b = await sharp(file).removeAlpha().raw().toBuffer(), a = new Uint32Array(b.length / 3); for (let i = 0; i < a.length; i += 1) a[i] = ((255 << 24) | (b[i * 3 + 2] << 16) | (b[i * 3 + 1] << 8) | b[i * 3]) >>> 0; return a; };
module.exports = { WAY, eyeAt, sparkOf, RATE };
if (require.main === module) (async () => {
  const [, , what, out] = process.argv, t0 = Date.now();
  if (what === 'stamps') {
    const S = 60, all = new Uint32Array(S * S * 7), list = [['o', 5974, 38, 20, -16], ['b', 5978, 62, 80, 30], ['f', 5989, 40, 10, 10], ['c', 5977, 30, 200, 55], ['giant', 54, 30, 40, -30], ['d', 6032, 20, 120, -50], ['e', 5979, 70, 300, 0]];
    for (const [n, [name, patch, up, turn, roll]] of list.entries()) {
      const g = who(456, patch), file = path.join(MAPS, `${name}.maps.gz`), m = read(file), d = 32, a = (up * Math.PI) / 180, b = (turn * Math.PI) / 180, s = await seeAll(g, m, { w: S, h: S, fine: 4, dust: g.kind === 'giant' ? 0 : g.kind === 'dwarf' ? 0.5 : 1, view: { from: [d * Math.cos(a) * Math.cos(b), d * Math.sin(a), d * Math.cos(a) * Math.sin(b)], to: [0, 0, 0], roll: (roll * Math.PI) / 180, focal: (13.5 * d) / S } }, file);
      const px = paint(g, m, s, 'hearth', g.built(), { dots: 0 }), ground = px[0]; for (let i = 0; i < S * S; i += 1) all[n * S * S + i] = (px[i] & 0xffffff) === (ground & 0xffffff) ? 0 : px[i];
    }
    fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(all.buffer)); const sheet = new Uint32Array(S * 7 * S); for (let n = 0; n < 7; n += 1) for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) sheet[y * S * 7 + n * S + x] = all[n * S * S + y * S + x]; png(out.replace('.cells', '.png'), sheet, S * 7, S, 4, 0xff050703);
    console.log(`${Date.now() - t0} ms`); return;
  }
  fs.mkdirSync(out, { recursive: true });
  if (what === 'behind') { const g = who(456, WAY.patch), file = path.join(MAPS, `${WAY.map}.maps.gz`), m = read(file), S = sparkOf(m); for (const D of opt('at', '0.2').split(',').map(Number)) { const e = eyeAt(0, S, D), s = await seeAll(g, m, { w: 384, h: 216, fine: 2, one: true, view: e.view, leave: { x: S.x, z: S.z, r: 0.02 } }, file); png(`${out}/behind-${D}.png`, paint(g, m, s, 'hearth', g.built(), { eye: e.eye, near: true, dots: e.dots }), 384, 216, 1, 0); } return; }
  const g = who(456, WAY.patch), file = path.join(MAPS, `${WAY.map}.maps.gz`), m = read(file), built = g.built(), S = sparkOf(m), part = Number(opt('part', 0)), parts = Number(opt('parts', 1)), only = opt('only', ''), behind = opt('behind', '');
  console.log(`the spark: ${S.x.toFixed(3)}, ${S.z.toFixed(3)}, ${S.r.toFixed(2)} of the way out`);
  const [a, b] = opt('between', `${WAY.from}-${WAY.end}`).split('-').map(Number), list = only ? only.split(',').map(Number) : Array.from({ length: b - a + 1 }, (_, k) => k + a).filter((k) => k % parts === part);
  for (const k of list) {
    if (fs.existsSync(`${out}/w-${String(k).padStart(4, '0')}.png`)) continue; const e = eyeAt(k, S), back = behind && fs.existsSync(`${behind}/f-${String(k).padStart(4, '0')}.png`) ? await pixels(`${behind}/f-${String(k).padStart(4, '0')}.png`) : null, s = await seeAll(g, m, { w: 384, h: 216, fine: e.D > 9 ? 4 : k > 1045 ? 1 : 2, one: true, view: e.view, ...(e.cloud > 0 ? { leave: { x: S.x, z: S.z, r: 0.02 * e.cloud } } : {}) }, file);
    png(`${out}/w-${String(k).padStart(4, '0')}.png`, paint(g, m, s, opt('look', 'hearth'), built, { eye: e.eye, near: e.eye > 0, dots: e.dots, over: back, light: e.light }), 384, 216, Number(opt('by', 1)), 0);
    console.log(`${k}: ${e.D.toFixed(2)} away, ${Date.now() - t0} ms`);
  }
})();
