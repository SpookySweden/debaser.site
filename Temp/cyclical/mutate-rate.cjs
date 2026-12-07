// The time rate's check, shown red: each plant breaks one promise in a copy of rate-ladder.ts (the real file is never touched)
// and Temp/check-cyclical-rate.cjs, pointed at the copy with RATE_SRC, must fail on it. Unplanted it must be green (run first).
// Run: node Temp/cyclical/mutate-rate.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'rate-ladder.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-rate.cjs');
const source = fs.readFileSync(REAL, 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rate-plant-'));
// The plant sits where the real file sits, so its import of ../shared/time-scale resolves the same way in the check's shim.
const PLANT = path.join(dir, 'rate-ladder.ts');

const PLANTS = [
  { name: 'the fallback rate is 0 (a bad rate freezes an engine)', from: 'export const FALLBACK_RATE = 1;', to: 'export const FALLBACK_RATE = 0;' },
  { name: 'a rate of 0 is accepted as it is', from: 'Number.isFinite(rate) && rate > 0 ? rate', to: 'Number.isFinite(rate) && rate >= 0 ? rate' },
  { name: 'the blend is linear, not geometric (jumps through the hand-over)', from: 'shown = Math.exp(lc + t * (Math.log(galaxy) - lc));', to: 'shown = cosmos + t * (galaxy - cosmos);' },
  { name: 'a smoothstep ease: steeper in the middle than the stated step bound', from: 'shown = Math.exp(lc + t * (', to: 'shown = Math.exp(lc + t * t * (3 - 2 * t) * (' },
  { name: "'out' runs the same way as 'in' (not symmetric, jumps at the turn)", from: "return rung === 'in' ? f : 1 - f;", to: 'return f;' },
  { name: "'in' and 'out' swapped", from: "return rung === 'in' ? f : 1 - f;", to: "return rung === 'in' ? 1 - f : f;" },
  { name: 'fade wraps round instead of being held (1 becomes 0)', from: 'Math.min(1, Math.max(0, fade))', to: '((fade % 1) + 1) % 1' },
  { name: 'a NaN fade is not caught', from: "const f = typeof fade === 'number' && !Number.isNaN(fade) ?", to: 'const f = true ?' },
  { name: "at 'galaxy' the view is still all cosmos", from: "if (rung === 'galaxy') return 1;", to: "if (rung === 'galaxy') return 0;" },
  { name: "at 'cosmos' the shown rate is the galaxy's", from: 'if (t <= 0) shown = cosmos;', to: 'if (t <= 0) shown = galaxy;' },
  { name: 'the end is not taken exactly (the blend is left to rounding)', from: 'if (t <= 0) shown = cosmos;\n  else if (t >= 1) shown = galaxy;\n  else {', to: '{' },
  { name: 'the cosmos engine is frozen once the view is all galaxy', from: 'return { cosmos, galaxy, shown };', to: 'return { cosmos: t >= 1 ? 0 : cosmos, galaxy, shown };' },
  { name: 'the galaxy engine is frozen at the start of the hand-over', from: 'return { cosmos, galaxy, shown };', to: 'return { cosmos, galaxy: t <= 0 ? 0 : galaxy, shown };' },
  { name: 'the words are not scaleWords (lower-cased)', from: 'return scaleWords(shown);', to: 'return scaleWords(shown).toLowerCase();' },
  { name: 'an unknown rung is the galaxy, not the cosmos', from: "if (rung !== 'in' && rung !== 'out') return 0;", to: "if (rung !== 'in' && rung !== 'out') return 1;" },
  { name: 'the input is written to', from: 'const cosmos = sane(at?.cosmosRate);', to: 'if (at) at.fade = 0;\n  const cosmos = sane(at?.cosmosRate);' },
  { name: 'the module reaches for another import', from: "import { scaleWords } from '../shared/time-scale';", to: "import { scaleWords } from '../shared/time-scale';\nimport { readFileSync } from 'node:fs';\nvoid readFileSync;" },
];

function runCheck(src) {
  return spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, RATE_SRC: src } });
}

let bad = 0;
try {
  const base = runCheck(REAL);
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => l.trim()) ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    if (!source.includes(p.from)) {
      console.log(`MISSING ${p.name}: text not in rate-ladder.ts`);
      bad += 1;
      continue;
    }
    let text = source.replace(p.from, p.to);
    fs.writeFileSync(PLANT, text);
    const run = runCheck(PLANT);
    const why = /(?:AssertionError[^:]*|Error): ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${why.slice(0, 150)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-rate: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-rate: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
