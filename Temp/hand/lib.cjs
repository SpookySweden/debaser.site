// A HAND ON A WORLD: what its check, its stopwatches and its films share: the hand's own code loaded in Node (faults planted in memory), made-up grounds and real worlds.
const path = require('node:path');
const fs = require('node:fs');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');
const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const TERRAIN = path.join(SF, 'terrain');
const HAND = path.join(TERRAIN, 'hand');
/** `plants`: [file under terrain/, find, put], each found exactly once. */
function load({ plants = [], late = false } = {}) {
  const cache = new Map();
  const left = plants.map(([file, find, put]) => ({ file: path.join(TERRAIN, file), find, put }));
  const of = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    for (const p of left) if (p.file === file) { const n = text.split(p.find).length - 1; if (n !== 1) throw new Error(`plant: found ${n} times in ${path.basename(file)}: ${p.find}`); text = text.replace(p.find, () => p.put); p.done = true; }
    const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const need = (spec) => { if (!spec.startsWith('.')) return require(spec); const base = path.resolve(path.dirname(file), spec); for (const f of [`${base}.ts`, path.join(base, 'index.ts')]) if (fs.existsSync(f)) return of(f); throw new Error(`no ${spec} from ${file}`); };
    new Function('module', 'exports', 'require', `${js}\n//# sourceURL=${file}`)(mod, mod.exports, need);
    return mod.exports;
  };
  const L = { of };
  for (const n of ['switch', 'places', 'ground', 'land', 'water', 'slides', 'lava', 'fire', 'weather', 'hands', 'step', 'look', 'tint', 'shown', 'stroke', 'well', 'store', 'past', 'answers', 'helper']) { const f = path.join(HAND, `${n}.ts`); if (fs.existsSync(f)) L[n] = of(f); }
  // (`late`: more is loaded after this, and the caller asks then whether every fault went in.)
  L.planted = () => { for (const p of left) if (!p.done) throw new Error(`plant: ${p.file} was never loaded`); };
  if (!late) L.planted();
  return L;
}
/** A made-up ground: `make(X, Y, key)` says of a place { top, water, ice, soil, sand, green, cold, sea, kind }, X and Y counted along its face. */
function madeUp(H, make) {
  return (key) => {
    const g = { top: new Int32Array(256), bed: new Int32Array(256), water: new Int32Array(256), ice: new Int32Array(256), soil: new Int32Array(256), sand: new Int32Array(256), green: new Int32Array(256), cold: new Int32Array(256), run: new Int32Array(256), sea: new Uint8Array(256), kind: new Uint8Array(256) };
    const i = H.places.iIn(key) * 16, j = H.places.jIn(key) * 16;
    for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) {
      const at = y * 16 + x, p = { water: 0, ice: 0, soil: 1000, sand: 0, green: 0, cold: 260, sea: 0, kind: 5, ...make(i + x, j + y, key) };
      for (const k of ['top', 'water', 'ice', 'soil', 'sand', 'green', 'cold', 'sea', 'kind']) g[k][at] = p[k];
      g.bed[at] = p.top - p.water - p.ice; g.run[at] = p.run ?? p.top * 16;
    }
    return g;
  };
}
/** The site's own worlds of a kind, in its own order; `nth` one of them. */
let bodies = null;
function worldOf(L, kind, nth) {
  bodies ??= L.of(path.join(SF, 'bodies.ts')).makeBodies(L.of(path.join(SF, 'universe.ts')).makeUniverse());
  const T = L.of(path.join(TERRAIN, 'planet.ts'));
  let left = nth;
  for (const s of bodies) for (const b of s.bodies) {
    if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue;
    const w = T.makeWorld(b, s.suns[0]);
    if (w.kind === kind && left-- === 0) return w;
  }
  throw new Error(`no ${kind} ${nth}`);
}
const middle = (H) => H.places.keyOf(0, 1024, 1024);
module.exports = { load, madeUp, worldOf, middle, ROOT, SF, TERRAIN, HAND };
