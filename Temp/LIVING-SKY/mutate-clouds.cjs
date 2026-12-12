// Plants bugs in copies of clouds.ts, nebulae.ts and sim.ts; Temp/check-omega-clouds.cjs (CLOUDS_SRC, NEBULAE_SRC, SIM_SRC) must
// go red on each. Unplanted: green first. Run: node Temp/LIVING-SKY/mutate-clouds.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 40 * 60_000).unref();
const APP = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops');
const CHECK = path.join(__dirname, '..', 'check-omega-clouds.cjs');
const FILES = {
  CLOUDS_SRC: path.join(APP, 'cyclical', 'clouds.ts'),
  NEBULAE_SRC: path.join(APP, 'starfieldplus', 'nebulae.ts'),
  SIM_SRC: path.join(APP, 'starfieldplus', 'sim.ts'),
};
const PLANTS = [
  { at: 'CLOUDS_SRC', name: 'the even deal put back (a place kept whatever its gas)', from: 'if (gas >= floor && gas > 0 && a < keep(gas)) {', to: 'if (a < 0.25) {' },
  { at: 'CLOUDS_SRC', name: 'the deal not sharpened (clouds spread along the arm)', from: 'sharp: 4,', to: 'sharp: 1,' },
  { at: 'CLOUDS_SRC', name: 'dark ones wherever (not in the dust)', from: "dust >= floor && (kind !== 'spiral' || dust > gas) && dust > 0 && b < keep(dust)", to: 'b < 0.2' },
  { at: 'CLOUDS_SRC', name: 'strength 1 for all', from: 'k.strength = DEAL.weakest + (1 - DEAL.weakest) * (0.5 * own + 0.5 * among);', to: 'k.strength = 1;' },
  { at: 'CLOUDS_SRC', name: 'the strongest go first', from: 'these.forEach((k, n) => (k.rank = (n + 0.5) / these.length));', to: 'these.forEach((k, n) => (k.rank = (these.length - n - 0.5) / these.length));' },
  { at: 'NEBULAE_SRC', name: 'the age ignored (every cloud at every stage)', from: 'const fade = have <= 0 ? 0 :', to: 'const fade = have < -1 ? 0 :' },
  { at: 'NEBULAE_SRC', name: 'a cloud pops out (no fade)', from: 'Math.min(1, (have - end) / (Math.min(1, end + FADE) - end))', to: '(have >= rank ? 1 : 0)' },
  { at: 'NEBULAE_SRC', name: 'the dust goes with the gas', from: '(g > 0 ? Math.max(DUST_KEEPS, g) : 0)', to: 'g' },
  { at: 'NEBULAE_SRC', name: 'no wisp drawn', from: 'if (wisp.light <= 0.0005 || wisp.ink === 0) continue;', to: 'continue;' },
  { at: 'SIM_SRC', name: 'the knob read in OMEGA', from: '{ thick: 1, palette, colours: chosen, ground: farGround,', to: "{ thick: num(values, 'nebulae') / 100, palette, colours: chosen, ground: farGround," },
  { at: 'SIM_SRC', name: 'the wisps not drawn by the sim', from: 'drawWisps(pixels, w, h, camera, wisps, { ground: farGround, clock: still ? 0 : clock });', to: 'void drawWisps;' },
  { at: 'SIM_SRC', name: "STARFIELDPLUS's own NEBULAE changed", from: ": num(values, 'nebulae') / 100;", to: ": num(values, 'nebulae') / 90;" },
];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clouds-plant-'));
const sources = Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, fs.readFileSync(f, 'utf8')]));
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
