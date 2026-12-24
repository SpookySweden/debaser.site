/* TRUE SIZES 2: the same world as it comes nearer, cut out of the middle and large: a strip of `rolls` out from arrival. node closeup.cjs <switches> <out.png> [nth] [page] */
const B = require('./bench.cjs'), { arrive } = require('./world.cjs'), sharp = require('sharp');
const [on, out, nth = '0', page = 'black'] = process.argv.slice(2);
const p = B.start(B.ROOT, { on: on === '-' ? [] : on.split(','), page }).open(24), it = arrive(p, { nth: Number(nth) }), CUT = [120, 90], CELL = 5, shots = [];
B.settle(p, 30);
for (let k = 0; k < 12; k += 1) {
  const px = B.shown(p), cut = new Uint32Array(CUT[0] * CUT[1]), x0 = (B.W - CUT[0]) >> 1, y0 = (B.H - CUT[1]) >> 1;
  for (let y = 0; y < CUT[1]; y += 1) cut.set(px.subarray((y + y0) * B.W + x0, (y + y0) * B.W + x0 + CUT[0]), y * CUT[0]);
  shots.push(cut); console.log(k, 'r', p.sky.pickR[it.n].toFixed(2));
  for (let n = 0; n < 2; n += 1) { p.act('wheel-out'); p.skip(30); p.draw(); }
}
const [w, h] = [CUT[0] * CELL, CUT[1] * CELL];
sharp({ create: { width: w * 4 + 12, height: (h + 4) * 3, channels: 3, background: '#fff' } }).composite(shots.reverse().map((s, i) => ({ input: B.rgb(s, CELL, CUT[0], CUT[1]), raw: { width: w, height: h, channels: 3 }, left: (i % 4) * (w + 4), top: Math.floor(i / 4) * (h + 4) }))).png().toFile(out).then(() => process.exit(0));
