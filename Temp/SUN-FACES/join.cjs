/** Pictures side by side: node Temp/SUN-FACES/join.cjs <out.png> <cols> <scale> <a.png> <b.png> ... (each cut to CUT=w,h round its middle) */
const sharp = require('sharp');
const [out, cols, k, ...files] = process.argv.slice(2);
const [w, h] = (process.env.CUT || '480,270').split(',').map(Number);
(async () => {
  const tiles = [];
  for (let n = 0; n < files.length; n += 1) tiles.push({ input: await sharp(files[n]).extract({ left: (480 - w) >> 1, top: (270 - h) >> 1, width: w, height: h }).resize(w * k, h * k, { kernel: 'nearest' }).png().toBuffer(), left: (n % cols) * (w * k + 4), top: Math.floor(n / cols) * (h * k + 4) });
  await sharp({ create: { width: cols * (w * k + 4), height: Math.ceil(files.length / cols) * (h * k + 4), channels: 3, background: '#888' } }).composite(tiles).png().toFile(out);
})();
