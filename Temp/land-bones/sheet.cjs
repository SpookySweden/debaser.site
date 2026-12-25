// The six pictures of look.cjs as one sheet, range left, dry right: node Temp/land-bones/sheet.cjs <folder> <out.png>
const sharp = require('sharp'), path = require('node:path'); const [dir, out] = process.argv.slice(2), [W, H] = [720, 360];
sharp({ create: { width: 2 * W + 6, height: 3 * H + 12, channels: 3, background: '#111' } }).composite(['range', 'dry'].flatMap((k, i) => [15000, 3000, 300].map((up, j) => ({ input: path.join(dir, `${k}-${up}.png`), left: i * (W + 6), top: j * (H + 6) })))).png({ palette: true }).toFile(out).then(() => console.log(out));
