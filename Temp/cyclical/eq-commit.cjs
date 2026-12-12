// Commits the + key fix with its proofs, then merges origin/main (coordinator-1211's order: merge, not rebase).
const { execFileSync } = require('child_process');
const git = (...a) => console.log(execFileSync('git', a, { encoding: 'utf8' }).trim());
git('add', 'app/lib/backdrops/cyclical/sim.ts', 'app/lib/backdrops/cyclical/dive.ts', 'Temp/check-cyclical-dive.cjs');
git('add', '-f', 'Temp/cyclical/eq-repro.cjs', 'Temp/cyclical/eq-fix-run.cjs', 'Temp/cyclical/eq-fix.log', 'Temp/cyclical/eq-plant.log', 'Temp/cyclical/handover-1212d.cjs', 'Temp/cyclical/eq-commit.cjs', 'Temp/cyclical/eq-commit.txt');
git('commit', '-q', '-F', 'Temp/cyclical/eq-commit.txt');
git('fetch', '-q', 'origin');
git('merge', '--no-edit', 'origin/main');
git('log', '--oneline', '-4');
git('status', '--short', '--untracked-files=no');
