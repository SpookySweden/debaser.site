/**
 * Loads LIVING SKY's wisps.ts and field.ts for a check or a try (TypeScript turned to plain JS by `typescript`, no build).
 * `load(file)` from `app/lib/backdrops/...`; `WISPS_SRC` / `FIELD_SRC` in the environment point at a planted copy.
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..', '..');
const BD = path.join(ROOT, 'app', 'lib', 'backdrops');
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod.exports);
  const req = (name) => {
    if (name.endsWith('/universe')) return load(path.join(BD, 'starfieldplus', 'universe.ts'));
    if (name === './layout') return load(path.join(BD, 'cyclical', 'layout.ts'));
    if (name === './phase-layer') return {};
    if (name === './wisps') return {};
    return require(name);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const WISPS = load(process.env.WISPS_SRC || path.join(BD, 'starfieldplus', 'wisps.ts'));
const STARSKY = load(process.env.STARSKY_SRC || path.join(BD, 'starfieldplus', 'starsky.ts'));
const GASLIGHT = load(process.env.GASLIGHT_SRC || path.join(BD, 'starfieldplus', 'gaslight.ts'));
const GASFLOW = load(process.env.GASFLOW_SRC || path.join(BD, 'starfieldplus', 'gasflow.ts'));
const HEARTGAS = load(process.env.HEARTGAS_SRC || path.join(BD, 'starfieldplus', 'heartgas.ts'));
const SKYDIAL = load(process.env.SKYDIAL_SRC || path.join(BD, 'starfieldplus', 'skydial.ts'));
const FIELD = load(process.env.FIELD_SRC || path.join(BD, 'cyclical', 'field.ts'));
const LAYOUT = load(process.env.LAYOUT_SRC ? process.env.LAYOUT_SRC : path.join(BD, 'cyclical', 'layout.ts'));
module.exports = { WISPS, STARSKY, GASLIGHT, GASFLOW, SKYDIAL, HEARTGAS, FIELD, LAYOUT, ROOT, BD };
