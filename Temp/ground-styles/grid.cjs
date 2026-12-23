// A contact sheet of draw.cjs's pictures, to judge by: node Temp/ground-styles/grid.cjs <folder> <out.png> 1,2,3 [views] [width of each]
const sharp = require('sharp');
const [dir, out, looks, views = 'green-low,sand-low,green-high,sand-high,green-orbit,sand-orbit', w = '640'] = process.argv.slice(2);
(async () => {
  const W = Number(w), H = (W * 9) / 16, vs = views.split(','), ls = looks.split(',');
  const parts = [];
  for (const [r, l] of ls.entries()) for (const [c, v] of vs.entries()) parts.push({ input: await sharp(`${dir}/${v}-${l}.png`).resize(W, H, { kernel: 'nearest' }).toBuffer(), left: c * (W + 4), top: r * (H + 4) });
  await sharp({ create: { width: vs.length * (W + 4), height: ls.length * (H + 4), channels: 3, background: '#fff' } }).composite(parts).png().toFile(out);
})();
