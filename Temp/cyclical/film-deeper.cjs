// The dive meter after GRAND 4 (a): the web's deepest is 160, not 48, about 6 rolls further (ln(160/48)/ln(1.25) = 5.4), so
// each scenario roll count that was meant to reach the deepest web or a galaxy gets 6 more. Older trees (48) roll 6 further in.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', 'scripts', 'omega-dive-film.cjs');
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const pairs = [
  ['    for (const rolls of [9, 24]) {\n', '    for (const rolls of [9, 30]) {\n'],
  ['    for (const rolls of [10, 30]) {\n', '    for (const rolls of [10, 36]) {\n'],
  ["    steps(run, 90);\n    for (let k = 0; k < 40; k += 1) roll(run, 'wheel-in', 6);\n", "    steps(run, 90);\n    for (let k = 0; k < 46; k += 1) roll(run, 'wheel-in', 6);\n"],
  ["    for (let k = 0; k < 20; k += 1) roll(run, 'wheel-in', 4);\n    movePointer(run, 4, H - 5);\n", "    for (let k = 0; k < 26; k += 1) roll(run, 'wheel-in', 4);\n    movePointer(run, 4, H - 5);\n"],
];
for (const [a, b] of pairs) {
  if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 70));
  s = s.replace(a, () => b);
}
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
