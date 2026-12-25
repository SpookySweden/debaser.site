/** THE SWOLLEN SUN, its inside worked out at every other cell, against the way it was: node Temp/SUNS-LIVES/giant-same.cjs <the other tree's folder> */
const path = require('node:path');
const { load } = require('../SPARKLE/kit.cjs');
const [A, B] = [load(path.resolve(process.argv[2]), 'was').at('starfieldplus/giant'), load(undefined, 'now').at('starfieldplus/giant')];
const [w, h] = [480, 270], inks = Uint32Array.from({ length: A.TONES }, (_, n) => (0xff000000 | (n * 26 + 10) * 0x010101) >>> 0);
const middle = (l, at = 0.5) => l.slice().sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * at))];
let bad = 0;
for (const [say, cells, uneven, dust, r] of [['like ours', 20, 0.2, 0, 60], ['like ours, filling the view', 20, 0.2, 0, 130], ['a great one', 8, 0.85, 0, 130], ['a great one behind its dust', 8, 0.85, 0.9, 130], ['a great one, past the edges of the view', 8, 0.85, 0.5, 230], ['small', 20, 0.2, 0, 14]]) {
  const look = { seed: 4242 + cells, cells, uneven, dust, toward: 0, drawn: 0 }, times = [[], []];
  const go = (G, k, n) => { const px = new Uint32Array(w * h); const t = process.hrtime.bigint(); G.drawGiant(px, w, h, 240.4, 135.3, r, look, inks, n / 60, n / 700, 1); times[k].push(Number(process.hrtime.bigint() - t) / 1e6); return px; };
  let [one, two] = [null, null];
  for (let n = 0; n < 160; n += 1) { one = go(A, 0, n); two = go(B, 1, n); }
  let [on, off, most] = [0, 0, 0];
  for (let i = 0; i < one.length; i += 1) { if (one[i] === 0 && two[i] === 0) continue; on += 1; const d = Math.abs((one[i] & 255) - (two[i] & 255)) / 26; if (d > 0.5) off += 1; if (one[i] !== 0 && two[i] !== 0) most = Math.max(most, d); }
  const good = off < 0.06 * on && most < 2.5;
  if (!good) bad += 1;
  console.log(`${good ? 'ok  ' : 'FAIL'} ${say}: ${((100 * off) / on).toFixed(2)}% of its cells another tone, at most ${most.toFixed(0)} tones off (where its rim comes apart a dot may stand beside where it stood); ms ${middle(times[1].slice(40)).toFixed(1)} (first ${times[1][0].toFixed(1)}), was ${middle(times[0].slice(40)).toFixed(1)} (first ${times[0][0].toFixed(1)})`);
}
process.exitCode = bad ? 1 : 0;
