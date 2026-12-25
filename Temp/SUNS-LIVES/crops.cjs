/** The middle of some pictures of films, large, a row a film: node Temp/SUNS-LIVES/crops.cjs <out.png> <name> <second,second..> <folder> ... */
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), sharp = require('sharp');
const [out, name, secs, ...folders] = process.argv.slice(2), [W, H] = [480, 270], one = W * H * 3, at = secs.split(',').map(Number), [cw, ch, big] = [200, 170, 3];
(async () => {
  const tiles = [];
  for (const [r, folder] of folders.entries()) {
    const all = Buffer.concat([0, 1].map((k) => zlib.gunzipSync(fs.readFileSync(path.join(folder, `${name}-${k}.gz`)))));
    for (const [c, s] of at.entries()) { const n = Math.round(s * 30); tiles.push({ input: await sharp(all.subarray(n * one, (n + 1) * one), { raw: { width: W, height: H, channels: 3 } }).extract({ left: (W - cw) >> 1, top: (H - ch) >> 1, width: cw, height: ch }).resize(cw * big, ch * big, { kernel: 'nearest' }).png().toBuffer(), left: c * (cw * big + 4), top: r * (ch * big + 4) }); }
  }
  await sharp({ create: { width: at.length * (cw * big + 4), height: folders.length * (ch * big + 4), channels: 3, background: '#888' } }).composite(tiles).png().toFile(out);
})();
