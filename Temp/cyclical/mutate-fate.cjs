// The fate piece's check, shown red: each plant breaks one promise in a copy of fate.ts (the real file is never touched) and
// Temp/check-cyclical-fate.cjs, pointed at the copy with FATE_SRC, must fail on it. Unplanted it must be green (run first).
// Run: node Temp/cyclical/mutate-fate.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 12 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'fate.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-fate.cjs');
const source = fs.readFileSync(REAL, 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fate-plant-'));
const PLANT = path.join(dir, 'fate.ts');

const PLANTS = [
  { name: 'young/burning boundary belongs to the earlier stage', from: 'age < YOUNG_TO', to: 'age <= YOUNG_TO' },
  { name: 'burning/fading boundary belongs to the earlier stage', from: 'age < BURNING_TO', to: 'age <= BURNING_TO' },
  { name: 'fading/spent boundary belongs to the earlier stage', from: 'age < FADING_TO', to: 'age <= FADING_TO' },
  { name: 'the named shares out of order (YOUNG_TO past BURNING_TO)', from: 'export const YOUNG_TO = 0.25;', to: 'export const YOUNG_TO = 0.7;' },
  { name: 'swallowing starts one step late (> not >=)', from: 'swallow !== Infinity && at >= swallow;', to: 'swallow !== Infinity && at > swallow;' },
  { name: 'swallowing never wins over the burn stages', from: 'const taken = swallow !== Infinity && at >= swallow;', to: 'const taken = false;' },
  { name: 'never swallowed counts as swallowed at f = Infinity', from: 'swallow !== Infinity && at >= swallow;', to: 'at >= swallow;' },
  { name: 'a NaN f is read as the far end, not the start', from: 'const at = f !== f ? 0 : f;', to: 'const at = f !== f ? Infinity : f;' },
  { name: 'a NaN or zero tau is not caught', from: 'tau0 > 0 ? tau0 : TAU_LEAST', to: 'tau0' },
  { name: 'TAU_LEAST of zero (0 / 0)', from: 'export const TAU_LEAST = 1e-6;', to: 'export const TAU_LEAST = 0;' },
  { name: 'age is not clamped to 1', from: '(share < 1 ? share : 1)', to: 'share' },
  { name: 'age falls back after the burn ends (wraps)', from: '(share < 1 ? share : 1)', to: '(share % 2)' },
  { name: 'age keeps rising after the swallowing', from: 'const end = taken ? swallow : at;', to: 'const end = at;' },
  { name: 'a never-lit dot reads as lit at f = Infinity', from: 'const lit = ignite !== Infinity && end >= ignite;', to: 'const lit = end >= ignite;' },
  { name: 'unlit is skipped (an unlit dot is young)', from: "  else if (!lit) out.stage = 'unlit';\n", to: '' },
  { name: 'the words are not upper case', from: 'const stage = place.stage.toUpperCase();', to: 'const stage = place.stage;' },
  { name: 'the stage word is not first in the words', from: '`${stage} · ${yearsOf(place.years)} IN`', to: '`${yearsOf(place.years)} · ${stage}`' },
  { name: 'the words have no cap on the years (too long)', from: 'Math.min(YEARS_MOST, years)', to: 'years' },
  { name: 'the years are not scaled to the cycle', from: 'out.years = since * YEARS_PER_CYCLE;', to: 'out.years = since;' },
  { name: 'stageInto changes the fate it is given', from: 'return placeOf(out, fate.ignite, fate.tau, fate.swallow, f);', to: 'fate.tau = fate.tau * 1;\n  return placeOf(out, fate.ignite, fate.tau, fate.swallow, f);' },
  { name: 'fateAt reads the wrong column for tau', from: 'out[TAU_AT] = columns.tau[i];', to: 'out[TAU_AT] = columns.swallow[i];' },
  { name: 'fateAt allocates an object per call', from: '  out[IGNITE_AT] = columns.ignite[i];', to: '  (out as unknown as { tmp: unknown }).tmp = { i };\n  out[IGNITE_AT] = columns.ignite[i];' },
  { name: 'fate.ts calls into rails at run time (not portable)', from: "import type { Cycle } from './rails';", to: "import type { Cycle } from './rails';\nimport { IGNITE } from './rails';\nexport const LEAK = IGNITE.from;" },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, FATE_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').filter((l) => l.trim()).slice(-1)[0] ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in fate.ts`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(PLANT, source.replace(p.from, p.to));
    const run = runCheck(PLANT);
    const why = /(?:AssertionError|Error)[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${why.slice(0, 150)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-fate: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-fate: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
