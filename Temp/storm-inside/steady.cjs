// How much of the picture changes from one to the next, riding (rain and lightning left out): today's (off) against this (on), at the same moments. `node Temp/storm-inside/steady.cjs`
const path = require('node:path');
const B = require('./bench.cjs');
const OUT = path.join(B.ROOT, 'Temp/storm-inside/out/tree/backdrops');
const { INSIDE } = require(path.join(OUT, 'starfieldplus/inside.js'));
const [word, place, name, wait, ride] = { water: ['water', [23, 1, 4], 'MITA', 880, 900], rough: ['water, out of the eye', [4, 0, 1], 'LOSA', 600, 900], gas: ['gas', [1, 0, 2], 'NELIN', 600, 900], eye: ['gas, in the eye', [1, 0, 1], 'ORRA', 600, 900] }[process.argv[2]];
INSIDE.falls = INSIDE.flashes = false;
const far = (a, b) => Math.abs((a & 255) - (b & 255)) > 12 || Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)) > 12 || Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255)) > 12;
const shares = [];
for (const on of [false, true]) {
  INSIDE.on = on;
  const k = B.open(OUT, place);
  k.run(wait);
  k.act(`storm:${name}`);
  k.run(ride - 60);
  for (let n = 0; n < 30; n += 1) { k.run(2); k.draw(); }
  let was = null;
  let [sum, most, all] = [0, 0, 0];
  for (let n = 0; n < 240; n += 1) {
    k.run(1);
    k.draw();
    if (was) { let c = 0; for (let i = 0; i < was.length; i += 1) if (far(was[i], k.pixels[i])) c += 1; sum += c / was.length; most = Math.max(most, c / was.length); all += 1; }
    was = k.pixels.slice();
  }
  shares.push([sum / all, most]);
}
console.log(`${word}: today ${(shares[0][0] * 100).toFixed(1)}% a picture (most ${(shares[0][1] * 100).toFixed(1)}), inside ${(shares[1][0] * 100).toFixed(1)}% (most ${(shares[1][1] * 100).toFixed(1)})`);
