// The six EYE worlds and the FOLLOW rule: how fast each goes round against the camera's fastest (DAY_TURN), and which sizes of sun make the
// rule skip it (its nearest pass under 1.6 of the sun's drawn radius: size 1 is true size, 3 is FOLLOW_SKIM_SIZE).
const path = require('node:path');
const { makeLoader, ROOT } = require('./terrain-bake2/loader.cjs');
const load = makeLoader();
const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const U = load(path.join(SF, 'universe.ts'));
const B = load(path.join(SF, 'bodies.ts'));
const systems = U.makeUniverse();
const all = B.makeBodies(systems);
let faster = 0;
let others = 0;
for (const e of all) for (const b of e.bodies) {
  if (b.moon !== -1) continue;
  const s = systems[b.system];
  const p = s.planets[b.planet];
  const near = (p.a * (1 - p.e)) / s.radius;
  if (b.locked && b.kind === 'rocky' && b.air > 0) console.log(b.id, `of ${s.planets.length} planets, once round in ${((Math.PI * 2) / Math.abs(p.n)).toFixed(1)} s, ${Math.abs(p.n).toFixed(3)} rad/s, nearest pass ${near.toFixed(2)} sun radii: skipped at size 3 ${near < 4.8}, at true size ${near < 1.6}`);
  else if (near < 4.8) { others += 1; if (Math.abs(p.n) > 0.45) faster += 1; }
}
console.log(`other planets skipped at size 3: ${others}, of them faster than 0.45 rad/s: ${faster}`);
