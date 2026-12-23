// PAPER FITS: today's PAPER LAND as it is, one world after another, for the list of what can be read. Pictures only, 480 x 270 cells, two dots a cell.
//   node Temp/paper-fits/today.cjs <outdir> kind:nth:away[:sun[:c]] ...      (c: with clouds; n: with lights)
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { load, fly } = require('../terrain-readable/lib.cjs');
const { rgb } = require('../terrain-readable/film.cjs');
(async () => {
  const [dir, ...views] = process.argv.slice(2);
  fs.mkdirSync(dir, { recursive: true });
  const L = load({ bare: true });
  L.FIN.READ.on = true;
  L.PAPER.on = true;
  for (const v of views) {
    const [kind, nth, away, sun = '0.62', how = ''] = v.split(':');
    let px = null;
    const t = Date.now();
    try {
      fly(L, { kind, nth: Number(nth), away: Number(away), path: 'still', frames: 1, clouds: how.includes('c'), lights: how.includes('n'), sunHigh: Number(sun) }, (f) => { px = f.px.slice(); });
    } catch (e) { console.log(v, String(e.message)); continue; }
    for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = 0xff000000;
    await sharp(rgb(px, 480, 270, 2), { raw: { width: 960, height: 540, channels: 3 } }).png().toFile(path.join(dir, `${kind}_${nth}_${away}_${sun}${how}.png`));
    console.log(v, Date.now() - t, 'ms');
  }
})();
