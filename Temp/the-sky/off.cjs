/**
 * ALL SWITCHES OFF IS MAIN: the same rides by the engine of `origin/main` and by this one, every clock and every chance told, and every picture's every cell compared.
 *   node Temp/the-sky/off.cjs [--only places,world,gas] [--plant]        (--plant: one switch left on; it must turn red)
 *   node Temp/the-sky/off.cjs --on near|cloud --base <commit>   ONE SWITCH ALONE IS ITS OWN LANE'S PICTURE: that switch on in both, held against the lane's own tree.
 * Rides: each of the near ways' three casts (young, middle, old): the galaxy, in at three places of the picture (clouds and suns), a sun, its system, its world to the ground and out; and a gas world to its stop and out.
 */
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const ROOT = path.join(__dirname, '..', '..'), CASTS = ['young', 'middle', 'old'], WAYS = ['places', 'world', 'gas'];
if (process.argv[2] === '--ride') {
  const [, , , cast, way, root, plant, on] = process.argv;
  const { stand } = require('./kit.cjs');
  const T = stand(cast, { w: 300, h: 162, near: on === 'near', fixed: true, root });
  if (on === 'cloud') { Object.assign(T.K.at('starfieldplus/nebula/live').MET, { near: true, inside: true, dark: true }); T.K.at('cyclical/road').CLOUD_ROAD.on = true; }
  if (plant === 'plant') for (const [f, name] of [['starfieldplus/near-ways', 'NEAR_WAYS'], ['starfieldplus/gas/way', 'GAS_WAY']]) try { T.K.at(f)[name].on = true; } catch { /* not in this tree */ }
  const { g, who, St } = T, list = [];
  const see = () => { let h = 2166136261, lit = 0; for (let i = 0; i < T.pixels.length; i += 1) { h = Math.imul(h ^ T.pixels[i], 16777619); if ((T.pixels[i] & 0xffffff) !== 0) lit += 1; } list.push(`${h >>> 0}:${lit}`); };
  const roll = (name, n, gap) => { for (let k = 0; k < n; k += 1) { T.act(name); T.go(gap, gap); see(); } };
  T.go(30, 10); see();
  if (way === 'places') for (const [x, y] of [[0.32, 0.4], [0.6, 0.62], [0.5, 0.5]]) { T.point({ x: T.w * x, y: T.h * y }); roll('wheel-in', 14, 6); T.point(null); roll('wheel-out', 14, 3); }
  if (way === 'world') { T.atSun(who.sun); see(); St.goTo(g, who.sun, T.gv(), who.planet); for (let n = 0; n < 8; n += 1) { T.go(30, 30); see(); } roll('wheel-in', 22, 6); roll('wheel-out', 26, 4); }
  if (way === 'gas') {
    const all = T.K.at('starfieldplus/layers').bodiesOf(g.systems);
    const sun = all.findIndex((s, k) => k < 300 && s.bodies.some((b) => b.moon === -1 && b.kind === 'gas')), planet = sun < 0 ? -1 : all[sun].bodies.find((b) => b.moon === -1 && b.kind === 'gas').planet;
    if (sun < 0) throw new Error('no gas world here');
    St.goTo(g, sun, T.gv(), planet); for (let n = 0; n < 8; n += 1) { T.go(30, 30); see(); } roll('wheel-in', 24, 6); roll('wheel-out', 20, 4);
  }
  console.log(JSON.stringify({ list, clouds: T.K.at('starfieldplus/nebula/live').NEBULAE_SEEN.clouds }));
  process.exit(0);
}
const plant = process.argv.includes('--plant') ? 'plant' : 'no';
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e9 }).trim();
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or), ON = opt('--on', 'none');
const base = git('rev-parse', opt('--base', git('merge-base', 'HEAD', 'origin/main'))), dir = path.join(os.tmpdir(), `sky-main-${base.slice(0, 9)}`);
if (!fs.existsSync(path.join(dir, 'done'))) {
  fs.mkdirSync(dir, { recursive: true });
  const tar = path.join(dir, 'a.tar'); execFileSync('git', ['archive', '-o', tar, base, 'app/lib', 'app/theme/tokens.css'], { cwd: ROOT }); execFileSync('tar', ['-xf', tar, '-C', dir]); fs.rmSync(tar); fs.writeFileSync(path.join(dir, 'done'), '');
}
const jobs = []; const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : WAYS;
for (const cast of CASTS) for (const way of only) for (const which of ['main', 'here']) jobs.push({ cast, way, which });
const KEY = require('node:crypto').createHash('sha1').update(fs.readFileSync(__filename)).update(fs.readFileSync(path.join(__dirname, './kit.cjs'))).digest('hex').slice(0, 10);
const kept = (j) => path.join(dir, `${j.cast}-${j.way}-${ON}-${KEY}.json`);
const run = (j) => new Promise((done) => {
  // (Main's own side is worked out once for each commit of it.)
  if (j.which === 'main' && fs.existsSync(kept(j))) { j.got = JSON.parse(fs.readFileSync(kept(j), 'utf8')); return done(); }
  const p = spawn(process.execPath, [__filename, '--ride', j.cast, j.way, j.which === 'main' ? dir : ROOT, j.which === 'main' ? 'no' : plant, ON]); let [said, bad] = ['', '']; p.stdout.on('data', (d) => (said += d)); p.stderr.on('data', (d) => (bad += d)); p.on('close', () => { try { j.got = JSON.parse(said.trim().split('\n').pop()); if (j.which === 'main') fs.writeFileSync(kept(j), JSON.stringify(j.got)); } catch { j.failed = (bad || said).slice(-400); } done(); }); });
(async () => {
  const queue = [...jobs], hand = async () => { for (let j = queue.shift(); j !== undefined; j = queue.shift()) await run(j); };
  await Promise.all([hand(), hand(), hand(), hand()]);
  let red = 0;
  for (const cast of CASTS) for (const way of only) {
    const [a, b] = ['main', 'here'].map((which) => jobs.find((j) => j.cast === cast && j.way === way && j.which === which));
    if (a.failed || b.failed) { red += 1; console.log(`RED ${cast}, ${way}: it broke: ${a.failed ?? b.failed}`); continue; }
    const other = a.got.list.map((v, i) => (v === b.got.list[i] ? -1 : i)).filter((i) => i >= 0);
    if (other.length > 0 || a.got.list.length !== b.got.list.length) red += 1;
    console.log(`${other.length === 0 ? 'ok ' : 'RED'} ${cast}, ${way}: ${other.length} of ${a.got.list.length} pictures other than main's${other.length ? ` (first: ${other[0]}, ${a.got.list[other[0]]} against ${b.got.list[other[0]]})` : ''}; ${new Set(a.got.list).size} different ones among them, ${a.got.clouds} clouds`);
  }
  console.log(`against ${base.slice(0, 9)}: ${red === 0 ? ON === 'none' ? 'all switches off is main, cell for cell' : `${ON} alone is its own lane's picture, cell for cell` : `${red} RED`}`);
  process.exit(red === 0 ? 0 : 1);
})();
