/* Large sheets for Luke, with plain labels: node labels.cjs <out.jpg> <cols> "<title>" <pic.png>="<label>" ... */
const sharp = require('sharp');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
(async () => {
  const [out, colsText, title, ...pairs] = process.argv.slice(2);
  const pics = pairs.map((p) => { const at = p.indexOf('='); return [p.slice(0, at), p.slice(at + 1)]; });
  const wide = 1200, cols = Number(colsText), gap = 14, head = 110, under = 84;
  const first = await sharp(pics[0][0]).metadata(), high = Math.round((wide * first.height) / first.width), rows = Math.ceil(pics.length / cols);
  const W = cols * wide + (cols - 1) * gap, H = head + rows * (high + under + gap);
  const text = [`<text x="24" y="76" font-size="60" font-weight="bold">${esc(title)}</text>`];
  const laid = [];
  for (let n = 0; n < pics.length; n += 1) {
    const left = (n % cols) * (wide + gap), top = head + Math.floor(n / cols) * (high + under + gap);
    laid.push({ input: await sharp(pics[n][0]).resize(wide, high, { kernel: 'nearest' }).toBuffer(), left, top });
    text.push(`<text x="${left + 24}" y="${top + high + 58}" font-size="46" font-weight="bold">${esc(pics[n][1])}</text>`);
  }
  laid.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><g fill="#fff" font-family="Arial">${text.join('')}</g></svg>`), left: 0, top: 0 });
  await sharp({ create: { width: W, height: H, channels: 3, background: '#26262b' } }).composite(laid).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toFile(out);
})();
