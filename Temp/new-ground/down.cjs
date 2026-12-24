// THE NEW GROUND: the way down, picture by picture, without a clock: how many pieces, how many tiles come late, at every height. The site's own budgets can't be had without a clock, so nets are cut as if there were time for so many a picture.
//   node Temp/new-ground/down.cjs [plant]      the green flight of laptop.cjs, 384 x 216
const { load, fly } = require('../terrain-readable/lib.cjs');
const L = load({ bare: true, plants: require('./plants.cjs')[process.argv[2]] ?? [] });
L.FIN.READ.on = L.GROUND.on = true;
const rows = [];
fly(L, { kind: 'temperate', nth: 0, path: 'down', away: 1.006, frames: 170, W: 384, H: 216, clouds: false }, (f) => { const C = L.NET.COUNT; rows.push([Math.hypot(f.probe.CE[0], f.probe.CE[1], f.probe.CE[2]) - 1, C.pieces, C.flat, C.snipped, C.cut, C.tiles, C.baked, L.NET.moving() * 100 | 0]); });
for (let n = 0; n < rows.length; n += 8) console.log(rows[n].map((v, k) => (k ? String(v).padStart(7) : v.toFixed(4))).join(' '));
const p = rows.map((r) => r[1]).sort((a, b) => a - b);
console.log(`pieces: the middle ${p[p.length >> 1]}, the most ${p[p.length - 1]}; over 9000 in ${p.filter((x) => x > 9000).length} of ${p.length} pictures; nets cut: ${rows.reduce((a, r) => a + r[6], 0)}`);
