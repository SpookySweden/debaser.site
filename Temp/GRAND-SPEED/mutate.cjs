/**
 * Plants for Temp/check-starfieldplus-grand-speed.cjs: each breaks one promise of the speed pass in a copy of grand.ts (the real file is
 * never touched) and the check, pointed at the copy (GRAND_SRC), must fail on it. Unplanted it must be green (run first).
 *   node Temp/GRAND-SPEED/mutate.cjs [--only <n>]
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 14 * 60_000).unref();

const ROOT = path.join(__dirname, '..', '..');
const SRC = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus', 'grand.ts');
const CHECK = path.join(ROOT, 'Temp', 'check-starfieldplus-grand-speed.cjs');
const source = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');
const zero = (...slots) => ({ from: slots.map((n) => ({ tk: `  tk[${n}] = view.` })), slots });

// [name, from, to]: `from` (a text, once in the file) is replaced by `to`.
const KEY = (n, what) => [`  tk[${n}] = ${what};`, `  tk[${n}] = 0;`];
const PLANTS = [
  ['reuse never looks at the view (the lines of sight are kept whatever moved)', ...[[
    '  tk[1] = view.Ef;\n  tk[2] = view.Er;\n  tk[3] = view.Eu;\n  tk[4] = view.Nf;\n  tk[5] = view.Nr;\n  tk[6] = view.Nu;\n  tk[7] = view.Pf;\n  tk[8] = view.Pr;\n  tk[9] = view.Pu;\n  tk[10] = view.Qf;\n  tk[11] = view.Qr;\n  tk[12] = view.Qu;\n  tk[13] = view.Pe;\n  tk[14] = view.Qe;\n  tk[15] = view.tip;\n  tk[16] = view.side;',
    '  tk[1] = 0;\n  tk[2] = 0;\n  tk[3] = 0;\n  tk[4] = 0;\n  tk[5] = 0;\n  tk[6] = 0;\n  tk[7] = 0;\n  tk[8] = 0;\n  tk[9] = 0;\n  tk[10] = 0;\n  tk[11] = 0;\n  tk[12] = 0;\n  tk[13] = 0;\n  tk[14] = 0;\n  tk[15] = 0;\n  tk[16] = 0;']]],
  ['reuse looks at where the hole is on the screen but not at the disc\'s plane (a camera and hole turned together)', ...[[
    '  tk[4] = view.Nf;\n  tk[5] = view.Nr;\n  tk[6] = view.Nu;\n  tk[7] = view.Pf;\n  tk[8] = view.Pr;\n  tk[9] = view.Pu;\n  tk[10] = view.Qf;\n  tk[11] = view.Qr;\n  tk[12] = view.Qu;\n  tk[13] = view.Pe;\n  tk[14] = view.Qe;\n  tk[15] = view.tip;\n  tk[16] = view.side;',
    '  tk[4] = 0;\n  tk[5] = 0;\n  tk[6] = 0;\n  tk[7] = 0;\n  tk[8] = 0;\n  tk[9] = 0;\n  tk[10] = 0;\n  tk[11] = 0;\n  tk[12] = 0;\n  tk[13] = 0;\n  tk[14] = 0;\n  tk[15] = 0;\n  tk[16] = 0;']]],
  ['reuse ignores that the paths were laid again (how far off the hole is)', ...[KEY(17, 'epoch')]],
  // DROPPED, equivalent: `tape[o] === dx && tape[o + 1] === dy` is a belt-and-braces guard; with the same key the lines are asked in the same order, so it is always true.
  ['never reuses (the lines of sight are always worked out)', ...[['tapeSame = still && tapeN > 0;', 'tapeSame = false;']]],
  ['the sky is kept whatever the camera did', ...[[
    '  key[3] = camera.fx;\n  key[4] = camera.fy;\n  key[5] = camera.fz;\n  key[6] = camera.rx;\n  key[7] = camera.ry;\n  key[8] = camera.rz;\n  key[9] = camera.ux;\n  key[10] = camera.uy;\n  key[11] = camera.uz;',
    '  key[3] = 0;\n  key[4] = 0;\n  key[5] = 0;\n  key[6] = 0;\n  key[7] = 0;\n  key[8] = 0;\n  key[9] = 0;\n  key[10] = 0;\n  key[11] = 0;']]],
  ['the sky is kept whichever way the hole lies', ...[['  key[12] = ex;\n  key[13] = ey;\n  key[14] = ez;', '  key[12] = 0;\n  key[13] = 0;\n  key[14] = 0;']]],
  // DROPPED, equivalent: sky `key[15] = epoch` is covered by `key[17] = grand.edge` (the paths are laid again only when `far` moves, and `edge` is a function of `far`).
  ['the sky is kept whatever share it was worked out at', ...[['  key[16] = thin ? 1 : 0;', '  key[16] = 0;']]],
  ['a spare picture of nodes is made every frame', ...[['  if (nodes.length < spare + NODE * 9) nodes = new Float32Array(spare + NODE * 9);', '  nodes = new Float32Array(spare + NODE * 9);']]],
  ['the sky is made anew every frame', ...[['  if (skyX.length < size + 10) {', '  if (skyX.length < size + 10 || size > 0) {']]],
  ['share 1 draws as coarse', ...[['const coarse = (look.share ?? 1) < CARE.coarse;', 'const coarse = (look.share ?? 1) < 2;']]],
  ['the corner of a block takes its neighbour\'s line of sight', ...[['exactly(x, y, coarse && x === bx && y === by ? a : -1)', 'exactly(x, y, coarse && x === bx && y === by ? b : -1)']]],
  ['the lines of sight are kept from the first sight of a view (not the second)', ...[['  tapeKeep = still;', '  tapeKeep = true;']]],
  // DROPPED, equivalent: the coarse flag `tk[18]` in the tape key is a second lock beside the guard `tape[o] === dx && tape[o + 1] === dy`: a coarse tape never matches a share-1 lay's lines past the first, and removing either alone changes nothing a picture shows.
  ['tiles of the sky shared out whatever the middle says', ...[['cm * cm > TILE_COS * mm * cc', 'true']]],
  ['four-wide matter at every coarse share', ...[['const wide = coarse && (look.share ?? 1) < CARE.coarser;', 'const wide = coarse;']]],
  ['the dark is filled where it is not (a held-back picture fills them all)', ...[['if (!held) pixels.fill(black, y * w + bx, y * w + xEnd + 1);', 'if (true) pixels.fill(black, y * w + bx, y * w + xEnd + 1);']]],
];

const only = process.argv.includes('--only') ? Number(process.argv[process.argv.indexOf('--only') + 1]) : null;
const run = (env) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grand-speed-plant-'));
let missed = 0;
const base = run({});
console.log(base.status === 0 ? `unplanted: green (${(base.stdout.match(/GRAND SPEED: .*/) ?? [''])[0]})` : `UNPLANTED IS RED:\n${base.stderr.slice(0, 1200)}`);
if (base.status !== 0) process.exit(2);
PLANTS.forEach(([name, pair], n) => {
  const [from, to] = pair;
  if (only !== null && only !== n) return;
  if (source.split(from).length !== 2) {
    missed += 1;
    console.log(`DOES NOT FIT: ${name}`);
    return;
  }
  const copy = path.join(dir, `${n}-grand.ts`);
  fs.writeFileSync(copy, source.replace(from, () => to));
  const r = run({ GRAND_SRC: copy });
  const why = (String(r.stderr).split('\n').find((line) => line.startsWith('FAIL:') && !line.includes('not held')) ?? '').slice(0, 150);
  // Caught only by a proof failing: a check that did not run at all has caught nothing.
  if (r.status === 1 && why) console.log(`caught: ${name} — ${why}`);
  else {
    missed += 1;
    console.log(`MISSED: ${name} (exit ${r.status}) ${String(r.stderr).slice(0, 300)}`);
  }
});
fs.rmSync(dir, { recursive: true, force: true });
console.log(`${PLANTS.length - missed}/${PLANTS.length} plants caught`);
process.exit(missed > 0 ? 1 : 0);
