/* Stills side by side in one picture, whole and unshrunk: node Temp/light-stays/sheet.cjs <out.png> <across> <a.png> <b.png> ... (`--labels a|b|c`) */
'use strict';
const sharp = require('sharp'), path = require('node:path'), fs = require('node:fs');
const args = process.argv.slice(2), at = args.indexOf('--labels'), labels = at < 0 ? null : args.splice(at, 2)[1].split('|'), [out, n, ...files] = args, across = Number(n), foot = 22;
(async () => {
  const { width: w, height: h } = await sharp(files[0]).metadata(), rows = Math.ceil(files.length / across), parts = [];
  files.forEach((f, k) => { const left = (k % across) * (w + 6), top = Math.floor(k / across) * (h + foot); parts.push({ input: f, left, top }, { input: Buffer.from(`<svg width="${w}" height="${foot}"><text x="4" y="16" font-family="Arial" font-size="14" fill="#f6c35e">${labels?.[k] ?? path.basename(f, '.png')}</text></svg>`), left, top: top + h }); });
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  await sharp({ create: { width: across * (w + 6), height: rows * (h + foot), channels: 3, background: '#2a2833' } }).composite(parts).png({ compressionLevel: 9 }).toFile(out);
})();
