// Plants bugs in a copy of map-key.ts; Temp/check-omega-key.cjs (KEY_SRC) must go red on each. The hookup plants (the strip, the
// card) are shown by the second half: the same check run against a copy of the repo's file text is not possible, so those two
// are shown by editing and restoring the real file.
// Run: node Temp/OMEGA-ISLANDS/mutate-key.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();
const ROOT = path.join(__dirname, '..', '..');
const REAL = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'map-key.ts');
const CHECK = path.join(__dirname, '..', 'check-omega-key.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'key-plant-'));
const run = (src) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, KEY_SRC: src } });
const PLANTS = [
  { name: 'ramp reversed', from: 'return ramp.map((stop, i) => ({', to: 'return [...ramp].reverse().map((stop, i) => ({' },
  { name: 'a stop dropped', from: 'return ramp.map((stop, i) => ({', to: 'return ramp.slice(1).map((stop, i) => ({' },
  { name: 'a wrong dye', from: 'ink: stop.name,', to: "ink: 'lime'," },
  { name: 'FRESH not first', from: "word: i === 0 ? 'FRESH'", to: "word: i === 1 ? 'FRESH'" },
  { name: 'the giant forgotten', from: "  { id: 'giant', word: 'GIANT', says: 'THE BIGGEST, WITH A HEAVY HEART', sample: 'kind', size: 3 },\n", to: '' },
  { name: 'BEEN THERE forgotten', from: "{ id: 'visited', word: 'BEEN THERE',", to: "{ id: 'visited-x', word: 'BEEN THERE'," },
  { name: 'BEEN THERE back to a ring', from: "says: 'FOUR FAINT CORNER TICKS', sample: 'ticks'", to: "says: 'FOUR FAINT CORNER TICKS', sample: 'ring'" },
  { name: "HOME's name forgotten", from: ' AND ITS NAME', to: '' },
  { name: 'a mark the map does not draw (anchor)', from: "  { id: 'hole',", to: "  { id: 'anchor', word: 'ANCHOR', says: 'x', sample: 'ring' },\n  { id: 'hole'," },
  { name: 'a word twice', from: "word: 'SPIRAL'", to: "word: 'DWARF'" },
];
const base = path.join(dir, 'map-key.ts');
fs.writeFileSync(base, source);
const green = run(base);
if (green.status !== 0) {
  console.log('NOT GREEN unplanted:\n' + green.stdout + green.stderr);
  process.exit(1);
}
let missed = 0;
PLANTS.forEach((plant, i) => {
  if (!source.includes(plant.from)) {
    console.log(`PLANT ${i} "${plant.name}": its text is not in map-key.ts`);
    missed += 1;
    return;
  }
  const file = path.join(dir, `plant-${i}.ts`);
  fs.writeFileSync(file, source.replace(plant.from, plant.to));
  const red = run(file).status !== 0;
  if (!red) missed += 1;
  console.log(`${red ? 'red  ' : 'GREEN'} ${plant.name}${red ? '' : '  <-- NOT CAUGHT'}`);
});
// The hookup: the strip's key and the card's ramp, each taken out of the real file for one run and put back.
const HOOKS = [
  { name: 'the strip has no KEY key', file: path.join(ROOT, 'app', 'components', 'backdrops', 'SandboxStrip.tsx'), from: '{key && <MapKey />}', to: '' },
  { name: 'the card is not drawn from RAMP', file: path.join(ROOT, 'app', 'components', 'backdrops', 'MapKey.tsx'), from: 'keyRows(RAMP, ', to: 'keyRows([], ' },
];
for (const hook of HOOKS) {
  const real = fs.readFileSync(hook.file, 'utf8');
  if (!real.includes(hook.from)) {
    console.log(`HOOK "${hook.name}": its text is not there`);
    missed += 1;
    continue;
  }
  try {
    fs.writeFileSync(hook.file, real.replace(hook.from, hook.to));
    const red = run(REAL).status !== 0;
    if (!red) missed += 1;
    console.log(`${red ? 'red  ' : 'GREEN'} ${hook.name}${red ? '' : '  <-- NOT CAUGHT'}`);
  } finally {
    fs.writeFileSync(hook.file, real);
  }
}
console.log(missed === 0 ? `all ${PLANTS.length + HOOKS.length} plants red` : `${missed} plant(s) not caught`);
process.exit(missed === 0 ? 0 : 1);
