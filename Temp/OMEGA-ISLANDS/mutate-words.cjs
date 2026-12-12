// Plants bugs in a copy of words.ts (and, for the hookup, a copy of sim.ts via WORDS_SIM); Temp/check-omega-words.cjs must go red on each.
// Run: node Temp/OMEGA-ISLANDS/mutate-words.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();
const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'words.ts');
const CHECK = path.join(__dirname, '..', 'check-omega-words.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'words-plant-'));
const PLANTS = [
  { name: 'percent not rounded', from: 'Math.round(Math.min(1, Math.max(0, potential)) * 100)', to: 'Math.floor(Math.min(1, Math.max(0, potential)) * 100)' },
  { name: 'percent not clamped', from: 'Math.min(1, Math.max(0, potential))', to: 'potential' },
  { name: 'a third said for a quarter', from: "if (share >= 0.22) return 'A QUARTER';", to: "if (share >= 0.22) return 'A THIRD';" },
  { name: 'half said for all', from: "if (share >= 0.95) return 'ALL';", to: "if (share >= 0.95) return 'HALF';" },
  { name: 'the anchor count off by one', from: 'const count = sk.anchors.length;', to: 'const count = sk.anchors.length + 1;' },
  { name: 'wholly charted says UNCHARTED', from: 'if (un === null || sk.cause === null) return anchors;', to: "if (un === null) return `${anchors} · UNCHARTED`;\n  if (sk.cause === null) return anchors;" },
  { name: 'the cause left out', from: '(${cause})`;\n  return', to: '`;\n  return' },
  { name: 'VISITED always said', from: "${visited ? ' · VISITED' : ''}", to: " · VISITED" },
  { name: 'VISITED never said', from: "${visited ? ' · VISITED' : ''}", to: '' },
  { name: 'a wild dwarf given a share', from: "if (sk.kind === 'dwarf' && un.shape === 'all')", to: 'if (false)' },
  { name: 'skeleton not kept', from: 'if (kept !== undefined) return kept;', to: '' },
  { name: 'a branch for HOME', from: 'const made = skeletonOf(', to: 'if (seed === 1998) return skeletonOf(kind, 1, RADIUS[kind], 10);\n  const made = skeletonOf(' },
  { name: 'home and seed hearts share a key', from: ' + (home ? 0.5 : 0);', to: ';' },
];
const run = (src) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, WORDS_SRC: src } });
const base = path.join(dir, 'words.ts');
fs.writeFileSync(base, source);
const green = run(base);
if (green.status !== 0) {
  console.log('NOT GREEN unplanted:\n' + green.stdout + green.stderr);
  process.exit(1);
}
let missed = 0;
PLANTS.forEach((plant, i) => {
  if (!source.includes(plant.from)) {
    console.log(`PLANT ${i} "${plant.name}": its text is not in words.ts`);
    missed += 1;
    return;
  }
  const file = path.join(dir, `plant-${i}.ts`);
  fs.writeFileSync(file, source.replace(plant.from, plant.to));
  const r = run(file);
  const red = r.status !== 0;
  if (!red) missed += 1;
  console.log(`${red ? 'red  ' : 'GREEN'} ${plant.name}${red ? '' : '  <-- NOT CAUGHT'}`);
});
console.log(missed === 0 ? `all ${PLANTS.length} plants red` : `${missed} plant(s) not caught`);
process.exit(missed === 0 ? 0 : 1);
