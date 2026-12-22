// Builds probe-film-nospread.cjs: the dive meter with GL6b's spread turned off (SPREAD.on false), to see whether the spread alone
// takes the web dot off the pointer.
const fs = require('fs');
const path = require('path');
let s = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'scripts', 'omega-dive-film.cjs'), 'utf8').replace(/\r\n/g, '\n');
s = s.replace(/__dirname/g, JSON.stringify(path.join(__dirname, '..', '..', '..', 'scripts')));
const a = "const S = loadTs(path.join(OUT, 'cyclical/sim.ts'));\n";
if (s.split(a).length !== 2) throw new Error('no fit');
s = s.replace(a, () => `${a}loadTs(path.join(OUT, 'cyclical/cosmology.ts')).SPREAD.on = false;\n`);
fs.writeFileSync(path.join(__dirname, 'probe-film-nospread.cjs'), s);
console.log('written');
