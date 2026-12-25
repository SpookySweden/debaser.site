/*
 * SEEN FROM NEAR AND INSIDE: one of a galaxy's own clouds, by itself, as the page has it (its gas, its suns, its age), for the bench.
 * `cloudOf(L)`: { v, on, told }; `loader(root, swaps)`: the tree's code, some lines changed.
 */
const path = require('node:path');
const { ROOT, home, loader } = require('../nebula-body/world.cjs');
const { dyes } = require('../NEBULAE/png.cjs');
const norm = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); };
let known = null;
/** What the galaxy says of the cloud (worked out once). */
function told({ which = 3, seed = 3329552733, minute = 24 } = {}) {
  if (known !== null) return known;
  const L = loader(ROOT, []), H = L.of('cyclical/nebula-hookup.ts');
  const p = home(L, { w: 240, h: 135, minute, cycle: 60, which, changes: { cell: 8 } }), g = p.sky();
  const n = require('../NEBULAE/fly.cjs').clouds(p)(minute / 60).find((c) => c.seed === seed);
  if (n === undefined) throw new Error(`no cloud ${seed}`);
  const lamps = n.suns.map((k) => H.lampOf(k === n.sun ? { ...g.systems[k], heat: 1 } : g.systems[k], n));
  const sky = H.skyLightOn(n, n.kind === 'dark' ? g.systems : g.systems.filter((_, k) => !n.suns.includes(k)), g.portrait.field.radius);
  return (known = { kind: n.kind, seed: n.seed, along: n.along, long: n.long, thick: n.thick, dusty: Math.round(n.dusty * 8) / 8, age: H.frontAt(n.age), lamps, sky: [...sky], suns: n.suns.length });
}
function cloudOf(L, how = {}, side = 96) {
  const t = told(how), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts');
  const v = V.finish(M.makeNebula({ kind: t.kind, seed: t.seed, along: t.along, lamps: t.lamps, waist: 0, axis: norm([0.3, 1, 0.2]), long: t.long, thick: t.thick, dusty: t.dusty, sky: t.sky, side }));
  const on = t.lamps.map(() => true);
  V.finish(V.lightVolume(v, t.age, (k) => on[k]));
  return { v, on, told: t };
}
/** The page's inks on near-black. */
function inksOf(L, ground = [3, 7, 5]) {
  const E = L.of('engine.ts'), Y = L.of('seeing/layers.ts'), D = dyes();
  const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))]));
  return { eye: Y.eyeOf('natural', palette), ground: E.pixel(...ground), expose: 1 };
}
/** (A helper is told, and asks no galaxy itself: `fly.cjs` takes any thread but the first for one of its own.) */
const tell = (t) => { known = t; };
module.exports = { ROOT, loader, tell, told, cloudOf, inksOf, norm, OUT: path.join(ROOT, 'Temp', 'shots', 'near') };
