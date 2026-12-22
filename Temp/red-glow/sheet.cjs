/** A sheet: `node sheet.cjs <out> <columns> <cell width> <files...>`. */
const sharp = require('sharp');
const [out, cols, width, ...files] = process.argv.slice(2);
(async () => {
  const [c, w] = [Number(cols), Number(width)];
  const tiles = await Promise.all(files.map((f) => sharp(f).resize(w, null, { kernel: 'lanczos3' }).png().toBuffer({ resolveWithObject: true })));
  const h = tiles[0].info.height;
  const g = 8;
  await sharp({ create: { width: c * (w + g) - g, height: Math.ceil(files.length / c) * (h + g) - g, channels: 3, background: '#555' } })
    .composite(tiles.map((t, i) => ({ input: t.data, left: (i % c) * (w + g), top: Math.floor(i / c) * (h + g) }))).png().toFile(out);
})();
