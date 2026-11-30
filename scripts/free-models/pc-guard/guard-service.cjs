/*
 * FREE MODELS: the GPU guard. Runs ON THE GAMING PC (copied to G:\debaser-worker\free-models by install.mjs), started at
 * sign-in by the scheduled task "DEBASER free models guard" with no window.
 *
 * It keeps Ollama serving on this PC's localhost only, and stops it within seconds while a Steam game runs (Steam's own
 * RunningAppID) or a League match is on (League of Legends.exe, not the client). It writes status.json for SERVER to read.
 *
 *   free-models.off   (a file beside this script) switch the whole thing off: the guard stops the Ollama it started.
 *   lend.json         {"until": ms}: another job on SERVER (the tagging) runs its own Ollama; the guard stands aside, but
 *                     still stops it for a game.
 *
 * Remove it: node install.mjs --remove (on SERVER), or delete the task in Task Scheduler.
 */
const { execFile, spawn } = require('node:child_process');
const { appendFileSync, existsSync, readFileSync, renameSync, statSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const HERE = __dirname;
const EVERY_MS = 3000;
const OLLAMA = join(process.env.LOCALAPPDATA ?? '', 'Programs', 'Ollama', 'ollama.exe');
const URL = 'http://127.0.0.1:11434';

/** What should be true now. Pure, so SERVER's checker can try every case. */
function decide({ steam, league, off, lent }) {
  if (steam || league) return { state: 'paused-for-game', why: league ? 'a League match' : `Steam game ${steam}`, serve: false, stop: 'all' };
  if (off) return { state: 'off', why: 'free-models.off', serve: false, stop: 'own' };
  if (lent) return { state: 'lent', why: 'another job runs its own model', serve: false, stop: 'own' };
  return { state: 'free', why: '', serve: true, stop: null };
}

const run = (file, args) =>
  new Promise((done) => execFile(file, args, { windowsHide: true, timeout: 8000 }, (error, stdout) => done(error ? '' : String(stdout))));

async function steamGame() {
  const out = await run('reg', ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'RunningAppID']);
  const match = /RunningAppID\s+REG_DWORD\s+0x([0-9a-f]+)/i.exec(out);
  return match ? parseInt(match[1], 16) : 0;
}

const processes = () => run('tasklist', ['/NH', '/FO', 'CSV']);

let child = null;

async function stopOllama(which, running) {
  if (which === 'own') {
    if (!child) return;
    await run('taskkill', ['/f', '/t', '/pid', String(child.pid)]);
    child = null;
    return;
  }
  if (!/"(ollama|llama-server)\.exe"/i.test(running)) return;
  await run('taskkill', ['/f', '/t', '/im', 'ollama.exe']);
  // The process that holds the graphics card; only Ollama's own, never another program's llama-server.
  await run('powershell', ['-NoProfile', '-Command', "Get-Process llama-server -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*\\Ollama\\*' } | Stop-Process -Force"]);
  child = null;
}

const answers = () => fetch(`${URL}/api/version`, { signal: AbortSignal.timeout(1500) }).then((r) => r.ok, () => false);

/** The model in the graphics card now, or ''. */
const loaded = () =>
  fetch(`${URL}/api/ps`, { signal: AbortSignal.timeout(1500) })
    .then((r) => r.json())
    .then((body) => String(body.models?.[0]?.name ?? ''))
    .catch(() => '');

function startOllama() {
  child = spawn(OLLAMA, ['serve'], { stdio: 'ignore', windowsHide: true, env: { ...process.env, OLLAMA_HOST: '127.0.0.1:11434', OLLAMA_KEEP_ALIVE: '5m' } });
  child.on('exit', () => (child = null));
  child.on('error', () => (child = null));
}

const lentNow = () => {
  try {
    return JSON.parse(readFileSync(join(HERE, 'lend.json'), 'utf8')).until > Date.now();
  } catch {
    return false;
  }
};

let was = '';

function log(line) {
  const file = join(HERE, 'guard.log');
  try {
    if (existsSync(file) && statSync(file).size > 2_000_000) renameSync(file, join(HERE, 'guard.old.log'));
    appendFileSync(file, `${new Date().toISOString()} ${line}\n`);
  } catch {
    // The log is not worth stopping for.
  }
}

async function tick() {
  const running = await processes();
  const plan = decide({ steam: await steamGame(), league: /"League of Legends\.exe"/i.test(running), off: existsSync(join(HERE, 'free-models.off')), lent: lentNow() });
  if (plan.stop) await stopOllama(plan.stop, running);
  let model = '';
  if (plan.serve) {
    if (!(await answers())) {
      if (!child) startOllama();
    } else model = await loaded();
  }
  const state = plan.state === 'free' ? (model ? 'busy' : 'idle') : plan.state;
  try {
    writeFileSync(join(HERE, 'status.json'), JSON.stringify({ state, why: plan.why, model, at: Date.now(), pid: process.pid }));
  } catch {
    // Read by SERVER; it treats an old file as "no guard".
  }
  if (state !== was) log(`${state}${plan.why ? ` (${plan.why})` : ''}`);
  was = state;
}

async function main() {
  // Only one guard: a second one leaves at once.
  try {
    const old = JSON.parse(readFileSync(join(HERE, 'status.json'), 'utf8'));
    if (Date.now() - old.at < EVERY_MS * 3 && old.pid !== process.pid) {
      process.kill(old.pid, 0);
      return;
    }
  } catch {
    // No guard before this one.
  }
  log(`guard started (pid ${process.pid})`);
  for (;;) {
    await tick().catch((error) => log(`tick failed: ${error.name}`));
    await new Promise((done) => setTimeout(done, EVERY_MS));
  }
}

module.exports = { decide };
if (require.main === module) main();
