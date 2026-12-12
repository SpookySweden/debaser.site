// The seed-10 jump fix: committed on this branch, and the same change as a commit on origin/main alone (a temporary index, so
// no other folder is touched; C6 stays here until its push word). Takes away the throwaway worktree made for it first (its
// node_modules junction unlinked before, so nothing it points at goes).
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const git = (args, opts = {}) => execFileSync('git', args, { encoding: 'utf8', ...opts });
const there = path.resolve('..', 'cyclical-jump');
if (fs.existsSync(there)) {
  const junction = path.join(there, 'node_modules');
  if (fs.existsSync(junction) && fs.lstatSync(junction).isSymbolicLink()) fs.rmdirSync(junction);
  if (!fs.existsSync(path.resolve('node_modules/typescript'))) throw new Error('node_modules here is gone: stop');
  git(['worktree', 'remove', there]);
  git(['branch', '-D', 'claude/cyclical-jump']);
}
const msg = `OMEGA: no jump in how far in you are at the hand-over (check-omega-rolls seed 10 of 12)

Going in, the figure moves over the last DIVE.unseen steps from the web's zoom to the zoom its dot is drawn at, which the
galaxy then goes on from. Rolled in on a dot the camera is lifted, so that dot is drawn a quarter nearer than the web's zoom at
a fast roll: seed 10 (a roll every frame) read 80 then 128 at the hand-over, a step of 0.47 against 0.45. The picture is
unchanged (the galaxy was already drawn at the dot's size); only the one number joins up.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
const file = 'app/lib/backdrops/cyclical/dive.ts';
const patch = git(['diff', '--', file]);
if (patch === '') throw new Error('no change in dive.ts');
fs.writeFileSync('Temp/cyclical/jump.patch', patch);
// On this branch.
git(['add', file]);
git(['commit', '-q', '-m', msg]);
// On origin/main alone.
git(['fetch', '-q', 'origin', 'main']);
const env = { ...process.env, GIT_INDEX_FILE: path.resolve('Temp/cyclical/jump.index') };
git(['read-tree', 'origin/main'], { env });
git(['apply', '--cached', 'Temp/cyclical/jump.patch'], { env });
const tree = git(['write-tree'], { env }).trim();
const sha = git(['commit-tree', tree, '-p', 'origin/main', '-m', msg]).trim();
fs.rmSync(env.GIT_INDEX_FILE);
git(['update-ref', 'refs/heads/claude/cyclical-jump', sha]);
console.log(`here: ${git(['log', '--oneline', '-1']).trim()}`);
console.log(`for main: ${sha} on ${git(['rev-parse', '--short', 'origin/main']).trim()} (branch claude/cyclical-jump)`);
console.log(git(['diff', '--stat', 'origin/main', sha]));
