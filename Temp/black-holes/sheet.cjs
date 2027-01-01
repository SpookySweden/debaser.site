// Puts crops of stills side by side, to be looked at in one go. node Temp/black-holes/sheet.cjs <out.png> <across> <x,y,w,h> <png> [...]
'use strict';
const path = require('node:path');
const sharp = require(require.resolve('sharp', { paths: [__dirname, path.join(__dirname, '../../../../..')] }));
const [out, across, box, ...files] = process.argv.slice(2);
const [left, top, width, height] = box.split(',').map(Number);
(async () => {
  const cols = Number(across);
  const all = await Promise.all(files.map(async (f, n) => ({ input: await sharp(f).extract({ left, top, width, height }).png().toBuffer(), left: (n % cols) * (width + 4), top: Math.floor(n / cols) * (height + 4) })));
  await sharp({ create: { width: cols * (width + 4), height: Math.ceil(files.length / cols) * (height + 4), channels: 3, background: '#505050' } }).composite(all).png().toFile(out);
})();
