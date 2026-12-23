// Pairs next to one another at half size, for a quick look: node wall.cjs a,b,c out.png
const sharp = require('sharp'); const [list, out] = process.argv.slice(2); const a = list.split(',');
(async () => { const W = 960, H = 1086; await sharp({ create: { width: W * a.length, height: H, channels: 3, background: '#000' } }).composite(a.map((s, i) => ({ input: `${process.env.DIR ?? 'Temp/living-ground/out'}/pair-${s}.png`, left: i * W, top: 0 }))).png().toFile(out); })();
