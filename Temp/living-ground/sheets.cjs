// The sheets for Luke: node Temp/living-ground/sheets.cjs <folder of draw.cjs> <out folder> a,b,c
const sharp = require('sharp'); const path = require('node:path');
const { scenes } = require('./scenes.cjs');
const [dir, out, list] = process.argv.slice(2);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const label = (text, size, w, h, fill = '#fff', weight = 700) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#000"/><text x="36" y="${Math.round(h / 2 + size * 0.35)}" font-family="Arial" font-weight="${weight}" font-size="${size}" fill="${fill}">${esc(text)}</text></svg>`);
const pic = (f, w, h) => sharp(path.join(dir, f)).resize(w, h, { kernel: 'nearest' }).toBuffer();
const wrap = (s, n) => { const rows = ['']; for (const w of s.split(' ')) { const at = rows.length - 1; if ((rows[at] + ' ' + w).length > n) rows.push(w); else rows[at] = (rows[at] + ' ' + w).trim(); } return rows; };
(async () => {
  const all = list.split(',');
  const order = Object.keys(scenes);
  for (const s of all) {
    const n = order.indexOf(s) + 1; const sc = scenes[s];
    const rows = wrap(sc.cause, 74); const top = 140 + rows.length * 56 + 16;
    const parts = [{ input: label(`${n}  ${sc.title}`, 88, 1920, 140), left: 0, top: 0 }];
    rows.forEach((r, k) => parts.push({ input: label(r, 46, 1920, 56, '#ffe08a', 400), left: 0, top: 140 + k * 56 }));
    parts.push({ input: await pic(`${s}-near.png`, 1920, 1080), left: 0, top }, { input: label('FROM HIGH UP', 60, 1920, 90), left: 0, top: top + 1080 }, { input: await pic(`${s}-high.png`, 1920, 1080), left: 0, top: top + 1170 });
    await sharp({ create: { width: 1920, height: top + 2250, channels: 3, background: '#000' } }).composite(parts).png({ compressionLevel: 9, palette: true }).toFile(path.join(out, `${n}-${sc.title.toLowerCase().replace(/[^a-z]+/g, '-')}.png`));
  }
  const parts = []; const w = 960, h = 540, bar = 74;
  for (const [k, s] of all.entries()) { const x = (k % 2) * w, y = Math.floor(k / 2) * (h + bar); parts.push({ input: label(`${order.indexOf(s) + 1}  ${scenes[s].title}`, 42, w, bar), left: x, top: y }, { input: await pic(`${s}-near.png`, w, h), left: x, top: y + bar }); }
  await sharp({ create: { width: 1920, height: Math.ceil(all.length / 2) * (h + bar), channels: 3, background: '#000' } }).composite(parts).png({ compressionLevel: 9, palette: true }).toFile(path.join(out, '0-all-of-them.png'));
})();
