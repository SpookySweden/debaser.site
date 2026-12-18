const fs = require('node:fs');
const file = require('node:path').join(__dirname, '..', '..', 'docs', 'STATE.md');
const lines = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n');
const a = lines.findIndex((l) => l.startsWith('<<<<<<< HEAD'));
const m = lines.findIndex((l) => l === '=======');
const z = lines.findIndex((l) => l.startsWith('>>>>>>> origin/main'));
if (a < 0 || m < 0 || z < 0) throw new Error('markers');
const mine = lines.slice(a + 1, m); // old G1 text (3 lines) + my new TRUE BODIES lines
const theirs = lines.slice(m + 1, z); // new G1 text (5 lines) + their old TRUE BODIES lines (3)
const myTB = mine.slice(mine.findIndex((l) => l.startsWith('  TRUE BODIES (2026-12-18)')));
const theirG1 = theirs.slice(0, theirs.findIndex((l) => l.startsWith('  TRUE BODIES (2026-12-18)')));
lines.splice(a, z - a + 1, ...theirG1, ...myTB);
fs.writeFileSync(file, lines.join('\n'));
