/*
 * FREE MODELS: what SERVER's sign-in task "DebaserFreeModels" runs, with no window (installed to
 * G:\DEBASER-HOST\free-models\start.cjs by install.mjs). It brings the filler's own copy of main up to date, then keeps
 * the filler running from it, so no session's half-finished work is ever what runs.
 * Off: a file `filler.stop` in the state folder pauses it within a minute; disabling the task stops it from the next
 * sign-in on. Log: G:\DEBASER-HOST\logs\free-models-filler.log
 */
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const { join } = require('node:path');

const MAIN = 'G:\\debaser.site';
const COPY = join(__dirname, 'copy');
const LOG = 'G:\\DEBASER-HOST\\logs\\free-models-filler.log';

function say(line) {
  try {
    if (fs.existsSync(LOG) && fs.statSync(LOG).size > 2_000_000) fs.renameSync(LOG, `${LOG}.old`);
    fs.appendFileSync(LOG, `${new Date().toISOString()} ${line}\n`);
  } catch {
    // a full or locked disk must not stop the work
  }
}

const git = (...args) => spawnSync('git', ['-C', COPY, ...args], { encoding: 'utf8', timeout: 90_000, windowsHide: true });

function ready() {
  // Newest main if it can be fetched; else the one the repository already knows.
  if (git('fetch', '-q', 'origin').status !== 0) say('start: could not fetch, using the main already here');
  const moved = git('checkout', '-q', '--detach', 'origin/main');
  if (moved.status !== 0) say(`start: the copy was not updated: ${String(moved.stderr).trim().slice(0, 300)}`);

  // The keys stay in one file: a second name for the same file, not a copy. Made again if the original was replaced.
  const env = join(MAIN, '.env.local');
  const link = join(COPY, '.env.local');
  if (fs.existsSync(link) && fs.statSync(link).ino !== fs.statSync(env).ino) fs.unlinkSync(link);
  if (!fs.existsSync(link)) fs.linkSync(env, link);

  // The packages are the main checkout's, through a junction (a folder that points at another).
  const modules = join(COPY, 'node_modules');
  if (!fs.existsSync(modules)) fs.symlinkSync(join(MAIN, 'node_modules'), modules, 'junction');
}

function run() {
  try {
    ready();
  } catch (error) {
    say(`start: not ready (${error.code ?? error.message}), trying again in 5 minutes`);
    return setTimeout(run, 5 * 60_000);
  }
  const out = fs.openSync(LOG, 'a');
  const child = spawn(process.execPath, [join(COPY, 'scripts', 'free-models', 'filler.mjs')], { cwd: COPY, stdio: ['ignore', out, out], windowsHide: true, env: { ...process.env, FM_CALLER: 'filler' } });
  child.on('exit', (code) => {
    fs.closeSync(out);
    say(`start: the filler ended (${code}), starting it again in 5 minutes`);
    setTimeout(run, 5 * 60_000);
  });
}

say('start: signed in');
run();
// SERVER stays signed in for days: an hourly look keeps the copy on today's main, so new files get mapped. The filler's
// own code changes take effect when it next starts.
setInterval(() => {
  try {
    ready();
  } catch (error) {
    say(`start: the copy was not updated (${error.code ?? error.message})`);
  }
}, 60 * 60_000);
