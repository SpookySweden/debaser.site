// C6's strip: what the hover says over one carried hole of cycle 2001 through its first 300 million years, from the compiled
// rails and cosmology (Temp/cyclical/c6-same/after, made by c6-same.cjs). Prints and writes Temp/cyclical/c6-strip.txt.
const fs = require('fs');
const path = require('path');
const OUT = path.resolve('Temp/cyclical/c6-same/after/backdrops/cyclical');
const K = require(path.join(OUT, 'cosmology.js'));
const R = require(path.join(OUT, 'rails.js'));
const words = (suns) => (suns >= 1e9 ? `${(suns / 1e9).toFixed(1)} BILLION SUNS` : suns >= 1e6 ? `${(suns / 1e6).toFixed(1)} MILLION SUNS` : `${(Math.round(suns / 1000) * 1000).toLocaleString('en-US')} SUNS`);
const years = (y) => (y >= 1e6 ? `${(y / 1e6).toFixed(1)} million years` : `${Math.round(y).toLocaleString('en-US')} years`);
const n = 2001;
const holes = R.holesOf(0, n, 0.5);
const hole = holes.find((h) => h.inherited);
const today = hole.mass0 * 1e9;
const lock = K.lockOf(hole.born, hole.id, n);
const lines = [`One carried hole of cycle ${n} (id ${hole.id}): its well locks at ${years(K.yearsAt(lock))}, it is complete at ${years(K.yearsAt(hole.born))} (before C6: f ${hole.fall.toFixed(3)}, ${years(K.yearsAt(hole.fall))}), grown by f ${K.grownAt(hole.born).toFixed(2)} (${years(K.yearsAt(K.grownAt(hole.born)))}); the rails' figure ${words(today)}.`, ''];
const at = [lock - 0.002, lock + 0.0005, (lock + hole.born) / 2, hole.born - 0.0003, hole.born, hole.born + 0.01, (hole.born + K.grownAt(hole.born)) / 2, K.grownAt(hole.born), 0.32];
for (const f of at) {
  const stage = K.seedStage(f, hole.born, hole.id, n);
  const suns = stage === 'rush' ? K.seedSuns(hole.id, n) : K.shownSuns(f, hole.born, hole.id, n, today);
  const hover = stage === 'none' ? '(nothing there yet)' : stage === 'rush' ? `THE WELL · GAS RUSHING IN · HEAVY SEED ${words(suns)}` : `BLACK HOLE · ${words(suns)} · ${stage === 'growing' ? 'GROWING' : 'STILL / SWALLOWING / QUIET (as before)'}`;
  const galaxy = stage === 'none' ? 'NO HEART YET' : stage === 'rush' ? `HEAVY SEED ${words(suns)}` : `HEART ${words(suns)}`;
  lines.push(`f ${f.toFixed(4)}  ${years(K.yearsAt(f)).padEnd(20)} hole: ${hover.padEnd(58)} its galaxy: ...· ${galaxy}`);
}
fs.writeFileSync('Temp/cyclical/c6-strip.txt', lines.join('\n') + '\n');
console.log(lines.join('\n'));
