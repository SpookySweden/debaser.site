// The debris' check, shown red: each plant breaks one promise in a copy of debris.ts (the real file is never
// touched) and Temp/check-cyclical-debris.cjs, pointed at the copy with DEBRIS_SRC, must fail on it. Unplanted it must be
// green (run first). Run: node Temp/cyclical/mutate-debris.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'debris.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-debris.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'debris-plant-'));
const PLANT = path.join(dir, 'debris.ts');

const PLANTS = [
  { name: 'the remnant is lighter than it should be (mass lost)', from: 'const mRem = M - debris;', to: 'const mRem = M - debris * 1.1;' },
  { name: 'the remnant keeps the old velocity (momentum lost)', from: 'const rvx = vcm[0] - swx / M;', to: 'const rvx = vcm[0];' },
  { name: 'the remnant is not moved back to the centre of mass', from: 'const rx = cm[0] - sox / M;', to: 'const rx = cm[0];' },
  { name: 'fast crashes merge (never shed)', from: 'if (hole || !(ratio > threshold) || !(light.m > 0))', to: 'if (true)' },
  { name: 'slow crashes shed too (no threshold)', from: 'if (hole || !(ratio > threshold)', to: 'if (hole || false' },
  { name: 'the threshold is a fifth of what it says', from: 'export const DEBRIS_RATIO = 1.5;', to: 'export const DEBRIS_RATIO = 0.3;' },
  { name: 'a black hole sheds', from: 'if (hole || !(ratio > threshold)', to: 'if (!(ratio > threshold)' },
  { name: 'every fragment is flung out past escape', from: 'export const DEBRIS_OUT = 1.3;', to: 'export const DEBRIS_OUT = 6;' },
  { name: 'fragments get no sideways speed (they fall straight back or leave)', from: 'vc * (t[0] + beta * d[0])', to: 'vc * (0 * t[0] + beta * d[0])' },
  { name: 'the ring is random (not deterministic)', from: 'const th = (2 * Math.PI * k) / count;', to: 'const th = (2 * Math.PI * k) / count + Math.random();' },
  { name: 'the ring is inside the remnant (it re-merges at once)', from: 'export const DEBRIS_GAP = 2.5;', to: 'export const DEBRIS_GAP = 0.5;' },
  { name: 'three fragments, not twelve', from: 'export const DEBRIS_COUNT = 12;', to: 'export const DEBRIS_COUNT = 3;' },
  { name: 'each fragment is a little too light (mass lost)', from: 'const fm = debris / count;', to: 'const fm = debris / (count + 1);' },
  { name: 'shed writes into its input', from: 'const { a, b } = c;', to: 'const { a, b } = c; (a as { m: number }).m += 0;' },
  { name: 'the remnant keeps the merged volume as one body (volume not shared)', from: 'const rRem = Math.cbrt(rh ** 3 + rl ** 3 * (1 - q));', to: 'const rRem = Math.cbrt(rh ** 3 + rl ** 3);' },
  { name: 'applyShed adds fragments but does not shrink the survivor (mass made up)', from: 'setBody(w, e.id, {', to: 'void ({' },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, DEBRIS_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in debris.ts`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(PLANT, source.replace(p.from, p.to));
    const run = runCheck(PLANT);
    const why = /AssertionError[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${why.slice(0, 150)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-debris: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-debris: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
