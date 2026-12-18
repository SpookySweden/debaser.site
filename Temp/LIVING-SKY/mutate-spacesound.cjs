/**
 * Planted bugs for `Temp/check-omega-spacesound.cjs`: each is put in a copy of one source (the real files are not touched), the
 * check is run on it, and it must go red every time. Run: node Temp/LIVING-SKY/mutate-spacesound.cjs
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const BD = path.join(ROOT, 'app', 'lib', 'backdrops');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spacesound-'));

// [what, source file (under backdrops), env name, from, to]
const PLANTS = [
  ['space sounds with its knob at 0', 'starfieldplus/sim', 'SIM', 'if (!(state.features.skySound && state.features.omega === true && Number(values.spacesound) > 0)) {', 'if (false) {'],
  ['the meters are handed over with the knob at 0', 'starfieldplus/sim', 'SIM', "state.features.omega === true && Number(values.spacesound) > 0 ? spaceSoundMeters(state) : []", "state.features.omega === true ? spaceSoundMeters(state) : []"],
  ['the gas where you are is never read', 'starfieldplus/sim', 'SIM', 'placeLevelsOf(state.portrait?.field ?? NO_GAS, state.camera, SPACE_NOW);', 'placeLevelsOf(NO_GAS, state.camera, SPACE_NOW);'],
  ['space keeps sounding down in a planet\'s air', 'starfieldplus/sim', 'SIM', 'const open = 1 - Math.min(1, Math.max(0, hear.air));', 'const open = 1;'],
  ['the levels jump instead of gliding', 'starfieldplus/sim', 'SIM', 'easeLevels(hear.space, SPACE_NOW, dt, hear.space);', 'Object.assign(hear.space, SPACE_NOW);'],
  ['the sky never says it is in the air', 'starfieldplus/sim', 'SIM', '  hear.air = heard.near;\n', '\n'],
  ['the wash is loud everywhere', 'cyclical/placesound', 'PLACESOUND', 'r.wash = unit(Math.pow(above, p.washCurve) * p.washMax);', 'r.wash = unit(p.washMax);'],
  ['the hiss goes in a cloud no more', 'cyclical/placesound', 'PLACESOUND', 'r.hiss = unit(p.hissMax * (1 - gas * (1 - p.hissInCloud)));', 'r.hiss = unit(p.hissMax);'],
  ['the voices ignore the knob', 'starfieldplus/spacesound', 'SPACESOUND', 'loud * SPACE_GAIN.hiss * levels.hiss', 'duck * SPACE_GAIN.hiss * levels.hiss'],
  ['it sounds at a volume of 0', 'starfieldplus/spacesound', 'SPACESOUND', 'if (loud <= 0 || !any) return;', 'if (!any) return;'],
  ['stop leaves the voices up', 'starfieldplus/spacesound', 'SPACESOUND', 'for (const node of this.nodes) node.disconnect();', 'void this.nodes;'],
  ['the whole is loud enough to clip', 'starfieldplus/spacesound', 'SPACESOUND', 'wash: 0.3, hiss: 0.07, shimmer: 0.05', 'wash: 0.5, hiss: 0.3, shimmer: 0.2'],
  ['the knob comes up on', 'cyclical/def', 'DEF', '  spacesound: 0,', '  spacesound: 30,'],
];

let missed = 0;
for (const [n, [what, file, envName, from, to]] of PLANTS.entries()) {
  const source = fs.readFileSync(path.join(BD, `${file}.ts`), 'utf8').replace(/\r\n/g, '\n');
  if (source.split(from).length < 2) { console.error(`NOT PLANTED: ${what}`); missed += 1; continue; }
  const at = path.join(tmp, `${n}-${path.basename(file)}.ts`);
  fs.writeFileSync(at, source.split(from).join(to));
  const env = { ...process.env, [`${envName}_SRC`]: at };
  const run = spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-omega-spacesound.cjs')], { env, encoding: 'utf8', timeout: 240000 });
  const red = run.status !== 0;
  console.log(`${red ? 'red ' : 'GREEN'} ${what}${red ? `: ${(run.stderr.split('\n').find((l) => l.startsWith('FAIL')) || run.stderr.split('\n')[0]).slice(0, 150)}` : ''}`);
  if (!red) missed += 1;
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(missed === 0 ? `mutate-spacesound: all ${PLANTS.length} caught` : `mutate-spacesound: ${missed} of ${PLANTS.length} not caught`);
process.exit(missed === 0 ? 0 : 1);
