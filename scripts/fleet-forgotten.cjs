/*
 * Runs of the fleet that nobody waits for any more (scripts/fleet.cjs, 2026-12-25): with 40 computers for everybody, a run whose answer nobody will read keeps others waiting.
 *   - an older send of the same: from this very worktree, by the same name, of the same steps, of a state this one is built on;
 *   - one whose waiter on this machine is gone AND that nobody has taken up (fleet.cjs --adopt) for 45 minutes: each waiter leaves a note with its process
 *     number and beats it while it waits. (2027-01-01: the app restarted, every waiter ended at once, and the first new send let go of hours of work.)
 *     A waiter stopped on purpose (Ctrl+C) says so in its note: that one goes at the next send, as before.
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

/** How long a run whose waiter is gone is held for somebody to take up. */
const HELD_MS = 45 * 60e3;

/** The waiters' notes, one file each, in a folder of the machine. (A new folder: a worktree that still has the old rule does not see these, so cannot let them go.) */
function notes(folder = join(tmpdir(), 'debaser-fleet-held'), { alive = (pid) => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } }, now = Date.now } = {}) {
  const file = (branch) => join(folder, `${branch.replace(/[^\w-]+/g, '_')}.json`);
  const read = (branch) => { try { return JSON.parse(readFileSync(file(branch), 'utf8')); } catch { return null; } };
  const write = (note) => {
    mkdirSync(folder, { recursive: true });
    writeFileSync(file(note.branch), JSON.stringify(note));
  };
  /** Changes the note of `branch` if it is still this waiter's own. */
  const own = (branch, pid, change) => {
    const note = read(branch);
    if (note?.pid === pid) write({ ...note, ...change });
  };
  return {
    read,
    put(branch, pid = process.pid, more = {}) { write({ ...more, branch, pid, at: now(), seen: now() }); },
    beat(branch, pid = process.pid) { own(branch, pid, { seen: now() }); },
    /** Stopped on purpose: not held for anybody. */
    stopped(branch, pid = process.pid) { own(branch, pid, { ended: true }); },
    /** Takes a run over: { note } as it was (null: none here), or { waiter } when its waiter still lives. */
    adopt(branch, pid = process.pid) {
      const note = read(branch);
      if (note && note.pid !== pid && !note.ended && alive(note.pid)) return { waiter: note.pid };
      write({ ...note, branch, pid, at: now(), seen: now(), ended: false });
      return { note };
    },
    take(branch) { rmSync(file(branch), { force: true }); },
    /** Those nobody waits for any more; their notes go too. Older than three hours: GitHub has ended them long since. */
    forgotten() {
      let list = [];
      try { list = readdirSync(folder).filter((name) => name.endsWith('.json')); } catch { return []; }
      const out = [];
      for (const name of list) {
        try {
          const { branch, pid, at, seen, ended } = JSON.parse(readFileSync(join(folder, name), 'utf8'));
          if (!ended && (alive(pid) || now() - (seen ?? at) < HELD_MS)) continue;
          rmSync(join(folder, name), { force: true });
          if (now() - at < 3 * 3600e3 && /^fleet\/[\w-]+$/.test(branch)) out.push(branch);
        } catch { /* being written just now, or not a note */ }
      }
      return out;
    },
  };
}

module.exports = { HELD_MS, markOf, notes, ownGroup, replaced };
