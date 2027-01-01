/** How wide the glow of the sun ahead is in each still (dots): how far out the mean light round it is still a third over the far sky. node Temp/suns-motion/halo.cjs <folder> <name> ... */
const sharp = require('sharp'), path = require('node:path'), fs = require('node:fs');
(async () => { const [dir, ...names] = process.argv.slice(2); for (const name of names) { const at = fs.readdirSync(dir).map((d) => path.join(dir, d)).find((d) => fs.existsSync(path.join(d, `${name}-still-01.png`))), out = [];
  for (let k = 1; k <= 12; k += 1) { const { data, info } = await sharp(path.join(at, `${name}-still-${String(k).padStart(2, '0')}.png`)).extract({ left: 0, top: 44, width: 1200, height: 646 }).resize(600, 323, { kernel: 'nearest' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const red = (r) => { let s = 0, n = 0; for (let y = 0; y < 323; y += 1) for (let x = 0; x < 600; x += 1) { const d = Math.hypot(x - 298, y - 162); if (d >= r && d < r + 3) { const i = (y * 600 + x) * info.channels; s += data[i] - data[i + 2]; n += 1; } } return s / n; };
    const all = Array.from({ length: 33 }, (_, n) => red(n * 3)), far = (all[30] + all[31] + all[32]) / 3, top = (all[1] + all[2]) / 2; let r = 2; while (r < 32 && all[r] > far + (top - far) / 3) r += 1; out.push(`${r * 3}(${top.toFixed(0)}/${far.toFixed(0)})`); }
  console.log(name, out.join(' ')); } })();
