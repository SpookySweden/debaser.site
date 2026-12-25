const { spawn, spawnSync } = require('node:child_process'); const fs = require('node:fs');
if (process.env.FLEET !== '1') { console.log('only on GitHub'); process.exit(1); }
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = 'node_modules/next/dist/bin/next';
const made = spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 }); if (made.status !== 0) { console.log('RED no build ' + made.stderr.slice(-1500)); process.exit(1); }
const site = spawn(process.execPath, [next, 'start', '-p', '4555'], { env, stdio: 'ignore' });
fs.mkdirSync('Temp/shots', { recursive: true });
(async () => { for (let n = 0; n < 60; n += 1) { try { if ((await fetch('http://localhost:4555/forum')).ok) break; } catch { /* not up */ } await new Promise((r) => setTimeout(r, 1000)); }
const run = spawnSync(process.execPath, ['Temp/stay-built-drive.cjs', 'http://localhost:4555', 'Temp/shots'], { stdio: 'inherit' }); site.kill(); process.exit(run.status ?? 1); })();
