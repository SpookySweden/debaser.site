const { FIELD, LAYOUT, BD } = require('./wisps-load.cjs');
const path = require('node:path'); const fs = require('node:fs'); const ts = require('typescript');
const U = (() => { const js = ts.transpileModule(fs.readFileSync(path.join(BD, 'starfieldplus', 'universe.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText; const mod = { exports: {} }; new Function('module', 'exports', 'require', js)(mod, mod.exports, require); return mod.exports; })();
const input = U.makeUniverse();
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
for (const keeps of [1, 0.3, 0]) {
  LAYOUT.BY_PLACE.spineKeeps = keeps;
  const gas = [], rr = [];
  for (let seed = 1; seed <= 40; seed += 1) {
    const f = FIELD.fieldFor('spiral', seed, 2200, 'young');
    const lay = LAYOUT.layoutGalaxy('spiral', seed, input, { field: f });
    const g = lay.radius / 2200;
    for (let i = 0; i < lay.systems.length; i += 1) if (lay.roles[i] === 7 && lay.armOf[i] >= 0) {
      const r = Math.hypot(lay.systems[i].x, lay.systems[i].z) / g; const a = LAYOUT.armAngle(lay.arms, lay.armOf[i], r, 1);
      gas.push(f.at(r * Math.cos(a), 0, r * Math.sin(a)).gas); rr.push(r / 2200);
    }
  }
  console.log('spineKeeps', keeps, 'line gas', mean(gas).toFixed(3), 'mean r/R', mean(rr).toFixed(2), 'n', gas.length);
}
