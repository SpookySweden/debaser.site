// ONE WORD MORE FOR THE HOUR'S CHOOSER, tried in the two copies of 7-hours.sh: beside far tops it counts the land CLOSE BY: how much it rises and falls within 3 km of the bank, up to 1.5 marks at 450 m. With the bones good places are rarer and far better (7-small-rivers.cjs), so they have to be looked for.
// node Temp/bones-day/7-near.cjs <a copy>      changes Temp/land-for-all/choose.cjs there, each text found exactly once
const fs = require('node:fs'), path = require('node:path'), f = path.join(process.argv[2], 'Temp/land-for-all/choose.cjs'); let t = fs.readFileSync(f, 'utf8');
for (const [a, b] of [
  ["out.sort((a, b) => b.mark - a.mark); for (const b of out.slice(0, 3))", "const X = require('../world-ladder/lib.cjs'), B = require('../land-bones/lib.cjs'); for (const b of out) { const z = B.square(l, { land }, b.at, 5, 48, 125); let lo = 1e9, hi = -1e9; for (let y = 0; y < 48; y += 1) for (let x = 0; x < 48; x += 1) if (Math.hypot(x - 23.5, y - 23.5) <= 24) { lo = Math.min(lo, z[y * 48 + x]); hi = Math.max(hi, z[y * 48 + x]); } b.near = Math.round(hi - lo); b.mark += 1.5 * Math.min(1, b.near / 450); } void X; out.sort((a, b) => b.mark - a.mark); for (const b of out.slice(0, 3))"],
  ["`  ${key(o)} ${o.w.kind}: mark ${b.all.toFixed(2)} (", "`  ${key(o)} ${o.w.kind}: mark ${b.all.toFixed(2)} (within 3 km ${b.near} m, "],
]) { if (t.split(a).length !== 2) throw new Error(`not found once: ${a.slice(0, 60)}`); t = t.replace(a, () => b); }
fs.writeFileSync(f, t); console.log('the chooser asks for land close by:', f);
