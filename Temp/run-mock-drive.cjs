/*
 * Starts a mock dev server (every data source on mock, Supabase empty; the same switches as scripts/drive-dock.cjs) on a
 * free port, runs one drive against it with `--base`, and stops the server.
 *   node Temp/run-mock-drive.cjs scripts/drive-roomui.cjs --only 5
 * With `--built` it is the built site instead (`next build` with the same switches, then `next start`): errors, and pieces
 * that load late, behave differently in development.
 */
const { spawn, spawnSync } = require('node:child_process');
const { closeSync, mkdirSync, openSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

const net = require('node:net');

const ROOT = join(__dirname, '..');
const [drive, ...rest] = process.argv.slice(2);
const BUILT = rest.includes('--built');
const NEXT = join(ROOT, 'node_modules/next/dist/bin/next');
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
  // (Google's answers for the faces, kept: now and then it gives one Next can't read, and the page is a 500 for good: `google-fonts-ask.cjs`.)
  const env = { NEXT_FONT_GOOGLE_MOCKED_RESPONSES: join(__dirname, 'google-fonts.cjs'), ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS';
  for (const name of switches.split(' ')) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
  // A drive that goes to OMEGA's HOME says so in its own first lines (HOME is switched off on the site: home-switch.ts).
  if (readFileSync(join(ROOT, drive), 'utf8').includes("NEXT_PUBLIC_OMEGA_HOME = 'on'")) env.NEXT_PUBLIC_OMEGA_HOME = 'on';
  // Members' projects the same way: off on the site until the database holds them (app/lib/project-space/repository.ts).
  if (readFileSync(join(ROOT, drive), 'utf8').includes("NEXT_PUBLIC_PROJECTS_DATA_SOURCE = 'mock'")) env.NEXT_PUBLIC_PROJECTS_DATA_SOURCE = 'mock';
  // Their CHAT too: off on the site until the database holds it (app/lib/project-chat/switch.ts).
  if (readFileSync(join(ROOT, drive), 'utf8').includes("NEXT_PUBLIC_PROJECT_CHAT_DATA_SOURCE = 'mock'")) env.NEXT_PUBLIC_PROJECT_CHAT_DATA_SOURCE = 'mock';
  // Their LORE and DOCS the same way (app/lib/docs/project-switch.ts).
  if (readFileSync(join(ROOT, drive), 'utf8').includes("NEXT_PUBLIC_PROJECT_DOCS = 'on'")) env.NEXT_PUBLIC_PROJECT_DOCS = 'on';
  // The owner's own pages on a mock server (app/lib/screens/host-server.ts devOpen; never a production build).
  if (readFileSync(join(ROOT, drive), 'utf8').includes("SCREENS_DEV_OPEN = '1'")) env.SCREENS_DEV_OPEN = '1';
  return env;
}

function stop(server) {
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  else server.kill();
}

(async () => {
  if (BUILT && spawnSync(process.execPath, [NEXT, 'build'], { cwd: ROOT, env: mockEnv(), stdio: 'inherit' }).status !== 0) process.exit(1);
  const PORT = await freePort();
  const BASE = `http://localhost:${PORT}`;
  console.log(`mock ${BUILT ? 'built site' : 'dev server'} on ${BASE}`);
  // (Its words go to a file, not a pipe: nobody empties a pipe while the drive runs, and a full one would stop the server.)
  mkdirSync(join(ROOT, 'Temp/shots'), { recursive: true });
  const words = join(ROOT, 'Temp/shots', `mock-server-${PORT}.log`);
  const out = openSync(words, 'w');
  const server = spawn(process.execPath, [NEXT, BUILT ? 'start' : 'dev', '-p', String(PORT)], { cwd: ROOT, env: mockEnv(), stdio: ['ignore', out, out], windowsHide: true });
  closeSync(out);
  let up = false;
  let last = 'nothing answered on the port';
  for (let attempt = 0; attempt < 120 && !up; attempt += 1) {
    try {
      const answer = await fetch(`${BASE}/forum`);
      up = answer.ok;
      last = `it answered ${answer.status}`;
    } catch (error) {
      last = String(error.cause?.code ?? error.message);
    }
    if (!up) await sleep(2000);
  }
  if (!up) {
    stop(server);
    console.error(`the mock dev server never answered on ${BASE} (at the last try: ${last}; the server ${server.exitCode === null && server.signalCode === null ? 'was still running' : `had ended with ${server.exitCode ?? server.signalCode}`}). Its last words:`);
    console.error(readFileSync(words, 'utf8').trimEnd().split('\n').slice(-40).join('\n') || '(none)');
    process.exit(1);
  }
  const run = spawnSync(process.execPath, [join(ROOT, drive), '--base', BASE, ...rest], { cwd: ROOT, stdio: 'inherit' });
  stop(server);
  process.exit(run.status ?? 1);
})();
