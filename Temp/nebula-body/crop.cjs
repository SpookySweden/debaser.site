/* The same picture out of several films' sheets, one under the other: node Temp/nebula-body/crop.cjs <out.png> <sheet no> <row> <from column> <count> <film folder>... */
const sharp = require('sharp'), path = require('node:path');
(async () => {
  const [out, sheet, row, from, count, ...films] = process.argv.slice(2), n = Number(count), list = [];
  let W = 0, H = 0;
  for (const [k, f] of films.entries()) {
    const file = path.join(f, 'nebula-slow', `look-0${sheet}.png`), m = await sharp(file).metadata(), w = Math.floor((m.width + 4) / 5), h = Math.round(w * 274 / 484);
    const at = { left: Number(from) * w, top: Number(row) * h, width: Math.min(n * w, m.width - Number(from) * w), height: Math.min(h, m.height - Number(row) * h) };
    W = at.width; H = h; list.push({ input: await sharp(file).extract(at).png().toBuffer(), left: 0, top: k * h });
  }
  await sharp({ create: { width: W, height: H * films.length, channels: 3, background: '#444' } }).composite(list).png().toFile(out);
})();
