// PAPER FITS: the inks, by what lies there, and their three lights. One table: the drawing, the contrast sheet and the brief all read it.
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const unlin = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
const light = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const ratio = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
/** The ladder: every ink's own lightness is part of what it says. Order is the contest's, then what is not alive. */
const INKS = {
  SOIL: [146, 98, 72], CRUST: [196, 176, 116], MOSS: [140, 142, 112], GRASS: [112, 158, 66], NEEDLE: [28, 70, 68], BROADLEAF: [50, 110, 52], MARSH: [112, 118, 44], SNOW: [206, 214, 230], ROCK: [86, 82, 92],
  SAND: [226, 203, 157], SALT: [242, 230, 222], ICE: [140, 180, 214], WATER: [58, 118, 178], SHALLOW: [112, 174, 208], SEA: [34, 70, 136], DEEP: [22, 42, 92],
  FIELD: [226, 190, 62], FIELD2: [168, 190, 84], PATH: [238, 222, 180], LAMP: [255, 226, 140], NEW: [255, 250, 232],
};
/** Rock's beds, bottom up, seen only where rock is cut. */
const BEDS = [[150, 104, 88], [118, 104, 104], [178, 140, 110], [104, 88, 92], [164, 120, 98], [136, 122, 118]];
/** What shade leans to: the sky's own light. Under our sun navy. */
const SHADOW = { of: [30, 36, 84], near: [38, 40, 92] }; const NAVY_OURS = [30, 36, 84], WHITE = [255, 255, 255], GOLD = [255, 196, 120];
/** `c` at another lightness, its hue kept. */
const at = (c, y) => { const own = c.map(lin), k = y / Math.max(1e-4, light(c)); const v = own.map((z) => z * k), m = Math.max(...v); return (m > 0.93 ? v.map((z) => z + (y - z) * Math.min(1, (m - 0.93) / Math.max(1e-6, m - y))) : v).map(unlin); };
/**
 * Three lights and no more: 0 shade (turned away, or in another's shadow), 1 plain, 2 sunlit. `sun` the sine of the sun's height; `night` 0 to 1.
 * Every light is a set number of times lighter or darker than plain as an eye sees it, so the dark woods show their lie as plainly as the sand does.
 */
function lit(c, by, { sun = 0.6, night = 0, moon = 0, wet = false } = {}) {
  const dusk = Math.max(0, Math.min(1, (0.3 - sun) / 0.3)), y = light(c);
  let o = by === 2 ? at(c, Math.min(0.83, (y + 0.05) * 1.5 - 0.05)) : by === 0 ? mix(at(c, Math.max(0.004, (y + 0.05) / 1.65 - 0.05)), SHADOW.of, 0.14) : c;
  if (dusk > 0) {
    // In failing light all colours leave together: each goes the same share of the way to grey, and down. What still faces the sun keeps its gold longest.
    const v = light(o), grey = at([112, 108, 132], Math.max(0.004, v)); o = at(mix(o, grey, 0.5 * dusk), v * (1 - (by === 2 ? 0.3 : 0.52) * dusk)); if (by === 2) o = at(mix(o, GOLD, 0.24 * dusk), light(o));
  }
  if (night > 0) {
    // By night an ink keeps its place on the ladder: its light is pressed into a third of the range and never under a floor; its colour goes most of the way to blue.
    const up = (wet ? 0.004 + 0.03 * y : 0.022 + 0.2 * y ** 0.8) * (1 + 0.5 * moon), blue = [0.62, 0.86, 1.55]; const own = c.map(lin), m = Math.max(1e-4, y); const n = own.map((v, i) => up * (0.4 * (v / m) + 0.6 * blue[i])); const k = up / Math.max(1e-6, 0.2126 * n[0] + 0.7152 * n[1] + 0.0722 * n[2]);
    o = mix(o, n.map((v) => unlin(v * k)), night);
  }
  return o.map((v) => Math.max(0, Math.min(255, Math.round(v))));
}
module.exports = { SHADOW, at, INKS, BEDS, lit, light, ratio, mix };
