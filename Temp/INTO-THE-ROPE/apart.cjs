/* How far the map's galaxies stand from the same piece of the web's cloth, and from its nearest thick thread: before anything is bent. */
'use strict';
const K = require('./kit.cjs'), { cycle, rails } = K, run = K.whole(), at = K.Ga.carriedBy(run), out = new Float64Array(3), m = cycle.matter, off = [], deep = [];
const N = 600, thick = new Float32Array(N * (N / 2));
const near = (d, s) => d - s * Math.round(d / s);
for (let i = 0; i < m.n; i += 1) { if (rails.matterIn[i] === 1) continue; at(m.qx[i], m.qy[i], 0, out); const dx = near(rails.matterX[i] - (out[0] + run.middle[0]), 1), dy = near(rails.matterY[i] - (out[1] + run.middle[1]), 0.5); off.push(Math.hypot(dx, dy) * 600); deep.push(Math.abs(near(out[2] + run.middle[2], 0.5)) * 600); }
const q = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)].toFixed(1);
console.log(`growth ${K.grow}: ${off.length} galaxies; across, in cells: middle ${q(off, 0.5)}, nine in ten ${q(off, 0.9)}, worst ${q(off, 0.999)}; deep: ${q(deep, 0.5)}, ${q(deep, 0.9)}; run ${(run.ms / 1000).toFixed(1)} s`);
