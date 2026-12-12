// Plants bugs in a copy of probe.ts; Temp/check-omega-label-flip.cjs (PROBE_SRC) must go red on each.
// Run: node Temp/OMEGA-ISLANDS/mutate-label-flip.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 5 * 60_000).unref();
const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'probe.ts');
const CHECK = path.join(__dirname, '..', 'check-omega-label-flip.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flip-plant-'));
const run = (src) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, PROBE_SRC: src } });
const PLANTS = [
  { name: 'no flip (slid in against the edge, as before)', from: 'const overflows = right + size.w > screen.w - LABEL_EDGE;', to: 'const overflows = false;' },
  { name: 'always flips', from: 'const overflows = right + size.w > screen.w - LABEL_EDGE;', to: 'const overflows = true;' },
  { name: 'flips too late (never within a label of the edge)', from: 'const overflows = right + size.w > screen.w - LABEL_EDGE;', to: 'const overflows = right + size.w > screen.w + 200;' },
  { name: 'flips onto the pointer (no gap)', from: 'const left = at.x - LABEL_GAP - size.w;', to: 'const left = at.x - size.w + 4;' },
];
const base = path.join(dir, 'probe.ts');
fs.writeFileSync(base, source);
const green = run(base);
if (green.status !== 0) {
  console.log('NOT GREEN unplanted:\n' + green.stdout + green.stderr);
  process.exit(1);
}
let missed = 0;
PLANTS.forEach((plant, i) => {
  if (!source.includes(plant.from)) {
    console.log(`PLANT ${i} "${plant.name}": its text is not in probe.ts`);
    missed += 1;
    return;
  }
  const file = path.join(dir, `plant-${i}.ts`);
  fs.writeFileSync(file, source.replace(plant.from, plant.to));
  const red = run(file).status !== 0;
  if (!red) missed += 1;
  console.log(`${red ? 'red  ' : 'GREEN'} ${plant.name}${red ? '' : '  <-- NOT CAUGHT'}`);
});
console.log(missed === 0 ? `all ${PLANTS.length} plants red` : `${missed} plant(s) not caught`);
process.exit(missed === 0 ? 0 : 1);
