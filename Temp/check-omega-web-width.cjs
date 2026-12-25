/*
 * THE MAP'S WIDTH GOES WITH THE WEB (docs/lanes/the-web/FEEDBACK.md, 25 December, 20:04Z; app/lib/backdrops/cyclical/map-width.ts).
 *   1. no web: the corner's words at six places on one way in (the whole map, a rope, one galaxy, among its arms, one sun, a world) and the hover's at
 *      three are `main`'s, letter for letter (Temp/omega-web-width-main.json: recorded by this very file from `main`'s own code, `--record <its folder>`);
 *   2. each of the four ways into the web, told on by the page through the sky's own door while the sky is there, makes the map 2 billion wide at once; told off, 93 again;
 *   3. with the web on the whole map says 1.9 of 90 billion at half past (2 of 93 at its widest), and no galaxy, zoom or camera on that way in stands elsewhere by it;
 *   4. and the distances said do change: the two aren't one by mistake.
 * Seen red: `--plants`: 2 billion left in with the web off; the page's word not heard; a width read once as the file loads.
 * Run: node Temp/check-omega-web-width.cjs [--plants]
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const GOLD = path.join(__dirname, 'omega-web-width-main.json');
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const ROOT = path.resolve(arg('--record') ?? path.join(__dirname, '..'));
const LIB = path.join(ROOT, 'app', 'lib', 'backdrops');
const WIDTH = path.join(LIB, 'cyclical', 'map-width.ts');
const DOOR = path.join(LIB, 'cyclical', 'web-door.ts');
const PLANTS = {
  '2 billion left in with the web off': [WIDTH, 'on.size > 0 ? WEB_LY : UNIVERSE_LY', 'WEB_LY'],
  'the page not heard': [DOOR, '    widthSaid(name);\n', ''],
  'read once, as the file loads': [WIDTH, 'export const mapLy = (): number => (on.size > 0 ? WEB_LY : UNIVERSE_LY);', 'const once = on.size > 0 ? WEB_LY : UNIVERSE_LY;\nexport const mapLy = (): number => once;'],
};
if (process.argv.includes('--plants')) {
  let missed = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' });
    const red = /^RED[^\n]*/m.exec(run.stdout)?.[0];
    if (run.status !== 1 || red === undefined) missed += 1;
    console.log(run.status === 1 && red !== undefined ? `caught: ${name} (${red.slice(0, 200)})` : `MISSED: ${name}\n${(run.stdout + run.stderr).slice(-600)}`);
  }
  process.exit(missed === 0 ? 0 : 1);
}
if (arg('--plant') !== undefined) {
  const [file, from, to] = PLANTS[arg('--plant')];
  const real = fs.readFileSync;
  const text = real(file, 'utf8');
  if (text.split(from).length !== 2) throw new Error(`no such text to plant: ${from}`);
  fs.readFileSync = (at, ...rest) => (path.resolve(String(at)) === file ? text.replace(from, () => to) : real(at, ...rest));
}

delete process.env.NEXT_PUBLIC_OMEGA_HOME;
// (What is made a little at a time stops by the clock: here it counts the times it is asked, so two runs make the same.)
let ticks = 0;
performance.now = () => (ticks += 0.01);
const { loadTs } = require('./cyclical/ts-load.cjs');
const mod = (name) => loadTs(path.join(LIB, ...`${name}.ts`.split('/')));
const [D, S, C, R, P] = ['dive', 'sim', 'cycle', 'readout', 'places'].map((n) => mod(`cyclical/${n}`));
const values = mod('knobs').parseValues(mod('cyclical/def').CYCLICAL_DEF, { detail: 'low', cell: 4 });
S.AUTO.on = false;
let now = 0;
S.CYCLICAL_CLOCK.now = () => now;
S.CYCLICAL_CLOCK.perf = () => 0;
const newEnv = () => ({ w: 240, h: 120, pointer: null, solids: [], random: () => 0.5, ground: 0, cell: 4, loud: 0, still: false });

/** The whole way in, by the engine alone: what is said at each place, and where everything stands. */
function ride() {
  const env = newEnv();
  const [N, F] = [411, 0.5];
  now = C.CYCLE_EPOCH + (N + F) * 3_600_000;
  const state = D.omegaEngine.init(env, values);
  const step = (n) => { for (let k = 0; k < n; k += 1) { now += 16; D.omegaEngine.step(state, values, env); } };
  step(3);
  const { cosmos } = state;
  const q = cosmos.cycle.matter;
  const says = {}, hovers = {}, stands = {};
  const say = (what) => {
    const list = D.omegaEngine.meters(state, values, env);
    const { status, age } = R.readoutAt(now, 60, list);
    says[what] = [status, age, ...Object.values(R.webWords(list, { n: N, f: F }, true)), R.whereLine(list, F), R.widthReadout(now, 60, list), JSON.stringify(R.rulerMark(list))].map((line) => line ?? '-');
    stands[what] = JSON.stringify([state.rung, cosmos.root.cam, state.galaxy === null ? null : [state.galaxy.camera, state.galaxy.visit?.zoom], Array.from(cosmos.rails.matterX).reduce((a, b) => a + b, 0)]);
  };
  const places = P.placesOf(cosmos.cycle);
  const patch = (i) => P.patchIndexOf(q.qx[i], q.qy[i]);
  const dot = Array.from({ length: q.n }, (_, i) => i).find((i) => cosmos.rails.matterIn[i] !== 1 && P.KIND_IDS[places.kind[patch(i)]] === 'spiral' && P.PLACE_IDS[places.place[patch(i)]] === 'thread' && cosmos.cycle.ignite[i] < 0.4);
  if (dot === undefined) throw new Error('no lit spiral on a thread');
  say('the whole map');
  hovers['on the whole map'] = S.galaxyLine(cosmos, dot);
  const cam = S.camForDot(cosmos, dot, S.ZOOM.most, env.w / 2, env.h / 2, env);
  [cosmos.root.cam, cosmos.root.camTo] = [{ ...cam }, { ...cam }];
  step(2);
  say('a rope');
  hovers['in a rope'] = S.galaxyLine(cosmos, dot);
  D.dive(state, dot, values, env);
  for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) step(1);
  if (state.rung !== 'galaxy') throw new Error('not in the galaxy');
  step(60);
  say('one galaxy');
  const scale = () => D.omegaEngine.meters(state, values, env).find((r) => r.id === 'scale').value;
  const roll = () => { D.omegaEngine.action(state, 'zoom-in', values, env); step(40); };
  roll();
  roll();
  say('among its arms');
  hovers['in the galaxy, of itself'] = S.galaxyLine(cosmos, dot);
  for (const [what, at] of [['one sun', 2], ['a world', 3]]) {
    let k = 0;
    // (To a world by FOLLOW's key.)
    for (; k < 80 && scale() < at; k += 1) {
      if (at === 2) { roll(); continue; }
      // (A star without one: the next star's.)
      if (k % 5 === 0) { if (k > 0) D.omegaEngine.action(state, 'next', values, env); step(k > 0 ? 700 : 0); D.omegaEngine.action(state, 'follow', values, env); }
      step(140);
    }
    if (scale() < at) throw new Error(`${what}: never there (scale ${scale()}, ${JSON.stringify({ sun: state.galaxy.visit?.system, world: state.galaxy.visit?.planet, arrive: state.galaxy.visit?.arrive })})`);
    say(what);
  }
  return { says, hovers, stands };
}

if (arg('--record') !== undefined) {
  const { says, hovers } = ride();
  fs.writeFileSync(GOLD, `${JSON.stringify({ says, hovers }, null, 1)}\n`);
  console.log(JSON.stringify({ says, hovers }, null, 1));
  process.exit(0);
}

if (arg('--on') !== undefined) {
  mod('cyclical/map-width').widthSaid(mod('cyclical/under-words').SAYS.on);
  fs.writeSync(1, JSON.stringify(ride()));
  process.exit(0);
}

let red = 0;
const claim = (n, right, what) => {
  if (!right) red += 1;
  console.log(`${right ? 'ok ' : 'RED'} ${n}: ${what}`);
};
const gold = JSON.parse(fs.readFileSync(GOLD, 'utf8'));
const { mapLy } = mod('cyclical/map-width');
const { webDoor } = mod('cyclical/web-door');
const off = ride();
for (const [kind, list] of [['the corner', 'says'], ['the hover', 'hovers']]) {
  const names = Object.keys(gold[list]);
  const wrong = names.filter((name) => JSON.stringify(gold[list][name]) !== JSON.stringify(off[list][name]));
  claim(1, names.length === (list === 'says' ? 6 : 3) && wrong.length === 0, `no web: ${kind} says what main says at ${names.length} places${wrong.length === 0 ? '' : `, but at ${wrong.join(', ')}: ${JSON.stringify(off[list][wrong[0]])} for ${JSON.stringify(gold[list][wrong[0]])}`}`);
}
const some = D.omegaEngine.init(newEnv(), values);
const tell = (word) => webDoor.action(some, word, values, newEnv());
const [{ WEB, ROLL }, { SAYS }, { TOWARD_SAYS }] = ['web-words', 'under-words', 'toward-words'].map((n) => mod(`cyclical/${n}`));
for (const [name, way] of Object.entries({ 'the web in depth': WEB, 'one more roll out': ROLL, 'into the rope': SAYS, 'to one galaxy': TOWARD_SAYS })) {
  const before = mapLy();
  tell(way.on);
  const there = mapLy();
  tell(way.off);
  claim(2, before === 93e9 && there === 2e9 && mapLy() === 93e9, `${name}: ${before}, told on ${there}, told off ${mapLy()}`);
}
// (In a run of its own: a second ride in one run has the first one's stamps and galaxies ready, and stands a little elsewhere by that alone.)
const on = JSON.parse(spawnSync(process.execPath, [__filename, '--on', 'web'], { encoding: 'utf8', maxBuffer: 1e8 }).stdout);
claim(3, /^IN VIEW 1\.9 OF 90 BILLION /.test(on.says['the whole map'][5]), `the web on, the whole map: ${on.says['the whole map'][5]}`);
const moved = Object.keys(off.stands).filter((name) => off.stands[name] !== on.stands[name]);
claim(3, moved.length === 0, `nothing stands elsewhere by it at ${Object.keys(off.stands).length} places${moved.length === 0 ? '' : `, but at ${moved.join(', ')}`}`);
const same = ['the whole map', 'a rope'].filter((name) => off.says[name][5] === on.says[name][5]);
claim(4, same.length === 0 && Object.keys(off.hovers).every((name) => off.hovers[name] !== on.hovers[name]), `the distances said do change: a rope is ${off.says['a rope'][5]} | ${on.says['a rope'][5]}`);
process.exit(red === 0 ? 0 : 1);
