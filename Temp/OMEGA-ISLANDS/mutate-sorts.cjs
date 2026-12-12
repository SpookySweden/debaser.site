// Plants bugs in a copy of sorts.ts; Temp/check-omega-sorts.cjs (SORTS_SRC) must go red on each. Unplanted: green first.
// Run: node Temp/OMEGA-ISLANDS/mutate-sorts.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 20 * 60_000).unref();
const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'sorts.ts');
const CHECK = path.join(__dirname, '..', 'check-omega-sorts.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sorts-plant-'));
const PLANTS = [
  { name: 'an odd place re-dealt', from: 'if (fixedPlace(place)) {', to: 'if (false) {' },
  { name: 'years not re-timed', from: "const year = sort === 'dim' ? KEPLER * Math.sqrt(mass / (planet.a * planet.a * planet.a)) : planet.n;", to: 'const year = planet.n;' },
  { name: 'the richest left where they were', from: 'for (const t of targets) {\n    const sys = rank[next];', to: 'for (const t of [] as number[]) {\n    const sys = rank[next];' },
  { name: 'odd places swapped where fixed', from: 'const targets = opts.anchors.filter((p) => p >= 0 && p < count && !(opts.fixed === true && fixedPlace(p)));', to: 'const targets = opts.anchors.filter((p) => p >= 0 && p < count);' },
  { name: 'made not carried', from: ', made: index };', to: ' };' },
  { name: 'wealth ignored', from: 'const swing = (0.5 - Math.max(0, Math.min(1, wealth))) * 2 * WEALTH_SWING;', to: 'const swing = 0;' },
  { name: 'the uncharted part not richer', from: 'opts.unknown?.has(place) === true', to: 'false' },
  { name: 'shares wrong (dim 25)', from: 'SHARE = { dim: 0.4,', to: 'SHARE = { dim: 0.25,' },
  { name: 'the poorest taken as anchors', from: 'worth[b] - worth[a] || a - b', to: 'worth[a] - worth[b] || a - b' },
  { name: 'a FULL system changed (planets copied)', from: 'systems[place] = { ...made, sort };\n      continue;', to: 'systems[place] = { ...made, planets: made.planets.slice(), sort };\n      continue;' },
  { name: 'a branch for HOME', from: 'const fixedPlace = (p: number): boolean => ODD_PLACES.includes(p);', to: 'const fixedPlace = (p: number): boolean => ODD_PLACES.includes(p) || opts.seed === 1998;' },
  { name: 'input written to', from: 'const count = Math.min(input.length,', to: '(input[0] as StarSystem).mass += 1e-9;\n  const count = Math.min(input.length,' },
  { name: 'Math.random breaks determinism', from: 'seeded(((seed ^ 0x5bd1e995) + Math.imul(place + 1, 0x9e3779b1)) >>> 0)', to: 'Math.random' },
  { name: 'giants lose their moons', from: 'moons: keepsMoons ? planet.moons : []', to: 'moons: []' },
  { name: 'a sun with no worlds has no reach', from: 'Math.max(2, radius * 2)', to: '0' },
  { name: 'slow (waste 3 ms)', from: 'const places: number[] =', to: 'for (let w = 0, t = performance.now(); performance.now() - t < 3; w += 1);\n  const places: number[] =' },
];
const run = (src) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, SORTS_SRC: src } });
const copy = path.join(dir, 'sorts.ts');
fs.writeFileSync(copy, source);
const first = run(copy);
if (first.status !== 0) {
  console.log('UNPLANTED IS RED:\n' + first.stdout + first.stderr);
  process.exit(1);
}
console.log('unplanted: green');
let bad = 0;
for (const p of PLANTS) {
  if (!source.includes(p.from)) {
    console.log(`PLANT NOT APPLIED: ${p.name}`);
    bad += 1;
    continue;
  }
  fs.writeFileSync(copy, source.replace(p.from, p.to));
  const red = run(copy).status !== 0;
  if (!red) bad += 1;
  console.log(`${red ? 'red  ' : 'GREEN'} ${p.name}${red ? '' : '   <-- NOT CAUGHT'}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad === 0 ? `all ${PLANTS.length} plants red` : `${bad} problems`);
process.exit(bad === 0 ? 0 : 1);
