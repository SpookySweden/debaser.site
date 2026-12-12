// The jump fix (Temp/cyclical/jump.patch) put on the current origin/main again, by a temporary index (nothing else touched).
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const git = (args, opts = {}) => execFileSync('git', args, { encoding: 'utf8', ...opts });
git(['fetch', '-q', 'origin', 'main']);
const msg = git(['log', '-1', '--format=%B', 'claude/cyclical-jump']);
const env = { ...process.env, GIT_INDEX_FILE: path.resolve('Temp/cyclical/jump.index') };
git(['read-tree', 'origin/main'], { env });
git(['apply', '--cached', '--3way', 'Temp/cyclical/jump.patch'], { env });
const tree = git(['write-tree'], { env }).trim();
const sha = git(['commit-tree', tree, '-p', 'origin/main', '-m', msg.trim()]).trim();
fs.rmSync(env.GIT_INDEX_FILE);
git(['update-ref', 'refs/heads/claude/cyclical-jump', sha]);
console.log(`for main: ${sha} on ${git(['rev-parse', '--short', 'origin/main']).trim()}`);
console.log(git(['diff', '--stat', 'origin/main', sha]));
