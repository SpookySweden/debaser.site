// How many suns the dust hides in NATURAL, and how much of the same suns comes through in the other layers. node Temp/SEEING/hidden.cjs
const P = require('./pictures.cjs'); const N = P.L.of('starfieldplus/nebulae.ts'), U = P.L.of('starfieldplus/universe.ts');
const p = P.SCENES.nebula(); const g = p.sky; const at = { sx: 0, sy: 0, depth: 0 }; const got = {};
for (const layer of ['natural', 'gases', 'heat']) {
  P.shot(p, layer, 6); const cam = P.L.of('starfieldplus/whereabouts.ts').galaxyCameraOf(g); const list = new Map();
  const add = (id, x, y, z) => { U.project(cam, x, y, z, P.W, P.H, at); if (at.depth > 1 && at.sx > 0 && at.sx < P.W && at.sy > 0 && at.sy < P.H) list.set(id, N.veilAt(at.sx, at.sy, Math.hypot(x - cam.x, y - cam.y, z - cam.z))); };
  g.systems.forEach((s, k) => add('sun ' + k, s.x, s.y, s.z));
  for (const [c, cloud] of g.portrait.clouds.entries()) for (let n = 0; n < cloud.stars.length; n += 4) add(`newborn ${c}.${n / 4}`, cloud.x + cloud.stars[n], cloud.y + cloud.stars[n + 1], cloud.z + cloud.stars[n + 2]);
  got[layer] = list;
}
for (const kind of ['sun', 'newborn']) {
  const ids = [...got.natural.keys()].filter((id) => id.startsWith(kind)); const hid = ids.filter((id) => got.natural.get(id) < 0.3);
  const mean = (l) => (hid.reduce((a, id) => a + (got[l].get(id) ?? 1), 0) / Math.max(1, hid.length)).toFixed(2);
  console.log(`${kind}s in view ${ids.length}; hidden in NATURAL (under 0.3 of their light through) ${hid.length}; of those, light through on average: natural ${mean('natural')}, gases ${mean('gases')}, heat ${mean('heat')}`);
}
