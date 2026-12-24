/* HEARTH in its ways of seeing, the drawing alone, for the eye: no engine, no page. node Temp/hearth/ways-look.cjs <out.png> [--seed 2676856014] [--up 38] [--far 3.6] [--size 1] [--gas 1] [--young 1] [--by 2] [--giant] [--ways natural,gases,...] */
'use strict';
const { png, ROOT } = require('./kit.cjs'), { camera, dye, L } = require('./look.cjs'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const H = L('starfieldplus/hearth.ts'), W = L('starfieldplus/hearth-ways.ts'), G = L('cyclical/hearth-gas.ts');
void ROOT;
const seed = Number(opt('seed', 2676856014)), giant = process.argv.includes('--giant'), [up, far, gas, young] = [['up', 38], ['far', 3.6], ['gas', 1], ['young', 1]].map(([k, v]) => Number(opt(k, v))), w = 384, h = 216;
let map = null; if (!giant) { const it = G.gasSteps(seed); let s; do s = it.next(); while (!s.done); map = s.value; }
const ways = opt('ways', 'natural,gases,heat,left,happening,goo,sealed,hot').split(','), across = Math.min(3, ways.length), all = new Uint32Array(w * across * h * Math.ceil(ways.length / across)), ground = 0xff050703, cam = camera(up * Math.PI / 180, 0.35, far, -0.28, 0.345 * w * far * Number(opt('size', 1))), slant = 1 / Math.max(0.14, Math.sin(up * Math.PI / 180)), inks = W.wayInks(dye), left = { gas, young };
ways.forEach((way, n) => {
  const px = new Uint32Array(w * h), kind = giant ? 'giant' : 'spiral';
  if (way === 'natural') { const i = H.inksAt(dye, 0.3); H.drawDisc(px, w, h, cam, 1, map && H.dress(map, H.SIDE, slant, i, left), H.heartTable(i, giant ? 'giant' : 'disc'), 1, ground); } else {
    const much = map ? W.heartOf(map) : 1; if (n === 1) console.log('heartOf', much);
    let t = performance.now(); const heart = W.heartIn(way, kind, inks, much, gas), d = map && W.dressIn(way, map, H.SIDE, slant, inks, left, way === 'left' ? W.middleOf(much) : null), a = performance.now() - t, round = way === 'goo' || way === 'hot' ? W.roundIn(way, inks, ground) : null, lumps = way === 'goo' ? W.lumpsOf(seed) : [];
    t = performance.now(); for (let k = 0; k < 20; k += 1) { px.fill(0); if (round) W.drawRound(px, w, h, cam, 1, round, lumps); if (d || heart) H.drawDisc(px, w, h, cam, 1, d, heart, 1, ground); } console.log(way, `once ${a.toFixed(1)} ms, a picture ${((performance.now() - t) / 20).toFixed(1)}`);
    if (way === 'sealed') W.drawSealed(px, w, h, cam, 1, [{ x: 0, y: 0, z: 0, weight: 1, great: true }, ...[[0.4, 0.3], [-0.6, 0.2], [0.1, -0.8]].map(([x, z]) => ({ x, y: 0, z, weight: 0.05, great: false }))], [], inks, ground);
  }
  const [X, Y] = [(n % across) * w, Math.floor(n / across) * h]; for (let y = 0; y < h; y += 1) all.set(px.subarray(y * w, y * w + w), (Y + y) * w * across + X);
});
png(process.argv[2], all, w * across, all.length / (w * across), Number(opt('by', 2)));
