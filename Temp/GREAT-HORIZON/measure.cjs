/*
 * THE DARK FROM ONE SIDE, in numbers, for FILM.md: how far the map has slid, how far across the edge is (the half-way line of what is lit against the same map with nothing taken),
 * how ragged and how straight, the emptied side, and how many galaxies leave on the near side before the dark has them.
 *   node Temp/GREAT-HORIZON/measure.cjs --n 420
 */
'use strict';
const { side, clock, HERE, SKY } = require('./side.cjs');
const n = Number(process.argv[process.argv.indexOf('--n') + 1]);
const s = side(HERE, { n, view: 'whole', from: 0.59 });
const { D } = s;
const cycle = s.state.cosmos.cycle;
const R = s.e.lib('cyclical/rails.ts');
const way = D.greatWay(cycle);
const all = cycle.matter.n;
const { coast } = D.drawnIn(cycle);
console.log(`universe ${n}: the dark comes from the ${way[0] < 0 ? 'LEFT' : 'RIGHT'}, ${(Math.atan2(way[1], Math.abs(way[0])) * 180 / Math.PI).toFixed(1)} degrees ${way[1] > 0 ? 'down' : 'up'}`);
console.log('least and most date anywhere on the map', (() => { let [a, b] = [9, 0]; for (let y = 0; y <= 40; y += 1) for (let x = 0; x <= 80; x += 1) { const d = D.edgeDateAt(coast, x / 80, y / 80); a = Math.min(a, d); b = Math.max(b, d); } return `${clock(a)} ${clock(b)}`; })());
const edges = [];
let gone = 0;
const left = new Uint8Array(all);
let undimmed = 0;
const { bandAt } = s.e.lib('cyclical/rim-look.ts');
for (const m of [37, 38, 39, 40, 41, 41.5, 42, 42.5, 43, 44, 45, 46, 47, 48, 49, 50, 50.7]) {
  const f = m / 60;
  s.at(f);
  const { rails } = s.state.cosmos;
  const by = D.slideOf(cycle, f);
  const band = bandAt(cycle, f);
  let out = 0;
  let live = 0;
  for (let i = 0; i < all; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    live += 1;
    const x = rails.matterX[i] + by[0];
    if (left[i] === 0 && (x < 0 || x >= 1) && (way[0] < 0 ? x < 0 : x >= 1)) { left[i] = 1; gone += 1; if (band === null || !(f > band.from[i])) undimmed += 1; }
    if (left[i] === 1) out += 1;
  }
  // The edge down the map: the depth it is at on each of 40 rows, in the slid picture (in hundredths of the width from the near side).
  const at = [];
  for (let k = 0; k < 40; k += 1) {
    const y = ((k + 0.5) / 40) * 0.5;
    let q = 0;
    for (let x = 0; x < 480; x += 1) { const u = (way[0] < 0 ? x + 0.5 : 479.5 - x) / 480; if (D.edgeDateAt(coast, way[0] < 0 ? u : 1 - u, y) <= f) q = u; }
    at.push(q - Math.abs(by[0]));
  }
  const on = at.filter((v) => v > 0).sort((a, b) => a - b);
  const mid = on.length === 0 ? 0 : on[on.length >> 1];
  edges.push(mid);
  console.log(clock(f), `slid ${(100 * D.driftAt(f)).toFixed(1)}/100 = ${Math.round(D.driftAt(f) * SKY.w)} cells;`, `edge on the screen: rows ${on.length}/40, middle ${(100 * mid).toFixed(0)}, from ${(100 * (on[0] ?? 0)).toFixed(0)} to ${(100 * (on.at(-1) ?? 0)).toFixed(0)} in 100;`, `alive ${live} of ${all}, off the near side so far ${gone}, of them not yet dimmed by the dark ${undimmed}`);
}
