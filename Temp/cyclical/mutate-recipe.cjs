// The galaxy recipe's check, shown red: each plant breaks one promise in a copy of recipe.ts (the real file is never
// touched) and Temp/check-cyclical-recipe.cjs, pointed at the copy with RECIPE_SRC, must fail on it. Unplanted it must be
// green (run first). Run: node Temp/cyclical/mutate-recipe.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'recipe.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-recipe.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'recipe-plant-'));
const PLANT = path.join(dir, 'recipe.ts');

const SEED = 'const seed = fmix((low(dot.i) + mix(rest, low(dot.cycle))) >>> 0);';
const PLANTS = [
  { name: 'Math.random in the systems jitter', from: '(unit(seed, 1) - 0.5)', to: '(Math.random() - 0.5)' },
  { name: 'the clock in the holes jitter', from: '(unit(seed, 2) - 0.5)', to: '(Date.now() % 7 / 7 - 0.5)' },
  { name: 'the seed ignores the cycle', from: 'mix(rest, low(dot.cycle))', to: 'mix(rest, 0)' },
  { name: 'the seed ignores the high bits of i', from: 'mix(mix(mix(0x2545f491, high(dot.i))', to: 'mix(mix(mix(0x2545f491, 0)' },
  { name: 'the seed ignores the high bits of the cycle', from: 'high(dot.cycle)), low(opts.salt', to: '0), low(opts.salt' },
  { name: 'the seed ignores salt', from: 'low(opts.salt ?? 0)', to: '0' },
  { name: 'seeds only 20 bits wide (collisions)', from: SEED, to: 'const seed = fmix((low(dot.i) + mix(rest, low(dot.cycle))) >>> 0) & 0xfffff;' },
  { name: 'seeds with the low 8 bits stuck at zero', from: SEED, to: 'const seed = (fmix((low(dot.i) + mix(rest, low(dot.cycle))) >>> 0) & 0xffffff00) >>> 0;' },
  { name: 'seeds that follow i (no mixing)', from: SEED, to: 'const seed = (low(dot.i) + low(dot.cycle)) >>> 0;' },
  { name: 'the seed depends on mass', from: SEED, to: 'const seed = fmix((low(dot.i) + mix(rest, low(dot.cycle)) + Math.round(dot.mass * 1000)) >>> 0);' },
  { name: 'heavier dots get fewer systems', from: 'Math.log(m / MASS_LO)', to: 'Math.log(MASS_HI / m)' },
  { name: 'mass ignored', from: 'const t = m > MASS_LO ?', to: 'const t = false ?' },
  { name: 'systems go above 320', from: 'const most = Math.min(SYSTEMS_CAP,', to: 'const most = Math.min(SYSTEMS_CAP + 40,' },
  { name: 'the systems clamp is gone (jitter can leave the span)', from: 'Math.min(most, Math.max(fewest, Math.round(fewest + span * clamp01(t + (unit(seed, 1) - 0.5) * 0.1))))', to: 'Math.round(fewest + span * (t + (unit(seed, 1) - 0.5) * 0.1))' },
  { name: 'holes go above 24', from: 'export const MOST_HOLES_HERE = 24;', to: 'export const MOST_HOLES_HERE = 30;' },
  { name: 'holes never rise with mass', from: '0.1 + 0.8 * t', to: '0.5' },
  { name: 'later phases give younger galaxies', from: 'clamp01(p * 0.9 + 0.05', to: 'clamp01(0.95 - p * 0.9' },
  { name: 'phase ignored', from: 'clamp01(p * 0.9 + 0.05', to: 'clamp01(0.5' },
  { name: 'age not young at phase 0 (a floor of 0.3)', from: 'clamp01(p * 0.9 + 0.05', to: 'clamp01(0.3 + p * 0.6' },
  { name: 'NaN and light mass give a giant galaxy', from: '/ Math.log(MASS_HI / MASS_LO)) : 0;', to: '/ Math.log(MASS_HI / MASS_LO)) : 1;' },
  { name: 'the input is written to', from: '  const m = dot.mass;', to: '  (dot as Dot).phase = 0.5;\n  const m = dot.mass;' },
  { name: 'fewest ignored', from: '? (opts.fewest as number) : FEWEST_SYSTEMS', to: '? FEWEST_SYSTEMS : FEWEST_SYSTEMS' },
  { name: 'the default fewest is not 24', from: 'export const FEWEST_SYSTEMS = 24;', to: 'export const FEWEST_SYSTEMS = 40;' },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, RECIPE_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).trim().split('\n').pop()}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in recipe.ts`);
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
console.log(bad === 0 ? `mutate-recipe: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-recipe: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
