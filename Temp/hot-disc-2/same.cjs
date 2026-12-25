/*
 * HOT DISC 1B draws HOT DISC's picture, cell for cell, only sooner: `node Temp/hot-disc-2/same.cjs [--plants]`, about half a minute.
 * 36 views of each of three great holes (from far to close, all round, from over and under), at three levels of detail, coming in and wholly there, moving
 * and standing still (the lines of sight given back); and without a page (STARFIELDPLUS) `main`'s picture. (`NEW`: another file in the place of `grand-1b.ts.txt`.)
 */
const path = require('node:path');
const K = require('../hot-disc/kit.cjs');
const NEW = K.read(process.env.NEW ?? path.join(__dirname, 'grand-1b.ts.txt'));
const HOT = K.read(path.join(__dirname, '..', 'hot-disc', 'grand-hot.ts.txt'));
// (First those of HOT DISC's own check, as it stands before them.)
const views = [[2.4], [1], [0.5], [0.35, 0.9, 0.05], [0.2], [0.5, 2.2, -0.5]];
for (let n = 0; n < 30; n += 1) views.push([0.16 * 1.105 ** n, (n * 2.39996) % 6.283, Math.sin(n * 1.7) * 0.9]);
process.env.VIEWS = JSON.stringify(views);
const C = require('../hot-disc/check.cjs');
const all = C.views();
function differ(text) {
  const [now, hot, main] = [text, HOT, K.BEFORE].map((t) => K.load(t)('starfieldplus/grand.ts'));
  const bad = new Map();
  let pictures = 0;
  for (const [n, view] of all.entries()) for (const share of [1, 0.7, 0.3]) for (const part of n % 5 === 0 ? [1, 0.4] : [1]) for (const [what, old, page] of [['HOT DISC', hot, view.page], ['main', main, undefined]]) {
    const look = { share, part, page };
    const was = C.drawn(old, view, look);
    // (Twice more, for the lines of sight kept from the last picture.)
    for (let k = 0; k < (n % 5 === 0 ? 3 : 1); k += 1) {
      const px = C.drawn(now, view, look);
      let off = 0;
      for (let i = 0; i < px.length; i += 1) if (px[i] !== was[i]) off += 1;
      pictures += 1;
      if (off > 0 && !bad.has(what)) bad.set(what, `${off} cells other than ${what}'s (${view.hole} at ${view.zoom.toFixed(2)}, detail ${share}, part ${part})`);
    }
  }
  return { bad, pictures };
}
const { bad, pictures } = differ(NEW);
let red = bad.size;
console.log(`${pictures} pictures`);
for (const what of bad.values()) console.log('RED ' + what);
if (process.argv.includes('--plants')) for (const [name, a, b] of [
  ['a block taken for empty too soon', 'const NOTHING = 0.028;', 'const NOTHING = 0.05;'],
  ['the row below asked where the row above is', '+ (k < 2 ? 0 : askOf[of + 4])', ''],
  ['two minuses make a cell that hides', 'bright <= HIDES_FROM || (rim', '(rim'],
  ['the second crossing not turned half way round', '      sine = -sine;\n', ''],
]) {
  const got = differ(K.plant(NEW, a, b)).bad;
  if (got.size === 0) red += 1;
  console.log(`${got.size > 0 ? 'seen red' : 'MISSED  '} ${name}: ${[...got.values()].join('; ')}`);
}
console.log(red === 0 ? 'the same picture, cell for cell' : `${red} RED`);
process.exitCode = red === 0 ? 0 : 1;
