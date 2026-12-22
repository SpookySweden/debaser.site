// What a picture of the ground costs in this machine's own time, before and after, a moving camera, one view a line (milliseconds, the middle of many). Only the RATIO means
// anything: Luke's laptop is timed on the laptop.   node Temp/terrain-readable/cost.cjs
const { load, fly, BEFORE } = require('./lib.cjs');
const VIEWS = [['temperate', 0, 2.2], ['temperate', 0, 1.5], ['temperate', 0, 1.2], ['temperate', 0, 1.08], ['temperate', 0, 1.04], ['temperate', 0, 1.012], ['ice', 1, 1.02], ['ice', 1, 1.005], ['desert', 0, 1.01], ['ocean', 0, 1.1]];
const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1];
const sides = [load({ rev: BEFORE }), load()];
for (const [kind, nth, away] of VIEWS) {
  const took = sides.map((L) => {
    const draw = L.T.terrainDraw;
    const all = [];
    const T = { ...L.T, terrainDraw: (...a) => { const t = performance.now(); const r = draw(...a); all.push(performance.now() - t); return r; } };
    fly({ ...L, T }, { kind, nth, away, path: 'drag', frames: 150, skip: 30, pace: 3 }, () => {});
    return all.slice(-140);
  });
  const [a, b] = took.map(mid);
  console.log(`${kind} ${away}`.padEnd(18), a.toFixed(2), '->', b.toFixed(2), `x${(b / a).toFixed(2)}`);
}
