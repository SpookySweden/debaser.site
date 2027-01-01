/**
 * A STORE MADE TO LAST (LIFE FOUR; app/lib/life/core/sim/Farming.ts, FoodGrowth.ts, Needs.ts, Population.ts, Crowding.ts). The
 * claims are about the laws, never about how many live or starve:
 *   1. a baby born on the road has no journey of its own: whoever carries it takes it along;
 *   2. who is turned away is said to be turned away from a store, not from a full one;
 *   3. with bare bushes and empty hands, a baby is fed out of the store;
 *   4. the same name in two villages has two minds; in one village, one;
 *   5. a theft is told of a keeper who is at home and old enough to mind;
 *   6. a harvest half in goes along when a store does, and a strip that changes hands counts for each what each brought in;
 *   7. the season's line says that it counts the seed;
 *   8. a body burns less the emptier its heart, and in frost shivers it away; whoever reckons a store won't last the lean days they
 *      expect holds back, as far as dread, faith and the table let them; the table agrees on the middle; the weak-willed eat more than
 *      was said and may be seen; children aren't cut; hunger makes slow work and short tempers; a winter seen whole teaches;
 *   9. the bushes feel the field's own weather: dry and drowned ground grow less, a frost harder than usual less, and some of what hangs
 *      is lost; the usual cold is in their calendar already;
 *  10. two who can't stand each other for a week don't keep one store: the table decides who goes, family counts, the one who goes has
 *      their share given, or takes it, or has nothing, by who they all are; nothing is lost on the way, and nobody comes back to hatred;
 *  11. a stranger is let in, and a child had, by the bread each one knows of: own store, stores seen, stores heard of; nobody dies of a
 *      sum over the ground;
 *  12. a small child that starves in the night gets whoever raises it out of bed, food or none (LIFE SIX: its hunger is their own);
 *  13. whoever is starving goes for food as far as they'd go to dry some (the village's own ground), at night too, a child of five as
 *      well; whoever isn't starving doesn't;
 *
 *   node Temp/check-life-store.cjs             (built first; `npm run checks -- --names check-life-store.cjs` does both)
 *   node Temp/check-life-store.cjs --plants    (each claim broken in turn must be caught)
 *   node Temp/check-life-store.cjs --only 3,5  (those claims alone)
 *
 *   npx tsc app/lib/life/tell.ts --outDir Temp/life-store-out --rootDir app/lib/life --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule --strict --types node
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const BUILT = path.join(__dirname, 'life-store-out');
const FARM = 'core/sim/Farming.js';

/** name: [compiled file, from, to] */
const PLANTS = {
  'road-baby-sets-off': ['core/sim/Population.js', 'child.carer = near;', 'child.carer = near; if (near.journey) child.journey = { ...near.journey, ev: null };'],
  'a-full-store': ['data/minds.json', 'AWAY FROM THEIR STORE', 'AWAY FROM A FULL STORE'],
  'no-store-for-a-baby': ['core/sim/Brain.js', 'if (store && (!spot || far(store) <= far(spot))) {', 'if (false) {'],
  'one-name-one-mind': [FARM, '`land|${this.main.worldData.seed}|', '`land|'],
  'robs-a-baby': [FARM, "s.keepers.filter((k) => (0, ages_1.can)(k, 'choose') && !k.journey)", 's.keepers'],
  'half-harvest-lost': [FARM, 'if (mine.now)', 'if (false)'],
  'counted-twice': [FARM, '[p.gone, p.got] = [p.reaped, 0];', ''],
  'eats-as-ever': [FARM, 'return line !== undefined && line < 1 && heartOf(npc) >= line;', 'return false;'],
  'burns-the-same': ['core/sim/Needs.js', '(this.eater.burns?.() ?? 1)', '1'],
  'never-shivers': [FARM, 'this.data.body.shivers * frost * empty', '0'],
  'dreadless-hold-back': [FARM, 'const ready = this.mind(npc).dread', 'const ready = 0.8'],
  'cuts-the-children': [FARM, "const eaters = table.filter((n) => (0, ages_1.can)(n, 'fend'));", 'const eaters = table;'],
  'perfect-table': [FARM, 'means + (1 - means) * (1 - this.hooks.firm(n))', 'said'],
  'nobody-sees': ['village.js', 'saw: (npc) => this.social.watchers(hard.choices.steal.act, npc, [npc])', 'saw: () => []'],
  'works-as-fast': [FARM, '* (1 - this.data.body.spares * (1 - heart))', ''],
  'even-tempered': ['core/sim/Social.js', '* (2 - hater.life.value / Math.max(1, hater.life.max))', ''],
  'winters-teach-nothing': [FARM, 'mine.winter = knew > 0 ? knew + (was - knew) * seen : was;', ''],
  'bushes-indoors': ['village.js', '(s) => this.farming.overBush(s).grows', '() => 1'],
  'nothing-rots': ['village.js', '(s) => this.farming.overBush(s).loses', '() => 0'],
  'winter-twice': [FARM, 'clamp01((usual - warm) / this.data.sky.warmSpell)', '1'],
  'one-bad-day': [FARM, 'mornings >= A_WEEK', 'mornings >= 1'],
  'family-is-nothing': [FARM, '(this.own(a, b) ? this.hooks.bond : 0)', '0'],
  'together-for-ever': [FARM, 'this.fallOut(s);', ''],
  'always-given': [FARM, 'const gives = said(v.SHARING) >= 0;', 'const gives = true;'],
  'share-from-nowhere': [FARM, 's[k] -= part;', ''],
  'back-in-by-kinship': [FARM, 'if (s.out.has(npc))', 'if (false)'],
  'back-to-hatred': [FARM, "s.keepers.some((k) => (0, ages_1.can)(k, 'leave') && npc.impressionOf(k) <= this.hooks.hateAt)", 'false'],
  'knows-it-all': [FARM, "(this.mayEat(n, s) || (!n.asleep && d <= this.data.mind.watchRadius))", 'true'],
  'hears-nothing': [FARM, 'if (a.impressionOf(b) > 0)', 'if (false)'],
  'in-comes-anybody': ['core/sim/Population.js', 'if (asked && said && !asked.yes)', 'if (false)'],
  'children-regardless': [FARM, '>= this.mind(n).dread)', '>= -1)'],
  'refusal-hushed': ['tell.js', "!n('held')", "!n('took')"],
  'baby-left-out': [FARM, "table.filter((k) => k.carer === npc", "s.keepers.filter((k) => k.carer === npc"],
  'leaves-in-summer': [FARM, '?? 0) >= 0.5 && this.lasts(npc, 0) < 1', '?? 0) >= 0 && this.lasts(npc, 0) < 1'],
  'dies-of-a-sum': ['core/sim/Crowding.js', 'if (this.hooks.bread) {\n            const goes', 'if (false) {\n            const goes'],
  'sleeps-through': ['village.js', 'cries: (npc) => this.cries(npc)', 'cries: () => false'],
  'up-for-nothing': ['village.js', '!!this.farming.larder(npc, child)', 'true'],
  'dies-at-the-line': ['village.js', '?? (this.needs.get(npc)?.starving ? near(VILLAGE_WALK)() : null)', ''],
  'seed-unsaid': ['tell.js', "turn.seed ? ', counting the seed kept back for sowing' : ''", "''"],
};

if (process.argv.includes('--plants')) {
  const only = process.argv[process.argv.indexOf('--plants') + 1]?.split(',');
  const left = Object.entries(PLANTS).filter(([name]) => !only || only.includes(name));
  let bad = 0;
  const next = () => {
    const one = left.shift();
    if (!one) return;
    const [name, [file, from, to]] = one;
    const dir = path.join(__dirname, `life-store-plant-${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    const code = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n');
    const planted = code.replace(from, () => to);
    fs.writeFileSync(path.join(dir, file), planted);
    let said = '';
    const run = spawn(process.execPath, [__filename], { env: { ...process.env, LIFE_STORE_OUT: dir }, stdio: ['ignore', 'ignore', 'pipe'] });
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
  for (let i = 0; i < 4; i += 1) next();
} else {
  check();
}

function check() {
const OUT = path.resolve(process.env.LIFE_STORE_OUT || BUILT);
const { Village } = require(path.join(OUT, 'village.js'));
const { Teller } = require(path.join(OUT, 'tell.js'));
const { seedWorldRandom } = require(path.join(OUT, 'core/sim/worldRandom.js'));
const MINDS = require(path.join(OUT, 'data/minds.json'));
const YEAR = 365 * 86_400_000;
const near = (a, b, what, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, not ${b}`);
const NONE = () => ({ dry: 0, wet: 0, weeds: 0, frost: 0, standing: 0 });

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
const heart = (npc, share) => npc.life.change(Math.round(npc.life.max * share) - npc.life.value);
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',').map(Number) : null;
const claim = (n, what, test) => {
  if (only && !only.includes(n)) return;
  seedWorldRandom(n); // (each claim its own dice, whichever ran before it)
  test();
  console.log(`${n}. ${what}`);
};
/** Two grown-ups with nobody else of their own, and a child of theirs born now. */
const pair = (village, [a, b]) => {
  for (const n of village.everyone) if (n.partner === a || n.partner === b) n.partner = null;
  for (const n of [a, b]) { Object.assign(n, { parents: [], lastBirth: null, pregnant: null }); aged(village, n, 30); }
  [a.partner, b.partner] = [b, a];
};

claim(1, 'a baby born on the road is carried on', () => {
  const { village } = live(3, { settlements: 2 });
  village.step(120);
  const [here, there] = village.settlements.places.filter((p) => p.site && !p.site.field);
  const [a, b] = here.people.filter((n) => n.years >= 18);
  pair(village, [a, b]);
  village.settlements.setOff(a, here, there, false, 'TOO CROWDED', null);
  village.step(1);
  const baby = village.population.devChild(a, b);
  baby.carer = a;
  assert.ok(baby.journey === null, 'it has no journey of its own');
  for (let i = 0; i < 180; i += 1) {
    heart(a, 0.95);
    village.step(1);
    assert.deepEqual([baby.x, baby.y], [a.x, a.y], 'and is wherever its carer is');
  }
  assert.ok(a.journey, 'who was on the road all along');
});

claim(2, 'nobody is told of a full store that was not full', () => {
  assert.match(MINDS.kinds.turnedAway.told, /TURNED \{teller\} AWAY FROM THEIR STORE/);
});

claim(3, 'with bare bushes and empty hands a baby is fed from the store', () => {
  const { village, farm, events } = live(3);
  village.step(180);
  const [a, b] = grown(village);
  pair(village, [a, b]);
  const baby = village.population.devChild(a, b);
  const s = farm.storeOf(a);
  let fed = 0;
  for (let i = 0; i < 24 * 3; i += 1) {
    // (Nothing grows, nobody carries anything, and there is grain in every store.)
    for (const f of village.foodSpots) village.setFood(f, false);
    for (const x of farm.stores) x.grain = 200;
    if (i % 12 === 0) for (const n of village.everyone) while (n.pouch.takeFood());
    for (const n of village.everyone) if (n !== baby && n.years >= 5) heart(n, 0.95);
    const was = events.length;
    village.step(60);
    fed += events.slice(was).filter((e) => e.type === 'gave-food' && e.target === baby.id).length;
    assert.ok(village.everyone.includes(baby), `the baby lives (hour ${i})`);
  }
  assert.ok(s && fed > 3 && farm.book.eaten > 0, `it was fed ${fed} times in three days`);
});

claim(4, 'one name in two villages is two minds', () => {
  const [v6, again, v7] = [live(6), live(6), live(7)];
  const mindOf = ({ village, farm }, npc) => {
    const was = [npc.land, npc.data.name, npc.id];
    Object.assign(npc, { land: null, id: 'p99' });
    npc.data.name = 'HESTER';
    const { craft, hope, dread } = farm.mind(npc);
    [npc.land, npc.data.name, npc.id] = was;
    assert.ok(village);
    return [craft, hope, dread];
  };
  const [one, same, other] = [v6, again, v7].map((v) => mindOf(v, grown(v.village)[0]));
  assert.deepEqual(one, same, 'the same village, the same mind');
  assert.notEqual(one[2], other[2], 'another village, another');
});

claim(5, 'a theft is told of a keeper who is at home and minds', () => {
  const { village, farm } = live(5);
  const [a, b] = grown(village);
  const child = village.everyone.find((n) => n.years < 13);
  aged(village, child, 2);
  const s = farm.storeOf(a);
  s.keepers = [child, b, a];
  child.place(s.x, s.y);
  b.place(s.x + 5, s.y);
  a.place(s.x + 50, s.y);
  b.journey = { to: 'x', x: 0, y: 0 };
  assert.ok(farm.keeperAt(s) === a, 'not of the child, nor of the one on the road');
  b.journey = null;
  assert.ok(farm.keeperAt(s) === b, 'the nearest of the others');
  s.keepers = [child];
  assert.ok(farm.keeperAt(s) === child, 'and of the child when there is nobody else');
});

claim(6, 'what a store brought in stays on its account', () => {
  const { village, farm, land, events } = live(6);
  const [a, b] = grown(village);
  heart(a, 1);
  const s = farm.storeOf(a);
  const mine = farm.start(b, [b]);
  s.keepers = s.keepers.filter((k) => k !== b);
  const [p, q] = land.strips;
  const sow = (strip, by) => Object.assign(strip, { state: 'ripe', seed: 30, grown: 1000, plants: 1, weeds: 0, reaped: 0, got: 0, gone: 0, by, broken: true, rested: 1, soil: 1, lost: NONE() });
  // One strip in, one still standing, when b comes to live by a's store.
  sow(p, mine);
  sow(q, mine);
  farm.reap(b, p, mine, 13);
  assert.equal(mine.now.strips, 1);
  farm.bring(b, s);
  s.keepers.push(b);
  farm.reap(b, q, s, 13);
  const h = events.filter((e) => e.type === 'harvest').pop();
  assert.deepEqual([h.detail.strips, h.detail.sown, h.detail.got], [2, 60, 360], 'both strips are in the harvest that is told');
  // Half reaped, then nobody's, then somebody else's.
  const next = farm.start(b, [b]);
  s.keepers = [a];
  sow(p, next);
  farm.reap(b, p, next, 6.5);
  near(next.grain, 90, 'half of it is in');
  next.keepers = [];
  farm.abandon(next);
  p.by = s;
  farm.reap(a, p, s, 6.5);
  const last = events.filter((e) => e.type === 'harvest').pop();
  assert.deepEqual([last.detail.store, last.detail.sown, last.detail.got], [s.id, 15, 90], 'whoever reaps the rest counts the rest');
});

claim(7, 'the line of a season says the seed is in it', () => {
  const { village, farm, teller } = live(6);
  const line = () => {
    teller.turns.clear();
    teller.look();
    teller.moments.push({ day: 1, time: '00:00', kind: 'store', who: 'X', to: 'Y', text: 'x' });
    return /\*On its first morning[^\n]*/.exec(teller.text())[0];
  };
  for (const s of farm.stores) Object.assign(s, { grain: 300, seed: 300 });
  assert.match(line(), /the stores held enough for .* days, counting the seed kept back for sowing/);
  for (const s of farm.stores) s.seed = 0;
  assert.doesNotMatch(line(), /seed/);
  assert.ok(village);
});

/** What of somebody's own: nothing of anybody else, and what they hold dear. */
const plain = (npc, values = {}) => {
  Object.assign(npc, { partner: null, parents: [], band: null, carer: null });
  npc.values = { LIFE: 0, SHARING: 0, LOYALTY: 0, STRENGTH: 0, ...values };
};
/** A village where nothing grows and only `s` has anything, kept by `who`; the lean months are on. */
const leanly = (one, who, { grain = 0, seed = 0, dried = 0 } = {}) => {
  const { village, farm, land } = one;
  for (const f of village.foodSpots) village.setFood(f, false);
  for (const n of village.everyone) while (n.pouch.takeFood());
  for (const x of farm.stores) Object.assign(x, { grain: 0, seed: 0, dried: 0, keepers: x.keepers.filter((k) => !who.includes(k)) });
  const s = farm.start(who[0], who);
  Object.assign(s, { grain, seed, dried });
  Object.assign(land, { thin: 1, lean: true });
  return s;
};

claim(8, 'they eat less to make a store last, as far as they can', () => {
  const one = live(6);
  const { village, farm, land, events, teller } = one;
  village.step(300);
  const [a, b] = grown(village);
  const child = village.everyone.find((n) => n.years < 13);
  // The body.
  land.warm = 10;
  heart(a, 1);
  const full = farm.burns(a);
  heart(a, 0.5);
  const half = farm.burns(a);
  near(full, 1, 'a full heart burns as ever');
  assert.ok(half < 0.85 && half > 0.7, `half a heart burns less (${half})`);
  land.warm = -10;
  assert.ok(farm.burns(a) > half + 0.05, 'and in frost it shivers some of that away');
  land.warm = 10;
  const drained = (share) => {
    const { needs } = village;
    let lost = 0;
    for (let i = 0; i < 40; i += 1) {
      heart(a, share);
      const was = a.life.value;
      needs.get(a).drain();
      lost += was - a.life.value;
    }
    return lost;
  };
  assert.ok(drained(0.3) < drained(1) * 0.85, 'so the same food lasts it longer');
  // The minds.
  for (const n of village.everyone) plain(n);
  for (const n of [a, b]) aged(village, n, 40);
  const s = leanly(one, [a], { grain: 100 });
  const lineOf = (dread, more = {}) => {
    Object.assign(farm.mind(a), { dread, winter: 120, lean: 0, hope: 6, ...more });
    return farm.lineOf(a, s, farm.atTable(s));
  };
  assert.equal(lineOf(0), 1, 'one who dreads nothing eats as ever');
  assert.ok(lineOf(0.9) < lineOf(0.4) && lineOf(0.4) < 1, 'the more they dread the lean months, the less they eat');
  assert.ok(lineOf(0.6, { hope: 1 }) > lineOf(0.6), 'one with no faith in another harvest holds out less');
  assert.equal(lineOf(0.9, { lean: 118 }), 1, 'nobody holds back when it will last the days that are left');
  assert.ok(lineOf(0.9, { lean: 150 }) < 1, 'but a winter longer than any they knew may go on');
  const alone = lineOf(0.5);
  child.carer = a;
  assert.ok(farm.lineOf(a, s, [a, child]) < alone, 'with a child at the table they go hungrier');
  child.carer = null;
  a.memories.forget(b);
  a.memories.add(b, 'stoleFromMe', -8, village.clock.elapsed);
  assert.ok(farm.lineOf(a, s, [a, b]) > alone, "and for one they can't bear, less");
  a.memories.forget(b);
  // The table: the middle of what they'd each do is said; children aren't cut.
  child.carer = a;
  s.keepers = [a, b, child];
  Object.assign(farm.mind(a), { dread: 1, winter: 120, lean: 0, hope: 6 });
  Object.assign(farm.mind(b), { dread: 0.3, winter: 120, lean: 0, hope: 6 });
  for (const n of [a, b, child]) n.place(s.x, s.y);
  farm.hooks.firm = (n) => (n === a ? 1 : 0.4);
  const table = farm.atTable(s);
  const own = [a, b].map((n) => farm.lineOf(n, s, table));
  farm.reckon(s, land, false);
  near(s.said, (own[0] + own[1]) / 2, 'they agree on the middle');
  assert.ok(!s.lines.has(child), 'nobody cuts a child');
  assert.ok(s.lines.get(b) > s.said + 0.1, 'the weak of will hold to it less than was said');
  const said = events.filter((e) => e.type === 'rationed').pop();
  assert.ok(said.actor === a.id && said.detail.days === Math.round(farm.daysLeft(s)), 'the most frightened of them says it');
  assert.match(teller.moments.filter((m) => m.kind === 'rations').pop().text, /said that the store would not last/);
  // Beside the store: above their line nothing, under it one meal at a time and no more in the hand than would reach it.
  for (const n of [a, b]) while (n.pouch.takeFood());
  heart(a, s.lines.get(a) + 0.06);
  assert.ok(farm.larder(a) === null, 'a leaves it be');
  heart(child, 0.8);
  child.place(s.x, s.y);
  assert.ok(farm.larder(child) === s, 'the child eats');
  heart(a, s.lines.get(a) - 0.04);
  assert.ok(farm.draw(a) && a.pouch.items.length === 0, 'and when it must, a takes one, and none for the way');
  // More than was said, and seen.
  village.clock.elapsed = 12 * 3_600_000;
  heart(b, (s.said + 0.1 + s.lines.get(b)) / 2 + 0.02);
  heart(b, Math.max(s.said + 0.14, b.life.value / b.life.max));
  s.lines.set(b, 1);
  a.asleep = false;
  a.place(b.x, b.y);
  assert.ok(farm.draw(b), 'b eats all the same');
  const more = events.filter((e) => e.type === 'took-more').pop();
  assert.ok(more && more.actor === b.id && more.detail.saw.includes(a.data.name), 'and a sees it');
  assert.ok(a.memories.has(b, ['ateMore']), 'and holds it against them');
  assert.match(teller.moments.filter((m) => m.kind === 'more').pop().text, /ate from the store with a heart \d+% full/);
  // What it costs.
  heart(a, 0.8);
  const slow = farm.pace(a);
  heart(a, 1);
  assert.ok(slow < farm.pace(a) * 0.95, 'the hungry work slower');
  const insults = (share) => {
    const { social } = village;
    b.memories.forget(a);
    b.memories.add(a, 'stoleFromMe', -8, village.clock.elapsed);
    a.memories.forget(b);
    heart(b, share);
    const was = social.talked.insults;
    // (Every roll there could be, once.)
    for (let i = 0; i < 1000; i += 1) {
      social.random = () => i / 1000;
      b.memories.forget(a);
      b.memories.add(a, 'stoleFromMe', -8, village.clock.elapsed);
      social.talkTogether(a, b);
    }
    return social.talked.insults - was;
  };
  assert.ok(insults(0.2) > insults(1) * 1.5, 'and quarrel sooner');
  // What a winter teaches.
  const m = farm.mind(a);
  Object.assign(m, { winter: 100, lean: 140, days: 364 });
  farm.winterWas(a, m);
  near(m.winter, 120, 'a winter seen whole counts for half');
  Object.assign(m, { lean: 20, days: 60 });
  farm.winterWas(a, m);
  near(m.winter, 120, 'the tail of one says nothing');
  Object.assign(m, { lean: 130, days: 200 });
  farm.winterWas(a, m);
  near(m.winter, 125, 'unless it was longer already');
  Object.assign(m, { winter: 0, lean: 90, days: 364 });
  farm.winterWas(a, m);
  near(m.winter, 90, 'and the first anybody ever saw is all they know');
});

claim(9, 'the wild bushes feel the weather the fields have', () => {
  const { village, farm, land } = live(6);
  const over = (warm, usual, water) => farm.overBushes(warm, usual, water);
  const fair = over(15, 15, 0.8);
  assert.deepEqual([fair.grows, fair.loses], [1, 0], 'fair weather does nothing');
  assert.ok(over(18, 18, 0.2).grows < 0.5 && over(18, 18, 0.2).loses > 0, 'a drought slows them and withers what hangs');
  assert.ok(over(12, 12, 1.4).grows < 0.5 && over(12, 12, 1.4).loses > 0, 'so does ground that stands in water');
  assert.equal(over(2, 2, 1.4).grows, 1, 'but not while they sleep in the cold');
  assert.deepEqual([over(-8, -8, 0.8).grows, over(-8, -8, 0.8).loses], [1, 0], "a frost they're used to is in their calendar already");
  assert.ok(over(-10, -8, 0.8).grows < 0.5 && over(-10, -8, 0.8).loses > 0.05, "one harder than that isn't");
  // On the ground: the same spots, the same hours, a dry sky and a fair one.
  const month = (bush) => {
    for (const f of village.foodSpots) village.setFood(f, false);
    land.bush = bush;
    let grew = 0;
    for (let h = 0; h < 72; h += 1) village.growth.tick();
    grew = village.foodSpots.filter((f) => village.hasFood(f)).length;
    return grew;
  };
  const [good, dry] = [month({ grows: 1, loses: 0 }), month({ grows: 0.2, loses: 0 })];
  assert.ok(good > 0 && dry < good * 0.6, `three days of drought: ${dry} bushes bear, not ${good}`);
  for (const f of village.foodSpots) village.setFood(f, true);
  land.bush = { grows: 0, loses: 0.3 };
  for (let h = 0; h < 72; h += 1) village.growth.tick();
  const left = village.foodSpots.filter((f) => village.hasFood(f)).length / village.foodSpots.length;
  assert.ok(left > 0.28 && left < 0.53, `what hangs goes a share a day (${left})`);
});

claim(10, 'a shared store can end', () => {
  const setting = (values = {}) => {
    const one = live(6);
    one.village.step(120);
    const [a, b, c] = grown(one.village);
    for (const n of one.village.everyone) plain(n);
    for (const x of [a, b, c]) for (const y of [a, b, c]) if (x !== y) x.memories.forget(y);
    Object.assign(b, { values: { ...b.values, ...values } });
    const s = leanly(one, [a, b, c], { grain: 300, seed: 60, dried: 90 });
    for (const n of [a, b, c]) { n.place(s.x, s.y); heart(n, 0.9); farm(one, n, 0.2); }
    return { ...one, a, b, c, s };
  };
  const farm = ({ farm: f }, n, dread) => Object.assign(f.mind(n), { dread });
  const hates = (v, x, y, n = -8) => { x.memories.forget(y); x.memories.add(y, 'stoleFromMe', n, v.clock.elapsed); };
  const week = (one, x, y) => { for (let i = 0; i < 7; i += 1) { hates(one.village, x, y); one.farm.morning(); } };
  const all = (f) => f.stores.reduce((n, s) => n + s.grain + s.seed + s.dried, 0);
  // A lodger nobody will have.
  {
    const one = setting({ SHARING: 80 });
    const { village, farm: f, a, b, c, s, events, teller } = one;
    hates(village, a, c);
    for (let i = 0; i < 6; i += 1) f.fallOut(s);
    assert.ok(s.keepers.includes(c), 'six mornings of it can be borne');
    // (a's own hands are the ones that share: it has kept the store longest.)
    a.values = { ...a.values, SHARING: 100, LIFE: 100 };
    const had = all(f);
    f.fallOut(s);
    const e = events.filter((x) => x.type === 'parted').pop();
    assert.ok(e && e.actor === c.id && e.reason === 'PUT OUT' && e.detail.how === 'GIVEN', `the seventh is the last (${JSON.stringify(e)})`);
    near(all(f), had, 'nothing is lost on the way');
    near(e.detail.took, Math.round((300 + 60 + 90) / 3), 'and c has a third of it, of three', 1);
    const theirs = f.storeOf(c);
    assert.ok(theirs !== s && !s.keepers.includes(c) && c.memories.has(a, ['putMeOut']));
    assert.match(teller.moments.filter((m) => m.kind === 'parted').pop().text, /was put out of the store they shared with .*They were given their share/);
    b.partner = c;
    c.partner = b;
    assert.ok(!f.mayEat(c, s), 'kin or not, c does not eat there now');
    // Nobody goes back to somebody they can't stand.
    c.partner = b.partner = null;
    Object.assign(theirs, { grain: 0, seed: 0, dried: 0 });
    const now = village.clock.elapsed + 1e10;
    for (const n of [a, b]) n.asleep = false;
    const asks = () => f.joinFor(c, now)?.store === s;
    c.memories.forget(b);
    hates(village, c, a, -8);
    assert.ok(!asks(), 'c does not ask to come back');
    c.memories.forget(a);
    assert.ok(asks(), 'until that is over');
  }
  // The table sides with the one they like; the other goes, though they were there first.
  {
    const one = setting();
    const { village, a, b, c, s } = one;
    b.memories.add(c, 'deepTalk', 6, village.clock.elapsed);
    week(one, a, c);
    assert.ok(!s.keepers.includes(a) && s.keepers.includes(c), 'the one who hates leaves when the rest would sooner keep the other');
  }
  // Family.
  {
    const one = setting();
    const { village, a, c, s, farm: f } = one;
    [a.partner, c.partner] = [c, a];
    for (let i = 0; i < 9; i += 1) { hates(village, a, c, -6); f.fallOut(s); }
    assert.ok(s.keepers.includes(a) && s.keepers.includes(c), 'partners bear more of each other');
    [a.partner, c.partner] = [null, null];
    for (let i = 0; i < 7; i += 1) { hates(village, a, c, -6); f.fallOut(s); }
    assert.ok(!s.keepers.includes(c), 'than others do');
  }
  // Refused: the desperate and the hard take it, the scrupulous go with nothing.
  for (const [values, how] of [[{ SHARING: -80 }, 'TAKEN'], [{ SHARING: 90, LOYALTY: 90 }, 'NOTHING']]) {
    const one = setting();
    const { village, a, b, c, s, farm: f, events, teller } = one;
    const baby = village.everyone.find((n) => n.years < 13);
    aged(village, baby, 0.5);
    baby.carer = c; // (born here since: nobody's keeper)
    baby.place(s.x, s.y);
    a.values = { ...a.values, SHARING: -90 };
    c.values = { ...c.values, ...values };
    const had = all(f);
    week(one, a, c);
    const e = events.filter((x) => x.type === 'parted').pop();
    assert.equal(e.detail.how, how);
    const text = teller.moments.filter((m) => m.kind === 'parted').pop().text;
    assert.match(text, how === 'TAKEN' ? /would give them nothing\. \S+ took \d+ measures anyway/ : /would give them nothing, and they took nothing/);
    if (how === 'TAKEN') {
      near(e.detail.took, 225, 'with a baby to raise it is two shares of four', 1);
      assert.ok(f.storeOf(c).keepers.includes(baby) && e.detail.kids === baby.data.name, 'and the baby goes too');
    }
    near(all(f), had, 'and nothing is lost');
    assert.equal(b.memories.has(c, ['tookAnyway']), how === 'TAKEN', 'those who stay remember what was taken');
  }
});

claim(11, 'they look at the bread they know of', () => {
  const one = live(6);
  const { village, farm, land, events } = one;
  village.step(300);
  const [a, b, c] = grown(village);
  for (const n of village.everyone) { plain(n); n.memories.forget(a); }
  const s = leanly(one, [a], { grain: 5000 });
  s.x = a.x; s.y = a.y;
  for (const n of village.everyone) n.asleep = false;
  a.place(s.x, s.y);
  for (const n of [b, c]) n.place(s.x + 200, s.y);
  for (const n of [a, b, c]) farm.mind(n).saw.clear();
  Object.assign(land, { thin: 0, lean: false });
  for (const n of [a, b, c]) Object.assign(farm.mind(n), { winter: 100, lean: 0, dread: 0.5, hope: 1, fruits: 0, fruit: 0 });
  farm.look();
  assert.ok(farm.lasts(a, 1) > 1, 'whoever lives by the full store knows there is enough');
  assert.equal(farm.lasts(b, 1), 0, 'and whoever has never seen it does not');
  b.memories.forget(a);
  farm.talked(b, a);
  assert.equal(farm.lasts(b, 1), 0, "nor believes a stranger's word");
  b.memories.add(a, 'deepTalk', 5, village.clock.elapsed);
  farm.talked(b, a);
  near(farm.lasts(b, 1), farm.lasts(a, 1), "a friend's word is good", 0.01);
  c.place(s.x + 10, s.y);
  farm.look();
  assert.ok(farm.lasts(c, 1) > 1, 'and standing beside it is better');
  // What it knew, not what is there.
  s.grain = 0;
  c.place(s.x + 200, s.y);
  farm.look();
  assert.ok(farm.lasts(c, 1) > 1 && farm.lasts(a, 1) === 0, 'c goes on believing in it, and is wrong');
  // A child: both must think so, the more they dread the winter the surer.
  const couple = (la, lb) => { farm.lasts = (n) => (n === a ? la : lb); const yes = farm.wouldRaise(a, b, 0); delete farm.lasts; return yes; };
  assert.ok(couple(0.6, 0.6) && !couple(0.6, 0.4) && !couple(0.4, 0.6), 'both of them');
  farm.mind(a).dread = 0.9;
  assert.ok(!couple(0.6, 0.6), 'and one who dreads more wants more');
  // ...through the generation itself, which decides it.
  const { population } = village;
  const place = village.settlements.placeOf(a);
  const conceives = (bread) => {
    for (const n of village.everyone) Object.assign(n, { partner: null, pregnant: null });
    for (const n of [a, b]) { n.lastBirth = null; aged(village, n, 30); heart(n, 1); n.place(s.x, s.y); }
    [a.partner, b.partner] = [b, a];
    farm.lasts = () => bread;
    place.crowding.canRaise = () => true;
    place.crowding.sample();
    for (const n of village.everyone) heart(n, 1);
    for (let i = 0; i < 12 && !a.pregnant && !b.pregnant; i += 1) population.generation(place);
    delete farm.lasts;
    return !!(a.pregnant || b.pregnant);
  };
  assert.ok(!conceives(0) && conceives(3), 'no bread, no child; bread, a child');
  // A stranger: whoever is asked decides, and the ground is not asked.
  const comes = (bread, values) => {
    const was = [village.everyone.length, events.length];
    for (const n of village.everyone) { n.values = { LIFE: 0, SHARING: 0, LOYALTY: 0, STRENGTH: 0, ...values }; heart(n, 1); farm.mind(n).dread = 0.3; }
    farm.lasts = () => bread;
    village.settlements.data.strangerChance = 1;
    population.spawn(false, place);
    delete farm.lasts;
    return [village.everyone.length - was[0], events.slice(was[1]).filter((e) => e.type === 'arrived' || e.type === 'sent-on').pop()];
  };
  const [none, sent] = comes(0, { SHARING: 40 });
  assert.ok(none === 0 && sent.type === 'sent-on' && sent.reason === 'IT WOULD NOT LAST', 'sent on when it would not last');
  const [came, e] = comes(2, { SHARING: 90 });
  assert.ok(came === 1 && e.type === 'arrived' && e.detail.by && e.detail.why === 'THERE IS ENOUGH TO SHARE', 'let in when it would, by one who shares');
  // Nobody dies of a sum, however many there are for the ground.
  const { crowding } = place;
  Object.defineProperty(crowding, 'level', { get: () => 9 });
  for (const n of village.everyone) heart(n, 0.1);
  let died = 0;
  for (let i = 0; i < 50; i += 1) died += crowding.pressure().length;
  assert.equal(died, 0, 'nobody dies of a sum');
  // Whoever nobody looks after leaves for want of bread in the lean months, not in summer because winter will come.
  const left = (thin) => {
    let gone = 0;
    land.thin = thin;
    crowding.leave = () => { gone += 1; };
    farm.lasts = () => 0.2;
    for (const n of village.everyone) Object.assign(n, { partner: null, parents: [], carer: null });
    crowding.pressure();
    delete farm.lasts;
    return gone;
  };
  assert.deepEqual([left(0), left(1)], [0, 1], 'they set off in the lean months only, one at a time');
});

// (Restated for LIFE SIX: a child's hunger is its carer's, and their own hunger wakes them whether or not there is food; so does the child's.)
claim(12, 'a child starving in the night gets whoever raises it out of bed, food or none', () => {
  const night = (seed) => {
    const { village, farm } = live(3);
    while (village.clock.hour !== 23) village.step(10);
    const [a, b] = grown(village);
    pair(village, [a, b]);
    const baby = village.population.devChild(a, b);
    baby.carer = a;
    // (No great loyalty: it's not for love alone. Sure of the ground, so the seed is touched for next to nothing but this.)
    a.values = { LIFE: 0, SHARING: 0, LOYALTY: 0, STRENGTH: 0 };
    farm.mind(a).hope = 6;
    farm.stores.splice(0, farm.stores.length, farm.storeOf(a));
    let up = 0;
    heart(baby, 0.04);
    for (let i = 0; i < 6 * 6 && village.everyone.includes(baby); i += 1) {
      for (const f of village.foodSpots) village.setFood(f, false);
      Object.assign(farm.stores[0], { x: a.data.x + 20, y: a.data.y, grain: 0, dried: 0, seed });
      for (const n of village.everyone) while (n.pouch.takeFood());
      for (const n of village.everyone) if (n !== baby) heart(n, 0.8);
      if (i === 0) a.asleep = true;
      for (let m = 0; m < 10; m += 1) {
        village.step(1);
        if (!a.asleep) up += 1;
      }
    }
    return { lives: village.everyone.includes(baby), up };
  };
  const [seed, none] = [night(200), night(0)];
  assert.ok(seed.lives && seed.up > 0, `beside 200 measures of seed the baby lives till morning (${JSON.stringify(seed)})`);
  assert.ok(!none.lives && none.up > 0, `with nothing in the house they are up with it all the same, and it dies (${JSON.stringify(none)})`);
});

claim(13, 'whoever is starving walks as far as the village goes', () => {
  // The only bush that bears stands 20 to 30 tiles from home, and nobody has a store.
  const walks = (years, hour, full) => {
    const { village, farm } = live(6);
    while (village.clock.hour !== hour) village.step(10);
    const [npc] = grown(village);
    aged(village, npc, years);
    Object.assign(npc, { partner: null, carer: null, parents: [] });
    farm.stores.splice(0);
    npc.place(npc.data.x, npc.data.y);
    const off = (s) => Math.max(Math.abs(s.x - npc.data.x), Math.abs(s.y - npc.data.y));
    const bush = village.foodSpots.find((s) => off(s) > 330 && off(s) < 470);
    assert.ok(bush, 'there is such a bush');
    for (const s of village.foodSpots) village.setFood(s, s === bush);
    for (let i = 0; i < 60 && village.hasFood(bush); i += 1) {
      for (const s of village.foodSpots) if (s !== bush) village.setFood(s, false);
      while (npc.pouch.takeFood());
      for (const n of village.everyone) heart(n, n === npc ? full : 1);
      village.step(1);
    }
    return !village.hasFood(bush);
  };
  assert.ok(walks(5, 12, 0.1), 'a child of five');
  assert.ok(walks(40, 1, 0.1), 'a grown-up in the night');
  assert.ok(!walks(5, 12, 0.7), 'not a child who is only hungry');
});

console.log('check-life-store: all good');
}
