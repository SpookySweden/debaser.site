// Plants bugs in a copy of layout.ts; Temp/check-cyclical-layout.cjs (LAYOUT_SRC) must go red on each. Unplanted: green first.
// Run: node Temp/OMEGA-ISLANDS/mutate-layout.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();
const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'layout.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-layout.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'layout-plant-'));
const PLANTS = [
  { name: 'min apart 100', from: 'export const MIN_APART = 140;', to: 'export const MIN_APART = 100;' },
  { name: 'gulf ignored for systems', from: 'if (Math.hypot(p.x, p.y, p.z) >= gulf && clear(p, need)) {', to: 'if (clear(p, need)) {' },
  { name: 'gulf too small (3r)', from: 'Math.max(6 * r, 240)', to: 'Math.max(3 * r, 100)' },
  { name: 'court off the ring (1.1x)', from: 'const c = Math.cos(a) * gulf;\n      const s = Math.sin(a) * gulf;', to: 'const c = Math.cos(a) * gulf * 1.1;\n      const s = Math.sin(a) * gulf * 1.1;' },
  { name: 'five court systems', from: 'export const COURT = 6;', to: 'export const COURT = 5;' },
  { name: 'court never placed', from: 'if (hasHeart && count >= COURT) {', to: 'if (false) {' },
  { name: 'input mutated', from: 'for (let i = 0; i < slots.length; i += 1) placed[i] =', to: 'for (let i = 0; i < slots.length; i += 1) (input[i] as StarSystem).x += 0.001;\n  for (let i = 0; i < slots.length; i += 1) placed[i] =' },
  { name: 'systems not copied (input written)', from: 'placed[i] = { ...input[i], x: slots[i].x, y: slots[i].y, z: slots[i].z };', to: 'placed[i] = Object.assign(input[i] as StarSystem, { x: slots[i].x, y: slots[i].y, z: slots[i].z });' },
  { name: 'Math.random breaks determinism', from: 'const random = seeded((seed ^ 0x51ed270b) >>> 0);', to: 'const random = Math.random;' },
  { name: 'seed ignored', from: 'seeded((seed ^ 0x51ed270b) >>> 0)', to: 'seeded(5)' },
  { name: 'counts wrong (spiral 200)', from: 'spiral: 224, giant: 320 };', to: 'spiral: 200, giant: 320 };' },
  { name: 'dwarf gets a heart', from: "const hasHeart = kind !== 'dwarf';", to: 'const hasHeart = true;' },
  { name: 'heart not in the holes', from: 'if (heart !== null) holes.push(heart);', to: '' },
  { name: 'heart last', from: 'const radius = RADIUS[kind] * g;', to: 'if (heart !== null) { holes.splice(0, 1); holes.push(heart); }\n  const radius = RADIUS[kind] * g;' },
  { name: 'small holes inside systems (clear 10)', from: 'export const HOLE_CLEAR = 240;', to: 'export const HOLE_CLEAR = 10;' },
  { name: 'span 4', from: 'export const SPAN = 8;', to: 'export const SPAN = 4;' },
  { name: 'order shuffled (names)', from: 'placed[i] = { ...input[i],', to: 'placed[i] = { ...input[(i * 7) % input.length],' },
  { name: 'slow (waste 20 ms)', from: 'const radius = RADIUS[kind] * g;', to: 'for (let w = 0, t = Date.now(); Date.now() - t < 20; w += 1);\n  const radius = RADIUS[kind] * g;' },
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
  console.log(`${red ? 'red  ' : 'GREEN'} ${p.name}${red ? '' : '   <-- NOT CAUGHT'}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad === 0 ? `all ${PLANTS.length} plants red` : `${bad} problems`);
process.exit(bad === 0 ? 0 : 1);
