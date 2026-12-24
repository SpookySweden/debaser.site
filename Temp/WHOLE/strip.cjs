/* Stills under one another with large words, for a phone: node Temp/WHOLE/strip.cjs <out.png> <width> "TITLE|line|line|file" ... */
'use strict';
const sharp = require(require.resolve('sharp', { paths: [__dirname, process.cwd(), 'C:/DRIVES/G/debaser.site'] }));
const [, , out, width, ...items] = process.argv, W = Number(width), esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
(async () => {
  let y = 0; const all = [];
  for (const it of items) {
    const parts = it.split('|'), file = parts.pop(), [title, ...lines] = parts, m = await sharp(file).metadata(), h = Math.round((W * m.height) / m.width), big = Math.round(W / 21), low = Math.round(W / 29), head = Math.round(big * 1.7), foot = Math.round(low * 1.42 * lines.length + low * 1.1);
    all.push({ input: Buffer.from(`<svg width="${W}" height="${head}"><text x="${W / 60}" y="${head * 0.72}" font-family="Verdana, Arial" font-weight="700" font-size="${big}" fill="#ffd27a">${esc(title)}</text></svg>`), left: 0, top: y });
    all.push({ input: await sharp(file).resize(W, h, { kernel: 'nearest' }).png().toBuffer(), left: 0, top: y + head });
    all.push({ input: Buffer.from(`<svg width="${W}" height="${foot}">${lines.map((l, i) => `<text x="${W / 60}" y="${low * 1.3 + i * low * 1.42}" font-family="Verdana, Arial" font-weight="${i ? 400 : 700}" font-size="${low}" fill="#f3eee4">${esc(l)}</text>`).join('')}</svg>`), left: 0, top: y + head + h });
    y += head + h + foot;
  }
  await sharp({ create: { width: W, height: y, channels: 3, background: '#0b0a10' } }).composite(all).png({ compressionLevel: 9 }).toFile(out);
})();
