/* The first sheet: every look a row, large words, whole on the left, among the arms on the right. node Temp/GALAXY/sheet.cjs <folder> <out.png> [dot size 2] [plan json] */
'use strict';
const fs = require('node:fs'), sharp = require(require.resolve('sharp', { paths: [__dirname, 'C:/DRIVES/G/debaser.site'] }));
const [, , out, by = '2', planFile] = process.argv, k = Number(by), plan = JSON.parse(fs.readFileSync(planFile, 'utf8')), safe = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
(async () => {
  const W = 384 * k, H = 216 * k, pad = 20, C = plan.columns, head = plan.title ? 130 : 0, all = [], width = pad + C * (W + pad); let y = head;
  if (plan.title) all.push({ input: Buffer.from(`<svg width="${width}" height="${head}"><text x="${pad}" y="72" font-family="Arial" font-weight="700" font-size="58" fill="#fff">${safe(plan.title)}</text><text x="${pad}" y="114" font-family="Arial" font-size="30" fill="#cfc8d8">${safe(plan.under || '')}</text></svg>`), left: 0, top: 0 });
  for (const row of plan.rows) {
    const top = row.name ? (row.says ? 118 : 76) : 0;
    if (top) all.push({ input: Buffer.from(`<svg width="${width}" height="${top}"><text x="${pad}" y="58" font-family="Arial" font-weight="700" font-size="50" fill="${row.mine ? '#f6c35e' : '#fff'}">${safe(row.name)}</text><text x="${pad}" y="100" font-family="Arial" font-size="31" fill="#cfc8d8">${safe(row.says || '')}</text></svg>`), left: 0, top: y });
    for (const [c, pic] of row.pictures.entries()) {
      const left = pad + c * (W + pad); if (!pic) continue; const [file, words = ''] = pic.split('|');
      all.push({ input: await sharp(file).resize(W, H, { kernel: 'nearest' }).png().toBuffer(), left, top: y + top });
      let over = words ? `<text x="14" y="${H - 16}" font-family="Arial" font-weight="700" font-size="26" fill="#fff" stroke="#030705" stroke-width="5" paint-order="stroke">${safe(words)}</text>` : '';
      if (row.names) for (const n of JSON.parse(fs.readFileSync(file.replace(/-[a-z]+\.png$/, '-names.json'), 'utf8'))) if (n.x > 6 && n.y > 6 && n.x < 330 && n.y < 205) over += `<text x="${n.x * k + 14}" y="${n.y * k + 8}" font-family="Arial" font-weight="700" font-size="24" fill="#fff" stroke="#030705" stroke-width="5" paint-order="stroke">${safe(n.name)}</text>`;
      if (over) all.push({ input: Buffer.from(`<svg width="${W}" height="${H}">${over}</svg>`), left, top: y + top });
    }
    y += top + H + pad;
  }
  await sharp({ create: { width, height: y, channels: 3, background: '#110f16' } }).composite(all).png({ compressionLevel: 9 }).toFile(out); console.log(`${out}: ${width} x ${y}`);
})();
