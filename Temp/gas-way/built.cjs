// THE SITE BUILT IN A COPY OF ITS OWN, for opening the real page: a commit's files, mock data (nothing of it can reach the live database), and the sky's thread told to leave its state where a drive can read it.
//   node Temp/gas-way/built.cjs <folder outside the repo> <commit> [--on: the gas way's switch on, in that copy alone, where the commit has it off]      Some minutes. Then page-drive.cjs and page-memory.cjs.
'use strict';
const fs = require('node:fs'), path = require('node:path'), { execFileSync, spawnSync } = require('node:child_process'), ROOT = path.join(__dirname, '..', '..');
const [to, commit] = process.argv.slice(2), dir = path.resolve(to ?? '');
if (!to || !commit || dir.startsWith(ROOT)) { console.log('a folder outside the repo, and a commit'); process.exit(1); }
/** Every store on its mock, and no address to reach. */
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'ANIMATE AQUARIUM BEATBOX BOOKS CARDBOT COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE PROJECTS PROJECT_CHAT RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
module.exports = { env };
if (require.main === module) {
  if (fs.existsSync(dir)) { console.log(`${dir} is there already`); process.exit(1); }
  fs.mkdirSync(dir, { recursive: true });
  // (Without the lanes' films and the checks: the page needs none of them.)
  execFileSync('bash', ['-c', `git -C "$0" archive "$1" -- . ':(exclude)docs/lanes' ':(exclude)Temp' | tar x -C "$2"`, ROOT, commit, dir]);
  // (Its packages as second names of the same files: no copy, and no link out of the folder, which the builder won't follow.)
  execFileSync('cp', ['-al', path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules')]);
  fs.rmSync(path.join(dir, '.env.production'), { force: true });
  const put = (file, from, into) => { const f = path.join(dir, file), was = fs.readFileSync(f, 'utf8'); if (was.split(from).length !== 2) throw new Error(`${file} has moved`); fs.writeFileSync(f, was.replace(from, into)); };
  const head = 'export function stepOmega(state: OmegaState, values: Values, env: EngineEnv): void {';
  put('app/lib/backdrops/cyclical/dive.ts', head, `${head}\n  (globalThis as unknown as { __gas?: unknown }).__gas = { state, go: (k: number, p: number) => goTo(state.galaxy as StarState, k, galaxyValues(state, values), p), dive: (dot: number) => dive(state, dot, values, env), gas: (k: number, p: number) => gasKnown(state.galaxy!.systems, k, p), sun: (k: number) => sunOfIt(state.galaxy as StarState, k)?.state ?? null, shines: () => { const { cycle, rails: { f } } = state.cosmos, out: number[] = [], buf = newFate(), at = newPlace(); for (let i = 0; i < cycle.ignite.length && out.length < 40; i += 1) { const fate = fateAt(cycle, i, buf), { stage } = stageIntoBuf(at, fate, f); if ((stage === 'young' || stage === 'burning') && fate[SWALLOW_AT] - f > 0.1) out.push(i); } return out; } };`);
  put('app/lib/backdrops/cyclical/dive.ts', "import { HOME } from './home-switch';", "import { HOME } from './home-switch';\nimport { gasKnown } from '../starfieldplus/gas/live';\nimport { sunHere as sunOfIt } from '../starfieldplus/sun-now';");
  if (process.argv.includes('--on')) put('app/lib/backdrops/starfieldplus/gas/way.ts', 'GAS_WAY = { on: false', 'GAS_WAY = { on: true');
  // (Main's own page has no gas way: there the hook does without.)
  if (!fs.existsSync(path.join(dir, 'app/lib/backdrops/starfieldplus/gas/live.ts'))) { const f = path.join(dir, 'app/lib/backdrops/cyclical/dive.ts'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace("\nimport { gasKnown } from '../starfieldplus/gas/live';", '').replace(', gas: (k: number, p: number) => gasKnown(state.galaxy!.systems, k, p)', '')); }
  // (A GALAXY TORN BY A HOLE, where the commit has it: the cycle's falls, and whether the helper has handed one over. `Temp/TORN/page-drive.cjs`.)
  if (fs.existsSync(path.join(dir, 'app/lib/backdrops/cyclical/torn-live.ts'))) { put('app/lib/backdrops/cyclical/dive.ts', head, `${head}\n  (globalThis as unknown as { __torn?: unknown }).__torn = { falls: () => fallsOf(state.cosmos).map(({ hole, date }, n) => ({ n, hole, date })), made: (n: number) => (liveOf(state.cosmos, fallsOf(state.cosmos)[n])?.torn ?? null) !== null };`); put('app/lib/backdrops/cyclical/dive.ts', "import { HOME } from './home-switch';", "import { HOME } from './home-switch';\nimport { fallsOf, liveOf } from './torn-live';"); }
  // (A TRUE ECLIPSE, where the commit has it: what the last picture found before its world's suns. `Temp/eclipse/page.cjs`.)
  if (fs.existsSync(path.join(dir, 'app/lib/backdrops/starfieldplus/eclipses.ts'))) put('app/lib/backdrops/starfieldplus/eclipses.ts', 'export function eclipseOf(', 'export function eclipseOf(...a: Parameters<typeof eclipseTrue>): Eclipse | undefined {\n  const e = eclipseTrue(...a);\n  (globalThis as unknown as { __eclipse?: unknown }).__eclipse = { k: a[1], p: a[2], e };\n  return e;\n}\nfunction eclipseTrue(');
  const t = Date.now(), made = spawnSync(process.execPath, ['node_modules/next/dist/bin/next', 'build'], { cwd: dir, env, encoding: 'utf8', maxBuffer: 1e9 });
  console.log((made.stdout + made.stderr).slice(-1500)); console.log(made.status === 0 ? `built in ${((Date.now() - t) / 1000).toFixed(0)} s: ${dir}` : 'RED it does not build'); // (Every finished file read as a browser reads it: the shrinker can write what none accepts, and types, lint and the build itself say nothing of it.)
  let broken = 0;
  const all = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? all(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []));
  if (made.status === 0) for (const f of all(path.join(dir, '.next/static'))) { try { new (require('node:vm').Script)(fs.readFileSync(f, 'utf8'), { filename: f }); } catch (e) { const at = /:(\d+)\n([^\n]*)\n( *\^)/.exec(e.stack), code = fs.readFileSync(f, 'utf8').split('\n')[Number(at?.[1] ?? 1) - 1] ?? '', col = at === null ? 0 : at[3].length; if (/import|export/.test(e.message)) continue; broken += 1; for (const m of fs.readFileSync(f, 'utf8').matchAll(/.{0,160}[;,{}()]\[[^[\]=]{0,90}\]=\[.{0,120}/g)) if (/\[(?:[^[\]]*,)?(?:-?[\d.]+(?:e-?\d+)?|![01]|null|void 0|"[^"]*")(?:,[^[\]]*)?\]=\[/.test(m[0])) console.log(`  there: ...${m[0]}...`); console.log(`RED no browser reads ${path.basename(f)}: ${e.message}\n  ...${code.slice(Math.max(0, col - 220), col + 160)}...`); } }
  process.exit(made.status !== 0 ? (made.status ?? 1) : broken > 0 ? 1 : 0);
}
