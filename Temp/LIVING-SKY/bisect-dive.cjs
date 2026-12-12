// Scratch: at which commit check-cyclical-dive's "STARFIELDPLUS's pinned DRIFT, dot for dot through OMEGA" went red. For each commit,
// app/lib/backdrops is laid from git, the check run through run-checks (which compiles first); the tree is put back at the end.
// Run (on a committed tree): node Temp/LIVING-SKY/bisect-dive.cjs <commit> [<commit> ...]
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const git = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
if (git('status', '--porcelain', '--', 'app').stdout.trim() !== '') {
  console.error('bisect-dive: app/ has uncommitted changes; commit first');
  process.exit(2);
}
try {
  for (const at of process.argv.slice(2)) {
    const laid = git('checkout', at, '--', 'app/lib/backdrops');
    if (laid.status !== 0) {
      console.log(at, 'could not lay:', laid.stderr.trim());
      continue;
    }
    const run = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'run-checks.cjs'), '--only', 'check-cyclical-dive'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
    const text = (run.stdout || '') + (run.stderr || '');
    const why = text.split('\n').filter((l) => /AssertionError|FAIL|Error:/.test(l)).slice(0, 2).join(' | ');
    console.log(at, run.status === 0 ? 'green' : `RED ${why.slice(0, 400)}`);
  }
} finally {
  git('checkout', 'HEAD', '--', 'app/lib/backdrops');
  git('clean', '-fdq', '--', 'app/lib/backdrops');
  console.log('put back:', git('status', '--porcelain', '--', 'app').stdout.trim() || 'clean');
}
