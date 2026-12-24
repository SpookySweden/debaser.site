// How many pieces the views of laptop.cjs set down, and the way down's most, with a change in memory only (PLANT: [[file, from, to], ...]).
const { load, fly } = require('../terrain-readable/lib.cjs');
const L = load({ bare: true, plants: JSON.parse(process.env.PLANT ?? '[]') });
L.GROUND.on = true;
const out = [];
for (const [kind, nth, away] of [['temperate', 0, 1.012], ['temperate', 0, 1.05], ['temperate', 0, 2.2], ['desert', 4, 1.012], ['desert', 4, 1.5]]) { let p = 0, t = 0; fly(L, { kind, nth, away, path: 'drag', frames: 1, skip: 40, W: 384, H: 216, clouds: false }, () => { p = L.NET.COUNT.pieces; t = L.NET.COUNT.tiles; }); out.push(`${kind} ${away}: ${p} (${t} tiles)`); }
let most = 0, sum = 0, n = 0;
fly(L, { kind: 'temperate', nth: 0, away: 1.006, path: 'down', frames: 170, every: 2, W: 384, H: 216, clouds: false }, () => { const p = L.NET.COUNT.pieces; if (p > most) most = p; sum += p; n += 1; });
console.log(out.join(', '), `| down: ${Math.round(sum / n)} in the middle, ${most} most`);
