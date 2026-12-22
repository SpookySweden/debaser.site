/*
 * One call: THE FOOT HIDES' drive in Luke's setup (--luke), first on the edge component as it went live in 553efd15 (must fail
 * at "the whole site fullscreen"), then on the fixed one (must pass), then once more at the plain 1366 x 900.
 *   node Temp/run-mock-drive.cjs Temp/quick/drive-foot-hide-red-green.cjs
 */
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const { join } = require('node:path');
const ROOT = join(__dirname, '..', '..');
const FILE = join(ROOT, 'app/components/dock/FootHideEdge.tsx');
const rest = process.argv.slice(2);
const run = (extra) => spawnSync(process.execPath, [join(ROOT, 'scripts/drive-foot-hide.cjs'), ...rest, ...extra], { cwd: ROOT, encoding: 'utf8' });
const fixed = fs.readFileSync(FILE, 'utf8');
let code = 0;
try {
  fs.writeFileSync(FILE, execFileSync('git', ['show', '553efd15:app/components/dock/FootHideEdge.tsx'], { cwd: ROOT, encoding: 'utf8' }));
  const red = run(['--luke']);
  const out = red.stdout + red.stderr;
  console.log('--- RED (553efd15):\n' + out.split('\n').filter((l) => /ok  |^\d\.|FAILED|Assertion|whole site/.test(l)).join('\n'));
  if (red.status === 0 || !/the whole site fullscreen/.test(out)) { console.log('RED RUN DID NOT FAIL WHERE EXPECTED'); code = 1; }
} finally {
  fs.writeFileSync(FILE, fixed);
}
for (const extra of [['--luke'], []]) {
  const green = run(extra);
  console.log(`--- GREEN ${extra.join(' ') || '1366 x 900'}:\n` + (green.stdout + green.stderr).split('\n').filter((l) => /ok  |^\d\.|FAILED|Assertion|FOOT HIDE|!==/.test(l)).join('\n'));
  if (green.status !== 0) code = 1;
}
process.exit(code);
