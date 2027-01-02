// A WORLD'S OWN COLOUR BY ITS ROCK (terrain/rock-ink.ts): every world of the sky with ground, by which stuff leads, and how many dyes' worth of difference there is among the worlds of one sun.
//   node Temp/by-sun/rocks.cjs
const path = require('node:path');
const { load, paletteOf, TERRAIN } = require('../terrain-readable/lib.cjs');
const { worldsOf } = require('./worlds.cjs');
let RK = null;
const L = load({ more: (get) => { RK = get(path.join(TERRAIN, 'rock-ink.ts')); } });
const palette = paletteOf(L), rgb = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
const all = worldsOf(L).map((w) => { const f = { key: w.hw.key, thick: w.thick, water: w.water, age: L.HUE.hueAge(w.hw), light: w.light, metal: w.kind === 'metal' }; const s = RK.stuffsOf(f); return { ...w, s, lead: RK.STUFFS.reduce((a, b) => (s[b] > s[a] ? b : a)), ink: rgb(RK.rockInk(f, palette)) }; });
for (const kind of [...new Set(all.map((w) => w.kind))]) {
  const of = all.filter((w) => w.kind === kind), n = {};
  for (const w of of) n[w.lead] = (n[w.lead] ?? 0) + 1;
  const mean = [0, 1, 2].map((c) => of.reduce((s, w) => s + w.ink[c], 0) / of.length), spread = of.reduce((s, w) => s + Math.hypot(...w.ink.map((v, c) => v - mean[c])), 0) / of.length;
  console.log(`${kind.padEnd(10)} ${String(of.length).padStart(4)}  leads: ${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}; mean ${mean.map(Math.round).join(',')}, apart ${spread.toFixed(0)}`);
}
