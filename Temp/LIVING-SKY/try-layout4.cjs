const { FIELD, LAYOUT, BD } = require('./wisps-load.cjs');
const path = require('node:path'); const fs = require('node:fs'); const ts = require('typescript');
const U = (() => { const js = ts.transpileModule(fs.readFileSync(path.join(BD, 'starfieldplus', 'universe.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText; const mod = { exports: {} }; new Function('module', 'exports', 'require', js)(mod, mod.exports, require); return mod.exports; })();
const input = U.makeUniverse();
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
for (const withField of [false, true]) {
  const clLump = [], spLump = [], armLump = [], poorCl = [], poorSp = [], ms = [], grow = [], ratio = [], farN = [], farClear = [], lonelyMax = [], farLonely = [];
  for (let seed = 1; seed <= 40; seed += 1) {
    const f = FIELD.fieldFor('spiral', seed, 2200, 'young');
    const t0 = process.hrtime.bigint();
    const lay = LAYOUT.layoutGalaxy('spiral', seed, input, withField ? { field: f } : {});
    ms.push(Number(process.hrtime.bigint() - t0) / 1e6);
    const g = lay.radius / 2200; grow.push(g);
    const s = lay.systems;
    for (let k = 0; k < lay.arms.arms; k += 1) for (let r = 600; r < 2000; r += 100) armLump.push(f.lump(k, r));
    const inner = [], outer = []; let far = 0, fc = Infinity;
    for (let i = 0; i < s.length; i += 1) {
      let b = Infinity;
      for (let j = 0; j < s.length; j += 1) if (j !== i) b = Math.min(b, Math.hypot(s[i].x - s[j].x, s[i].y - s[j].y, s[i].z - s[j].z));
      const rr = Math.hypot(s[i].x, s[i].z);
      const r = rr / lay.radius;
      if (r < 0.3) inner.push(b); if (r > 0.8) outer.push(b);
      const role = lay.roles[i], arm = lay.armOf[i];
      if ((role === 1 || role === 7) && arm >= 0) { const l = f.lump(arm, rr / g); (role === 1 ? clLump : spLump).push(l); (role === 1 ? poorCl : poorSp).push(l < 0.4 ? 1 : 0); }
      if (role === 9) { far += 1; fc = Math.min(fc, b); farLonely.push(lay.lonely[i]); }
    }
    ratio.push(mean(inner) / mean(outer)); farN.push(far); if (far) farClear.push(fc); lonelyMax.push(Math.max(...lay.lonely));
  }
  console.log(withField ? 'WITH' : 'NONE', '| lump at cluster suns', mean(clLump).toFixed(2), 'spine', mean(spLump).toFixed(2), 'arm avg', mean(armLump).toFixed(2), '| poor(<0.4) share cluster', mean(poorCl).toFixed(2), 'spine', mean(poorSp).toFixed(2), 'arm', mean(armLump.map((l) => (l < 0.4 ? 1 : 0))).toFixed(2));
  console.log('   nn ratio inner/outer mean', mean(ratio).toFixed(2), 'max', Math.max(...ratio).toFixed(2), '| growth', mean(grow).toFixed(3), Math.max(...grow).toFixed(2), '| ms median', ms.sort((a, b) => a - b)[20].toFixed(1), '| far', Math.min(...farN), Math.max(...farN), 'clear least', farClear.length ? Math.min(...farClear).toFixed(0) : '-', 'far lonely mean', farLonely.length ? mean(farLonely).toFixed(2) : '-', 'min', farLonely.length ? Math.min(...farLonely).toFixed(2) : '-', '| lonely max', Math.min(...lonelyMax).toFixed(2));
}
