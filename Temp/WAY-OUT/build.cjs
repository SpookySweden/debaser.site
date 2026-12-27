/* The page built on mock data, for the benches that measure it. node Temp/WAY-OUT/build.cjs */
'use strict';
const path = require('node:path'), { spawnSync } = require('node:child_process'), ROOT = path.join(__dirname, '../..'), env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const r = spawnSync(process.execPath, [path.join(ROOT, 'node_modules/next/dist/bin/next'), 'build'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1e9 }); if (r.status !== 0) console.log((r.stdout + r.stderr).slice(-3000)); process.exit(r.status ?? 1);
