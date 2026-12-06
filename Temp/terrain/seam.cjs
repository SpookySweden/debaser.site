// TERRAIN T1 scratch: find a step in the ground (two points a hair apart, heights far apart) and what differs there.
const root = '../starfield-terrain-out/';
const T = require(root + 'backdrops/starfieldplus/terrain/index.js');
const B = require(root + 'backdrops/starfieldplus/bodies.js');
const U = require(root + 'backdrops/starfieldplus/universe.js');
const all = B.makeBodies(U.makeUniverse());
let world = null;
for (const entry of all) { for (const body of entry.bodies) { if (body.kind === 'gas' || body.kind === 'anomaly') continue; const w = T.makeWorld(body, entry.suns[0]); if (w.kind === 'temperate' || w.kind === 'ocean') { world = w; break; } } if (world) break; }
console.log('world', world.key, world.kind);
const steps = [];
const e = 2e-6;
for (let n = 0; n < 100000; n += 1) {
  const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, c = Math.sqrt(1 - u * u);
  const x = c * Math.cos(t), y = u, z = c * Math.sin(t);
  const a = T.sample(world, x, y, z, 0.001, false);
  const oa = Array.from(T.OUT);
  const b = T.sample(world, x + e, y, z, 0.001, false);
  if (Math.abs(a - b) > 1e-3) steps.push([a, b, oa, Array.from(T.OUT)]);
}
console.log('steps', steps.length);
for (const [a, b, oa, ob] of steps.slice(0, 6)) console.log(a.toFixed(4), b.toFixed(4), '|', oa.map((v) => v.toFixed(3)).join(' '), '|', ob.map((v) => v.toFixed(3)).join(' '));
