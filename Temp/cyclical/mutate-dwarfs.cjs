/**
 * Temp/check-dwarfs.cjs shown red: on the first version of the dwarfs (5f5d7f71, from git), and on one plant of each fault. One process:
 * only the planted file is turned to JS again. Run: node Temp/cyclical/mutate-dwarfs.cjs [name ...] (none: all)
 */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { loadLib, run } = require('../check-dwarfs.cjs');

const ROOT = path.join(__dirname, '..', '..');
const DIR = 'app/lib/backdrops';
const DWARFS = 'cyclical/dwarfs.ts';
const SIM = 'cyclical/sim.ts';
const text = (file) => fs.readFileSync(path.join(ROOT, DIR, file), 'utf8').replace(/\r\n/g, '\n');
const old = (file) => execFileSync('git', ['show', `5f5d7f71:${DIR}/${file}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
const plant = (file, from, to) => {
  const was = text(file);
  if (was.split(from).length !== 2) throw new Error(`the plant's line is not there once: ${from}`);
  return { [file]: was.replace(from, () => to) };
};

/** Each: what is planted, the files, the claims that must turn red. */
const PLANTS = {
  first: ['the first version, 5f5d7f71', () => ({ [DWARFS]: old(DWARFS), [SIM]: old(SIM) }), ['blue', 'rest', 'x10', 'x100', 'watch', 'glide']],
  faint: ['a lit dwarf goes a quarter of the way to blue-white', () => plant(DWARFS, 'toward: 0.9', 'toward: 0.25'), ['blue']],
  bright: ['a burning dwarf rests as bright as its colour', () => plant(DWARFS, 'rest: 160', 'rest: 255'), ['blue']],
  dark: ['a burning dwarf rests dark', () => plant(DWARFS, 'rest: 160', 'rest: 45'), ['field']],
  spentlit: ['a spent dwarf sparkles', () => plant(DWARFS, 'spentBelow: 0.25', 'spentBelow: -1'), ['spent']],
  uncapped: ['a dwarf going out loses its cap (a step up in one frame)', () => plant(DWARFS, 'return shade(base, 1 -', 'return shade(ink, 1 -'), ['x100']],
  blink: ['no swell', () => plant(DWARFS, 'swellMs: 1500', 'swellMs: 1'), ['swell']],
  lights: ['one that has just lit is there at a stroke', () => plant(DWARFS, ' * smooth((1 - potential) / DWARFS.comesOn)', ''), ['swell']],
  chance: ['lit by chance', () => plant(DWARFS, 'function luckOf(seed: number, slot: number): number {', 'function luckOf(seed: number, slot: number): number {\n  if (slot !== Infinity) return Math.random();'), ['swell', 'same']],
  fast: ['held still only above x100', () => plant(SIM, 'speedNow(clock, real) > 1 ||', 'speedNow(clock, real) > 100 ||'), ['x10', 'x100', 'watch']],
  glide: ['not held still in the glide', () => plant(SIM, ' || gliding(clock, real);\n}', ';\n}'), ['glide']],
  motion: ['not held still under reduced motion', () => plant(SIM, 'SPARKLE.calm = env.still === true || ', 'SPARKLE.calm = '), ['still']],
  stir: ['stirring reaches the chance', () => plant(SIM, 'Math.min(1, Math.sqrt(rails.friction[i] * BURN_FULL)), stirred, SPARKLE', 'Math.min(1, Math.sqrt(burn * BURN_FULL)), stirred, SPARKLE'), ['stir']],
  others: ['some that are no dwarfs change with them', () => plant(SIM, '  if (dwarfs !== null && dwarfs.is[i] !== 0) lit = dwarfInk(', '  if (dwarfs !== null && dwarfs.is[i] === 0 && i % 5 === 0) lit = (lit & 0xff00ffff) >>> 0;\n  if (dwarfs !== null && dwarfs.is[i] !== 0) lit = dwarfInk('), ['others']],
  spiral: ['spirals are dwarfs too', () => plant(DWARFS, 'if (places.kind[patch] !== 0) continue;', 'if (places.kind[patch] === 2) continue;'), ['who']],
};

const asked = process.argv.slice(2);
let wrong = 0;
for (const [name, [what, files, want]] of Object.entries(PLANTS)) {
  if (asked.length > 0 && !asked.includes(name)) continue;
  const { failed } = run(loadLib(files()));
  const missed = want.filter((claim) => failed[claim] === undefined);
  wrong += missed.length;
  console.log(`${missed.length === 0 ? 'RED as it must be' : `NOT CAUGHT (${missed})`}: ${what}`);
  for (const [claim, words] of Object.entries(failed)) console.log(`    ${claim}: ${words}`);
}
console.log(wrong === 0 ? 'mutate-dwarfs: every plant turned its claims red' : `mutate-dwarfs: ${wrong} claims missed a plant`);
process.exitCode = wrong === 0 ? 0 : 1;
