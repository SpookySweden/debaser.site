/** Before and after, side by side: two folders of `draw.cjs`, the worlds that differ most first. node Temp/climate-first/pairs.cjs <before> <after> <out.png> [how many, 18] */
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'); const [, , was, now, out, many = 18] = process.argv;
(async () => {
  const all = [];
  for (const f of fs.readdirSync(was).filter((n) => n.endsWith('.png'))) { const [a, b] = await Promise.all([was, now].map((d) => sharp(path.join(d, f)).removeAlpha().raw().toBuffer({ resolveWithObject: true }))); let d = 0, on = 0; for (let i = 0; i < a.data.length; i += 3) { if (a.data[i] + a.data[i + 1] + a.data[i + 2] < 24) continue; on += 1; if (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2]) d += 1; } all.push({ f, apart: d / Math.max(1, on), size: a.info.width, ...JSON.parse(fs.readFileSync(path.join(was, f.replace('.png', '.json')), 'utf8')) }); }
  all.sort((a, b) => b.apart - a.apart); console.log(`PAIRS ${all.filter((a) => a.apart > 0.005).length} of ${all.length} worlds look another way`); for (const a of all) console.log(a.n + 1, a.id, a.kind, `${Math.round(a.apart * 100)} in 100 cells`);
  const list = all.slice(0, +many), P = list[0].size, C = Math.min(6, list.length), W = C * (P + 6), H = Math.ceil(list.length / C) * (2 * P + 26), parts = []; let svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">`;
  for (const [k, a] of list.entries()) { const X = (k % C) * (P + 6), Y = Math.floor(k / C) * (2 * P + 26); parts.push({ input: path.join(was, a.f), left: X, top: Y }, { input: path.join(now, a.f), left: X, top: Y + P }); svg += `<text x="${X + 6}" y="${Y + 2 * P + 16}" font-size="14" font-family="monospace" fill="#aab0b8">${a.id} today / new</text>`; }
  await sharp({ create: { width: W, height: H, channels: 3, background: '#0b0d10' } }).composite([...parts, { input: Buffer.from(`${svg}</svg>`), left: 0, top: 0 }]).png().toFile(out);
})();
