// Plants for GL8a THE FOLD (fold.ts): one bug each is put into a copy of app/lib/backdrops/cyclical/fold.ts and Temp/check-cyclical-fold.cjs
// must go RED on it (and green on the real file first). Run: node Temp/cyclical/mutate-fold.cjs [--only name]
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const REAL = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'fold.ts');
const CHECK = path.join(ROOT, 'Temp', 'check-cyclical-fold.cjs');
const OUT = path.join(ROOT, 'Temp', 'fold');
const src = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const PLANTS = [
  // claim 1, the join
  ['join-from-rest (the start speed zero)', [['      st[at + 3] = (3 * SH[0] - 4 * SA[0] + SB[0]) / (2 * e);\n      st[at + 4] = (3 * SH[1] - 4 * SA[1] + SB[1]) / (2 * e);\n      st[at + 5] = (3 * SH[2] - 4 * SA[2] + SB[2]) / (2 * e);', '      st[at + 3] = 0;\n      st[at + 4] = 0;\n      st[at + 5] = 0;', 1]]],
  ['join-without-the-drawn-turning (the angle starts at rest)', [['  const va = (x0 * vz - z0 * vx) / (r0 * r0);', '  const va = 0;', 1]]],
  ['start-light-dropped (the light starts at 1)', [['      st[at + 7] = SH[3];', '      st[at + 7] = 1;', 1]]],
  // claim 3, the swing
  ['swing-off (a plain slide)', [['const distanceAt = (r0: number, r1: number, v: number, tau: number, s: number): number => r0 + (r1 - r0) * ease(s) + v * tau * swingShape(s / tau);', 'const distanceAt = (r0: number, r1: number, v: number, tau: number, s: number): number => r0 + (r1 - r0) * ease(s);', 1]]],
  ['swing-time-unbounded (no bound on the dip)', [['  if (v >= 0) return 1;\n  const floor', '  return 1;\n  const floor', 1]]],
  ['swing-floor-weakened (a tenth, not a half)', [['  swingFloor: 0.5,', '  swingFloor: 0.1,', 1]]],
  // claim 5, determinism
  ['homes-re-dealt-each-read', [['    const c = u01(seed, 0x53, rank, disc);', '    const c = u01(seed, 0x53, rank, disc, (globalThis.__reads = (globalThis.__reads | 0) + 1));', 1]]],
  // claims 4 and 6, KEPT and the arms
  ['kept-ignored', [['const want = Math.round(Math.min(pair.kept, FOLD.keptMax) * n);', 'const want = Math.round(0.5 * n);', 1]]],
  ['all-grains-kept', [['const want = Math.round(Math.min(pair.kept, FOLD.keptMax) * n);', 'const want = n;', 1]]],
  // T2, the winding's sweep
  ['sweep-without-the-minimum-turn', [['    if (S * turn < least) S = turn * least;', '', 1]]],
  // claim 2, the homes, shells, stream, light
  ['shells-flat-not-caps', [["    shape: 'cap' as 'cap' | 'flat',", "    shape: 'flat' as 'cap' | 'flat',", 1]]],
  ['stream-never-falls-back', [['    const s2 = clamp01((f - 1) / Math.max(1e-9, rem.fEnd - 1));', '    const s2 = 0;', 1]]],
  ['light-not-eased-to-one', [['  LIGHT = light0 + (1 - light0) * ease(s);', '  LIGHT = light0;', 1]]],
  ['shells-do-not-breathe', [['    const k = 1 + FOLD.shell.breath * bump;', '    const k = 1;', 1]]],
  // a tearing is refused
  ['tearing-not-refused', [["  if (visitor.radius === 0) throw new FoldError(", "  if (false) throw new FoldError(", 1]]],
];
const run = (file) => spawnSync(process.execPath, [CHECK], { env: { ...process.env, FOLD_SRC: file }, encoding: 'utf8' });
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
fs.mkdirSync(OUT, { recursive: true });
const base = run(REAL);
if (base.status !== 0) { console.log('REAL fold.ts is RED:\n' + (base.stderr + base.stdout).split('\n').slice(0, 10).join('\n')); process.exit(2); }
console.log('real fold.ts: green');
let bad = 0;
for (const [name, edits] of PLANTS) {
  if (only && only !== name) continue;
  let text = src;
  for (const [from, to, count] of edits) {
    const n = text.split(from).length - 1;
    if (n !== count) { console.log(`PLANT ${name}: expected ${count} of "${from.slice(0, 50)}", found ${n}`); bad += 1; text = null; break; }
    text = text.split(from).join(to);
  }
  if (text === null) continue;
  const file = path.join(OUT, `plant-${name.replace(/[^a-z0-9]+/gi, '-')}.ts`);
  fs.writeFileSync(file, text);
  const r = run(file);
  const why = (r.stderr.match(/(?:AssertionError[^:]*|Error): (.*)/) || [])[1] || (r.status === 0 ? '' : r.stderr.split('\n')[0]);
  if (r.status === 0) { console.log(`PLANT ${name}: STILL GREEN (not caught)`); bad += 1; } else console.log(`PLANT ${name}: red - ${why.slice(0, 150)}`);
}
console.log(bad ? `${bad} plant(s) not red` : `all ${only ? 1 : PLANTS.length} plants red`);
process.exit(bad ? 1 : 0);
