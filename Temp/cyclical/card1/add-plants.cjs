// Adds the card 1 plants to Temp/cyclical/mutate-dive.cjs (RUNNING copied from ASKED; FRAME never measured).
const fs = require('fs');
const f = require('path').join(__dirname, '..', 'mutate-dive.cjs');
let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const at = 'const PLANTS = [\n';
if (s.split(at).length !== 2) throw new Error('anchor');
if (s.includes('card 1: RUNNING')) { console.log('already'); process.exit(0); }
const add = [
  "  // Card 1, the speed selector: RUNNING is measured from the world's own time, not copied from what was asked.",
  "  { name: 'card 1: RUNNING copied from ASKED', file: DIVE, from: 'const pace = (moved * 1000) / (real - was);', to: 'const pace = clock.pace;' },",
  "  { name: 'card 1: FRAME never measured', file: DIVE, from: 'PACE_METER.frameMs = PACE_METER.frameMs === 0 ? cost :', to: 'PACE_METER.frameMs = 0 * cost; void (' },",
].join('\n') + '\n';
s = s.replace(at, at + add);
fs.writeFileSync(f, s.replace(/\n/g, '\r\n'));
console.log('ok');
