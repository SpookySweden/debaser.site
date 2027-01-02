/*
 * HOME IS SWITCHED OFF (Luke, 2026-12-22: "Home galaxy for now will be switched off. Will be implemented better later";
 * app/lib/backdrops/cyclical/home-switch.ts): nothing of HOME shows in OMEGA, and OMEGA opens on the whole web.
 *   1. the switch is off as the site ships it;
 *   2. no galaxy of any cycle has HOME's seed, and the ones that stand where it stood are ordinary: their place's kind, a stage of life;
 *   3. OMEGA opens on the whole web at every moment of the hour, and ESC goes back to it;
 *   4. the web: no ring, name or edge line is drawn, near the middle or away from it, though the page has told it a home's name;
 *   5. the words: no HOME in the corner, the hover or the key;
 *   6. inside the galaxy that stands there: its stage is said, and no reading, name or panel of HOME's comes, though a home is told;
 *   7. a scene saved inside HOME opens on the whole web, and one saved in an ordinary galaxy still opens in it;
 *   8. the corner says how to go into a galaxy, on the web only; and the page mounts HOME's panel behind the switch.
 * Seen red every time it runs: the same claims are asked again with the switch ON, and every one of them must fail there.
 * Run: node Temp/check-omega-home-off.cjs
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const PLANT = process.argv.includes('--on');
if (PLANT) process.env.NEXT_PUBLIC_OMEGA_HOME = 'on';
else delete process.env.NEXT_PUBLIC_OMEGA_HOME;
const { loadTs } = require('./cyclical/ts-load.cjs');
const LIB = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const mod = (name) => loadTs(path.join(LIB, ...`${name}.ts`.split('/')));
const [SW, D, S, C, G, P, CO, MM, MK, RO, HA] = ['home-switch', 'dive', 'sim', 'cycle', 'galaxies', 'places', 'cosmology', 'map-marks', 'map-key', 'readout', 'home-arrival'].map((n) => mod(`cyclical/${n}`));
const { CYCLICAL_DEF } = mod('cyclical/def');
const K = mod('knobs');
// ONE BLACK HOLE: a tiny ring shows one of its steps in the first picture of a view and both from the second on (`one-hole-map.ts` TINY): a second drawing of one moment (claim 4's) differs by that. Off here; check-omega-one-hole owns it.
mod('cyclical/one-hole-map').TINY.on = false;
const { DYES } = mod('engine');

const claims = [];
const claim = (n, right, what) => claims.push({ n, right, what });
const VALUES = K.parseValues(CYCLICAL_DEF, { detail: 'low', twinkle: 0, crowd: 0 });
const ENV = { w: 320, h: 180, pointer: null, solids: [], random: () => 0.5, ground: 0 };
const PALETTE = Object.fromEntries(DYES.map((name, i) => [name, 0xff000000 | (0x404040 + i * 0x030507)]));
let at = 0;
S.CYCLICAL_CLOCK.now = () => at;
const HOUR = 60 * 60_000;
/** OMEGA opened `minute` minutes into cycle `n`. */
const open = (n, minute) => {
  at = C.CYCLE_EPOCH + n * HOUR + minute * 60_000;
  const state = D.omegaEngine.init(ENV, VALUES);
  D.omegaEngine.step(state, VALUES, ENV);
  return state;
};
/** The dot that started nearest the universe's middle: HOME's, when HOME is on. */
const middleOf = (state) => S.homeDotOf(state.cosmos.cycle);
const near = (a, b) => Math.abs(a - b) < 1e-6;
const whole = (cam, state) => near(cam.z * CO.spreadAt(state.cosmos.rails.f), 1) && cam.x === S.HOME_CAM.x && cam.y === S.HOME_CAM.y;

// 1.
claim(1, SW.HOME.on === false, 'the switch is off');

// 2.
for (const n of [3, 40, 424]) {
  const { cosmos } = open(n, 20);
  const q = cosmos.cycle.matter;
  const seeds = Array.from({ length: q.n }, (_, i) => G.galaxySeed(cosmos.u, cosmos.n, q, i));
  claim(2, !seeds.includes(G.HOME_SEED), `cycle ${n}: none of its ${q.n} galaxies has HOME's seed`);
  const places = P.placesOf(cosmos.cycle);
  claim(2, !places.home.includes(1), `cycle ${n}: no patch is HOME`);
}

// 3. (While the galaxies spread out and draw in, so the whole web is not the resting zoom.)
for (const minute of [18, 30, 45]) {
  const state = open(424, minute);
  const { root } = state.cosmos;
  claim(3, whole(root.cam, state) && whole(root.camTo, state), `minute ${minute}: opens on the whole web (zoom ${root.cam.z.toFixed(3)}, spread ${CO.spreadAt(state.cosmos.rails.f).toFixed(3)})`);
  root.camTo = { x: 1, y: 1, z: 9 };
  D.omegaEngine.action(state, 'wide', VALUES, ENV);
  claim(3, whole(root.camTo, state), `minute ${minute}: ESC goes back to the whole web`);
}

// 4 and 5. The web, told a home as the page tells it.
const NAMED = HA.homeAction({ system: 0, planet: 0, name: 'NEW DEBASER', colour: 0 });
for (const [what, camera] of [['the whole web', null], ['close by where it stood', (d) => ({ x: d.x, y: d.y, z: 6 })], ['far from where it stood', (d) => ({ x: d.x + 90, y: d.y, z: 6 })]]) {
  const state = open(424, 20);
  const { cosmos } = state;
  D.omegaEngine.action(state, NAMED, VALUES, ENV);
  const dot = middleOf(state);
  if (camera !== null) cosmos.root.cam = cosmos.root.camTo = camera({ x: cosmos.rails.matterX[dot], y: cosmos.rails.matterY[dot] });
  const pixels = new Uint32Array(ENV.w * ENV.h);
  D.omegaEngine.render(state, VALUES, pixels, PALETTE, ENV);
  MM.MAP_MARKS.on = false;
  const bare = new Uint32Array(ENV.w * ENV.h);
  D.omegaEngine.render(state, VALUES, bare, PALETTE, ENV);
  MM.MAP_MARKS.on = true;
  const marks = bare.reduce((sum, v, i) => sum + (v !== pixels[i] ? 1 : 0), 0);
  claim(4, marks === 0, `${what}: no mark over it (${marks} cells)`);
  const meters = D.omegaEngine.meters(state, VALUES, ENV);
  claim(5, !meters.some((m) => m.id.startsWith('home')), `${what}: no reading of HOME's`);
  claim(5, !/HOME/.test(RO.whereLine(meters, cosmos.rails.f)), `${what}: the corner says ${RO.whereLine(meters, cosmos.rails.f)}`);
}
{
  const { cosmos } = open(424, 20);
  const said = S.galaxyLine(cosmos, middleOf({ cosmos }));
  claim(5, !/HOME/.test(said), `the hover of the galaxy that stands there: ${said.split('\n')[0]}`);
  claim(5, !JSON.stringify(MK.keyRows(S.RAMP)).includes('HOME'), 'the key has no HOME line');
}

// 6. Into the galaxy that stands there.
const inside = open(424, 20);
{
  const dot = middleOf(inside);
  D.omegaEngine.action(inside, NAMED, VALUES, ENV);
  D.dive(inside, dot, VALUES, ENV);
  for (let k = 0; k < 40; k += 1) D.omegaEngine.step(inside, VALUES, ENV);
  if (inside.rung !== 'galaxy') throw new Error(`the dive did not arrive (${inside.rung})`);
  const meters = D.omegaEngine.meters(inside, VALUES, ENV);
// (HOME has a stage of its own too since RED GLOW, 2026-12-22, so this stands outside the plant.)
  if (!meters.some((m) => m.id === 'galaxy-stage') || RO.galaxyLines(meters).galaxy === null) throw new Error('6: the galaxy that stands there says its stage of life');
  claim(6, !HA.inHome(meters) && !meters.some((m) => m.id.startsWith('home')), 'no reading of HOME\'s inside it');
}

// 7. Saved scenes.
{
  const part = D.sceneOut(inside);
  const go = (galaxy) => {
    const state = open(424, 30);
    state.cosmos.root.cam = state.cosmos.root.camTo = { x: 1, y: 1, z: 9 };
    D.sceneIn(state, { ...part, galaxy }, VALUES, ENV);
    return state;
  };
  const back = go(G.HOME_SEED);
  claim(7, back.rung === 'cosmos' && back.galaxy === null && whole(back.cosmos.root.cam, back), `a scene saved inside HOME opens on the whole web (${back.rung}, zoom ${back.cosmos.root.cam.z.toFixed(3)})`);
  // (True with the switch on too, so it stands outside the plant.)
  const other = go(77);
  for (const minute of [10, 30, 45]) {
    const kept = open(424, minute);
    const again = open(424, minute);
    again.cosmos.root.cam = again.cosmos.root.camTo = { x: 1, y: 1, z: 9 };
    D.sceneIn(again, D.sceneOut(kept), VALUES, ENV);
    claim(7, whole(again.cosmos.root.cam, again), `minute ${minute}: a scene saved on the whole web comes back on it (zoom ${again.cosmos.root.cam.z.toFixed(3)})`);
  }
  if (other.rung !== 'galaxy' || other.seed !== 77) throw new Error('7: a scene saved in an ordinary galaxy still opens in it');
}

// 8.
{
  const web = [{ id: 'scale', value: 0 }, { id: 'view-ly', value: 9e10 }];
  claim(8, RO.wayIn(web, false) === RO.WAY_IN.click && RO.wayIn(web, true) === RO.WAY_IN.wheel, `the way in: ${RO.wayIn(web, false)}; by the wheel: ${RO.wayIn(web, true)}`);
  if (RO.wayIn([{ id: 'scale', value: 1 }, ...web.slice(1)], false) !== null || RO.wayIn(web.slice(0, 1), false) !== null) throw new Error('8: it is said on the web only');
  const page = fs.readFileSync(path.join(__dirname, '..', 'app', 'components', 'backdrops', 'CyclicalReadout.tsx'), 'utf8');
  const gated = page.split('<HomeArrival').length - 1 === (page.match(/\{HOME\.on && <Contained [^>]*><HomeArrival/g) ?? []).length;
  if (!gated) throw new Error("8: the page mounts HOME's panel behind the switch");
}

const red = claims.filter((c) => !c.right);
if (PLANT) {
  console.log(JSON.stringify({ red: red.length, green: claims.filter((c) => c.right).map((c) => `${c.n}: ${c.what}`) }));
  process.exit(0);
}
for (const c of red) console.log(`RED ${c.n}: ${c.what}`);
if (red.length > 0) process.exit(1);
const plant = spawnSync(process.execPath, [__filename, '--on'], { encoding: 'utf8' });
if (plant.status !== 0) throw new Error(`with the switch on it did not run: ${plant.stderr.slice(-800)}`);
const on = JSON.parse(plant.stdout.trim().split('\n').pop());
if (on.green.length > 0) throw new Error(`with the switch ON these still pass, so they prove nothing:\n  ${on.green.join('\n  ')}`);
for (const c of claims) if (process.argv.includes('--say')) console.log(`ok ${c.n}: ${c.what}`);
console.log(`home-off checks passed: ${claims.length} claims, each red with the switch on (${on.red})`);
