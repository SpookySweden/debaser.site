// Card 1's plants for Temp/check-cyclical-pace.cjs: each a copy of the compiled clock with one thing broken; the check must
// go red on every one. Usage: node Temp/cyclical/card1/pace-plants.cjs <compiled out dir>
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const OUT = path.resolve(process.argv[2] || 'Temp/cyclical-pace-out');
const SRC = fs.readFileSync(path.join(OUT, 'cyclical/sandbox.js'), 'utf8');
const plants = [
  {
    name: 'no fine part: the world time read back from the moment alone (the moment moved by the pace, as a sim-ms add)',
    from: `    return clock.world + (clock.paused ? 0 : ((real - clock.anchorReal) / 1000) * clock.pace);
}`,
    to: `    const length = clock.length > 0 ? clock.length : 3600000;
    const t0 = (clock.anchorSim - cycle_1.CYCLE_EPOCH) / length;
    const f0 = t0 - Math.floor(t0);
    const run = clock.world + (clock.paused ? 0 : ((real - clock.anchorReal) / 1000) * clock.pace);
    const sim = clock.anchorSim + (run / ((0, cosmology_1.rateAt)(f0) * time_scale_1.YEAR_S)) * length;
    const t1 = (sim - cycle_1.CYCLE_EPOCH) / length;
    return ((0, cosmology_1.yearsAt)(t1 - Math.floor(t1)) - (0, cosmology_1.yearsAt)(f0)) * time_scale_1.YEAR_S;
}`,
  },
  { name: 'SANDBOX opens at x1 of LIVE, not 1 HOUR/S', from: 'pace: exports.START_PACE, world: 0, length: cycleMs(minutes) };', to: 'pace: 0, world: 0, length: cycleMs(minutes) };' },
  { name: 'the pause drops the count', from: `return anchored(clock, real, { paused: !held });`, to: `return anchored(clock, real, { paused: !held, world: 0 });` },
  { name: 'no stillness: a pace clock runs on through POINT B', from: `if (years < whole)`, to: `if (true)` },
];
let caught = 0;
for (const plant of plants) {
  if (SRC.split(plant.from).length !== 2) throw new Error(`plant not placed: ${plant.name}`);
  const dir = path.join(OUT, '..', `pace-plant-out`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.cpSync(OUT, dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'cyclical/sandbox.js'), SRC.replace(plant.from, plant.to));
  const run = spawnSync(process.execPath, [path.join(__dirname, 'check-cyclical-pace.cjs')], { env: { ...process.env, PACE_OUT: dir }, encoding: 'utf8' });
  const red = run.status !== 0;
  const why = (run.stderr.match(/AssertionError[^\n]*\n?[^\n]*/) || [''])[0].replace(/\s+/g, ' ').slice(0, 220);
  console.log(`${red ? 'CAUGHT' : 'MISSED'} - ${plant.name}${red ? `: ${why}` : ''}`);
  caught += red ? 1 : 0;
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`${caught} of ${plants.length} plants caught`);
process.exit(caught === plants.length ? 0 : 1);
