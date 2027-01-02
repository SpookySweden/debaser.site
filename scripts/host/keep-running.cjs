/*
 * Keeps the PC-hosted site's programs running (SPEC-self-hosting.md): starts each one listed in
 * G:\DEBASER-HOST\services.json, restarts it when it stops (waiting 5 s, doubling to at most 60 s while it keeps failing
 * quickly), and writes each one's output to G:\DEBASER-HOST\logs\<name>.log (moved to <name>.old.log past 10 MB).
 * Started hidden at Windows sign-in by the scheduled task "DebaserHost" (start-hidden.vbs). Only one copy runs: a second
 * one finds the guard port taken and leaves.
 *
 * services.json: [{ "name": "tunnel", "cwd": "...", "command": "C:\\...\\cloudflared.exe", "args": [...] }, ...]
 * The file is read again before each restart, so a changed command takes effect the next time that program restarts.
 *
 * It also watches Docker (the database, sign-in and files), which it does not start itself: Docker Desktop starts at
 * sign-in on its own. On 2026-11-18 Docker stopped at 18:58 UTC with nothing in its log, the PC stayed on, and
 * api.debaser.site answered 502 for three hours because nothing here looked. Now, once a minute, it asks the API
 * gateway (127.0.0.1:8000) for anything at all - a 401 without a key is an answer. After 3 misses in a row it acts:
 *   - the Docker engine answers  -> `docker compose up -d` in G:\DEBASER-HOST\supabase (starts what is stopped, no more)
 *   - the engine does not answer -> stop Docker Desktop, `wsl --shutdown`, wait 40 s, start Docker Desktop again.
 * That second recipe is the one that worked by hand that night: started on its own, Docker failed to attach its
 * disk with ERROR_NO_SYSTEM_RESOURCES until WSL had been shut down and given time to let go of it.
 * It waits 10 minutes after it starts (Docker is still coming up after sign-in), 5 after each attempt (doubling to 30 minutes while attempts keep failing), and
 * every step goes to logs\keep-running.log as "docker ...". A file named docker.paused in G:\DEBASER-HOST stops the
 * watch (for when Docker is quit on purpose); delete it to resume.
 *
 * And it watches the site itself, which can hang while its program stays alive (port taken, nothing answering), where
 * the restart above never fires. Once a minute it asks 127.0.0.1:<the site's port>/api/version; 3 misses in a row end
 * the site's own process tree and the restart above starts it again. Misses don't count for 10 minutes after each start,
 * while logs\site.switching (a planned switch) is there, or while a file named site.paused is in G:\DEBASER-HOST. After
 * an attempt it waits 5 minutes, doubling to 30 while attempts keep failing. Its lines go to keep-running.log as "site ...".
 *
 * And it watches the file store (pictures, avatars, uploads: Supabase storage, whose files live on the I: drive). On
 * 2026-12-05 the I: drive was dismounted and remounted at 20:01Z; Docker kept its old handle and every file read failed
 * (EINVAL) while the database and the site still answered, so nothing above saw it. Every 5 minutes it reads one known
 * small public file through 127.0.0.1:8000/storage/v1. A server error, no answer in 10 s or a refused connection is a
 * miss; 3 in a row raise an alert: a line in the coordinator's alert file (step-limits.json "alertFile" in the lane
 * folder; logs\store-alert.md when that can't be read) and a pop-up on SERVER (msg.exe). While it stays down the alert
 * repeats at most once an hour; when the file reads again, one "back" line. A 400 or 404 (the probe file itself gone) is
 * one note, not an alarm. It ALERTS ONLY: it changes nothing. Docker being down is the docker watch's business: while the
 * API gateway itself does not answer, or docker.paused is there, its minutes don't count. Quiet for 10 minutes after it
 * starts. A file named store.paused in G:\DEBASER-HOST stops it. Its lines go to keep-running.log as "store ...".
 * The pop-up is for the first alert and the "back" line only (SERVER's screen is Luke's); the hourly repeat is a line.
 *
 * And it fixes the one outage it knows (coordinator-1206, plan-auto-remount.md): when the probe is down AND Docker's link
 * to I: is stale ("Invalid argument" from `docker exec supabase-storage ls /var/lib/storage`) AND Windows still reads
 * I:\DEBASER\files, it alerts, re-attaches the drive inside Docker Desktop (remount-i.sh beside this file, fingerprint
 * checked, piped into `wsl -d docker-desktop -u root sh -s`), checks the link reads again, and only then restarts the
 * storage container (never before: on 2026-12-06 13:10Z a restart on the stale link failed and took storage down), then
 * waits up to 2 minutes for the probe file to read. At most once an hour (logs\store-fix.json keeps the time across
 * restarts). Two failed fixes in a row write logs\store-fix.stopped and stop it trying (one alert says how to clear it);
 * a good read clears the count. Any other storage failure (no stale sign) only alerts; no I: on Windows only alerts.
 */
const { spawn } = require('node:child_process');
const { appendFileSync, existsSync, readFileSync, renameSync, rmSync, statSync } = require('node:fs');
const { createServer } = require('node:net');
const { join } = require('node:path');

const HOST = 'G:\\DEBASER-HOST';
const LOGS = join(HOST, 'logs');
const LIST = join(HOST, 'services.json');
const GUARD_PORT = 38917;
const MAX_LOG = 10 * 1024 * 1024;

function log(name, text) {
  const file = join(LOGS, `${name}.log`);
  try {
    if (existsSync(file) && statSync(file).size > MAX_LOG) renameSync(file, join(LOGS, `${name}.old.log`));
    appendFileSync(file, text);
  } catch { /* a log that can't be written must not stop the program it describes */ }
}
const stamp = () => new Date().toISOString();

function services() {
  return JSON.parse(readFileSync(LIST, 'utf8'));
}

// The program each service runs now and when it started (the site watch reads the site's).
const RUNNING = {};

/*
 * HOW SOON A STOPPED PROGRAM IS STARTED AGAIN. One that ran ten minutes: at once. One that keeps dying: 10, 20, 40, 60 s and
 * then 2, 4, 8, 16, every 30 minutes (2027-01-02: one was started 7,568 times, each minute for ten days, for nothing).
 * The site and the tunnel are never left longer than a minute: half an hour there is the site gone.
 */
const SOON = ['tunnel', 'site'];
function nextDelay(name, ranMs, delay) {
  if (ranMs > 10 * 60 * 1000) return 5000;
  if (delay < 60000) return Math.min(delay * 2, 60000);
  return SOON.includes(name) ? 60000 : Math.min(delay * 2, 30 * 60 * 1000);
}

function run(name, delay = 5000) {
  const svc = services().find((s) => s.name === name);
  if (!svc) return log('keep-running', `${stamp()} ${name}: no longer listed, not restarted\n`);
  const started = Date.now();
  log('keep-running', `${stamp()} starting ${name}\n`);
  const child = spawn(svc.command, svc.args || [], { cwd: svc.cwd || HOST, env: { ...process.env, ...(svc.env || {}) }, windowsHide: true });
  RUNNING[name] = { child, started };
  child.stdout.on('data', (d) => log(name, d.toString()));
  child.stderr.on('data', (d) => log(name, d.toString()));
  child.on('error', (e) => log('keep-running', `${stamp()} ${name}: could not start: ${e.message}\n`));
  child.on('close', (code) => {
    // A planned switch (self-update.cjs leaves `<name>.switching` before stopping it) starts again at once and is not a
    // failure. Otherwise a program that ran for 10 minutes before stopping starts again quickly; one failing at once backs off.
    const planned = join(LOGS, `${name}.switching`);
    if (existsSync(planned)) {
      try { rmSync(planned, { force: true }); } catch { /* the restart matters more than the note */ }
      log('keep-running', `${stamp()} ${name} stopped for a planned switch; starting again now\n`);
      setTimeout(() => run(name, 5000), 500);
      return;
    }
    const next = nextDelay(name, Date.now() - started, delay);
    log('keep-running', `${stamp()} ${name} stopped (code ${code}); restarting in ${next / 1000} s\n`);
    setTimeout(() => run(name, next), next);
  });
}

// ---- Docker watch -------------------------------------------------------------------------------------------------
const DOCKER = {
  probe: 'http://127.0.0.1:8000/auth/v1/health',
  everyMs: 60 * 1000,
  startupMs: 10 * 60 * 1000, // after Windows sign-in Docker Desktop and 11 containers come up slowly; leave them be
  graceMs: 5 * 60 * 1000,
  maxQuietMs: 30 * 60 * 1000,
  missesBeforeActing: 3,
  cli: 'C:\\Program Files\\Docker\\Docker\\resources\\bin\\docker.exe',
  desktop: 'C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe',
  compose: join(HOST, 'supabase'),
  paused: join(HOST, 'docker.paused'),
};

/**
 * The watch's whole decision, with no clock or network of its own so a check can drive it.
 * state: { misses, attempts, quietUntil }; answered: did the gateway answer this minute; now: ms.
 * Returns the next state and whether to act ('recover') this minute.
 */
function decideDocker(state, answered, now) {
  if (answered) return { state: { misses: 0, attempts: 0, quietUntil: state.quietUntil }, act: null };
  if (now < state.quietUntil) return { state, act: null }; // starting up, or a recovery still settling
  const misses = state.misses + 1;
  if (misses < DOCKER.missesBeforeActing) return { state: { ...state, misses }, act: null };
  const attempts = state.attempts + 1;
  const quiet = Math.min(DOCKER.graceMs * 2 ** (attempts - 1), DOCKER.maxQuietMs);
  return { state: { misses: 0, attempts, quietUntil: now + quiet }, act: 'recover' };
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// Runs a program without blocking the loop (the services' output keeps being logged meanwhile).
function exec(command, args, { cwd, timeoutMs = 60 * 1000 } = {}) {
  return new Promise((done) => {
    let out = '';
    let child;
    try {
      child = spawn(command, args, { cwd: cwd || HOST, windowsHide: true });
    } catch (e) {
      return done({ code: -1, out: e.message });
    }
    const timer = setTimeout(() => { out += ' (timed out)'; child.kill(); }, timeoutMs);
    child.stdout?.on('data', (d) => { out += d; });
    child.stderr?.on('data', (d) => { out += d; });
    child.on('error', (e) => { clearTimeout(timer); done({ code: -1, out: e.message }); });
    child.on('close', (code) => { clearTimeout(timer); done({ code, out: out.replace(/\0/g, '').trim() }); });
  });
}

async function gatewayAnswers() {
  try {
    const r = await fetch(DOCKER.probe, { signal: AbortSignal.timeout(10 * 1000) });
    return r.status < 500; // 401 (no key) is the gateway answering; a 502/503 is it with nothing behind it
  } catch {
    return false; // refused or timed out: nothing is listening
  }
}

/**
 * Does `docker info --format {{.ServerVersion}}` say the engine is up? Only a version number counts. On 2026-11-29
 * Docker Desktop failed to start and the command exited 0 printing "Error response from daemon: Docker Desktop is
 * unable to start"; the watch took that for a working engine and only ran `compose up` (which failed) until the
 * coordinator restarted Docker Desktop by hand.
 */
function engineAnswers({ code, out }) {
  return code === 0 && /^\d+\.\d+/.test(String(out).trim()) && !/error|unable/i.test(String(out));
}

async function recoverDocker() {
  const engine = await exec(DOCKER.cli, ['info', '--format', '{{.ServerVersion}}'], { timeoutMs: 30 * 1000 });
  if (engineAnswers(engine)) {
    log('keep-running', `${stamp()} docker: engine ${engine.out} answers; starting the stopped containers\n`);
    const up = await exec(DOCKER.cli, ['compose', 'up', '-d'], { cwd: DOCKER.compose, timeoutMs: 5 * 60 * 1000 });
    return log('keep-running', `${stamp()} docker: compose up -d exited ${up.code}\n`);
  }
  log('keep-running', `${stamp()} docker: engine not answering (${engine.out || 'no output'}); restarting Docker Desktop (WSL shut down first)\n`);
  for (const image of ['Docker Desktop.exe', 'com.docker.backend.exe', 'com.docker.build.exe', 'docker-agent.exe']) {
    await exec('taskkill', ['/IM', image, '/T', '/F'], { timeoutMs: 30 * 1000 });
  }
  await sleep(3000);
  const wsl = await exec('wsl.exe', ['--shutdown'], { timeoutMs: 2 * 60 * 1000 });
  log('keep-running', `${stamp()} docker: wsl --shutdown exited ${wsl.code}\n`);
  await sleep(40 * 1000); // 20 s was not enough on 2026-11-29 (Docker Desktop then "unable to start"); 40 s worked
  try {
    spawn(DOCKER.desktop, [], { detached: true, stdio: 'ignore' }).unref();
    log('keep-running', `${stamp()} docker: Docker Desktop started; checking again in ${DOCKER.graceMs / 60000} min or more\n`);
  } catch (e) {
    log('keep-running', `${stamp()} docker: could not start Docker Desktop: ${e.message}\n`);
  }
}

function watchDocker() {
  let state = { misses: 0, attempts: 0, quietUntil: Date.now() + DOCKER.startupMs };
  let wasDown = false;
  let pausedSaid = false;
  const tick = async () => {
    try {
      if (existsSync(DOCKER.paused)) {
        if (!pausedSaid) log('keep-running', `${stamp()} docker: watch paused (docker.paused is there)\n`);
        pausedSaid = true;
        return;
      }
      if (pausedSaid) log('keep-running', `${stamp()} docker: watch resumed\n`);
      pausedSaid = false;
      const answered = await gatewayAnswers();
      if (answered && wasDown) log('keep-running', `${stamp()} docker: the API answers again\n`);
      if (!answered && !wasDown) log('keep-running', `${stamp()} docker: the API at ${DOCKER.probe} does not answer\n`);
      wasDown = !answered;
      const next = decideDocker(state, answered, Date.now());
      state = next.state;
      if (next.act === 'recover') {
        log('keep-running', `${stamp()} docker: down for ${DOCKER.missesBeforeActing} checks in a row; attempt ${state.attempts}\n`);
        await recoverDocker();
      }
    } catch (e) {
      log('keep-running', `${stamp()} docker: watch error: ${e.message}\n`);
    } finally {
      setTimeout(tick, DOCKER.everyMs);
    }
  };
  setTimeout(tick, DOCKER.everyMs);
}

// ---- Site watch -------------------------------------------------------------------------------------------------
// The site's program can hang and stay alive (its port taken, nothing answering): the restart above only sees an exit.
// Once a minute it asks the site itself, on 127.0.0.1 (never through the tunnel, so a Cloudflare outage is not the site
// down), for /api/version. Three misses in a row end the site's own process tree, and the restart above starts it again.
const SITE = {
  name: 'site',
  path: '/api/version',
  everyMs: 60 * 1000,
  timeoutMs: 10 * 1000,
  // After each (re)start misses don't count for 10 min. 3 would be enough for `next start` ("Ready in" under 6 s), but
  // on 2026-12-06 the 10:38:46Z switch refused connections to 10:40 and then took them without answering to 10:47:46
  // (tunnel.log), and came good by itself; a shorter quiet would have ended it mid-recovery.
  startupMs: 10 * 60 * 1000,
  graceMs: 5 * 60 * 1000,
  maxQuietMs: 30 * 60 * 1000,
  missesBeforeActing: 3,
  switching: join(LOGS, 'site.switching'), // self-update.cjs's planned-switch note
  paused: join(HOST, 'site.paused'),
};

/**
 * The site watch's whole decision, with no clock or network of its own so a check can drive it.
 * state: { misses, attempts, quietUntil }; answered: did /api/version answer this minute; now: ms;
 * startedAt: when the site's program last started; switching / paused: the planned-switch note, site.paused.
 */
function decideSite(state, answered, now, { startedAt = 0, switching = false, paused = false } = {}) {
  if (switching || paused) return { state: { ...state, misses: 0 }, act: null };
  if (answered) return { state: { misses: 0, attempts: 0, quietUntil: state.quietUntil }, act: null };
  if (now < startedAt + SITE.startupMs) return { state, act: null };
  if (now < state.quietUntil) return { state, act: null };
  const misses = state.misses + 1;
  if (misses < SITE.missesBeforeActing) return { state: { ...state, misses }, act: null };
  const attempts = state.attempts + 1;
  const quiet = Math.min(SITE.graceMs * 2 ** (attempts - 1), SITE.maxQuietMs);
  return { state: { misses: 0, attempts, quietUntil: now + quiet }, act: 'restart' };
}

// Does the site on 127.0.0.1:<port> answer /api/version with its commit? A 502, a page without a commit, a refused
// connection or no answer inside the timeout are all "no".
async function siteAnswers(port, timeoutMs = SITE.timeoutMs) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}${SITE.path}`, { signal: AbortSignal.timeout(timeoutMs), cache: 'no-store' });
    if (!r.ok) return false;
    const body = await r.json();
    return !!body && typeof body === 'object' && 'commit' in body;
  } catch {
    return false;
  }
}

// The site's port, from its `-p N` in services.json (3000 when it can't be read).
function sitePort() {
  try {
    const args = (services().find((s) => s.name === SITE.name) || {}).args || [];
    const i = args.indexOf('-p');
    const p = i >= 0 ? Number(args[i + 1]) : NaN;
    return Number.isInteger(p) && p > 0 ? p : 3000;
  } catch {
    return 3000;
  }
}

function watchSite() {
  let state = { misses: 0, attempts: 0, quietUntil: 0 };
  let wasDown = false;
  let quietSaid = '';
  const tick = async () => {
    try {
      const switching = existsSync(SITE.switching);
      const paused = existsSync(SITE.paused);
      const why = paused ? 'site.paused is there' : switching ? 'a planned switch is under way' : '';
      if (why && why !== quietSaid) log('keep-running', `${stamp()} site: watch quiet (${why})\n`);
      if (!why && quietSaid) log('keep-running', `${stamp()} site: watch resumed\n`);
      quietSaid = why;
      if (why) { state = decideSite(state, false, Date.now(), { switching, paused }).state; return; }
      const run = RUNNING[SITE.name];
      const port = sitePort();
      const answered = await siteAnswers(port);
      if (answered && wasDown) log('keep-running', `${stamp()} site: answers again\n`);
      if (!answered && !wasDown) log('keep-running', `${stamp()} site: 127.0.0.1:${port}${SITE.path} does not answer\n`);
      wasDown = !answered;
      const next = decideSite(state, answered, Date.now(), { startedAt: run ? run.started : 0 });
      state = next.state;
      if (next.act === 'restart') {
        if (run && run.child && run.child.pid && run.child.exitCode === null) {
          log('keep-running', `${stamp()} site: no answer for ${SITE.missesBeforeActing} checks in a row; ending its process tree (pid ${run.child.pid}) so it starts again, attempt ${state.attempts}\n`);
          const r = await exec('taskkill', ['/PID', String(run.child.pid), '/T', '/F'], { timeoutMs: 30 * 1000 });
          log('keep-running', `${stamp()} site: taskkill exited ${r.code}\n`);
        } else {
          log('keep-running', `${stamp()} site: no answer for ${SITE.missesBeforeActing} checks in a row, and no running program of mine to end (attempt ${state.attempts})\n`);
        }
      }
    } catch (e) {
      log('keep-running', `${stamp()} site: watch error: ${e.message}\n`);
    } finally {
      setTimeout(tick, SITE.everyMs);
    }
  };
  setTimeout(tick, SITE.everyMs);
}

// ---- File-store probe (alert only) ------------------------------------------------------------------------------
const STORE = {
  url: 'http://127.0.0.1:8000/storage/v1/object/public/avatars/6d89898c-7aa3-47e1-9093-306faeac8679/probe-1794540421869.png',
  everyMs: 5 * 60 * 1000,
  timeoutMs: 10 * 1000,
  startupMs: 10 * 60 * 1000,
  missesBeforeAlert: 3,
  repeatMs: 60 * 60 * 1000,
  limits: 'C:\\Users\\lukek\\AppData\\Local\\Claude-Data\\claude_pzs8sxrjxfjjc\\side-session-notes\\local_4199eda8-86da-45a4-a7de-3c7b0c1c4383\\step-limits.json',
  fallbackAlert: join(LOGS, 'store-alert.md'),
  paused: join(HOST, 'store.paused'),
  fix: 'G:\\DEBASER-HOST\\remount-i.sh',
};

/**
 * The probe's whole decision, with no clock or network of its own so a check can drive it.
 * state: { misses, down, alertAt, noted }; result: 'ok' (the file read), 'gone' (400/404: storage answers, the probe
 * file is missing), 'miss' (5xx, timeout, refused), 'skip' (docker's business, paused, starting up: changes nothing).
 * Returns the next state and the acts for this look: 'alert', 'repeat', 'back', 'note'.
 */
function decideStore(state, result, now) {
  const acts = [];
  if (result === 'skip') return { state, acts };
  if (result === 'ok' || result === 'gone') {
    if (state.down) acts.push('back');
    if (result === 'gone' && !state.noted) acts.push('note');
    return { state: { misses: 0, down: false, alertAt: 0, noted: result === 'gone' ? true : false }, acts };
  }
  const misses = state.misses + 1;
  if (misses < STORE.missesBeforeAlert) return { state: { ...state, misses }, acts };
  if (!state.down) return { state: { ...state, misses, down: true, alertAt: now }, acts: ['alert'] };
  if (now - state.alertAt >= STORE.repeatMs) return { state: { ...state, misses, alertAt: now }, acts: ['repeat'] };
  return { state: { ...state, misses }, acts };
}

// One read of the probe file: 'ok', 'gone' or 'miss', and what was seen.
async function storeRead(url = STORE.url, timeoutMs = STORE.timeoutMs) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), cache: 'no-store' });
    const body = await r.arrayBuffer().catch(() => new ArrayBuffer(0));
    if (r.status === 200 && body.byteLength > 0) return { result: 'ok', seen: `200, ${body.byteLength} bytes` };
    if (r.status === 400 || r.status === 404) return { result: 'gone', seen: String(r.status) };
    return { result: 'miss', seen: `HTTP ${r.status}` };
  } catch (e) {
    return { result: 'miss', seen: (e && e.name === 'TimeoutError') ? `no answer in ${timeoutMs / 1000} s` : `no connection (${(e && e.cause && e.cause.code) || (e && e.message) || 'error'})` };
  }
}

// The coordinator's alert file (step-limits.json "alertFile"), else logs\store-alert.md.
function storeAlertFile(limits = STORE.limits) {
  try { const f = JSON.parse(readFileSync(limits, 'utf8')).alertFile; if (f && typeof f === 'string') return f; } catch { /* below */ }
  return STORE.fallbackAlert;
}

function storeAlert(text, { popup = false } = {}) {
  log('keep-running', `${stamp()} store: ${text}\n`);
  const line = `- ${new Date().toISOString().slice(0, 19)}Z keep-running: ${text}\n`;
  try { appendFileSync(storeAlertFile(), line); } catch { try { appendFileSync(STORE.fallbackAlert, line); } catch { /* the log has it */ } }
  if (popup) {
    try { spawn('msg.exe', ['*', `DEBASER: ${text}`.slice(0, 250)], { windowsHide: true, stdio: 'ignore' }).on('error', () => {}); } catch { /* the log has it */ }
  }
}

function watchStore() {
  const started = Date.now();
  let state = { misses: 0, down: false, alertAt: 0, noted: false };
  let skipSaid = '';
  let missSaid = false;
  const tick = async () => {
    try {
      let skip = '';
      if (Date.now() < started + STORE.startupMs) skip = 'starting up';
      else if (existsSync(STORE.paused)) skip = 'store.paused is there';
      else if (existsSync(DOCKER.paused)) skip = 'docker.paused is there';
      else if (!(await gatewayAnswers())) skip = 'the API gateway does not answer: the docker watch handles that';
      if (skip && skip !== skipSaid && skip !== 'starting up') log('keep-running', `${stamp()} store: not counting (${skip})\n`);
      skipSaid = skip;
      const read = skip ? { result: 'skip', seen: skip } : await storeRead();
      if (read.result === 'miss' && !missSaid) log('keep-running', `${stamp()} store: the probe file did not read (${read.seen})\n`);
      if (read.result !== 'skip') missSaid = read.result === 'miss';
      const next = decideStore(state, read.result, Date.now());
      state = next.state;
      if (read.result === 'ok' || read.result === 'gone') fixGoodRead();
      for (const act of next.acts) {
        if (act === 'alert' || act === 'repeat') {
          storeAlert(`FILE STORE DOWN${act === 'repeat' ? ' (still)' : ''}: pictures and uploads on debaser.site fail. ${STORE.missesBeforeAlert}+ reads in a row of 127.0.0.1:8000/storage/v1 failed (${read.seen}). If the I: drive was dismounted, run ${STORE.fix} then docker start supabase-storage.`, { popup: act === 'alert' });
        } else if (act === 'back') {
          storeAlert(`file store back: the probe file reads again (${read.seen})`, { popup: true });
        } else if (act === 'note') {
          log('keep-running', `${stamp()} store: note: the probe file is gone (${read.seen}); storage answers, so no alarm. Put a small public file back at the probe path.\n`);
        }
      }
      if (state.down && read.result === 'miss') await maybeFix();
    } catch (e) {
      log('keep-running', `${stamp()} store: watch error: ${e.message}\n`);
    } finally {
      setTimeout(tick, STORE.everyMs);
    }
  };
  setTimeout(tick, STORE.everyMs);
}

// ---- The file store fixes itself (only the stale I: link) --------------------------------------------------------
const STORE_FIX = {
  everyMs: 60 * 60 * 1000,
  verifyMs: 2 * 60 * 1000,
  verifyEveryMs: 10 * 1000,
  maxFails: 2,
  container: 'supabase-storage',
  inContainer: '/var/lib/storage',
  wslPath: '/tmp/docker-desktop-root/run/desktop/mnt/host/i',
  windowsPath: 'I:\\DEBASER\\files',
  script: join(HOST, 'remount-i.sh'),
  scriptMd5: 'c17b5f0b',
  stateFile: join(LOGS, 'store-fix.json'),
  stopped: join(LOGS, 'store-fix.stopped'),
};

/**
 * The fix's whole decision, with no clock, disk or Docker of its own so a check can drive it.
 * fix: { lastAt, fails }; look: { down, stale, drive, stopped, paused }; now: ms.
 * Returns { act: 'fix' | 'drive-missing' | null, why }.
 */
function decideFix(fix, look, now) {
  if (!look.down) return { act: null, why: 'the probe is not down' };
  if (look.paused) return { act: null, why: 'paused' };
  if (look.stopped) return { act: null, why: 'store-fix.stopped is there' };
  if (!look.stale) return { act: null, why: 'no stale-link sign: alert only' };
  if (!look.drive) return { act: 'drive-missing', why: 'Windows does not read I: either: nothing to remount' };
  if (fix.lastAt && now - fix.lastAt < STORE_FIX.everyMs) return { act: null, why: 'a fix ran less than an hour ago' };
  return { act: 'fix', why: 'down, stale link, I: there' };
}

// Runs a program, optionally feeding it input; never throws. { code, out }.
function runWith(command, args, { input, timeoutMs = 60 * 1000 } = {}) {
  return new Promise((done) => {
    let out = '';
    let child;
    try { child = spawn(command, args, { cwd: HOST, windowsHide: true }); } catch (e) { return done({ code: -1, out: e.message }); }
    const timer = setTimeout(() => { out += ' (timed out)'; child.kill(); }, timeoutMs);
    child.stdout?.on('data', (d) => { out += d; });
    child.stderr?.on('data', (d) => { out += d; });
    child.on('error', (e) => { clearTimeout(timer); done({ code: -1, out: e.message }); });
    child.on('close', (code) => { clearTimeout(timer); done({ code, out: out.replace(/\0/g, '').trim() }); });
    if (input !== undefined) { child.stdin.on('error', () => {}); child.stdin.end(input); }
  });
}

// Everything the fix touches goes through here, so a check can replace it (the dry seam).
const FIX_IO = {
  run: (command, args, opts) => runWith(command, args, opts),
  driveSeen: () => existsSync(STORE_FIX.windowsPath),
  readScript: () => readFileSync(STORE_FIX.script),
  read: () => storeRead(),
  sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
  now: () => Date.now(),
  readState: () => { try { const j = JSON.parse(readFileSync(STORE_FIX.stateFile, 'utf8')); return { lastAt: Number(j.lastAt) || 0, fails: Number(j.fails) || 0 }; } catch { return { lastAt: 0, fails: 0 }; } },
  writeState: (st) => { try { require('node:fs').writeFileSync(STORE_FIX.stateFile, JSON.stringify(st)); } catch { /* the log has it */ } },
  stoppedThere: () => existsSync(STORE_FIX.stopped),
  writeStopped: (text) => { try { require('node:fs').writeFileSync(STORE_FIX.stopped, text); } catch { /* the log has it */ } },
  paused: () => existsSync(STORE.paused) || existsSync(DOCKER.paused),
  alert: (text) => storeAlert(text),
  log: (text) => log('keep-running', `${stamp()} store fix: ${text}\n`),
};

const EINVAL = /invalid argument/i;
// The stale sign: the container's bind mount says "Invalid argument"; with the container stopped, the WSL path does.
async function staleSign() {
  const a = await FIX_IO.run(DOCKER.cli, ['exec', STORE_FIX.container, 'ls', STORE_FIX.inContainer], { timeoutMs: 30 * 1000 });
  if (EINVAL.test(a.out)) return { stale: true, seen: `docker exec: ${a.out.slice(0, 120)}` };
  if (a.code === 0) return { stale: false, seen: 'the container reads its files' };
  const b = await FIX_IO.run('wsl.exe', ['-d', 'docker-desktop', '-u', 'root', 'ls', STORE_FIX.wslPath], { timeoutMs: 30 * 1000 });
  if (EINVAL.test(b.out)) return { stale: true, seen: `wsl ls: ${b.out.slice(0, 120)}` };
  return { stale: false, seen: `no stale sign (${a.out.slice(0, 80)})` };
}

function fixGoodRead() {
  const st = FIX_IO.readState();
  if (st.fails) FIX_IO.writeState({ ...st, fails: 0 });
}

let driveMissingSaid = false;
async function maybeFix() {
  const st = FIX_IO.readState();
  const sign = await staleSign();
  const look = { down: true, stale: sign.stale, drive: FIX_IO.driveSeen(), stopped: FIX_IO.stoppedThere(), paused: FIX_IO.paused() };
  const d = decideFix(st, look, FIX_IO.now());
  if (d.act === 'drive-missing') {
    if (!driveMissingSaid) FIX_IO.alert(`FILE STORE: Docker's link to I: is stale AND Windows does not read ${STORE_FIX.windowsPath}: the drive itself is missing (unplugged or failed); nothing to remount. Plug it back, then run ${STORE.fix}.`);
    driveMissingSaid = true;
    return d;
  }
  driveMissingSaid = false;
  if (d.act !== 'fix') { if (sign.stale || st.fails) FIX_IO.log(`not fixing: ${d.why}`); return d; }
  return { ...d, result: await runFix(st, sign) };
}

async function runFix(st, sign) {
  const t0 = FIX_IO.now();
  const attempt = st.fails + 1;
  FIX_IO.writeState({ lastAt: t0, fails: st.fails });
  FIX_IO.alert(`FILE STORE: Docker's link to I: is stale (${sign.seen}); remounting it now (auto-fix attempt ${attempt} of ${STORE_FIX.maxFails}).`);
  const fail = (why) => {
    const fails = st.fails + 1;
    FIX_IO.writeState({ lastAt: t0, fails });
    FIX_IO.alert(`FILE STORE auto-fix FAILED (${why}). By hand: ${STORE.fix} (wsl -d docker-desktop -u root sh -s < it), then docker start ${STORE_FIX.container}.`);
    if (fails >= STORE_FIX.maxFails) {
      FIX_IO.writeStopped(`${new Date(t0).toISOString()} stopped after ${fails} failed fixes in a row: ${why}\n`);
      FIX_IO.alert(`FILE STORE auto-fix STOPPED after ${fails} failures in a row: no more tries. To re-arm it, fix storage by hand, then delete G:\\DEBASER-HOST\\logs\\store-fix.stopped.`);
    }
    return 'failed';
  };
  // 1. The script, only the fingerprinted copy.
  let script;
  try { script = FIX_IO.readScript(); } catch (e) { return fail(`remount-i.sh not readable: ${e.message}`); }
  const md5 = require('node:crypto').createHash('md5').update(script).digest('hex').slice(0, 8);
  if (md5 !== STORE_FIX.scriptMd5) return fail(`remount-i.sh is ${md5}, not the approved ${STORE_FIX.scriptMd5}`);
  // 2. Remount inside Docker Desktop's WSL.
  const m = await FIX_IO.run('wsl.exe', ['-d', 'docker-desktop', '-u', 'root', 'sh', '-s'], { input: script, timeoutMs: 2 * 60 * 1000 });
  FIX_IO.log(`remount exited ${m.code}: ${m.out.replace(/\s+/g, ' ').slice(0, 300)}`);
  // 3. The link must read again before the container is touched.
  const again = await staleSign();
  if (again.stale) return fail(`still stale after the remount: ${again.seen}`);
  // 4. Restart storage; start it if the restart fails.
  const r = await FIX_IO.run(DOCKER.cli, ['restart', STORE_FIX.container], { timeoutMs: 2 * 60 * 1000 });
  FIX_IO.log(`docker restart ${STORE_FIX.container} exited ${r.code}`);
  if (r.code !== 0) {
    const s2 = await FIX_IO.run(DOCKER.cli, ['start', STORE_FIX.container], { timeoutMs: 2 * 60 * 1000 });
    FIX_IO.log(`docker start ${STORE_FIX.container} exited ${s2.code}`);
  }
  // 5. The probe file must read within 2 minutes.
  for (let waited = 0; waited <= STORE_FIX.verifyMs; waited += STORE_FIX.verifyEveryMs) {
    const read = await FIX_IO.read();
    if (read.result === 'ok') {
      FIX_IO.writeState({ lastAt: t0, fails: 0 });
      FIX_IO.alert(`file store FIXED ITSELF (remount + restart): the probe file reads again, ${Math.round((FIX_IO.now() - t0) / 1000)} s after the fix began.`);
      return 'fixed';
    }
    await FIX_IO.sleep(STORE_FIX.verifyEveryMs);
  }
  return fail('the probe file still does not read 2 minutes after the remount and restart');
}

// ---- The shadow proxy's watch ---------------------------------------------------------------------------------------
// It is started by the task DebaserShadowProxy at sign-in (minimised, as its note wants), not from the list above: two
// starters meant one dying every minute. So that it does not stay dead till the next sign-in: asked once a minute, and
// after three silent ones the TASK is run, never a copy of its own. A file shadow.paused in G:\DEBASER-HOST stops it.
const SHADOW = { url: 'http://127.0.0.1:8787/health', everyMs: 60 * 1000, misses: 3, againMs: 5 * 60 * 1000, task: 'DebaserShadowProxy', paused: join(HOST, 'shadow.paused') };
function decideShadow(state, answered, now) {
  if (answered) return { misses: 0, actedAt: state.actedAt, act: false };
  const misses = state.misses + 1;
  if (misses >= SHADOW.misses && now - (state.actedAt ?? 0) >= SHADOW.againMs) return { misses: 0, actedAt: now, act: true };
  return { misses, actedAt: state.actedAt, act: false };
}
function watchShadow({ url = SHADOW.url, everyMs = SHADOW.everyMs, start = () => spawn('schtasks', ['/Run', '/TN', SHADOW.task], { windowsHide: true, stdio: 'ignore' }).on('error', () => {}), say = (text) => log('keep-running', `${stamp()} shadow: ${text}\n`), skip = () => existsSync(SHADOW.paused) || services().some((s) => s.name === 'shadow-proxy') } = {}) {
  let state = { misses: 0 };
  return setInterval(async () => {
    try {
      if (skip()) return;
      let answered = false;
      try { answered = (await fetch(url, { signal: AbortSignal.timeout(10_000) })).ok; } catch { /* silent */ }
      state = decideShadow(state, answered, Date.now());
      if (state.act) {
        say(`8787 did not answer ${SHADOW.misses} times: running the task ${SHADOW.task}`);
        start();
      }
    } catch (error) {
      say(`watch error: ${error.message}`);
    }
  }, everyMs);
}

// (2026-12-06) The DebaserHost task starts this at task priority 7, Windows "below normal", and every child inherits it:
// the site, tunnel and engine then got the CPU last during heavy builds. Raising this process to Normal first means
// everything it starts runs at Normal, as a hand start does. Never lower: a failure leaves the priority as it was.
function raisePriority() {
  try {
    const os = require('node:os');
    if (os.getPriority() > os.constants.priority.PRIORITY_NORMAL) os.setPriority(os.constants.priority.PRIORITY_NORMAL);
  } catch { /* keep running at whatever priority it was given */ }
}

module.exports = { nextDelay, decideShadow, watchShadow, SHADOW, decideDocker, engineAnswers, DOCKER, decideSite, siteAnswers, sitePort, SITE, raisePriority, decideStore, storeRead, storeAlertFile, STORE, decideFix, maybeFix, runFix, staleSign, FIX_IO, STORE_FIX };

// Only when run as the program (start-hidden.vbs), never when a check loads decideDocker.
if (require.main === module) {
  raisePriority(); // first, so every service below starts at Normal
  const guard = createServer();
  guard.once('error', () => process.exit(0)); // already running
  guard.listen(GUARD_PORT, '127.0.0.1', () => {
    log('keep-running', `${stamp()} keep-running started\n`);
    for (const s of services()) run(s.name);
    watchDocker();
    watchSite();
    watchStore();
    watchShadow();
  });
}
