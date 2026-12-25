// Step 3: two light questions about the helpers' record on the new land; one process, no ball sum, some minutes.
//   CUTS    how wide a river's cut is, by the page's helper (`grown/record-made.ts`) and by the bench (`Temp/land-record/record.cjs`): the same number for every stretch of levels 2 to 4; and how many would be others by the old guess (`cutOf`)
//   HEIGHT  how far a river's own height (z of `riversOf`) lies under the ground's `h` there, level by level: so much too high does water stand for whoever takes it from `h`; and how high over its water a river's own sample is said to lie (`up`)
// ROUND_WORLD=temperate:8 node Temp/bones-day/3-water.cjs [CUTS] [HEIGHT]
const path = require('node:path'), W = require('../round-ground/world.cjs'), X = require('../metre/lib.cjs'), PLACES = require('./places.cjs').filter((p) => p.world === W.WORLD), args = process.argv.slice(2), wants = (n) => args.length === 0 || args.includes(n), t0 = Date.now(), L = W.lib(), get = (n) => L.get(path.join(W.T, 'grown', `${n}.ts`)), D = L.DEEP, at = (v, q) => v[Math.min(v.length - 1, Math.floor(v.length * q))] ?? NaN;
console.log(W.WORLD, 'bones', get('bones-switch').GROWN.bones, 'beds', get('pile-switch').GROWN.pile, 'borne', get('peaks-switch').GROWN.borne); let red = 0; void W.RECORD.S;
if (wants('CUTS')) {
  const { RecordMade } = get('record-made'), { cutOf } = get('leads'), land = X.world(L, W.WORLD).land, mine = new RecordMade(land, null), run = (it) => { for (;;) { const r = it.next(); if (r.done) return r.value; for (const n of r.value ?? []) X.grow(L, land, n); } }; void cutOf;
  let all = 0, other = 0, guess = 0, unlikeTold = 0; for (const p of PLACES) for (let l = 2; l <= 4; l += 1) {
    const w = L.ball.whereIs(L.ball.pieceAt(l, ...p.q)), name = `${l}/${w.f}/${w.i}/${w.j}`, side = 2 / 4 ** l, big = run(mine.wide(name)), its = W.toldIs(name), B = big.lines;
    if ((its === null) !== (big.told === null) || (its !== null && (its.length !== big.told.length || its.some((v, k) => v !== big.told[k])))) unlikeTold += 1;
    for (let c = 0; c < B.length; c += 5) { const x = (B[c] + B[c + 2]) / 2, y = (B[c + 1] + B[c + 3]) / 2, q = { l, f: w.f, i: w.i, j: w.j, side, a0: -1 + w.i * side, b0: -1 + w.j * side, step: (side * 6.371e6) / 128 }, a = run(mine.cutAt(q, x, y, B[c + 4], big.told)), o = run(mine.cutAt(q, x, y, B[c + 4], null)), b = W.RECORD.cutAt(l, w.f, w.i, w.j, x, y, B[c + 4]); all += 1; if (a[0] !== b[2] || a[1] !== b[3]) other += 1; if (o[0] !== b[2]) guess += 1; }
  }
  if (other + unlikeTold > 0 || all === 0) red += 1; console.log(`${other + unlikeTold === 0 && all > 0 ? 'holds' : 'RED  '} CUTS: ${all} stretches, ${other} with another cut than the bench's, ${unlikeTold} squares with another list; by the old guess ${guess} would be others`);
}
if (wants('HEIGHT')) for (const p of PLACES) for (let l = 2; l <= 7; l += 1) {
  const land = (PLACES.land ??= X.world(L, W.WORLD).land), id = L.ball.pieceAt(l, ...p.q); X.grow(L, land, id); const a = D.aboveOf(land, id), r = D.riversOf(land, id, 30), off = [], ups = []; for (let k = 0; k < r.length; k += 8) { const x = (r[k] + r[k + 3]) / 2, y = (r[k + 1] + r[k + 4]) / 2; if (x < 16 || y < 16 || x > 144 || y > 144) continue; off.push(L.grid.read(a.h, 160, x, y) - (r[k + 2] + r[k + 5]) / 2); ups.push(a.up[Math.round(r[k + 1]) * 160 + Math.round(r[k])] * a.upTo); }
  off.sort((x, y) => x - y); ups.sort((x, y) => x - y); console.log(`HEIGHT ${p.key} level ${l}: ${off.length} stretches; ground over the river's line: middle ${at(off, 0.5).toFixed(1)} m, nine in ten under ${at(off, 0.9).toFixed(1)}, the most ${at(off, 1).toFixed(1)}; "up" at the river: middle ${at(ups, 0.5).toFixed(1)} m, nine in ten under ${at(ups, 0.9).toFixed(1)}`);
}
console.log(red ? 'RED' : 'done', `${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(red ? 1 : 0);
