/**
 * THE CHECKERBOARD OVER PALE WORLDS: today, and with pale-ice.cjs. Four pale worlds and one blue sea world by the site's own ground code, the switches as visitors have them: from the card's camera, as a plain disc from
 * afar, and low over the ice. node Temp/fifty-worlds/haze.cjs <folder> <size> [kind:nth ...]
 */
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp');
const { load, fly, worldOf, paletteOf } = require('../terrain-readable/lib.cjs'); const { ICE, FAIR, STORM, COUNT, plants } = require('./pale-ice.cjs');
const out = process.argv[2]; const S = Number(process.argv[3] ?? 240); const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const WORLDS = (process.argv.length > 4 ? process.argv.slice(4) : ['ice:26', 'ice:81', 'ice:88', 'eye:1', 'ocean:3']).map((w) => [w.split(':')[0], Number(w.split(':')[1])]);
const COLUMNS = [['today', COUNT], ['frozen sea', ICE], ['and cloud', [...ICE, ...FAIR, ...STORM]]];
const L8 = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
/** The share of cells that differ by over 40 of 255 in light from both neighbours, left and right, while those two are alike: a dot pattern and nothing else. */
const dots = (px) => { let on = 0, n = 0; for (let y = 0; y < S; y += 1) for (let x = 1; x < S - 1; x += 1) { const [a, b, c] = [px[y * S + x - 1], px[y * S + x], px[y * S + x + 1]]; if ((a & 0xffffff) === 0 || (b & 0xffffff) === 0 || (c & 0xffffff) === 0) continue; n += 1; if (Math.abs(L8(a) - L8(c)) < 12 && Math.abs(L8(b) - (L8(a) + L8(c)) / 2) > 40) on += 1; } return (100 * on) / Math.max(1, n); };
const cells = (px) => { const raw = Buffer.alloc(S * S * 3); for (let i = 0; i < S * S; i += 1) { raw[i * 3] = px[i] & 255; raw[i * 3 + 1] = (px[i] >>> 8) & 255; raw[i * 3 + 2] = (px[i] >>> 16) & 255; } return sharp(raw, { raw: { width: S, height: S, channels: 3 } }).png().toBuffer(); };
(async () => {
  fs.mkdirSync(out, { recursive: true }); const parts = []; const rows = []; const VIEWS = ['close', 'afar', 'low'];
  for (let col = 0; col < COLUMNS.length; col += 1) {
    const L = load({ plants: plants(COLUMNS[col][1]) }); L.FIN.READ.on = false; if (L.Air?.EVENING !== undefined) L.Air.EVENING.on = false;
    for (let k = 0; k < WORLDS.length; k += 1) {
      const [kind, nth] = WORLDS[k]; const g = unit([0.62, 0.34, 0.71]); const t = unit([g[2], 0, -g[0]]); const px = {};
      const w = fly(L, { kind, nth, path: 'still', away: 1.75, frames: 1, W: S, H: S, over: { g, t }, white: true, sunHigh: 0.74 }, (f) => { px.close = Uint32Array.from(f.px); });
      // (Low: where the frozen sea goes from light to shade, the sun a third of the way up.)
      fly(L, { kind, nth, path: 'still', away: 1.12, frames: 1, W: S, H: S, over: { g, t }, white: true, sunHigh: 0.5 }, (f) => { px.low = Uint32Array.from(f.px); });
      const { body, system, planet } = worldOf(L, kind, nth); const p = paletteOf(L, true); const weather = L.C.makeWeather(); L.C.stepWeather(weather, L.systems, system, planet, 1000, 4000); const grid = weather.grids.get(system * 16 + planet) ?? null;
      const pick = (list, at) => p[list[Math.min(list.length - 1, Math.floor(at * list.length))]] ?? 0xffffffff; const far = new Uint32Array(S * S); const ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true }); const [lx, ly, lz] = unit([-0.5, -0.3, -0.8]);
      const view = () => ({ cx: S / 2, cy: S / 2, r: S * 0.42, away: 6, lx, ly, lz, spin: 0.6, tilt: 0.2, colour: pick(L.dyes.PLANET_DYES, L.systems[system].planets[planet].tone % 1), sun: pick(L.dyes.SUN_HEAT, L.systems[system].heat), airHeight: body.air, palette: p, clock: 1000, manmade: false, bakeMs: 1e6, now: () => 0, crispStep: 0, weather: grid === null ? null : { cloud: grid.cloud, storm: grid.storm, rows: L.C.LAT, cols: L.C.LON, sunAt: grid.sunAt } });
      for (let n = 0; n < 40; n += 1) { far.fill(0); const s = L.T.terrainDraw(ts, w, far, S, S, view()); if (s.wanted === 0 && n > 17) break; } px.afar = far;
      for (let v = 0; v < VIEWS.length; v += 1) { const one = px[VIEWS[v]]; rows.push({ world: `${kind}:${nth}`, view: VIEWS[v], cure: COLUMNS[col][0], dots: Number(dots(one).toFixed(2)) }); const png = await cells(one); fs.writeFileSync(path.join(out, `${kind}${nth}-${VIEWS[v]}-${col}.png`), png); parts.push({ input: png, left: (v * COLUMNS.length + col) * (S + 6), top: k * (S + 6) }); }
    }
    if (col === 0 && globalThis.STALE) console.log(`under broken cloud, flat ground: ${globalThis.STALE[0]} cells, ${globalThis.STALE[1]} of them given a tone their block had not made ready`);
  }
  rows.sort((a, b) => (a.world + a.view < b.world + b.view ? -1 : a.world + a.view > b.world + b.view ? 1 : 0)); console.table(rows); fs.writeFileSync(path.join(out, 'haze.json'), JSON.stringify(rows));
  await sharp({ create: { width: VIEWS.length * COLUMNS.length * (S + 6), height: WORLDS.length * (S + 6), channels: 3, background: '#0b0d10' } }).composite(parts).png().toFile(path.join(out, `haze-${S}.png`));
})();
