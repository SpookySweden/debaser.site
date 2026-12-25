/** Stills laid beside each other, each with its number and a few words. node Temp/NEAR-WAYS/sheet.cjs <out.png> <columns> <width of each> <file>[=words] ... */
const sharp = require('sharp'), path = require('node:path');
const [out, cols, each, ...list] = process.argv.slice(2);
(async () => {
  const w = Number(each), h = Math.round((w * 323) / 600), bar = Math.max(20, Math.round(w / 18)), n = Number(cols), tiles = [];
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  for (let k = 0; k < list.length; k += 1) {
    const [file, words] = list[k].split('=');
    const x = (k % n) * (w + 6), y = Math.floor(k / n) * (h + bar + 6);
    tiles.push({ input: await sharp(file).resize(w, h, { kernel: w >= 600 ? 'nearest' : 'lanczos3' }).png().toBuffer(), left: x, top: y });
    tiles.push({ input: Buffer.from(`<svg width="${w}" height="${bar}"><text x="4" y="${bar - 6}" font-family="Consolas,DejaVu Sans Mono,monospace" font-size="${bar - 6}" font-weight="bold" fill="#ffd070">${esc(words ?? path.basename(file, '.png'))}</text></svg>`), left: x, top: y + h });
  }
  await sharp({ create: { width: n * (w + 6) - 6, height: Math.ceil(list.length / n) * (h + bar + 6), channels: 3, background: '#2a2a2a' } }).composite(tiles).png().toFile(out);
})();
