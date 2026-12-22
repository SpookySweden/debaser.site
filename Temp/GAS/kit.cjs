/**
 * GAS IS SPENT's kit: real galaxies of cycle 420 by the site's own code (the ten `check-omega-book.cjs` is held on), each with its fate, its map as it
 * was young, its book, its purse and where its gas has gone. `kit(plant)`: a plant is [file, from, to, from, to...], lines broken on purpose.
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const OUT = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops');
const CYCLE = 420;
const PATCHES = [648, 37, 1259, 1870, 4925, 3703, 5536, 3092, 4314, 6147];
const found = (base) => [`${base}.ts`, path.join(base, 'index.ts'), base].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());

function kit(plant = null) {
  const cache = new Map();
  let planted = plant === null;
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    let code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (plant !== null && file.replace(/\\/g, '/').endsWith(plant[0])) {
      for (let k = 1; k < plant.length; k += 2) {
        if (code.split(plant[k]).length !== 2) throw new Error(`plant text once in ${plant[0]}: ${plant[k]}`);
        code = code.replace(plant[k], () => plant[k + 1]);
      }
      planted = true;
    }
    const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    new Function('module', 'exports', 'require', js)(mod, mod.exports, (spec) => (spec.startsWith('.') ? load(found(path.resolve(path.dirname(file), spec))) : require(spec)));
    return mod.exports;
  };
  const at = (name) => load(path.join(OUT, `${name}.ts`));
  const B = at('cyclical/book'), R = at('cyclical/rails'), P = at('cyclical/places'), G = at('cyclical/purse'), F = at('cyclical/fate');
  const { buildGalaxy } = at('cyclical/structure');
  const { fieldFor } = at('cyclical/field');
  const { RADIUS } = at('cyclical/layout');
  const { seeded } = at('starfieldplus/universe');
  if (!planted) throw new Error(`nothing loads ${plant[0]}`);
  const cycle = R.makeCycle(0, CYCLE, { detail: 'low' });
  const rails = R.patchRailsOf(cycle);
  const places = P.placesOf(cycle);
  /** `change`: what the suns or the fate are made instead, for a check. */
  const galaxyOf = (patch, change = {}) => {
    const kind = P.KIND_IDS[places.kind[patch]];
    const seed = R.hash(1205, 12, 0, CYCLE, patch % 190, Math.floor(patch / 190));
    const { systems } = buildGalaxy(seed, { kind, heart: P.heartOf(kind, seed) });
    const young = fieldFor(kind, seed, RADIUS[kind], 'young');
    const random = seeded(R.hash(1205, 77, CYCLE, patch));
    const tau = P.PLACE_IDS[places.place[patch]] === 'void' ? 0.12 + 0.08 * random() : 0.035 + 0.025 * random();
    const fate = { ignite: rails.ignite[patch], tau, swallow: rails.swallow[patch], ...change.fate };
    const suns = systems.map((s) => ({ x: s.x, y: s.y, z: s.z, mass: change.mass ?? s.mass, heat: s.heat, pair: change.mass === undefined ? B.pairOf(s) : undefined }));
    const book = B.bookOf({ seed, suns, gas: (s) => young.at(s.x, s.y, s.z).gas, from: fate.ignite, tau, until: Math.min(fate.swallow, 0.85), lives: 'true' });
    const purse = G.purseOf(book, fate, kind);
    return { patch, kind, seed, fate, suns, young, book, purse, spent: G.spentOf(book, suns, purse, young) };
  };
  return { at, B, G, F, R, cycle, galaxyOf, PATCHES };
}
module.exports = { kit, PATCHES };
