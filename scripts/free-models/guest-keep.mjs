/*
 * THE STANDING GUEST IS KEPT ALIVE (2027-01-01; the coordinator: "SERVER's filler is always there: let it look every five
 * minutes whether guest.cjs lives and start it if the list has something and pc-guest.off isn't there, one only"). The
 * guest itself is I:\DEBASER\sessions\tools\pc-guest\guest.cjs: it keeps the gaming PC on long counts from pc-list.txt.
 * Every look is at files (no program is started to look); a living guest touches pc-guest.pid every 30 s.
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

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
