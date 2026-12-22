/* What the sparkle comes to in real galaxies, minute by minute of a 60 minute cycle: blue points at once, crowds, pricks a minute at CYCLE 60 and at 10. */
const { load } = require('./kit.cjs');
const K = load();
const B = K.at('cyclical/book'), Sp = K.at('cyclical/sparkle'), F = K.at('cyclical/field'), L = K.at('cyclical/layout'), St = K.at('cyclical/structure'), U = K.at('starfieldplus/universe');
const cycle = K.R.makeCycle(0, 420, { detail: 'low' }), rails = K.R.patchRailsOf(cycle), pl = K.P.placesOf(cycle);
for (const patch of [648, 37, 1259, 3703, 3092]) {
  const kind = K.P.KIND_IDS[pl.kind[patch]], seed = K.R.hash(1205, 12, 0, 420, patch % 190, Math.floor(patch / 190));
  const g = St.buildGalaxy(seed, { kind, heart: K.P.heartOf(kind, seed) }), field = F.fieldFor(kind, seed, L.RADIUS[kind], 'young');
  const rnd = U.seeded(K.R.hash(1205, 77, 420, patch));
  const tau = K.P.PLACE_IDS[pl.place[patch]] === 'void' ? 0.12 + 0.08 * rnd() : 0.035 + 0.025 * rnd();
  const t0 = performance.now();
  const book = B.bookOf({ seed, suns: g.systems, gas: (s) => field.at(s.x, s.y, s.z).gas, from: rails.ignite[patch], tau, until: Math.min(rails.swallow[patch], 0.85), lives: 'true' });
  const t1 = performance.now();
  const s = Sp.sparkleOf({ seed, cycle: 420, book, suns: g.systems, faint: g.portrait.grains, at: (x, y, z) => field.at(x, y, z) });
  const t2 = performance.now();
  const gases = [...book.gas].sort((a, b) => a - b);
  console.log(`${patch} ${kind} suns ${g.systems.length} lit ${(rails.ignite[patch] * 60).toFixed(1)} tau ${(tau * 60).toFixed(1)} taken ${(rails.swallow[patch] * 60).toFixed(1)}; gas at suns: middle ${gases[gases.length >> 1]}, 9 in 10 under ${gases[Math.floor(gases.length * 0.9)]}; places with gas ${s.gas[s.gas.length - 1]}; pushes ${s.pushes.length}; crowd points ${s.crowds.length}; book ${(t1 - t0).toFixed(0)} ms, sparkle ${(t2 - t1).toFixed(0)} ms`);
  const out = Sp.newPoints();
  for (const m of [16, 17, 18, 19, 20, 22, 24, 26, 28, 30, 33, 36, 40, 45, 50]) {
    const f = m / 60, step = Math.floor(f * 1200);
    const count = (minutes) => { let n = 0, most = 0, sum = 0; for (let k = 0; k < 40; k++) { Sp.sparkleAt(s, f + k * 1000 / (minutes * 60000), minutes, 1, false, out); let c = 0; for (let i = 0; i < out.n; i++) if (out.light[i] > 0.3) c++; sum += c; most = Math.max(most, c); } return (sum / 40).toFixed(0); };
    const young = s.born[step] * 300 * 0.0071, late = s.late[step];
    console.log(`  min ${m}: blue wanted ${Sp.blueAt(s, step).toFixed(1)}, seen ${count(10)}; pricks a minute at 60: ${(young * 20).toFixed(1)} + late ${(late * 20).toFixed(2)}; at 10: ${(young * 120).toFixed(0)} + ${(late * 120).toFixed(1)}; crowds ${s.crowds.filter((c) => step > c.born && step < c.dies).length}`);
  }
}
