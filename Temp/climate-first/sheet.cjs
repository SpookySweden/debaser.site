// The worlds of try.sh on one sheet, a row a try. node Temp/climate-first/sheet.cjs <folder> <numbers by commas> <how many tries>
const sharp = require('sharp'); const [, , dir, ws, tries] = process.argv, P = 300, w = ws.split(','), all = [];
for (let v = 1; v <= +tries; v += 1) w.forEach((n, k) => all.push({ input: `${dir}/v${v}/w${n.padStart(2, '0')}.png`, left: k * (P + 6), top: (v - 1) * (P + 6) }));
sharp({ create: { width: w.length * (P + 6), height: +tries * (P + 6), channels: 3, background: '#333' } }).composite(all).png().toFile(`${dir}/sheet.png`);
