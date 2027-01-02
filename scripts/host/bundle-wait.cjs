/*
 * UPDATES GO LIVE IN BUNDLES OF HALF AN HOUR (the owner's rule of 2026-12-22, put in 2027-01-02): every switch is a few
 * seconds in which the site does not answer, and there were 47 in one day. self-update.cjs calls this before it builds:
 * if the last switch is younger than 30 minutes it waits, and then builds the NEWEST main, so nothing pushed meanwhile
 * needs asking again.
 *
 *   bundle.now  (beside self-update.cjs)  the next build goes at once, and uses the file up: for a mend of something broken
 *   bundle.off                            no bundling while it is there
 *   logs\bundle-wait.json                 written while waiting ({ until, pid }), for deploy-status to say when it builds
 */
const { existsSync, rmSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const BUNDLE_MS = 30 * 60 * 1000;
const STEP_MS = 10 * 1000;
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const clock = (at) => `${new Date(at).toISOString().slice(11, 16)}Z`;

/** `lastAt`: when the site was last switched (nothing after a build that failed). True when it waited: look at main again. */
function waitForBundle({ host, lastAt, log = () => {}, touch = () => {}, sleep = sleepSync, now = Date.now, bundleMs = BUNDLE_MS }) {
  const nowFile = join(host, 'bundle.now');
  const note = join(host, 'logs', 'bundle-wait.json');
  const goes = () => existsSync(nowFile) || existsSync(join(host, 'bundle.off'));
  const until = lastAt + bundleMs;
  let waited = false;
  // (A time in the future is a clock that was wrong: never waited on for longer than one bundle.)
  if (lastAt > 0 && lastAt <= now() && now() < until && !goes()) {
    waited = true;
    log(`bundle: the last switch was at ${clock(lastAt)}; this build waits till ${clock(until)} (a file bundle.now lets it go at once)`);
    try { writeFileSync(note, JSON.stringify({ until: new Date(until).toISOString(), pid: process.pid })); } catch { /* only for the telling */ }
    while (now() < until && !goes()) {
      touch();
      sleep(Math.min(STEP_MS, until - now()));
    }
  }
  if (existsSync(nowFile)) {
    log('bundle: bundle.now is there: building at once, and the file is used up');
    rmSync(nowFile, { force: true });
  }
  rmSync(note, { force: true });
  return waited;
}

module.exports = { BUNDLE_MS, waitForBundle };
