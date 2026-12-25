/* The page to be measured, built beside its tree: the tree itself with two changes, both in the copy only. `?journey=cloth` opens the way to one galaxy as well (as the journey's ride 3b does: the lane says it goes on from there), and the
   types aren't checked again. Mock data, so nothing of the live site is asked.   node Temp/WEB-MEMORY/build.cjs <folder of the tree> <folder of the copy> */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { execFileSync, spawnSync } = require('node:child_process');
const [ROOT, COPY] = process.argv.slice(2, 4).map((p) => path.resolve(p));
fs.mkdirSync(COPY, { recursive: true });
for (const one of fs.readdirSync(COPY)) if (one !== '.next') fs.rmSync(path.join(COPY, one), { recursive: true, force: true });
for (const one of fs.readdirSync(ROOT)) if (!['.git', '.next', 'docs', 'Temp', '.claude'].includes(one)) execFileSync('cp', ['-al', path.join(ROOT, one), COPY]);
const change = (file, from, to, must = true) => {
  const f = path.join(COPY, file), text = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
  if (!text.includes(from)) { if (must) throw new Error(`${file} has moved`); return; }
  fs.unlinkSync(f); // (its link only)
  fs.writeFileSync(f, text.replace(from, () => to));
};
change('app/lib/backdrops/cyclical/toward-words.ts', "new URLSearchParams(search).get('journey') === 'toward'", "['toward', 'cloth'].includes(new URLSearchParams(search).get('journey') ?? '')", false);
change('next.config.ts', 'const nextConfig: NextConfig = {\n', 'const nextConfig: NextConfig = {\n  typescript: { ignoreBuildErrors: true },\n');
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock', NEXT_TELEMETRY_DISABLED: '1' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const r = spawnSync(process.execPath, [path.join('node_modules', 'next', 'dist', 'bin', 'next'), 'build'], { cwd: COPY, env, encoding: 'utf8', maxBuffer: 1e9 });
console.log((r.stdout + r.stderr).slice(-600)); process.exit(r.status ?? 1);
