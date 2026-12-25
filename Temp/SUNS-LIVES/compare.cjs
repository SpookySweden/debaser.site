/** Rows of several stills sheets (4 across, 2 down) under each other, the same moments of each: node Temp/SUNS-LIVES/compare.cjs <out.png> <moment,moment..> <sheet.png> ... */
const sharp = require('sharp');
const [out, which, ...files] = process.argv.slice(2), at = which.split(',').map(Number), [W, H] = [964, 544], half = [480, 270];
(async () => {
  const tiles = [];
  for (const [r, f] of files.entries()) for (const [c, k] of at.entries()) tiles.push({ input: await sharp(f).extract({ left: (k % 4) * W, top: Math.floor(k / 4) * H, width: 960, height: 540 }).resize(half[0], half[1], { kernel: 'nearest' }).png().toBuffer(), left: c * (half[0] + 4), top: r * (half[1] + 4) });
  await sharp({ create: { width: at.length * (half[0] + 4), height: files.length * (half[1] + 4), channels: 3, background: '#888' } }).composite(tiles).png().toFile(out);
})();
