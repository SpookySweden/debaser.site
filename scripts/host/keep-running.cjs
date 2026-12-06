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
    const next = Date.now() - started > 10 * 60 * 1000 ? 5000 : Math.min(delay * 2, 60000);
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

// (2026-12-06) The DebaserHost task starts this at task priority 7, Windows "below normal", and every child inherits it:
// the site, tunnel and engine then got the CPU last during heavy builds. Raising this process to Normal first means
// everything it starts runs at Normal, as a hand start does. Never lower: a failure leaves the priority as it was.
function raisePriority() {
  try {
    const os = require('node:os');
    if (os.getPriority() > os.constants.priority.PRIORITY_NORMAL) os.setPriority(os.constants.priority.PRIORITY_NORMAL);
  } catch { /* keep running at whatever priority it was given */ }
}

module.exports = { decideDocker, engineAnswers, DOCKER, decideSite, siteAnswers, sitePort, SITE, raisePriority };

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
  });
}
