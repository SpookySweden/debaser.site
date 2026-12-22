// What a picture of the ground costs in this machine's own time, before and after: a view a line, the middle of many pictures, the best of three goes (milliseconds). Each
// version runs in a process of its own (side by side in one, each spoils the other's compiled code). Only the RATIO means anything: Luke's laptop is timed on the laptop.
// (The middle of the last 100 of 460: sooner than that half of the code still runs uncompiled, and it is the new code that then looks dear.)
//   node Temp/terrain-readable/cost.cjs        with nothing else running
const { spawnSync } = require('node:child_process');
const VIEWS = [['temperate', 0, 2.2, 'drag'], ['temperate', 0, 1.5, 'drag'], ['temperate', 0, 1.2, 'drag'], ['temperate', 0, 1.08, 'drag'], ['temperate', 0, 1.03, 'drag'], ['temperate', 0, 1.012, 'drag'], ['ice', 1, 1.02, 'drag'], ['ice', 1, 1.005, 'drag'], ['desert', 0, 1.01, 'drag'], ['temperate', 0, 1.012, 'still'], ['temperate', 0, 1.5, 'still']];
if (process.argv[2] === undefined) {
  const run = (side) => JSON.parse(spawnSync(process.execPath, [__filename, side], { encoding: 'utf8', maxBuffer: 1e8 }).stdout);
  const goes = [run('before'), run('after'), run('after'), run('before'), run('before'), run('after')];
  const best = (which) => VIEWS.map((_, n) => Math.min(...which.map((g) => goes[g][n])));
  const [a, b] = [best([0, 3, 4]), best([1, 2, 5])];
  VIEWS.forEach(([kind, , away, way], n) => console.log(`${kind} ${away} ${way === 'drag' ? 'moving' : 'at rest'}`.padEnd(26), a[n].toFixed(2), '->', b[n].toFixed(2), `x${(b[n] / a[n]).toFixed(2)}`));
} else {
  const { load, fly, BEFORE } = require('./lib.cjs');
  const L = load({ rev: process.argv[2] === 'before' ? BEFORE : undefined });
  const draw = L.T.terrainDraw;
  let all = [];
  const T = { ...L.T, terrainDraw: (...a) => { const t = performance.now(); const r = draw(...a); all.push(performance.now() - t); return r; } };
  console.log(JSON.stringify(VIEWS.map(([kind, nth, away, path]) => {
    all = [];
    fly({ ...L, T }, { kind, nth, away, path, frames: 460, skip: 40, pace: 2 }, () => {});
    return all.slice(-100).sort((x, y) => x - y)[50];
  })));
}
