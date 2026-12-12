// Takes GRAND 4 (a)'s six extra rolls back out of scripts/omega-dive-film.cjs (the 60 Hz web lands alone, at the deepest 48;
// (a) is held in Temp/cyclical/g4a-web60.patch until GRAND 4 (b)). Each swap must be there exactly once.
const fs = require('fs');
const f = 'scripts/omega-dive-film.cjs';
let s = fs.readFileSync(f, 'utf8');
for (const [a, b] of [
  ['for (const rolls of [9, 30]) {', 'for (const rolls of [9, 24]) {'],
  ["for (let k = 0; k < 26; k += 1) roll(run, 'wheel-in', 4);", "for (let k = 0; k < 20; k += 1) roll(run, 'wheel-in', 4);"],
  ["for (let k = 0; k < 46; k += 1) roll(run, 'wheel-in', 6);", "for (let k = 0; k < 40; k += 1) roll(run, 'wheel-in', 6);"],
  ['for (const rolls of [10, 36]) {', 'for (const rolls of [10, 30]) {'],
]) {
  if (s.split(a).length !== 2) throw new Error(`not once: ${a}`);
  s = s.replace(a, () => b);
}
fs.writeFileSync(f, s);
console.log('ok');
