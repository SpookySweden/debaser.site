/*
 * The PC-hosted site follows main by itself (SPEC-self-hosting.md, Stage 5; Luke: "PC rebuilds itself").
 *
 * Run every 5 hours by the scheduled task "DebaserUpdate" (hidden), and at once when asked (scripts/deploy-status.cjs runs
 * the task when a pushed commit isn't live yet). Two copies of the site live on G:
 * (G:\DEBASER-HOST\site and G:\DEBASER-HOST\site-b). services.json says which one "site" serves from. When origin/main has
 * a commit the served copy doesn't, this builds it in the OTHER copy, then points services.json at that copy and stops the
 * running site; keep-running.cjs starts it again from the new copy within seconds. A failed build changes nothing, is
 * written to logs\update.log, and is not retried until a newer commit arrives. One run at a time (update.lock): a run
 * asked while another builds is skipped, with a line in the log, and deploy-status asks again when the lock has gone.
 *
 * THE LOCK OF A LIVE BUILD IS NEVER TAKEN (coordinator-1206, 2026-12-06): at 18:04Z a run took the lock of one still
 * building (its build had waited 15 min in heavy-step's queue and run 19 min under load: the lock was 42 min old and read
 * as dead) and reset that run's folder under its build. Now the lock is rewritten every minute all through a run (a keeper
 * process beside each long child: clone, npm ci, the build and its queue; the settle and download waits touch it too), and
 * a lock counts as stale only when the process it names has ended (a live pid that is not a self-update counts as ended:
 * Windows reuses pids). An unreadable lock keeps the 40-minute age rule; a live self-update whose lock has not been
 * rewritten for 3 hours counts as stuck.
 *
 * The build goes through the sessions' heavy-step.cjs (HEAVY below), so it takes SERVER's turn or second lane with their
 * builds and drives, but waits for them at most 5 minutes (--wait-max 5), then builds beside them: a deploy is never half an
 * hour late behind a claimed drive (coordinator-1204, 2026-12-04). When HEAVY is missing, or is an older heavy-step that
 * does not know --wait-max, it builds at once, as before 2026-12-04, and says so in the log. (Until 2026-12-04 HEAVY named a
 * folder of a user that does not exist on SERVER, so every build skipped the turn without a word.)
 *
 * Before a switch it waits while the site is making downloads (R1205-07, wait-downloads.cjs beside this file): each site
 * process writes C:\DEBASER-TOOLS\running\<pid>.json, and the switch would end what it is making. 20 minutes at most.
 *
 * A run with a commit to build first waits while the LAST switch settles (R1206-02, 2026-12-06): until the site answers
 * /api/version with that switch's commit and its DISCOVER warm-up has finished (logs\site.warmed), or 5 minutes after the
 * switch. On 2026-12-06 a build started 23 s after a switch and the new site hung for 7 minutes.
 *
 * After a switch it asks the new site for DISCOVER's packed map once (R1130-54, Luke 2026-12-02: "Yes, add it"), so the first reader
 * does not wait for it. That never fails or delays an update: it runs after the lock is let go, and every problem is only a line in the log.
 *
 * RUNS AT ABOVE-NORMAL PRIORITY (Luke, 2026-12-06 ~18:50Z: "Above normal": rebuilds finish fastest; his games on SERVER may
 * stutter for the few minutes one runs). The task DebaserUpdate starts this at Task Scheduler's priority 7 (below normal),
 * which Windows hands down to every child; on a busy SERVER the 18:34Z run's git reset had 0.73 s of processor in 6 min. So
 * the first thing a run does is raise itself to above normal (never lowers a higher one). Windows hands only below-normal
 * and idle down to children: the children of an above-normal process start at normal, so git and npm ci run at normal
 * (never below it again), and heavy-step raises the build's own tree to above normal (its HOSTING-UPDATE watcher).
 * RUN_PRIORITY below is the one setting.
 *
 * The site's settings (server keys, the Supabase address) live in G:\DEBASER-HOST\site.env and are copied into the
 * building copy as .env.production.local before each build.
 *
 *   node self-update.cjs            the normal run
 *   node self-update.cjs --force    rebuild even when the served copy is already on origin/main
 */
const { execFileSync, spawnSync, spawn } = require('node:child_process');
const { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync, appendFileSync, statSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { join } = require('node:path');

const HOST = 'G:\\DEBASER-HOST';
const COPIES = [join(HOST, 'site'), join(HOST, 'site-b')];
const SERVICES = join(HOST, 'services.json');
const SETTINGS = join(HOST, 'site.env');
const LOG = join(HOST, 'logs', 'update.log');
const STATUS = join(HOST, 'logs', 'update-status.json');
const LOCK = process.env.DEBASER_UPDATE_LOCK_FOR_TEST || join(HOST, 'update.lock'); // the override is for the lane test only
const LOCK_TOUCH_MS = Number(process.env.DEBASER_UPDATE_LOCK_TOUCH_MS) > 0 ? Number(process.env.DEBASER_UPDATE_LOCK_TOUCH_MS) : 60 * 1000;
const LOCK_AGE_RULE_MS = 40 * 60 * 1000; // an unreadable lock only
const LOCK_STUCK_MS = 3 * 60 * 60 * 1000; // a live holder that stopped rewriting its lock
// The lane folder every session's brief names (docs/sessions.md); a real folder, not under the Claude app's Packages box.
const HEAVY = 'C:\\Users\\lukek\\AppData\\Local\\Claude-Data\\claude_pzs8sxrjxfjjc\\side-session-notes\\local_4199eda8-86da-45a4-a7de-3c7b0c1c4383\\heavy-step.cjs';
const WAIT_MAX_MIN = '5';
const REPO = 'https://github.com/SpookySweden/debaser.site.git';
const NPM = join(require('node:path').dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
const force = process.argv.includes('--force');

const log = (text) => appendFileSync(LOG, `${new Date().toISOString()} ${text}\n`);

// ---- The next build waits for the last switch to settle (R1206-02, coordinator-1206 2026-12-06) ----------------------
// On 2026-12-06 the 10:38:47Z switch was followed 23 s later by the next run's build (10:39:10Z) while the new site was still
// warming up; the site refused connections, then answered nothing, until 10:47:46Z (tunnel.log). So a run that has a commit
// to build first waits until the site serves the commit of the last switch (/api/version) and that commit's DISCOVER warm-up
// has finished (logs\site.warmed, written at the end of warmDiscover whatever happened), or until 5 minutes have passed
// since that switch. Every wait is one line in the log; it never stops an update.
const SETTLE_MAX_MS = 5 * 60 * 1000;
const SETTLE_POLL_MS = 5000;
const WARM_DONE = join(HOST, 'logs', 'site.warmed');
const SITE_VERSION = 'http://127.0.0.1:3000/api/version';

/** The whole decision, with no clock or network: status (update-status.json), now (ms), commit (what /api/version says), warmed (site.warmed). */
function decideSettle({ status, now, commit, warmed }) {
  const at = status && status.serving && status.at ? Date.parse(status.at) : NaN;
  if (!Number.isFinite(at)) return { go: true, settled: true, why: 'no switch on record' };
  const ready = commit === status.serving && warmed === status.serving;
  if (ready) return { go: true, settled: true, why: `the new site (${status.serving.slice(0, 7)}) answers and is warmed` };
  if (now - at >= SETTLE_MAX_MS) return { go: true, settled: false, why: `5 min since the switch to ${status.serving.slice(0, 7)}; building anyway (${commit === status.serving ? 'its warm-up has not finished' : 'it does not answer with its commit'})` };
  if (commit !== status.serving) return { go: false, why: `it does not answer with ${status.serving.slice(0, 7)} yet${commit ? ` (answers ${String(commit).slice(0, 7)})` : ''}` };
  return { go: false, why: 'its DISCOVER warm-up has not finished' };
}

const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
// What the served site says it is, or null (no answer in 5 s). A child node, because the update itself runs synchronously.
function siteCommitSync() {
  const js = `fetch(${JSON.stringify(SITE_VERSION)},{signal:AbortSignal.timeout(5000),cache:'no-store'}).then(r=>r.ok?r.json():null).then(b=>{process.stdout.write(b&&b.commit?String(b.commit):'')}).catch(()=>{})`;
  const r = spawnSync(process.execPath, ['-e', js], { encoding: 'utf8', timeout: 8000, windowsHide: true });
  return (r.stdout || '').trim() || null;
}
const warmedCommitSync = () => { try { return readFileSync(WARM_DONE, 'utf8').trim() || null; } catch { return null; } };
function markWarmed(target) { try { writeFileSync(WARM_DONE, String(target)); } catch { /* the next run waits at most 5 min instead */ } }

function waitForSettle({ status, now = Date.now, sleep = sleepSync, siteCommit = siteCommitSync, warmedCommit = warmedCommitSync, log: say = log, touch = () => {} }) {
  const start = now();
  let said = false;
  for (;;) {
    const d = decideSettle({ status, now: now(), commit: siteCommit(), warmed: warmedCommit() });
    if (d.go) {
      if (said) say(`waited ${Math.round((now() - start) / 1000)} s for the last switch to settle: ${d.why}`);
      return { settled: d.settled, why: d.why, waitedMs: now() - start };
    }
    if (!said) say(`waiting for the new site (${status.serving.slice(0, 7)}) to settle before building: ${d.why}; at most 5 min after the switch`);
    said = true;
    touch();
    sleep(SETTLE_POLL_MS);
  }
}
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const readJson = (file, fallback) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return fallback; } };

// ---- The lock (coordinator-1206, 2026-12-06: refreshed all through a run; stale only when its process has ended) ----------
/** Whether a pid is a running self-update (a reused pid is not). Unsure (the question fails): a live pid counts. */
function selfUpdateAlive(pid) {
  try { process.kill(pid, 0); } catch (err) { if (err.code !== 'EPERM') return false; }
  try {
    const out = execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', `(Get-CimInstance Win32_Process -Filter 'ProcessId=${Number(pid)}').CommandLine`], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
    return /self-update/i.test(out);
  } catch { return true; }
}
/** The whole decision, with no clock or process table: text (the lock's contents), ageMs (since last written; null: none). */
function decideLock({ text, ageMs, isAlive }) {
  if (ageMs === null || ageMs === undefined) return { take: true, why: 'no lock' };
  const pid = Number(String(text || '').trim());
  if (!Number.isInteger(pid) || pid <= 0) {
    return ageMs < LOCK_AGE_RULE_MS ? { take: false, why: `an unreadable lock, ${Math.round(ageMs / 60000)} min old (under 40)` } : { take: true, why: `an unreadable lock, ${Math.round(ageMs / 60000)} min old` };
  }
  if (!isAlive(pid)) return { take: true, why: `its run (pid ${pid}) has ended` };
  if (ageMs >= LOCK_STUCK_MS) return { take: true, why: `pid ${pid} lives but has not rewritten the lock for ${Math.round(ageMs / 60000)} min: stuck` };
  return { take: false, why: `pid ${pid}, alive, lock rewritten ${Math.round(ageMs / 60000)} min ago` };
}
/** A keeper process that rewrites the lock every LOCK_TOUCH_MS while this run lives and the lock still names it. Returns its stop. */
function keepLockFresh() {
  const js = `const fs=require('fs');const L=${JSON.stringify(LOCK)};const P=${process.pid};setInterval(()=>{try{process.kill(P,0)}catch(e){if(e.code!=='EPERM')process.exit(0)}try{if(fs.readFileSync(L,'utf8').trim()===String(P))fs.writeFileSync(L,String(P))}catch{}},${LOCK_TOUCH_MS})`;
  let child = null;
  try { child = spawn(process.execPath, ['-e', js], { stdio: 'ignore', windowsHide: true }); child.on('error', () => {}); } catch { return () => {}; }
  return () => { try { child.kill(); } catch { /* gone */ } };
}

/** How the last run() child ended: { status, signal, output } (the build's dead-wrapper judgement reads it). */
let lastRun = { status: null, signal: null, output: '' };
function run(cwd, command, args, env) {
  const stopKeeper = keepLockFresh(); // a clone, npm ci or the build (its heavy-step queue too) can run for longer than an hour
  let r;
  try {
    r = spawnSync(command, args, { cwd, env: { ...process.env, ...env }, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, windowsHide: true });
  } finally {
    stopKeeper();
  }
  appendFileSync(LOG, (r.stdout || '') + (r.stderr || ''));
  lastRun = { status: r.status, signal: r.signal ?? null, output: String((r.stdout || '') + (r.stderr || '')).slice(-200000) };
  return r.status === 0;
}

// ---- A build whose WRAPPER died is not a failed build (coordinator-1218, 2026-12-19) -------------------------------------------
// At 03:29:54Z a Lane 2 builder stopped every process whose command line matched 'heavy-step', and HOSTING-UPDATE (this site's
// own wrapper) went with it. `next build` ran on and finished whole, but the dead wrapper's status read as BUILD FAILED for
// c7febe51, which line 200 never tries again. Now a status that is not 0 is told apart: a DEAD WRAPPER (no ledger line for that
// HOSTING-UPDATE run, or no error in the output while .next/BUILD_ID is newer than the start) builds the same commit once more
// at once; a second failure counts as failed, as before. The first build's output is never served (a half-checked build).
const BUILD_ERROR = /Failed to compile|Build error occurred|Type error:|Module not found|SyntaxError|npm ERR!|ELIFECYCLE|Command failed/i;
/** { died, why } for a build that ended not 0. viaWrapper: it ran through heavy-step; ledgerHasRun: that wrapper left its ledger line. */
function judgeBuildFailure({ output = '', viaWrapper = false, ledgerHasRun = true, buildIdNewer = false }) {
  // An error in the output is a real failure whatever the wrapper did.
  if (BUILD_ERROR.test(String(output))) return { died: false, why: 'the output holds a build error' };
  if (viaWrapper && !ledgerHasRun) return { died: true, why: 'the wrapper (HOSTING-UPDATE) left no ledger line and the output holds no error: it was ended, not the build' };
  if (buildIdNewer) return { died: true, why: 'no error in its output and .next/BUILD_ID is newer than the start: the build finished' };
  return { died: false, why: 'no sign that the build finished and the wrapper left its ledger line' };
}
/**
 * attempt() runs one build and returns { ok, output, viaWrapper, ledgerHasRun, buildIdNewer }. Returns { ok, tries, died }.
 * clearLock() removes a heavy-step.hosting.lock whose process is gone. Never serves a build whose wrapper died.
 */
function buildWithRetry({ attempt, clearLock = () => {}, settle = () => {}, log: say = () => {} }) {
  const first = attempt();
  if (first.ok) return { ok: true, tries: 1, died: false };
  const j = judgeBuildFailure(first);
  if (!j.died) {
    say(`BUILD FAILED, a real build failure (${j.why}): not tried again`);
    return { ok: false, tries: 1, died: false };
  }
  say(`the build WRAPPER DIED, the build did not fail (${j.why}): building the same commit once more at once; the first result is not served`);
  try { clearLock(); } catch (error) { say(`could not clear the hosting lock (${error.message})`); }
  // A wrapper ended during the build leaves `next build` running on: a second build in the same folder would be refused by next's own
  // lock (.next/lock) and read as a second failure. Wait for the first to let go (at most 25 minutes), then build.
  try { settle(); } catch (error) { say(`could not wait for the first build to end (${error.message})`); }
  const second = attempt();
  if (second.ok) {
    say('the second build passed');
    return { ok: true, tries: 2, died: true };
  }
  say(`BUILD FAILED on the second try too (${judgeBuildFailure(second).died ? 'the wrapper died again' : 'a real build failure'}); counted as failed, as before`);
  return { ok: false, tries: 2, died: true };
}
/** Waits while next's build lock file exists (a build still running in that folder); at most maxMs; returns how long it waited (ms). */
function waitForBuildLock({ lockPath, maxMs = 25 * 60 * 1000, everyMs = 5000, exists = (p) => existsSync(p), sleep = sleepSync, now = Date.now, log: say = () => {} }) {
  const start = now();
  let said = false;
  while (exists(lockPath) && now() - start < maxMs) {
    if (!said) { say(`a build is still running in that folder (${lockPath} exists): waiting for it to end, 25 min at most`); said = true; }
    sleep(everyMs);
  }
  const waited = now() - start;
  if (said) say(`waited ${Math.round(waited / 1000)} s for the first build: ${exists(lockPath) ? 'it is still there, building anyway' : 'it ended'}`);
  return waited;
}
/** Removes the hosting lock when the process it names is gone; returns what it did. Nothing else is touched. */
function clearDeadHostingLock({ lockFile, alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } }, read = (f) => readFileSync(f, 'utf8'), unlink = (f) => rmSync(f, { force: true }) }) {
  let text;
  try { text = read(lockFile); } catch { return 'no lock'; }
  let pid = null;
  try { pid = Number(JSON.parse(text).pid); } catch { /* unreadable */ }
  if (!Number.isInteger(pid) || pid <= 0) return 'unreadable lock: left alone';
  if (alive(pid)) return `held by pid ${pid}, alive: left alone`;
  unlink(lockFile);
  return `cleared: pid ${pid} is gone`;
}

const RUN_PRIORITY = 'PRIORITY_ABOVE_NORMAL'; // Luke 2026-12-06: "Above normal"; 'PRIORITY_NORMAL' if his games stutter too much
/** Raises this process to RUN_PRIORITY when it runs lower (the task's priority 7 is below normal); its children then start at normal, not below. */
function runAboveNormal() {
  const os = require('node:os');
  const TARGET = os.constants.priority[RUN_PRIORITY];
  try {
    const was = os.getPriority(0);
    if (was > TARGET) { os.setPriority(0, TARGET); return { was, now: os.getPriority(0) }; }
    return { was, now: was };
  } catch (e) {
    return { was: null, now: null, why: e.message };
  }
}

function main() {
  let switched = false;
  // One run at a time: a lock is taken over only when the run it names has ended (decideLock above).
  let lockAge = null;
  let lockText = '';
  try { lockAge = Date.now() - statSync(LOCK).mtimeMs; lockText = readFileSync(LOCK, 'utf8'); } catch { /* no lock */ }
  const lockSays = decideLock({ text: lockText, ageMs: lockAge, isAlive: selfUpdateAlive });
  if (!lockSays.take) return log(`asked while a build runs (update.lock: ${lockSays.why}): skipped; that build finishes first`);
  if (lockAge !== null) log(`update.lock taken over: ${lockSays.why}`);
  writeFileSync(LOCK, String(process.pid));
  try {
    const services = readJson(SERVICES, []);
    const site = services.find((s) => s.name === 'site');
    if (!site) return log('no "site" in services.json; nothing to update');
    const served = COPIES.find((c) => c.toLowerCase() === String(site.cwd).toLowerCase()) ?? COPIES[0];
    const other = COPIES.find((c) => c !== served);

    git(served, 'fetch', '-q', 'origin', 'main');
    let target = git(served, 'rev-parse', 'origin/main');
    const current = git(served, 'rev-parse', 'HEAD');
    const status = readJson(STATUS, {});
    if (!force && target === current) return;
    if (!force && status.failed === target) return; // this commit already failed; wait for a newer one

    // IN BUNDLES (2027-01-02, bundle-wait.cjs beside this file): at most one switch every 30 minutes, then the newest main.
    if (!force) {
      try {
        const bundle = require(join(HOST, 'bundle-wait.cjs'));
        if (bundle.waitForBundle({ host: HOST, lastAt: status.failed ? 0 : Date.parse(status.at), log, touch: () => writeFileSync(LOCK, String(process.pid)) })) {
          git(served, 'fetch', '-q', 'origin', 'main');
          target = git(served, 'rev-parse', 'origin/main');
        }
      } catch (error) {
        log(`bundle wait skipped: ${error.message}`);
      }
    }

    // R1206-02: not while the last switch is still settling (the new site answering and warmed, or 5 min after it).
    waitForSettle({ status, touch: () => writeFileSync(LOCK, String(process.pid)) });

    log(`main is ${target.slice(0, 7)}, serving ${current.slice(0, 7)} from ${served}; building in ${other}`);
    if (!existsSync(join(other, '.git'))) {
      if (!run(HOST, 'git', ['clone', '-q', '--branch', 'main', REPO, other])) throw new Error('clone failed');
    }
    git(other, 'fetch', '-q', 'origin', 'main');
    git(other, 'reset', '-q', '--hard', target); // a build copy, never edited by hand
    git(other, 'clean', '-q', '-fd', '-e', 'node_modules', '-e', '.next', '-e', '.env.production.local');

    // Packages: reinstall only when the lock file changed since the last install in this copy.
    const lockHash = createHash('sha256').update(readFileSync(join(other, 'package-lock.json'))).digest('hex');
    const stamp = join(other, 'node_modules', '.debaser-lock-hash');
    if (!existsSync(stamp) || readFileSync(stamp, 'utf8') !== lockHash) {
      log('installing packages (npm ci)');
      if (!run(other, process.execPath, [NPM, 'ci', '--no-audit', '--no-fund'], {})) throw new Error('npm ci failed');
      writeFileSync(stamp, lockHash);
    }

    copyFileSync(SETTINGS, join(other, '.env.production.local'));
    const env = { DEBASER_BUILD_COMMIT: target, DEBASER_HOST: 'pc', NEXT_TELEMETRY_DISABLED: '1' };
    // Through heavy-step only when it knows --wait-max (an older one refuses the flag, exit 2, which would read as a failed
    // build); otherwise at once, as before, said in the log so a bypass is never silent again.
    let knowsWaitMax = false;
    try { knowsWaitMax = readFileSync(HEAVY, 'utf8').includes("'--wait-max'"); } catch { /* not there */ }
    if (!existsSync(HEAVY)) log(`HEAVY not found at ${HEAVY}: built at once`);
    else if (!knowsWaitMax) log(`HEAVY at ${HEAVY} does not know --wait-max: built at once`);
    const HEAVY_DIR = require('node:path').dirname(HEAVY);
    const HOSTING_LOCK = join(HEAVY_DIR, 'heavy-step.hosting.lock');
    const attempt = () => {
      const started = Date.now();
      const ok = knowsWaitMax
        ? run(other, process.execPath, [HEAVY, 'HOSTING-UPDATE', '--wait-max', WAIT_MAX_MIN, '--', process.execPath, NPM, 'run', 'build'], env)
        : run(other, process.execPath, [NPM, 'run', 'build'], env);
      let buildIdNewer = false;
      try { buildIdNewer = statSync(join(other, '.next', 'BUILD_ID')).mtimeMs > started; } catch { /* no build id */ }
      let ledgerHasRun = true;
      if (knowsWaitMax && !ok) {
        try {
          const lines = readFileSync(join(HEAVY_DIR, 'heavy-step.ledger.jsonl'), 'utf8').split('\n').slice(-400);
          ledgerHasRun = lines.some((l) => { try { const r = JSON.parse(l); return r.who === 'HOSTING-UPDATE' && Date.parse(r.ended || r.started || r.asked) >= started - 2000; } catch { return false; } });
        } catch { ledgerHasRun = true; /* cannot read it: do not call a wrapper dead on that */ }
      }
      return { ok, output: lastRun.output, viaWrapper: knowsWaitMax, ledgerHasRun, buildIdNewer };
    };
    try { const left = clearDeadHostingLock({ lockFile: HOSTING_LOCK }); if (!/^no lock/.test(left)) log(`hosting lock: ${left}`); } catch { /* the next run copes */ }
    const built = buildWithRetry({ attempt, log, settle: () => waitForBuildLock({ lockPath: join(other, '.next', 'lock'), log }), clearLock: () => log(`hosting lock: ${clearDeadHostingLock({ lockFile: HOSTING_LOCK })}`) });
    if (!built.ok) {
      writeFileSync(STATUS, JSON.stringify({ failed: target, at: new Date().toISOString(), serving: current }, null, 1));
      return log(`BUILD FAILED for ${target.slice(0, 7)}; still serving ${current.slice(0, 7)}`);
    }

    // KEEP THE OLD PIECES (TOOLING-1218, 2026-12-19): a tab opened before this switch loads its later pieces (/_next/static/...) from the
    // new site, which would answer 404 for what only the build now serving has. Copy those into the new copy BEFORE the start (Next lists
    // the folder once, when it starts: proved on a scratch pair). 48 h by each file's own time, 400 MB, never overwrites, deletes
    // nothing; the log line says how many files and MB. A failure only logs: the switch always goes on.
    try {
      require(join(HOST, 'carry-static.cjs')).carryStatic({ from: join(served, '.next', 'static'), to: join(other, '.next', 'static'), log });
    } catch (error) {
      log(`carry-static skipped: ${error.message}`);
    }

    // R1205-07: stopping the site ends any download it is making, so first wait while it says some are running
    // (wait-downloads.cjs: 20 minutes at most, a stale file or a dead site counts as none, every wait logged).
    try {
      require(join(HOST, 'wait-downloads.cjs')).waitForDownloads({ log, touch: () => writeFileSync(LOCK, String(process.pid)) });
    } catch (error) {
      log(`download wait skipped: ${error.message}`);
    }

    // Switch: point "site" at the new copy, then stop the running one; keep-running starts the new one.
    site.cwd = other;
    writeFileSync(SERVICES, JSON.stringify(services, null, 2) + '\n');
    // A planned switch: keep-running starts the new copy at once instead of backing off as after a failure.
    writeFileSync(join(HOST, 'logs', 'site.switching'), target);
    spawnSync('powershell.exe', ['-NoProfile', '-Command',
      "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*next*start*-p*3000*' } | ForEach-Object { taskkill /PID $_.ProcessId /T /F | Out-Null }"], { windowsHide: true });
    writeFileSync(STATUS, JSON.stringify({ serving: target, from: other, at: new Date().toISOString() }, null, 1));
    log(`switched to ${target.slice(0, 7)} (${other})`);
    switched = true;
  } catch (error) {
    log(`UPDATE STOPPED: ${error.message}`);
  } finally {
    rmSync(LOCK, { force: true });
  }
  return switched;
}

/**
 * One GET of DISCOVER's map on the site that has just been switched to: the first ask after a start builds the map and starts packing it
 * (app/lib/tag-station/graph-answer.ts), which a reader would otherwise wait for. Waits up to 3 minutes for the new site to answer, asks
 * for brotli like a browser, then once more a few seconds later (the pack is made after the first answer). Only log lines; never throws.
 */
async function warmDiscover(target) {
  const url = 'http://127.0.0.1:3000/api/tag-station/graph';
  const say = (text) => log(`warm DISCOVER (${target.slice(0, 7)}): ${text}`);
  try {
    const until = Date.now() + 3 * 60 * 1000;
    for (;;) {
      try {
        const first = Date.now();
        const res = await fetch(url, { headers: { 'Accept-Encoding': 'br' }, signal: AbortSignal.timeout(60_000) });
        const bytes = (await res.arrayBuffer()).byteLength;
        say(`asked ${res.status} in ${Date.now() - first} ms, ${bytes} bytes`);
        if (res.status === 200) break;
      } catch (error) {
        if (Date.now() > until) return say(`gave up: ${error.message}`);
      }
      if (Date.now() > until) return say('gave up: the new site did not answer in time');
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
    await new Promise((resolve) => setTimeout(resolve, 5000));
    const second = Date.now();
    const again = await fetch(url, { headers: { 'Accept-Encoding': 'br' }, signal: AbortSignal.timeout(60_000) });
    const encoding = again.headers.get('content-encoding');
    await again.arrayBuffer();
    say(`asked again ${again.status} in ${Date.now() - second} ms, ${encoding === 'br' ? 'packed' : 'not packed yet'}`);
  } catch (error) {
    say(`stopped: ${error.message}`);
  } finally {
    markWarmed(target); // done, given up or stopped: the next run need not wait for it any more
  }
}

module.exports = { judgeBuildFailure, buildWithRetry, clearDeadHostingLock, waitForBuildLock, decideSettle, waitForSettle, markWarmed, SETTLE_MAX_MS, decideLock, selfUpdateAlive, keepLockFresh, run, LOCK_STUCK_MS, runAboveNormal };

// Only when run as the program (the DebaserUpdate task, deploy-status), never when a check loads the settle rule.
if (require.main === module) {
  runAboveNormal();
  if (main()) {
    const target = readJson(STATUS, {}).serving;
    if (target) warmDiscover(String(target));
  }
}
