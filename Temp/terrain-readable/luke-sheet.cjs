// Luke's still sheet: before over after, large, low and from orbit, for an ice and a temperate world.  node Temp/terrain-readable/luke-sheet.cjs out.png
const sharp = require('sharp');
const { load, fly, BEFORE } = require('./lib.cjs');
const { rgb } = require('./film.cjs');
(async () => {
  const S = 3;
  const [W, H] = [480 * S, 270 * S];
  const cols = [['ice', 1, 2.0, 'ICE, FROM ORBIT'], ['ice', 1, 1.012, 'ICE, LOW'], ['temperate', 0, 1.5, 'TEMPERATE, FROM ORBIT'], ['temperate', 0, 1.012, 'TEMPERATE, LOW']];
  const parts = [];
  const sides = [['BEFORE', load({ rev: BEFORE })], ['AFTER', load()]];
  for (let c = 0; c < cols.length; c += 1) for (let r = 0; r < 2; r += 1) {
    const [kind, nth, away, words] = cols[c];
    let px = null;
    fly(sides[r][1], { kind, nth, away, path: 'still', frames: 1 }, (f) => { px = f.px.slice(); });
    const [left, top] = [r * (W + 12), c * (H + 12)];
    parts.push({ input: rgb(px, 480, 270, S), raw: { width: W, height: H, channels: 3 }, left, top });
    const said = `${sides[r][0]}: ${words}`;
    parts.push({ input: Buffer.from(`<svg width="${said.length * 27 + 40}" height="64"><rect width="100%" height="100%" fill="black"/><text x="20" y="45" font-family="monospace" font-weight="bold" font-size="42" fill="white">${said}</text></svg>`), left: left + 16, top: top + 16 });
  }
  await sharp({ create: { width: 2 * W + 12, height: cols.length * (H + 12) - 12, channels: 3, background: '#fff' } }).composite(parts).png({ palette: true }).toFile(process.argv[2]);
})();
