/*
 * LOOK BACK, switched off against main: two skies side by side in one process, the same rolls and the same clock, every cell compared, at a world, among the suns and on the ground, at ten minutes of the hour.
 *   node Temp/look-back/same.cjs <main's commit> <stage> [--on: the fault, the switch left on: it must be seen]
 */
const K = require('./kit.cjs'), [, , main, stage] = process.argv, on = process.argv.includes('--on');
const [a, b] = [K.stand(null, { root: main, stage, plain: true }), K.stand(on, { stage, plain: true })];
let [pictures, red, cells] = [0, 0, 0];
for (const m of [10, 14.9, 16, 17, 19, 23.2, 30, 36.5, 44, 50]) {
  for (const me of [a, b]) me.minute(m);
  for (let k = 0; k < 30; k += 1) { if (k === 12) for (const me of [a, b]) me.act('left'); a.picture(); b.picture(); let n = 0; for (let i = 0; i < a.px.length; i += 1) if (a.px[i] !== b.px[i]) n += 1; pictures += 1; if (n > 0) red += 1; cells += n; }
}
const seen = red > 0;
console.log(`${stage}: ${pictures} pictures of ${K.W} x ${K.H}, ${red} differ (${cells} cells)${on ? (seen ? ': the fault is seen' : ': THE FAULT IS NOT SEEN') : ''}`);
process.exitCode = on === seen ? 0 : 1;
