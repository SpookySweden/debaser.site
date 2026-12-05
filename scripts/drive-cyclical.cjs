#!/usr/bin/env node
/**
 * CYCLICAL OMEGA's drive (SPEC-starfield-2.md). Push 1, the rails: no browser yet. It says where the one shared universe
 * is right now on the real clock (Luke: "Real clock, same for all (Recommended)"): which cycle, which phase (his words),
 * the meters, and its black holes. Push 2 adds the browser drive of the picture.
 *
 *   node scripts/drive-cyclical.cjs [--at <ISO time>] [--minutes <cycle length, 10 to 180>] [--detail high|medium|low]
 *
 * The frame's cost is timed by `scripts/cyclical-frame.cjs` (not a drive: a speed reading the PC may take).
 *
 * It compiles the cyclical files into Temp/cyclical-out first (the same compile as Temp/check-cyclical.cjs). Light: one
 * cycle is made, well under a second.
 */
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'cyclical-out');
const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 && process.argv[at + 1] !== undefined ? process.argv[at + 1] : fallback;
};

const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
execFileSync(
  process.execPath,
  [TSC, '--strictNullChecks', 'app/lib/backdrops/cyclical/rails.ts', 'app/lib/backdrops/cyclical/cycle.ts', 'app/lib/backdrops/cyclical/sim.ts', 'app/lib/backdrops/cyclical/def.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'],
  { cwd: ROOT, stdio: 'inherit' },
);
const R = require(path.join(OUT, 'cyclical', 'rails.js'));
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));

const when = arg('--at', null);
const now = when === null ? Date.now() : Date.parse(when);
if (!Number.isFinite(now)) {
  console.error(`drive-cyclical: --at ${when} is not a time`);
  process.exit(2);
}
const minutes = Number(arg('--minutes', C.CYCLE_MINUTES.default));
const detail = arg('--detail', 'high');
if (!['high', 'medium', 'low'].includes(detail)) {
  console.error(`drive-cyclical: --detail must be high, medium or low`);
  process.exit(2);
}

const { n, f } = C.cycleAt(now, minutes);
const phase = C.phaseAt(f);
const started = performance.now();
const cycle = R.makeCycle(0, n, { detail });
const built = performance.now() - started;
const state = R.stateAt(cycle, f);
const inside = state.matterIn.reduce((a, b) => a + b, 0);
const gooInside = state.gooIn.reduce((a, b) => a + b, 0);
const born = Array.from(state.holeMass).filter((m) => m > 0).length;
const bar = (v) => `${'#'.repeat(Math.round(v * 20)).padEnd(20, '.')} ${(v * 100).toFixed(0)}%`;

console.log(`CYCLICAL OMEGA · CYCLE ${n} · ${phase.word}`);
console.log(`  ${new Date(now).toISOString()}, ${(f * 100).toFixed(1)}% through a ${Math.max(C.CYCLE_MINUTES.least, Math.min(C.CYCLE_MINUTES.most, minutes))}-minute cycle`);
console.log(`  ENTROPY   ${bar(state.entropy)}`);
console.log(`  POTENTIAL ${bar(state.potentialLeft)}`);
console.log(`  FRICTION  ${bar(state.frictionNow)}`);
console.log(`  black holes: ${born} of ${cycle.holes.length} born (${cycle.holes.filter((h) => h.inherited).length} carried from earlier cycles)`);
console.log(`  inside them: ${inside} of ${cycle.matter.n} matter, ${gooInside} of ${cycle.goo.n} goo (the goo at POINT B: '${cycle.gooAtPointB}')`);
console.log(`  constants: gravity ${cycle.constants.gravity.toFixed(3)}, burn ${cycle.constants.burn.toFixed(3)}; made in ${built.toFixed(0)} ms at ${detail.toUpperCase()}`);
