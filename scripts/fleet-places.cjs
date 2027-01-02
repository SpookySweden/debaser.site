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
 * A RUN GOES WHERE COMPUTERS ARE FREE NOW (2027-01-02, the coordinator: all three places give their full number, and 13 jobs
 * stood in line at one while 16 computers sat free at the other two). Every place is read, this repository too.
 * WHAT WAS SEEN IS KEPT BETWEEN SENDERS and is good for two minutes: reading every run's jobs at every send used up the
 * account's 5,000 GitHub requests an hour, the same day.
 */
const FRESH_MS = 120_000;
/** One run has at most this many computers at once (max-parallel in the workflow). */
const PER_RUN = 16;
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
 * Where a run of `need` jobs goes: [{ place, count }], one place or two. `found`: [{ ...place, load }], this repository
 * first. The place with most free takes it whole; a run larger than that is shared with the next, each by what it has free.
 * With nothing free anywhere: the shortest line for its size. A place that could not be asked, or where something has
 * stood over ten minutes, gets nothing; with none left it stays here.
 */
function share(found, need) {
  const open = found.filter((p) => p.load && !p.load.stale).map((p) => ({ p, free: Math.max(0, Math.min(PER_RUN, p.limit - p.load.jobs)) }));
  if (!open.length) return [{ place: found[0], count: need }];
  open.sort((a, b) => b.free - a.free);
  const [a, b] = open;
  if (need <= a.free) return [{ place: a.p, count: need }];
  if (b && b.free >= 2 && need >= 4) {
    const first = Math.min(need - 2, Math.max(2, Math.round((need * a.free) / (a.free + b.free))));
    return [{ place: a.p, count: first }, { place: b.p, count: need - first }];
  }
  if (a.free > 0) return [{ place: a.p, count: need }];
  const line = (x) => x.p.load.jobs / x.p.limit;
  return [{ place: open.reduce((best, x) => (line(x) < line(best) ? x : best)).p, count: need }];
}

module.exports = { LIMITS, PER_RUN, SPARE_REMOTES, jobsRunning, loadAt, places, repoOf, share };
