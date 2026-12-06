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
 * The site's settings (server keys, the Supabase address) live in G:\DEBASER-HOST\site.env and are copied into the
 * building copy as .env.production.local before each build.
 *
 *   node self-update.cjs            the normal run
 *   node self-update.cjs --force    rebuild even when the served copy is already on origin/main
 */
const { execFileSync, spawnSync } = require('node:child_process');
const { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync, appendFileSync, statSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { join } = require('node:path');

const HOST = 'G:\\DEBASER-HOST';
const COPIES = [join(HOST, 'site'), join(HOST, 'site-b')];
const SERVICES = join(HOST, 'services.json');
const SETTINGS = join(HOST, 'site.env');
const LOG = join(HOST, 'logs', 'update.log');
const STATUS = join(HOST, 'logs', 'update-status.json');
const LOCK = join(HOST, 'update.lock');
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

function run(cwd, command, args, env) {
  const r = spawnSync(command, args, { cwd, env: { ...process.env, ...env }, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, windowsHide: true });
  appendFileSync(LOG, (r.stdout || '') + (r.stderr || ''));
  return r.status === 0;
}

function main() {
  let switched = false;
  // One run at a time; a lock older than 40 minutes is a run that died.
  let lockAge = null;
  try { lockAge = Date.now() - statSync(LOCK).mtimeMs; } catch { /* no lock */ }
  if (lockAge !== null && lockAge < 40 * 60 * 1000) {
    let holder = '?';
    try { holder = readFileSync(LOCK, 'utf8').trim() || '?'; } catch { /* gone just now */ }
    return log(`asked while a build runs (update.lock, pid ${holder}, ${Math.round(lockAge / 60000)} min old): skipped; that build finishes first`);
  }
  writeFileSync(LOCK, String(process.pid));
  try {
    const services = readJson(SERVICES, []);
    const site = services.find((s) => s.name === 'site');
    if (!site) return log('no "site" in services.json; nothing to update');
    const served = COPIES.find((c) => c.toLowerCase() === String(site.cwd).toLowerCase()) ?? COPIES[0];
    const other = COPIES.find((c) => c !== served);

    git(served, 'fetch', '-q', 'origin', 'main');
    const target = git(served, 'rev-parse', 'origin/main');
    const current = git(served, 'rev-parse', 'HEAD');
    const status = readJson(STATUS, {});
    if (!force && target === current) return;
    if (!force && status.failed === target) return; // this commit already failed; wait for a newer one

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
    const build = knowsWaitMax
      ? run(other, process.execPath, [HEAVY, 'HOSTING-UPDATE', '--wait-max', WAIT_MAX_MIN, '--', process.execPath, NPM, 'run', 'build'], env)
      : run(other, process.execPath, [NPM, 'run', 'build'], env);
    if (!build) {
      writeFileSync(STATUS, JSON.stringify({ failed: target, at: new Date().toISOString(), serving: current }, null, 1));
      return log(`BUILD FAILED for ${target.slice(0, 7)}; still serving ${current.slice(0, 7)}`);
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

module.exports = { decideSettle, waitForSettle, markWarmed, SETTLE_MAX_MS };

// Only when run as the program (the DebaserUpdate task, deploy-status), never when a check loads the settle rule.
if (require.main === module) {
  if (main()) {
    const target = readJson(STATUS, {}).serving;
    if (target) warmDiscover(String(target));
  }
}
