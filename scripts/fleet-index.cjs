/*
 * The index a fleet send is made with (scripts/fleet.cjs): HEAD and the tracked changes, in an index of its own; yours is only read.
 *
 * `git read-tree HEAD` into a new index knows no file's time, so the `git add -u` after it reads and hashes the whole worktree (0.8 GB, 7,400 files) for every send: with ten sessions sending
 * at once SERVER's disk was full and the site answered 503 (2026-12-25). So the worktree's own index is copied first, times and all, and set back to HEAD: what is unchanged keeps its times
 * and only touched files are read.
 *
 * What goes must be the same either way. Where a copied index could make it another, the whole worktree is read as before (`why` says so):
 *   - files marked skip-worktree or assume-unchanged: their changes would be left out without a word;
 *   - a split index: the copy would lack its other half;
 *   - a changed .gitattributes: it changes how files that nobody touched are stored.
 * The copy keeps the index file's own time: git takes a file changed at that very moment for one to be read again, and with a younger copy it would not.
 * Not seen, as by `git status` and every commit: a file changed with its time and size both put back.
 */
const { copyFileSync, existsSync, rmSync, statSync, utimesSync } = require('node:fs');

/** Why the own index may not be copied, or ''. */
function unfit(git, own) {
  if (!existsSync(own)) return 'no index of its own yet';
  if (git(['rev-parse', '--shared-index-path'])) return 'a split index';
  if (/^[^H]/m.test(git(['ls-files', '--cached', '-v']).replace(/^M /gm, 'H '))) return 'files marked skip-worktree or assume-unchanged';
  return '';
}

/** Fills the new index file `index`. `git(args, extra)` runs git in the worktree and gives its answer. `slow`: the old way, whatever the index. */
function fill(git, index, { slow = false } = {}) {
  const env = { ...process.env, GIT_INDEX_FILE: index };
  const whole = (why) => {
    rmSync(index, { force: true });
    git(['read-tree', 'HEAD'], { env });
    git(['add', '-u'], { env });
    return { env, why };
  };
  if (slow) return whole('asked for');
  const own = git(['rev-parse', '--path-format=absolute', '--git-path', 'index']);
  try {
    const why = unfit(git, own);
    if (why) return whole(why);
    // (Its time first, and down to the whole second: a copy taken for older than it is has more read, not less.)
    const at = Math.floor(statSync(own).mtimeMs / 1000);
    copyFileSync(own, index);
    utimesSync(index, at, at);
    // (`--reset`: a merge half done, which `-m` refuses, is put back to HEAD as well; nothing in the worktree is touched without `-u`.)
    git(['read-tree', '--reset', 'HEAD'], { env });
    git(['add', '-u'], { env });
    if (/(^|\/)\.gitattributes$/m.test(git(['diff', '--cached', '--name-only', 'HEAD'], { env }))) return whole('.gitattributes is changed');
    return { env, why: '' };
  } catch (error) {
    return whole(`the quick way failed: ${String(error.stderr || error.message).trim().split('\n')[0].slice(0, 160)}`);
  }
}

module.exports = { fill };
