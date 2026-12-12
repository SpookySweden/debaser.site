/**
 * Scratch: how a spiral's layout reads the field, without and with it (part 5 measurements). Not a check.
 * Run: node Temp/LIVING-SKY/try-layout.cjs
 */
const { FIELD, LAYOUT, BD } = require('./wisps-load.cjs');
const path = require('node:path');
const fs = require('node:fs');
const ts = require('typescript');
const U = (() => {
  const js = ts.transpileModule(fs.readFileSync(path.join(BD, 'starfieldplus', 'universe.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, require);
  return mod.exports;
})();
const input = U.makeUniverse();
const mean = (a) => (a.length === 0 ? NaN : a.reduce((x, y) => x + y, 0) / a.length);

for (const withField of [false, true]) {
  const rows = [];
  const grow = [];
  const ms = [];
  const lonelySpan = [];
  const farCount = [];
  const farNear = [];
  for (let seed = 1; seed <= 40; seed += 1) {
    const f = FIELD.fieldFor('spiral', seed, 2200, 'young');
    const t0 = process.hrtime.bigint();
    const lay = LAYOUT.layoutGalaxy('spiral', seed, input, withField ? { field: f } : {});
    ms.push(Number(process.hrtime.bigint() - t0) / 1e6);
    grow.push(lay.radius / 2200);
    const sys = lay.systems;
    const nn = (i) => {
      let b = Infinity;
      for (let j = 0; j < sys.length; j += 1) if (j !== i) b = Math.min(b, Math.hypot(sys[i].x - sys[j].x, sys[i].y - sys[j].y, sys[i].z - sys[j].z));
      return b;
    };
    const inner = [], outer = [], gas = { cluster: [], spine: [], loner: [] };
    let far = 0;
    let farClear = Infinity;
    sys.forEach((s, i) => {
      const r = Math.hypot(s.x, s.z) / lay.radius;
      const d = nn(i);
      if (r < 0.3) inner.push(d);
      if (r > 0.8 && r < 1.1) outer.push(d);
      const role = lay.roles[i];
      const at = f.at(s.x / (lay.radius / 2200), s.y / (lay.radius / 2200), s.z / (lay.radius / 2200));
      if (role === LAYOUT.ROLE.cluster) gas.cluster.push(at.gas);
      if (role === LAYOUT.ROLE.spine) gas.spine.push(at.gas);
      if (role === LAYOUT.ROLE.loner) gas.loner.push(at.gas);
      if (role === LAYOUT.ROLE.far) { far += 1; farClear = Math.min(farClear, d); }
    });
    farCount.push(far);
    if (far > 0) farNear.push(farClear);
    lonelySpan.push([Math.min(...lay.lonely), Math.max(...lay.lonely)]);
    rows.push({ inner: mean(inner), outer: mean(outer), cl: mean(gas.cluster), sp: mean(gas.spine), lo: mean(gas.loner) });
  }
  const avg = (k) => mean(rows.map((r) => r[k]).filter(Number.isFinite));
  console.log(withField ? 'WITH FIELD' : 'NO FIELD', '| nn inside 0.3R', avg('inner').toFixed(0), 'outside 0.8R', avg('outer').toFixed(0), '| gas at cluster', avg('cl').toFixed(2), 'spine', avg('sp').toFixed(2), 'loner', avg('lo').toFixed(2));
  console.log('   radius growth mean', mean(grow).toFixed(3), 'max', Math.max(...grow).toFixed(3), '| ms median', ms.sort((a, b) => a - b)[20].toFixed(1), 'max', Math.max(...ms).toFixed(0), '| far count', Math.min(...farCount), '..', Math.max(...farCount), 'least clearance', farNear.length ? Math.min(...farNear).toFixed(0) : '-', '| lonely max', Math.max(...lonelySpan.map((s) => s[1])).toFixed(2), 'min', Math.min(...lonelySpan.map((s) => s[0])).toFixed(2));
}
