/* Pictures side by side with large words: node Temp/WHOLE/sheet.cjs <out.png> <columns> <cell width> "LABEL|file" ... */
'use strict';
const sharp = require(require.resolve('sharp', { paths: [__dirname, 'C:/DRIVES/G/debaser.site'] }));
const [, , out, cols, width, ...items] = process.argv;
(async () => {
  const W = Number(width), C = Number(cols), pad = 14, top = 58;
  const parts = await Promise.all(items.map(async (it) => { const [label, file] = it.split('|'); const m = await sharp(file).metadata(); const h = Math.round((W * m.height) / m.width); return { label, h, img: await sharp(file).resize(W, h, { kernel: m.width >= W ? 'lanczos3' : 'nearest' }).png().toBuffer() }; }));
  const h = Math.max(...parts.map((p) => p.h)), rows = Math.ceil(parts.length / C), all = [];
  parts.forEach((p, i) => { const left = pad + (i % C) * (W + pad), y = pad + Math.floor(i / C) * (h + top + pad); all.push({ input: Buffer.from(`<svg width="${W}" height="${top}"><text x="2" y="42" font-family="Arial" font-weight="700" font-size="${Math.min(40, Math.round(W / 16))}" fill="#fff">${p.label.replace(/&/g, '&amp;')}</text></svg>`), left, top: y }, { input: p.img, left, top: y + top }); });
  await sharp({ create: { width: pad + C * (W + pad), height: pad + rows * (h + top + pad), channels: 3, background: '#26222c' } }).composite(all).png({ compressionLevel: 9 }).toFile(out);
})();
