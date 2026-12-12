// How long OMEGA's pictures take with LIVING SKY's gas wired (parts 2, 4, 6, 7), at a sun in an arm's gas (HOME, sun 214, near
// its sun) and from 700 off the biggest cloud: the whole step and render, median and 90th of 60 pictures; and the same with the
// flow (part 7) not handed to the clouds, for what it costs. Run alone: node Temp/LIVING-SKY/time-living.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const SIM = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'sim.ts');
if (process.argv[2] === 'child') {
  const kit = require('../omega-crowd/portrait-kit.cjs');
  kit.of('starfieldplus', 'bloom.ts').BLOOM.on = false;
  const { world } = kit.galaxy('spiral', 1998, { home: true });
  const values = kit.VALUES({ orbits: 0 });
  const [w, h] = [480, 270];
  const { state, e } = kit.stateAt(world, w, h, values, 214, 0.05);
  const pixels = new Uint32Array(w * h);
  for (let n = 0; n < 20; n += 1) { kit.ST.starfieldplusEngine.step(state, values, e); kit.ST.starfieldplusEngine.render(state, values, pixels, kit.palette, e); }
  const times = [];
  for (let n = 0; n < 60; n += 1) {
    const t = process.hrtime.bigint();
    kit.ST.starfieldplusEngine.step(state, values, e);
    kit.ST.starfieldplusEngine.render(state, values, pixels, kit.palette, e);
    times.push(Number(process.hrtime.bigint() - t) / 1e6);
  }
  times.sort((a, b) => a - b);
  console.log(`median ${times[30].toFixed(2)} ms, 90th ${times[54].toFixed(2)} ms`);
  process.exit(0);
}
const source = fs.readFileSync(SIM, 'utf8');
const noFlow = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'time-living-')), 'sim.ts');
fs.writeFileSync(noFlow, source.replace(', flow: novasHeld.flow });', ' });'));
for (const [name, env] of [['parts 2, 4, 6, 7', {}], ['without the flow', { SIM_SRC: noFlow }], ['parts 2, 4, 6, 7 again', {}]]) {
  const out = spawnSync(process.execPath, [__filename, 'child'], { encoding: 'utf8', env: { ...process.env, ...env } });
  console.log(`${name}: ${(out.stdout || out.stderr).trim().split('\n').pop()}`);
}
