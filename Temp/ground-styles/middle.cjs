// HOW STEEPLY A LAND LIES, read as broadly as the near ground reads it (ground-near.ts: 0.0014 radians a cell, its samples 2.2 cells apart): the
// middle slope of each world's dry land, so the near ground's limits can be told as so many times that. node Temp/ground-styles/middle.cjs [worlds of a kind]
const { load, worldOf } = require('../terrain-readable/lib.cjs');
const L = load();
L.FIN.READ.on = true;
const { sample, OUT } = L.PL;
const many = Number(process.argv[2] ?? 6);
for (const kind of ['temperate', 'desert', 'ice']) for (let nth = 0; nth < many; nth += 1) {
  const { w } = worldOf(L, kind, nth);
  const got = [];
  for (let n = 0; n < 4000; n += 1) {
    const z = 1 - (2 * n + 1) / 4000, r = Math.sqrt(1 - z * z), a = n * 2.399963;
    const h = sample(w, r * Math.cos(a), z, r * Math.sin(a), 0.0014 * 2.2, true);
    if (h > 0) got.push(w.eight ? Math.hypot(...L.FIN.RAW) : Math.hypot(OUT[1], OUT[2], OUT[3]));
  }
  got.sort((x, y) => x - y);
  const at = (f) => got[Math.floor(got.length * f)]?.toFixed(2);
  console.log(JSON.stringify({ kind, nth, key: w.key, land: +(got.length / 4000).toFixed(2), q25: at(0.25), middle: at(0.5), q75: at(0.75), q90: at(0.9) }));
}
