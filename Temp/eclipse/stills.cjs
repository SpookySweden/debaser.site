// A TRUE ECLIPSE, its stills: one world and its moon, put in line by hand (a bench only; the site asks where they truly stand), as they would be seen.
//   node Temp/eclipse/stills.cjs <out.png> ground|clear|orbit [world's id]
// clear: the same with no cloud, and in the corner what is round the sun, six times as large.  ground: one place, the sun low before you, from an untouched sun to one wholly hidden. orbit: the moon's shadow on the world, its middle going over it.
const path = require('node:path'), sharp = require('sharp');
const { load, fly } = require('../terrain-readable/lib.cjs'), { rgb } = require('../terrain-readable/film.cjs'), { picked } = require('../by-sun/worlds.cjs');
const [, , out, asked, given] = process.argv, CLEAR = asked === 'clear', way = CLEAR ? 'ground' : asked, [W, H, S] = [480, 270, 2], unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
require('node:fs').mkdirSync(path.dirname(out), { recursive: true });
const L = load(), id = given ?? picked(L, 'temperate')[2].id, { READ } = L.FIN; READ.on = false;
// (A sun 700 radii off and 3 wide, a moon 62 off and a little over a quarter as wide as the world: as most are.)
const SUN = [700, 3], MOON = [62, 0.275];
/** The moon so far aside (in the sun's widths) from the line from `from` to the sun. */
const inLine = (from, sun, aside) => { const d = unit(sun), to = d.map((v, n) => v * SUN[0] - from[n]), u = unit(to), a = unit(cross(u, [0.2, 1, 0.1])), off = aside * (SUN[1] / SUN[0]) * MOON[0] * 2; return [{ x: d[0] * SUN[0], y: d[1] * SUN[0], z: d[2] * SUN[0], r: SUN[1], share: 1, before: [{ x: from[0] + u[0] * MOON[0] + a[0] * off, y: from[1] + u[1] * MOON[0] + a[1] * off, z: from[2] + u[2] * MOON[0] + a[2] * off, r: MOON[1] }] }]; };
const rows = way === 'ground' ? [1.2, 0.25, 0.1, 0.05, 0.02, 0] : [-1.4, -0.7, 0, 0.7], parts = [];
for (const [n, aside] of rows.entries()) {
  let px = null, left = null; const E = L.get('eclipse.ts');
  // (The sun before you and a little to the right, 24 degrees up; behind it a few stars.)
  const suns = way === 'ground' ? (_, { g, t, right, px: into }) => { let q = 7; into.fill(0); for (let k = 0; k < 220; k += 1) { q = (q * 48271) % 2147483647; into[q % into.length] = 0xff000000 | (0x010101 * (90 + (q % 160))); } return { first: unit([0, 1, 2].map((c) => g[c] * 0.42 + t[c] * 0.88 + right[c] * 0.2)) }; } : null;
  fly(L, { id, clouds: !CLEAR, path: 'still', frames: 1, W, H, away: way === 'ground' ? 1.006 : 2.3, user: way === 'ground' ? 0.35 : 0, suns, sunHigh: 0.9, eclipse: ({ sun, eye }) => { const from = way === 'ground' ? eye : unit(eye), e = inLine(from, sun, aside); left = E.leftAt(e, ...from); return E.falls(e); } }, (f) => { px = f.px.slice(); });
  const said = way === 'ground' ? `${(left * 100).toFixed(left < 0.01 ? 3 : 0)} in 100 of the sun left` : `the shadow's middle, ${aside} suns aside`, at = { left: (n % 2) * (W * S + 8), top: (n >> 1) * (H * S + 8) };
  parts.push({ input: rgb(px, W, H, S), raw: { width: W * S, height: H * S, channels: 3 }, ...at }, { input: Buffer.from(`<svg width="${said.length * 13 + 20}" height="32"><rect width="100%" height="100%" fill="black"/><text x="10" y="23" font-family="monospace" font-weight="bold" font-size="20" fill="white">${said}</text></svg>`), left: at.left + 6, top: at.top + 6 });
  if (CLEAR) { const E0 = [Math.round(W * 0.62), Math.round(H * 0.11)], n6 = 44, part = new Uint32Array(n6 * n6); for (let y = 0; y < n6; y += 1) for (let x = 0; x < n6; x += 1) part[y * n6 + x] = px[Math.max(0, E0[1] + y - 22) * W + E0[0] + x - 22]; parts.push({ input: rgb(part, n6, n6, 6), raw: { width: n6 * 6, height: n6 * 6, channels: 3 }, left: at.left + W * S - n6 * 6, top: at.top + H * S - n6 * 6 }); }
  console.log(said);
}
sharp({ create: { width: 2 * W * S + 8, height: Math.ceil(rows.length / 2) * (H * S + 8) - 8, channels: 3, background: '#111' } }).composite(parts).png().toFile(out).then(() => console.log(out, id));
