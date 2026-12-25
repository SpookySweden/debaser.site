// Picks from a sheet of ropes.cjs, in full, each with its numbers; --take n writes that one into where.json. node picks.cjs <depth> <sheet.json> 13,37 <out.png> [take]
"use strict";
const fs = require("fs"), P = require("./png.cjs"), { lay } = require("./lay.cjs"), O = require("./over.cjs"), W = require("./woven.cjs"), L = require("./lights.cjs"), [, , k, from, which, out, take] = process.argv, all = JSON.parse(fs.readFileSync(from)), row = [];
for (const n of which.split(",").map(Number)) { const p = O.paint(+k, lay(+k, { where: all[n], keep: false }), L[k]), r = W.woven(p); console.log(`${n}: threads ${r.threads.toFixed(1)} (${((10 * r.threads) / r.across).toFixed(2)} in ten) width ${r.width.toFixed(2)} gaps ${r.gap.toFixed(2)} along ${r.along.toFixed(0)}`); row.push(P.scale(p, 2)); }
const rows = []; while (row.length) rows.push(row.splice(0, 2)); P.write(out, P.sheet(rows));
if (take !== undefined) { const f = `${__dirname}/where.json`, w = JSON.parse(fs.readFileSync(f)); Object.assign(w[k], all[+take]); fs.writeFileSync(f, JSON.stringify(w, null, 1) + "\n"); }
