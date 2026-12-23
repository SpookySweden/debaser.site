/*
 * Starts a mock dev server (every data source on mock, Supabase empty; the same switches as scripts/drive-dock.cjs) on a
 * free port, runs one drive against it with `--base`, and stops the server.
 *   node Temp/weather/run.cjs Temp/weather/drive-storms.cjs  (as Temp/run-mock-drive.cjs, and from a worktree whose node_modules is a link)
 */
const { spawn, spawnSync } = require('node:child_process');
const { join } = require('node:path');

const net = require('node:net');

const ROOT = join(__dirname, '..', '..');
// (A worktree whose packages are a link to the main copy's: Turbopack will not follow one out of the folder; webpack does.)
const LINKED = require('node:fs').lstatSync(join(ROOT, 'node_modules')).isSymbolicLink() ? ['--webpack'] : [];
const [drive, ...rest] = process.argv.slice(2);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Whether nothing listens on `port` yet: two drives at once (the heavy-step's lanes) each need their own server. */
const free = (port) =>
  new Promise((done) => {
    const probe = net.createServer();
    probe.once('error', () => done(false));
    probe.once('listening', () => probe.close(() => done(true)));
    probe.listen(port);
  });

// The first port tried, said as a number so the heavy-step lane can judge this wrapper and send its drives to the gaming PC
// (remote-lane's mockWrappedDrive reads `const PORT = <number>`; without it 24 drives stayed on SERVER on 2026-12-04).
const PORT = 3362;

async function freePort() {
  for (let port = PORT; port < 3400; port += 1) if (await free(port)) return port;
  throw new Error('no free port from 3362 to 3399');
}

function mockEnv() {
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS';
  for (const name of switches.split(' ')) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
  return env;
}

function stop(server) {
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  else server.kill();
}

(async () => {
  const PORT = await freePort();
  const BASE = `http://localhost:${PORT}`;
  console.log(`mock dev server on ${BASE}`);
  const server = spawn(process.execPath, [join(ROOT, 'node_modules/next/dist/bin/next'), 'dev', ...LINKED, '-p', String(PORT)], { cwd: ROOT, env: mockEnv(), stdio: ['ignore', 'ignore', 'inherit'], windowsHide: true });
  let up = false;
  for (let attempt = 0; attempt < 120 && !up; attempt += 1) {
    try {
      up = (await fetch(`${BASE}/forum`)).ok;
    } catch {
      /* not up yet */
    }
    if (!up) await sleep(2000);
  }
  if (!up) {
    stop(server);
    console.error(`the mock dev server never answered on ${BASE}`);
    process.exit(1);
  }
  const run = spawnSync(process.execPath, [join(ROOT, drive), '--base', BASE, ...rest], { cwd: ROOT, stdio: 'inherit' });
  stop(server);
  process.exit(run.status ?? 1);
})();
