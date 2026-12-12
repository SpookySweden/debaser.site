// Plants bugs in copies of nebulae.ts and sim.ts (LIVING SKY part 7 wired); Temp/check-omega-gasflow-real.cjs (NEBULAE_SRC,
// SIM_SRC) must go red on each. Unplanted: green first. (The flow's and the wake's own arithmetic are gasflow.ts's:
// Temp/LIVING-SKY/mutate-gasflow.cjs plants those.) Run: node Temp/LIVING-SKY/mutate-gasflow-real.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 60 * 60_000).unref();
const APP = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops');
const CHECK = path.join(__dirname, '..', 'check-omega-gasflow-real.cjs');
const FILES = {
  NEBULAE_SRC: path.join(APP, 'starfieldplus', 'nebulae.ts'),
  SIM_SRC: path.join(APP, 'starfieldplus', 'sim.ts'),
};
const PLANTS = [
  { at: 'NEBULAE_SRC', name: 'no flow (the noise never slid)', from: 'const streams = flow !== null;', to: 'const streams = false;' },
  { at: 'NEBULAE_SRC', name: 'slid against the arm', from: 'const alongX = -cloud.z / round;', to: 'const alongX = cloud.z / round;' },
  { at: 'NEBULAE_SRC', name: 'the wake not cleared', from: 'if (wake !== null && d > 0) d *= 1 - wakeClearAt(', to: 'if (wake === undefined) d *= 1 - wakeClearAt(' },
  { at: 'NEBULAE_SRC', name: 'every cloud flows', from: 'cloud === flowing && look.flow.moving', to: 'look.flow.moving' },
  { at: 'NEBULAE_SRC', name: 'motion off ignored', from: 'cloud === flowing && look.flow.moving ? look.flow : null;', to: 'cloud === flowing ? look.flow : null;' },
  { at: 'SIM_SRC', name: 'the wake never stepped by the sim', from: 'stepWake(novasHeld.flow.wake, camera.x, camera.y, camera.z, gasDt, !still);', to: 'void stepWake;' },
  { at: 'SIM_SRC', name: 'the flow not handed to the clouds', from: ', flow: novasHeld.flow });', to: ' });' },
];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gasflow-real-plant-'));
const sources = Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')]));
const copies = Object.fromEntries(Object.keys(FILES).map((k) => [k, path.join(dir, path.basename(FILES[k]))]));
const write = (planted = null) => {
  for (const k of Object.keys(FILES)) fs.writeFileSync(copies[k], planted !== null && planted.at === k ? sources[k].replace(planted.from, planted.to) : sources[k]);
};
const run = () => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...copies } });
write();
const first = run();
if (first.status !== 0) {
  console.log('UNPLANTED IS RED:\n' + first.stdout + first.stderr);
  process.exit(1);
}
let missed = 0;
for (const plant of PLANTS) {
  if (!sources[plant.at].includes(plant.from)) { console.log(`PLANT NOT FOUND: ${plant.name}`); missed += 1; continue; }
  write(plant);
  const out = run();
  if (out.status === 0) { console.log(`MISSED: ${plant.name}`); missed += 1; } else console.log(`caught: ${plant.name} (${(out.stderr.match(/AssertionError[^\n]*\n?[^\n]*/) || ['?'])[0].replace(/\s+/g, ' ').slice(0, 140)})`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(missed === 0 ? 'all planted faults caught' : `${missed} not caught`);
process.exit(missed === 0 ? 0 : 1);
