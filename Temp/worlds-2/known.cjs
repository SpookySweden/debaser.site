/**
 * THE TRUE TEST's sheet: twenty of the fifty (every second or third: 2 4 7 9 12 ... 49), drawn `turned` by draw.cjs, shuffled, lettered A to T, no numbers; the key in a text file of its own.
 *   node Temp/worlds-2/known.cjs <folder of the turned pictures> <picture to write> <key to write, or -> [seed of the shuffle]
 */
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp'); const [from, out, key, seed = '7'] = process.argv.slice(2);
const list = Array.from({ length: 10 }, (_, k) => [2 + 5 * k, 4 + 5 * k]).flat(); let s = +seed; const random = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return ((s >>> 8) & 0xffff) / 65536; }; for (let n = 0; n < 9; n += 1) random();
for (let n = list.length - 1; n > 0; n -= 1) { const k = Math.floor(random() * (n + 1)); [list[n], list[k]] = [list[k], list[n]]; }
(async () => { const [S, P, gap, C] = [240, 208, 6, 5]; const W = C * (P + gap) + gap, H = 4 * (P + gap + 18) + gap; const parts = []; let svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">`;
  for (const [k, n] of list.entries()) { const { data } = await sharp(path.join(from, `w${String(n - 1).padStart(2, '0')}.png`)).removeAlpha().raw().toBuffer({ resolveWithObject: true }); for (let i = 0; i < data.length; i += 3) if (data[i] + data[i + 1] + data[i + 2] < 24) [data[i], data[i + 1], data[i + 2]] = [11, 13, 16];
    const X = gap + (k % C) * (P + gap), Y = gap + Math.floor(k / C) * (P + gap + 18); parts.push({ input: await sharp(data, { raw: { width: S, height: S, channels: 3 } }).extract({ left: 16, top: 16, width: P, height: P }).png().toBuffer(), left: X, top: Y }); svg += `<text x="${X + 4}" y="${Y + P + 14}" font-size="15" font-family="monospace" fill="#8a8f98">${String.fromCharCode(65 + k)}</text>`; }
  await sharp({ create: { width: W, height: H, channels: 3, background: '#0b0d10' } }).composite([...parts, { input: Buffer.from(`${svg}</svg>`), left: 0, top: 0 }]).png().toFile(out);
  if (key !== '-') fs.writeFileSync(key, `${list.map((n, k) => `${String.fromCharCode(65 + k)} ${n}`).join('\n')}\n`); })();
