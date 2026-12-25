/*
 * THE POSTS: the film gone through picture by picture, and what pops counted. node Temp/posts/pops.cjs <folder with film.cells and film.json>
 *   a flash    a square of 8 x 8 whose light leaps from one picture to the next and back again in the one after (there in one picture alone)
 *   a leap     such a square whose light changes by more than 12 in 100 of full between two pictures and stays
 *   the light  the most the whole picture's light changes between two pictures
 */
'use strict';
const fs = require('node:fs'), dir = process.argv[2], w = 384, h = 216, S = 8, cols = w / S, rows = h / S, log = JSON.parse(fs.readFileSync(`${dir}/film.json`)), b = fs.readFileSync(`${dir}/film.cells`), many = b.length / 4 / w / h, G = 0.3 * 3 + 0.5 * 7 + 0.2 * 5;
const seen = Array.from({ length: many }, (_, f) => { const px = new Uint32Array(b.buffer, b.byteOffset + f * w * h * 4, w * h), a = new Float32Array(cols * rows); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const p = px[y * w + x]; a[Math.floor(y / S) * cols + Math.floor(x / S)] += p === 0 ? G : 0.3 * (p & 255) + 0.5 * ((p >>> 8) & 255) + 0.2 * ((p >>> 16) & 255); } return a.map((v) => (v / S / S / 255) * 100); });
let [flashes, leaps, all] = [[], [], [0, 0]]; for (let f = 1; f < many - 1; f += 1) { let sum = 0; for (let i = 0; i < cols * rows; i += 1) { const [p, q, r] = [seen[f - 1][i], seen[f][i], seen[f + 1][i]]; sum += q - p; const d1 = q - p, d2 = r - q; if (Math.abs(d1) > 5 && Math.abs(d2) > 5 && d1 * d2 < 0) flashes.push([f, i, d1]); else if (Math.abs(d1) > 12) leaps.push([f, i, d1]); } const d = Math.abs(sum) / cols / rows; if (d > all[0]) all = [d, log[f].t]; }
const by = (l) => Object.entries(l.reduce((o, [f]) => ((o[f] = (o[f] ?? 0) + 1), o), {})).sort((p, q) => q[1] - p[1]).slice(0, 8).map(([f, n]) => `${log[f].t} s: ${n} (away ${log[f].away})`).join(', ');
console.log(`${many} pictures of ${cols * rows} squares\nflashes ${flashes.length}  ${by(flashes)}\nleaps ${leaps.length}  ${by(leaps)}\nthe whole light changes by at most ${all[0].toFixed(2)} in 100 from picture to picture (at ${all[1]} s)`);
if (process.argv.includes('--where')) for (const l of [flashes, leaps]) console.log(l.slice(0, 24).map(([f, i, d]) => `${log[f].t}s ${(i % cols) * S},${Math.floor(i / cols) * S} ${d.toFixed(0)}`).join(' | '));
