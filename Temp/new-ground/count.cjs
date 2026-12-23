// THE NEW GROUND: what the net sets down, standing, on the lines of BRIEF.md part 0: the pieces, by what they are. (No times: laptop.cjs has those.) node Temp/new-ground/count.cjs [plant]
const { load, fly } = require('../terrain-readable/lib.cjs');
const L = load({ plants: require('./plants.cjs')[process.argv[2]] ?? [] });
L.FIN.READ.on = true; L.GROUND.on = true;
const rows = [];
for (const [view, kind, nth, away] of [['green 1.012', 'temperate', 0, 1.012], ['green 1.05', 'temperate', 0, 1.05], ['green 2.2', 'temperate', 0, 2.2], ['sand 1.012', 'desert', 4, 1.012], ['sand 1.5', 'desert', 4, 1.5]]) fly(L, { kind, nth, away, path: 'drag', frames: 1, skip: 40, W: 384, H: 216, clouds: false }, () => rows.push({ view, ...Object.fromEntries(Object.entries(L.NET.COUNT).filter(([k]) => k !== 'bakeMs' && k !== 'ms')) }));
console.table(rows);
