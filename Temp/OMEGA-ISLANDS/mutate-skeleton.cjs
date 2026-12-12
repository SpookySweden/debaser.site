// Plants bugs in a copy of skeleton.ts; Temp/check-omega-skeleton.cjs (SKEL_SRC) must go red on each. Unplanted: green first.
// Run: node Temp/OMEGA-STRUCTURE/mutate-skeleton.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 20 * 60_000).unref();
const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'skeleton.ts');
const CHECK = path.join(__dirname, '..', 'check-omega-skeleton.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skeleton-plant-'));
const PLANTS = [
  { name: 'the uncharted part as a straight wedge', from: 'const here = armAngle(arms, k, r, g);\n        const turn', to: 'const here = 1;\n        const turn' },
  { name: 'the cause read from what changes (the radius)', from: "uCause < word[0] ? 'storm' : uCause < word[1]", to: "(uCause + radius * 1e-4) % 1 < word[0] ? 'storm' : (uCause + radius * 1e-4) % 1 < word[1]" },
  { name: 'a branch for HOME', from: 'const part = uNone >= UNCHARTED.none[kind];', to: 'const part = seed === 1998 ? true : uNone >= UNCHARTED.none[kind];' },
  { name: 'the part may take the lead arm', from: '.filter((k) => k !== lead);\n    const arm = others', to: '.filter(() => true);\n    const arm = others' },
  { name: 'seats nearer than 300', from: 'apart: 300, hubLeast: 380, hubMost: 560', to: 'apart: 100, hubLeast: 120, hubMost: 200' },
  { name: 'a court seat inside the gulf', from: 'const c = Math.cos(a) * gulf;', to: 'const c = Math.cos(a) * gulf * 0.7;' },
  { name: 'every spiral has a part', from: 'none: { dwarf: 0.3, spiral: 0.15, giant: 0.2 }', to: 'none: { dwarf: 0.3, spiral: 0, giant: 0.2 }' },
  { name: 'the part too small (half the share)', from: 'share: [0.2, 0.36],', to: 'share: [0.08, 0.16],' },
  { name: 'dwarf causes dealt as a spiral', from: 'dwarf: [0.7, 0.7, 1] }', to: 'dwarf: [0.5, 0.8, 1] }' },
  { name: 'no cut-off run (a broken arm is joined whole)', from: 'const run = gap !== null && r >= gap.to ? 1 : 0;', to: 'const run = 0;' },
  { name: 'hidden anchors dealt first', from: 'anchors.sort((a, b) => Number(seats[a].hidden) - Number(seats[b].hidden) || a - b);', to: 'anchors.sort((a, b) => Number(seats[b].hidden) - Number(seats[a].hidden) || a - b); anchors.reverse(); anchors.reverse();' },
  { name: 'Math.random breaks determinism', from: 'const random = seeded((seed ^ 0x7a1e5c93) >>> 0);', to: 'const random = Math.random;' },
  { name: 'slow (waste 1 ms)', from: 'const g = radius / RADIUS[kind];', to: 'for (let w = 0, t = performance.now(); performance.now() - t < 1; w += 1);\n  const g = radius / RADIUS[kind];' },
];
const run = (src) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, SKEL_SRC: src } });
const copy = path.join(dir, 'skeleton.ts');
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
