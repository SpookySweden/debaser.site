// node widesheet.cjs <out.png>: the widest view before and after, from two pictures of wide.cjs's: pics/w0.png (the far light
// as it was first built, its right column; kept from then) and pics/w-after.png (now), both at 0.2 and 0.4 of a cycle.
const path = require('node:path');
const sharp = require('sharp');
const pics = path.join(__dirname, 'pics');
const out = process.argv[2];
const label = (big, small) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="56"><text x="6" y="24" font-family="Consolas, monospace" font-size="24" font-weight="700" fill="#f5f1ff">${big}</text><text x="6" y="47" font-family="Consolas, monospace" font-size="18" fill="#a9a4b8">${small}</text></svg>`);
(async () => {
  const cut = (file, left, top) => sharp(path.join(pics, file)).extract({ left, top, width: 1280, height: 720 }).png().toBuffer();
  const tiles = [];
  const words = [['a fifth of the way through a cycle: the galaxies still young', 0], ['two fifths: every galaxy alight, the first black holes', 726]];
  for (let r = 0; r < 2; r += 1) {
    const top = r * 786;
    tiles.push({ input: label('BEFORE', words[r][0]), left: 0, top: top + 4 }, { input: label('AFTER', 'the same moment; the threads picked out by the light bent along them'), left: 1290, top: top + 4 });
    tiles.push({ input: await cut('w0.png', 1286, words[r][1]), left: 0, top: top + 62 }, { input: await cut('w-after.png', 0, words[r][1]), left: 1290, top: top + 62 });
  }
  await sharp({ create: { width: 2570, height: 1572 - 4, channels: 3, background: '#17141f' } }).composite(tiles).png({ compressionLevel: 9 }).toFile(out);
})();
