/*
 * SearXNG rests while Luke plays (SPEC-search-everything.md, push 5): paused while I:\DEBASER\sessions\MATCH-ON is there,
 * running again once it is gone. SERVER ONLY. Run once a minute, with no window, by the task "DebaserSearxng" from the copy
 * in I:\DEBASER\searxng (install.cjs puts it there). The container starts by itself after a reboot (--restart
 * unless-stopped); this only pauses and unpauses it, and only a pause of its own.
 */
const { execFileSync } = require('node:child_process');
const { existsSync, rmSync, writeFileSync } = require('node:fs');

// (`MATCH_ON_FILE`: to try the pause without the real file, which stops every session's work.)
const MATCH = process.env.MATCH_ON_FILE || 'I:\\DEBASER\\sessions\\MATCH-ON';
const MARK = 'I:\\DEBASER\\searxng\\paused-for-match';
const DOCKER = 'C:\\Program Files\\Docker\\Docker\\resources\\bin\\docker.exe';
const NAME = 'debaser-searxng';

const docker = (...args) => execFileSync(DOCKER, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, timeout: 30_000 }).trim();
/** 'running', 'paused', ... or null when there is no container or Docker is not up. */
const state = () => {
  try {
    return docker('inspect', '--format', '{{.State.Status}}', NAME);
  } catch {
    return null;
  }
};

if (existsSync(MATCH)) {
  if (state() === 'running') {
    docker('pause', NAME);
    writeFileSync(MARK, new Date().toISOString());
  }
} else if (existsSync(MARK)) {
  const now = state();
  if (now === 'paused') docker('unpause', NAME);
  // Docker not up yet: the mark stays, and the next minute tries again.
  if (now !== null) rmSync(MARK, { force: true });
}
