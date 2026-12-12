const { FIELD, LAYOUT, BD } = require('./wisps-load.cjs');
const path = require('node:path'); const fs = require('node:fs'); const ts = require('typescript');
const U = (() => { const js = ts.transpileModule(fs.readFileSync(path.join(BD, 'starfieldplus', 'universe.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText; const mod = { exports: {} }; new Function('module', 'exports', 'require', js)(mod, mod.exports, require); return mod.exports; })();
const input = U.makeUniverse();
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const trial = (label, opts) => {
  Object.assign(LAYOUT.BY_PLACE, opts.by || {});
  const gas = [], poor = [], n = [];
  for (let seed = 1; seed <= 40; seed += 1) {
    const f = FIELD.fieldFor('spiral', seed, 2200, 'young');
    const lay = LAYOUT.layoutGalaxy('spiral', seed, input, opts.field === false ? {} : { field: f });
    const g = lay.radius / 2200; let c = 0;
    for (let i = 0; i < lay.systems.length; i += 1) if (lay.roles[i] === 7 && lay.armOf[i] >= 0) {
      const r = Math.hypot(lay.systems[i].x, lay.systems[i].z) / g; const a = LAYOUT.armAngle(lay.arms, lay.armOf[i], r, 1);
      const at = f.at(r * Math.cos(a), 0, r * Math.sin(a)); gas.push(at.gas); poor.push(at.gas < 0.15 ? 1 : 0); c += 1;
    }
    n.push(c);
  }
  console.log(label, 'line gas', mean(gas).toFixed(3), 'poor(<0.15) share', mean(poor).toFixed(3), 'spine suns/galaxy', mean(n).toFixed(0));
};
trial('control   ', { field: false });
trial('keeps 0 gas .8', { by: { spineKeeps: 0, spineGas: 0.8 } });
trial('keeps 0 gas 1.2', { by: { spineKeeps: 0, spineGas: 1.2 } });
trial('keeps 0 gas 2', { by: { spineKeeps: 0, spineGas: 2 } });
