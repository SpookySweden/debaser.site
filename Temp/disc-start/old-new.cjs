/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * The record's start, old against new on ONE computer: new, old, new again, each on a site built afresh. The files named are laid as they
 * were at OLD and put back whatever happens.
 *   node Temp/disc-start/old-new.cjs <OLD commit>
 */
const { spawnSync, execFileSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const ROOT = join(__dirname, '..', '..');
const FILES = ['app/components/disc/DiscPlaying.tsx', 'app/lib/disc/engine.ts', 'app/lib/disc/vinyl.ts', 'app/m/disc/disc.css'];
const now = FILES.map((file) => readFileSync(join(ROOT, file)));
const before = FILES.map((file) => execFileSync('git', ['show', `${process.argv[2]}:${file}`], { cwd: ROOT, maxBuffer: 1 << 26 }));
const lay = (set) => FILES.forEach((file, i) => writeFileSync(join(ROOT, file), set[i]));
let wrong = 0;
try {
  for (const [name, set] of [['NEW', now], ['OLD', before], ['NEW again', now]]) {
    lay(set);
    const run = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'scripts/time-disc-default.cjs', '--built'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TIME_ROUNDS: '15', TIME_LINES: 'plain' } });
    const said = `${run.stdout}${run.stderr}`.split('\n');
    if (run.status !== 0) { wrong += 1; console.log(said.slice(-20).join('\n')); }
    said.filter((line) => line.includes('usable')).forEach((line) => console.log(name.padEnd(10), line));
  }
} finally {
  lay(now);
}
process.exit(wrong);
