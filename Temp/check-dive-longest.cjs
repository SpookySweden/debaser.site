/**
 * THE LONGEST PICTURE ON THE WAY INTO A GALAXY is no longer than main's (coordinator, 2026-12-25: "so that the next one turns red by itself").
 * That day one picture of it went from 34 ms to 95 and stood on the live site for six hours: the middle and one in twenty had not moved, and nothing asked for the longest.
 *
 * This branch's code and main's (origin/main) are compiled side by side and fly the same dive in turns on this one computer, each time in a process of its own: what is long is long the first time, before the code has run in.
 *   LONGEST   the longest picture beside main's longest, the second beside its second, and so on to the fifth: each, in the middle of ROUNDS dives, no more than MORE times main's and SPARE ms over it
 *             (Not the longest alone: a galaxy is made in two pictures of some 100 ms each on a machine without a graphics card, this morning's too, and behind those the one of that day was only the third.)
 *   PLANT     the fault of that day put back (the practice landing works a whole climate out in one picture): red
 * On main itself both sides are the same, and it can only be green: it is for what is about to land. Never judged on SERVER.
 *   node Temp/check-dive-longest.cjs [--plant]      two minutes
 * Its files, in full so that checks:changed picks it up: app/lib/backdrops/cyclical/dive.ts, cyclical/sim.ts, cyclical/stamps.ts, starfieldplus/sim.ts, starfieldplus/terrain/globe.ts, starfieldplus/terrain/overhead.ts, starfieldplus/nebula/kept.ts.
 */
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'dive-longest-out');
const [MORE, SPARE, ROUNDS, FIRST] = [1.4, 5, 5, 5];
const FAULT = ['app/lib/backdrops/starfieldplus/terrain/globe.ts', 'const ozone = warming ? 1 : ozoneOf(w, v.lived);', 'const ozone = ozoneOf(w, v.lived);'];

/** One dive, as the page makes it: its longest pictures, how long each was and which one, the longest first. */
function dive(dir) {
  const at = (file) => require(path.join(dir, 'backdrops', file));
  const O = at('cyclical/dive.js'), S = at('cyclical/sim.js'), K = at('knobs.js'), E = at('engine.js'), { CYCLICAL_DEF } = at('cyclical/def.js');
  S.AUTO.on = false;
  at('cyclical/cosmology.js').SPREAD.on = false; // (The web's spreading apart moves the galaxy from under the wheel: check-cyclical-dive has it off as well.)
  // (One hour for every run: at some there is no galaxy yet, or none any more. The one check-cyclical-dive has.)
  const C = at('cyclical/cycle.js'), HOUR = C.CYCLE_EPOCH + 24 * (60 * 60_000) + Math.round(0.3 * (60 * 60_000));
  S.CYCLICAL_CLOCK.now = () => HOUR;
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0, colours: 'mix' });
  let seed = 7;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const [w, h] = [455, 256], px = new Uint32Array(w * h);
  const env = { w, h, pointer: { x: w >> 1, y: h >> 1, down: false }, solids: [], random, ground: 0 };
  const state = O.omegaEngine.init(env, v), { matter } = state.cosmos.cycle;
  let dot = Math.floor(matter.n / 5);
  while (state.cosmos.rails.matterIn[dot] === 1) dot += 1;
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  const picture = () => { const from = performance.now(); O.omegaEngine.step(state, v, env); px.fill(0); O.omegaEngine.render(state, v, px, palette, env); return performance.now() - from; };
  for (let n = 0; n < 6; n += 1) picture();
  // (The wheel rolled as somebody rolls it, till it goes in; into one not drawn on the web yet: a dive's first pictures are all its own.)
  const times = [];
  let rolled = 0;
  for (let after = 0; after < 90 && rolled < 60;) {
    if (state.rung === 'cosmos' && times.length % 6 === 0) { if (rolled === 0) state.stand = null; O.omegaEngine.action(state, 'wheel-in', v, env); rolled += 1; }
    times.push(picture());
    if (state.rung !== 'cosmos') after += 1;
  }
  if (state.rung !== 'galaxy') throw new Error(`after ${rolled} rolls of the wheel the dive ended in ${state.rung}, not in a galaxy (the web at ${state.cosmos.root.cam.z.toFixed(1)} of ${S.ZOOM.most})`);
  return times.map((ms, n) => ({ ms, which: n + 1 })).sort((a, b) => b.ms - a.ms).slice(0, FIRST);
}

if (process.argv[2] === '--one') {
  console.log(`DIVE ${JSON.stringify(dive(process.argv[3]))}`);
  process.exit(0);
}
if (os.hostname().toUpperCase() === 'SERVER') {
  console.log('NOT JUDGED: speed is never measured on SERVER');
  process.exit(0);
}

const compile = (from, to) => {
  const files = ['cyclical/dive.ts', 'cyclical/def.ts', 'knobs.ts', 'engine.ts'].map((file) => path.join(from, 'app/lib/backdrops', file));
  const run = spawnSync(process.execPath, [path.join(ROOT, 'node_modules/typescript/bin/tsc'), ...files, '--outDir', to, '--rootDir', path.join(from, 'app/lib'), '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { cwd: ROOT, encoding: 'utf8' });
  if (!fs.existsSync(path.join(to, 'backdrops/cyclical/dive.js'))) throw new Error(`could not compile ${from}\n${run.stdout.slice(0, 800)}`);
};
/** Main's own files, laid beside: read out of git, nothing is checked out. */
const layMain = (to) => {
  fs.mkdirSync(to, { recursive: true });
  const tar = path.join(OUT, 'main.tar');
  execFileSync('git', ['archive', '--format=tar', '-o', tar, 'origin/main', 'app/lib'], { cwd: ROOT });
  execFileSync('tar', ['-xf', 'main.tar', '-C', path.basename(to)], { cwd: OUT });
};
const plantIn = (to) => {
  fs.cpSync(path.join(ROOT, 'app/lib'), path.join(to, 'app/lib'), { recursive: true });
  const file = path.join(to, FAULT[0]), text = fs.readFileSync(file, 'utf8');
  if (text.split(FAULT[1]).length !== 2) throw new Error('the plant does not find its line: aim it anew');
  fs.writeFileSync(file, text.replace(FAULT[1], () => FAULT[2]));
};
const once = (dir) => {
  const run = spawnSync(process.execPath, [__filename, '--one', dir], { encoding: 'utf8', maxBuffer: 1 << 26 }), line = /^DIVE (.*)$/m.exec(run.stdout);
  if (line === null) throw new Error(`a dive broke off\n${(run.stdout + run.stderr).slice(-800)}`);
  return JSON.parse(line[1]);
};
const middle = (list) => { const s = [...list].sort((a, b) => a - b), n = s.length >> 1; return s.length % 2 ? s[n] : (s[n - 1] + s[n]) / 2; };
/** In turns, and who goes first changes from round to round. */
function judge(ours, theirs) {
  const got = { ours: [], theirs: [] };
  for (let n = 0; n < ROUNDS; n += 1) for (const who of n % 2 ? ['ours', 'theirs'] : ['theirs', 'ours']) got[who].push(once(who === 'ours' ? ours : theirs));
  const at = (list, rank) => middle(list.map((dive) => dive[rank].ms));
  const places = Array.from({ length: FIRST }, (_, rank) => { const [a, b] = [at(got.ours, rank), at(got.theirs, rank)]; return { rank, a, b, may: b * MORE + SPARE, which: got.ours.map((dive) => dive[rank].which).join('/') }; });
  const over = places.filter((p) => p.a > p.may);
  const say = (p) => `${p.a.toFixed(0)} ms beside ${p.b.toFixed(0)}`;
  return { good: over.length === 0, text: `${places.map(say).join(', ')}${over.map((p) => `; OVER: number ${p.rank + 1}, ${say(p)}, at most ${p.may.toFixed(0)} (picture ${p.which} of the dive)`).join('')}` };
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
let bad = 0;
const claim = (name, good, text) => { console.log(`${good ? 'ok  ' : 'FAIL'} ${name.padEnd(8)} ${text}`); if (!good) bad += 1; };
layMain(path.join(OUT, 'main-src'));
compile(path.join(OUT, 'main-src'), path.join(OUT, 'main'));
compile(ROOT, path.join(OUT, 'ours'));
const said = judge(path.join(OUT, 'ours'), path.join(OUT, 'main'));
claim('LONGEST', said.good, `the ${FIRST} longest pictures of the way into a galaxy, beside main's: ${said.text}`);
if (process.argv.includes('--plant')) {
  plantIn(path.join(OUT, 'plant-src'));
  compile(path.join(OUT, 'plant-src'), path.join(OUT, 'plant'));
  // (Beside this branch's own, which is whole: main may still have the fault.)
  const wrong = judge(path.join(OUT, 'plant'), path.join(OUT, 'ours'));
  claim('PLANT', !wrong.good, `the climate in one picture again${wrong.good ? ': NOT SEEN' : ', red as wanted'}: ${wrong.text}`);
}
fs.rmSync(OUT, { recursive: true, force: true });
process.exit(bad === 0 ? 0 : 1);
