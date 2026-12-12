// Commits the rolls check fix and its scratch (forced: Temp is ignored), then pushes HEAD to main and prints the result.
const { execFileSync } = require('child_process');
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const files = ['Temp/check-omega-rolls.cjs', 'Temp/cyclical/main-rolls.cjs', 'Temp/cyclical/rolls-trace.cjs', 'Temp/cyclical/rolls-trace.log', 'Temp/cyclical/rolls12-head.out', 'Temp/cyclical/rolls12-main.out', 'Temp/cyclical/handover-1212e.cjs', 'Temp/cyclical/handover-1212f.cjs', 'Temp/cyclical/rolls-commit.cjs', 'Temp/cyclical/rolls-commit.txt'];
git('add', '-f', ...files);
git('commit', '-F', 'Temp/cyclical/rolls-commit.txt');
console.log(git('log', '--oneline', '-1').trim());
if (process.argv[2] === 'push') {
  try {
    console.log(execFileSync('git', ['push', 'origin', 'HEAD:main'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));
    console.log('pushed');
  } catch (e) {
    console.log(`push refused: ${(e.stderr || e.message).slice(0, 800)}`);
  }
}
