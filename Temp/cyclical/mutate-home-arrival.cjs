// Plants for check-cyclical-home-arrival (LIFE-LAYER.md §15.4's, and three more): each a copy of home-arrival.ts with one
// fault, run through the check with `--src`; every one must turn it red. Prints CAUGHT or MISSED per plant; exits 1 on a miss.
//   node Temp/cyclical/mutate-home-arrival.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'home-arrival.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-home-arrival.cjs');
const OUT = path.join(__dirname, 'home-arrival-plants');
const text = fs.readFileSync(REAL, 'utf8');

const PLANTS = [
  ['a description line with a made-up number', "${Math.round(suns).toLocaleString('en-US')} SUNS CHARTED", '300 SUNS CHARTED'],
  ['a breathing world that never greens', 'return habitability(w, at) >= HABIT.line;', 'return true;'],
  ['the label on a solid backing', 'backing: 0.5', 'backing: 1'],
  ['the name moved to another world after a re-deal', "return { state: 'redealt', home: null,", "return { state: 'redealt', home: { ...saved, layout },"],
  ['the label under the planet', 'sy - r - LABEL.gap - boxH', 'sy + r + LABEL.gap'],
  ['PREVIEW shown at the live moment', 'export const AT_NOW = 0.0005;', 'export const AT_NOW = -1;'],
  ['a name past 24 letters', 'export const NAME_MOST = 24;', 'export const NAME_MOST = 40;'],
  // Card 1b-2's.
  ['breathing under reduced motion', '  if (reduced) return null;\n', ''],
  ['the breath drawn solid', 'pixels[y * w + x] = mix(pixels[y * w + x], ink, light);', 'pixels[y * w + x] = ink;'],
  ['the breath drawn as a filled disc', 'const r = at.r + BREATH_RING.out;', 'const r = at.r - 3;'],
  ['the orbit drawn whole', 'for (let n = 0; n < cells.length; n += 2) {', 'for (let n = 0; n < cells.length; n += 1) {'],
  ['a sun lit before the first suns', 'const lit = LIFE_YEARS.protoFrom + seededShare', 'const lit = seededShare'],
  ['every world breathing (any air, any kind)', 'living: LIVING[p.kind] ?? 0,', 'living: 1,'],
  // THE DRIFT's (section 9).
  ['the drift at once, not left alone', 'after: 30 * 60,', 'after: 0,'],
  ['the drift turning to the system visited', 'if (k !== visiting) return k;', 'return k;'],
  ['the drift putting the system in front of the sun', 'Math.atan2(to.x - sun.x, to.z - sun.z)', 'Math.atan2(sun.x - to.x, sun.z - to.z)'],
  ['the drift the long way round', 'const gap = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));', 'const gap = want - yaw;'],
  ['the drift flung (no pace)', 'Math.min(pace, Math.abs(gap) * DRIFT.settle)', 'Math.abs(gap) * DRIFT.settle * 60'],
  ['the drift never stopping', 'Math.abs(gap) < DRIFT.hold * DEGREE ? 0 :', 'false ? 0 :'],
  ['the drift in all at once', 'return self + (toward - self) * k * k * (3 - 2 * k);', 'return k > 0 ? toward : self;'],
];

fs.mkdirSync(OUT, { recursive: true });
let missed = 0;
PLANTS.forEach(([what, from, to], k) => {
  if (!text.includes(from)) {
    console.log(`STALE ${what}: "${from}" is not in home-arrival.ts`);
    missed += 1;
    return;
  }
  const file = path.join(OUT, `plant-${k}.ts`);
  fs.writeFileSync(file, text.replace(from, to));
  const run = spawnSync(process.execPath, [CHECK, '--src', file], { encoding: 'utf8' });
  const red = run.status !== 0;
  if (!red) missed += 1;
  console.log(`${red ? 'CAUGHT' : 'MISSED'} ${what}${red ? `: ${(run.stdout.split('\n').find((l) => l.startsWith('FAIL')) ?? run.stderr.split('\n')[0]).slice(0, 140)}` : ''}`);
});
fs.rmSync(OUT, { recursive: true, force: true });
console.log(missed === 0 ? `all ${PLANTS.length} plants caught` : `${missed} of ${PLANTS.length} missed`);
process.exit(missed === 0 ? 0 : 1);
