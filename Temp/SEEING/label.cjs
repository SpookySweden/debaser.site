// Kept cells (`pictures.cjs`) under each other or side by side, large, each with a big name and a line under it, as a JPG for Luke.
//   node Temp/SEEING/label.cjs <out.jpg> <columns> <screen pixels a cell> "NAME|line|file.cells" ...
const fs = require('node:fs'); const sharp = require('sharp');
const [out, cols, big, ...each] = process.argv.slice(2); const [C, B] = [Number(cols), Number(big)]; const [W, H] = [600, 322]; const [w, h] = [W * B, H * B];
const [top, gap] = [92, 14]; const rows = Math.ceil(each.length / C); const all = [C * (w + gap) + gap, rows * (h + top) + gap];
const safe = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
(async () => {
  const place = (i) => [gap + (i % C) * (w + gap), Math.floor(i / C) * (h + top) + top];
  const tiles = await Promise.all(each.map(async (one, i) => { const b = fs.readFileSync(one.split('|')[2]); for (let n = 3; n < b.length; n += 4) b[n] = 255; return { input: await sharp(b, { raw: { width: W, height: H, channels: 4 } }).resize(w, h, { kernel: 'nearest' }).png().toBuffer(), left: place(i)[0], top: place(i)[1] }; }));
  const words = each.map((one, i) => { const [name, line] = one.split('|'); const [x, y] = place(i); return `<text x="${x}" y="${y - 46}" font-size="38" font-weight="bold">${safe(name)}</text><text x="${x}" y="${y - 14}" font-size="24" opacity="0.8">${safe(line)}</text>`; }).join('');
  await sharp({ create: { width: all[0], height: all[1], channels: 3, background: '#161616' } }).composite([...tiles, { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${all[0]}" height="${all[1]}"><g fill="#f2eee6" font-family="DejaVu Sans Mono, Consolas, monospace">${words}</g></svg>`), left: 0, top: 0 }]).jpeg({ quality: 86 }).toFile(out);
})();
