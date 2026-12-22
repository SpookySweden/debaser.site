// node frames.cjs <gif> <out.png> <frame ...>: frames out of a clip, side by side, to look at.
const sharp = require('sharp');
const [gif, out, ...list] = process.argv.slice(2);
(async () => {
  const parts = [];
  for (let i = 0; i < list.length; i += 1) parts.push({ input: await sharp(gif, { page: Number(list[i]) }).resize(960, 540, { kernel: 'nearest' }).png().toBuffer(), left: (i % 2) * 970, top: Math.floor(i / 2) * 550 });
  await sharp({ create: { width: 1930, height: Math.ceil(list.length / 2) * 550 - 10, channels: 3, background: '#000' } }).composite(parts).png().toFile(out);
})();
