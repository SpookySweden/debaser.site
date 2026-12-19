// Builds probe-rolls2.cjs from probe-rolls.cjs: SPREAD=off turns GL6b's spread off after the loads (does the spread make seed 6's
// jump after "tab left a minute"?), and each crossing also prints the spread the frame before and now.
const fs = require('fs');
const path = require('path');
let s = fs.readFileSync(path.join(__dirname, 'probe-rolls.cjs'), 'utf8');
const a = "const R = require(path.join(OUT, 'cyclical/road.js'));\n";
if (s.split(a).length !== 2) throw new Error('no fit');
s = s.replace(a, () => `${a}const COS = require(path.join(OUT, 'cyclical/cosmology.js'));\nif (process.env.SPREAD === 'off') COS.SPREAD.on = false;\n`);
s = s.replace('console.log(`CROSS in frame ${frames}', 'console.log(`CROSS k ${COS.spreadAt(state.cosmos.rails.f)} f ${state.cosmos.rails.f.toFixed(5)} in frame ${frames}');
fs.writeFileSync(path.join(__dirname, 'probe-rolls2.cjs'), s);
console.log('written');
