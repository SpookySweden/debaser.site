/* eslint-disable */
// NO OTHER PICTURE CHANGES, every switch off: the same ride on 9f66740e7's two files and on these, cell by cell, far off and on the ground.   node Temp/orbit-to-ground/same.cjs <universe>
const { open } = require('./lib.cjs'), n = +process.argv[2], E = require('../land-for-all/day-60.json').worlds[n];
const ride = (was) => { const X = open({ n, f: (E.shines[0] + E.shines[1]) / 2, was }), out = []; X.galaxy(E.galaxy); X.go(E.system, E.planet); X.arrive(); X.step(60); for (let k = 0; k < 420; k += 1) { if (k % 15 === 0) X.act('wheel-in'); X.step(); if (k % 7) continue; const b = X.ball(); out.push([b.away, b.ground, b.r, X.draw()]); } return out; };
const a = ride('9f66740e7'), b = ride(), sum = { far: [0, 0], glide: [0, 0], ground: [0, 0] }; a.forEach((p, k) => { const q = b[k]; let d = 0; for (let i = 0; i < p[3].length; i += 1) if (p[3][i] !== q[3][i]) d += 1; const w = sum[p[1] ? 'ground' : p[2] < 87 ? 'far' : 'glide']; w[0] += 1; w[1] = Math.max(w[1], d); });
console.log(n, Object.entries(sum).map(([k, [m, d]]) => `${k}: ${m} pictures, ${d} cells differ at the most`).join('; '), 'of', 480 * 270, 'lowest', a.at(-1)[0].toFixed(3));
