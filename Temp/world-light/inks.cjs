/* eslint-disable */
// ONE LIGHT: how light each kind of ground is by day, today (tones 2 and 3) and in this light, by how much of the world it covers; and how thick and how light each world's air is. node Temp/world-light/inks.cjs <kind> [nth]
const { load, worldOf, paletteOf } = require('../terrain-readable/lib.cjs'); const L = load();
const luma = (c) => Math.round(0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255)); const hex = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255].join(',');
const { oneInks } = L.get('one-light.ts'); const { makeAir, airBin } = L.get('atmosphere.ts'); const B = L.G_BIOME; const P = paletteOf(L); const names = Object.entries(B);
for (const kind of (process.argv[2] ?? 'volcanic').split(',')) {
  const { w, body, system, planet } = worldOf(L, kind, Number(process.argv[3] ?? 0)); const pick = (l, a) => P[l[Math.min(l.length - 1, Math.floor(a * l.length))]] ?? 0xffffffff;
  const dyes = L.dyes; const colour = pick(dyes.PLANET_DYES, L.systems[system].planets[planet].tone % 1), sun = pick(dyes.SUN_HEAT, L.systems[system].heat); const pal = L.PAL.huedPaletteOf(w, P, { world: colour, sun }); const n = pal.length / 5; const one = oneInks(pal, new Uint32Array(n), 0, 1).pal;
  const air = makeAir(P, colour, sun, w.thick, body.air, w.kind); const sky = air.sky[airBin(0.6)]; console.log(`\n${kind}: thick ${w.thick.toFixed(2)} shell ${body.air.toFixed(3)} air ${hex(sky)} light ${luma(sky)}`);
  const count = L.READ.kindsOn(w); const half = L.HUE.hueOf(w).look === 'fully' ? 0 : 0;
  for (const [name, b] of names) if (count[b] > 4) console.log(name.padEnd(12), String(Math.round(count[b] / 5)).padStart(3) + '%', 'tones', [0, 1, 2, 3, 4].map((t) => luma(pal[(b + half) * 5 + t])).join(' '), '| one', [0, 1, 2, 3].map((t) => luma(one[(b + half) * 5 + t])).join(' '));
}
