/** Rides of `stretch.cjs` one under the other, the stills matched by how far off the sun is.   node Temp/the-sky/stretch-strip.cjs <out.png> <from, light-years> <to> <ride folder> [<ride folder> ...] */
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
const [out, from, to, ...dirs] = process.argv.slice(2), [TW, TH, HEAD] = [300, 162, 16];
(async () => {
  const all = dirs.map((d) => ({ d, rows: JSON.parse(fs.readFileSync(path.join(d, 'rows.json'), 'utf8')).rows.filter((r) => r.way !== 'out') })), step = 1.25, stops = [];
  for (let v = Number(from); v > Number(to); v /= step) stops.push(v);
  const across = Math.min(stops.length, 6), bands = Math.ceil(stops.length / across), parts = [];
  for (let b = 0; b < bands; b += 1) for (let x = 0; x < across; x += 1) for (let k = 0; k < all.length; k += 1) {
    const at = stops[b * across + x]; if (at === undefined) continue;
    const r = all[k].rows.reduce((a, c) => (Math.abs(Math.log(Math.max(1, c.off) / at)) < Math.abs(Math.log(Math.max(1, a.off) / at)) ? c : a));
    const say = `<svg width="${TW}" height="${HEAD}"><rect width="100%" height="100%" fill="#222"/><text x="3" y="12" font-family="monospace" font-size="10" fill="#ddd">${path.basename(all[k].d)} ${r.n}: ${r.off} ly, light ${r.light.toFixed(1)}</text></svg>`;
    const [left, top] = [x * TW, (b * all.length + k) * (TH + HEAD) + b * 10];
    parts.push({ input: Buffer.from(say), left, top }, { input: await sharp(path.join(all[k].d, r.file)).resize(TW, TH, { kernel: 'lanczos3' }).png().toBuffer(), left, top: top + HEAD });
  }
  await sharp({ create: { width: across * TW, height: bands * (all.length * (TH + HEAD) + 10), channels: 3, background: '#000' } }).composite(parts).png().toFile(out);
})();
