// One river from 400 km to 1 km, one picture below the other: node Temp/world-ladder/pictures.cjs [world] [which spot] [file]
const X = require('./lib.cjs'), path = require('node:path'); const [name = 'temperate:3', nth = '0', file = 'one-river.png'] = process.argv.slice(2);
const L = X.open({}, name.startsWith('ice') ? 'rain,seas,ice' : undefined), W = X.world(L, name); const s = X.riverSpots(L, W.land, +nth + 1); let q = s[+nth]; const list = [];
// (Each picture's middle is on the river: the lowest place with that river's water near the middle of the one before.)
let water = 0;
for (const [km, l] of [[400, 3], [100, 4], [25, 5], [5, 6], [1, 7]]) {
  const p = X.growAt(L, W.land, l, q), r = L.DEEP.riversOf(W.land, p.name, 4), [x, y] = X.within(L, p.name, q); let best = -1, far = 1e9; if (water === 0) for (let k = 0; k < r.length; k += 8) if (Math.hypot(r[k] - x, r[k + 1] - y) < 9) water = Math.max(water, r[k + 6]);
  for (let k = 0; k < r.length; k += 8) { const d = Math.hypot(r[k] - x, r[k + 1] - y); if (r[k + 6] > water * 0.6 && d < far) { far = d; best = k; } } if (best >= 0) q = X.placeOf(L, p.name, r[best], r[best + 1]);
  const t = X.now(), a = X.above(L, W.land, q, km * 1000); list.push(a); console.log(`${km} km: level ${a.l}, ${a.pieces} pieces, the river ${far.toFixed(1)} samples from where the picture before had it, ${(water / 1e6).toFixed(0)} square km of rain, ${(X.now() - t).toFixed(0)} ms`);
}
X.stack(path.join(X.OUT, 'stills', file), list);
