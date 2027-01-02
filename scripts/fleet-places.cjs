/*
 * WHERE A RUN OF THE FLEET GOES (2027-01-02: a second place may lend more computers: a fork of this repository under an
 * organisation the same sign-in owns). ONE setting names it, on the machine and in no file of the code:
 *     git remote add fleet2 https://github.com/<organisation>/debaser.site.git
 * Without that remote everything is as before. The second place is only ever given fleet/* branches, and nothing that would
 * not go to this public repository as well.
 */
const SPARE_REMOTE = 'fleet2';
const LIMITS = { origin: 40, [SPARE_REMOTE]: 20 }; // computers at once: GitHub's table for Pro and for Free (docs, limits)

const repoOf = (url) => String(url).trim().replace(/^.*github\.com[:/]/, '').replace(/\.git$/, '');

/** The places there are. `git(list)` returns the words, or throws. */
function places(git) {
  const out = [{ remote: 'origin', repo: repoOf(git(['remote', 'get-url', 'origin'])), limit: LIMITS.origin }];
  try {
    // (Read as a setting: `git remote get-url` does not see one given on the command line or in the environment.)
    const repo = repoOf(git(['config', '--get', `remote.${SPARE_REMOTE}.url`]));
    // (A second name for the same repository is no second place.)
    if (/^[\w.-]+\/[\w.-]+$/.test(repo) && repo.toLowerCase() !== out[0].repo.toLowerCase()) out.push({ remote: SPARE_REMOTE, repo, limit: LIMITS[SPARE_REMOTE] });
  } catch {
    // no second place
  }
  return out;
}

/** How many runs wait and run there: two asks (`ask(path)`: that repository's API). Null when it cannot be told. */
async function waiting(ask) {
  const count = async (status) => (await ask(`actions/runs?status=${status}&per_page=1`))?.total_count;
  const [queued, running] = [await count('queued'), await count('in_progress')];
  return queued === undefined || running === undefined ? null : { queued, running };
}

/**
 * How many JOBS run there now (many asks: for counting by hand, `fleet.cjs --count`). Null when it cannot be told.
 * Runs GitHub calls "queued" are looked into as well: one may have jobs running while others wait (2027-01-02: counted
 * without them, 23 running read as 12).
 */
async function jobsRunning(ask) {
  const runs = new Map();
  for (const status of ['in_progress', 'queued']) {
    const list = (await ask(`actions/runs?status=${status}&per_page=100`))?.workflow_runs;
    if (!list) return null;
    for (const run of list) runs.set(run.id, run);
  }
  let n = 0;
  for (const run of runs.values()) {
    const jobs = (await ask(`actions/runs/${run.id}/jobs?per_page=100`))?.jobs;
    if (!jobs) return null;
    n += jobs.filter((job) => job.status === 'in_progress').length;
  }
  return n;
}

/**
 * Which place gets the next run. `found`: [{ ...place, load: { queued, running } | null }]. This repository while nothing
 * waits there; else the place where least waits for each of its computers (a waiting run weighs more than a running one,
 * which may be nearly done). One that could not be asked is not chosen; a tie stays here.
 */
function choose(found) {
  if (found.length < 2) return found[0];
  const weight = (p) => (p.load === null ? Infinity : (3 * p.load.queued + p.load.running) / p.limit);
  if (found[0].load && found[0].load.queued === 0) return found[0];
  return found.reduce((best, p) => (weight(p) < weight(best) ? p : best), found[0]);
}

module.exports = { LIMITS, SPARE_REMOTE, choose, jobsRunning, places, repoOf, waiting };
