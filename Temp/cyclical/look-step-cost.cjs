// Measures (asserts nothing): what the live gravity's own step (live-step.ts) costs of a frame, with N bodies round one
// system: is C9 (a settled body leaves the sum) worth building, and from how many bodies?
//   node Temp/cyclical/look-step-cost.cjs
const path = require('node:path');
const { loadTs } = require('./ts-load.cjs');
const BACK = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops');
const load = (f) => loadTs(path.join(BACK, f));
const L = load('cyclical/live-step.ts');
const T = load('cyclical/octree.ts');
const P = load('starfieldplus/powers.ts');
const D = load('cyclical/dive.ts');
const { HOME_SEED } = load('cyclical/galaxies.ts');
const env = { w: 455, h: 256, pointer: { x: 0, y: 0, down: false }, solids: [], random: Math.random, ground: 0 };
const galaxy = D.galaxyOf(HOME_SEED, env);
const sb = galaxy.sb;
let k = 0;
galaxy.systems.forEach((s, j) => {
  if (s.planets.length >= 5) k = j;
});
const c0 = galaxy.systems[k];
for (const n of [0, 25, 50, 100, 200, 400]) {
  sb.mostFree = Math.max(100, n);
  sb.free.length = 0;
  for (let i = 0; i < n; i += 1) {
    const r = 8 + 40 * Math.random();
    const a = Math.random() * 6.28;
    const v = Math.sqrt((P.G * c0.mass) / r);
    P.addFree(sb, P.PLANET, { x: c0.x + r * Math.cos(a), y: c0.y, z: c0.z + r * Math.sin(a) }, { x: -Math.sin(a) * v, y: 0, z: Math.cos(a) * v }, 0.01, 0.02, 0.5, 0);
  }
  const step = L.makeLiveStepper({ forces: T.pairsOrOctree ?? undefined, hearts: [] });
  const times = [];
  for (let f = 0; f < 400; f += 1) {
    const t0 = performance.now();
    step(sb, galaxy.systems, galaxy.systems.length, 1 / 120, 1);
    step(sb, galaxy.systems, galaxy.systems.length, 1 / 120, 1);
    if (f > 100) times.push(performance.now() - t0);
  }
  times.sort((x, y) => x - y);
  console.log(`${n} bodies: the gravity step ${times[times.length >> 1].toFixed(3)} ms a frame (95th ${times[Math.floor(times.length * 0.95)].toFixed(3)})`);
}
