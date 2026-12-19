/*
 * GAS GIANTS: every ringed giant of HOME (or every giant, with --all) rolled down to by the real engine, and what is there at the
 * bottom: how many cells of ring, how lit it is, how many grid corners of storm.
 *   node Temp/gasgiants/probe.cjs [--all] [--from 0] [--to 40] [--every 1]
 */
const world = require('./world.cjs');
setTimeout(() => process.exit(3), 12 * 60_000).unref();
const args = process.argv.slice(2);
const num = (name, d) => (args.includes(name) ? Number(args[args.indexOf(name) + 1]) : d);
const G = world.kit.of('starfieldplus', 'giants.ts');
const w = world.open(600, 323);
const list = world.giants(w).filter((one) => one.kind === 'gas' && (one.ring || args.includes('--all')));
let [seen, good, stormy, dark] = [0, 0, 0, 0];
const state = w.make();
world.run(w, state, 2);
for (let n = num('--from', 0); n < Math.min(list.length, num('--to', 40)); n += num('--every', 1)) {
  const one = list[n];
  world.ST.goTo(state, one.k, w.values, one.p);
  for (let m = 0; m < 1500 && (state.visit === null || state.visit.arrive < 1); m += 1) world.run(w, state, 1);
  world.run(w, state, 60);
  for (let m = 0; m < 80 && world.notch(w, state); m += 1);
  world.run(w, state, 240);
  world.picture(w, state);
  const dots = G.ringNearLights.dots;
  const storm = G.cloudLights.storm;
  // How lit the ground under the camera is: the sun's way against the camera's.
  const day = state.visit.deck;
  seen += 1;
  if (dots > 1500) good += 1;
  if (storm > 40) stormy += 1;
  console.log(`${one.name} s${one.k}p${one.p}${one.ring ? ' ringed' : ''}: ring ${dots} cells, storm ${storm} corners, ${day?.toFixed(3)} radii, ringside ${JSON.stringify(state.visit.ringside)}, pitch ${state.visit.pitch.toFixed(2)}`);
}
console.log(`${seen} looked at: ${good} with their ring across the sky, ${stormy} with a storm in view`);
