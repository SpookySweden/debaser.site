// The grown air as flat maps: ice+dust in inks, the whirl. node Temp/gas-way/see-air.cjs <out.png> seed turn [seed turn ...]
setTimeout(() => process.exit(3), 90_000).unref();
const { air, sharp } = require('./kit.cjs');
(async () => {
  const [out, ...rest] = process.argv.slice(2);
  const { w, h, cells } = air(+rest[0], +rest[1]);
  const raw = Buffer.alloc(w * h * 2 * 3);
  for (let i = 0; i < w * h; i += 1) {
    const a = cells[i * 4] / 255, b = cells[i * 4 + 1] / 255;
    for (let c = 0; c < 3; c += 1) { raw[i * 3 + c] = Math.min(255, 255 * (a * [1, .97, .9][c] * (1 - .35 * b) + (1 - a) * ([.55, .33, .2][c] * b + [.35, .4, .5][c] * (1 - b)))); raw[(w * h + i) * 3 + c] = cells[i * 4 + 2 + (c === 2 ? 1 : 0)]; }
  }
  await sharp(raw, { raw: { width: w, height: h * 2, channels: 3 } }).png().toFile(out);
})();
