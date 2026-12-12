// Plants bugs in a copy of wisps.ts; Temp/check-omega-wisps.cjs (WISPS_SRC) must go red on each. Unplanted: green first.
// Run: node Temp/LIVING-SKY/mutate-wisps.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 20 * 60_000).unref();
const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'wisps.ts');
const CHECK = path.join(__dirname, '..', 'check-omega-wisps.cjs');
const source = fs.readFileSync(REAL, 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wisps-plant-'));
const PLANTS = [
  { name: 'the edge fade off (pops at the wrap)', from: 'const edge = 1 - smooth(WISPS.edgeFrom, 1, Math.max(ex, ey, ez));', to: 'const edge = 1;' },
  { name: 'the near fade off (a wall at the camera)', from: 'return edge * smooth(WISPS.nearTo * wisp.size, WISPS.nearFrom * wisp.size, d);', to: 'return edge;' },
  { name: 'the push off (no lane)', from: 'stirPush: 0.4,', to: 'stirPush: 0,' },
  { name: 'no spring (the lane never closes)', from: 'stirHome: 12,', to: 'stirHome: 1e12,' },
  { name: 'the field ignored (wisps everywhere)', from: 'clamp01((gasAt(wisp.x, wisp.y, wisp.z) - WISPS.floor) * WISPS.gain) - w.rank[i]', to: '0.9 - w.rank[i]' },
  { name: 'the cap off', from: 'spent + c <= WISPS.mostSamples', to: 'true' },
  { name: 'the most ignored (and the governor)', from: 'const allowed = lit < room && spent', to: 'const allowed = spent' },
  { name: 'motion off ignored', from: 'const moving = motion && step > 0;', to: 'const moving = step > 0;' },
  { name: 'the drift not clamped', from: 'if (v > WISPS.drift) {', to: 'if (v > 1e9) {' },
  { name: 'the drift too weak to see', from: 'const scale = WISPS.drift / Math.max(1e-6, speeds[Math.floor(speeds.length * 0.9)]);', to: 'const scale = 0.01;' },
  { name: 'a flow with sinks (not a curl)', from: 'out[0] = dAz_dy - dAy_dz;', to: 'out[0] = dAz_dy + dAy_dz;' },
  { name: 'the box ten times too wide (no wisp near)', from: 'box: 1400,', to: 'box: 14000,' },
  { name: 'a wisp snaps in (no fade in)', from: 'Math.min(goal, w.presence[i] + pace)', to: 'goal' },
  { name: 'a shed wisp snaps out', from: 'Math.max(goal, w.presence[i] - down)', to: 'goal' },
  { name: 'wisps twice as bright', from: 'light: 0.3,', to: 'light: 0.6,' },
  { name: 'places read without their blur (an arm holds two)', from: 'return (x, y, z) => Math.max(gasAt(x, y, z), gasAt(x + b, y, z), gasAt(x - b, y, z), gasAt(x, y, z + b), gasAt(x, y, z - b));', to: 'return (x, y, z) => gasAt(x, y, z);' },
  { name: 'ranks dealt by luck, not in strata', from: 'rank[i] = (i + random()) / n;', to: 'rank[i] = random();' },
  { name: 'Math.random in the places', from: 'const random = seeded((seed ^ 0x57150b3d) >>> 0);', to: 'const random = Math.random;' },
  { name: 'a shell does not brighten', from: 'shellBoost: 2.2,', to: 'shellBoost: 1,' },
  { name: 'a shell does not carry', from: 'shellPush: 40,', to: 'shellPush: 0,' },
  { name: 'a shell carries inward', from: 'w.push[i * 3 + k] = OUTWARD[k] * carried;', to: 'w.push[i * 3 + k] = -OUTWARD[k] * carried;' },
  { name: 'a shell everywhere (no triangle)', from: 'const on = 1 - Math.abs(d - s.radius) / (s.thick / 2);', to: 'const on = 1;' },
];
const run = (src) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, WISPS_SRC: src } });
const copy = path.join(dir, 'wisps.ts');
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
