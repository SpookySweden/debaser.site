/*
 * THE WELL (COSMOLOGY.md C5): where a black hole is about to form, for the 7 to 45 seconds its gas rushes in. Above as the site has it today, in the middle with the light behind bent round the place and nothing in it (by the new holes' own bending), below the ring of the old vaults, drawn. Six moments: a second before it locks, just after, a third and two thirds of the way, at its birth, five seconds later.
 *   node Temp/wells/see.cjs <out folder> <universe> <zoom> [which of the holes that come again, 0]
 */
'use strict';
const path = require('node:path'), K = require('../black-holes/kit.cjs'), [, , out, N, z, nth = 0] = process.argv, { w, h } = K;
const p = K.page(true, +N, 11), { own, state } = p, C = own.lib('cyclical/cosmology.ts'), R = own.lib('cyclical/rails.ts'), O = own.lib('cyclical/one-hole.ts'), D = own.lib('cyclical/darkmatter.ts');
const { cycle } = state.cosmos, again = cycle.holes.map((v, k) => ({ v, k, lock: C.lockOf(v.born, v.id, cycle.n) })).filter((a) => a.v.inherited).sort((a, b) => a.lock - b.lock);
console.log(`universe ${N}: ${cycle.holes.length} holes, ${again.length} come again; locks at ${again.map((a) => (a.lock * 60).toFixed(2)).join(' ')}; born at ${again.map((a) => (a.v.born * 60).toFixed(2)).join(' ')}`);
const one = again[+nth], [a, b] = [one.lock * 60, one.v.born * 60], at = [a - 0.1, a + 0.02, a + (b - a) / 3, a + ((b - a) * 2) / 3, b + 0.02, b + 0.5], rows = [[], [], []], ring = D.vaultRing(+z);
const middle = (k, m) => { R.holeInto(cycle, k, m / 60); return { x: R.HOLE.x, y: R.HOLE.y }; }, near = (d, span) => d - span * Math.round(d / span);
for (const m of at) {
  const c = +z > 1.5 ? { ...middle(one.k, m), z: +z } : null;
  for (let s = 8; s >= 1; s -= 1) p.go(m - s / 600, c);
  const today = p.go(m, c).slice(), bent = today.slice(), drawn = today.slice(), s = Math.max(w, 2 * h) * (c === null ? 1 : +z), cam = state.cosmos.root.cam;
  for (const q of again) {
    if (!(m >= q.lock * 60 && m < q.v.born * 60)) continue;
    const { x, y } = middle(q.k, m), [X, Y] = [w / 2 + near(x - cam.x, 1) * s, h / 2 + near(y - cam.y, 0.5) * s];
    if (X < -40 || X > w + 40 || Y < -40 || Y > h + 40) continue;
    O.bendCells(bent, w, h, X, Y, ring);
    for (let t = 0; t < 720; t += 1) { const [i, j] = [Math.floor(X + Math.cos((t * Math.PI) / 360) * ring), Math.floor(Y + Math.sin((t * Math.PI) / 360) * ring)]; if (i >= 0 && j >= 0 && i < w && j < h) drawn[j * w + i] = 0xffc8b4a0; }
  }
  [today, bent, drawn].forEach((px, r) => rows[r].push(px));
}
console.log('another by', rows[1].map((px, n) => px.reduce((t, v, i) => t + Number(v !== rows[0][n][i]), 0)).join(' '), 'cells');
// (Near by only the middle of each picture, twice as large.)
const close = +z > 1.5, [cw, ch, by] = close ? [150, 110, 2] : [w, h, 1], [x0, y0] = [(w - cw) >> 1, (h - ch) >> 1], cols = close ? 6 : 3, pick = close ? [0, 1, 2, 3, 4, 5] : [0, 2, 4], W = cols * (cw * by + 4), H = 3 * (ch * by + 4), all = new Uint32Array(W * H).fill(0xff707070);
rows.forEach((row, r) => pick.forEach((n, q) => { for (let y = 0; y < ch * by; y += 1) for (let x = 0; x < cw * by; x += 1) all[(r * (ch * by + 4) + y) * W + q * (cw * by + 4) + x] = row[n][(y0 + Math.floor(y / by)) * w + x0 + Math.floor(x / by)] || p.ground; }));
K.png(path.join(out, `well-cycle-${N}-minutes-${a.toFixed(2)}-to-${b.toFixed(2)}-zoom-${z}-today-bent-drawn.png`), all, W, H);
