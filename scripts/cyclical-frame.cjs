#!/usr/bin/env node
/**
 * CYCLICAL OMEGA's frame, timed (SPEC-starfield-2.md, "Budget"): the engine's step and picture, what its thread runs each
 * frame, at a moment of each phase, 1366 x 768 on the 3-pixel grid (456 x 256 cells) by default. The SPEC's budget at
 * HIGH: median at most 4 ms, 95% within 6 ms, measured ALONE on SERVER (the house reference) and on the gaming PC,
 * labelled with the processor it ran on. Not a drive: no browser, no site; Node only.
 *
 *   node scripts/cyclical-frame.cjs [--detail high|medium|low] [--size 456x256] [--parallel off|2|3|4] [--spread spread|step]
 *
 * Push 4: --parallel times the panes side by side (SPEC: "Frame cost at PARALLEL 4 within the budget of PARALLEL OFF").
 *
 * It compiles the cyclical files into Temp/cyclical-out first (the same compile as Temp/check-cyclical.cjs).
 */
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'cyclical-out');
const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 && process.argv[at + 1] !== undefined ? process.argv[at + 1] : fallback;
};

// Its own time limit (docs/sessions.md, "The heavy-step turn", the card's line 9): it takes about 10 seconds alone, and never
// holds a machine past 5 minutes.
setTimeout(() => {
  console.error('cyclical-frame: stopped at its 5-minute limit');
  process.exit(3);
}, 5 * 60_000).unref();

const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
execFileSync(
  process.execPath,
  [TSC, '--strictNullChecks', 'app/lib/backdrops/cyclical/rails.ts', 'app/lib/backdrops/cyclical/cycle.ts', 'app/lib/backdrops/cyclical/sim.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/cyclical/readout.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'],
  { cwd: ROOT, stdio: 'inherit' },
);
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const S = require(path.join(OUT, 'cyclical', 'sim.js'));
const E = require(path.join(OUT, 'engine.js'));

const detail = arg('--detail', 'high');
if (!['high', 'medium', 'low'].includes(detail)) {
  console.error('cyclical-frame: --detail must be high, medium or low');
  process.exit(2);
}
const [w, h] = arg('--size', '456x256').split('x').map(Number);
if (!(w > 0 && h > 0)) {
  console.error('cyclical-frame: --size is cells across x cells down, like 456x256');
  process.exit(2);
}
const hex = (value) => E.pixelFromHex(value);
// Stand-in dyes: the cost doesn't depend on which colours they are.
const palette = { 'light-blue': hex('#8ecae6'), white: hex('#ffffff'), daffodil: hex('#ffe135'), tangerine: hex('#f28500'), salmon: hex('#fa8072'), 'deep-red': hex('#8b0000'), ash: hex('#9a9a9a'), 'moon-ink': hex('#c8d0e0') };
const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
const parallel = arg('--parallel', 'off');
const values = { minutes: 60, detail, cell: 3, parallel, spread: arg('--spread', 'spread') };
const pixels = new Uint32Array(w * h);
const base = C.CYCLE_EPOCH + 24 * 60 * 60_000;
const all = [];
console.log(`CYCLICAL OMEGA frame, ${w} x ${h} cells at ${detail.toUpperCase()}, PARALLEL ${parallel.toUpperCase()}, on ${require('node:os').cpus()[0].model.trim()}`);
// Push 3 adds the zoom (0.95), the next cycle showing through it (0.99), and the spread back out (0.01 and 0.05 are in it).
for (const f of [0.01, 0.05, 0.15, 0.33, 0.5, 0.7, 0.84, 0.88, 0.95, 0.99]) {
  const start = base + f * 60 * 60_000;
  S.CYCLICAL_CLOCK.now = () => start;
  const state = S.cyclicalEngine.init(env, values);
  const times = [];
  for (let k = 1; k <= 160; k += 1) {
    S.CYCLICAL_CLOCK.now = () => start + k * 33;
    const t0 = performance.now();
    S.cyclicalEngine.step(state, values, env);
    S.cyclicalEngine.render(state, values, pixels, palette, env);
    if (k > 20) times.push(performance.now() - t0);
  }
  all.push(...times);
  times.sort((a, b) => a - b);
  console.log(`  ${f.toFixed(2)} ${C.phaseAt(f).word.padEnd(32)} median ${times[times.length >> 1].toFixed(2)} ms, 95% ${times[Math.floor(times.length * 0.95)].toFixed(2)} ms`);
}
all.sort((a, b) => a - b);
console.log(`  WHOLE CYCLE: median ${all[all.length >> 1].toFixed(2)} ms, 95% ${all[Math.floor(all.length * 0.95)].toFixed(2)} ms (budget at HIGH: median 4, 95% 6, ALONE on SERVER)`);
