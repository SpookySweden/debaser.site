// A sheet of pictures by path: node lay.cjs out.png <columns> <width of each> "file|label" ...   (labels large; none: no bar)
const sharp = require('sharp');
const [out, cols, w, ...items] = process.argv.slice(2);
(async () => {
  const C = Number(cols), W = Number(w), H = (W * 9) / 16, bar = items.some((i) => i.includes('|')) ? Math.round(W / 15) : 0;
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const parts = [];
  for (const [n, it] of items.entries()) {
    const [f, label] = it.split('|');
    const x = (n % C) * (W + 6), y = Math.floor(n / C) * (H + bar + 6);
    if (bar) parts.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${bar}"><rect width="100%" height="100%" fill="#000"/><text x="12" y="${Math.round(bar * 0.76)}" font-family="Arial" font-weight="700" font-size="${Math.round(bar * 0.7)}" fill="#fff">${esc(label ?? '')}</text></svg>`), left: x, top: y });
    parts.push({ input: await sharp(f).resize(W, H, { kernel: 'nearest' }).toBuffer(), left: x, top: y + bar });
  }
  await sharp({ create: { width: C * (W + 6) - 6, height: Math.ceil(items.length / C) * (H + bar + 6) - 6, channels: 3, background: '#000' } }).composite(parts).png({ compressionLevel: 9 }).toFile(out);
})();
