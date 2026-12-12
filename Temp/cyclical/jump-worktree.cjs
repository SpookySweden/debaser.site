// A worktree off origin/main for the seed-10 jump fix, which pushes on its own (this branch carries C6 and the local cosmology
// merge, which wait for TRUE COLOUR's push). node_modules is a junction to this worktree's.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const here = process.cwd();
const there = path.resolve(here, '..', 'cyclical-jump');
execFileSync('git', ['fetch', '-q', 'origin', 'main'], { stdio: 'inherit' });
execFileSync('git', ['worktree', 'add', '-q', '-b', 'claude/cyclical-jump', there, 'origin/main'], { stdio: 'inherit' });
fs.symlinkSync(path.join(here, 'node_modules'), path.join(there, 'node_modules'), 'junction');
console.log(there, execFileSync('git', ['log', '--oneline', '-1'], { cwd: there, encoding: 'utf8' }).trim());
