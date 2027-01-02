/*
 * THE SIGN-IN FOR THE FLEET (2027-01-02: `gh auth token` hung for everybody while SERVER's processor was full, and no lane
 * could send). Asked once, with a time limit; then of git's own credential helper, which the pushes already use. Held in
 * memory for this waiter's life: never written to disk, never printed, never on a command line.
 */
const { spawnSync } = require('node:child_process');
const os = require('node:os');

const WAIT_MS = 45_000;
const NORMAL = os.constants.priority.PRIORITY_NORMAL;
/**
 * The two asks run at NORMAL priority, whatever this waiter stands at: while a match runs, our programs are put below it,
 * and behind a full processor `gh` could not even start up (seven hung for minutes; put back to normal, done in seconds).
 * They use a second or two. What this waiter stood at is taken again afterwards.
 */
function atNormal(ask, priority) {
  let was = NORMAL;
  try { was = priority.get(); if (was > NORMAL) priority.set(NORMAL); } catch { /* as it is */ }
  try { return ask(); } finally { if (was > NORMAL) try { priority.set(was); } catch { /* as it is */ } }
}

/** The token, or '' when neither way gave one in time (the caller says: try again). */
function signIn({ spawn = spawnSync, waitMs = WAIT_MS, env = process.env, priority = { get: () => os.getPriority(), set: (value) => os.setPriority(value) } } = {}) {
  return atNormal(() => ask(spawn, waitMs, env), priority);
}

function ask(spawn, waitMs, env) {
  const quiet = { ...env, GH_NO_UPDATE_NOTIFIER: '1', GH_PROMPT_DISABLED: '1' };
  const gh = spawn('gh', ['auth', 'token'], { encoding: 'utf8', timeout: waitMs, windowsHide: true, env: quiet });
  if (gh.status === 0 && gh.stdout?.trim()) return gh.stdout.trim();
  const git = spawn('git', ['credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n', encoding: 'utf8', timeout: waitMs, windowsHide: true, env: { ...env, GCM_INTERACTIVE: 'never', GIT_TERMINAL_PROMPT: '0' } });
  return git.status === 0 ? (/^password=(.+)$/m.exec(git.stdout ?? '')?.[1].trim() ?? '') : '';
}

module.exports = { signIn, WAIT_MS };
