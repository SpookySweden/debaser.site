/*
 * R1205-07 (coordinator-1205's word, 2026-12-05): the rebuild waits for running downloads.
 *
 * self-update.cjs switches to a new build by stopping the running site, and a download the site is making (a YouTube
 * video, a playlist zip) lives in that site's memory (app/lib/web/download-jobs.ts), so a switch mid-zip throws it away
 * ("LOST WHEN THE SERVER RESTARTED: FETCH AGAIN"). So before the switch it waits while the site says jobs are running.
 *
 * Each site process writes C:\DEBASER-TOOLS\running\<pid>.json ({ running, updatedAt, pid }) when a job starts or ends,
 * and again every minute while any run. A file counts only while it is fresh (written in the last 10 minutes) and its
 * process is alive, so a crashed or stopped site never holds a rebuild. 20 minutes at most, then it switches anyway.
 * Every wait is a line in update.log; Luke's RUN-ME click runs the same task, so it waits the same way.
 *
 * Server-side only, no packages: plain Node. The site itself is never asked (a request to it on localhost proves
 * nothing: the Cloudflare tunnel delivers public requests from localhost too).
 */
const { readdirSync, readFileSync, statSync } = require('node:fs');
const { join } = require('node:path');

const RUNNING_DIR = 'C:\\DEBASER-TOOLS\\running';
const STALE_MS = 10 * 60_000;
const WAIT_MAX_MS = 20 * 60_000;
const STEP_MS = 15_000;

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: there, but not ours to signal.
    return error && error.code === 'EPERM';
  }
};
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** The downloads running now, over every fresh file of a live site process. */
function runningDownloads({ dir = RUNNING_DIR, now = Date.now, staleMs = STALE_MS, isAlive = alive } = {}) {
  let names = [];
  try {
    names = readdirSync(dir).filter((name) => /^\d+\.json$/.test(name));
  } catch {
    return { count: 0, pids: [] };
  }
  let count = 0;
  const pids = [];
  for (const name of names) {
    try {
      const file = join(dir, name);
      const said = JSON.parse(readFileSync(file, 'utf8'));
      const at = Math.max(Date.parse(said.updatedAt) || 0, statSync(file).mtimeMs);
      const pid = Number(name.slice(0, -5));
      if (now() - at > staleMs || !isAlive(pid)) continue;
      const running = Number.isInteger(said.running) && said.running > 0 ? said.running : 0;
      if (running === 0) continue;
      count += running;
      pids.push(pid);
    } catch {
      // Half written or gone just now: counts as none; the next look reads it again.
    }
  }
  return { count, pids };
}

/**
 * Waits while downloads run, at most `maxMs`. `touch` runs at each step (self-update.cjs refreshes update.lock, which
 * reads as a dead run after 40 minutes). Returns what happened, for the log and the check.
 */
function waitForDownloads({ log, touch = () => undefined, dir, maxMs = WAIT_MAX_MS, stepMs = STEP_MS, staleMs, now = Date.now, sleep = sleepSync, isAlive } = {}) {
  const started = now();
  let first = null;
  for (;;) {
    const { count, pids } = runningDownloads({ dir, now, staleMs, isAlive });
    const waited = Math.round((now() - started) / 1000);
    if (count === 0) {
      if (first !== null) log(`downloads finished after ${waited} s: switching`);
      return { waited: first !== null, gaveUp: false };
    }
    if (now() - started >= maxMs) {
      log(`still ${count} download(s) running after ${waited} s (site pid ${pids.join(', ')}): switching anyway; they end "LOST WHEN THE SERVER RESTARTED"`);
      return { waited: true, gaveUp: true };
    }
    if (first === null) {
      first = count;
      log(`waiting for ${count} running download(s) (site pid ${pids.join(', ')}) before switching, at most ${Math.round(maxMs / 60_000)} min`);
    }
    touch();
    sleep(stepMs);
  }
}

module.exports = { runningDownloads, waitForDownloads, RUNNING_DIR, STALE_MS, WAIT_MAX_MS };
