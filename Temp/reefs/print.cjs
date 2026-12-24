// The ground without the switch, as one short print: made from claude/dried-sea's own files (f194d977) by  node Temp/reefs/print.cjs f194d977 > Temp/reefs/print.json
const crypto = require('node:crypto');
const D = require('./lib.cjs');
function printOf(L) {
  const h = crypto.createHash('sha1'), N = 20000, P = L.T.fibonacci(N);
  for (const [kind, most] of [['ocean', 12], ['temperate', 12], ['eye', 6], ['drowned', 6]]) for (const { id, w } of D.worldsOf(L, kind, most)) {
    h.update(id);
    for (let k = 0; k < N; k += 13) for (const fp of [0.01, 0.0005]) { const [b, v] = D.kindAt(L, w, [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], fp); h.update(`${b} ${v} ${L.T.OUT[1]} ${L.T.OUT[2]} ${L.T.OUT[3]};`); }
  }
  return h.digest('hex').slice(0, 16);
}
module.exports = { printOf };
if (require.main === module) { D.switchOn(false); console.log(JSON.stringify({ print: printOf(require('../terrain-readable/lib.cjs').load({ rev: process.argv[2] })) })); }
