// Plants bugs in a copy of starsky.ts; Temp/check-omega-starsky.cjs (STARSKY_SRC) must go red on each. Unplanted: green first.
// Run: node Temp/LIVING-FARSKY/mutate-starsky.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 20 * 60_000).unref();
const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'starsky.ts');
const CHECK = path.join(__dirname, '..', 'check-omega-starsky.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'starsky-plant-'));
const PLANTS = [
  { name: 'the governor ceiling ignored', from: 'const aim = sky.rank[n] > ceil ? 0 :', to: 'const aim = false ? 0 :' },
  { name: 'the governor ceiling cuts the wrong side', from: 'sky.rank[n] > ceil ? 0 :', to: 'sky.rank[n] < ceil ? 0 :' },
  { name: 'rank ignored (the even sky back)', from: 'rank[n] = random();', to: 'random(); rank[n] = 0.5;' },
  { name: 'stars snap (no cap on a star light)', from: 'sky.light[n] += d > FARSKY.ease ? FARSKY.ease : d < -FARSKY.ease ? -FARSKY.ease : d;', to: 'sky.light[n] = aim;' },
  { name: 'the table snaps (no ease)', from: 'sky.shownDepth[c] += dd * FARSKY.ease; easing = true; }', to: 'sky.shownDepth[c] = sky.depth[c]; easing = true; }' },
  { name: 'the table never re-made', from: '>= FARSKY.remake * radius', to: '>= 1e9' },
  { name: 'Math.random ranks', from: 'rank[n] = random();', to: 'rank[n] = Math.random(); random();' },
  { name: 'colour ignores the young share', from: 'FARSKY.tint * (0.5 - clamp01(young / FARSKY.young))', to: 'FARSKY.tint * 0' },
  { name: 'one step of line, not twelve', from: 'steps: 12,', to: 'steps: 1,' },
  { name: 'the stage share ignored', from: 'depth * FARSKY.gain * share', to: 'depth * FARSKY.gain' },
  { name: 'the outside never fades the light', from: 'const fade = 1 - smooth(FARSKY.outFrom, FARSKY.outTo, outside);', to: 'const fade = 1;' },
  { name: 'a small galaxy as full of stars as a big one', from: 'const scale = (radius / FARSKY.reference) ** FARSKY.small;', to: 'const scale = 1;' },
  { name: 'depth not bent (thin lines as bright)', from: 'curve: 1.4,', to: 'curve: 1,' },
  { name: 'a new field (the galaxy ages) never re-makes the table', from: '(changed || Math.hypot(', to: '(Math.hypot(' },
  { name: 'worked at rest', from: 'if (!made && !easing && !sky.moving && share === sky.share && ceil === sky.ceil && fade === sky.fade) return false;', to: '' },
  { name: 'the line stops at 0.5R (a short view of the galaxy)', from: 'reach: 2.5,', to: 'reach: 0.5,' },
  { name: 'gain 1.6 to 4 (a crowd everywhere)', from: 'gain: 1.6,', to: 'gain: 4,' },
];
function run(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, STARSKY_SRC: src } });
}
const copy = path.join(dir, 'starsky.ts');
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
