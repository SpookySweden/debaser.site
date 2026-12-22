/* node Temp/SPARKLE/still.cjs <file.png> <view> <zoom> <minutes,>: a look: without the sparkle and with it, side by side, a row a minute. */
const sharp = require('sharp');
const { load } = require('./kit.cjs'), { galaxy, enter, crop, rgb } = require('./sky.cjs');
const [file, view = 'whole', zoom = '0.7', minutes = '19', pitch = '-0.95', on = '30'] = process.argv.slice(2);
(async () => {
  const root = process.env.TREE || undefined;
  const trees = [load(root, 'off', ['cyclical/sparkle.ts', 'on: true', 'on: false']), load(root)];
  const of = galaxy(trees[1], Number(process.env.NTH || 0));
  console.log(JSON.stringify(of));
  const rows = minutes.split(',').map(Number), [w, h] = process.env.HIS ? [480, 270] : view === 'whole' ? [600, 600] : [240, 270], [pw, ph, px, gap] = [240, 270, 4, 2];
  const W = (pw * 2 + gap) * px, buf = Buffer.alloc(W * rows.length * (ph + gap) * px * 3, 255);
  for (const [r, at] of rows.entries()) for (const [c, K] of trees.entries()) {
    const v = enter(K, { dot: of.dot, at, w, h, view, zoom: +zoom, pitch: +pitch });
    let p; for (let k = 0; k < +on; k += 1) p = v.frame();
    const [hx, hy] = view === 'whole' ? v.heart() : [w / 2, h / 2];
    rgb(crop(p, w, h, hx - pw / 2, hy - ph / 2, pw, ph), K.ground, buf, (r * (ph + gap) * px * W + c * (pw + gap) * px) * 3, W * 3, pw, ph, px);
    console.log(at, 'p', v.g.outer.p.toFixed(3), 'age', (v.g.age ?? 0).toFixed(2), JSON.stringify(K.at('starfieldplus/draw-sparkle').sparkleSeen));
  }
  await sharp(buf, { raw: { width: W, height: rows.length * (ph + gap) * px, channels: 3 } }).png().toFile(file);
})();
