/* The folds made starker, their mean kept at one: node Temp/posts2/folds.cjs FA FAY PA QA FB  prints what the build is told. */
'use strict';
const { loader } = require('../no-hitch/kit.cjs'), { ROOT } = require('../hearth/kit.cjs'), F = loader(ROOT, [])('starfieldplus/nebula/folds.ts'), t = F.foldsTable(), [FA, FAY, PA, QA, FB] = process.argv.slice(2).map(Number), c = (x) => Math.max(0, Math.min(1, x)), mean = (g) => { let s = 0; for (const x of t) s += g(x / 255); return s / t.length; }, f = (x) => `${(+x).toFixed(4)}f`;
const n = mean((a) => c((a - PA) * QA)), l = mean((a) => c((a - PA) * QA) ** 2), empty = mean((a) => Number((a - PA) * QA < 0.02)); console.error(`STARK: ${(100 * empty).toFixed(0)} in 100 of it empty`);
console.log(`-DSTARK -DFA=${f(FA)} -DFAY=${f(FAY)} -DPA=${f(PA)} -DQA=${f(QA)} -DNA=${f(1 / n)} -DLA=${f(1 / l)} -DFB=${f(FB)}`);
