// node strip.cjs <in.gif> <out.png> <n,n,...>: those frames of a gif, two thirds size, three across.
const sharp = require('sharp');
const [inp, out, list] = process.argv.slice(2);
(async () => {
  const ns = list.split(',').map(Number);
  const tiles = [];
  for (let i = 0; i < ns.length; i += 1) tiles.push({ input: await sharp(inp, { page: ns[i] }).resize(640, 360, { kernel: 'nearest' }).png().toBuffer(), left: (i % 3) * 644, top: Math.floor(i / 3) * 364 });
  await sharp({ create: { width: 1928, height: Math.ceil(ns.length / 3) * 364, channels: 3, background: '#888' } }).composite(tiles).png().toFile(out);
})();
