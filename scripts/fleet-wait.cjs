/*
 * The fleet's waiting, cheap for SERVER (2026-12-22): one process asks GitHub itself, about every 20 seconds, instead of
 * starting a `gh` program every few seconds. A dozen lanes waiting at once made those programs one of SERVER's biggest
 * users of its processor while Luke played.
 *
 * The sign-in (`gh auth token`) is held in memory, sent to api.github.com only, and never printed: no error text here
 * carries a request. A lost connection is waited out; a run GitHub could not be asked about is never called red.
 * Held by Temp/check-fleet-wait.cjs.
 */

/** Under this many of the account's 5,000 requests an hour, say so and ask less often. */
const FEW_LEFT = 500;

/**
 * GitHub's answers for one repository. `ask` gives the body, or null when it could not be had. The same question again is asked with the mark of the last answer (its ETag): "nothing new" (304) is not counted
 * against the 5,000 (docs.github.com, best practices for the REST API; tried 2026-12-25), and then the last answer stands.
 */
function github({ repo, token, fetch = globalThis.fetch, sleep, now = Date.now, say = console.log, timeoutMs = 30000 }) {
  let left = null;
  let warned = false;
  let held = 0; // no asking before this moment: GitHub said to stop
  let denied = false; // GitHub will not take the sign-in: waiting longer changes nothing
  const last = new Map(); // what was answered last, by question: { mark, body }
  const drop = (response) => response.body?.cancel().catch(() => {}); // an unread answer keeps its connection busy

  function note(response) {
    const remaining = response.headers.get('x-ratelimit-remaining');
    if (remaining === null) return;
    left = Number(remaining);
    if (left < FEW_LEFT && !warned) {
      warned = true;
      say(`fleet: WARNING: ${left} GitHub requests left this hour (5,000 for the whole account): asking less often`);
    }
  }

  const headers = { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'fleet-wait' };

  async function ask(path, { text = false, tries = 3 } = {}) {
    for (let attempt = 0; attempt < tries; attempt += 1) {
      if (attempt) await sleep(2000 * attempt * attempt);
      try {
        const known = text ? undefined : last.get(path);
        let response = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
          headers: { ...headers, ...(known ? { 'if-none-match': known.mark } : {}) },
          redirect: 'manual',
          signal: AbortSignal.timeout(timeoutMs),
        });
        note(response);
        if (response.status === 304 && known) {
          await drop(response);
          return known.body;
        }
        // A log lives on another host, behind an address that is its own pass: the sign-in does not travel there.
        if (response.status >= 300 && response.status < 400) {
          await drop(response);
          response = await fetch(response.headers.get('location'), { signal: AbortSignal.timeout(timeoutMs) });
        }
        if (response.ok) {
          if (text) return await response.text();
          const body = await response.json();
          const mark = response.headers.get('etag');
          if (mark) last.set(path, { mark, body });
          return body;
        }
        if (response.status === 429 || (response.status === 403 && (left === 0 || response.headers.get('retry-after')))) {
          const reset = Number(response.headers.get('x-ratelimit-reset')) * 1000;
          const wait = Number(response.headers.get('retry-after')) * 1000 || Math.max(0, reset - now()) || 60000;
          held = now() + Math.min(wait, 300000);
          say(`fleet: GitHub says to stop asking for a while (${response.status})`);
          await drop(response);
          return null;
        }
        await drop(response);
        if (response.status === 401) {
          denied = true;
          return null;
        }
        // Any other "forbidden" may be GitHub's burst limit, which names no wait: a minute, and the run is still ours.
        if (response.status === 403) {
          held = now() + 60000;
          return null;
        }
      } catch { /* no connection, or no answer in time: again */ }
    }
    return null;
  }

  /** Lets the run of `branch` go, if it is not over: whether GitHub took it. */
  async function letGo(branch) {
    const run = (await ask(`actions/runs?branch=${encodeURIComponent(branch)}&per_page=1`, { tries: 1 }))?.workflow_runs?.[0];
    if (!run || run.status === 'completed') return false;
    try {
      const response = await fetch(`https://api.github.com/repos/${repo}/actions/runs/${run.id}/cancel`, { method: 'POST', headers, redirect: 'manual', signal: AbortSignal.timeout(timeoutMs) });
      note(response);
      await drop(response);
      return response.ok;
    } catch {
      return false;
    }
  }

  /** The branches under `prefix`, as [sha, name]; null when it could not be asked. (No `git ls-remote`: that starts six programs, the password helper among them.) */
  async function refs(prefix) {
    const list = await ask(`git/matching-refs/heads/${prefix}`, { tries: 1 });
    return Array.isArray(list) ? list.map((one) => [one.object.sha, one.ref.replace('refs/heads/', '')]) : null;
  }

  /** Deletes the branch there: whether GitHub did (one that is gone already counts as done). */
  async function remove(branch) {
    try {
      const response = await fetch(`https://api.github.com/repos/${repo}/git/refs/heads/${branch}`, { method: 'DELETE', headers, redirect: 'manual', signal: AbortSignal.timeout(timeoutMs) });
      note(response);
      await drop(response);
      return response.ok || response.status === 422;
    } catch {
      return false;
    }
  }

  /** How long to wait before the next look at a run this old. */
  function pause(age) {
    const usual = left !== null && left < FEW_LEFT ? 90000 : age > 300000 ? 30000 : 20000;
    return Math.max(usual, held - now());
  }

  return { ask, letGo, refs, remove, pause, denied: () => denied };
}

/**
 * Waits for the run that the push of `branch` started. The jobs are asked for only once the run is over, or time is up; with `ended`, once a minute as well, and it is told each job as that ends (SHIPPER,
 * 2026-12-25: a run said nothing until its last job, and what was red after two minutes was read after twenty).
 * Returns { run, list, reached, lost, denied }: `run` null when none was found, `reached` false when GitHub never answered,
 * `lost` true when time ran out and how the run went is not known (no word for two minutes, or its jobs could not be read),
 * `denied` true when GitHub would not take the sign-in.
 */
async function waitForRun({ gh, branch, minutes, sleep, now = Date.now, ended = null }) {
  const began = now();
  const deadline = began + (minutes + 45) * 60000;
  let run = null;
  let answered = null; // the first time GitHub answered
  let heard = null; // the last time
  const look = async (path) => {
    const body = await gh.ask(path);
    if (body) {
      heard = now();
      answered ??= heard;
    }
    return body;
  };
  const jobsOf = async () => (await look(`actions/runs/${run.id}/jobs?per_page=100`))?.jobs ?? null;

  const told = new Set();
  let asked = now();
  const tell = async (list) => {
    for (const job of list ?? []) if (job.status === 'completed' && !told.has(job.id)) {
      told.add(job.id);
      await ended(job);
    }
  };

  while (now() < deadline && !gh.denied()) {
    // The run is looked for a little sooner, unless GitHub or the few requests left say otherwise.
    const rest = gh.pause(run ? now() - began : 0);
    await sleep(run || rest > 20000 ? rest : 10000);
    if (!run) {
      const found = await look(`actions/runs?branch=${encodeURIComponent(branch)}&per_page=1`);
      run = found?.workflow_runs?.[0] ?? null;
      // Three minutes of answers with no run in them: it never started. Time without a connection does not count.
      if (!run && found && now() - answered > 180000) break;
      continue;
    }
    const state = await look(`actions/runs/${run.id}`);
    if (!state || state.status !== 'completed') {
      if (ended && state && now() - asked >= 60000) {
        asked = now();
        await tell(await jobsOf());
      }
      continue;
    }
    const list = await jobsOf();
    if (list && list.every((job) => job.status === 'completed')) return { run, list, reached: true, lost: false, denied: false };
  }
  const list = run && !gh.denied() ? await jobsOf() : null;
  const lost = (run !== null && list === null) || heard === null || now() - heard > 120000;
  return { run, list: list ?? [], reached: answered !== null, lost, denied: gh.denied() };
}

module.exports = { github, waitForRun, FEW_LEFT };
