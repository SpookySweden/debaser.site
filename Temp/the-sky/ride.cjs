/**
 * THE SKY's ride, the same one every time: from a galaxy seen whole on the map to a world's first air and its ground, by the wheel alone, a still for every roll. THE WAYS' own ride (`Temp/WAYS/ride.cjs` on
 * `claude/the-ways-survey`), kept beside this file as it is there (`ways-ride.cjs`), with four things told to it: this machine's browser, a port, where to stop (at the ground, not out again), and which switches are on.
 *   On the fleet: NODE_USE_ENV_PROXY=1 node scripts/fleet.cjs THESKY --minutes 50 --keep Temp/shots -- "node Temp/the-sky/ride.cjs . Temp/shots --on all"
 *   Here:         node Temp/the-sky/ride.cjs <throwaway copy of the repo> <out folder> [--on all | none | near,gas,cloud] [--port 4601] [--worlds gas]
 * It CHANGES the copy it is given (the switches, a probe): never the folder one works in.
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const [copy, out] = process.argv.slice(2).map((p) => path.resolve(p));
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
if (process.env.FLEET !== '1' && (!fs.existsSync(path.join(copy, '.git')) || !fs.statSync(path.join(copy, '.git')).isFile())) throw new Error('give it a throwaway git worktree, not the repo itself');
const SFP = 'app/lib/backdrops/starfieldplus/', CYC = 'app/lib/backdrops/cyclical/';
/** Every switch of a stretch that is in: a new one is one line here. */
const SWITCHES = {
  near: [[`${SFP}near-ways.ts`, 'on: false as boolean', 'on: true as boolean']],
  gas: [[`${SFP}gas/way.ts`, 'GAS_WAY = { on: false }', 'GAS_WAY = { on: true }']],
  worlds: [[`${SFP}true-worlds.ts`, 'on: false as boolean', 'on: true as boolean']],
  torn: [[`${CYC}torn.ts`, '  on: false as boolean,', '  on: true as boolean,']],
  arms: [[`${SFP}arms.ts`, 'ARMS = { on: false as boolean }', 'ARMS = { on: true as boolean }'], [`${SFP}posts.ts`, 'POSTS = { on: false as boolean }', 'POSTS = { on: true as boolean }']],
  map: [[`${SFP}posts.ts`, 'GALAXY_MAP = { on: false as boolean }', 'GALAXY_MAP = { on: true as boolean }']],
  stays: [[`${SFP}light-stays.ts`, 'on: false as boolean', 'on: true as boolean']],
  cloud: [
    [`${SFP}nebula/live.ts`, 'near: false as boolean, inside: false as boolean', 'near: true as boolean, inside: true as boolean'],
    [`${SFP}nebula/live.ts`, 'dark: false as boolean', 'dark: true as boolean'],
    [`${CYC}road.ts`, 'CLOUD_ROAD = { on: false as boolean', 'CLOUD_ROAD = { on: true as boolean'],
  ],
};
const git = (...a) => { const r = spawnSync('git', a, { cwd: copy, encoding: 'utf8', maxBuffer: 1e9 }); if (r.status !== 0) throw new Error(r.stderr); return r.stdout; };
const want = arg('--on', 'all');
const on = want === 'none' ? [] : want === 'all' ? Object.keys(SWITCHES).filter((k) => fs.existsSync(path.join(copy, SWITCHES[k][0][0])) && fs.readFileSync(path.join(copy, SWITCHES[k][0][0]), 'utf8').includes(SWITCHES[k][0][1])) : want.split(',');
for (const k of on) for (const [file, from, to] of SWITCHES[k]) {
  const f = path.join(copy, file), text = fs.readFileSync(f, 'utf8');
  if (text.split(from).length !== 2) throw new Error(`${k}: its switch has moved in ${file}`);
  fs.writeFileSync(f, text.replace(from, () => to));
}
console.log('switches on:', on.join(' ') || 'none', '| at', git('log', '-1', '--format=%h %s').trim());
let ride = fs.readFileSync(path.join(__dirname, 'ways-ride.cjs'), 'utf8');
const change = (from, to) => { if (ride.split(from).length !== 2) throw new Error(`the ride has changed: ${from}`); ride = ride.replace(from, () => to); };
change('PORT = 4583', `PORT = ${arg('--port', '4601')}`);
change("['/usr/bin/google-chrome', '/usr/bin/chromium']", "['/opt/pw-browsers/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium']");
change("n < 170 && (await inGalaxy())", 'n < 0 && (await inGalaxy())');
change("n < 40 && (await inGalaxy()) === false", 'n < 0 && (await inGalaxy()) === false');
// (Its probe's imports go in after whatever this copy takes from `hearth-live`: a lane may take more.)
const taken = /import \{[^}]*\} from '\.\/hearth-live';/.exec(fs.readFileSync(path.join(copy, `${SFP}draw-behind.ts`), 'utf8'))[0];
ride = ride.replaceAll("import { hearthNow } from './hearth-live';", () => taken);
// (The background wears the theme, as it did when the first of these rides was made: since 25 December it is off as it comes, and every black was another one.)
change("localStorage.setItem('debaser.site.theme.v3', 'signal');", "localStorage.setItem('debaser.site.theme.v3', 'signal'); localStorage.setItem('debaser.backdrop.apply-theme.v1', 'on');");
fs.mkdirSync(path.join(copy, 'Temp/WAYS'), { recursive: true });
fs.writeFileSync(path.join(copy, 'Temp/WAYS/ride.cjs'), ride);
// (Google's answers for the site's faces, kept: now and then it gives one Next can't read, and nothing builds.)
const fonts = [path.join(copy, 'Temp/google-fonts.cjs')].find((f) => fs.existsSync(f));
const r = spawnSync(process.execPath, ['Temp/WAYS/ride.cjs', '--ride', arg('--ride', 'spiral-grown'), '--out', out, '--as', 'ride', '--minutes', '30', ...(arg('--worlds', '') === '' ? [] : ['--worlds', arg('--worlds')])], { cwd: copy, stdio: 'inherit', env: { ...process.env, FLEET: '1', ...(fonts ? { NEXT_FONT_GOOGLE_MOCKED_RESPONSES: fonts } : {}) } });
process.exit(r.status ?? 1);
