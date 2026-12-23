// The ground as drawn, GROWN.leaf off, against main's (8e606066), cell for cell: the plain colours and the readable ones, from orbit and low.
// (Temp/SPLIT-OMEGA/same-sky.cjs draws no ground colours: a big planted tint went unseen by it, 2026-12-23.)
//   node Temp/leaf-colour/frames.cjs            node Temp/leaf-colour/frames.cjs --plant   (the switch on: it must come out unlike)
const { load, fly } = require('../terrain-readable/lib.cjs');
const ON = [['palette.ts', 'import { LEAF_WATER_UNDER, ', 'import { GROWN, LEAF_WATER_UNDER, '], ['palette.ts', 'export const TONES = 5;', 'export const TONES = 5;\nGROWN.leaf.on = true;']];
const main = load({ rev: '8e606066' });
const mine = load({ plants: process.argv.includes('--plant') ? ON : [] });
let bad = 0;
let pictures = 0;
for (const read of [false, true]) {
  main.FIN.READ.on = read;
  mine.FIN.READ.on = read;
  for (const [kind, nth] of [['temperate', 36], ['temperate', 60], ['temperate', 4], ['temperate', 97], ['eye', 3]]) for (const away of [2.0, 1.012]) {
    const [a, b] = [main, mine].map((L) => { let got = null; fly(L, { kind, nth, away, path: 'still', frames: 1 }, (f) => { got = f.px.slice(); }); return got; });
    const off = a.reduce((n, v, i) => n + (v === b[i] ? 0 : 1), 0);
    pictures += 1;
    if (off > 0) bad += 1;
    console.log(`${off === 0 ? 'same' : 'UNLIKE'} ${read ? 'readable' : 'plain'} ${kind}:${nth} at ${away}: ${off} cells`);
  }
}
console.log(bad === 0 ? `ALL THE SAME: ${pictures} pictures` : `${bad} of ${pictures} pictures unlike`);
process.exit(bad === 0 ? 0 : 1);
