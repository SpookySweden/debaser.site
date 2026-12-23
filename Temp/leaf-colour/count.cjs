// How many worlds with greens (read.ts kindsOn) stand under each band of sun heat. node Temp/leaf-colour/count.cjs
const path = require('node:path');
const { makeLoader, TERRAIN } = require('../terrain-bake2/loader.cjs');
const load = makeLoader();
const SF = path.join(TERRAIN, '..');
const T = load(path.join(TERRAIN, 'index.ts'));
const R = load(path.join(TERRAIN, 'read.ts'));
load(path.join(TERRAIN, 'tiles.ts')).bakeHand.start = null;
const U = load(path.join(SF, 'universe.ts'));
const list = load(path.join(SF, 'layers.ts')).bodiesOf(U.makeUniverse());
const bands = { 'under 0.1': 0, '0.1 to 0.2': 0, '0.2 to 0.5': 0, 'over 0.5': 0, '0.2 to 0.3': 0 };
const tundraOnly = [];
let all = 0, rocky = 0;
for (const e of list) for (const b of e.bodies) {
  if (b.kind === 'gas' || b.kind === 'anomaly') continue;
  rocky += 1;
  const sun = e.suns[0];
  const w = T.makeWorld(b, sun);
  const count = R.kindsOn(w);
  if (![...R.GREENS].some((k) => count[k] > 0)) continue;
  all += 1;
  const h = sun.heat;
  bands[h < 0.1 ? 'under 0.1' : h < 0.2 ? '0.1 to 0.2' : h <= 0.5 ? '0.2 to 0.5' : 'over 0.5'] += 1;
  if (h >= 0.2 && h < 0.3) bands['0.2 to 0.3'] += 1;
}
console.log(JSON.stringify({ rocky, withGreens: all, ...bands }));
