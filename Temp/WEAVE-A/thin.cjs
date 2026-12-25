// The brief's first question: the same rope through all of its layer, a third, a tenth and a thirtieth. Does the weave come out? node thin.cjs <depth> <out.png>
"use strict";
const P = require("./png.cjs"), { lay } = require("./lay.cjs"), O = require("./over.cjs"), W = require("./woven.cjs"), k = Number(process.argv[2]), s = lay(k), row = [];
for (const share of [1, 1 / 3, 1 / 10, 1 / 30]) { // the slab where most of the rope's matter lies
  const n = Math.max(1, Math.round(s.bins * share)), all = new Float64Array(s.bins); for (let i = 0; i < s.w * s.h; i++) for (let z = 0; z < s.bins; z++) all[z] += Math.min(60, s.vol[(i * s.bins + z) * 2]);
  let best = 0, top = -1; for (let z = 0; z + n <= s.bins; z++) { let m = 0; for (let j = 0; j < n; j++) m += all[z + j]; if (m > top) { top = m; best = z; } }
  const p = O.paint(k, s, { glow: 1, from: best / s.bins, to: (best + n) / s.bins, by: Math.min(4, 1 / share ** 0.5) }), r = W.woven(p); row.push(P.scale(p, 2));
  console.log(`layer x ${share.toFixed(3)}: threads ${r.threads.toFixed(1)} on ${r.across.toFixed(0)} cells (${((10 * r.threads) / r.across).toFixed(2)} in ten), width ${r.width.toFixed(2)}, gaps ${r.gap.toFixed(2)}, along ${r.along.toFixed(0)}`);
}
P.write(process.argv[3], P.sheet([[row[0], row[1]], [row[2], row[3]]]));
