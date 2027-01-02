#!/usr/bin/env node
/**
 * NO STEP OF THE ROAD IS BLACK: of a hundred points of the sky in a picture of the page, how many are lit (the corner, the ruler and the bars left out). Asked by `drive-omega-whole.cjs --road` at every picture.
 * node scripts/omega-lit.cjs <folder>: of every picture there; red if one is dark.
 */
const fs = require('node:fs');
const path = require('node:path');
/** Fewer than so many in a hundred is a black sky: the emptiest map of a place has three times as many. */
const LEAST = 0.15;
async function litOf(picture) {
  const { data, info } = await require('sharp')(picture).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let [lit, all] = [0, 0];
  for (let y = Math.round(info.height * 0.08); y < info.height * 0.77; y += 2) {
    for (let x = Math.round(info.width * 0.02); x < info.width * 0.92; x += 2) {
      const o = (y * info.width + x) * info.channels;
      all += 1;
      if (data[o] + data[o + 1] + data[o + 2] > 60) lit += 1;
    }
  }
  return (100 * lit) / all;
}
module.exports = { litOf, LEAST };
if (require.main === module) {
  (async () => {
    let red = 0;
    for (const file of fs.readdirSync(process.argv[2]).filter((f) => f.endsWith('.png'))) {
      const lit = await litOf(path.join(process.argv[2], file));
      if (lit < LEAST) red += 1;
      console.log(`${lit < LEAST ? 'BLACK' : 'lit  '} ${lit.toFixed(2).padStart(6)} ${file}`);
    }
    process.exit(red > 0 ? 1 : 0);
  })();
}
