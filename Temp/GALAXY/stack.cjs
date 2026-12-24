/* Pictures one under another or side by side, with large words: node Temp/GALAXY/stack.cjs <out.png> <columns> <cell width> "LABEL|file[|line two]" ... */
'use strict';
const sharp = require(require.resolve('sharp', { paths: [__dirname, 'C:/DRIVES/G/debaser.site'] }));
const [, , out, cols, width, ...items] = process.argv, safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
(async () => {
  const W = Number(width), C = Number(cols), pad = 14, two = items.some((i) => i.split('|')[2]), top = items.some((i) => i.split('|')[0]) ? (two ? 100 : 58) : 0;
  const parts = await Promise.all(items.map(async (it) => { const [label, file, more = ''] = it.split('|'); const m = await sharp(file).metadata(); return { label, more, h: Math.round((W * m.height) / m.width), img: await sharp(file).resize(W, null, { kernel: m.width >= W ? 'lanczos3' : 'nearest' }).png().toBuffer() }; }));
  const h = Math.max(...parts.map((p) => p.h)), rows = Math.ceil(parts.length / C), all = [];
  parts.forEach((p, i) => { const left = pad + (i % C) * (W + pad), y = pad + Math.floor(i / C) * (h + top + pad); if (top) all.push({ input: Buffer.from(`<svg width="${W}" height="${top}"><text x="2" y="42" font-family="Arial" font-weight="700" font-size="40" fill="#fff">${safe(p.label)}</text><text x="2" y="84" font-family="Arial" font-size="30" fill="#cfc8d8">${safe(p.more)}</text></svg>`), left, top: y }); all.push({ input: p.img, left, top: y + top }); });
  await sharp({ create: { width: pad + C * (W + pad), height: pad + rows * (h + top + pad), channels: 3, background: '#17141c' } }).composite(all).png({ compressionLevel: 9 }).toFile(out);
})();
