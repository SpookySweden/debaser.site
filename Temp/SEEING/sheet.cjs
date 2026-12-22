// The sixteen, from the cells `pictures.cjs` kept, with their names. node Temp/SEEING/sheet.cjs <folder of cells> <out.png> [big, 1 or 2]
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp');
const [from, out, big = '1'] = process.argv.slice(2); const B = Number(big); const [W, H] = [600, 322]; const [w, h] = [W * B, H * B];
const SCENES = [['web', 'THE WEB'], ['galaxy', 'A GALAXY'], ['nebula', 'A NEBULA'], ['star', 'A STAR']];
const LAYERS = [['natural', 'NATURAL', 'RED IS HYDROGEN'], ['gases', 'GASES', 'GOLD HYDROGEN, TEAL OXYGEN, RED SULPHUR'], ['heat', 'HEAT', 'DUST TURNS TO MIST, HIDDEN SUNS COME OUT'], ['weight', 'WEIGHT', 'NO LIGHT: WHERE THE WEIGHT IS']];
const [left, top, gap] = [44 * B, 56 * B, 8 * B]; const all = [left + 4 * (w + gap), top + 4 * (h + gap)];
const words = LAYERS.map(([, name, line], i) => `<text x="${left + i * (w + gap)}" y="${24 * B}" font-size="${20 * B}" font-weight="bold">${name}</text><text x="${left + i * (w + gap)}" y="${44 * B}" font-size="${14 * B}" opacity="0.75">${line}</text>`).join('') + SCENES.map(([, name], j) => `<text transform="translate(${28 * B} ${top + j * (h + gap) + h / 2}) rotate(-90)" text-anchor="middle" font-size="${18 * B}" font-weight="bold">${name}</text>`).join('');
(async () => {
  const tiles = []; for (const [j, [scene]] of SCENES.entries()) for (const [i, [layer]] of LAYERS.entries()) { const b = fs.readFileSync(path.join(from, scene + '-' + layer + '.cells')); for (let n = 3; n < b.length; n += 4) b[n] = 255; tiles.push({ input: await sharp(b, { raw: { width: W, height: H, channels: 4 } }).resize(w, h, { kernel: 'nearest' }).png().toBuffer(), left: left + i * (w + gap), top: top + j * (h + gap) }); }
  const text = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${all[0]}" height="${all[1]}"><g fill="#e6e1ee" font-family="Consolas, monospace">${words}</g></svg>`);
  await sharp({ create: { width: all[0], height: all[1], channels: 3, background: '#121212' } }).composite([...tiles, { input: text, left: 0, top: 0 }]).png().toFile(out);
})();
