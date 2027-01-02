// WORLDS BY THEIR SUN, its stills: today beside new, visitors' own ground. A row a world (one under each band of suns), and from orbit, low by day, low at evening.
//   node Temp/by-sun/stills.cjs <out folder> <kind> [nth]
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { load, fly, paletteOf, TERRAIN } = require('../terrain-readable/lib.cjs');
const { rgb } = require('../terrain-readable/film.cjs');
const { picked } = require('./worlds.cjs');
const [, , out, kind, nth = '0'] = process.argv;
const [W, H, S] = [480, 270, 2];
const VIEWS = [['ORBIT', { away: 2.1 }], ['LOW, DAY', { away: 1.012 }], ['LOW, EVENING', { away: 1.012, sunHigh: 0.09 }]];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  let rock = null;
  const L = load({ more: (get) => { rock = get(path.join(TERRAIN, 'rock-ink.ts')); } });
  L.FIN.READ.on = false;
  const { BY_SUN } = L.get('by-sun-switch.ts'), ROCK = rock;
  const palette = paletteOf(L), ownOf = (w) => ROCK.rockInk({ key: w.hw.key, thick: w.thick, water: w.water, age: L.HUE.hueAge(w.hw), light: w.light, metal: w.kind === 'metal' }, palette);
  const rows = picked(L, kind, Number(nth) + 1).filter((w, n, all) => all.slice(0, n).filter((o) => o.words === w.words).length === Number(nth));
  const label = (said) => Buffer.from(`<svg width="${said.length * 15 + 24}" height="38"><rect width="100%" height="100%" fill="black"/><text x="12" y="27" font-family="monospace" font-weight="bold" font-size="24" fill="white">${said}</text></svg>`);
  for (const [view, conf] of VIEWS) {
    const parts = [];
    for (let r = 0; r < rows.length; r += 1) for (const on of [false, true]) {
      BY_SUN.on = on;
      let px = null;
      fly(L, { id: rows[r].id, path: 'still', frames: 1, W, H, own: on ? ownOf(rows[r]) : null, ...conf }, (f) => { px = f.px.slice(); });
      const [left, top] = [on ? W * S + 8 : 0, r * (H * S + 8)];
      parts.push({ input: rgb(px, W, H, S), raw: { width: W * S, height: H * S, channels: 3 }, left, top }, { input: label(`${on ? 'NEW' : 'TODAY'}: ${rows[r].words} ${rows[r].heat.toFixed(2)}, ${kind} ${rows[r].id}, ${view}`), left: left + 8, top: top + 8 });
    }
    BY_SUN.on = false;
    await sharp({ create: { width: 2 * W * S + 8, height: rows.length * (H * S + 8) - 8, channels: 3, background: '#fff' } }).composite(parts).png({ palette: true }).toFile(path.join(out, `${kind}-${nth}-${view.toLowerCase().replace(/[^a-z]+/g, '-')}.png`));
  }
  console.log(rows.map((w) => `${w.words}: ${w.id} heat ${w.heat.toFixed(3)} ${w.look}`).join('\n'));
})();
