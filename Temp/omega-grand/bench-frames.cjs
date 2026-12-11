// What a whole frame of CYCLICAL's galaxy costs (OMEGA GRAND part 2), and the parts of it: at a system in a heart's court looking
// at the heart and away, for HOME and a giant.   node Temp/omega-grand/bench-frames.cjs   (SIM_SRC and the rest of the kit's names time
// other sources; run it alone: it measures the machine as much as the code)
const kit = require('../omega-crowd/portrait-kit.cjs');

const [W, H] = (process.env.GRID ?? "640x360").split("x").map(Number);
const G = kit.of('cyclical', 'grains.ts');
const spent = {};
const FINE = /^(imageOf|twinOf|arc|bendPoint|drawnOut|farCell|waveOf|settled|radiiOff|haloWeight|sparkWeight|farFade|armReach|orbitFade|.*Of)$/;
for (const file of ['body', 'grand', 'galaxy', 'heart', 'lensing', 'layers', 'portrait']) {
  const mod = kit.of('starfieldplus', `${file}.ts`);
  for (const [name, fn] of Object.entries(mod)) {
    if (typeof fn !== 'function' || FINE.test(name)) continue;
    mod[name] = (...args) => {
      const t = performance.now();
      const out = fn(...args);
      (spent[`${file}.${name}`] ??= []).push(performance.now() - t);
      return out;
    };
  }
}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
for (const [kind, seed, home] of [['spiral', 1998, true], ['giant', 815, false]]) {
  const { world } = kit.galaxy(kind, seed, { home, tilt: null });
  world.features = { omega: true };
  if (G.lightGrains && !process.env.PLAIN) world.portrait.grains = G.lightGrains(world.portrait.grains, world.systems);
  const far = (s) => Math.hypot(s.x, s.y, s.z);
  const court = world.systems.reduce((best, s, k) => (far(s) < far(world.systems[best]) ? k : best), 0);
  const values = kit.VALUES({ colours: 'rainbow' });

  const other = 40 % world.systems.length;
  for (const [what, turn, p, at = court] of [['to the heart', 0, 0], ['a system, to the heart', 0, 0, other], ['a system, away', Math.PI, 0, other], ['away', Math.PI, 0], ['part way out', 0, 0.3], ['outside', 0, 0.7]]) {
    const { state, e } = kit.stateAt(world, W, H, values, at, p);
    for (let n = 0; n < 2; n += 1) {
      Object.assign(state.visit, { yaw: Math.atan2(-world.systems[at].x, -world.systems[at].z) + turn, pitch: 0.1 });
      kit.rollTo(state, values, p, e);
    }
    const frames = [];
    for (let n = 0; n < 120; n += 1) {
      if (n === 30) for (const k in spent) spent[k] = [];
      const t = performance.now();
      kit.picture(state, values, W, H, e);
      if (n >= 30) frames.push(performance.now() - t);
    }
    const parts = Object.entries(spent).filter(([, l]) => l.length > 0).map(([k, l]) => [k, (middle(l) * l.length) / 90]).sort((a, b) => b[1] - a[1]).slice(0, 6);
    console.log(`${kind}, ${what}: ${middle(frames).toFixed(2)} ms (best ${frames[0].toFixed(2)}): ${parts.map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')}`);
  }
}
