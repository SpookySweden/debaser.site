#!/usr/bin/env node
/*
 * LIFE SEEN FROM AFAR (`?life=1`; app/lib/life/worlds.ts, cyclical/life-live.ts, terrain/alive.ts), in plain node on OMEGA's own engine.
 *   node Temp/check-omega-life.cjs [--only 1,2] [--plants]
 *   1 the law: nothing without its causes, and each refusal says which   2 a life goes one way, in small steps, and is the same twice   3 off: no word, no mark, not a cell   4 on: a land bare, then taken spot by spot from its shores to its heights, then today's
 *   5 the hover says what the picture shows   6 marks come off with the key, and only suns on show have them
 */
const { spawn } = require('node:child_process');
const os = require('node:os');
const { story } = require('./THE-DEVICE/bench.cjs');
const [LAW, SKY, GROUND, LAND] = ['life/worlds.ts', 'cyclical/life-live.ts', 'terrain/alive.ts', 'terrain/alive-land.ts'];
const PLANTS = {
  'life without air': [1, LAW, "  if (!facts.thick) return none('air');\n", ''],
  'life on fire': [1, LAW, "  if (habitability({ ...facts, outAt: null }, litAt) < HABIT.line) return none(STOPS[kind] ?? 'dry');\n", ''],
  'green at once': [2, LAW, '=> (u <= 0 ? 0 : u >= 1 ? 1 : u);', '=> (u > 0 ? 1 : 0);'],
  'the heights before the shore': [4, LAND, 'TURN.height * Math.sqrt(Math.min(1, Math.max(0, height) / TURN.high))', 'TURN.height * (1 - Math.sqrt(Math.min(1, Math.max(0, height) / TURN.high)))'],
  'no patches': [4, LAND, 'return Math.min(1, Math.max(0, 0.5 + 0.75 * sum));', 'return 0.5;'],
  'a shore alive before anything is': [4, LAND, '(full === BIOME.SHELF ? grown.sea : grown.share)', '(full === BIOME.SHELF ? 1 : grown.share)'],
  'green before its time': [4, LAND, 'if (kept.shown[k] === now) continue;', 'if (true) continue;'],
  'never whole again': [4, LAND, "    BARED.delete(wt);\n    grown = { share: 1, sea: 1, bears: true };", "    return false;"],
  'a tile made anew forgets': [4, LAND, 'if (t.biome[k] !== kept.shown[k]) {', 'if (false) {'],
  'a bare world in the colour of its life': [4, GROUND, 'mix(rock[k], pal[half * BIOMES * TONES + k], step);', 'pal[half * BIOMES * TONES + k];'],
  'no life under a sun that stands still': [1, 'life/where.ts', 'return clamp01(w.living) * wet;', 'return clamp01(w.living) * wet * (w.water < 0.4 ? 0.25 : 1);'],
  'the hover by another clock': [5, SKY, 'return world === undefined ? words : `${words} · ${whyOf(world, years)}`;', 'return world === undefined ? words : `${words} · ${whyOf(world, 0)}`;'],
  'marks that stay': [6, SKY, '  if (!LIFE.on || !SHOWS.marks) return;\n', '  if (!LIFE.on) return;\n'],
  'marks on hidden suns': [6, SKY, "if (stage === 'BARE' || system === undefined || !onShow(galaxy, k, count)) continue;", "if (stage === 'BARE' || system === undefined) continue;"],
};
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
if (process.argv.includes('--plants')) {
  const todo = Object.keys(PLANTS), all = todo.length;
  let caught = 0;
  const one = async () => { for (let name = todo.shift(); name !== undefined; name = todo.shift()) {
    const claim = String(PLANTS[name][0]);
    const said = await new Promise((done) => { const run = spawn(process.execPath, [__filename, '--only', claim], { env: { ...process.env, LIFE_PLANT: name } }); let text = ''; for (const s of [run.stdout, run.stderr]) s.on('data', (d) => (text += d)); run.on('exit', (code) => done({ code, text })); });
    const red = said.text.split('\n').find((line) => line.startsWith(`FAIL ${claim}.`)), yes = said.code === 1 && red !== undefined;
    caught += yes ? 1 : 0;
    console.log(`${yes ? 'seen red' : 'NOT SEEN'}: ${name} | ${red ?? said.text.slice(-300)}`);
  } };
  Promise.all(Array.from({ length: Math.max(1, Math.min(4, os.cpus().length)) }, one)).then(() => { console.log(`life: ${caught} of ${all} faults seen`); process.exit(caught === all ? 0 : 1); });
  return;
}
const only = arg('--only')?.split(',').map(Number), plant = process.env.LIFE_PLANT === undefined ? null : [PLANTS[process.env.LIFE_PLANT].slice(1)];
let [bad, claims, claim] = [0, 0, 0];
const ok = (yes, what) => { claims += 1; if (!yes) bad += 1; console.log(`${yes ? 'ok  ' : 'FAIL'} ${claim}. ${what}`); };
const asked = (n) => { claim = n; return only === undefined || only.includes(n); };
const [w, h, N] = [320, 180, 60];
const s = story({ plant, w, h, N });
const [W, LL, SW, C, ST, A, P, BM, O] = ['../life/worlds', 'cyclical/life-live', 'cyclical/life-switch', 'cyclical/cosmology', 'starfieldplus/sim', 'starfieldplus/terrain/alive', 'starfieldplus/terrain/palette', 'starfieldplus/terrain/biome', 'cyclical/dive'].map((name) => s.lib(`${name}.ts`));
const say = (state, word) => s.E.action(state, word, s.values, s.env);
const differ = (a, b) => a.reduce((n, c, i) => n + (c !== b[i] ? 1 : 0), 0);
const at = () => { const state = s.begin(0.4); s.ask(state, s.X.DEVICE_SAYS.find); s.step(state, 40); return state; };
const world = (more) => W.livingWorld({ id: 's1p1', system: 1, planet: 1, kind: 'temperate', seed: 12345, water: 0.6, air: 0.5, living: 0.7, light: 1, moons: 1, suns: 1, litAt: 7e9, outAt: null, ...more });

if (asked(1)) {
  const refused = [[{ air: 0 }, 'air'], [{ water: 0 }, 'water'], [{ kind: 'volcanic', living: 0.05 }, 'burning'], [{ kind: 'ice', living: 0.15 }, 'frozen'], [{ litAt: null }, 'sun'], [{ kind: 'gas' }, 'ground'], [{ litAt: 7e9, outAt: 6.9e9 }, 'short']];
  const wrong = refused.filter(([more, why]) => world(more).never !== why).map(([, why]) => why);
  ok(wrong.length === 0, `no air, no water, fire, ice, no sun, no ground, too short a sun: none lives, and each says which (${wrong.join(', ') || 'all seven'})`);
  ok(world({ kind: 'eye', living: 0.3, water: 0.27 }).never === null, 'a world with one face to its sun lives in its ring of twilight');
  const good = world({});
  ok(good.never === null && good.stirsAt === 7e9 && good.greenAt >= 7.1e9 && good.greenAt <= 7.25e9, `air, water, mild, a sun: it stirs as its sun lights and is green ${((good.greenAt - 7e9) / 1e6).toFixed(0)} million years on`);
  ok(Object.values(W).length > 0 && W.whyOf(world({ air: 0 }), 9e9) === 'BARE: NO AIR' && W.whyOf(good, 7.09e9).startsWith('LIFE STIRS') && /^GREEN FOR 2\.\d BILLION YEARS: AIR, 60% SEA, A MILD SUN$/.test(W.whyOf(good, 9.9e9)), W.whyOf(good, 9.9e9));
}
if (asked(2)) {
  const one = world({ outAt: 12e9 }), order = { BARE: 0, STIRRING: 1, GREEN: 2, OVER: 3 };
  let [most, back, was, stage] = [0, 0, 0, 0];
  for (let y = 6.9e9; y < 12.4e9; y += 2e6) { const g = W.greenOf(one, y), now = order[W.stageOf(one, y)]; most = Math.max(most, Math.abs(g - was)); if (now < stage) back += 1; [was, stage] = [g, now]; }
  ok(most < 0.07 && back === 0 && stage === 3 && was === 0, `two million years at a time nothing jumps (${(most * 100).toFixed(1)} in 100 at most), no stage comes twice, and it ends bare`);
  const [a, b] = [at(), at()].map((state) => JSON.stringify(LL.livingWorlds(state.galaxy).worlds));
  const sea = world({}), years = [7.0e9, 7.05e9, sea.greenAt, sea.greenAt + 225e6, sea.greenAt + 450e6];
  ok(JSON.stringify(years.map((y) => [W.seaOf(sea, y) > 0, W.seaOf(sea, y) === 1, W.greenOf(sea, y)])) === JSON.stringify([[false, false, 0], [true, false, 0], [true, true, 0], [true, true, 0.5], [true, true, 1]]), 'the sea first and the land after: none of it while the shallows fill, half of it 225 million years on, all of it after 450');
  ok(a === b && a.length > 1e5, `worked out twice a galaxy's worlds are the same to the last number (${a.length} letters)`);
}
if (asked(3)) {
  const state = at();
  s.draw(state);
  ok(SW.LIFE.on === false && state.galaxy.terrain.alive === undefined && !s.E.meters(state, s.values, s.env).some((each) => /^life-/.test(each.id)), 'nobody asks: no word, no count, and the ground is told nothing');
}
if (asked(4)) {
  const state = at();
  say(state, SW.LIFE_SAYS.plain);
  s.step(state, 2);
  const known = LL.livingWorlds(state.galaxy), now = s.M.livedBy(state.galaxy).f, years = C.yearsAt(now);
  const told = known.worlds.filter((one) => one.never !== 'air' && one.never !== 'ground');
  ok(told.length > 50 && told.every((one) => state.galaxy.terrain.alive(one.system, one.planet).share === W.greenOf(one, years)) && known.worlds.filter((one) => one.never === 'air').every((one) => state.galaxy.terrain.alive(one.system, one.planet) === undefined), `each of ${told.length} worlds with air tells its ground how far it has grown; the airless say nothing`);
  const B = BM.BIOME, place = (b, half, n) => (half * BM.BIOMES + b) * P.TONES + n, live = new Set(A.UNDER.map(([b]) => b));
  const inks = Uint32Array.from({ length: BM.BIOMES * 2 * P.TONES }, (_, i) => 0xff000000 | (i * 7919)), plain = Uint32Array.from({ length: BM.BIOMES * P.TONES }, (_, i) => 0xff000000 | (i * 104729 + 17));
  const rock = A.rockInks(inks, A.inkStep({ share: 0, sea: 0, bears: true }), () => plain);
  let wrong = 0;
  for (let half = 0; half < 2; half += 1) for (let b = 0; b < BM.BIOMES; b += 1) for (let n = 0; n < P.TONES; n += 1) if (rock[place(b, half, n)] !== (b <= B.SEA_ICE || live.has(b) ? inks[place(b, half, n)] : plain[b * P.TONES + n])) wrong += 1;
  ok(wrong === 0 && A.rockInks(inks, A.inkStep({ share: 1, sea: 1, bears: true }), () => plain) === inks && A.rockInks(inks, A.inkStep({ share: 0, sea: 0, bears: false }), () => plain) === inks, `till its life comes a world's bare land is plain rock and sand, whatever colour it is to have; after, and where none ever comes, the very inks of today (${wrong})`);
  // A true world's ground, grown step by step in the tiles themselves.
  const one = known.worlds.find((each) => each.kind === 'temperate' && each.never === null), [T, AL] = ['starfieldplus/terrain/tiles', 'starfieldplus/terrain/alive-land'].map((name) => s.lib(`${name}.ts`));
  const ground = s.lib('starfieldplus/terrain/globe.ts').terrainWorld({ ...state.galaxy.terrain, sliced: false, riversAtOnce: true, worlds: new Map(), bodies: null, frame: 0 }, state.galaxy.systems, one.system, one.planet);
  const wt = T.makeWorldTiles(ground, true, false), all = () => wt.roots.flatMap((t) => [...t.biome]), heights = wt.roots.flatMap((t) => [...t.height]);
  const today = all(), under = new Map(A.UNDER), grow = (share, sea) => { AL.growLand(wt, { share, sea, bears: true }); return all(); };
  const bare = grow(0, 0), shallow = grow(0, 1);
  ok(bare.every((kind, k) => kind === (under.get(today[k]) ?? today[k])) && shallow.every((kind, k) => kind === (today[k] === B.SHELF || !under.has(today[k]) ? today[k] : under.get(today[k]))), `before its life not a spot of it is green and its shallows are clear; first they live, and nothing on the land (${today.filter((kind) => under.has(kind)).length} of ${today.length} spots will live)`);
  let [was, back, most, patches] = [shallow, 0, 0, 0];
  const came1 = new Map(), lands = today.map((kind, k) => k).filter((k) => under.has(today[k]) && today[k] !== B.SHELF);
  for (let n = 1; n <= 100; n += 1) { const now = grow(n / 100, 1); let came = 0; for (const k of lands) { if (now[k] === today[k] && was[k] !== today[k]) { came += 1; came1.set(k, n); } if (now[k] !== today[k] && was[k] === today[k]) back += 1; } most = Math.max(most, came / lands.length); was = now; }
  const mean = (list) => list.reduce((sum, k) => sum + came1.get(k), 0) / Math.max(1, list.length), sorted = [...lands].sort((p, q) => heights[p] - heights[q]), fifth = Math.floor(sorted.length / 5);
  const [low, high] = [mean(sorted.slice(0, fifth)), mean(sorted.slice(-fifth))];
  for (const k of lands) { const near = lands.filter((q) => Math.abs(heights[q] - heights[k]) < 0.02 && today[q] === today[k]); if (near.length > 3 && Math.max(...near.map((q) => came1.get(q))) - Math.min(...near.map((q) => came1.get(q))) >= 8) patches += 1; }
  ok(came1.size === lands.length && back === 0 && most < 0.08, `spot by spot, a hundredth of its way at a time: at most ${(most * 100).toFixed(1)} in 100 of the land at once, and none goes back`);
  ok(high - low > 15 && patches > lands.length * 0.5, `the shores and low plains at ${low.toFixed(0)} in 100, half the land by ${[...came1.values()].sort((p, q) => p - q)[lands.length >> 1]}, the heights at ${high.toFixed(0)}; and spots alike in height and kind come at different times (${patches} of ${lands.length})`);
  ok(JSON.stringify(was) === JSON.stringify(today) && AL.growLand(wt, { share: 1, sea: 1, bears: true }) === false, 'all grown it is the ground of today, and nothing is asked of it any more');
  grow(0.5, 1);
  wt.roots[0].biome = Uint8Array.from(wt.roots[0].full ?? today.slice(0, wt.roots[0].biome.length));
  const again = grow(0.5, 1), twin = T.makeWorldTiles(ground, true, false);
  AL.growLand(twin, { share: 0.5, sea: 1, bears: true });
  ok(JSON.stringify(again) === JSON.stringify(twin.roots.flatMap((t) => [...t.biome])), 'a piece of ground made anew is as far on as its neighbours, and worked out twice it is the same');
  AL.growLand(wt, undefined);
  ok(JSON.stringify(all()) === JSON.stringify(today), 'the key put away: the whole ground of today');
}
if (asked(5)) {
  const state = at();
  say(state, SW.LIFE_SAYS.marked);
  s.step(state, 2);
  const { galaxy } = state, known = LL.livingWorlds(galaxy), years = C.yearsAt(s.M.livedBy(galaxy).f);
  const wrong = known.worlds.filter((one) => LL.withLifeWords(galaxy, [one.system, one.planet], 'X') !== `X · ${W.whyOf(one, years)}`).length;
  const sun = known.worlds.find((one) => W.stageOf(one, years) === 'GREEN').system;
  ok(wrong === 0 && /^X.* · \d GREEN/.test(LL.withLifeWords(galaxy, [sun, -1], 'X')), `every world's hover says what it is at this moment (${years / 1e9 | 0} billion years): ${LL.withLifeWords(galaxy, [sun, known.worlds.find((one) => one.system === sun).planet], 'IT')}`);
}
if (asked(6)) {
  const state = at();
  const { visit } = state.galaxy, far = ST.zoomMost(state.galaxy, visit, O.galaxyValues(state, s.values)) * 0.25;
  Object.assign(visit, { zoom: far, shown: far });
  s.step(state, 5);
  s.draw(state);
  const plain = new Uint32Array(w * h), marked = new Uint32Array(w * h), few = new Uint32Array(w * h);
  say(state, SW.LIFE_SAYS.plain); s.step(state, 2);
  LL.drawLife(state.galaxy, false, 9999, () => null, plain, s.palette, w, h, 0);
  say(state, SW.LIFE_SAYS.marked);
  state.galaxy.sb.pins.fill(0);
  LL.drawLife(state.galaxy, false, 9999, () => null, marked, s.palette, w, h, 0);
  LL.drawLife(state.galaxy, false, 0, () => null, few, s.palette, w, h, 0);
  const lit = (px) => px.reduce((n, c) => n + (c !== 0 ? 1 : 0), 0);
  ok(lit(plain) === 0 && lit(marked) > 100 && lit(few) === 0, `the key's marks: ${lit(marked)} cells up, ${lit(plain)} put away, ${lit(few)} where no sun is on show`);
}
console.log(`LIFE: ${claims - bad} of ${claims} claims hold`);
process.exit(bad === 0 ? 0 : 1);
