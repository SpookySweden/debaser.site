// Plants bugs in copies of nebulae.ts and sim.ts (LIVING SKY part 6 wired); Temp/check-omega-gaslight-real.cjs (NEBULAE_SRC,
// SIM_SRC) must go red on each. Unplanted: green first. (The shell's speed and the afterglow's fading are gaslight.ts's own:
// Temp/LIVING-SKY/mutate-gaslight.cjs plants those.) Run: node Temp/LIVING-SKY/mutate-gaslight-real.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 40 * 60_000).unref();
const APP = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops');
const CHECK = path.join(__dirname, '..', 'check-omega-gaslight-real.cjs');
const FILES = {
  NEBULAE_SRC: path.join(APP, 'starfieldplus', 'nebulae.ts'),
  SIM_SRC: path.join(APP, 'starfieldplus', 'sim.ts'),
};
const PLANTS = [
  { at: 'NEBULAE_SRC', name: "the light taken from the cloud's middle (one colour again)", from: 'lightAt(suns, px, py, pz, sunLight);', to: 'lightAt(suns, cloud.x, cloud.y, cloud.z, sunLight);' },
  { at: 'NEBULAE_SRC', name: "no sun's colour at all", from: 'own = Math.max(sunLight.amount, edge * 0.75) * (1 - far);', to: 'own = edge * 0.75 * (1 - far);' },
  { at: 'NEBULAE_SRC', name: 'the nova read at the cloud\'s middle (no rings)', from: 'novaAt(novas, px, py, pz, novaHere);', to: 'novaAt(novas, cloud.x, cloud.y, cloud.z, novaHere);' },
  { at: 'NEBULAE_SRC', name: 'the shell lights nothing', from: 'bright *= novaHere.boost;', to: 'void novaHere.boost;' },
  { at: 'NEBULAE_SRC', name: 'no afterglow', from: 'if (novaHere.of >= 0) {', to: 'if (novaHere.of >= 99) {' },
  { at: 'NEBULAE_SRC', name: 'shared while a shell passes', from: ' && !shellIn(look.novas, clouds);', to: ';' },
  { at: 'SIM_SRC', name: 'a NOVA not started in the gas', from: 'novaInGas(state, k);\n      }\n      return;', to: '\n      }\n      return;' },
  { at: 'SIM_SRC', name: 'the novas never stepped', from: 'stepNovas(novasHeld.novas, ', to: 'void (novasHeld.novas, ' },
];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gaslight-real-plant-'));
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
