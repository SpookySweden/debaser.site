// UNDER BROKEN CLOUD no cell of ground has a colour left over from another patch of ground (1 to 10 in 100 had, by the view, until 2026-12-25). The site's own ground code draws four worlds with their weather, and the drawing is counted.
// Files it reads and plants on: app/lib/backdrops/starfieldplus/terrain/globe.ts (the block of one kind of ground under broken cloud: its tones are made ready in TONE_INK first, then a cell takes one).
//   READY   every cell of ground between the clouds takes a tone its own block made ready, by today's light (ONE LIGHT, terrain/one-light.ts) and by the one before it
// (The fault is planted by the one before: in ONE LIGHT whole stretches of ground are in the middle of one tone, where a dot too much changes none.)
// Then the fault, planted in memory, turns it red. Run: npm run checks -- --names check-terrain-broken-cloud.cjs
const { load, paletteOf } = require('./terrain-readable/lib.cjs');
const LINE = 'pixels[i + x] = TONE_INK[tv < 0 ? 0 : tv >= most ? most : tv | 0];';
const COUNT = ['globe.ts', LINE, `{ const q = tv < 0 ? 0 : tv >= most ? most : tv | 0; const S = (globalThis.READY ??= [0, 0]); S[0] += 1; if (q < toneLow || q > toneHigh) S[1] += 1; }\n                ${LINE}`];
const PLANT = ['globe.ts', 'const tv = t + UP_AT[own + (x & 3) + by];', 'const tv = t + bayer;'];
const S = 200; const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
/** Worlds by their body's own name: ice, ice, ocean, desert. */
const WORLDS = ['s69p3', 's206p4', 's9p0', 's5p0'];
function count(plants, one) {
  const L = load({ plants }); L.get('one-light.ts').ONE_LIGHT.on = one; L.FIN.READ.on = false; if (L.Air?.EVENING !== undefined) L.Air.EVENING.on = false; globalThis.READY = [0, 0]; const all = L.Bo.makeBodies(L.systems);
  for (const id of WORLDS) {
    const system = all.findIndex((s) => s.bodies.some((b) => b.id === id)); const body = all[system].bodies.find((b) => b.id === id); const w = L.T.makeWorld(body, all[system].suns[0]); const p = paletteOf(L, true);
    const weather = L.C.makeWeather(); L.C.stepWeather(weather, L.systems, system, body.planet, 1000, 4000); const grid = weather.grids.get(system * 16 + body.planet); if (!grid) throw new Error(`${id} has no weather`);
    const [lx, ly, lz] = unit([-0.5, -0.3, -0.8]); const pick = (list, at) => p[list[Math.min(list.length - 1, Math.floor(at * list.length))]] ?? 0xffffffff; const px = new Uint32Array(S * S); const ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true });
    for (let n = 0; n < 40; n += 1) { px.fill(0); const st = L.T.terrainDraw(ts, w, px, S, S, { cx: S / 2, cy: S / 2, r: S * 0.42, away: 6, lx, ly, lz, spin: 0.6, tilt: 0.2, colour: pick(L.dyes.PLANET_DYES, L.systems[system].planets[body.planet].tone % 1), sun: pick(L.dyes.SUN_HEAT, L.systems[system].heat), airHeight: body.air, palette: p, clock: 1000, manmade: false, bakeMs: 1e6, now: () => 0, crispStep: 0, weather: { cloud: grid.cloud, storm: grid.storm, rows: L.C.LAT, cols: L.C.LON, sunAt: grid.sunAt } }); if (st.wanted === 0 && n > 17) break; }
  }
  return globalThis.READY;
}
let bad = 0; const claim = (name, ok, text) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${text}`); if (!ok) bad += 1; };
for (const one of [true, false]) { const [cells, left] = count([COUNT], one); claim('READY', cells > 5000 && left === 0, `${one ? 'one light' : 'the light before it'}: of ${cells} cells of ground between clouds ${left} have a tone that was not made ready (0)`); }
const [again, wrong] = count([PLANT, COUNT], false); claim('PLANT', wrong > 1000, `flat ground dotted there again: ${wrong} of ${again}, red as wanted`);
process.exit(bad === 0 ? 0 : 1);
