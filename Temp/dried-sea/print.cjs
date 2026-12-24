// The print of the SALT worlds' ground as claude/new-worlds (6513e74e) left it, for check-terrain-dried-sea.cjs OFF: its own terrain files, read out of git, drawn by the same loop.
//   node Temp/dried-sea/print.cjs   (writes print.json; only if that commit's ground is to be pinned anew)
const S = require('../terrain-bake2/loader.cjs'); S.switchOn('READ.on');
const crypto = require('node:crypto'), fs = require('node:fs'), path = require('node:path');
const { load } = require('../terrain-readable/lib.cjs');
const D = require('./lib.cjs');
const L = load({ rev: '6513e74e' }), h = crypto.createHash('sha1'), N = 20000, PTS = L.T.fibonacci(N);
for (const { id, w } of D.saltWorlds(L)) { h.update(id); for (let k = 0; k < N; k += 11) for (const fp of [0.01, 0.0005]) { const [b, v] = D.kindAt(L, w, [PTS[k * 3], PTS[k * 3 + 1], PTS[k * 3 + 2]], fp); h.update(`${b} ${v} ${L.T.OUT[1]} ${L.T.OUT[2]} ${L.T.OUT[3]};`); } }
const print = h.digest('hex').slice(0, 16);
fs.writeFileSync(path.join(__dirname, 'print.json'), JSON.stringify({ of: '6513e74e', print }));
console.log(print);
