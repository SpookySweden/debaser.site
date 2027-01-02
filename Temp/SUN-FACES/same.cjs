/**
 * Without the address every picture is as it was: four real suns (a young one, an old one, a giant, an ember) drawn by this tree with the switch off and by the tree it came from (BASE), cell for cell; and with it on, not.
 * BASE=<sha> node Temp/SUN-FACES/same.cjs       (its files are taken out of git beside this tree)
 */
const fs = require('node:fs'), path = require('node:path'), { execFileSync, spawn } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
if (process.argv[2] === 'one') {
  const [root, name, on, out] = process.argv.slice(3);
  const { load } = require('../SPARKLE/kit.cjs');
  const K = load(root, 'new'), { S, C, D, palette, ground } = K, N = 2520;
  const St = K.at('starfieldplus/sim'), NOW = K.at('starfieldplus/sun-now');
  if (on === 'on') K.at('starfieldplus/sun-face-switch').SUN_FACE.on = true;
  const { nth, sun, minute } = JSON.parse(fs.readFileSync(path.join(__dirname, 'cast.json'), 'utf8'))[name];
  const { dot } = require('../SPARKLE/sky.cjs').galaxy(K, nth);
  let now = C.CYCLE_EPOCH + (N + minute / 60) * 600_000, seed = 7, beat = 0;
  S.CYCLICAL_CLOCK.now = () => now;
  // (What is made a little a picture goes by how long it took: here every look at the clock takes the same.)
  performance.now = () => (beat += 0.001);
  const values = { ...K.at('cyclical/looks').OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: 4, pointer: 'ignore', moments: 0, spin: 0, drift: 0, flybys: 0, nebulae: 0 };
  const env = { w: 320, h: 180, pointer: null, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground, still: false };
  const state = D.omegaEngine.init(env, values), go = (k) => { for (let j = 0; j < k; j += 1) D.omegaEngine.step(state, values, env); };
  go(1);
  D.dive(state, dot, values, env);
  for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) go(1);
  for (let k = 0; k < 400 && NOW.livedBy(state.galaxy) === null; k += 1) go(1);
  const g = state.galaxy, s = g.systems[sun], sums = [];
  St.goTo(g, sun, D.galaxyValues(state, values));
  const px = new Uint32Array(320 * 180);
  for (const zoom of [0.02, 0.006, 0.003]) {
    const hold = () => { if (g.visit !== null) Object.assign(g.visit, { zoom: zoom * (name === 'giant' ? 40 : 1), shown: zoom * (name === 'giant' ? 40 : 1), yaw: Math.atan2(-s.x, -s.z) + 0.5, pitch: -0.3 }); };
    for (let j = 0; j < 200; j += 1) { hold(); go(4); }
    for (let j = 0; j < 20; j += 1) { now += 1000 / 30; hold(); go(2); px.fill(0); D.omegaEngine.render(state, values, px, palette, env); }
    sums.push(Array.from(px));
  }
  fs.writeFileSync(out, JSON.stringify(sums));
  return;
}
const BASE = process.env.BASE || 'origin/main', OLD = path.join(ROOT, 'Temp', 'SUN-FACES', 'old-tree');
fs.rmSync(OLD, { recursive: true, force: true });
fs.mkdirSync(OLD, { recursive: true });
fs.cpSync(path.join(ROOT, 'app', 'lib', 'backdrops'), path.join(OLD, 'app', 'lib', 'backdrops'), { recursive: true });
fs.mkdirSync(path.join(OLD, 'app', 'theme'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'app', 'theme', 'tokens.css'), path.join(OLD, 'app', 'theme', 'tokens.css'));
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
let put = 0;
for (const f of git('diff', '--name-only', BASE, '--', 'app/lib/backdrops').trim().split('\n').filter(Boolean)) {
  let was = null;
  try { was = git('show', `${BASE}:${f}`); } catch { /* new here */ }
  if (was === null) fs.rmSync(path.join(OLD, f), { force: true }); else { fs.writeFileSync(path.join(OLD, f), was); put += 1; }
}
if (put < 3) throw new Error(`only ${put} files differ from ${BASE}: is that the tree it came from?`);
const run = (root, name, on, out) => new Promise((r) => spawn(process.execPath, [__filename, 'one', root, name, on, out], { stdio: 'inherit' }).on('close', r));
(async () => {
  let bad = 0;
  const names = ['ours-young', 'orange-old', 'giant', 'ember'], at = (name, k) => path.join(OLD, `${name}-${k}.json`), line = names.flatMap((n) => [[OLD, n, 'off', at(n, 'old')], [ROOT, n, 'off', at(n, 'off')], [ROOT, n, 'on', at(n, 'on')]]);
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j = line.shift(); j !== undefined; j = line.shift()) await run(...j); }));
  for (const n of names) {
    const [old, off, on] = ['old', 'off', 'on'].map((k) => JSON.parse(fs.readFileSync(at(n, k), 'utf8')));
    const apart = (a, b) => a.map((p, k) => p.reduce((c, v, i) => c + (v === b[k][i] ? 0 : 1), 0));
    const [none, some] = [apart(old, off), apart(old, on)];
    const right = none.every((v) => v === 0) && Math.max(...some) > 500;
    if (!right) bad += 1;
    console.log(`${right ? 'ok ' : 'BAD'} ${n}: off ${none.join(', ')} cells another than before (of 57600, at three distances); on ${some.join(', ')}`);
  }
  fs.rmSync(OLD, { recursive: true, force: true });
  process.exitCode = bad ? 1 : 0;
})();
