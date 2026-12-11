// Pictures from a folder, side by side: node Temp/omega-grand/montage.cjs <folder> <out.png> <columns> <width each> [names...]
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const [folder, out, columns, each, ...names] = process.argv.slice(2);
const files = (names.length > 0 ? names.map((n) => `${n}.png`) : fs.readdirSync(folder).filter((f) => f.endsWith('.png')).sort()).map((f) => path.join(folder, f));
(async () => {
  const w = Number(each);
  const h = Math.round((w * 9) / 16);
  const n = Number(columns);
  const parts = await Promise.all(files.map(async (f, k) => ({ input: await sharp(f).resize(w, h).png().toBuffer(), left: (k % n) * (w + 4), top: Math.floor(k / n) * (h + 4) })));
  await sharp({ create: { width: n * (w + 4) - 4, height: Math.ceil(files.length / n) * (h + 4) - 4, channels: 3, background: '#888' } }).composite(parts).png().toFile(out);
  console.log(files.map((f) => path.basename(f)).join(' | '));
})();
