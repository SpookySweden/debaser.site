// RIVERS AS LINES: how wide a river is drawn, by how much water it has and how much ground a cell covers. One law, continuous in both, so nothing comes at once and nothing thins out as one comes nearer.
//   b  half its true width (radians), which goes by its water;  c  the ground a cell covers (radians)
//   LEAST(c)  the smallest river that is drawn at c. It falls evenly with c, and a river only grows on its way down to the sea: so what is drawn is always whole rivers from a spring-side end to the sea.
//   cells(b, c)  its width in cells: 1.4 where it is just large enough, half a cell more for each doubling, never over 3; or its true width, if that is more.
const LEAST_AT = 1.15e-3, AT = 4.5e-3; const least = (c) => LEAST_AT * (c / AT) ** 0.75;
/** `slant`: the ground a cell covers with the slant of the look in it: far off, where the land runs away flat, only the greater rivers are drawn, or they go dotted. */
const cells = (b, c, slant = c) => { const t = b / least(slant); if (t < 1) return 0; const line = Math.min(3, 1.4 + 0.5 * Math.log2(t)); return Math.max(line, (2 * b) / c); };
/** Is it wide enough to be water with banks, and not a line, on a map with samples `c` apart? */
/** How deep its bed lies under its banks (heights, `TALL` one of them in radians): by its width, or its own banks hide it as one comes down. */
const bed = (b, TALL) => Math.min(0.03, (0.06 * 2 * b) / TALL);
const isBroad = (b, c) => 2 * b >= 2.2 * c && b >= least(c * 1.6);
module.exports = { least, cells, isBroad, bed };
