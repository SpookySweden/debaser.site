/**
 * LOOK BACK (docs/lanes/look-back/REPORT.md): each far galaxy of the sky behind OMEGA's map is seen as it was when its light set off. `cyclical/looking-back.ts` (the law), `nightmap.ts` `withBehind` (the list), `seeing/looking.ts` `stretchedInk` (the red).
 *   1. the law gives the known numbers: how far one sees, how old and how long on its way the light of a redshift of 8.13, 3 and 1 is;
 *   2. light set off before it arrives, never before the fog cleared, and earlier the farther off it comes from;
 *   3. none shines whose first suns' light cannot have come yet;
 *   4. the same minute is the same sky, run to, run back to or jumped to; none of the night sky's own specks has moved, and the first of them are all here;
 *   5. farther is redder, a near one has the very ink of the map, past the last red the eye sees none (HEAT does);
 *   6. the work is spread: no picture but the first makes more than a quarter of the list; and run to by small steps the sky is the one jumped to;
 *   7. the words are the table's, for twenty of them; none for light younger than ten million years, none where the clock stands;
 *   8. only what is SEEN answers: each speck drawn answers for itself, one behind a sun, a cloud or the day does not, nor does the empty sky;
 *   9. in a real picture: switched off (as it is shipped) the sky is asked for exactly as before, `withBehind` never, and the painted ones by the map's own share; on, one pointed at says its words, and the corner has its line.
 * `--plants`: each bug below put into the code as it is read, which must turn this check red.
 * Run: node Temp/check-omega-look-back.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const ts = require('typescript');

const LIB = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const PLANTS = [
  ["the map's picture for how big space was", 'cyclical/looking-back.ts', '  if (years <= TODAY_YEARS) return measured(years);', '  if (years <= TODAY_YEARS) return widthAt(fOfYears(years)) / widthAt(fOfYears(TODAY_YEARS));'],
  ['light from the days to come', 'cyclical/looking-back.ts', 'const road = roadAt(years) - off;', 'const road = roadAt(years) + off;'],
  ['each as it is this minute', 'cyclical/nightmap.ts', 'alight(lives, b.patch, then)', 'alight(lives, b.patch, f)'],
  ['light from before the fog cleared', 'cyclical/looking-back.ts', 'years < CLEARED_YEARS || road < 0 ? null', 'false ? null'],
  ['a sky that remembers the last one', 'cyclical/nightmap.ts', 'if (kept.steps[part] === step) continue;', 'if (kept.steps[part] >= step) continue;'],
  ['directions of its own', 'cyclical/looking-back.ts', '(seed ^ 0x3c6ef372)', '(seed ^ 0x3c6ef373)'],
  ['no red', 'seeing/looking.ts', 'cooled(eye, kelvin / red, NOW)', 'cooled(eye, kelvin, NOW)'],
  ['seen past the last red', 'seeing/looking.ts', 'LAST_RED = [4.9, 5.8]', 'LAST_RED = [49, 58]'],
  ['switched on as it is shipped', 'look-back-key.ts', 'on: false as boolean', 'on: true as boolean'],
  ['all of the list in one picture', 'cyclical/looking-back.ts', '  parts: 4,', '  parts: 1,'],
  ['each for the moment it is made', 'cyclical/nightmap.ts', 'Math.max(0, (step - part / BEHIND.parts) / NIGHTMAP.steps)', 'f'],
  ['the age it has now for the age it had', 'cyclical/light-words.ts', 'ageWords(yearsAt(then))', 'ageWords(yearsAt(f))'],
  ['words where the clock stands', 'cyclical/light-words.ts', 'measuresAt(f).age && f < STILL_FROM && ', ''],
  ['answers through a sun', 'cyclical/nightmap.ts', 'picture[Math.floor(sy) * w + Math.floor(sx)] !== overPage(black, g.ink, SMALL.dot * lit)', 'false'],
  ['asked for a light the night sky never laid', 'starfieldplus/draw-behind.ts', 'return farNow.along * t * t * (3 - 2 * t);', 'return 0.9 * farNow.along * t * t * (3 - 2 * t);'],
  ["the map's share asked at each part's own moment", 'cyclical/nightmap.ts', 'shareAlight(lives, (Math.floor(f * NIGHTMAP.steps + 1e-6) + 0.5) / NIGHTMAP.steps)', 'shareAlight(lives, f)'],
  ["the corner's line with the switch off", 'cyclical/dive.ts', 'if (LOOK_BACK.on && galaxy !== null && scaleOf', 'if (galaxy !== null && scaleOf'],
  ['whatever goes by under the hand', 'cyclical/dive.ts', '? hand.off : farUnder(galaxy, hand.drawn, x, y, env)', '? farUnder(galaxy, hand.drawn, x, y, env) : farUnder(galaxy, hand.drawn, x, y, env)'],
  ['a far galaxy over the name of a sun', 'cyclical/dive.ts', 'const words = probeGalaxy(state.galaxy, x, y, state.seed === HOME_SEED) ?? lightWords(state, state.galaxy, x, y, values, env);', 'const words = lightWords(state, state.galaxy, x, y, values, env) ?? probeGalaxy(state.galaxy, x, y, state.seed === HOME_SEED);'],
  ['the switch not asked', 'cyclical/dive.ts', 'if (LOOK_BACK.on) farSky.near', 'if (true) farSky.near'],
];
if (process.argv.includes('--plants')) {
  let next = 0;
  // (Three at a time.)
  const one = () => {
    if (next >= PLANTS.length) return;
    const n = next++, run = spawn(process.execPath, [__filename], { env: { ...process.env, LOOK_BACK_PLANT: String(n) } });
    let err = '';
    run.stderr.on('data', (d) => { err += d; });
    run.on('close', (code) => {
      const said = (err.match(/AssertionError[^\n]*?: ([^\n]*)/) ?? [])[1], caught = code !== 0 && said !== undefined;
      if (!caught) process.exitCode = 1;
      console.log(`${caught ? 'caught' : 'MISSED'} ${n} ${PLANTS[n][0]}: ${(said ?? err).slice(0, 170)}`);
      one();
    });
  };
  for (let k = 0; k < 3; k += 1) one();
} else main();
function main() {
const plant = process.env.LOOK_BACK_PLANT === undefined ? null : PLANTS[Number(process.env.LOOK_BACK_PLANT)];
const cache = new Map();
const load = (file) => {
  if (cache.has(file)) return cache.get(file).exports;
  let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (plant !== null && path.join(LIB, plant[1]) === file) {
    // (No assertion's failure: a plant that never went in has caught nothing.)
    if (text.split(plant[2]).length !== 2) throw new Error(`the plant does not find its line once in ${plant[1]}`);
    text = text.replace(plant[2], () => plant[3]);
  }
  const mod = { exports: {} };
  cache.set(file, mod);
  const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const req = (spec) => { if (!spec.startsWith('.')) return require(spec); const base = path.resolve(path.dirname(file), spec); return load([`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f))); };
  new Function('module', 'exports', 'require', `${js}\n//# sourceURL=${path.relative(LIB, file).replace(/\\/g, '/')}`)(mod, mod.exports, req);
  return mod.exports;
};
const L = (rel) => load(path.join(LIB, ...rel.split('/')));
const [K, C, R, N, E, V, G, KEY] = ['cyclical/looking-back.ts', 'cyclical/cosmology.ts', 'cyclical/rails.ts', 'cyclical/nightmap.ts', 'engine.ts', 'seeing/looking.ts', 'starfieldplus/nightsky.ts', 'look-back-key.ts'].map(L);
const Y = L('cyclical/light-words.ts');
let passed = 0;
const claim = (name, fn) => { fn(); passed += 1; console.log(`  ok  ${name}`); };
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a.toFixed(3)}, known ${b}`);
const min = (m) => m / 60;
const TODAY = C.fOfYears(K.TODAY_YEARS);
const cycle = R.makeCycle(R.CYCLICAL_SEED, 414, 'high');
const lives = R.patchRailsOf(cycle);
const SEED = 1234;
const list = K.behindOf(cycle, SEED);

claim('the law gives the known numbers', () => {
  near(K.TODAY_YEARS / 1e9, 13.79, 0.02, 'today, billion years');
  near(TODAY * 60, 23.21, 0.02, 'today, the minute');
  near(K.roadAt(K.TODAY_YEARS) / 1e9, 45.3, 0.15, 'how far one sees, billion light-years');
  // (A redshift, how far its light has come as things stand today, and how long that took: Planck 2018, by any cosmology calculator.)
  for (const [z, off, took] of [[8.13, 29.9, 13.16], [3, 21.1, 11.6], [1, 11.05, 7.93]]) {
    const then = K.thenOf(TODAY, off * 1e9);
    near(K.redOf(TODAY, then) - 1, z, 0.03 * (1 + z), `${off} billion light-years off, the redshift`);
    near((K.TODAY_YEARS - C.yearsAt(then)) / 1e9, took, 0.06, `${off} billion light-years off, how long its light was on its way`);
  }
});
claim('light set off before it arrives, never before the fog cleared, the earlier the farther', () => {
  const fog = C.fOfYears(K.CLEARED_YEARS);
  for (const m of [16, 23.2, 33, 45]) {
    let last = Infinity;
    for (let k = 1; k <= 1000; k += 1) {
      const then = K.thenOf(min(m), k * 5e7);
      if (then === null) { assert.ok(k * 5e7 > K.roadAt(C.yearsAt(min(m))), `at ${m} none comes only from past where one can see`); continue; }
      assert.ok(then < min(m) && then < last, `at minute ${m}, from ${(k / 20).toFixed(2)} billion ly: set off at ${(then * 60).toFixed(3)}`);
      assert.ok(then >= fog - 1e-9 && k * 5e7 <= K.roadAt(C.yearsAt(min(m))) + 1, `at minute ${m}, from ${(k / 20).toFixed(2)} billion ly: not before the fog cleared`);
      last = then;
    }
  }
  assert.equal(K.thenOf(min(4), 1e9), null, 'and none while the fog stands');
});
const inks = () => (ignite, tau, f) => ({ ink: E.pixel(200, 210, 255), left: Math.max(0, 1 - Math.max(0, f - ignite)) });
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 60) % 200 + 55, (n * 57 + 140) % 200 + 55, (n * 151 + 60) % 200 + 55)]));
/** (One list of the map's own, as the night sky hands the same one on until it changes: so what is kept is asked too.) */
const NEAR = [];
const skyAt = (m) => N.withBehind(NEAR, cycle, SEED, min(m), inks, palette, 0);
const offOf = new Map(list.map((b) => [`${b.x}/${b.y}`, b]));
claim('none shines whose first suns cannot be seen yet', () => {
  const first = C.yearsAt(lives.ignite.reduce((a, b) => Math.min(a, b), 1));
  let most = 0;
  for (const m of [15.3, 15.6, 16, 16.8, 18, 20, 23.2, 30]) {
    const reach = K.roadAt(C.yearsAt(min(m))) - K.roadAt(first);
    const sky = skyAt(m);
    for (const g of sky) assert.ok(offOf.get(`${g.x}/${g.y}`).off <= reach, `at minute ${m} one shines from ${(offOf.get(`${g.x}/${g.y}`).off / 1e9).toFixed(1)} billion ly; its first suns' light has come from ${(reach / 1e9).toFixed(1)}`);
    most = Math.max(most, sky.length);
  }
  assert.ok(most > 400, `and by minute 30 the sky has filled (${most})`);
  assert.equal(skyAt(14.9).length, 0, 'before the first suns there is none');
});
claim("the same minute is the same sky, however one came to it; and none of the night sky's own specks has moved", () => {
  const print = (m) => JSON.stringify(skyAt(m));
  const ways = [15.5, 17, 23.2, 31, 36.5, 48], there = ways.map(print), back = [...ways].reverse().map(print).reverse();
  assert.deepEqual(back, there, 'forwards and backwards are one');
  assert.notEqual(there[0], there[2], '(and two minutes are two skies)');
  // (The painted ones as `drawSmall` lays them: every empty cell it lights is where one of these stands.)
  const [w, h] = [400, 400];
  let [asked, met] = [0, 0];
  for (const [fx, fy, fz, rx, ry, rz, ux, uy, uz] of [[0, 0, 1, 1, 0, 0, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1]]) {
    const camera = { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal: 300 }, was = new Uint32Array(w * h), now = new Uint32Array(w * h), white = E.pixel(255, 255, 255);
    const look = { seed: SEED, grow: 1, before: () => 0, inks: [white], youngInks: [white], young: 0, black: E.pixel(0, 0, 0) };
    G.drawSmall(was, w, h, camera, { ...look, share: K.BEHIND.own });
    G.drawSmall(now, w, h, camera, { ...look, share: 0, real: list.filter((b) => b.rank < K.BEHIND.own).map((b) => ({ x: b.x, y: b.y, z: b.z, shape: 0, flat: 1, lean: 0, ink: white, lit: 1 })) });
    for (let i = 0; i < was.length; i += 1) if (was[i] !== 0) { asked += 1; if (now[i] !== 0) met += 1; }
  }
  assert.ok(asked > 60 && met === asked, `${met} of ${asked} painted ones stand where they stood`);
  const [dots] = [fs.readFileSync(path.join(LIB, 'starfieldplus', 'draw-behind.ts'), 'utf8').match(/SMALL_SHARE = ([\d.]+)/)[1]];
  assert.equal(Number(dots), K.BEHIND.own, 'the first of them are the night sky\'s own share');
});
claim('farther is redder; a near one has the ink of the map; past the last red the eye has none, and HEAT has', () => {
  const real = Object.fromEntries(E.DYES.map((name) => [name, E.pixelFromHex(new RegExp(`--dye-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(fs.readFileSync(path.join(LIB, '..', '..', 'theme', 'tokens.css'), 'utf8'))[1])]));
  const own = real['light-blue'], rgb = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  for (const layer of ['off', 'natural']) {
    V.SEEING.layer = layer;
    assert.deepEqual(rgb(V.stretchedInk(real, own, 1, 1)), rgb(own), `${layer}: at no distance its own ink`);
    let last = -Infinity;
    for (const red of [1, 1.5, 2, 3, 4, 4.8]) { const [r, , b] = rgb(V.stretchedInk(real, own, 1, red)); const warm = (r - b) / Math.max(1, r); assert.ok(warm >= last - 0.02 && r > 60, `${layer}: stretched ${red} times it is redder (${warm.toFixed(2)} after ${last.toFixed(2)}, red ${r})`); last = warm; }
    assert.ok(last > 0.5, `${layer}: and red at the last (${last.toFixed(2)})`);
    assert.deepEqual(rgb(V.stretchedInk(real, own, 1, 5.9)), [0, 0, 0], `${layer}: past the last red nothing is left`);
  }
  V.SEEING.layer = 'heat';
  assert.ok(Math.max(...rgb(V.stretchedInk(real, own, 1, 6.5))) > 60, 'HEAT sees on');
  V.SEEING.layer = 'off';
});
claim('the work is spread over pictures, and small steps come to the sky a jump comes to', () => {
  let made = 0;
  const count = () => { const of = inks(); return (...a) => { made += 1; return of(...a); }; };
  const at = (f) => { made = 0; const sky = N.withBehind(NEAR, cycle, SEED, f, count, palette, 0); return { sky, made }; };
  let most = 0;
  at(min(24));
  let last;
  for (let k = 1; k <= 200; k += 1) { last = at(min(24) + k / 36000); most = Math.max(most, last.made); }
  const run = JSON.stringify(last.sky), all = last.sky.length;
  at(min(40));
  assert.equal(JSON.stringify(at(min(24) + 200 / 36000).sky), run, 'jumped to, it is the sky that was run to');
  // (And after THE TURN, where how many there are goes by the map's share.)
  for (const m of [37.5, 41, 45]) {
    let ran;
    at(min(m) - 90 / 36000);
    for (let k = 1; k <= 97; k += 1) ran = JSON.stringify(at(min(m) + (k - 90) / 36000).sky);
    at(min(20));
    assert.equal(JSON.stringify(at(min(m) + 7 / 36000).sky), ran, `at minute ${m} too`);
  }
  assert.ok(most > 0 && most <= all / 3, `the most made anew in one picture: ${most} of ${all}`);
});
claim("the words are the table's", () => {
  let said = 0;
  for (let k = 0; k < 20; k += 1) {
    const [m, b] = [[17, 19, 23.2, 30, 38][k % 5], list[k * 37]], then = K.thenOf(min(m), b.off);
    if (then === null) continue;
    const [now, was] = [C.yearsAt(min(m)), C.yearsAt(then)], words = Y.seenAsWords(min(m), then);
    // (Read back as numbers.)
    const read = [...words.matchAll(/([\d.,]+) (BILLION|MILLION|)/g)].map(([, n, size]) => Number(n.replace(/,/g, '')) * (size === 'BILLION' ? 1e9 : size === 'MILLION' ? 1e6 : 1));
    assert.ok(/^SEEN AS IT WAS .* YEARS AGO\nTHE UNIVERSE WAS .* YEARS OLD$/.test(words), words);
    assert.ok(Math.abs(read[0] - (now - was)) <= 0.051e9 && Math.abs(read[1] - was) <= 0.051 * Math.max(1e6, was >= 1e9 ? 1e9 : 1e6) + 1e4, `${(b.off / 1e9).toFixed(1)} billion ly at minute ${m}: ${words.replace('\n', ' / ')}`);
    said += 1;
  }
  assert.ok(said >= 15, `${said} of them asked`);
  assert.equal(Y.seenAsWords(min(23.2), K.thenOf(min(23.2), 5e6)), null, 'light five million years old says nothing');
  assert.match(Y.seenAsWords(min(23.2), K.thenOf(min(23.2), 2e7)), /MILLION YEARS AGO/, 'light twenty million years old does');
  for (const f of [0.851, 0.9, 0.95]) assert.equal(Y.seenAsWords(f, 0.6), null, 'where the clock stands nothing is said');
});
claim('only what is seen answers', () => {
  const [w, h] = [400, 400], camera = { fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, focal: 300 }, sky = skyAt(23.2), page = E.pixel(3, 7, 5);
  const draw = () => { const px = new Uint32Array(w * h); G.drawSmall(px, w, h, camera, { seed: SEED, share: 0, grow: 1, before: () => 0, inks: [], youngInks: [], young: 0, black: E.pixel(0, 0, 0), real: sky }); return px; };
  const px = draw(), spots = [];
  for (let i = 0; i < px.length; i += 1) { if (px[i] === 0) px[i] = page; else if (Math.max(px[i] & 255, (px[i] >>> 8) & 255, (px[i] >>> 16) & 255) > 24) spots.push(i); }
  assert.ok(spots.length > 15, `${spots.length} to be pointed at`);
  const near = (i) => N.behindUnder(px, w, h, camera, (i % w) + 0.5, Math.floor(i / w) + 0.5, () => 1, E.pixel(0, 0, 0));
  let own = 0;
  for (const i of spots) if (near(i) !== null) own += 1;
  assert.ok(own >= spots.length * 0.95, `${own} of ${spots.length} drawn answer`);
  for (const [what, ink] of [['a sun', E.pixel(255, 240, 220)], ['the day', E.pixel(90, 130, 200)], ['the empty sky', page]]) {
    let still = 0;
    for (const i of spots) { const was = px[i]; px[i] = ink; const said = near(i); px[i] = was; const alone = spots.every((q) => q === i || Math.hypot((q % w) - (i % w), Math.floor(q / w) - Math.floor(i / w)) > 4); if (alone && said !== null) still += 1; }
    assert.equal(still, 0, `behind ${what} ${still} answer all the same`);
  }
  // (Nearly its own colour: the ground of a world, or its air.)
  let field = 0;
  for (const i of spots) { const was = px.slice(); for (let v = -3; v <= 3; v += 1) for (let u = -3; u <= 3; u += 1) { const q = i + v * w + u; if (q >= 0 && q < px.length) px[q] = was[i] + 0x010001; } if (near(i) !== null) field += 1; px.set(was); }
  assert.equal(field, 0, `in a field of nearly its own colour ${field} answer`);
  let empty = 0;
  for (let k = 0; k < 400; k += 1) { const [x, y] = [(k * 37) % w, (k * 91) % h]; if (spots.every((i) => Math.hypot((i % w) - x, Math.floor(i / w) - y) > 5) && N.behindUnder(px, w, h, camera, x, y, () => 1, E.pixel(0, 0, 0)) !== null) empty += 1; }
  assert.ok(empty <= 4, `the empty sky answers ${empty} times of 400 (specks fainter than those asked of)`);
});
claim('switched off, the sky is asked for as before; on, one pointed at says its words', () => {
  assert.equal(KEY.LOOK_BACK.on, false, 'it is shipped off');
  assert.equal(KEY.lookBackAsked('?lookback=1') && !KEY.lookBackAsked('?lookback=0') && !KEY.lookBackAsked(''), true, 'its key opens it');
  // One picture close to a star, off and on: what the painter is handed.
  const [S, O, T] = ['cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/cycle.ts'].map(L);
  S.AUTO.on = false;
  S.CYCLICAL_CLOCK.now = () => T.CYCLE_EPOCH + (24 + TODAY) * 3_600_000;
  const handed = [], [painter, with_] = [G.drawSmall, N.withBehind];
  let asked = 0;
  G.drawSmall = (...a) => { handed.push({ share: a[4].share, real: a[4].real.length }); return painter(...a); };
  N.withBehind = (...a) => { asked += 1; return with_(...a); };
  const v = L('knobs.ts').parseValues(L('cyclical/def.ts').CYCLICAL_DEF, { minutes: 60, detail: 'low' });
  const env = { w: 128, h: 72, pointer: null, solids: [], random: () => 0.5, ground: 0, still: true }, px = new Uint32Array(128 * 72), engine = O.omegaEngine;
  const state = engine.init(env, v), picture = () => { engine.step(state, v, env); engine.render(state, v, px, palette, env); };
  picture();
  const { matterIn } = state.cosmos.rails;
  S.centreOnDot(state.cosmos, matterIn.findIndex((q, i) => i > 500 && q !== 1), S.ZOOM.most);
  engine.action(state, 'wheel-in', v, env);
  for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) picture();
  assert.equal(state.rung, 'galaxy', 'in a galaxy');
  L('starfieldplus/sim.ts').goTo(state.galaxy, 0, O.galaxyValues(state, v));
  picture(); state.galaxy.visit.arrive = 1; Object.assign(state.galaxy.visit, { zoom: 2, shown: 2 });
  for (let k = 0; k < 4; k += 1) picture();
  const off = handed.at(-1);
  assert.ok(off.share > 0.1 && off.real <= 160 && asked === 0, `off: the painted ones by the map's share (${off.share.toFixed(3)}), the map's own ${off.real}, the law asked ${asked} times`);
  KEY.LOOK_BACK.on = true;
  picture();
  const on = handed.at(-1);
  assert.ok(on.share === 0 && on.real > off.real + 100, `on: no dice (${on.share}), and ${on.real} in the list`);
  // Every cell asked, as a hand would: some say when their light set off; the corner has its line.
  const asked_ = () => { const words = new Set(); for (let y = 0; y < 72; y += 2) for (let x = 0; x < 128; x += 2) { const said = engine.probe(state, x, y, v, env); if (/SEEN AS IT WAS/.test(said ?? '')) words.add(said); } return words; };
  const says = asked_(), corner = () => Y.oldestLine(engine.meters(state, v, env));
  assert.ok(says.size >= 3, `${says.size} different answers from the far sky`);
  // A hand that rests: the galaxy under it as it came to rest stays the answer while the sky turns on; moved, it is let go.
  env.still = false; picture();
  let kept = null;
  for (let y = 4; y < 68 && kept === null; y += 1) for (let x = 4; x < 124 && kept === null; x += 1) {
    env.pointer = null; const said = engine.probe(state, x, y, v, env); if (!/SEEN AS/.test(said ?? '')) continue;
    env.pointer = { x, y, down: false }; picture(); const first = engine.probe(state, x, y, v, env); if (!/SEEN AS/.test(first ?? '')) continue;
    for (let k = 0; k < 90; k += 1) picture();
    const under = L('starfieldplus/hands-picks.ts'), real = under.bodyUnder;
    if (real(state.galaxy, x, y) !== null) continue; // (a sun has come by itself: another)
    const later = engine.probe(state, x, y, v, env);
    under.bodyUnder = () => [0, -1];
    const sun = engine.probe(state, x, y, v, env);
    under.bodyUnder = real;
    env.pointer = { x: x + 3, y, down: false }; for (let k = 0; k < 40; k += 1) picture();
    kept = { first, later, sun, moved: engine.probe(state, x + 3, y, v, env) };
  }
  assert.ok(kept !== null && kept.later === kept.first && kept.moved !== kept.first && / · SUN · /.test(kept.sun), `a second and a half on it says the same, moved it does not, and a sun come under the hand says its name: ${JSON.stringify(kept)}`);
  env.pointer = null; env.still = true; picture();
  assert.match(corner() ?? '', /^THE OLDEST LIGHT HERE SET OFF 1[0-3](\.\d)? BILLION YEARS AGO$/, 'the corner says how old the oldest is');
  KEY.LOOK_BACK.on = false;
  picture();
  assert.ok(asked_().size === 0 && corner() === null, 'off: no such words');
  assert.deepEqual(handed.at(-1), off, 'and off again as it was');
});
console.log(`check-omega-look-back: all ${passed} claims hold`);
}
