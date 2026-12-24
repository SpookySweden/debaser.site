/*
 * SearXNG rests while Luke plays (SPEC-search-everything.md, push 5): paused while I:\DEBASER\sessions\MATCH-ON is there,
 * running again once it is gone. SERVER ONLY. Started once a minute, with no window, by the task "DebaserSearxng" from the
 * copy in I:\DEBASER\searxng (install.cjs puts it there). The container starts by itself after a reboot (--restart
 * unless-stopped); this only pauses and unpauses it: a pause of its own, or one somebody else made once a match had begun.
 *
 * Each start looks once, then only asks whether the flag file is there, every 5 seconds until the next start takes over, and
 * looks again when that changes. So a match is at most about 5 seconds old before SearXNG rests, and Docker is asked no more
 * often than once a minute while nothing happens.
 *
 * It leaves a record beside itself: `last-look` (the newest look: what it left), and `watch.log` (each pause, resume and
 * failure). A file `try-match` there counts as MATCH-ON, to try the real task without stopping every session's work.
 */
const { execFileSync } = require('node:child_process');
const { appendFileSync, existsSync, readFileSync, rmSync, statSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const HOME = process.env.SEARXNG_HOME || 'I:\\DEBASER\\searxng';
const MATCH = process.env.MATCH_ON_FILE || 'I:\\DEBASER\\sessions\\MATCH-ON';
const TRY = join(HOME, 'try-match');
const MARK = join(HOME, 'paused-for-match');
const LOG = join(HOME, 'watch.log');
const LOOK = join(HOME, 'last-look');
const DOCKER = 'C:\\Program Files\\Docker\\Docker\\resources\\bin\\docker.exe';
const NAME = 'debaser-searxng';
const EVERY_MS = 5_000;
// Short of a minute, so this one has stopped before the next start looks. (0: look once and stop, for a try by hand.)
const FOR_MS = Number(process.env.WATCH_FOR_MS ?? 57_000);

const docker = (...args) => execFileSync(DOCKER, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, timeout: 30_000 }).trim();
const why = (error) => `${error.code ?? ''} ${error.status ?? ''} ${String(error.stderr || error.message).replace(/\s+/g, ' ').trim()}`.trim().slice(0, 300);
const note = (words) => {
  try {
    if (existsSync(LOG) && statSync(LOG).size > 64_000) rmSync(LOG);
    appendFileSync(LOG, `${new Date().toISOString()} ${words}\n`);
  } catch {
    // The record is never the reason a pause is missed.
  }
};
const matchOn = () => existsSync(MATCH) || existsSync(TRY);

function look(on) {
  let before = '';
  try {
    before = readFileSync(LOOK, 'utf8');
  } catch {
    // The first run.
  }
  /** How the container is left: 'running', 'paused', ... */
  let left = 'nothing';
  try {
    // Throws when there is no container or Docker is not up.
    left = docker('inspect', '--format', '{{.State.Status}}', NAME);
    if (on && left === 'running') {
      docker('pause', NAME);
      left = 'paused';
      writeFileSync(MARK, new Date().toISOString());
      note('paused: a match is on');
    } else if (on && left === 'paused' && !existsSync(MARK) && / match=off left=running/.test(before)) {
      // It ran at the last look before this match, so somebody else's pause was for the match: resuming it is ours.
      writeFileSync(MARK, new Date().toISOString());
      note('found paused by another hand for this match: it will be resumed');
    } else if (!on && existsSync(MARK)) {
      if (left === 'paused') {
        docker('unpause', NAME);
        left = 'running';
        note('resumed: the match is over');
      }
      rmSync(MARK, { force: true });
    }
  } catch (error) {
    // The mark stays, and the next start tries again.
    left = `failed: ${why(error)}`;
    note(left);
  }
  try {
    writeFileSync(LOOK, `${new Date().toISOString()} match=${on ? 'on' : 'off'} left=${left}\n`);
  } catch {
    // As above.
  }
}

const started = Date.now();
let was = matchOn();
look(was);
if (FOR_MS > 0) {
  const timer = setInterval(() => {
    if (Date.now() - started >= FOR_MS) {
      clearInterval(timer);
      return;
    }
    if (matchOn() === was) return;
    was = !was;
    look(was);
  }, EVERY_MS);
}
