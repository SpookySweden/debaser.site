/*
 * WHERE A RUN OF THE FLEET GOES (2027-01-02: further places may lend more computers: forks of this repository that the
 * same sign-in may write to). A setting each names them, on the machine and in no file of the code:
 *     git remote add fleet2 https://github.com/<organisation>/debaser.site.git
 *     git remote add fleet3 https://github.com/<account>/debaser.site.git
 * Without those remotes everything is as before. A further place is only ever given fleet/* branches, and nothing that would
 * not go to this public repository as well. No more than these two (the coordinator, 2027-01-02: for the main account's sake).
 */
const SPARE_REMOTES = ['fleet2', 'fleet3'];
const LIMITS = { origin: 40, fleet2: 20, fleet3: 20 }; // computers at once: GitHub's table for Pro and for Free (docs, limits)

const repoOf = (url) => String(url).trim().replace(/^.*github\.com[:/]/, '').replace(/\.git$/, '');

/** The places there are. `git(list)` returns the words, or throws. */
function places(git) {
  const out = [{ remote: 'origin', repo: repoOf(git(['remote', 'get-url', 'origin'])), limit: LIMITS.origin }];
  for (const remote of SPARE_REMOTES) {
    try {
      // (Read as a setting: `git remote get-url` does not see one given on the command line or in the environment.)
      const repo = repoOf(git(['config', '--get', `remote.${remote}.url`]));
      // (A second name for a repository already listed is no further place.)
      if (/^[\w.-]+\/[\w.-]+$/.test(repo) && out.every((p) => p.repo.toLowerCase() !== repo.toLowerCase())) out.push({ remote, repo, limit: LIMITS[remote] });
    } catch {
      // no such place
    }
  }
  return out;
}

/** A further place where a run has waited this long is not moving: it counts as full (2027-01-02: one began jobs after 4 to 20 minutes). */
const STALE_MS = 10 * 60_000;

/**
 * How many runs wait and run there, and how long the oldest waiting one has waited: two asks (`ask(path)`: that
 * repository's API). Null when it cannot be told.
 */
async function waiting(ask, now = Date.now) {
  const queuedList = await ask('actions/runs?status=queued&per_page=100');
  const queued = queuedList?.total_count;
  const running = (await ask('actions/runs?status=in_progress&per_page=1'))?.total_count;
  if (queued === undefined || running === undefined) return null;
  const made = (queuedList.workflow_runs ?? []).map((run) => Date.parse(run.created_at)).filter(Number.isFinite);
  return { queued, running, stale: made.length > 0 && now() - Math.min(...made) > STALE_MS };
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
  // (This repository stays the fallback however long its line is: a further place that does not move is never chosen.)
  return found.slice(1).filter((p) => !p.load?.stale).reduce((best, p) => (weight(p) < weight(best) ? p : best), found[0]);
}

module.exports = { LIMITS, SPARE_REMOTES, choose, jobsRunning, places, repoOf, waiting };
