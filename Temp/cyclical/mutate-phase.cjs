// The phase layer's check, shown red: each plant breaks one promise in a copy of phase-layer.ts (the real file is never
// touched) and Temp/check-cyclical-phase.cjs, pointed at the copy with PHASE_SRC, must fail on it. Unplanted it must be
// green (run first). Run: node Temp/cyclical/mutate-phase.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'phase-layer.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-phase.cjs');
const source = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'phase-plant-'));
const PLANT = path.join(dir, 'phase-layer.ts');

const PLANTS = [
  { name: 'home follows the cycle by default', from: 'if (at.home === true && !follows) return neutral(own);', to: 'if (at.home === true && false) return neutral(own);' },
  { name: 'homeFollows does nothing (home stays neutral)', from: 'const follows = opts?.homeFollows === true;', to: 'const follows = false;' },
  { name: 'home is neutral in values but gets an age', from: 'age: undefined, stepped: true });', to: 'age: 0, stepped: true });' },
  { name: 'home at POINT B is not stepped', from: 'age: undefined, stepped: true });', to: 'age: undefined, stepped: false });' },
  { name: 'holes fall in the ash instead of rising', from: 'h + (RANGES.holes.max - h) * SPENT_HOLES * fall', to: 'h - h * SPENT_HOLES * fall' },
  { name: 'no ash (spent keeps the reader’s own suns and glow)', from: 'const ash = r.min + (o - r.min) * (swallowed ? END[key] : ASH[key]);', to: 'const ash = o;' },
  { name: 'no youth lift (young only the reader’s own)', from: 'const lift = swallowed ? 0 : Math.max(0, 1 - q / LIFT_TO);', to: 'const lift = 0;' },
  { name: 'glow is not lifted in youth', from: 'LIFT: Readonly<Record<\'systems\' | \'glow\' | \'stars\' | \'galaxy\' | \'nebulae\', number>> = { systems: 1, glow: 1,', to: 'LIFT: Readonly<Record<\'systems\' | \'glow\' | \'stars\' | \'galaxy\' | \'nebulae\', number>> = { systems: 1, glow: 0,' },
  { name: 'swallowed is no further along than spent (holes not at the top)', from: 'values[KEY_HOLES] = swallowed ? RANGES.holes.max :', to: 'values[KEY_HOLES] = false ? RANGES.holes.max :' },
  { name: 'young dimmer than the reader’s own (the lift caps below it)', from: 'const up = Math.max(o, r.min + (r.max - r.min) * LIFT[key]);', to: 'const up = r.min + (r.max - r.min) * LIFT[key] * 0.5;' },
  { name: 'fading is not in SKY colours', from: "if (at.stage === 'fading' || at.stage === 'spent' || swallowed) values[KEY_COLOURS] = 'sky';", to: "if (at.stage === 'spent' || swallowed) values[KEY_COLOURS] = 'sky';" },
  { name: 'far stars grow in the ash', from: 'ASH: Readonly<Record<\'systems\' | \'glow\' | \'stars\' | \'galaxy\' | \'nebulae\', number>> = { systems: 0.25, glow: 0.15, stars: 0.3,', to: 'ASH: Readonly<Record<\'systems\' | \'glow\' | \'stars\' | \'galaxy\' | \'nebulae\', number>> = { systems: 0.25, glow: 0.15, stars: 1.5,' },
  { name: 'FAR STARS range not def.ts’s', from: 'stars: { min: 0, max: 1200, step: 20, dflt: 360 },', to: 'stars: { min: 0, max: 1000, step: 20, dflt: 360 },' },
  { name: 'a stage age outside its band is not held to the band', from: 'const a = age === undefined ? lo : Math.min(hi, Math.max(lo, age));', to: 'const a = age === undefined ? lo : age;' },
  { name: 'POINT B is still stepped', from: 'stepped: at.pointB !== true };', to: 'stepped: true };' },
  { name: 'values are not snapped to the knob step', from: 'const snapped = r.min + Math.round((x - r.min) / r.step) * r.step;', to: 'const snapped = x;' },
  // Both clamps (the reader's own, and the value laid) out: each alone backs the other up.
  { name: 'values can leave the knob range (no clamp)', from: "  return Math.min(r.max, Math.max(r.min, x));\n}\n\n/** `x` held to the knob's step and range. */\nfunction laid(key: Knob, x: number): number {\n  const r = ALL_RANGES[key];\n  const snapped = r.min + Math.round((x - r.min) / r.step) * r.step;\n  return Math.min(r.max, Math.max(r.min, snapped));", to: "  return x;\n}\n\nfunction laid(key: Knob, x: number): number {\n  const r = ALL_RANGES[key];\n  const snapped = r.min + Math.round((x - r.min) / r.step) * r.step;\n  return snapped;" },
  { name: 'own is written (holes written back into the reader’s values)', from: 'const values: Record<string, unknown> = { ...base };', to: 'const values: Record<string, unknown> = base;' },
  { name: 'age is not clamped to 1', from: 'return typeof age === \'number\' && Number.isFinite(age) ? clamp01(age) : undefined;', to: 'return typeof age === \'number\' && Number.isFinite(age) ? Math.max(0, age) : undefined;' },
  { name: 'a NaN age becomes 0 instead of undefined', from: 'return typeof age === \'number\' && Number.isFinite(age) ? clamp01(age) : undefined;', to: 'return typeof age === \'number\' && Number.isFinite(age) ? clamp01(age) : 0;' },
  { name: 'swallowed passes its own age, not 1', from: "  if (stage === 'swallowed') return 1;\n  if (stage === 'unlit')", to: "  if (stage === 'unlit')" },
  { name: 'unlit is treated as the brightest (the old behaviour: own values)', from: "if (at.stage === 'unlit') {", to: 'if (false) {' },
  { name: 'unlit gets grown holes', from: 'values[KEY_HOLES] = RANGES.holes.min;', to: 'values[KEY_HOLES] = RANGES.holes.max / 2;' },
  { name: 'unlit keeps more than the minimum of suns', from: 'values[KEY_SYSTEMS] = RANGES.systems.min;\n    values[KEY_GLOW]', to: 'values[KEY_SYSTEMS] = RANGES.systems.dflt;\n    values[KEY_GLOW]' },
  { name: 'unlit has some glow', from: 'values[KEY_GLOW] = RANGES.glow.min;\n    for', to: 'values[KEY_GLOW] = RANGES.glow.step;\n    for' },
  { name: 'unlit gets an age', from: "if (stage === 'unlit') return undefined;", to: "if (stage === 'unlit') return 0;" },
  { name: 'unlit is never stepped', from: 'return { values, age, stepped: at.pointB !== true };\n  }', to: 'return { values, age, stepped: false };\n  }' },
  { name: 'AGE_DWARFS drifts from ageStars', from: 'export const AGE_DWARFS = 0.5;', to: 'export const AGE_DWARFS = 0.4;' },
  { name: 'AGE_HOLES drifts from ageStars', from: 'export const AGE_HOLES = 1.5;', to: 'export const AGE_HOLES = 2;' },
  { name: 'weights: dwarf share ignores age', from: 'const dwarf = Math.round(count * a * AGE_DWARFS);', to: 'const dwarf = Math.round(count * AGE_DWARFS);' },
  { name: 'weights: hot + dwarf is not n', from: 'return { hot: count - dwarf, dwarf, holeGrowth };', to: 'return { hot: count, dwarf, holeGrowth };' },
  { name: 'weights: a swallowed galaxy keeps its suns', from: "if (stage === 'swallowed') return { hot: 0, dwarf: 0, holeGrowth };", to: "if (stage === 'swallowed') return { hot: count, dwarf: 0, holeGrowth };" },
  { name: 'an unknown stage throws', from: "if (at === null || typeof at !== 'object' || !isStage(at.stage)) return neutral(own);", to: "if (at === null || typeof at !== 'object') return neutral(own);\n  if (!isStage(at.stage)) throw new Error('unknown stage');" },
  { name: 'an unknown stage is not neutral (treated as burning)', from: "if (at === null || typeof at !== 'object' || !isStage(at.stage)) return neutral(own);", to: "if (at === null || typeof at !== 'object') return neutral(own);\n  if (!isStage(at.stage)) at = { ...at, stage: 'burning' };" },
  { name: 'a null `at` throws', from: "if (at === null || typeof at !== 'object' || !isStage(at.stage)) return neutral(own);", to: "if (!isStage(at.stage)) return neutral(own);" },
  { name: 'neutral hands back the reader’s own object (no copy)', from: 'values: { ...(own ?? {}) }, age: undefined', to: 'values: own, age: undefined' },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, PHASE_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in phase-layer.ts`);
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
console.log(bad === 0 ? `mutate-phase: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-phase: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
