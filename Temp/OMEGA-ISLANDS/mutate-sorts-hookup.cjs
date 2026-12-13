/**
 * Plants for Temp/check-omega-sorts-hookup.cjs: each edits a copy of the compiled structure.js and the check must fail on it.
 * Run (after the check's tsc step): node Temp/OMEGA-ISLANDS/mutate-sorts-hookup.cjs
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..', '..');
const out = path.join(root, 'Temp', 'sorts-hookup-out');
const plants = [
  ['the sorts never called', 'spec.home !== true', 'false'],
  ['HOME sorted too', 'spec.home !== true', 'true'],
  ['a swap loses its from', '{ ...s, from: sorted.from[place] }', 's'],
  ['the unsorted input laid out', 'layoutGalaxy)(spec.kind, seed, sortedInput', 'layoutGalaxy)(spec.kind, seed, input'],
];
let missed = 0;
const file = path.join(out, 'cyclical', 'structure.js');
const src = fs.readFileSync(file, 'utf8');
for (const [name, from, to] of plants) {
  if (!src.includes(from)) {
    console.log(`PLANT NOT APPLIED: ${name}`);
    missed += 1;
    continue;
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sorts-plant-'));
  fs.cpSync(out, dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'cyclical', 'structure.js'), src.split(from).join(to));
  const run = spawnSync('node', [path.join(root, 'Temp', 'check-omega-sorts-hookup.cjs')], { env: { ...process.env, SORTS_HOOKUP_OUT: dir }, encoding: 'utf8' });
  const caught = run.status !== 0;
  if (!caught) missed += 1;
  console.log(`${caught ? 'caught' : 'MISSED'}: ${name}`);
}
console.log(missed === 0 ? 'ALL PLANTS CAUGHT' : `${missed} PLANT(S) NOT CAUGHT`);
process.exit(missed === 0 ? 0 : 1);
