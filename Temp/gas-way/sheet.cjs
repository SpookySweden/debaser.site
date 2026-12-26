// A FILM LOOKED THROUGH: every n-th picture of its file, four to a sheet, each some 990 wide, with its second and its faults written under it; and which pictures changed the most against the last.
//   node Temp/gas-way/sheet.cjs <film.mp4> <out folder> [every n-th, 10] [from second, 0] [to second, the end]
setTimeout(() => process.exit(3), 170_000).unref();
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'), F = require('./faults.cjs');
const [film, out, every = '10', first = '0', last = 'Infinity'] = process.argv.slice(2), [W, H, WIDE, TALL] = [600, 323, 990, 533];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const leaps = []; let before = null, parts = [], from = 0, sheets = 0;
  const lay = async (f) => {
    if (parts.length === 0) return;
    const file = path.join(out, `s${String(Math.round((from / 30) * 100)).padStart(4, '0')}.png`);
    await sharp({ create: { width: WIDE * 2 + 10, height: (TALL + 24) * 2, channels: 3, background: '#08080a' } }).composite(parts).png({ palette: true }).toFile(file);
    console.log(file, `${(from / 30).toFixed(2)} to ${(f / 30).toFixed(2)} s`); parts = []; sheets += 1;
  };
  let shown = 0;
  await F.readFilm(film, async (f, px) => {
    // (Its light evened over squares of four, a turn of the pattern: what is left is what one sees change.)
    const l = F.light(px), now = new Float32Array((W >> 2) * (H >> 2)); for (let y = 0; y < (H >> 2) * 4; y += 1) for (let x = 0; x < W; x += 1) now[(y >> 2) * (W >> 2) + (x >> 2)] += l[y * W + x] / 16;
    let change = 0; if (before !== null) { for (let i = 0; i < now.length; i += 1) change += Math.abs(now[i] - before[i]) / now.length; leaps.push([f, change]); } before = now;
    if (f % +every !== 0 || f < +first * 30 || f > +last * 30) return;
    if (parts.length === 0) from = f;
    const n = parts.length / 2, left = (n % 2) * (WIDE + 10), top = (n >> 1) * (TALL + 24), text = `${(f / 30).toFixed(2)} s (picture ${f}): ${F.uprights(px, W, H).length} upright runs, ${F.lone(px, W, Math.floor(H / 3))} lone dots in the sky, changed ${change.toFixed(1)}`;
    parts.push({ input: await sharp(Buffer.from(px.buffer), { raw: { width: W, height: H, channels: 4 } }).removeAlpha().resize(WIDE, TALL, { kernel: 'nearest' }).png().toBuffer(), left, top }, { input: Buffer.from(`<svg width="${WIDE}" height="24"><text x="4" y="17" font-family="DejaVu Sans Mono, monospace" font-size="14" fill="#bbb">${text}</text></svg>`), left, top: top + TALL });
    shown = f; if (parts.length === 8) await lay(f);
  });
  await lay(shown);
  console.log(`${sheets} sheets. The pictures that changed the most against the last (0 to 255):`);
  // (Over the two beside it: a leap stands out, a fast way down doesn't.)
  const over = leaps.map(([f, c], i) => [f, c, c - Math.max(leaps[i - 1]?.[1] ?? 0, leaps[i + 1]?.[1] ?? 0)]);
  console.log(`  by all: ${[...over].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([f, c]) => `${(f / 30).toFixed(2)} s ${c.toFixed(1)}`).join(', ')}`);
  console.log(`  over both their neighbours: ${[...over].sort((a, b) => b[2] - a[2]).slice(0, 12).map(([f, c, o]) => `${(f / 30).toFixed(2)} s ${c.toFixed(1)} (+${o.toFixed(1)})`).join(', ')}`);
})();
