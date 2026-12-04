/*
 * Starts a mock dev server (every data source on mock, Supabase empty; the same switches as scripts/drive-dock.cjs) on a
 * free port, runs one drive against it with `--base`, and stops the server.
 *   node Temp/run-mock-drive.cjs scripts/drive-roomui.cjs --only 5
 */
const { spawn, spawnSync } = require('node:child_process');
const { join } = require('node:path');

const ROOT = join(__dirname, '..');
const PORT = 3362;
const BASE = `http://localhost:${PORT}`;
const [drive, ...rest] = process.argv.slice(2);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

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
  const server = spawn(process.execPath, [join(ROOT, 'node_modules/next/dist/bin/next'), 'dev', '-p', String(PORT)], { cwd: ROOT, env: mockEnv(), stdio: 'ignore', windowsHide: true });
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
