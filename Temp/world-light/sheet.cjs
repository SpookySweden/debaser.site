/* eslint-disable */
// ONE LIGHT: draw.cjs's pictures on one sheet, near-black, two worlds to a row, each today on the left and one light on the right. node Temp/world-light/sheet.cjs <folder of the pictures> <sheet.png>
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp');
const [from, to] = process.argv.slice(2);
const files = []; const walk = (d) => { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) walk(p); else files.push(p); } }; walk(from);
const NAMES = ['green', 'ocean', 'desert', 'ice', 'volcanic', 'airless', 'dyed', 'two-suns'];
(async () => {
  const { width: S } = await sharp(files.find((f) => f.endsWith('-was.png'))).metadata();
  const gap = 24; const head = 44; const W = 4 * S + 5 * gap; const rows = Math.ceil(NAMES.length / 2); const H = rows * (S + head + gap) + gap;
  const parts = []; let svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">`;
  NAMES.forEach((name, n) => {
    ['was', 'one'].forEach((side, k) => {
      const f = files.find((p) => path.basename(p) === `${name}-${side}.png`); const X = gap + ((n % 2) * 2 + k) * (S + gap); const Y = gap + Math.floor(n / 2) * (S + head + gap);
      if (!f) { console.log('missing', name, side); return; }
      parts.push({ input: f, left: X, top: Y + head });
      svg += `<text x="${X + 6}" y="${Y + 30}" font-family="Consolas, monospace" font-size="26" fill="#b9b2a4">${name.replace('-', ' ')}: ${k ? 'one light' : 'today'}</text>`;
    });
  });
  await sharp({ create: { width: W, height: H, channels: 3, background: '#0b0d10' } }).composite([...parts, { input: Buffer.from(`${svg}</svg>`), left: 0, top: 0 }]).png().toFile(to);
  console.log(to, W, 'x', H);
})();
