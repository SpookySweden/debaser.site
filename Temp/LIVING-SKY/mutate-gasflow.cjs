// Plants bugs in a copy of gasflow.ts; Temp/check-omega-gasflow.cjs (GASFLOW_SRC) must go red on each. Unplanted: green first.
// Run: node Temp/LIVING-SKY/mutate-gasflow.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 20 * 60_000).unref();
const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'gasflow.ts');
const CHECK = path.join(__dirname, '..', 'check-omega-gasflow.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gasflow-plant-'));
const PLANTS = [
  { name: "the weights not a triangle (flat halves: the snap every turn)", from: "out.weightA = 1 - Math.abs(1 - 2 * a);\n  out.weightB = 1 - Math.abs(1 - 2 * b);", to: "out.weightA = 0.5;\n  out.weightB = 0.5;" },
  { name: "one phase only (the snap every turn)", from: "out.weightA = 1 - Math.abs(1 - 2 * a);\n  out.weightB = 1 - Math.abs(1 - 2 * b);", to: "out.weightA = 1;\n  out.weightB = 0;" },
  { name: "the second read a quarter turn on, not half", from: "const b = (a + 0.5) % 1;", to: "const b = (a + 0.25) % 1;" },
  { name: "the sample's own number ignored (one phase for all)", from: "key * GASFLOW.keySpread", to: "0 * key" },
  { name: "the sample's own number too wide (grain)", from: "  keySpread: 0.5,", to: "  keySpread: 4," },
  { name: "speed 0", from: "  speed: 0.02,", to: "  speed: 0," },
  { name: "against the arm (shift reversed)", from: "out.shiftA = a * GASFLOW.turn * GASFLOW.speed * size;\n  out.shiftB = b * GASFLOW.turn * GASFLOW.speed * size;", to: "out.shiftA = -a * GASFLOW.turn * GASFLOW.speed * size;\n  out.shiftB = -b * GASFLOW.turn * GASFLOW.speed * size;" },
  { name: "a turn of 4 s (ten times as fast)", from: "  turn: 40,", to: "  turn: 4," },
  { name: "motion off still flows", from: "if (!moving) {\n    out.shiftA = 0;", to: "if (false) {\n    out.shiftA = 0;" },
  { name: "the wake never ageing", from: "for (let i = 0; i < w.n; i += 1) w.age[i] += dt;", to: "for (let i = 0; i < w.n; i += 1) w.age[i] += 0;" },
  { name: "the wake hollow not shrinking", from: "const r = radius * (1 - w.age[i] / GASFLOW.life);", to: "const r = radius;" },
  { name: "the wake keeps 1 place", from: "  kept: 6,", to: "  kept: 1," },
  { name: "the wake lasts 60 s", from: "  life: 6,", to: "  life: 60," },
  { name: "a place kept every 5 s", from: "  every: 1,", to: "  every: 5," },
  { name: "motion off keeps the wake", from: "if (!moving) {\n    w.n = 0;", to: "if (false) {\n    w.n = 0;" },
  { name: "the wake the least of the hollows, not the union", from: "if (c > clear) clear = c;", to: "if (clear === 0 || c < clear) clear = c;" },
  { name: "the lane's edge hard (a straight ramp, not a smoothstep)", from: "const c = t * t * (3 - 2 * t);", to: "const c = t;" },
  { name: "the lane's edge a cliff (clear to the rim)", from: "const c = t * t * (3 - 2 * t);", to: "const c = 1;" },
  { name: "the soft edge over all the hollow (no clear middle)", from: "  full: 0.75,", to: "  full: 0," },
  { name: "Math.random in the key", from: "const a = (((time / GASFLOW.turn + key * GASFLOW.keySpread) % 1) + 1) % 1;", to: "const a = (((time / GASFLOW.turn + key * GASFLOW.keySpread + 0.01 * Math.random()) % 1) + 1) % 1;" },
];
function run(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, GASFLOW_SRC: src } });
}
const copy = path.join(dir, 'gasflow.ts');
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
  fs.writeFileSync(copy, source.replace(p.from, () => p.to));
  const red = run(copy).status !== 0;
  if (!red) bad += 1;
  console.log(`${red ? 'caught' : 'MISSED'}: ${p.name}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad === 0 ? 'all planted faults caught' : `${bad} not caught`);
process.exit(bad === 0 ? 0 : 1);
