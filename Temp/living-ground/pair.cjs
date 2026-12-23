// Two pictures a scene side by side, for looking at: node Temp/living-ground/pair.cjs <folder> <out folder> a,b
const sharp = require('sharp');
const path = require('node:path');
const [dir, out, list] = process.argv.slice(2);
(async () => { for (const s of list.split(',')) await sharp({ create: { width: 960, height: 1086, channels: 3, background: '#000' } }).composite([{ input: path.join(dir, `${s}-near.png`), left: 0, top: 0 }, { input: path.join(dir, `${s}-high.png`), left: 0, top: 546 }]).png().toFile(path.join(out, `pair-${s}.png`)); })();
