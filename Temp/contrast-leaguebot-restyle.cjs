/*
 * LEAGUEBOT RESTYLE: `npm run contrast -- --constitution all` aimed at /leaguebot on a mock dev server (LEAGUEBOT's data on
 * mock, the drive's port), since contrast's own server reads the board only. Starts the server, runs contrast, stops it.
 *   node Temp/contrast-leaguebot-restyle.cjs
 */
const { spawn, spawnSync, execSync } = require('node:child_process');

const PORT = '3398';
const BASE = `http://localhost:${PORT}`;
const env = { ...process.env };
for (const s of 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${s}_DATA_SOURCE`] = 'mock';
const child = spawn('npx', ['next', 'dev', '-p', PORT], { env, stdio: ['ignore', 'pipe', 'pipe'], shell: true });
child.stdout.on('data', () => {});
child.stderr.on('data', () => {});

async function up() {
  for (let i = 0; i < 180; i++) {
    try {
      const r = await fetch(`${BASE}/leaguebot`);
      if (r.status < 500) return true;
    } catch {
      // not yet
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

function stop() {
  try {
    if (process.platform === 'win32') execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill();
  } catch {
    // gone
  }
}

(async () => {
  let code = 1;
  try {
    if (!(await up())) throw new Error('no mock dev server');
    const url = `${BASE}/leaguebot?id=${encodeURIComponent('MOCK PLAYER#EUW')}&server=EUW`;
    const r = spawnSync(process.execPath, ['scripts/contrast.cjs', '--url', url, '--constitution', 'all'], { stdio: 'inherit', env });
    code = r.status ?? 1;
  } finally {
    stop();
  }
  process.exit(code);
})();
