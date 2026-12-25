/* The centre must not hang on how finely one reads: chosen on charts half as fine and on the whole ones. node Temp/LIFE-SHAPE/centres.cjs 480,456 */
'use strict';
const { bench } = require('./kit.cjs'), ns = process.argv[2].split(',').map(Number), b = bench({}), O = b.lib('life-once.ts'), R = b.lib('rails.ts'), F = b.lib('block-fields.ts');
for (const n of ns) { const r = b.P.makeRound({ u: 0, n, amp: F.makeFields(R.makeCycle(0, n, { detail: 'low' })).amp }, b.P.ROUND.radius * b.P.CELL_AT), a = O.heaviest(O.freeAt27(r)), c = O.heaviest(O.freeAt27(r, true)); console.log(`${n}: ${(Math.acos(Math.min(1, a.reduce((s, v, q) => s + v * c[q], 0))) * 180 / Math.PI).toFixed(2)} degrees apart`); }
