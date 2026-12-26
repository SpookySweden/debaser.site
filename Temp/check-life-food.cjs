/**
 * FOOD THAT IS MADE AND KEPT (app/lib/life/core/sim/Farming.ts, Sky.ts, data/farming.json; LIFE THREE). The claims are about
 * the laws, never about how many live or starve:
 *   1. a strip gives by its seed, its soil, how rested it is, the work and the weather: an unsown one gives nothing, and none
 *      gives more than its seed could; weeds, drought, standing water, frost and birds each take their share;
 *   2. the weather is the seed's: the same day is the same, in any order, and no two villages share it; nobody who knows the
 *      place sows where or when it would not ripen;
 *   3. every measure of grain came from a founder's sack, a sown strip or wild grass, and is eaten, sown, stolen, spoilt or there;
 *   4. a store spoils, faster if it came in wet;
 *   5. a mind sows only if it knows how, has seed, and believes the ground pays; the more it dreads the lean months the more it
 *      wants to sow; it learns by doing and by watching, and believes what the harvests and those it likes tell it;
 *   6. the seed corn: whoever trusts the ground goes hungrier beside it before touching it;
 *      Laying by wild fruit is the same dread at work: no dread, no store of it, and what's dried is less than what was picked;
 *   7. a store feeds whoever may eat from it when nothing grows; the desperate rob it; it's shared, or not, by who is asked (no
 *      roll); it passes to whoever was closest to the last who kept it; it counts in how many the place can feed;
 *   8. the telling says only what is on the record, numbers and all;
 *   9. the same seed gives the same year: whole and in pieces, and the same fingerprint on every machine (PINNED);
 *  10. six mends from the review of LIFE TWO: a baby has no journey of its own; nobody takes a child from another village; a
 *      small child picks no food on the road; a hungry baby with an empty pouch is fed by its carer; one grudge that can't be
 *      told doesn't stop the others; loyalty is only spoken of where there is some.
 * `--plants` breaks the compiled code one way at a time and proves each break is caught (`--plants name,name`: only those).
 * `--pin` prints the fingerprint, for when a rule was meant to change.
 *
 *   npx tsc app/lib/life/tell.ts --outDir Temp/life-food-out --rootDir app/lib/life --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule --strict --types node
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const BUILT = path.join(__dirname, 'life-food-out');
const FARM = 'core/sim/Farming.js';
/** Village 6's first 115 days (two harvests), event by event. */
// (Restated for LIFE FIVE: the bushes keep the land's own calendar, strangers come with a sack and offers, and a hard spring changes what is laid by.)
// (Restated for LIFE SIX: a child's hunger is its carer's, and a ration or the seed is opened before a neighbour is robbed.)
const PINNED = 'af5cb4d61914a6f7';

/** name: [compiled file, from, to] */
const PLANTS = {
  'unsown-field-gives': [FARM, 'return p.seed * this.data.strip.returns', 'return Math.max(p.seed, 30) * this.data.strip.returns'],
  'soil-is-nothing': [FARM, 'returns * p.soil * p.rested * p.plants', 'returns * p.rested * p.plants'],
  'never-tired': [FARM, 'p.rested *= 1 - this.data.strip.tiredBy;', ''],
  'reaped-in-a-breath': [FARM, 'hours / this.data.strip.hours.reaping', '1'],
  'weeds-do-no-harm': ['data/farming.json', '"weeds": { "perDay": 0.008', '"weeds": { "perDay": 0'],
  'no-drought': ['data/farming.json', '"dry": { "below": 0.45', '"dry": { "below": -1'],
  'no-frost': [FARM, 'warm < frost.below ? frost.perDay : 0', '0'],
  'stands-for-ever': [FARM, "hit('standing', h.standing.perDay)", "hit('standing', 0)"],
  'one-sky': ['village.js', 'seed ^ (0, Rng_1.hashText)(`sky ${k}`)', '0 * seed ^ (0, Rng_1.hashText)(`sky ${k}`)'],
  'sows-into-the-cold': [FARM, 'if (t < this.data.hurts.frost.below)', 'if (false)'],
  'grain-from-nowhere': [FARM, 's.grain += got;', 's.grain += got * 1.01;'],
  'never-spoils': [FARM, 's.grain *= 1 - rate;', ''],
  'damp-keeps-well': [FARM, '* s.damp)', '* 0)'],
  'sows-with-no-seed': [FARM, 'if (ready && s.seed >= this.data.strip.seedLeast &&', 'if (ready &&'],
  'sows-unknowing': [FARM, 'if (knows && trust > 0) {', 'if (true) {'],
  'dread-is-nothing': [FARM, 'this.data.mind.leanDays * this.mind(npc).dread', 'this.data.mind.leanDays * 0.5'],
  'learns-nothing': [FARM, 'this.mind(o).craft += hours * m.watching;', ''],
  'harvest-teaches-nothing': [FARM, 'mine.hope += (gave - mine.hope) * (table', 'mine.hope += 0 * (gave - mine.hope) * (table'],
  'talk-is-nothing': [FARM, '* this.data.mind.talk *', '* 0 *'],
  'eats-the-seed-first': [FARM, 'return heart < 0.5 - 0.4 * this.trust(npc);', 'return true;'],
  'children-empty-it': [FARM, "[npc, ...s.keepers.filter((k) => (0, ages_1.can)(k, 'care'))]", '[npc]'],
  'spared-by-nobody': [FARM, '> this.daysLeft(s) && !!this.hooks.wild(npc)', '> this.daysLeft(s) && false'],
  'dries-for-free': [FARM, '(worth * this.data.drying.keeps)', '(worth * 2)'],
  'no-dread-no-fear': [FARM, 'if (m.dread > 0 &&', 'if (true ||'],
  'too-lazy-to-walk': ['village.js', '?? this.farming.spares(npc)', '?? null'],
  'never-touches-seed': [FARM, 'return heart < 0.5 - 0.4 * this.trust(npc);', 'return false;'],
  'locked-store': ['village.js', 'stash: () => this.farming.larder(npc)', 'stash: () => null'],
  'nobody-robs': [FARM, 'if (this.holds(s) < 1 || this.mayEat(npc, s) ||', 'if (true ||'],
  'lets-anybody-in': [FARM, 'const way = much >= j.yesFrom ? 1 : -1;', 'const way = 1;'],
  'lets-nobody-in': [FARM, 'const way = much >= j.yesFrom ? 1 : -1;', 'const way = -1;'],
  'robs-crumbs': [FARM, 'return Math.floor(s.dried) + Math.floor(s.grain) + Math.floor(s.seed);', 'return s.dried + s.grain + s.seed;'],
  'next-week-again': [FARM, ': Infinity;\n        for', ': 40;\n        for'],
  'begins-each-bush-again': [FARM, 'if (m.bush?.spot !== f.spot)', 'if (m.bush?.f !== f) m.bush = { spot: f.spot, hours: 0, f };\n        if (false)'],
  'rich-for-a-week': [FARM, 'this.toHarvest(s, true)', 'this.toHarvest(s)'],
  'a-kind-no': [FARM, "['HARDLY KNEW THEM', 0]", 'parts[0]'],
  'fed-itself-they-say': [FARM, 'target: child?.id', 'target: undefined'],
  'leaves-its-own': [FARM, 'if (this.stores.some((o) => o !== s && o.keepers.includes(npc)))', 'if (false)'],
  'no-heirs': [FARM, 's.keepers = heirs.filter(', 's.keepers = [].filter('],
  'store-feeds-nobody': ['core/sim/Crowding.js', 'const fed = (kept + growsBack', 'const fed = (growsBack'],
  'made-up-harvest': ['tell.js', "${n('got')} measures for", "${n('got') + 1} measures for"],
  'dice-in-the-field': [FARM, 'const done = hours * this.pace(npc);', 'const done = hours * this.pace(npc) * 1.01;'],
  'baby-sets-off': ['core/sim/Settlements.js', 'if ((0, ages_1.isBaby)(npc))\n            return;', ''],
  'taken-from-afar': ['core/sim/Raising.js', "&& here(n, child)", ''],
  'toddler-picks': ['core/sim/Settlements.js', "carried || !(0, ages_1.can)(npc, 'forage')", 'carried'],
  'baby-unfed': ['core/sim/Brain.js', "!off('feed')", 'false'],
  'grudge-blocks': ['core/sim/Social.js', 'kept.add(about);', 'return false;'],
  'disloyal-said': ['tell.js', 'loyal >= LOYAL_FROM', 'true'],
};

if (process.argv.includes('--plants')) {
  const only = process.argv[process.argv.indexOf('--plants') + 1]?.split(',');
  const left = Object.entries(PLANTS).filter(([name]) => !only || only.includes(name));
  let bad = 0;
  const next = () => {
    const one = left.shift();
    if (!one) return;
    const [name, [file, from, to]] = one;
    const dir = path.join(__dirname, `life-food-plant-${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    const code = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n');
    const planted = code.replace(from, () => to);
    fs.writeFileSync(path.join(dir, file), planted);
    let said = '';
    const run = spawn(process.execPath, [__filename], { env: { ...process.env, LIFE_FOOD_OUT: dir }, stdio: ['ignore', 'ignore', 'pipe'] });
    run.stderr.on('data', (d) => (said += d));
    run.on('close', (status) => {
      const caught = planted !== code && status !== 0 && /AssertionError/.test(said);
      console.log(`${planted === code ? 'NO PLANT TEXT' : caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(said.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 170)})` : ` ${said.slice(0, 200)}`}`);
      if (!caught) bad += 1;
      process.exitCode = bad === 0 ? 0 : 1;
      fs.rmSync(dir, { recursive: true, force: true });
      next();
    });
  };
  for (let i = 0; i < 3; i += 1) next();
} else {
  check();
}

function check() {
const OUT = path.resolve(process.env.LIFE_FOOD_OUT || BUILT);
const { Village } = require(path.join(OUT, 'village.js'));
const { Teller } = require(path.join(OUT, 'tell.js'));
const { Sky } = require(path.join(OUT, 'core/sim/Sky.js'));
const DATA = require(path.join(OUT, 'data/farming.json'));
const YEAR = 365 * 86_400_000;
const near = (a, b, what, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, not ${b}`);

const live = (seed, options) => {
  const village = new Village(seed, options);
  const events = [];
  village.brain.log.on((e) => events.push({ day: village.clock.day, time: village.clock.timeText(), ...e }));
  return { village, farm: village.farming, land: village.farming.lands[0], events, teller: new Teller(village) };
};
const grown = (village) => village.everyone.filter((n) => n.years >= 18);
const aged = (village, npc, years) => {
  npc.birth = Math.round(village.clock.now - years * YEAR);
  village.population.countYears();
};
const bare = (village) => { for (const s of village.foodSpots) village.setFood(s, false); };
const heart = (npc, share) => npc.life.change(Math.round(npc.life.max * share) - npc.life.value);

// 1. The strip.
{
  const { village, farm, land } = live(6);
  const [a] = grown(village);
  Object.assign(farm.mind(a), { craft: 400, hope: 6, dread: 1 });
  const s = farm.storeOf(a);
  heart(a, 1);
  const take = (strip, task, hours) => { for (let h = 0; h < hours; h += 1) farm.work(a, { task, strip, at: strip }, 1); };
  // Nothing sown, nothing reaped, however long anybody bends over it.
  const unsown = land.strips[0];
  take(unsown, 'breaking', 18);
  assert.equal(unsown.state, 'dug', 'eighteen hours break new ground');
  const had = s.grain + s.seed;
  take(unsown, 'reaping', 20);
  near(s.grain + s.seed, had, 'a field nobody sowed gives nothing');
  // A crop under a sky of its own making: `days` of weather, then what stands.
  const crop = (strip, { water = 0.8, warm = 15, weeds = 0, days = 100, keepWeeds = false } = {}) => {
    Object.assign(strip, { state: 'sown', seed: 30, grown: 0, plants: 1, weeds, reaped: 0, got: 0, by: s, broken: true, lost: { dry: 0, wet: 0, weeds: 0, frost: 0, standing: 0 } });
    const real = land.sky;
    const only = land.strips;
    land.strips = [strip];
    land.sky = { climate: real.climate, warmth: () => warm, soaked: () => water, rain: () => 1, usual: () => warm };
    for (let d = 0; d < days && strip.state !== 'rough'; d += 1) {
      if (!keepWeeds) strip.weeds = 0;
      farm.weather(land, 150);
    }
    Object.assign(land, { sky: real, strips: only });
    return farm.stands(strip);
  };
  const [p, q] = land.strips.slice(1, 3);
  Object.assign(p, { soil: 1.2, rested: 1 });
  Object.assign(q, { soil: 0.6, rested: 1 });
  const good = crop(p);
  assert.equal(p.state, 'ripe', 'a hundred days of fifteen degrees ripen it');
  assert.ok(good > 30 * DATA.strip.returns * 1.2 * 0.9 && good <= 30 * DATA.strip.returns * 1.2, `kept clean it gives nearly all it could (${good})`);
  near(crop(q) / good, 0.5, 'half the soil, half the crop');
  assert.ok(crop(p, { keepWeeds: true, weeds: 1 }) < good * 0.7, 'weeds take their share');
  assert.ok(crop(p, { water: 0.1 }) < good * 0.5, 'drought takes its share');
  assert.ok(crop(p, { water: 1.4 }) < good * 0.7, 'and standing water');
  crop(p, { days: 30 });
  assert.equal(p.state, 'sown', 'thirty days ripen nothing');
  assert.ok(crop(p, { warm: -5, days: 20 }) < good * 0.1, 'frost kills it');
  const soon = crop(p, { days: 101 });
  assert.ok(crop(p, { days: 131 }) < soon * 0.7, 'ripe and left standing, the birds have it');
  // Reaping takes its hours, and the ground is the poorer for it.
  p.rested = 1;
  crop(p);
  const fresh = p.rested;
  const stood = farm.stands(p);
  const before = s.grain + s.seed;
  take(p, 'reaping', 6);
  assert.ok(p.state === 'ripe' && p.got > stood * 0.4 && p.got < stood * 0.5, 'six hours bring in six thirteenths of it');
  take(p, 'reaping', 7);
  assert.equal(p.state, 'rough');
  near(s.grain + s.seed - before, stood, 'and thirteen all of it');
  near(p.rested, fresh * (1 - DATA.strip.tiredBy), 'a crop takes a quarter of its goodness');
  assert.ok(crop(p) < good * 0.8, 'so the next is smaller');
  console.log(`a strip: ${Math.round(good)} measures from 30 on good ground, half on ground half as good, and nothing from one nobody sowed`);
}

// 2. The weather, and who sows under it.
{
  const place = { temperature: 10, humidity: 40 };
  const [one, same, other] = [new Sky(DATA.sky, 7, place), new Sky(DATA.sky, 7, place), new Sky(DATA.sky, 8, place)];
  const days = Array.from({ length: 400 }, (_, i) => i);
  assert.deepEqual([...days].reverse().map((d) => same.rain(d)).reverse(), days.map((d) => one.rain(d)), 'the same day is the same, whichever is asked first');
  assert.notDeepEqual(days.map((d) => other.rain(d)), days.map((d) => one.rain(d)));
  const [v6, v7] = [live(6), live(7)];
  assert.notDeepEqual(days.map((d) => v6.land.sky.drift(2, d, 45)), days.map((d) => v7.land.sky.drift(2, d, 45)), 'two villages, two skies');
  const rain = days.map((d) => one.rain(d)).sort((a, b) => a - b);
  assert.ok(rain[40] < 0.4 && rain[360] > 1.4, 'it has dry days and wet ones');
  assert.ok(new Sky(DATA.sky, 7, { temperature: 0, humidity: 40 }).usual(200) - new Sky(DATA.sky, 7, { temperature: 0, humidity: 40 }).usual(20) > 25, 'a cold land has far summers from winters');
  const at = (temperature, doy) => v6.farm.wouldRipen({ ...v6.land, place: `t${temperature}`, sky: new Sky(DATA.sky, 1, { temperature, humidity: 40 }) }, doy);
  assert.ok(at(8, 100) && !at(8, 240) && !at(8, 20), 'in a cool land April is for sowing, not the end of August nor January');
  assert.ok(!days.slice(0, 365).some((d) => at(-4, d)), 'and where the summer is too short nobody who knows would sow');
  assert.ok(at(28, 20) && at(28, 200), 'in a hot one any month will do');
  // How far off the next grain is, as they reckon it: what stands, else what could be sown next.
  const { village: v9, farm: f9, land: l9 } = live(9);
  const store = f9.stores[0];
  const reckon = (doy) => { f9.hooks.dayOfYear = () => doy; return f9.toHarvest(store); };
  assert.ok(reckon(90) > 90 && reckon(90) < 200, `in spring, the summer (${reckon(90)})`);
  assert.ok(reckon(220) > 280, `once it's in, next year's (${reckon(220)})`);
  Object.assign(l9.strips[0], { state: 'sown', by: store, grown: DATA.strip.ripeAfter - 40 });
  assert.ok(reckon(190) < 8, 'and what stands nearly ripe, days');
  assert.ok(v9);
  console.log('weather: the seed decides it, in any order; those who know the place know when to sow');
}

// 4. It spoils.
{
  const { farm } = live(5);
  const [s, t] = farm.stores;
  Object.assign(s, { grain: 1000, seed: 100, damp: 0 });
  Object.assign(t, { grain: 1000, seed: 100, damp: 1 });
  for (let d = 0; d < 100; d += 1) farm.daily();
  const [dry, wet] = [s, t].map((x) => 1 - (x.grain + x.seed) / 1100);
  assert.ok(dry > 0.04 && dry < 0.1, `a hundred days take some of a dry store (${dry})`);
  assert.ok(wet > dry * 3, `and far more of a wet one (${wet})`);
  assert.ok(s.grain < 1000 && s.seed < 100, 'the grain and the seed both');
  console.log(`stores: a hundred days take ${Math.round(dry * 100)}% of a dry one and ${Math.round(wet * 100)}% of a wet one`);
}

// 5. The mind that sows.
{
  const { village, farm, land, events } = live(6);
  village.step(600);
  const [a, b] = grown(village);
  const s = farm.storeOf(a);
  s.keepers = [a];
  for (const n of village.everyone) if (n !== a) Object.assign(farm.mind(n), { craft: 0, hope: 1 });
  Object.assign(a, { partner: null, parents: [], band: null });
  a.place(s.x, s.y);
  const dug = land.strips[5];
  const real = farm.hooks.wild;
  farm.hooks.wild = () => null; // (nothing on the bushes: the land alone)
  const set = (mind, seed) => {
    for (const p of land.strips) Object.assign(p, { state: 'rough', by: null, seed: 0 });
    Object.assign(dug, { state: 'dug', by: s, broken: true });
    Object.assign(farm.mind(a), { craft: 200, hope: 5, dread: 0.8, ...mind });
    Object.assign(s, { grain: 0, seed, dried: 0 });
    return farm.workFor(a)?.field.task ?? null;
  };
  assert.equal(set({}, 60), 'sowing', 'one who knows, has seed and believes in it sows');
  assert.equal(set({}, 0), null, 'with no seed there is nothing to sow');
  assert.equal(set({ craft: 0 }, 60), null, "one who doesn't know how doesn't");
  assert.equal(set({ hope: 1 }, 60), null, "nor one who has seen it give nothing back");
  // ...and carried out: a field worker with no seed leaves the ground as it is.
  set({}, 0);
  const was = events.length;
  for (let i = 0; i < 20; i += 1) farm.run(a, { kind: 'field' }, { field: { task: 'sowing', strip: dug, at: a } }, village.clock.elapsed + i * 60_000);
  assert.ok(dug.state === 'dug' && !events.slice(was).some((e) => e.type === 'sowed'), 'and nothing is sown');
  // Dread is how much.
  const want = (dread) => { farm.mind(a).dread = dread; return farm.wants(a, s); };
  assert.ok(want(0) === 0 && want(0.3) < want(1), 'the more it dreads the lean months, the more it wants to sow');
  // Dread lays by, too, and needs no craft: from the bush to the store, less what drying takes.
  Object.assign(farm.mind(a), { craft: 0, hope: 1, dread: 0.8 });
  const bush = village.foodSpots.find((f) => village.hasFood(f));
  farm.hooks.wild = () => bush;
  farm.hooks.hungry = () => false;
  assert.equal(farm.workFor(a)?.field.task, 'drying', 'one who dreads the winter dries fruit while it hangs');
  const book = { ...farm.book };
  farm.dry(a, { task: 'drying', strip: null, spot: bush, at: bush }, DATA.drying.hours);
  assert.ok(!village.hasFood(bush), 'the bush is stripped');
  near(s.dried, 1, 'and four pixels of it keep as three');
  near(farm.book.dried - book.dried, 1);
  farm.dry(a, { task: 'drying', strip: null, spot: bush, at: bush }, 5);
  near(s.dried, 1, 'a bare bush gives nothing');
  // ...and through its own mind, which weighs everything afresh every five minutes: the hours at a bush still count.
  const all = village.foodSpots.filter((f) => f !== bush);
  for (const f of all) village.setFood(f, true);
  let next = 0;
  farm.hooks.wild = () => all[next];
  a.place(all[0].x, all[0].y);
  const from = farm.book.dried;
  for (let i = 0; i <= 125; i += 1) {
    if (!village.hasFood(all[next])) { next += 1; a.place(all[next].x, all[next].y); }
    heart(a, 1);
    const o = i % 5 ? null : farm.workFor(a);
    if (o) a.pendingWork = o;
    farm.run(a, { kind: 'field' }, a.pendingWork, village.clock.elapsed + i * 60_000);
  }
  assert.ok(farm.book.dried - from >= 2, `two hours, for one new to it, strip two bushes at least (${farm.book.dried - from})`);
  // Even one who lives to share: the more it dreads the winter, the more laying by weighs against feeding a hungry neighbour.
  const lays = (dread) => { farm.mind(a).dread = dread; return farm.workFor(a)?.score ?? 0; };
  assert.ok(lays(0.95) > lays(0.5) && lays(0.5) > lays(0.1), 'the frightened lay by before anything');
  farm.mind(a).dread = 0;
  assert.ok(farm.workFor(a) === null, 'one who dreads nothing lays nothing by');
  farm.hooks.wild = real;
  s.dried = 0;
  Object.assign(farm.mind(a), { craft: 200, hope: 5 });
  // Hunger and deaths teach it dread, and years take it away.
  const calm = (farm.mind(a).dread = 0.2);
  heart(a, 0.3);
  farm.daily();
  assert.ok(farm.mind(a).dread > calm, 'a hungry day is remembered');
  // Learning: by doing, by watching; not by being far away.
  heart(a, 1);
  const c = village.everyone.find((n) => n !== a && n !== b && n.years >= 5);
  a.place(land.x, land.y);
  b.place(land.x + 20, land.y);
  c.place(land.x + 400, land.y);
  for (const n of [b, c]) n.asleep = false;
  const [mine, yours, theirs] = [a, b, c].map((n) => farm.mind(n).craft);
  farm.learn(a, 4);
  near(farm.mind(a).craft, mine + 4, 'four hours of it teach four hours');
  near(farm.mind(b).craft, yours + 1, 'watching four hours teaches one');
  near(farm.mind(c).craft, theirs, 'and somebody far off nothing');
  // Belief: a harvest moves it, a good one up and a bad one down; and talk, from one it likes.
  for (const [gave, hope, up] of [[6, 2, true], [0.5, 5, false]]) {
    farm.mind(a).hope = hope;
    s.now = { day: 1, strips: 1, sown: 30, got: 30 * gave, lost: { dry: 0, wet: 0, weeds: 0, frost: 0, standing: 0 } };
    farm.home(s, land, a);
    near(farm.mind(a).hope, hope + (gave - hope) * DATA.mind.seen, `one that gave ${gave} for one ${up ? 'raises' : 'lowers'} what it believes`);
  }
  Object.assign(farm.mind(a), { craft: 200, hope: 6 });
  farm.mind(b).hope = 1;
  b.memories.forget(a);
  farm.talked(b, a);
  assert.equal(farm.mind(b).hope, 1, 'a stranger is not believed');
  b.memories.add(a, 'deepTalk', 5, village.clock.elapsed);
  farm.talked(b, a);
  assert.ok(farm.mind(b).hope > 1, 'a friend is');
  console.log('minds: no seed, no craft or no faith and nobody sows; they learn by doing, watching, reaping and talk');
}

// 6 and 7. Living by a store. (Whole stores and people are compared with ===: printed, they are the whole village.)
{
  const { village, farm, events, teller } = live(5);
  village.step(600);
  bare(village);
  const [a, b, c, d] = grown(village);
  for (const n of village.everyone) {
    while (n.pouch.takeFood());
    Object.assign(n, { band: null });
  }
  const s = farm.storeOf(a);
  const at = (n, share) => { heart(n, share); return farm.larder(n); };
  // The seed corn.
  Object.assign(s, { grain: 0, seed: 50, dried: 0 });
  a.place(s.x, s.y);
  farm.mind(a).hope = 6;
  assert.ok(at(a, 0.3) === null, 'one who trusts the ground goes hungry beside the seed');
  assert.ok(at(a, 0.05), 'but not to the death');
  farm.mind(a).hope = 1;
  assert.ok(at(a, 0.3), 'one who has no faith in it eats it sooner');
  assert.ok(at(a, 0.8) === null, 'though not for greed');
  // It's spared while bushes bear, by who dreads the winter; a child goes by the grown-ups who keep it.
  const wild = farm.hooks.wild;
  farm.hooks.wild = () => village.foodSpots[0];
  s.keepers = [a];
  s.grain = 60;
  const child = village.everyone.find((n) => n.years < 12);
  child.parents = [a.data.name];
  child.place(s.x, s.y);
  Object.assign(farm.mind(child), { dread: 0 });
  farm.mind(a).dread = 0.9;
  assert.ok(!at(a, 0.6) && !at(child, 0.6), 'with bushes bearing, one who dreads the winter leaves it be, and so do the children');
  assert.ok(village.needs.get(a).eater.findFood() === village.foodSpots[0], 'it walks further instead');
  farm.mind(a).dread = 0;
  assert.ok(at(a, 0.6) && at(child, 0.6), 'one who dreads nothing eats');
  farm.hooks.wild = wild;
  // The seed taken for a child is told as the child's.
  Object.assign(s, { grain: 0, dried: 0, seed: 40 });
  farm.ateSeed.clear();
  while (a.pouch.takeFood());
  a.place(s.x, s.y);
  heart(a, 1);
  heart(child, 0.05);
  assert.ok(farm.takeSome(a, child));
  assert.match(teller.moments.filter((m) => m.kind === 'seed').pop().text, /took from the seed kept back for next year, for /);
  while (a.pouch.takeFood());
  // Nothing grows; the store feeds its own, who walk to it.
  Object.assign(s, { grain: 200, seed: 0, dried: 0 });
  heart(a, 0.4);
  const from = events.length;
  for (let i = 0; i < 90 && a.life.value < a.life.max * 0.6; i += 1) village.step(1);
  assert.ok(a.life.value >= a.life.max * 0.6 && s.grain < 200, 'with nothing on any bush it eats from its store');
  // It counts in how many the place can feed.
  const crowding = village.settlements.crowdingOf(a);
  const fed = () => crowding.measure(false).fed;
  Object.assign(s, { grain: 0, dried: 0 });
  const without = fed();
  s.grain = 2000;
  assert.ok(fed() > without * 1.05 + 0.1, 'what is in store counts in how many the place can feed');
  // ...by the days it must last, whether or not the next crop is ripe already.
  const here = { x: s.x, y: s.y };
  const steady = farm.kept(here);
  const strip = farm.lands[0].strips[0];
  Object.assign(strip, { state: 'ripe', by: s, grown: DATA.strip.ripeAfter });
  near(farm.kept(here), steady, 'a ripe strip makes nobody rich overnight');
  Object.assign(strip, { state: 'rough', by: null, grown: 0 });
  // Asked to share it: who is asked decides, and the same people decide the same.
  const outsider = village.everyone.find((n) => n.years >= 18 && !farm.mayEat(n, s));
  assert.ok(outsider, 'there is somebody who may not eat from it');
  assert.ok(farm.larder(outsider) !== s, 'and does not');
  const calm = { LIFE: 0, SHARING: 0, LOYALTY: 0, STRENGTH: 0 };
  a.memories.forget(outsider);
  a.values = { ...calm, SHARING: 90, LIFE: 60 };
  const kind = farm.lets(a, outsider, s);
  assert.ok(kind.yes && kind.why === 'THERE IS ENOUGH TO SHARE', JSON.stringify(kind));
  assert.deepEqual(farm.lets(a, outsider, s), kind, 'no roll in it');
  a.values = { ...calm, SHARING: -90 };
  const mean = farm.lets(a, outsider, s);
  assert.ok(!mean.yes && mean.why === 'KEEPS WHAT IS THEIRS', JSON.stringify(mean));
  a.values = { ...calm, SHARING: 10, LIFE: 10 };
  farm.mind(a).dread = 0;
  s.grain = 1e6;
  farm.mind(outsider).craft = 0;
  const cool = farm.lets(a, outsider, s);
  assert.ok(!cool.yes && cool.why === 'HARDLY KNEW THEM', `a no never gives a reason for yes (${JSON.stringify(cool)})`);
  s.grain = 3;
  a.values = { ...calm, SHARING: 60 };
  assert.ok(!farm.lets(a, outsider, s).yes, 'nor when it would not last');
  s.grain = 2000;
  // Turned away, it remembers; let in, it eats there and brings what it had.
  a.values = { ...calm, SHARING: -90 };
  outsider.place(a.x, a.y);
  farm.run(outsider, { kind: 'join' }, { target: a, store: s }, village.clock.elapsed);
  assert.ok(!farm.mayEat(outsider, s) && outsider.memories.has(a, ['turnedAway']));
  a.values = { ...calm, SHARING: 90, LIFE: 60 };
  farm.run(outsider, { kind: 'join' }, { target: a, store: s }, village.clock.elapsed);
  assert.ok(s.keepers.includes(outsider) && farm.mayEat(outsider, s) && outsider.memories.has(a, ['tookMeIn']));
  assert.ok(events.slice(from).some((e) => e.type === 'shared-store' && e.target === outsider.id));
  // Robbed, by one with nothing who doesn't hold with sharing.
  s.keepers = [a];
  Object.assign(a, { partner: null });
  for (const n of village.everyone) n.memories.forget(outsider);
  for (const x of farm.stores) if (x !== s) Object.assign(x, { grain: 0, seed: 0 });
  outsider.values = { ...calm, SHARING: -80, LOYALTY: -80 };
  const robbed = () => village.notes.some((n) => n.text.startsWith(`${outsider.data.name} STOLE BREAD FROM ${a.data.name}'S STORE`));
  for (let i = 0; i < 700 && !robbed(); i += 1) {
    for (const n of village.everyone) if (n !== outsider) { heart(n, 1); while (n.pouch.takeFood()); }
    farm.mind(outsider).asked.set(s.id, village.clock.elapsed);
    heart(outsider, 0.2);
    village.step(1);
  }
  assert.ok(robbed() && farm.book.robbed > 0, 'the desperate rob it');
  // Crumbs tempt nobody.
  Object.assign(s, { grain: 0.9, seed: 0.9, dried: 0.9 });
  assert.ok(farm.storeToRob(outsider, 320) === null, 'nobody robs a store of crumbs');
  s.grain = 100;
  // It passes to whoever was closest to the last who kept it; with nobody, it's whoever finds it.
  const heir = village.everyone.find((n) => n !== a && n !== outsider && n.years >= 18);
  s.keepers = [a]; // (whoever was let in meanwhile)
  Object.assign(a, { partner: heir });
  heir.partner = a;
  for (const x of farm.stores) x.keepers = x.keepers.filter((k) => k !== heir);
  for (const n of village.everyone) Object.assign(n, { band: null, carer: n.carer === a || n.carer === heir ? null : n.carer, parents: n.parents.filter((p) => p !== a.data.name) });
  village.population.starved(a);
  assert.deepEqual(s.keepers.map((k) => k.data.name), [heir.data.name], 'the store passes to the partner');
  assert.ok(events.some((e) => e.type === 'inherited' && e.actor === heir.id && e.detail.from === a.data.name));
  Object.assign(heir, { partner: null, band: null });
  for (const n of village.everyone) Object.assign(n, { band: null, carer: n.carer === heir ? null : n.carer, partner: n.partner === heir ? null : n.partner, parents: n.parents.filter((p) => p !== heir.data.name) });
  village.population.starved(heir);
  assert.equal(s.keepers.length, 0);
  outsider.place(s.x, s.y);
  const own = farm.stores.find((x) => x !== s);
  const theirs = own.keepers;
  own.keepers = [outsider];
  assert.ok(farm.draw(outsider) && !s.keepers.length && own.keepers.includes(outsider), 'one with a store of its own eats there and keeps its own');
  for (const x of farm.stores) x.keepers = x.keepers.filter((k) => k !== outsider);
  own.keepers = theirs.filter((k) => k !== outsider);
  while (outsider.pouch.takeFood());
  assert.ok(farm.draw(outsider) && s.keepers[0] === outsider, "nobody's store is whoever's who finds it");
  assert.ok([b, c, d].length === 3);
  console.log('stores: they feed their own, are shared or not by who is asked, are robbed, and pass on');
}

// 10. The six mends.
{
  // A hungry baby with an empty pouch is fed by whoever has it, with nothing put in its hands by this check.
  {
    const { village, events } = live(3);
    village.step(180);
    const [a, b] = grown(village);
    for (const n of village.everyone) if (n.partner === a || n.partner === b) n.partner = null;
    for (const n of [a, b]) { Object.assign(n, { parents: [], lastBirth: null, pregnant: null }); aged(village, n, 30); }
    [a.partner, b.partner] = [b, a];
    const baby = village.population.devChild(a, b);
    let gave = 0;
    for (let i = 0; i < 24 * 3; i += 1) {
      for (const n of village.everyone) if (n !== baby && n.years >= 5) heart(n, 0.95);
      const was = baby.life.value;
      village.step(60);
      if (baby.life.value > was) gave += 1;
      assert.ok(village.everyone.includes(baby), `the baby lives (hour ${i})`);
    }
    assert.ok(gave > 3, `it was fed ${gave} times in three days`);
    assert.ok(events.some((e) => e.type === 'gave-food' && e.target === baby.id && e.actor === baby.carer.id), 'by whoever has it');
  }
  // Two villages.
  {
    const { village } = live(3, { settlements: 2 });
    village.step(120);
    const [here, there] = village.settlements.places.filter((p) => p.site && !p.site.field);
    const grownAt = (p) => p.people.filter((n) => n.years >= 18);
    const [a, b] = grownAt(here);
    const far = grownAt(there)[0];
    for (const n of village.everyone) if (n.partner === a || n.partner === b) n.partner = null;
    for (const n of [a, b]) { Object.assign(n, { parents: [], lastBirth: null, pregnant: null }); aged(village, n, 30); }
    [a.partner, b.partner] = [b, a];
    const baby = village.population.devChild(a, b);
    const toddler = village.everyone.find((n) => n !== baby && n !== a && n !== b && here.people.includes(n));
    village.step(2);
    const { settlements } = village;
    for (const n of [a, baby]) settlements.setOff(n, here, there, false, 'TOO CROWDED', null);
    assert.ok(baby.journey === null, 'a baby has no journey of its own');
    for (let i = 0; i < 60 * 3; i += 1) {
      for (const n of [a, baby]) heart(n, 0.95);
      village.step(1);
      assert.deepEqual([baby.x, baby.y], [a.x, a.y], 'on the road it is carried');
    }
    a.place(a.journey.x, a.journey.y);
    for (let i = 0; i < 24 * 60 && a.journey; i += 1) village.step(1);
    village.step(2);
    assert.ok(!a.journey && baby.settlement === a.settlement && a.settlement === there.id, 'and arrives with whoever carries it');
    // Nobody reaches across the world for a child.
    settlements.refresh(true);
    const names = village.raising.asked(baby, a).map((w) => w.npc.settlement);
    assert.ok(names.length && names.every((x) => x === there.id), `only those where it is are asked (${names})`);
    assert.ok(far);
    // A small child picks nothing on the road; a grown-up does.
    settlements.looksFood = () => 'berry_bush';
    for (const [years, eats] of [[3, false], [30, true]]) {
      aged(village, toddler, years);
      while (toddler.pouch.takeFood());
      heart(toddler, 0.4);
      const was = toddler.life.value;
      settlements.roadMeal(toddler);
      assert.equal(toddler.life.value > was, eats, `one of ${years} ${eats ? 'finds' : 'finds no'} food by the road`);
    }
  }
  // One grudge that can't be told doesn't stop the next.
  {
    const { village, teller } = live(9);
    village.step(600);
    const [proud, ear, first, second] = grown(village);
    const now = village.clock.elapsed;
    proud.values = { LIFE: 0, SHARING: 0, LOYALTY: -100, STRENGTH: 100 };
    for (const o of village.everyone) proud.memories.forget(o);
    proud.memories.add(first, 'chats', -1, now);
    proud.memories.add(first, 'stoleFromMe', -8, now);
    proud.memories.add(second, 'stoleFromMe', -4, now);
    ear.memories.forget(first);
    ear.memories.forget(second);
    ear.memories.add(proud, 'deepTalk', 6, now);
    village.social.random = () => 0.2;
    assert.equal(village.social.grudge(proud, first).said, 'chats', 'the worst of them it gives no reason for that can be told');
    assert.ok(village.social.gossip(proud, ear), 'so it tells of the other');
    assert.ok(ear.impressionOf(second) < 0 && ear.impressionOf(first) === 0);
    // Loyalty is spoken of where there is some.
    const dead = { id: 'px', name: 'NOBODY', at: 0, day: 1, x: 0, y: 0, tie: 'partner', why: [], hold: 1, fades: 0, visited: null, visits: 0, shares: 0 };
    proud.dead = [dead];
    for (const [loyalty, said] of [[7, false], [40, true]]) {
      proud.values.LOYALTY = loyalty;
      assert.equal(/loyal|stands by/i.test(teller.tie(proud, 'px')), said, `LOYALTY ${loyalty}: ${teller.tie(proud, 'px')}`);
    }
  }
  console.log('mends: babies are carried and fed, children stay where they are, gossip finds the next story, loyalty is said of the loyal');
}
// 3 and 9. Every measure accounted for; the same year whole and in pieces; the same on every machine. (Last: it takes the longest.)
{
  const DAYS = 115;
  const one = live(6);
  const two = live(6);
  for (let d = 0; d < DAYS; d += 1) {
    one.village.step(1440);
    two.village.step(500);
    two.village.step(940);
    if (d % 5) continue;
    const { book, stores } = one.farm;
    const there = stores.reduce((a, s) => a + s.dried + s.grain + s.seed, 0);
    near(book.brought + book.came - book.went + book.reaped + book.gleaned + book.dried - book.eaten - book.sown - book.spoilt - book.robbed, there, `on day ${d + 1}, every measure is accounted for`, 1e-6);
  }
  assert.ok(one.farm.book.sown > 0 && one.farm.book.reaped > 0 && one.farm.book.eaten > 0, 'it sowed, reaped and ate');
  assert.ok(one.farm.book.reaped <= one.farm.book.sown * DATA.strip.returns * 1.3, 'and reaped no more than its seed could give');
  assert.deepEqual(two.events.length, one.events.length);
  assert.deepEqual(two.events, one.events, 'the same seed gives the same days, in whatever pieces');
  assert.equal(two.teller.text(), one.teller.text());
  // 8, on what really happened: every moment about the land is on the record.
  const told = one.teller.moments.filter((m) => m.kind === 'harvest');
  assert.ok(told.length, 'a harvest is told');
  for (const m of told) {
    const e = one.events.find((x) => x.type === 'harvest' && x.day === m.day && x.time === m.time && m.text.includes(`${x.detail.got} measures for ${x.detail.sown} sown`));
    assert.ok(e, `told but not recorded: ${m.text}`);
    assert.ok(m.text.includes(`They kept ${e.detail.seed} back`), m.text);
  }
  const print = crypto.createHash('sha256').update(JSON.stringify(one.events)).digest('hex').slice(0, 16);
  if (process.argv.includes('--pin')) console.log(`PINNED = '${print}'`);
  else assert.equal(print, PINNED, 'village 6 lives the same days on every machine (a rule was meant to change? --pin)');
  console.log(`village 6 twice, ${DAYS} days: ${one.events.length} events alike, ${told.length} harvests, every measure accounted for`);
}

console.log('check-life-food: all good');
}
