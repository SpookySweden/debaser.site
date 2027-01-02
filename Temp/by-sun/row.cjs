// ONE PLACE UNDER A ROW OF SUNS, from the reddest to the hottest: what its leaves, its water and its sky pass through as its sun changes, and whether anything on the way is a colour no leaf has. Visitors' own ground, low by day.
//   node Temp/by-sun/row.cjs <out.png> [world's id]
const path = require('node:path'), sharp = require('sharp');
const { load, fly, paletteOf, TERRAIN } = require('../terrain-readable/lib.cjs'), { rgb } = require('../terrain-readable/film.cjs'), { worldsOf } = require('./worlds.cjs');
const [, , out, id = 's17p0'] = process.argv, [W, H, Z] = [480, 270, 2], HEATS = [0.03, 0.1, 0.13, 0.16, 0.2, 0.25, 0.4, 0.85];
require('node:fs').mkdirSync(path.dirname(out), { recursive: true });
(async () => {
  let rock = null; const L = load({ more: (get) => { rock = get(path.join(TERRAIN, 'rock-ink.ts')); } }); L.FIN.READ.on = false; L.get('by-sun-switch.ts').BY_SUN.on = true;
  const palette = paletteOf(L), w = worldsOf(L).find((o) => o.id === id), own = rock.rockInk({ key: w.hw.key, thick: w.thick, water: w.water, age: L.HUE.hueAge(w.hw), light: w.light, metal: false }, palette), parts = [];
  for (const [n, heat] of HEATS.entries()) {
    const sunInk = palette[L.dyes.SUN_HEAT[Math.min(5, Math.floor(heat * 6))]]; let px = null;
    fly(L, { id, path: 'still', frames: 1, W, H, away: 1.012, own, sunInk, sunHeat: heat }, (f) => { px = f.px.slice(); });
    const [left, top] = [(n % 2) * (W * Z + 8), Math.floor(n / 2) * (H * Z + 52)], said = `A SUN OF ${heat}, drawn in ${L.dyes.SUN_HEAT[Math.min(5, Math.floor(heat * 6))]}`;
    parts.push({ input: Buffer.from(`<svg width="${W * Z}" height="44"><rect width="100%" height="100%" fill="black"/><text x="10" y="31" font-family="monospace" font-weight="bold" font-size="26" fill="white">${said}</text></svg>`), left, top }, { input: rgb(px, W, H, Z), raw: { width: W * Z, height: H * Z, channels: 3 }, left, top: top + 44 });
  }
  await sharp({ create: { width: 2 * W * Z + 8, height: 4 * (H * Z + 52) - 8, channels: 3, background: '#fff' } }).composite(parts).png({ palette: true }).toFile(out);
  console.log(`${id}: ${HEATS.length} suns`);
})().catch((e) => { console.error(e); process.exit(1); });
