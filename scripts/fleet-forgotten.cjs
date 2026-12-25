/*
 * Runs of the fleet that nobody waits for any more (scripts/fleet.cjs, 2026-12-25): with 40 computers for everybody, a run whose answer nobody will read keeps others waiting.
 *   - an older send of the same: from this very worktree, by the same name, of the same steps, of a state this one is built on;
 *   - one whose waiter on this machine is gone (its session ended, or it was stopped): each waiter leaves a note with its process number while it waits.
 * Pure but for the notes: what to let go is told, and scripts/fleet.cjs does it.
 */
const { createHash } = require('node:crypto');
const { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { hostname, tmpdir } = require('node:os');
const { join } = require('node:path');

/** Which worktree on which machine, as a word that says neither: it stands in a public commit. */
const markOf = (root, host = hostname()) => createHash('sha256').update(`${host} ${root}`).digest('hex').slice(0, 12);

/** Whether a branch is a send of this very GROUP: not of one whose name only begins with it (SHIP and SHIP-SHORT), nor the question asked of main (GROUP-main-...). */
const ownGroup = (branch, group) => new RegExp(`^fleet/${group}-[0-9a-z]+$`).test(branch) && branch !== `fleet/${group}-main`;

/** The older sends that this one takes the place of. `sent`: what stands under this name, { branch, mark, names, before }: `before`, whether what was sent is what this one is built on. */
const replaced = (sent, { mark, names }) => sent.filter((one) => one.mark === mark && one.before && one.names.length === names.length && one.names.every((name, i) => name === names[i])).map((one) => one.branch);

/** The waiters' notes, one file each, in a folder of the machine. */
function notes(folder = join(tmpdir(), 'debaser-fleet-waiting'), { alive = (pid) => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } }, now = Date.now } = {}) {
  const file = (branch) => join(folder, `${branch.replace(/[^\w-]+/g, '_')}.json`);
  return {
    put(branch, pid = process.pid) {
      mkdirSync(folder, { recursive: true });
      writeFileSync(file(branch), JSON.stringify({ branch, pid, at: now() }));
    },
    take(branch) { rmSync(file(branch), { force: true }); },
    /** Those whose waiter is gone; their notes go too. Older than three hours: GitHub has ended them long since. */
    forgotten() {
      let list = [];
      try { list = readdirSync(folder).filter((name) => name.endsWith('.json')); } catch { return []; }
      const out = [];
      for (const name of list) {
        try {
          const { branch, pid, at } = JSON.parse(readFileSync(join(folder, name), 'utf8'));
          if (alive(pid)) continue;
          rmSync(join(folder, name), { force: true });
          if (now() - at < 3 * 3600e3 && /^fleet\/[\w-]+$/.test(branch)) out.push(branch);
        } catch { /* being written just now, or not a note */ }
      }
      return out;
    },
  };
}

module.exports = { markOf, notes, ownGroup, replaced };
