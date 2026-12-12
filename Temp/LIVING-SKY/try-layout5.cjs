const { FIELD, LAYOUT, BD } = require('./wisps-load.cjs');
const path = require('node:path'); const fs = require('node:fs'); const ts = require('typescript');
const U = (() => { const js = ts.transpileModule(fs.readFileSync(path.join(BD, 'starfieldplus', 'universe.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText; const mod = { exports: {} }; new Function('module', 'exports', 'require', js)(mod, mod.exports, require); return mod.exports; })();
const input = U.makeUniverse();
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
for (const tries of [1, 8, 16]) {
  LAYOUT.BY_PLACE.clusterTries = tries;
  const sc = [], gas = [], base = [], rad = [];
  for (let seed = 1; seed <= 40; seed += 1) {
    const f = FIELD.fieldFor('spiral', seed, 2200, 'young');
    const lay = LAYOUT.layoutGalaxy('spiral', seed, input, { field: f });
    const g = lay.radius / 2200;
    for (let k = 0; k < lay.arms.arms; k += 1) for (let r = 600; r < 2000; r += 100) { const a = LAYOUT.armAngle(lay.arms, k, r, 1); const at = f.at(r * Math.cos(a), 0, r * Math.sin(a)); base.push(at.gas * at.stars); }
    for (let i = 0; i < lay.systems.length; i += 1) if (lay.roles[i] === 1 && lay.armOf[i] >= 0) {
      const s = lay.systems[i]; const rr = Math.hypot(s.x, s.z) / g; const k = lay.armOf[i]; const a = LAYOUT.armAngle(lay.arms, k, rr, 1);
      const at = f.at(rr * Math.cos(a), 0, rr * Math.sin(a)); sc.push(at.gas * at.stars); gas.push(at.gas); rad.push(rr / 2200);
    }
  }
  console.log('tries', tries, '| line gas*stars at cluster suns', mean(sc).toFixed(3), 'vs arm average', mean(base).toFixed(3), '| line gas at cluster', mean(gas).toFixed(2), '| mean radius/R', mean(rad).toFixed(2));
}
