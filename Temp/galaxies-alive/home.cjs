/* GALAXIES THAT LIVE: HOME's own life in a cycle, moment by moment. Run: node Temp/galaxies-alive/home.cjs [cycle] */
'use strict';
const path = require('node:path'), { loader } = require('../no-hitch/kit.cjs'), L = loader(path.join(__dirname, '..', '..'));
const R = L('cyclical/rails.ts'), P = L('cyclical/places.ts'), F = L('cyclical/form.ts'), K = L('cyclical/form-look.ts');
for (const n of (process.argv[2] ? [Number(process.argv[2])] : [900, 901])) {
  const c = R.makeCycle(0, n, { detail: 'low' }), home = P.placesOf(c).home, i = Array.from({ length: c.matter.n }, (_, k) => k).find((k) => home[P.patchIndexOf(c.matter.qx[k], c.matter.qy[k])] === 1);
  console.log(`cycle ${n}: HOME dot ${i} lights at ${c.ignite[i].toFixed(3)}, burns for ${c.tau[i].toFixed(3)}, taken at ${c.swallow[i].toFixed(3)}`);
  for (const f of [0.28, 0.3, 0.32, 0.36, 0.45, 0.6]) { const q = F.formInto(K.newForm(), { kind: 'spiral', patch: 0, ignite: c.ignite[i], tau: c.tau[i], meetings: [], kindOf: () => 'spiral' }, f); console.log(`  ${f}: size ${q.size.toFixed(2)} lumps ${q.rag.toFixed(2)} arms ${q.arms.toFixed(2)}`); }
}
