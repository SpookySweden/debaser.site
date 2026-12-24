// R12 PORTRAIT's kit (GALAXY-VIEW.md V4): a galaxy with a portrait, put at any point of the roll out, for the check
// (Temp/check-starfieldplus-portrait.cjs) and the strip (Temp/omega-crowd/portrait-strip.cjs): CYCLICAL's own layout and grains.
// PORTRAIT_SRC / SIM_SRC / GALAXY_SRC / DIVE_SRC / GRAINS_SRC / HEART_SRC / STRUCTURE_SRC / VEIL_SRC / BODY_SRC / JETS_SRC name other sources of those files (the planted bugs).
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..', '..');
const APP = path.join(ROOT, 'app', 'lib', 'backdrops');
const SWAP = {
  [path.join(APP, 'starfieldplus', 'portrait.ts')]: process.env.PORTRAIT_SRC,
  [path.join(APP, 'starfieldplus', 'sim.ts')]: process.env.SIM_SRC,
  [path.join(APP, 'starfieldplus', 'galaxy.ts')]: process.env.GALAXY_SRC,
  [path.join(APP, 'cyclical', 'dive.ts')]: process.env.DIVE_SRC,
  [path.join(APP, 'cyclical', 'grains.ts')]: process.env.GRAINS_SRC,
  [path.join(APP, 'cyclical', 'structure.ts')]: process.env.STRUCTURE_SRC,
  [path.join(APP, 'starfieldplus', 'heart.ts')]: process.env.HEART_SRC,
  [path.join(APP, 'cyclical', 'veil.ts')]: process.env.VEIL_SRC,
  [path.join(APP, 'starfieldplus', 'body.ts')]: process.env.BODY_SRC,
  [path.join(APP, 'starfieldplus', 'jets.ts')]: process.env.JETS_SRC,
  [path.join(APP, 'starfieldplus', 'nebulae.ts')]: process.env.NEBULAE_SRC,
  [path.join(APP, 'cyclical', 'clouds.ts')]: process.env.CLOUDS_SRC,
  [path.join(APP, 'starfieldplus', 'wisps.ts')]: process.env.WISPS_SRC,
  [path.join(APP, 'starfieldplus', 'heartveil.ts')]: process.env.HEARTVEIL_SRC,
  [path.join(APP, 'starfieldplus', 'deadshells.ts')]: process.env.DEADSHELLS_SRC,
  [path.join(APP, 'starfieldplus', 'starsky.ts')]: process.env.STARSKY_SRC,
  [path.join(APP, 'starfieldplus', 'spacesound.ts')]: process.env.SPACESOUND_SRC,
  [path.join(APP, 'cyclical', 'placesound.ts')]: process.env.PLACESOUND_SRC,
  [path.join(APP, 'cyclical', 'def.ts')]: process.env.DEF_SRC,
  [path.join(APP, 'starfieldplus', 'giants.ts')]: process.env.GIANTS_SRC,
};
// (SIM_SRC in a copy of the whole folder: the pieces cut from sim.ts are read from that copy too, wherever the plant is.)
if (process.env.SIM_SRC) { const { pieces } = require('../omega-sim.cjs'); const from = path.dirname(process.env.SIM_SRC); for (const f of pieces()) { const other = path.join(from, path.basename(f)); if (path.basename(f) !== 'sim.ts' && fs.existsSync(other)) SWAP[f] = other; } }
// As Temp/cyclical/ts-load.cjs, with the swaps followed wherever a file is imported from.
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(SWAP[file] || file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const near = Module.createRequire(file);
  const req = (spec) => {
    if (!spec.startsWith('.')) return near(spec);
    const base = path.resolve(path.dirname(file), spec);
    for (const f of [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.endsWith('.json') ? near(f) : load(f);
    throw new Error(`cannot resolve ${spec} from ${file}`);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const of = (...p) => load(path.join(APP, ...p));

const E = of('engine.ts');
const K = of('knobs.ts');
const ST = of('starfieldplus', 'sim.ts');
const U = of('starfieldplus', 'universe.ts');
const D = of('cyclical', 'def.ts');
const PO = of('starfieldplus', 'portrait.ts');
const L = of('cyclical', 'layout.ts');
const PL = of('cyclical', 'places.ts');
const SR = of('cyclical', 'structure.ts');
const STRETCH = of('starfieldplus', 'stretch.ts');
const SEE = of('seeing', 'looking.ts');
// (HEARTH, a galaxy seen from outside as one, is held by Temp/check-omega-hearth.cjs. What is held here is the body of grains it takes the place of, and hands back to.)
of('starfieldplus', 'hearth.ts').HEARTH.on = false;

// The site's own dyes on the default theme's ground.
const themes = fs.readFileSync(path.join(ROOT, 'app', 'lib', 'ui', 'themes.ts'), 'utf8');
const palette = {};
for (const name of E.DYES) {
  const camel = name.replace(/-(.)/g, (_, c) => c.toUpperCase());
  const found = new RegExp(`\\n\\s*${camel}: '(#[0-9a-f]{6})'`, 'i').exec(themes);
  if (found) palette[name] = E.pixelFromHex(found[1]);
}

/** The default theme's ground, as the empty sky is painted. */
const ground = E.mix(E.pixel(0, 0, 0), palette['brilliant-pink'], 0.16);

/** A galaxy as `newStars` takes it (`tilt` null: as CYCLICAL tilts it). */
function galaxy(kind, seed, { tilt = 0.6, home = false, portrait = true, heart = home ? PL.HOME_HEART : PL.heartOf(kind, seed) } = {}) {
  const lay = L.layoutGalaxy(kind, seed, U.makeUniverse(home ? U.UNIVERSE_SEED : seed), { heartR: heart?.r, count: home ? 320 : undefined });
  const world = { systems: lay.systems, holes: lay.holes, span: lay.span, atlas: null };
  if (portrait) {
    world.portrait = SR.portraitOf(kind, seed, lay.radius, lay.heart?.r ?? 0);
    if (tilt !== null) world.portrait.endTilt = tilt;
  }
  return { lay, world };
}

const VALUES = (changes = {}) => ({ ...K.parseValues(D.CYCLICAL_DEF, { music: 0, moments: 0, ...changes }) });
const env = (w, h, more = {}) => ({ w, h, pointer: null, solids: [], random: () => 0.5, ground, ...more });

/** A state on system `k` of a galaxy, at `p` of the roll out, stepped once there. */
function stateAt(world, w, h, values, k, p, more = {}) {
  const e = env(w, h, more);
  const state = ST.newStars(w, h, world);
  ST.goTo(state, k, values);
  Object.assign(state.visit, { arrive: 1, pitch: -0.32, yaw: 0.8 });
  ST.starfieldplusEngine.step(state, values, e);
  rollTo(state, values, p, e);
  return { state, e };
}
function rollTo(state, values, p, e) {
  const most = ST.zoomMost(state, state.visit, values);
  // (R12's roll `p`, in the galaxy's numbers: with G1 (SCALE-STRETCH 17.3: the pull-back is 24 rolls longer in the visit's own zoom)'s gear on a sun's visit zooms in its system's ruler, the galaxy STARS times
  // as far, the first STARS times out the gulf (sim.ts `outOf`). The gear off: g 1, as it was.)
  const g = state.visit.heart === undefined && state.visit.spot === undefined && state.features.omega === true ? STRETCH.RATIOS.STARS : 1; // (section 24: as sim.ts `outOf`, the unit carries SUN)
  state.visit.zoom = Math.max(ST.ZOOM_SYSTEM, g * ST.ZOOM_SYSTEM * (most / g / ST.ZOOM_SYSTEM) ** p);
  Object.assign(state.visit, { shown: state.visit.zoom, swing: 0 });
  ST.starfieldplusEngine.step(state, values, e);
}
function picture(state, values, w, h, e) {
  const pixels = new Uint32Array(w * h);
  state.glow = null;
  state.glowBase = null;
  // As it looks once the eye is used to it (EYE ADJUSTING), not straight after the jump here.
  Object.assign(state.eye, { usedTo: NaN, seen: NaN, level: 0, changed: -Infinity, drawn: NaN });
  // Through the layer its settings name (NATURAL, as OMEGA comes), as OMEGA draws it (`cyclical/dive.ts` `seen`): unset, COLOURS TRUE is no look at all and falls
  // back to WHITE, which nobody ever sees (this kit drew that from bec9d547 on, 2026-12-22).
  SEE.seeThrough(values);
  try {
    ST.starfieldplusEngine.render(state, values, pixels, palette, e);
  } finally {
    SEE.seeThrough(null);
  }
  return pixels;
}

module.exports = { of, stages: of('starfieldplus', 'stages.ts'), E, K, ST, U, D, PO, L, PL, palette, ground, galaxy, stateAt, rollTo, picture, VALUES, env };
