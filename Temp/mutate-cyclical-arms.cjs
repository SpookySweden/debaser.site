// Plants bugs in a copy of layout.ts; Temp/check-cyclical-arms.cjs (LAYOUT_SRC) must go red on each. Unplanted: green first.
// Run: node Temp/mutate-cyclical-arms.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 15 * 60_000).unref();
const REAL = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical', 'layout.ts');
const CHECK = path.join(__dirname, 'check-cyclical-arms.cjs');
const source = fs.readFileSync(REAL, 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arms-plant-'));
const PLANTS = [
  { name: "the bar's arms left at the middle", from: 'const from = a.bar > 0 ? a.bar * RADIUS.spiral * g : 400 * g;', to: 'const from = 400 * g;' },
  { name: 'armAngle not used by the arm and loner suns', from: 'const a = armAngle(arms, k, r, g) + off + normal() * wobble;', to: 'const a = (k * Math.PI * 2) / arms.arms + Math.log(r / (400 * g)) * 1.0 + off + normal() * wobble;' },
  { name: 'knots all small (largest 5)', from: 'smallest: 2, largest: 25,', to: 'smallest: 2, largest: 5,' },
  { name: "knots' scatter 700", from: 'tail: 1.1, big: 15, apart: 450, scatter: 70,', to: 'tail: 1.1, big: 15, apart: 450, scatter: 700,' },
  { name: 'no spines (20% on them)', from: 'spine: 0.45, cluster: 0.35,', to: 'spine: 0.2, cluster: 0.6,' },
  { name: 'spine 3,000 wide, off the arm', from: 'width: 330, taper', to: 'width: 3000, taper' },
  { name: 'spine as narrow as before (190)', from: 'width: 330, taper', to: 'width: 190, taper' },
  { name: 'arms all equal in brightness and length', from: 'bright: k === lead ? 1 : 0.5 + 0.3 * random(), reach: k === lead ? 1 : 0.72 + 0.18 * random()', to: 'bright: 1, reach: 1' },
  { name: 'no spurs', from: 'const nSpurs = 2 + Math.floor(random() * 4);', to: 'const nSpurs = 0;' },
  { name: 'spurs not steeper than their arm', from: 'pitch: each[arm].pitch + 12 + random() * 16', to: 'pitch: each[arm].pitch' },
  { name: 'no arm wanders', from: 'wander: k === wanderer ? 0.28 : 0.04', to: 'wander: 0.04' },
  { name: 'all arms one pitch', from: 'const own = k === lead ? pitch : Math.max(11,', to: 'const own = pitch; const unusedOwn = Math.max(11,' },
  { name: 'spur suns on the arm, not the spur', from: 'const a = spurAngle(arms, s, r, g) + (normal() * 90', to: 'const a = armAngle(arms, s.arm, r, g) + (normal() * 90' },
  { name: 'spine thick outward (suns thin the wrong way)', from: 'thin: 1.2,', to: 'thin: 0.4,' },
  { name: 'arms never broken', from: 'return b ? { from, to: from +', to: 'return false ? { from, to: from +' },
  { name: 'armAngle not used by the spine', from: 'const a = armAngle(arms, k, r, g) + off / r;', to: 'const a = (k * Math.PI * 2) / arms.arms + Math.log(r / (400 * g)) * 1.0 + off / r;' },
  { name: 'a dwarf a round blob', from: 'const t = 1 - 2 * random() ** 2.6;', to: 'const t = 0.2 * (random() * 2 - 1);' },
  { name: 'a dwarf even end to end (not lopsided)', from: 'const t = 1 - 2 * random() ** 2.6;', to: 'const t = random() * 2 - 1;' },
  { name: 'a dwarf with no knots', from: "const smearKnots = kind === 'dwarf' ? 1 + (random() < 0.5 ? 1 : 0) : 0;", to: 'const smearKnots = 0;' },
  { name: 'every spiral two arms', from: 'const base = which < 0.6 ? { arms: 2, bar: 0 } : which < 0.75 ? { arms: 3, bar: 0 } : { arms: 2, bar: BAR.length };', to: 'const base = { arms: 2, bar: 0 };' },
  { name: 'no bar ever', from: ': { arms: 2, bar: BAR.length };', to: ': { arms: 2, bar: 0 };' },
  { name: 'pitch 30 to 40', from: 'const pitch = 14 + random() * 10;', to: 'const pitch = 30 + random() * 10;' },
  { name: 'least apart 100', from: 'export const MIN_APART = 140;', to: 'export const MIN_APART = 100;' },
  { name: 'gulf ignored', from: 'if (Math.hypot(p.x, p.y, p.z) >= gulf && clear(p, need)) {', to: 'if (clear(p, need)) {' },
  { name: 'giant balls off', from: 'export const BALLS = { share: 0.4,', to: 'export const BALLS = { share: 0,' },
  { name: 'giant balls 90%', from: 'export const BALLS = { share: 0.4,', to: 'export const BALLS = { share: 0.9,' },
  { name: 'Math.random breaks determinism', from: 'const random = seeded((seed ^ 0x51ed270b) >>> 0);', to: 'const random = Math.random;' },
  { name: 'input mutated', from: 'for (let i = 0; i < slots.length; i += 1) placed[i] =', to: 'for (let i = 0; i < slots.length; i += 1) (input[i] as StarSystem).x += 0.001;\n  for (let i = 0; i < slots.length; i += 1) placed[i] =' },
];
const run = (src) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, LAYOUT_SRC: src } });
const copy = path.join(dir, 'layout.ts');
fs.writeFileSync(copy, source);
const first = run(copy);
if (first.status !== 0) {
  console.log('UNPLANTED IS RED:\n' + first.stdout + first.stderr);
  process.exit(1);
}
let missed = 0;
for (const plant of PLANTS) {
  if (!source.includes(plant.from)) { console.log(`PLANT NOT FOUND: ${plant.name}`); missed += 1; continue; }
  fs.writeFileSync(copy, source.replace(plant.from, plant.to));
  const out = run(copy);
  if (out.status === 0) { console.log(`MISSED: ${plant.name}`); missed += 1; } else console.log(`caught: ${plant.name}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(missed === 0 ? 'all planted faults caught' : `${missed} not caught`);
process.exit(missed === 0 ? 0 : 1);
