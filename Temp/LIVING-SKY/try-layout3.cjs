const { FIELD, LAYOUT, BD } = require('./wisps-load.cjs');
const path = require('node:path'); const fs = require('node:fs'); const ts = require('typescript');
const U = (() => { const js = ts.transpileModule(fs.readFileSync(path.join(BD, 'starfieldplus', 'universe.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText; const mod = { exports: {} }; new Function('module', 'exports', 'require', js)(mod, mod.exports, require); return mod.exports; })();
const input = U.makeUniverse();
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
for (const apartMost of [140, 150, 160, 170]) {
  LAYOUT.BY_PLACE.apartMost = apartMost;
  const grow = [], inner = [], outer = [], cl = [], sp = [];
  for (let seed = 1; seed <= 30; seed += 1) {
    const f = FIELD.fieldFor('spiral', seed, 2200, 'young');
    const lay = LAYOUT.layoutGalaxy('spiral', seed, input, { field: f });
    grow.push(lay.radius / 2200);
    const s = lay.systems, g = lay.radius / 2200;
    for (let i = 0; i < s.length; i += 1) {
      let b = Infinity;
      for (let j = 0; j < s.length; j += 1) if (j !== i) b = Math.min(b, Math.hypot(s[i].x - s[j].x, s[i].y - s[j].y, s[i].z - s[j].z));
      const r = Math.hypot(s[i].x, s[i].z) / lay.radius;
      if (r < 0.3) inner.push(b); if (r > 0.8 && r < 1.1) outer.push(b);
      const at = f.at(s[i].x / g, s[i].y / g, s[i].z / g);
      if (lay.roles[i] === 1) cl.push(at.gas); if (lay.roles[i] === 7) sp.push(at.gas);
    }
  }
  console.log('apartMost', apartMost, 'growth mean', mean(grow).toFixed(3), 'max', Math.max(...grow).toFixed(2), '| nn inner', mean(inner).toFixed(0), 'outer', mean(outer).toFixed(0), '| gas cluster', mean(cl).toFixed(2), 'spine', mean(sp).toFixed(2));
}
