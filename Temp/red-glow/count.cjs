/** RED GLOW's count: how many galaxies still shine, over many cycles. `node Temp/red-glow/count.cjs [root] [cycles]` */
const { load, ROOT } = require('./kit.cjs');
const root = process.argv[2] || ROOT;
const cycles = Number(process.argv[3] || 12);
const { C, R, F, P, S } = load(root, process.argv[4] || 'now');
const FIRST = 420;
const MINUTES = [20, 24, 28, 32, 36, 40, 44, 48, 51];
const KIND = ['small', 'spiral', 'giant'];
const sum = {};
const home = {};
for (let n = FIRST; n < FIRST + cycles; n += 1) {
  const cycle = R.makeCycle(0, n, { detail: 'high' });
  const places = P.placesOf(cycle);
  const homeDot = S.homeDotOf(cycle);
  const state = R.newState(cycle);
  const place = F.newPlace();
  for (const m of MINUTES) {
    const f = Math.min(m / 60, C.STILL_FROM - 1e-4);
    R.stateAt(cycle, f, state);
    const s = (sum[m] ??= { n: 0, taken: 0, unlit: 0, stage: 0, colour: 0, out: 0, kinds: [0, 0, 0], left: [0, 0, 0], e: 0, p: 0, f: 0 });
    for (let i = 0; i < cycle.matter.n; i += 1) {
      s.n += 1;
      if (state.matterIn[i] === 1) { s.taken += 1; continue; }
      F.stageIntoBuf(place, F.fateAt(cycle, i, F.newFate()), f);
      if (place.stage === 'unlit') { s.unlit += 1; continue; }
      const kind = places.kind[P.patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i])];
      s.out += 1;
      s.left[kind] += 1;
      if (place.stage !== 'spent') s.stage += 1;
      // Nearer to deep red than to ash on the web's own ramp (deep red is at 0.12, ash at 0): it still has a colour.
      if (state.potential[i] >= 0.06) { s.colour += 1; s.kinds[kind] += 1; }
    }
    s.e += state.entropy / cycles; s.p += state.potentialLeft / cycles; s.f += state.frictionNow / cycles;
    (home[m] ??= []).push(state.matterIn[homeDot] ? 'taken' : state.potential[homeDot].toFixed(2));
  }
}
const pc = (a, b) => (b === 0 ? '  - ' : `${((100 * a) / b).toFixed(0)}%`.padStart(4));
console.log(`${cycles} cycles, ${sum[20].n / cycles} galaxies each. Shares of ALL galaxies, then of those lit and not taken.`);
console.log('min | taken unlit lit | still coloured (of all) | of the lit: coloured, not SPENT | coloured small spiral giant | ENTROPY POTENTIAL FRICTION');
for (const m of MINUTES) {
  const s = sum[m];
  console.log(`${m}  | ${pc(s.taken, s.n)} ${pc(s.unlit, s.n)} ${pc(s.out, s.n)} | ${pc(s.colour, s.n)} ${Math.round(s.colour / cycles)} | ${pc(s.colour, s.out)} ${pc(s.stage, s.out)} | ${s.kinds.map((k, j) => pc(k, s.left[j])).join(' ')} | ${(100 * s.e).toFixed(0)} ${(100 * s.p).toFixed(0)} ${(100 * s.f).toFixed(0)}`);
}
console.log('HOME dot, what it has left:');
for (const m of MINUTES) console.log(`  ${m}: ${home[m].join(' ')}`);
