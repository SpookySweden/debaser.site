/*
 * THE NEW SUNS (starfieldplus/arms-suns.ts) alone on near black, along a slow ride kept by `rides.cjs`: flashes and leaps, as laid and as the dear truth has the same suns (`count.cjs`), the time in Node, and stills.
 *   node Temp/posts2/tally.cjs --age old --nth 0 [--law '{"strong":1}'] [--from 0 --to 960] [--notruth] [--still file.png --at 150,215,262] [--size 384x216]
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { loader } = require('../no-hitch/kit.cjs'), { counter, truth, lum } = require('./count.cjs'), { rideOf } = require('./rides.cjs'), ROOT = path.join(__dirname, '..', '..');
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), GROUND = 0xff050703, dye = (n) => { const x = new RegExp(`--dye-${n}:\\s*#([0-9a-fA-F]{6})`).exec(css)[1], [r, g, b] = [0, 2, 4].map((k) => parseInt(x.slice(k, k + 2), 16)); return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0; };
/** The module with a law of one's own, and a galaxy's look; `draw(cam, w, h)` gives the picture. */
function suns(ride, law = {}, plants = []) { const L = loader(ROOT, plants), M = L('starfieldplus/arms-suns.ts'); Object.assign(M.LAW, law); const look = { seed: ride.seed, map: ride.map, gas: ride.left.gas, young: ride.left.young, ground: GROUND, dye }; let px = null; for (let k = 0; k < 20; k += 1) M.sunsReady(look);
  const draw = (cam, w = ride.w, h = ride.h, share = 1) => { if (!px || px.length !== w * h) px = new Uint32Array(w * h); px.fill(0); M.sunsIn(px, w, h, cam, 1, look, share); return px; }; for (let k = 0; k < 24; k += 1) draw(ride.cam(0)); return { L, M, look, draw }; }
/** Its list as `truth` wants it. */
const listOf = (M) => { const s = M.sunsSeen(), out = new Array(s.many); for (let n = 0; n < s.many; n += 1) { const i = (s.ink[n] & 63) * 4; out[n] = [s.x[n], s.y[n], s.far[n], s.inks[i], s.inks[i + 1], s.inks[i + 2], s.light[n]]; } return out; };
const lightOf = (px, L) => { for (let i = 0; i < L.length; i += 1) { const p = px[i]; L[i] = p === 0 ? 0 : lum(p & 255, (p >>> 8) & 255, (p >>> 16) & 255); } return L; };
module.exports = { suns, listOf, lightOf, GROUND, dye };
if (require.main === module) (async () => {
  const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, age = opt('age', 'old'), nth = Number(opt('nth', 0)), ride = rideOf(age, nth, opt('size', '384x216')), { w, h } = ride, S = suns(ride, JSON.parse(opt('law', '{}'))), q = (l, x) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * x))];
  if (opt('still')) { const sharp = require('sharp'), at = opt('at', '100,215,330,470').split(',').map(Number), parts = []; for (const [n, k] of at.entries()) { const px = S.draw(ride.cam(k)), b = Buffer.alloc(w * h * 3); for (let i = 0; i < w * h; i += 1) { const p = px[i] || GROUND; b[i * 3] = p & 255; b[i * 3 + 1] = (p >>> 8) & 255; b[i * 3 + 2] = (p >>> 16) & 255; } parts.push({ input: await sharp(b, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer(), left: (n & 1) * (w + 6), top: (n >> 1) * (h + 6) }); } await sharp({ create: { width: 2 * w + 6, height: Math.ceil(at.length / 2) * (h + 6) - 6, channels: 3, background: '#443' } }).composite(parts).png().toFile(opt('still')); console.log('STILL', opt('still')); return; }
  const [from, to] = [Number(opt('from', 0)), Number(opt('to', 960))], A = counter(w, h), B = counter(w, h), L = new Float32Array(w * h), ms = [], many = [], asked = [], spill = S.M.LAW.spill, dear = !process.argv.includes('--notruth');
  for (let n = from; n < to; n += 1) { const cam = ride.cam(n), t = performance.now(), px = S.draw(cam); ms.push(performance.now() - t); const s = S.M.sunsSeen(); many.push(s.many); asked.push(s.asked); A.add(lightOf(px, L)); if (dear) { truth(L, w, h, listOf(S.M), spill); B.add(L); } }
  console.log(`TALLY ${age} ${nth} ${opt('name', opt('law', ''))} ${from}-${to}: ${q(many, 0.5)} suns (most ${q(many, 1)}) of ${q(asked, 0.5)} asked; laid: ${A.says()}${dear ? ` | truth: ${B.says()}` : ''}; ${q(ms, 0.5).toFixed(2)} ms, 1 in 20 ${q(ms, 0.95).toFixed(2)}, longest ${q(ms, 1).toFixed(1)}`);
})();
