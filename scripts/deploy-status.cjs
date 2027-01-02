/*
 * Waits until a pushed commit is live, and says how it went (run from the root):
 *   npm run deploy-status                  the current commit (HEAD) on debaser.site
 *   npm run deploy-status -- <sha>         another commit
 *   npm run deploy-status -- --timeout 900 seconds to wait (default 2700 for debaser.site, 600 with --vercel)
 *   npm run deploy-status -- --vercel      the old check: Vercel's build of the commit (the way back, kept)
 *
 * Since 2026-11-18 the live site is debaser.site on Luke's PC (SPEC-self-hosting.md), which rebuilds itself from main
 * every 5 hours, and at once when asked (scripts/host/self-update.cjs; Luke, 2026-11-27: "every 5 hours automatically if its pulling
 * from main, but also rebuilding when told"). On the PC this asks for that rebuild itself when the commit isn't live yet (after any build
 * already running ends, and again each minute it still isn't live), so a pushed change still goes live in minutes. It asks https://debaser.site/api/version which commit it runs; a
 * newer commit that contains this one counts as live too. On the PC itself it also reads the self-update's status file,
 * so a failed build stops the wait at once (exit 1) instead of running out the clock.
 * Updates go live in bundles (2027-01-02, scripts/host/bundle-wait.cjs): a build waits till 30 minutes after the last switch,
 * and this says when it builds. So it waits 45 minutes.
 *
 * The --vercel way:
 * Vercel reports each build to GitHub's PUBLIC commit-status API, so this needs no login, no token and no extra tool:
 * plain Node `fetch`. (2026-11-02: a session waited on `gh api`, which is not installed on this machine; every try
 * failed, and its loop kept retrying because it only stopped on a build result. This script is the fix: the one way to
 * ask, kept in the repository, that stops loudly the moment it cannot ask.)
 *
 * Exit codes, so a caller can never mistake "could not ask" for "still building":
 *   0  live (debaser.site runs it or a newer commit / Vercel built it)
 *   1  the build failed (the PC's self-update, seen on the PC / Vercel's build)
 *   2  the commit is not on origin/main yet (nothing will build it: commit and push first)
 *   3  could not ask: 3 tries in a row failed (debaser.site down, the PC off, GitHub unreachable...)
 *   4  still building when the time ran out
 */
const { execFileSync } = require('node:child_process');

// DEPLOY_STATUS_REPO only for proving the 'could not ask' stop (a repository that does not exist answers 404).
const REPO = process.env.DEPLOY_STATUS_REPO ?? 'SpookySweden/debaser.site';
const EVERY_MS = 10_000;
const MAX_FAILURES_IN_A_ROW = 3;

const args = process.argv.slice(2);
const viaVercel = args.includes('--vercel');
const timeoutAt = args.indexOf('--timeout');
const timeoutSeconds = timeoutAt === -1 ? (viaVercel ? 600 : 2700) : Number(args[timeoutAt + 1]);
const SITE_VERSION = process.env.DEPLOY_STATUS_URL ?? 'https://debaser.site/api/version';
// DEPLOY_STATUS_PC_DIR and DEPLOY_STATUS_ASK only for proving the rebuild asks (scratch/deploy-status test, 2026-12-04):
// a fake host folder, and a command run in place of `schtasks /Run /TN DebaserUpdate`, so a test never touches the real ones.
const PC_DIR = process.env.DEPLOY_STATUS_PC_DIR ?? 'G:\\DEBASER-HOST';
const PC_STATUS = require('node:path').join(PC_DIR, 'logs', 'update-status.json');
const PC_LOCK = require('node:path').join(PC_DIR, 'update.lock'); // held by self-update while it builds
const LOCK_STALE_MS = 40 * 60 * 1000; // the age at which self-update itself stops honouring a lock
const ASK_AGAIN_MS = 60_000;
const ASK = process.env.DEPLOY_STATUS_ASK ? [process.execPath, ['-e', process.env.DEPLOY_STATUS_ASK]] : ['schtasks', ['/Run', '/TN', 'DebaserUpdate']];
const shaArg = args.find((arg, index) => !arg.startsWith('--') && (timeoutAt === -1 || index !== timeoutAt + 1));

function git(...gitArgs) {
  return execFileSync('git', gitArgs, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function finish(code, message) {
  console.log(message);
  process.exit(code);
}

async function main() {
  if (!Number.isFinite(timeoutSeconds) || timeoutSeconds <= 0) finish(3, 'BAD --timeout: give a number of seconds.');
  let sha;
  try {
    sha = git('rev-parse', shaArg ?? 'HEAD');
    git('fetch', '-q', 'origin', 'main');
  } catch (error) {
    finish(3, `COULD NOT READ GIT: ${String(error.message).split('\n')[0]}`);
  }
  try {
    git('merge-base', '--is-ancestor', sha, 'origin/main');
  } catch {
    finish(2, `NOT PUSHED: ${sha.slice(0, 7)} is not on origin/main, so nothing will build it. Commit and push first.`);
  }

  if (!viaVercel) return waitForSite(sha);

  const url = `https://api.github.com/repos/${REPO}/commits/${sha}/status`;
  const deadline = Date.now() + timeoutSeconds * 1000;
  let failures = 0;
  for (;;) {
    let state = null;
    try {
      const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'debaser-deploy-status' } });
      if (!response.ok) throw new Error(`GitHub answered HTTP ${response.status}`);
      const body = await response.json();
      const vercel = (Array.isArray(body.statuses) ? body.statuses : []).find((status) => status.context === 'Vercel');
      state = vercel ? vercel.state : 'not reported yet';
      failures = 0;
      console.log(`${new Date().toISOString().slice(11, 19)}  ${sha.slice(0, 7)}  Vercel: ${state}`);
      if (state === 'success') finish(0, `LIVE: Vercel built ${sha.slice(0, 7)} (${vercel.updated_at}).`);
      if (state === 'failure' || state === 'error') finish(1, `BUILD FAILED on Vercel for ${sha.slice(0, 7)}: ${vercel.target_url ?? 'see the Vercel dashboard'}`);
    } catch (error) {
      failures += 1;
      console.log(`could not ask GitHub (${failures}/${MAX_FAILURES_IN_A_ROW}): ${error.message}`);
      if (failures >= MAX_FAILURES_IN_A_ROW) finish(3, `COULD NOT ASK GITHUB ${MAX_FAILURES_IN_A_ROW} times in a row: stopping rather than waiting blind.`);
    }
    if (Date.now() + EVERY_MS > deadline) finish(4, `STILL BUILDING after ${timeoutSeconds}s (last: ${state ?? 'no answer'}). Do not treat the site as updated.`);
    await new Promise((resolve) => setTimeout(resolve, EVERY_MS));
  }
}

/** True when `served` is `sha` or a later commit that contains it. */
function contains(served, sha) {
  if (served === sha) return true;
  try {
    git('merge-base', '--is-ancestor', sha, served);
    return true;
  } catch {
    return false;
  }
}

async function waitForSite(sha) {
  const { existsSync, readFileSync, statSync } = require('node:fs');
  const deadline = Date.now() + timeoutSeconds * 1000;
  let failures = 0;
  let lastAsk = -Infinity;
  let saidLock = false;
  let saidBundle = '';
  // The self-update's own note while it waits for its bundle (none from an older one).
  const bundleUntil = () => {
    try {
      const { until } = JSON.parse(readFileSync(require('node:path').join(PC_DIR, 'logs', 'bundle-wait.json'), 'utf8'));
      return Date.parse(until) > Date.now() ? new Date(until).toISOString().slice(11, 16) : '';
    } catch {
      return '';
    }
  };
  const lockAge = () => {
    try {
      return Date.now() - statSync(PC_LOCK).mtimeMs;
    } catch {
      return null;
    }
  };
  for (;;) {
    let served = null;
    try {
      const response = await fetch(SITE_VERSION, { headers: { 'Cache-Control': 'no-cache' } });
      // 404: the running build is older than /api/version itself, so whatever it runs, it isn't this commit yet.
      if (!response.ok && response.status !== 404) throw new Error(`debaser.site answered HTTP ${response.status}`);
      served = response.ok ? (await response.json()).commit ?? null : null;
      failures = 0;
      console.log(`${new Date().toISOString().slice(11, 19)}  ${sha.slice(0, 7)}  debaser.site runs: ${served ? served.slice(0, 7) : 'unknown'}`);
      if (served && contains(served, sha)) finish(0, `LIVE: debaser.site runs ${served.slice(0, 7)}${served === sha ? '' : `, which contains ${sha.slice(0, 7)}`}.`);
    } catch (error) {
      failures += 1;
      console.log(`could not ask debaser.site (${failures}/${MAX_FAILURES_IN_A_ROW}): ${error.message}`);
      if (failures >= MAX_FAILURES_IN_A_ROW) finish(3, `COULD NOT ASK debaser.site ${MAX_FAILURES_IN_A_ROW} times in a row (is Luke's PC on?): stopping rather than waiting blind.`);
    }
    // On the PC that serves the site: not live yet, so it is asked to rebuild now rather than at its next 5-hourly turn.
    // Never while a build holds update.lock: self-update drops that ask without a word, and the running build may have
    // fetched main before this commit landed (2026-12-04: FRONTEND's ask at 12:28:53 fell on the 12:27 build's lock, and
    // nothing asked again for 15 minutes). So it waits for the lock to go, then asks; again at most once a minute while the
    // site still isn't live. A lock older than 40 minutes is a stale one, which self-update ignores too.
    if (existsSync(PC_STATUS) && !(served && contains(served, sha))) {
      const lock = lockAge();
      if (lock !== null && lock < LOCK_STALE_MS) {
        const at = bundleUntil();
        if (at && at !== saidBundle) console.log(`waits for the bundle, builds at ${at}Z (the file bundle.now beside self-update.cjs lets it go at once: for a mend of something broken, on the coordinator's word)`);
        else if (!at && !saidLock) console.log('a build is running on the PC (update.lock): asking again when it ends');
        saidBundle = at || saidBundle;
        saidLock = !at;
      } else if (Date.now() - lastAsk >= ASK_AGAIN_MS) {
        lastAsk = Date.now();
        saidLock = false;
        try {
          execFileSync(ASK[0], ASK[1], { stdio: 'ignore', windowsHide: true });
          console.log('asked the PC to rebuild from main now (task DebaserUpdate)');
        } catch {
          console.log('could not ask the PC to rebuild now: it will at its next 5-hourly turn');
        }
      }
    }
    if (existsSync(PC_STATUS)) {
      try {
        const status = JSON.parse(readFileSync(PC_STATUS, 'utf8'));
        if (status.failed && contains(status.failed, sha)) finish(1, `BUILD FAILED on the PC for ${status.failed.slice(0, 7)} (still serving ${String(status.serving).slice(0, 7)}): see G:\\DEBASER-HOST\\logs\\update.log`);
      } catch { /* a status file being written is read again next round */ }
    }
    if (Date.now() + EVERY_MS > deadline) finish(4, `NOT LIVE after ${timeoutSeconds}s (debaser.site runs ${served ? served.slice(0, 7) : 'unknown'}). The PC rebuilds from main every 5 hours, and at once when asked (this asks it), then builds for a few minutes. Do not treat the site as updated.`);
    await new Promise((resolve) => setTimeout(resolve, EVERY_MS));
  }
}

main();
