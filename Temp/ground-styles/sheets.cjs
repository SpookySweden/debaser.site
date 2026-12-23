// The sheets for Luke: node Temp/ground-styles/sheets.cjs <folder of draw.cjs --scale 2> <out folder> 1,2,3 [--overview]
const sharp = require('sharp');
const path = require('node:path');
const { load } = require('../terrain-readable/lib.cjs');
const [dir, out, list] = process.argv.slice(2);
const LOOKS = load({ styles: true }).looks;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const label = (text, size, w, h, fill = '#fff', bg = '#000', weight = 700) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${bg}"/><text x="${Math.round(size * 0.4)}" y="${Math.round(h / 2 + size * 0.35)}" font-family="Arial" font-weight="${weight}" font-size="${size}" fill="${fill}">${esc(text)}</text></svg>`);
const pic = (f, w, h) => sharp(path.join(dir, f)).resize(w, h, { kernel: 'nearest' }).toBuffer();
const wrap = (s, n) => { const rows = ['']; for (const w of s.split(' ')) { if ((rows[rows.length - 1] + ' ' + w).length > n) rows.push(w); else rows[rows.length - 1] = (rows[rows.length - 1] + ' ' + w).trim(); } return rows; };
(async () => {
  const nums = list.split(',').map(Number);
  if (process.argv.includes('--overview')) {
    const w = 640, h = 360, bar = 64, cols = 3;
    const parts = [];
    for (const [n, k] of nums.entries()) {
      const x = (n % cols) * w, y = Math.floor(n / cols) * (h + h / 2 + bar);
      parts.push({ input: label(`${k}  ${LOOKS[k - 1].name}`, 40, w, bar), left: x, top: y });
      parts.push({ input: await pic(`green-low-${k}.png`, w, h), left: x, top: y + bar });
      parts.push({ input: await pic(`sand-high-${k}.png`, w / 2, h / 2), left: x, top: y + bar + h });
      parts.push({ input: await pic(`green-orbit-${k}.png`, w / 2, h / 2), left: x + w / 2, top: y + bar + h });
    }
    await sharp({ create: { width: cols * w, height: Math.ceil(nums.length / cols) * (h + h / 2 + bar), channels: 3, background: '#000' } }).composite(parts).png({ compressionLevel: 9 }).toFile(path.join(out, 'overview.png'));
    return;
  }
  for (const k of nums) {
    const { name, law } = LOOKS[k - 1];
    const rows = wrap(law.replace(/^./, (c) => c.toUpperCase()) + '.', 92);
    const top = 130 + rows.length * 46 + 14;
    const parts = [{ input: label(`${k}  ${name}`, 100, 1920, 130), left: 0, top: 0 }];
    for (const [n, r] of rows.entries()) parts.push({ input: label(r, 36, 1920, 46, '#ffe08a', '#000', 400), left: 0, top: 130 + n * 46 });
    for (const [r, at] of ['low', 'high', 'orbit'].entries()) for (const [c, w] of ['green', 'sand'].entries()) parts.push({ input: await pic(`${w}-${at}-${k}.png`, 960, 540), left: c * 960, top: top + r * 546 });
    const file = path.join(out, `${String(k).padStart(2, '0')}-${name.toLowerCase().replace(/[^a-z]+/g, '-')}.png`);
    await sharp({ create: { width: 1920, height: top + 3 * 546 - 6, channels: 3, background: '#000' } }).composite(parts).png({ compressionLevel: 9 }).toFile(file);
    console.log(file);
  }
})();
