// Push 2b: SPEC-starfield-3's push 2b section says each galaxy's holes come from its own seed (seed + 7), the plant count
// (23), and that the windows-hidden pictures are taken last.
const fs = require('node:fs');
const FILE = 'SPEC-starfield-3.md';
let s = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
const swap = (from, to) => {
  if (s.split(from).length !== 2) throw new Error(`not found once: ${from.slice(0, 60)}`);
  s = s.replace(from, () => to);
};
swap(
  'Every other galaxy is `makeUniverse(seed)` and `makeHoles`, STARFIELDPLUS\'s own makers by import',
  'Every other galaxy is `makeUniverse(seed)` and `makeHoles(systems, seed + 7)` (its holes from its own seed, as THE\n  universe\'s are from 1998 + 7), STARFIELDPLUS\'s own makers by import',
);
swap('`mutate-dive` 22 of 22 red (9 new: the + key narrowed,', '`mutate-dive` 23 of 23 red (10 new: the + key narrowed, every galaxy\'s holes from THE universe\'s seed,');
swap(
  'Drive step 10 takes its pictures with every window put away (the site\'s own SANDBOX rule)',
  'Drive step 10 takes its pictures with every window put away (the site\'s own SANDBOX rule), last, after every promise: hiding the windows in the middle of a visit re-centres it, and after that two ESCs from a planet\'s air did not leave the visit in the browser (not reproduced in Node; told to the STARFIELD lane as a suspected STARFIELDPLUS quirk)',
);
fs.writeFileSync(FILE, s);
console.log('ok');
