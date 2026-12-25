/** Some pictures out of a film's raw parts, on one sheet: node Temp/SUNS-LIVES/frames.cjs <folder> <name> <second> <second> ... */
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), sharp = require('sharp');
const [folder, name, ...at] = process.argv.slice(2), [W, H] = [480, 270], one = W * H * 3;
const parts = fs.readdirSync(folder).filter((f) => f.startsWith(`${name}-`) && f.endsWith('.gz')).sort((a, b) => parseInt(a.slice(name.length + 1), 10) - parseInt(b.slice(name.length + 1), 10));
const all = Buffer.concat(parts.map((f) => zlib.gunzipSync(fs.readFileSync(path.join(folder, f)))));
(async () => {
  const tiles = [];
  for (const [k, s] of at.entries()) { const n = Math.min(all.length / one - 1, Math.round(Number(s) * 30)); tiles.push({ input: await sharp(all.subarray(n * one, (n + 1) * one), { raw: { width: W, height: H, channels: 3 } }).resize(W * 2, H * 2, { kernel: 'nearest' }).png().toBuffer(), left: (k % 4) * (W * 2 + 4), top: Math.floor(k / 4) * (H * 2 + 4) }); }
  await sharp({ create: { width: 4 * (W * 2 + 4), height: Math.ceil(at.length / 4) * (H * 2 + 4), channels: 3, background: '#888' } }).composite(tiles).png().toFile(path.join(folder, `frames-${name}.png`));
  console.log(name, all.length / one, 'pictures');
})();
