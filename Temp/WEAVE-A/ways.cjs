// Several ways of LAYING, side by side in the depth's own light. node ways.cjs <depth> <out.png> '[{"power":0},{"power":0.5}]'
"use strict";
const P = require("./png.cjs"), { lay } = require("./lay.cjs"), O = require("./over.cjs"), W = require("./woven.cjs"), L = require("./lights.cjs"), k = Number(process.argv[2]), row = [];
for (const { light = {}, ...how } of JSON.parse(process.argv[4])) { const s = lay(k, how), p = O.paint(k, s, { ...L[k], ...light }), r = W.woven(p); console.log(`${k} ${JSON.stringify({ ...how, light }).slice(0, 80).padEnd(80)} threads ${r.threads.toFixed(1)} (${((10 * r.threads) / r.across).toFixed(2)} in ten) width ${r.width.toFixed(2)} gaps ${r.gap.toFixed(2)} along ${r.along.toFixed(0)} over ${r.over.toFixed(2)}; ${(s.ms / 1000).toFixed(1)} s`); row.push(P.scale(p, 2)); }
const rows = []; while (row.length) rows.push(row.splice(0, 2)); P.write(process.argv[3], P.sheet(rows));
