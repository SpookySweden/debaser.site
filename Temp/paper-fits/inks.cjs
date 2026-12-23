// PAPER FITS: the inks, by what lies there, and their three lights. One table: the drawing, the contrast sheet and the brief all read it.
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const unlin = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
const light = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const ratio = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
/** The ladder: every ink's own lightness is part of what it says. Order is the contest's, then what is not alive. */
const INKS = {
  SOIL: [146, 98, 72], CRUST: [196, 176, 116], MOSS: [118, 124, 116], GRASS: [112, 158, 66], NEEDLE: [26, 68, 64], BROADLEAF: [50, 110, 52], MARSH: [112, 118, 44], SNOW: [206, 214, 230], ROCK: [86, 82, 92],
  SAND: [226, 203, 157], SALT: [242, 230, 222], ICE: [140, 180, 214], WATER: [58, 118, 178], SHALLOW: [112, 174, 208], SEA: [34, 70, 136], DEEP: [22, 42, 92],
  FIELD: [226, 190, 62], FIELD2: [168, 190, 84], PATH: [238, 222, 180], LAMP: [255, 226, 140], NEW: [255, 250, 232],
};
/** Rock's beds, bottom up, seen only where rock is cut. */
const BEDS = [[150, 104, 88], [118, 104, 104], [178, 140, 110], [104, 88, 92], [164, 120, 98], [136, 122, 118]];
const NAVY = [30, 36, 84], WHITE = [255, 255, 255], GOLD = [255, 196, 120];
/** Three lights and no more: 0 shade (turned away, or in another's shadow), 1 plain, 2 sunlit. `sun` the sine of the sun's height; `night` 0 to 1. */
function lit(c, by, { sun = 0.6, night = 0, moon = 0, wet = false } = {}) {
  const dusk = Math.max(0, Math.min(1, (0.35 - sun) / 0.35));
  const pale = Math.max(...c) > 215 && Math.max(...c) - Math.min(...c) > 40; // (Sand has little room above it: its sunlit side goes to white, not to more of itself.)
  let o = by === 2 && pale ? mix(c, [250, 242, 220], 0.75) : by === 2 ? mix(c.map((v) => unlin(Math.min(1.35, lin(v) * 1.55 + 0.01) / Math.max(1, ...c.map((z) => lin(z) * 1.55 + 0.01)))), mix(WHITE, GOLD, dusk * 0.8), 0.03 + 0.12 * dusk).map((v, i, all) => (Math.max(...all) > 242 ? (v * 242) / Math.max(...all) : v)) : by === 0 ? mix(c.map((v) => v * 0.76), NAVY, 0.16) : c;
  if (dusk > 0 && by === 1) o = mix(o.map((v) => v * (1 - 0.14 * dusk)), [150, 100, 120], 0.12 * dusk);
  if (night > 0) {
    // By night an ink keeps its place on the ladder: its light is pressed into a third of the range and never under a floor; its colour goes most of the way to blue.
    const y = light(o), up = (wet ? 0.004 + 0.03 * y : 0.022 + 0.2 * y ** 0.8) * (1 + 0.5 * moon), blue = [0.62, 0.86, 1.55];
    const own = o.map(lin), m = Math.max(1e-4, y); const n = own.map((v, i) => up * (0.4 * (v / m) + 0.6 * blue[i])); const k = up / Math.max(1e-6, 0.2126 * n[0] + 0.7152 * n[1] + 0.0722 * n[2]);
    o = mix(o, n.map((v) => unlin(v * k)), night);
  }
  return o.map((v) => Math.max(0, Math.min(255, Math.round(v))));
}
module.exports = { INKS, BEDS, lit, light, ratio, mix };
