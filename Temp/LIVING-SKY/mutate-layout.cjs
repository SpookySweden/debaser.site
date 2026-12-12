// Plants bugs in a copy of layout.ts; Temp/check-omega-layout.cjs (LAYOUT_SRC) must go red on each. Unplanted: green first.
// Run: node Temp/LIVING-SKY/mutate-layout.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 20 * 60_000).unref();
const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'layout.ts');
const CHECK = path.join(__dirname, '..', 'check-omega-layout.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'layout-sky-plant-'));
const PLANTS = [
  { name: 'knots dealt by luck (first place that does)', from: 'const wanted = field === undefined ? 1 : BY_PLACE.clusterTries;', to: 'const wanted = 1;' },
  { name: 'knots in the poorest place, not the richest', from: 'if (best === null || rich > bestRich) {', to: 'if (best === null || rich < bestRich) {' },
  { name: 'only one try for a knot (clusterTries 1)', from: 'clusterTries: 8,', to: 'clusterTries: 1,' },
  { name: 'spines not thinned in poor stretches', from: 'if (field === undefined || again >= 12) return p;', to: 'return p;' },
  { name: 'spines thin on a constant, not the gas', from: 'line.gas / BY_PLACE.spineGas', to: '1 / BY_PLACE.spineGas' },
  { name: 'no loners out in the dark', from: 'const nFar = field === undefined ? 0 : Math.min(', to: 'const nFar = 0 * Math.min(' },
  { name: 'out loners 300 from a sun', from: 'farApart: 1100,', to: 'farApart: 300,' },
  { name: 'out loners inside the disc', from: 'farRing: [1.15, 1.8],', to: 'farRing: [0.3, 0.9],' },
  { name: 'out loners a fifth of the suns (no ceiling)', from: 'Math.min(BY_PLACE.farMost, Math.max(BY_PLACE.farLeast, Math.round(left * BY_PLACE.farShare)))', to: 'Math.round(left * 0.2)' },
  { name: 'out loners over the whole disc, not out past the rim or high', from: 'const r = RADIUS.spiral * g * (BY_PLACE.farRing[0] + (BY_PLACE.farRing[1] - BY_PLACE.farRing[0]) * random());', to: 'const r = RADIUS.spiral * g * 0.7 * random();' },
  { name: 'between-arms loners 20%', from: 'betweenShare: 0.07,', to: 'betweenShare: 0.2,' },
  { name: 'lonely never read', from: 'lonely[i] = Math.max(0, Math.min(1, (mean - BY_PLACE.lonelyNear) / (BY_PLACE.lonelyFar - BY_PLACE.lonelyNear)));', to: 'lonely[i] = 0;' },
  { name: 'lonely off the nearest only', from: 'const mean = Number.isFinite(c) ? (Math.sqrt(a) + Math.sqrt(b) + Math.sqrt(c)) / 3 : BY_PLACE.lonelyFar;', to: 'const mean = Math.sqrt(a);' },
  { name: 'version not bumped (3)', from: 'export const LAYOUT_VERSION = 4;', to: 'export const LAYOUT_VERSION = 3;' },
  { name: 'least apart 440 at the rim (galaxy twice as wide)', from: 'apartMost: 150,', to: 'apartMost: 440,' },
  { name: 'Math.random in the out loners', from: 'const turn = random() * Math.PI * 2;\n          if (random() < 0.5) {', to: 'const turn = Math.random() * Math.PI * 2;\n          if (random() < 0.5) {' },
  { name: 'slow (waste 120 ms)', from: 'const radius = RADIUS[kind] * g;\n  return { kind, span: SPAN, systems: placed,', to: 'for (let w = 0, t = Date.now(); Date.now() - t < 120; w += 1);\n  const radius = RADIUS[kind] * g;\n  return { kind, span: SPAN, systems: placed,' },
];
function run(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, LAYOUT_SRC: src } });
}
const copy = path.join(dir, 'layout.ts');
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
  console.log(`${red ? 'caught' : 'MISSED'}: ${p.name}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad === 0 ? 'all planted faults caught' : `${bad} not caught`);
process.exit(bad === 0 ? 0 : 1);
