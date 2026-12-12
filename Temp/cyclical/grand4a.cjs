// GRAND 4 (a): the web's deepest zoom 48 -> 160, the biggest oval 72 cells (GRAND.md part 4).
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', 'app/lib/backdrops/cyclical/sim.ts');
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const pairs = [
  [" * galaxy seen from afar), and how big (cells per zoom); how far the camera eases toward where it is sent each step.\n */\nexport const ZOOM = { most: 48,",
   " * galaxy seen from afar), and how big (cells per zoom); how far the camera eases toward where it is sent each step. GRAND part 4:\n * the deepest 160 (was 48, 23 rolls from the whole cosmos), where a spiral's or a giant's oval is about 64 cells long.\n */\nexport const ZOOM = { most: 160,"],
  ['size: [0.6, 1, 1.5] as readonly number[], most: 96,', 'size: [0.6, 1, 1.5] as readonly number[], most: 72,'],
];
for (const [a, b] of pairs) {
  if (s.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 70));
  s = s.replace(a, () => b);
}
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
