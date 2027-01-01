/*
 * THE DISC's first screen, old against new on ONE computer (scripts/time-disc-default.cjs says what is timed):
 *
 *   node "<lane>/heavy-step.cjs" <GROUP> --alone -- node scripts/time-disc-old-new.cjs <OLD commit> <file> [<file>...]
 *
 * Builds and times the tree as it is, then with the named files as they were at OLD, then as it is once more (new against
 * new: how far two runs of the same code stand apart here). The files are put back whatever happens.
 */
const { spawnSync, execFileSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const ROOT = join(__dirname, '..');
const [old, ...files] = process.argv.slice(2);
if (!/^[0-9a-f]{7,40}$/.test(old ?? '') || files.length === 0) {
  console.error('time-disc-old-new: say the old commit and the files it differs in');
  process.exit(2);
}
const now = new Map(files.map((file) => [file, readFileSync(join(ROOT, file))]));
const before = new Map(files.map((file) => [file, execFileSync('git', ['show', `${old}:${file}`], { cwd: ROOT, maxBuffer: 1 << 26 })]));
const lay = (set) => { for (const [file, words] of set) writeFileSync(join(ROOT, file), words); };

let bad = 0;
try {
  for (const [name, set] of [['NEW', now], [`OLD (${old})`, before], ['NEW again', now]]) {
    lay(set);
    console.log(`\n=================== ${name}`);
    const run = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'scripts/time-disc-default.cjs', '--built'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
    const said = `${run.stdout ?? ''}${run.stderr ?? ''}`.split('\n');
    console.log(said.filter((line) => /^(plain|4g|FAIL)|time-disc-default/.test(line)).join('\n'));
    if (run.status !== 0) {
      bad += 1;
      console.log(said.slice(-25).join('\n'));
    }
  }
} finally {
  lay(now);
}
process.exit(bad === 0 ? 0 : 1);
