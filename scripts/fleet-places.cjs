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

/*
 * A NEW PLACE'S LIMIT CLIMBS (2027-01-02, counted job by job: 5 computers at once, then one more every ten minutes). So its
 * limit of the moment is the most seen running there in the last hour, never under the 5 it began with, and it is sent
 * at most that plus 2: it stays full, so that it climbs, and nobody stands in its line for half an hour.
 * WHAT WAS SEEN IS KEPT BETWEEN SENDERS and is good for 90 seconds: reading the jobs of every run of the last ten minutes
 * at each send used up the account's 5,000 GitHub requests an hour, the same day.
 */
const FIRST_LIMIT = 5;
const FRESH_MS = 90_000;
const SEEN_MS = 60 * 60_000;

/**
 * What stands there: { jobs: running or waiting, peak: most seen running at once in the last hour, stale }.
 * `ask(path)`: that repository's API. `seen`: the readings before, oldest first, [{ at, jobs, running, stale }]; a new one
 * is added to it. Only runs still open are asked for their jobs. Null when it cannot be told.
 */
async function loadAt(ask, now = Date.now, seen = []) {
  const at = now();
  const told = () => {
    const last = seen[seen.length - 1];
    return { jobs: last.jobs, peak: Math.max(0, ...seen.filter((s) => at - s.at <= SEEN_MS).map((s) => s.running)), stale: last.stale };
  };
  if (seen.length && at - seen[seen.length - 1].at < FRESH_MS) return told();
  const runs = (await ask('actions/runs?per_page=40'))?.workflow_runs;
  if (!runs) return null;
  let jobs = 0;
  let running = 0;
  let stale = false;
  for (const run of runs) {
    if (run.status === 'completed') continue;
    const list = (await ask(`actions/runs/${run.id}/jobs?per_page=100`))?.jobs;
    if (!list) return null;
    if (run.status === 'queued' && at - Date.parse(run.created_at) > STALE_MS) stale = true;
    // (A run whose jobs are not laid out yet is at least one.)
    jobs += list.length === 0 ? 1 : list.filter((job) => job.status !== 'completed').length;
    running += list.filter((job) => job.status === 'in_progress').length;
  }
  seen.push({ at, jobs, running, stale });
  while (at - seen[0].at > SEEN_MS) seen.shift();
  return told();
}

/** The most jobs a further place is given at a time: never more than the plan's own. */
const capOf = (place) => Math.min(place.limit, Math.max(FIRST_LIMIT, place.load.peak) + 2);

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
 * Which place gets a run of `need` jobs. `found`: [{ ...place, load }], this repository first. A further place takes it
 * while it fits under its limit of the moment and nothing there has stood over ten minutes: the one with most room. Else
 * it stays here. One that could not be asked is not chosen.
 */
function choose(found, need) {
  const room = (p) => capOf(p) - p.load.jobs - need;
  const fits = found.slice(1).filter((p) => p.load && !p.load.stale && room(p) >= 0);
  return fits.length ? fits.reduce((best, p) => (room(p) > room(best) ? p : best)) : found[0];
}

module.exports = { FIRST_LIMIT, LIMITS, SPARE_REMOTES, capOf, choose, jobsRunning, loadAt, places, repoOf };
