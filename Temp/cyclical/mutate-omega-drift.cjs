// Plants for check-omega-drift: each a copy of the check's compiled code (Temp/drift-out, made by a plain run of the check
// first) with one fault in dive.js's drift, run through the check with `--out`; every one must turn it red. Prints CAUGHT or
// MISSED per plant; exits 1 on a miss.
//   node Temp/check-omega-drift.cjs && node Temp/cyclical/mutate-omega-drift.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REPO = path.join(__dirname, '..', '..');
const BUILT = path.join(REPO, 'Temp', 'drift-out');
const DIVE = path.join('backdrops', 'cyclical', 'dive.js');
const CHECK = path.join(REPO, 'Temp', 'check-omega-drift.cjs');
const OUT = path.join(__dirname, 'drift-plants');
if (!fs.existsSync(path.join(BUILT, DIVE))) {
  console.log('no Temp/drift-out: run node Temp/check-omega-drift.cjs first');
  process.exit(2);
}
const text = fs.readFileSync(path.join(BUILT, DIVE), 'utf8');

const PLANTS = [
  ['a drift with reduced motion', 'env.still !== true && scaleOf(state) === 1', 'scaleOf(state) === 1'],
  ['a drift while M1 eases the view on', 'visit.behind !== true &&', ''],
  ['a drift in a drag', 'galaxy.dragX === null &&', ''],
  ['a drift outside HOME', 'state.seed === galaxies_1.HOME_SEED && env.still', 'env.still'],
  ['a drift at SYSTEM scale', 'scaleOf(state) === 1 &&', ''],
  ['the pointer moved not a touch', 'const moved = !Object.is(px, d.px) || !Object.is(py, d.py) || ', 'const moved = '],
  ['a key not a touch', 'state.drift.alone = 0;\n', ';\n'],
  ["the view's own turn not taken off (it never stops)", ' - d.self;', ';'],
];

let missed = 0;
PLANTS.forEach(([what, from, to], k) => {
  if (!text.includes(from)) {
    console.log(`STALE ${what}: "${from}" is not in the compiled dive.js`);
    missed += 1;
    return;
  }
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.cpSync(BUILT, OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, DIVE), text.replace(from, to));
  const run = spawnSync(process.execPath, [CHECK, '--out', OUT], { encoding: 'utf8', cwd: REPO });
  const red = run.status !== 0;
  if (!red) missed += 1;
  console.log(`${red ? 'CAUGHT' : 'MISSED'} ${what}${red ? `: ${(run.stdout.split('\n').find((l) => l.startsWith('FAIL')) ?? run.stderr.split('\n').find((l) => l.trim() !== '') ?? '').slice(0, 160)}` : ''}`);
});
fs.rmSync(OUT, { recursive: true, force: true });
console.log(missed === 0 ? `all ${PLANTS.length} plants caught` : `${missed} of ${PLANTS.length} missed`);
process.exit(missed === 0 ? 0 : 1);
