// Plants bugs in copies of the files the SKY dial is wired through; Temp/check-omega-skydial-wiring.cjs must go red on each.
// Unplanted: green first. Run: node Temp/LIVING-SKY/mutate-skydial-wiring.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 30 * 60_000).unref();
const BD = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops');
const CHECK = path.join(__dirname, '..', 'check-omega-skydial-wiring.cjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skydial-wiring-'));
const FILES = { wisps: ['starfieldplus/wisps.ts', 'WISPS_SRC'], clouds: ['cyclical/clouds.ts', 'CLOUDS_SRC'], structure: ['cyclical/structure.ts', 'STRUCTURE_SRC'], nebulae: ['starfieldplus/nebulae.ts', 'NEBULAE_SRC'], sim: ['starfieldplus/sim.ts', 'SIM_SRC'] };
const PLANTS = [
  { at: 'wisps', name: 'the extra ranks all high', from: '(i - WISPS.places + random()) / (n - WISPS.places)', to: '(i + random()) / n' },
  { at: 'wisps', name: 'the dial does not thin the 96', from: 'i < WISPS.places ? turnOf(i) < places / WISPS.places', to: 'i < WISPS.places ? true' },
  { at: 'wisps', name: 'the dial never turns the extra ones up', from: ': turnOf(i - WISPS.places) < (places - WISPS.places) / (n - WISPS.places);', to: ': false;' },
  { at: 'wisps', name: 'a different set at each setting', from: 'i < WISPS.places ? turnOf(i) < places / WISPS.places', to: 'i < WISPS.places ? places >= WISPS.places || (i + places) % 2 === 0' },
  { at: 'wisps', name: 'the extra ones take the samples first', from: 'ORDER.sort((a, b) => turn(a) - turn(b) || COST[b] - COST[a]);', to: 'ORDER.sort((a, b) => COST[b] - COST[a]);' },
  { at: 'wisps', name: 'one turned down is cut, not faded', from: 'const down = allowed || !placeIn(i, places, n) ? pace : shed;', to: 'const down = allowed ? pace : !placeIn(i, places, n) ? 1 : shed;' },
  { at: 'wisps', name: 'the share does not shed', from: 'share < 1 ? Math.floor(Math.min(n, places) * share) : n);', to: 'n);' },
  { at: 'clouds', name: 'no extra ones', from: 'return n <= 0 ? [] :', to: 'return n >= 0 ? [] :' },
  { at: 'clouds', name: 'the extra ones are its own again', from: 'seed ^ 0x2b992ddf', to: 'seed ^ 0x4e6b1d73' },
  { at: 'structure', name: 'dealt each time asked', from: '(more ??= makeMoreClouds(', to: '(more = makeMoreClouds(' },
  { at: 'nebulae', name: 'the dial ignored under 50', from: 'const line = n < own ? f * own - n :', to: 'const line = n < own ? own - n :' },
  { at: 'nebulae', name: 'the extra ones all at once', from: ': (f - 1) * own - (n - own);', to: ': 1;' },
  { at: 'nebulae', name: 'no fade at the line', from: 'const dial = Math.max(0, Math.min(1, line));', to: 'const dial = line > 0 ? 1 : 0;' },
  { at: 'nebulae', name: 'the factor not in the kept key', from: ' && shownNow.factor === f) return shownNow.list;', to: ') return shownNow.list;' },
  { at: 'nebulae', name: "the extra ones take the samples first", from: 'Number(a.cloud.extra === true) - Number(b.cloud.extra === true) || b.wide - a.wide', to: 'b.wide - a.wide' },
  { at: 'clouds', name: 'the extra ones not marked', from: '.map((cloud) => ({ ...cloud, extra: true }))', to: '' },
  { at: 'nebulae', name: 'the samples share ignored', from: 'const most = MOST_SAMPLES * (look.samples ?? 1);', to: 'const most = MOST_SAMPLES;' },
  { at: 'sim', name: 'the dial not given to the clouds', from: 'cloudsFactor(state.dial), portrait.moreClouds', to: '1, portrait.moreClouds' },
  { at: 'sim', name: 'the dial not given to the wisps', from: 'places: wispPlaces(state.dial),', to: '' },
  { at: 'sim', name: 'the wisps made with 96 places', from: 'makeWisps(seed, WISPS.most)', to: 'makeWisps(seed)' },
  { at: 'sim', name: 'the wisps never shed', from: 'share: shed.wisps,', to: '' },
  { at: 'sim', name: 'the flow never shed', from: 'flow: shed.flow ? novasHeld.flow : null', to: 'flow: novasHeld.flow' },
  { at: 'sim', name: 'the samples never shed', from: ', samples: shed.samples });', to: ' });' },
];
const run = (env) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });
const first = run({});
if (first.status !== 0) {
  console.log('UNPLANTED IS RED:\n' + first.stdout + first.stderr);
  process.exit(1);
}
console.log('unplanted: green');
let missed = 0;
for (const [i, plant] of PLANTS.entries()) {
  const [file, name] = FILES[plant.at];
  const source = fs.readFileSync(path.join(BD, file), 'utf8').replace(/\r\n/g, '\n');
  if (source.split(plant.from).length !== 2) {
    console.log('PLANT NOT FOUND ONCE: ' + plant.name);
    missed += 1;
    continue;
  }
  const copy = path.join(dir, i + '-' + path.basename(file));
  fs.writeFileSync(copy, source.replace(plant.from, () => plant.to));
  const out = run({ [name]: copy });
  if (out.status === 0) missed += 1;
  console.log((out.status === 0 ? 'MISSED: ' : 'caught: ') + plant.name);
}
console.log(PLANTS.length - missed + ' of ' + PLANTS.length + ' plants caught');
fs.rmSync(dir, { recursive: true, force: true });
process.exit(missed === 0 ? 0 : 1);
