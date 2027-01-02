#!/usr/bin/env node
/*
 * LIFE SEEN FROM AFAR (`?life=1`; app/lib/life/worlds.ts, cyclical/life-live.ts, terrain/alive.ts), in plain node on OMEGA's own engine.
 *   node Temp/check-omega-life.cjs [--only 1,2] [--plants]
 *   1 the law: nothing without its causes, and each refusal says which   2 a life goes one way, in small steps, and is the same twice   3 off: no word, no mark, not a cell   4 on: a bare world's globe has the inks of its bare ground, a grown one is today's
 *   5 the hover says what the picture shows   6 marks come off with the key, and only suns on show have them
 */
const { spawn } = require('node:child_process');
const os = require('node:os');
const { story } = require('./THE-DEVICE/bench.cjs');
const [LAW, SKY, GROUND] = ['life/worlds.ts', 'cyclical/life-live.ts', 'terrain/alive.ts'];
const PLANTS = {
  'life without air': [1, LAW, "  if (!facts.thick) return none('air');\n", ''],
  'life on fire': [1, LAW, "  if (habitability({ ...facts, outAt: null }, litAt) < HABIT.line) return none(STOPS[kind] ?? 'dry');\n", ''],
  'green at once': [2, LAW, '=> (u <= 0 ? 0 : u >= 1 ? 1 : u);', '=> (u > 0 ? 1 : 0);'],
  'the plains before the shore': [4, GROUND, '[BIOME.GRASS, DRY_COOL]', '[BIOME.GRASS, [0, 0.1]]'],
  'a shore alive before anything is': [4, GROUND, 'smooth(sea)); }', '1); }'],
  'never over': [2, LAW, "  if (w.endsAt !== null && years >= w.endsAt) return 'OVER';\n", ''],
  'on for everybody': [3, 'cyclical/life-switch.ts', 'LIFE = { on: false }', 'LIFE = { on: true }'],
  'green before its time': [4, GROUND, 'if (grown === undefined || grown.share >= 1) return pal;', 'return pal;'],
  'a grown world still half bare': [4, GROUND, 'own[at], share);', 'own[at], share * 0.5);'],
  'a bare world in the colour of its life': [4, GROUND, '  if (bears) {', '  if (false) {'],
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
const world = (more) => W.livingWorld({ id: 's1p1', system: 1, planet: 1, kind: 'temperate', seed: 12345, water: 0.6, air: 0.5, living: 0.7, litAt: 7e9, outAt: null, ...more });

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
  const inks = Uint32Array.from({ length: BM.BIOMES * 2 * P.TONES }, (_, i) => 0xff000000 | (i * 7919));
  const plain = Uint32Array.from({ length: BM.BIOMES * P.TONES }, (_, i) => 0xff000000 | (i * 104729 + 17));
  const [none, all] = [A.grownInks(inks, { share: 0, sea: 0, bears: false }, () => plain), A.grownInks(inks, { share: 1, sea: 1, bears: true }, () => plain)];
  const place = (b, half, n) => (half * BM.BIOMES + b) * P.TONES + n;
  let [off, other] = [0, 0];
  const live = new Set(A.UNDER.map(([b]) => b));
  for (let half = 0; half < 2; half += 1) for (let b = 0; b < BM.BIOMES; b += 1) for (let n = 0; n < P.TONES; n += 1) { const under = A.UNDER.find(([one]) => one === b)?.[1] ?? b; if (none[place(b, half, n)] !== inks[place(under, half, n)]) off += 1; if (!live.has(b) && none[place(b, half, n)] !== inks[place(b === BM.BIOME.SHELF ? BM.BIOME.SEA : b, half, n)]) other += 1; }
  ok(off === 0 && other === 0, `nothing grown: meadow and wood in the ink of the ground under them, the shallows clear as the open sea, ice and sand untouched (${off}, ${other})`);
  const coming = A.grownInks(inks, { share: 0, sea: 0, bears: true }, () => plain);
  let hued = 0;
  for (let half = 0; half < 2; half += 1) for (let b = 0; b < BM.BIOMES; b += 1) for (let n = 0; n < P.TONES; n += 1) { const under = A.UNDER.find(([one]) => one === b)?.[1] ?? b; if (coming[place(b, half, n)] !== (b <= BM.BIOME.SEA_ICE ? inks[place(b === BM.BIOME.SHELF ? BM.BIOME.SEA : b, half, n)] : plain[under * P.TONES + n])) hued += 1; }
  ok(hued === 0, `a world life has yet to come to is plain rock and sand under its own seas, whatever colour it is to have (${hued})`);
  const halfway = A.grownInks(inks, { share: 0.999999, sea: 1, bears: true }, () => plain);
  const B = BM.BIOME, order = [B.WETLAND, B.JUNGLE, B.FOREST, B.BOREAL, B.TUNDRA, B.GRASS, B.SAVANNA].map((b) => { for (let v = 0; v <= 100; v += 1) if (A.turnOf(b, 0, v / 100) >= 0.5) return v; return 101; });
  const shore = A.grownInks(inks, { share: 0, sea: 1, bears: false }, () => plain);
  ok(order.every((v, n) => n === 0 || v > order[n - 1]) && order[0] < 15 && order[6] > 75 && shore[place(B.SHELF, 0, 2)] === inks[place(B.SHELF, 0, 2)] && shore[place(B.WETLAND, 0, 2)] !== inks[place(B.WETLAND, 0, 2)], `first the shallows, then the land: marsh, rainforest, wood, cold wood, tundra, grass, dry plain, half taken at ${order.join(', ')} in 100`);
  ok(all === inks && differ(halfway, inks) < 40, 'all grown: the very table there is today, and just before that as good as it');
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
