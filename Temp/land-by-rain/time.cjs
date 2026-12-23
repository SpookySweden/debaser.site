// The stopwatch, beside the bench's own (Temp/living-ground/round.cjs of origin/claude/laughing-tesla-a81b0e, copied there by hand; without it only ours is told): the
// same world, the same pieces, turn about in one process, alone. node Temp/land-by-rain/time.cjs   (the bench also asks who lives there: its time without that is given too)
const fs = require('node:fs'); const path = require('node:path');
const { load, worldOf, grow, spots, ROOT } = require('./lib.cjs');
const med = (v) => [...v].sort((a, b) => a - b)[v.length >> 1];
const bench = fs.existsSync(path.join(ROOT, 'Temp/living-ground/round.cjs')) ? require('../living-ground/round-world.cjs') : null;
const L = load(); const w = worldOf(L, 'temperate', 11); const land = L.pieces.makeLand(w);
const T = bench?.terrain(); const wb = T?.worldOf();
const ours = { world: [], 1: [], 2: [], 3: [] }, theirs = { world: [], 1: [], 2: [], 3: [] }; let extra = 0, made = 0;
let t = performance.now(); land.world = L.pieces.whole(L.pieces.worldSteps(w)); const [q] = spots(L, land, 1);
for (let turn = 0; turn < 4; turn += 1) {
  t = performance.now(); const a = L.pieces.makeLand(w); a.spare = land.spare; a.world = L.pieces.whole(L.pieces.worldSteps(w)); if (turn > 0) ours.world.push(performance.now() - t);
  const names = L.live.wantedAt(q, 0.014);
  for (const n of names) { t = performance.now(); grow(L, a, n); if (turn > 0) ours[L.ball.whereIs(n).l].push(performance.now() - t); } land.spare = a.spare;
  if (bench === null) continue;
  t = performance.now(); const R = bench.makeRound(T, wb); if (turn > 0) theirs.world.push(performance.now() - t);
  for (const n of names) { const p = L.ball.whereIs(n); const b = R.piece(p.l, p.f, p.i, p.j); if (turn > 0) theirs[p.l].push(b.ms); }
  if (turn > 0) { made += R.count(); extra += R.parts.contest + R.parts.tidy; }
}
const told = (n, v, less = 0) => console.log(`${n}: WORLD ${med(v.world).toFixed(0)} ms; ${[1, 2, 3].map((l) => `${L.ball.NAMES[l]} ${(med(v[l]) - less).toFixed(0)}`).join(', ')} ms a piece (the middle of ${v[3].length} VALLEYs)`);
told('OURS ', ours); if (bench !== null) { told('BENCH', theirs); told(`BENCH without who lives where (${(extra / made).toFixed(0)} ms)`, theirs, extra / made); }
