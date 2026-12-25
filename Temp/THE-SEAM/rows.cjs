/* What a ride wrote down, where something is wrong: node Temp/THE-SEAM/rows.cjs <folder> [--each 12: and every so many] */
'use strict';
const r = JSON.parse(require('fs').readFileSync(`${process.argv[2]}/rows.json`)), i = process.argv.indexOf('--each'), each = i < 0 ? 0 : +process.argv[i + 1];
for (const x of r) if (x.same < 0.6 || x.light > 10 || x.lit < 20 || (each && x.f % each === 0)) console.log(`${x.f} ${x.what} ${x.wide.toFixed(1)} sh ${x.share.toFixed(2)} th ${x.there} L ${x.light.toFixed(0)} s ${x.same.toFixed(2)} off ${x.off.toFixed(1)} lit ${x.lit.toFixed(0)} ${x.laid}`.slice(0, 360));
