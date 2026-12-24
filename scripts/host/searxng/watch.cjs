/*
 * SearXNG rests while Luke plays (SPEC-search-everything.md, push 5): paused while I:\DEBASER\sessions\MATCH-ON is there,
 * running again once it is gone. SERVER ONLY. Run once a minute, with no window, by the task "DebaserSearxng" from the copy
 * in I:\DEBASER\searxng (install.cjs puts it there). The container starts by itself after a reboot (--restart
 * unless-stopped); this only pauses and unpauses it: a pause of its own, or one somebody else made once a match had begun.
 * It looks once a minute, so a match can be a minute old before it rests (the site asks it nothing from the first second).
 *
 * It leaves a record beside itself: `last-look` (the newest run: what it saw), and `watch.log` (each pause, resume and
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
const DOCKER = 'C:\\Program Files\\Docker\\Docker\\resources\\bin\\docker.exe';
const NAME = 'debaser-searxng';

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

const on = existsSync(MATCH) || existsSync(TRY);
const LOOK = join(HOME, 'last-look');
let before = '';
try {
  before = readFileSync(LOOK, 'utf8');
} catch {
  // The first run.
}
let saw = 'nothing';
try {
  // 'running', 'paused', ...; throws when there is no container or Docker is not up.
  saw = docker('inspect', '--format', '{{.State.Status}}', NAME);
  if (on && saw === 'running') {
    docker('pause', NAME);
    writeFileSync(MARK, new Date().toISOString());
    note('paused: a match is on');
  } else if (on && saw === 'paused' && !existsSync(MARK) && / match=off saw=running/.test(before)) {
    // It ran at the last look before this match, so somebody else's pause was for the match: resuming it is ours.
    writeFileSync(MARK, new Date().toISOString());
    note('found paused by another hand for this match: it will be resumed');
  } else if (!on && existsSync(MARK)) {
    if (saw === 'paused') {
      docker('unpause', NAME);
      note('resumed: the match is over');
    }
    rmSync(MARK, { force: true });
  }
} catch (error) {
  // The mark stays, and the next minute tries again.
  saw = `failed: ${why(error)}`;
  note(saw);
}
try {
  writeFileSync(LOOK, `${new Date().toISOString()} match=${on ? 'on' : 'off'} saw=${saw}\n`);
} catch {
  // As above.
}
