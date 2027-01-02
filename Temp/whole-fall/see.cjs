/* One hole, eight moments a few seconds apart: today's new holes above, with whole bodies below. node Temp/whole-fall/see.cjs <out folder> <universe> <minute of 60> <zoom> [which hole by weight, 0] [seconds apart, 3]   (CYCLE 10: a second is a tenth of a minute of the hour.) */
'use strict';
const path = require('node:path'), K = require('./kit.cjs'), [, , out, N, M, z, nth = 0, apart = 3] = process.argv, [w, h] = [K.w, K.h];
const sides = [false, true].map((body) => K.open(body, +N, +M - 0.5)), cells = [[], []];
const at = (p, m) => { const { rails } = p.state.cosmos, by = [...rails.holeMass.keys()].sort((a, b) => rails.holeMass[b] - rails.holeMass[a]), k = by[+nth]; return { x: rails.holeX[k], y: rails.holeY[k], z: +z, k, m }; };
for (const [q, p] of sides.entries()) { p.go(+M - 0.4); for (let n = 0; n < 8; n += 1) { const m = +M + (n * +apart) / 10; for (let s = 6; s >= 0; s -= 1) p.go(m - s / 600, at(p, m)); cells[q].push(p.go(m + 1 / 600, at(p, m)).slice()); } }
const W = 4 * (w + 4), H = 4 * (h + 4), all = new Uint32Array(W * H).fill(0xff707070); cells.flat().forEach((px, n) => { for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) all[(Math.floor(n / 4) * (h + 4) + y) * W + (n % 4) * (w + 4) + x] = px[y * w + x] || sides[0].ground; });
K.png(path.join(out, `cycle-${N}-minute-${M}-zoom-${z}-hole-${nth}-thread-above-whole-below.png`), all, W, H); console.log('drawn', cells[0].map((px, n) => px.reduce((a, v, i) => a + Number(v !== cells[1][n][i]), 0)).join(' '), 'cells another');
