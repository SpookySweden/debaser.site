/*
 * Old and new, still for still: the picture of this branch beside the one of another checkout, the map and from inside.
 *   node Temp/SOUP-FAST/pairs.cjs --write out.bin --at 3:09,4:43 [--inside] [--turn a --pitch a] [--detail low] [--layer gases]     the pictures as they are, for the other
 *   node Temp/SOUP-FAST/pairs.cjs --against out.bin --at ... [--inside] [--png pair.png]   the same here: how unlike, and the pair (old left, new right)
 * Unlike: the picture softened over 5 by 5 cells (what an eye takes the dots for), in steps of 255: the mean, and the 99th of a hundred cells.
 */
'use strict';
const { opt, CW, CH, start, minuteOf, png, fs } = require('../SOUP-2/sky.cjs');
const inside = process.argv.includes('--inside');
const over = Object.fromEntries(['detail', 'layer'].filter((k) => opt(k) !== null).map((k) => [k, opt(k)]));
const run = inside ? require('../SOUP-2/close.cjs').close(over) : start(true, over);
if (!inside) for (let k = 0; k < 150; k += 1) run.frame(0.045);
// (`--run 24`: from the first moment on so many pictures, sixty a second at ten minutes a cycle, the head turning through the first two thirds and then still.)
const long = Number(opt('run') ?? 0);
const at = long > 0 ? Array.from({ length: long }, (_, k) => `${opt('at')} +${k}`) : opt('at').split(',');
const own = at.map((t, k) => long > 0 ? run.frame(minuteOf(opt('at')) + k / 36000, { yaw: 0.004 * Math.min(k, Math.floor((long * 2) / 3)) }) : run.frame(minuteOf(t), { yaw: Number(opt('turn') ?? 0), pitch: Number(opt('pitch') ?? 0) }));
if (opt('write') !== null) fs.writeFileSync(opt('write'), Buffer.concat(own.map((p) => Buffer.from(p.buffer))));
else {
  const all = fs.readFileSync(opt('against'));
  const size = CW * CH * 4;
  const sheet = new Uint32Array(CW * 2 * CH * at.length);
  own.forEach((p, n) => {
    const was = new Uint32Array(all.buffer.slice(all.byteOffset + n * size, all.byteOffset + (n + 1) * size));
    const off = [];
    for (let y = 2; y < CH - 2; y += 1) for (let x = 2; x < CW - 2; x += 1) {
      let most = 0;
      for (const c of [0, 8, 16]) {
        let d = 0;
        for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) { const i = (y + b) * CW + x + a; d += ((p[i] >>> c) & 255) - ((was[i] >>> c) & 255); }
        most = Math.max(most, Math.abs(d) / 25);
      }
      off.push(most);
    }
    off.sort((a, b) => a - b);
    console.log(`${inside ? 'inside' : 'map   '} ${at[n]}  unlike by ${(off.reduce((a, b) => a + b, 0) / off.length).toFixed(2)} in the mean, ${off[Math.floor(off.length * 0.99)].toFixed(1)} at the 99th`);
    for (let y = 0; y < CH; y += 1) { sheet.set(was.subarray(y * CW, y * CW + CW), (n * CH + y) * CW * 2); sheet.set(p.subarray(y * CW, y * CW + CW), (n * CH + y) * CW * 2 + CW); }
  });
  if (opt('png') !== null) png(opt('png'), sheet, CW * 2, CH * at.length);
}
