/*
 * THE STANDING GUEST IS KEPT ALIVE (2027-01-01; the coordinator: "SERVER's filler is always there: let it look every five
 * minutes whether guest.cjs lives and start it if the list has something and pc-guest.off isn't there, one only"). The
 * guest itself is I:\DEBASER\sessions\tools\pc-guest\guest.cjs: it keeps the gaming PC on long counts from pc-list.txt.
 * Every look is at files (no program is started to look); a living guest touches pc-guest.pid every 30 s.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const GUEST_DIR = 'I:\\DEBASER\\sessions';
export const BEAT_OLD_MS = 2 * 60_000;

/** Is a guest to be started: a line in the list, no off file, and no beat from one for two minutes. */
export function guestWanted(dir = GUEST_DIR, now = Date.now()) {
  try {
    if (existsSync(join(dir, 'pc-guest.off'))) return false;
    const lines = readFileSync(join(dir, 'pc-list.txt'), 'utf8').split(/\r?\n/);
    if (!lines.some((line) => line.trim() && !line.trim().startsWith('#'))) return false;
  } catch {
    return false; // no list, or the drive is not there
  }
  try {
    return now - statSync(join(dir, 'pc-guest.pid')).mtimeMs > BEAT_OLD_MS;
  } catch {
    return true; // none has ever run
  }
}

/** On its own, so that a filler's restart does not end it; guest.cjs itself refuses to be the second one. */
function startGuest(script, dir) {
  const child = spawn(process.execPath, [script], { detached: true, stdio: 'ignore', windowsHide: true, env: { ...process.env, PC_GUEST_DIR: dir } });
  child.on('error', () => {});
  child.unref();
}

/*
 * AND THE MATCH GUARD (2027-01-01, the coordinator: "the match guard must not hang on a chat"): tools\match-guard.ps1 writes
 * match-guard.beat every 10 s. Never a second beside one that runs: an old beat is not enough (a guard started before it
 * wrote one), so Windows is asked once whether one runs, and only when the beat is old. Off: match-guard.off beside it.
 */
export const GUARD_OLD_MS = 60_000;
const GUARD = (dir) => join(dir, 'tools', 'match-guard.ps1');
const HIDDEN = fileURLToPath(new URL('./start-guard.vbs', import.meta.url));

/** Does this very script run? Asked only when the beat is old; when it cannot be told, it is taken to run. */
export function guardRunning(script) {
  const ask = "@(Get-CimInstance Win32_Process -Filter \"Name='powershell.exe'\" | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match ('-File\\s+\"?' + [regex]::Escape($env:GUARD_SCRIPT)) }).Count";
  const r = spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', ask], { encoding: 'utf8', timeout: 60_000, windowsHide: true, env: { ...process.env, GUARD_SCRIPT: script } });
  return r.status !== 0 || Number(r.stdout.trim()) > 0;
}

export function guardWanted(dir = GUEST_DIR, now = Date.now(), running = guardRunning) {
  if (!existsSync(GUARD(dir)) || existsSync(join(dir, 'match-guard.off'))) return false;
  try {
    if (now - statSync(join(dir, 'match-guard.beat')).mtimeMs <= GUARD_OLD_MS) return false;
  } catch {
    // no beat yet
  }
  return !running(GUARD(dir));
}

/**
 * Through wscript with a hidden window, as the filler itself is started: it stays when the filler is ended. Not through
 * `conhost --headless` from here: that closes at once when nothing is on its input, and the guard never beat (2027-01-01).
 */
function startGuard(script, dir) {
  const child = spawn('wscript.exe', ['//B', '//Nologo', HIDDEN, script, join(dir, 'match-guard.log')], { detached: true, stdio: 'ignore', windowsHide: true });
  child.on('error', () => {});
  child.unref();
}

/** Looks now and every half minute (a match should not go unwatched); returns what stops the looking. */
export function keepGuard({ dir = GUEST_DIR, everyMs = 30_000, say = console.log, start = startGuard, running } = {}) {
  const look = () => {
    if (!guardWanted(dir, Date.now(), running)) return;
    say(`filler: ${new Date().toISOString().slice(11, 19)}Z starting the match guard`);
    start(GUARD(dir), dir);
  };
  look();
  const timer = setInterval(look, everyMs);
  timer.unref();
  return () => clearInterval(timer);
}

/** Looks now and every five minutes; returns what stops the looking. */
export function keepGuest({ dir = GUEST_DIR, everyMs = 5 * 60_000, say = console.log, start = startGuest } = {}) {
  const script = join(dir, 'tools', 'pc-guest', 'guest.cjs');
  const look = () => {
    if (!guestWanted(dir) || !existsSync(script)) return;
    say('filler: starting the standing guest');
    start(script, dir);
  };
  look();
  const timer = setInterval(look, everyMs);
  timer.unref();
  return () => clearInterval(timer);
}
