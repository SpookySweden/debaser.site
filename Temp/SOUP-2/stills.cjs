/* Moments of the default hour as one picture:  node Temp/SOUP-2/stills.cjs --still out.png --at 3:00,3:30 [--cols 2] [--off] [--close: beside a star] */
'use strict';
const { opt, CW, CH, start, minuteOf, luma, png } = require('./sky.cjs');
if (opt('still') !== null) {
  const run = process.argv.includes('--close') ? require('./close.cjs').close() : start(!process.argv.includes('--off'));
  const at = opt('at').split(',').map(minuteOf);
  const cols = Number(opt('cols') ?? 2);
  const sheet = new Uint32Array(CW * cols * CH * Math.ceil(at.length / cols));
  at.forEach((f, n) => {
    const p = run.frame(f);
    let sum = 0;
    for (const c of p) sum += luma(c);
    console.log(opt('at').split(',')[n], 'mean light', (sum / p.length / 255).toFixed(3));
    for (let y = 0; y < CH; y += 1) sheet.set(p.subarray(y * CW, y * CW + CW), (Math.floor(n / cols) * CH + y) * CW * cols + (n % cols) * CW);
  });
  png(opt('still'), sheet, CW * cols, CH * Math.ceil(at.length / cols));
}
