/**
 * THE STRANGER AT THE DOOR (LIFE FIVE; app/lib/life/core/sim/Farming.ts, Brain.ts, Population.ts, Settlements.ts, FoodGrowth.ts). The claims
 * are about the laws, never about how many live or starve:
 *   1. being alone is a hunger of its own: it grows with the days nobody was spoken to, sooner in the loyal, and eases with company; it
 *      weighs at the door, and one long alone walks further for people, stays longer, talks more and dwells on the dead;
 *   2. whoever is left alone, or two with nothing in store, may shut the door and walk to people: what pulls against what holds, after a
 *      week of mornings, with what they can carry; at another door they ask as strangers, and are let in or sent on;
 *   3. a stranger is a mouth, two hands and what they carry, and offers what they have; the bushes count for what they gave in the
 *      cold months; what they carry goes where they said it would, and is counted;
 *   4. hard times teach the next year's work, once, by the worst of them; an easy winter makes the undreading careless; a shared store
 *      is planned for in common;
 *   5. whoever leaves a store has a claim to the ground they worked, and is given it or refused it by the grudges there are;
 *   7. whoever has strayed far from home knows the way back to their own store;
 *   6. a land's bushes keep its own calendar, and a mild land's is the one that's written down.
 *
 *   node Temp/check-life-door.cjs             (built first; `npm run checks -- --names check-life-door.cjs` does both)
 *   node Temp/check-life-door.cjs --plants    (each claim broken in turn must be caught)
 *   node Temp/check-life-door.cjs --only 3,5  (those claims alone)
 *
 *   npx tsc app/lib/life/tell.ts --outDir Temp/life-door-out --rootDir app/lib/life --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule --strict --types node
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const BUILT = path.join(__dirname, 'life-door-out');
const FARM = 'core/sim/Farming.js';
const BRAIN = 'core/sim/Brain.js';

/** name: [claim, compiled file, from, to] */
const PLANTS = {
  'never-lonely': [1, BRAIN, 'm.alone += (1 - m.alone)', 'm.alone += 0 * (1 - m.alone)'],
  'all-alike-alone': [1, BRAIN, '.LOYALTY / 100)', '.LOYALTY / 1e9)'],
  'company-does-nothing': [1, BRAIN, 'm.alone *= (0, steady_1.pow)(0.5, days / s.easesInDays);', ';'],
  'door-unmoved': [1, FARM, 'j.alone * this.hooks.alone(k)', '0'],
  'stranger-is-nobody': [1, FARM, 'this.hooks.spoke(by);', ''],
  'friends-only': [1, BRAIN, 'a.friend.likedFrom * (1 - alone)', 'a.friend.likedFrom'],
  'no-further': [1, BRAIN, 'a.friend.radius * (1 + alone)', 'a.friend.radius'],
  'lets-them-go': [1, BRAIN, "(g.kind === 'friend' ? 1 + this.alone(who) : 1)", '1'],
  'dead-as-ever': [1, 'core/sim/Mourning.js', '/ d.hold / (1 + this.alone(npc))', '/ d.hold'],
  'no-more-talk': [1, 'village.js', '1 + Math.max(this.brain.alone(a), this.brain.alone(b))', '1'],
  'nobody-leaves': [2, FARM, 'this.roads(l, here);', ''],
  'gone-in-a-morning': [2, FARM, 'this.mind(n).goes >= A_WEEK', 'this.mind(n).goes >= 1'],
  'graves-hold-nobody': [2, FARM, 'grave?.hold ?? 0], [', '0], ['],
  'fields-hold-nobody': [2, FARM, "['A FIELD SOWN', sown ? this.trust(npc) : 0]", "['A FIELD SOWN', 0]"],
  'carries-the-house': [2, FARM, "* this.data.mind.carries || this.data.mind.carries / 2", '* 1e6'],
  'full-store-two-go': [2, FARM, 'this.landOf(s) !== l || this.holds(s) < 1)', 'true)'],
  'leaves-their-own': [2, FARM, 'if (stays.some((o) => ready.some((n) => this.own(n, o))))', 'if (false)'],
  'walks-in': [2, 'core/sim/Settlements.js', 'if (!j.asks)\n            return true;', 'return true;'],
  'refused-and-home': [2, 'core/sim/Settlements.js', 'this.hooks.nowhere?.([npc, ...others]);', 'npc.journey = null;'],
  'left-uncounted': [2, FARM, 'this.book.went += sack.grain + sack.seed + sack.dried;', ''],
  'only-a-mouth': [3, FARM, "['TWO HANDS MORE', hands * strong]", "['TWO HANDS MORE', 0]"],
  'weak-as-strong': [3, FARM, 'const strong = c.heart *', 'const strong = 1 *'],
  'craft-unseen': [3, FARM, '(this.knows(by) ? 1 : 0.5)', '1'],
  'sack-unseen': [3, FARM, 'food: outside ? 0 : c.sack.grain + c.sack.dried', 'food: 0'],
  'takes-no-offer': [3, FARM, 'c ? this.offers(by, c) : [[]]', '[[]]'],
  'one-life': [3, FARM, 'v.LIFE * lives', 'v.LIFE'],
  'bushes-forgotten': [3, FARM, 'const bushes = m.cold?.gave ?? 0;', 'const bushes = 0;'],
  'bound-for-ever': [3, FARM, 'clamp01(1 - lasts) * bound', 'clamp01(1 - lasts)'],
  'sack-from-nowhere': [3, FARM, 'this.book.came += all;', ''],
  'keeps-the-seed': [3, FARM, 'host.seed += given;', ''],
  'outside-forgotten': [3, FARM, 'now < this.mind(npc).outside ||', ''],
  'child-left-behind': [3, 'core/sim/Population.js', 'child.carer = npc;', ''],
  'winters-forgotten': [4, FARM, ' * this.mind(npc).lesson)', ')'],
  'taught-twice': [4, FARM, 'const same = hard &&', 'const same = false && hard &&'],
  'never-careless': [4, FARM, '(1 - forgets * (1 - mine.dread))', '1'],
  'plans-alone': [4, FARM, 'own + (said - own) * this.keepsTo', 'own + 0 * this.keepsTo'],
  'no-farther': [4, FARM, 'Math.min(2, Math.max(1, m.lesson))', '1'],
  'the-gone-still-ask': [2, 'core/sim/Settlements.js', '|| !main.everyone.includes(npc)', ''],
  'children-of-two-stores': [5, FARM, 'this.start(npc, takes ? goers : [npc])', 'this.start(npc, goers)'],
  'counts-their-supper': [3, FARM, 'food: outside ? 0 :', 'food:'],
  'keeps-the-old-door': [2, FARM, 's.keepers = s.keepers.filter((k) => !goers.includes(k));', ''],
  'no-claim': [5, FARM, 'const ground = worked.length > 0 &&', 'const ground = false &&'],
  'always-theirs': [5, FARM, 'said(Math.abs(v.SHARING)) + j.hands >= 0', 'true'],
  'anybody-worked-it': [5, FARM, 'this.handsOf(p, goers) > 0.5', 'true'],
  'reaped-twice': [5, FARM, '[p.by, p.gone, p.got] = [own, p.reaped, 0];', 'p.by = own;'],
  'refused-and-forgotten': [5, FARM, "this.hooks.remember(npc, head, 'keptMyGround', ev);", ''],
  'hands-in-january': [3, FARM, '?.asleep ? clamp01(lasts) : 1', '?.asleep ? 1 : 1'],
  'lost-from-home': [7, FARM, 'this.near(npc, s) || this.homeAt(npc, s)', 'this.near(npc, s)'],
  'mild-dates': [6, 'village.js', ', (s, share) => this.farming.dateOver(s, share))', ')'],
  'mild-everywhere': [6, FARM, '(by / here) * mild', 'by'],
};

if (process.argv.includes('--plants')) {
  const only = process.argv[process.argv.indexOf('--plants') + 1]?.split(',');
  const left = Object.entries(PLANTS).filter(([name]) => !only || only.includes(name));
  let bad = 0;
  const next = () => {
    const one = left.shift();
    if (!one) return;
    const [name, [claim, file, from, to]] = one;
    const dir = path.join(__dirname, `life-door-plant-${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    const code = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n');
    const planted = code.replace(from, () => to);
    fs.writeFileSync(path.join(dir, file), planted);
    let said = '';
    const run = spawn(process.execPath, [__filename, '--only', String(claim)], { env: { ...process.env, LIFE_DOOR_OUT: dir }, stdio: ['ignore', 'ignore', 'pipe'] });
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
const OUT = path.resolve(process.env.LIFE_DOOR_OUT || BUILT);
const { Village } = require(path.join(OUT, 'village.js'));
const { Teller } = require(path.join(OUT, 'tell.js'));
const { seedWorldRandom } = require(path.join(OUT, 'core/sim/worldRandom.js'));
const DAY = 86_400_000;
const YEAR = 365 * DAY;
const near = (a, b, what, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, not ${b}`);
const live = (seed, options) => {
  const village = new Village(seed, options);
  const events = [];
  village.brain.log.on((e) => events.push({ day: village.clock.day, time: village.clock.timeText(), ...e }));
  return { village, farm: village.farming, land: village.farming.lands[0], events, teller: new Teller(village) };
};
const grown = (village) => village.everyone.filter((n) => n.years >= 18);
const aged = (village, npc, years) => {
  npc.birth = Math.round(village.clock.now - (years + 0.01) * YEAR);
  village.population.countYears();
};
const heart = (npc, share) => npc.life.change(Math.round(npc.life.max * share) - npc.life.value);
const last = (events, type) => events.filter((e) => e.type === type).pop();
const told = (teller, kind) => teller.moments.filter((m) => m.kind === kind).pop()?.text ?? '';
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',').map(Number) : null;
const claim = (n, what, test) => {
  if (only && !only.includes(n)) return;
  seedWorldRandom(n);
  test();
  console.log(`${n}. ${what}`);
};
const VALUES = { LIFE: 0, SHARING: 0, LOYALTY: 0, STRENGTH: 0 };
const plain = (npc, values = {}) => {
  Object.assign(npc, { partner: null, parents: [], band: null, carer: null, dead: [] });
  npc.values = { ...VALUES, ...values };
};
/** Everybody but these is out of the world. */
const alone = ({ village }, keep) => {
  for (const n of [...village.everyone].reverse()) if (!keep.includes(n)) village.removeNpc(n, true, 'left');
  for (const n of keep) plain(n);
};
/** The measures there are, against the book that says where each came from and went. */
const counted = (farm, what) => {
  const b = farm.book;
  const there = farm.stores.reduce((a, s) => a + s.dried + s.grain + s.seed, 0);
  near(b.brought + b.came - b.went + b.reaped + b.gleaned + b.dried - b.eaten - b.sown - b.spoilt - b.robbed, there, `${what}: every measure is accounted for`);
};
const mornings = (one, n) => {
  for (let i = 0; i < n; i += 1) one.farm.morning();
};
const stores = (farm, holds = {}) => {
  for (const s of farm.stores) Object.assign(s, { grain: 0, seed: 0, dried: 0, ...holds });
};

claim(1, 'being alone is a hunger of its own', () => {
  const one = live(6);
  const { village, farm, events } = one;
  village.step(400);
  const [a, b] = grown(village);
  const { brain, mourning } = village;
  const feel = (npc, days, company = false) => {
    const m = brain.mind(npc);
    for (let i = 0; i < days * 24; i += 1) {
      if (company) m.lastMoment = village.clock.elapsed;
      else m.lastMoment = village.clock.elapsed - DAY;
      m.moodAt = village.clock.elapsed - 3_600_000;
      brain.feel(npc, m, village.clock.elapsed);
    }
    return brain.alone(npc);
  };
  for (const n of village.everyone) plain(n);
  near(feel(a, 15), 0.5, 'half of it is there in half a month', 0.01);
  b.values.LOYALTY = 100;
  assert.ok(feel(b, 15) > 0.7, 'and more in one who lives by their people');
  brain.mind(b).alone = 0;
  b.values.LOYALTY = -100;
  assert.ok(feel(b, 15) < 0.32, 'and less in one who does not');
  assert.ok(feel(a, 45) > 0.9 && feel(a, 100) <= 1, 'it goes on growing, to where it can grow no more');
  const full = brain.alone(a);
  assert.ok(feel(a, 1, true) > full * 0.8, 'a day of company does not undo it');
  assert.ok(feel(a, 20, true) < 0.1, 'weeks do');
  // At the door.
  farm.mind(a).dread = 0.2;
  a.values = { ...VALUES };
  brain.mind(a).alone = 0;
  const weighs = () => farm.weigh(a, [], 0.8);
  assert.ok(!weighs().yes, 'somebody with company lets nobody in for nothing');
  brain.mind(a).alone = 0.95;
  assert.ok(weighs().yes && weighs().why === 'HAD NOBODY LEFT', 'one long alone does, for the company');
  farm.mind(a).dread = 1;
  assert.ok(!farm.weigh(a, [], 0).yes, 'but not with no bread at all and in dread');
  // Asked, it has had somebody to speak to.
  brain.mind(a).lastMoment = village.clock.elapsed - 9 * DAY;
  for (const n of village.everyone) n.asleep = n !== a;
  farm.admits({ x: a.x, y: a.y }, null);
  assert.equal(brain.mind(a).lastMoment, village.clock.elapsed, 'whatever it answers, it spoke with somebody');
  // Towards people: somebody it doesn't care for, further off than friends are sought.
  for (const n of village.everyone) { n.asleep = false; n.memories.forget(a); a.memories.forget(n); }
  for (const n of village.everyone) if (n !== a && n !== b) n.place(a.x + 5000, a.y);
  b.place(a.x + 400, a.y);
  const seeks = (share, like, off = 400) => {
    a.memories.forget(b);
    if (like) a.memories.add(b, 'deepTalk', like, village.clock.elapsed);
    b.place(a.x + off, a.y);
    const m = brain.mind(a);
    Object.assign(m, { alone: share, lastMoment: village.clock.elapsed - DAY });
    return brain.options(a, m, village.clock.elapsed).find((o) => o.kind === 'friend');
  };
  assert.ok(!seeks(0, 8) && seeks(0.9, 8), 'one long alone walks further to find somebody');
  assert.ok(!seeks(0, 1, 100) && seeks(0.9, 1, 100), 'and to one who is no friend yet');
  const stay = (share) => {
    const m = brain.mind(a);
    Object.assign(m, { alone: share, reached: village.clock.elapsed - 1_500_000, started: village.clock.elapsed - 1_600_000 });
    return brain.ended(a, m, { kind: 'friend', target: b.id }, village.clock.elapsed);
  };
  assert.ok(stay(0) && !stay(0.9), 'and stays longer');
  brain.mind(a).alone = 0;
  brain.mind(b).alone = 0;
  const idle = village.social.talkative(a, b);
  brain.mind(b).alone = 0.9;
  assert.ok(idle === 1 && village.social.talkative(a, b) > 1.8, 'and does not let them go without a word');
  // The dead.
  a.dead = [{ id: 'px', name: 'NOBODY', at: village.clock.elapsed - 3 * DAY, day: 1, x: 0, y: 0, tie: 'partner', why: [], hold: 0.5, fades: 0.01, visited: null, visits: 0, shares: 0 }];
  brain.mind(a).alone = 0;
  const visits = !!mourning.toVisit(a);
  brain.mind(a).alone = 0.9;
  assert.ok(!visits && mourning.toVisit(a), 'and goes to their dead the oftener');
  assert.ok(events.length > 0);
});

claim(2, 'they may leave', () => {
  const setting = (years = 40, options) => {
    const one = live(6, options);
    one.village.step(300);
    const [a, b] = grown(one.village);
    return { ...one, a, b, years };
  };
  const minds = (farm, n, more = {}) => Object.assign(farm.mind(n), { dread: 0.2, winter: 100, lean: 0, hope: 4, craft: 100, cold: null, goes: 0, stays: false }, more);
  // What pulls, and what holds.
  {
    const one = setting();
    const { village, farm, land, a, events, teller } = one;
    alone(one, [a]);
    stores(farm);
    Object.assign(land, { thin: 0, lean: false });
    minds(farm, a);
    const much = (share) => { village.brain.mind(a).alone = share; return farm.wouldGo(a).much; };
    assert.ok(much(0.9) > much(0.1), 'having nobody pulls');
    const free = much(0.9);
    assert.ok(free > 0);
    a.dead = [{ id: 'px', name: 'NOBODY', hold: 0.9, fades: 0, at: 0, day: 1, x: 0, y: 0, tie: 'partner', why: [], visited: 0, visits: 0, shares: 0 }];
    assert.ok(much(0.9) < free - 0.8, 'a grave holds');
    mornings(one, 1);
    assert.equal(last(events, 'stays-on')?.reason, 'THE GRAVE OF NOBODY', 'and is the reason that is given');
    assert.match(told(teller, 'stays-on'), /did not leave: Nobody was buried there/);
    a.dead = [];
    const s = farm.storeOf(a);
    Object.assign(land.strips[0], { state: 'sown', by: s, seed: 30, plants: 1 });
    assert.ok(much(0.9) < free - 0.6, 'a field sown holds one who trusts it');
    Object.assign(land.strips[0], { state: 'rough', by: null, seed: 0 });
    farm.mind(a).dread = 0.9;
    const dreading = much(0.9);
    assert.ok(dreading < free, 'and so does dread of the road');
    land.thin = 1;
    farm.lasts = () => 1;
    const winter = much(0.9);
    land.thin = 0;
    assert.ok(winter < much(0.9), 'more so in the lean months');
    delete farm.lasts;
    land.thin = 0;
    // They go: after a week of it, with a sack and no more.
    minds(farm, a);
    Object.assign(s, { grain: 500, seed: 90, dried: 0 });
    farm.lasts = () => 0;
    farm.book.brought += farm.stores.reduce((n, x) => n + x.grain + x.seed + x.dried, 0) - (farm.book.brought + farm.book.came - farm.book.went + farm.book.reaped + farm.book.gleaned + farm.book.dried - farm.book.eaten - farm.book.sown - farm.book.spoilt - farm.book.robbed);
    village.brain.mind(a).alone = 0.9;
    mornings(one, 6);
    assert.ok(village.everyone.includes(a), 'six mornings are not enough');
    mornings(one, 1);
    assert.equal(village.everyone.length, 0, 'the seventh is');
    const e = last(events, 'set-out');
    assert.deepEqual([e.detail.took, e.detail.seed, e.detail.left], [30, 30, 530], 'one who knows the ground takes seed for half of what they carry');
    assert.equal(last(events, 'gone').causedBy, e.id, 'and that is why they are gone');
    assert.match(told(teller, 'set-out'), /shut the door and set off to look for people\. .*took 30 measures of food and 30 of seed, and left 530 behind/);
    assert.ok(!teller.moments.some((m) => m.kind === 'gone' && m.who.toUpperCase() === a.data.name), 'told once');
    counted(farm, 'with one gone down the road');
  }
  // Two.
  const two = (holds, bond, goes = [1, 1]) => {
    const one = setting();
    const { village, farm, land, a, b } = one;
    const kid = village.everyone.find((n) => n.years < 12);
    alone(one, [a, b, kid]);
    aged(village, kid, 3);
    kid.carer = a;
    stores(farm);
    for (const s of farm.stores) s.keepers = [a, b];
    Object.assign(farm.stores[0], holds);
    land.thin = 1;
    for (const n of [a, b]) minds(farm, n);
    if (bond) [a.partner, b.partner] = [b, a];
    farm.wouldGo = (n) => ({ pull: [['HAD NOBODY LEFT', goes[n === a ? 0 : 1]]], hold: [['DREADS THE ROAD', 0]], much: goes[n === a ? 0 : 1] });
    farm.wouldGo = ((was) => (n) => { const w = was(n); return { ...w, pull: [...w.pull, ['X', 0]] }; })(farm.wouldGo);
    mornings(one, 7);
    return [a, b, kid].map((n) => village.everyone.includes(n));
  };
  assert.deepEqual(two({}, true), [false, false, false], 'two with nothing go together, and take the child');
  assert.deepEqual(two({ grain: 300 }, true), [true, true, true], 'two with something in store do not');
  assert.deepEqual(two({}, true, [1, -1]), [true, true, true], 'neither goes when they are each other\'s and one will not');
  assert.deepEqual(two({}, false, [1, -1]), [false, true, false], 'else whoever would, does, and whom they raise');
  // To another door.
  const road = (values, more = {}) => {
    const one = setting(40, { settlements: 2 });
    const { village, farm, events, teller } = one;
    const [here, there] = village.settlements.places.filter((p) => p.site && !p.site.field);
    const a = here.people.find((n) => n.years >= 18);
    const c = there.people.find((n) => n.years >= 18);
    alone(one, [a, c]);
    aged(village, a, 40);
    c.values = { ...VALUES, ...values };
    minds(farm, a, { dread: 0.9 });
    minds(farm, c, { dread: 0.1, ...more });
    heart(a, 0.9);
    const s = farm.storeOf(a);
    stores(farm);
    Object.assign(s, { grain: 100, seed: 0 });
    farm.lasts = (n) => (n === c ? (values.SHARING > 0 ? 1 : 0) : 0);
    farm.book.brought += farm.stores.reduce((n, x) => n + x.grain + x.seed + x.dried, 0) - (farm.book.brought - farm.book.eaten - farm.book.spoilt - farm.book.robbed + farm.book.dried);
    farm.setOut([a], farm.lands[0].place === here.id ? farm.lands[0] : farm.lands[1]);
    assert.ok(a.journey?.asks && a.sack.grain === 60, 'on the road, with a sack');
    a.place(a.journey.x, a.journey.y);
    a.asleep = false;
    c.asleep = false;
    for (let i = 0; i < 30 && a.journey && village.everyone.includes(a); i += 1) { heart(a, 0.95); village.step(1); }
    counted(farm, 'at the other door');
    return { here, there, a, c, village, farm, events, teller };
  };
  const inn = road({ SHARING: 90 });
  assert.ok(inn.there.people.includes(inn.a) && inn.a.sack === null, 'let in by one who shares');
  assert.equal(last(inn.events, 'taken-in').target, inn.c.id);
  assert.ok(inn.farm.storeOf(inn.a) && inn.farm.book.came >= 59, 'and what they carried is a store now');
  assert.match(told(inn.teller, 'arrived'), /came to another door, and asked to stay/);
  const out = road({ SHARING: -90, LIFE: -90 });
  assert.equal(last(out.events, 'sent-on').target, out.a.id, 'sent on by one who does not');
  assert.ok(!out.village.everyone.includes(out.a), 'and with no other door, out of this world');
  assert.match(told(out.teller, 'gone'), /had been sent on from every door there was/);
  // Two on the road, sent on: neither is seen again, or asked for.
  {
    const one = live(6, { settlements: 2 });
    const { village, farm, events } = one;
    village.step(300);
    const [here, there] = village.settlements.places.filter((p) => p.site && !p.site.field);
    const [a, b] = here.people.filter((n) => n.years >= 18);
    const c = there.people.find((n) => n.years >= 18);
    alone(one, [a, b, c]);
    farm.setOut([a, b], farm.lands.find((l) => l.place === here.id));
    assert.ok(b.journey.with === a.id && !farm.stores.some((s) => s.keepers.includes(a) || s.keepers.includes(b)), 'the door is shut behind them');
    farm.admits = (at, x) => { assert.equal(x.hands, 2, 'one asks for both'); return { by: c, yes: false, why: 'IT WOULD NOT LAST', lasts: 0, offers: [], alone: 0 }; };
    for (const n of [a, b]) { n.asleep = false; n.place(n.journey.x, n.journey.y); }
    village.settlements.travelOn(60_000);
    assert.ok(!village.everyone.includes(a) && !village.everyone.includes(b), 'both are gone');
    assert.equal(events.filter((e) => e.type === 'sent-on').length, 1, 'after one no');
  }
});

claim(3, 'a stranger is a mouth, two hands and what they carry', () => {
  const [x, y] = [live(6), live(6)];
  const callers = (v) => Array.from({ length: 40 }, () => v.farm.stranger());
  const [these, those] = [callers(x), callers(y)];
  assert.deepEqual(these, those, 'the same seed sends the same strangers');
  assert.ok(these.some((c) => c.child !== null) && these.some((c) => c.child === null) && new Set(these.map((c) => c.heart)).size > 30, 'and no two alike');
  const one = live(6);
  const { village, farm, land, events, teller } = one;
  village.step(300);
  const [a] = grown(village);
  for (const n of village.everyone) { plain(n); n.asleep = n !== a; }
  Object.assign(farm.mind(a), { dread: 0.5, hope: 4, craft: 100, winter: 100, lean: 0, cold: null, fruits: 0 });
  Object.assign(land, { thin: 1, lean: true });
  stores(farm);
  const s = farm.storeOf(a);
  s.grain = 300;
  farm.look();
  const kind = (more = {}) => ({ land: { ...farm.drawn({ next: () => 0.9 }, true), craft: 0, dread: 0.9 }, heart: 1, sack: { grain: 0, seed: 0, dried: 0 }, hands: 1, kids: 0, child: null, ...more });
  const much = (c, offers = []) => farm.weigh(a, farm.sees(a, c, offers, 1), 1).much;
  assert.ok(much(kind()) > much(kind({ heart: 0.3 })) && much(kind({ heart: 0.3 })) > farm.weigh(a, [], 1).much, 'two hands count, and count less when they are weak');
  const knows = kind();
  knows.land.craft = 200;
  const believed = much(knows) - much(kind());
  farm.mind(a).craft = 0;
  const doubted = much(knows) - much(kind());
  farm.mind(a).craft = 100;
  assert.ok(believed > doubted && doubted > 0, 'one who knows nothing of the land half believes that they do');
  assert.ok(much(kind(), ['work']) > much(kind()) && much(kind({ sack: { grain: 0, seed: 30, dried: 0 } }), ['seed']) > much(kind()), 'what they offer counts');
  const idle = (asleep, share) => { land.asleep = asleep; const n = farm.sees(a, knows, ['work'], share).reduce((sum, [, x]) => sum + x, 0); land.asleep = false; return n; };
  assert.ok(idle(false, 0) > 0.3 && idle(true, 0) === 0 && idle(true, 1) === idle(false, 0), 'in the cold months hands are worth what the bread is: nothing, if it would not last till there is work');
  // What they carry, as bread.
  const lasts = (c) => { s.grain = 300; farm.look(); return farm.admits({ x: a.x, y: a.y }, c).lasts; };
  const weigh = farm.weigh;
  const seen = [];
  farm.weigh = (...args) => { seen.push(args[2]); return { ...weigh.apply(farm, args), yes: false }; };
  lasts(kind({ land: { ...kind().land, dread: 0.9 }, heart: 0.4 }));
  const bare = seen.splice(0);
  lasts(kind({ heart: 0.4, sack: { grain: 60, seed: 0, dried: 0 } }));
  const full = seen.splice(0);
  assert.ok(full[0] > bare[0], 'the food they bring is reckoned with');
  assert.ok(bare.length === 2 && bare[1] > bare[0], 'to live by no store costs the stores nothing');
  near(full[1], bare[1], 'and what they carry then feeds nobody else');
  delete farm.weigh;
  // Two lives, for one who holds that life is life.
  const life = (kids) => { a.values.LIFE = 80; const n = farm.weigh(a, [], 1, 1 + kids).much; a.values.LIFE = 0; return n; };
  assert.ok(life(1) > life(0), 'a child on the arm is a second life');
  // The bushes, as they were last winter.
  const m = farm.mind(a);
  const reckon = (cold) => { m.cold = cold; const n = farm.lasts(a, 1); m.cold = null; return n; };
  assert.ok(reckon({ days: 100, gave: 10 }) > reckon({ days: 100, gave: 0 }) * 1.2, 'what the bushes gave counts');
  assert.equal(reckon({ days: 100, gave: 1000 }), 1, 'and may be enough by itself');
  land.grows = 238;
  Object.assign(m, { colder: { days: 100, gave: 900 }, cold: null });
  farm.coldWas(land, m, 100);
  near(m.cold.gave, 10, 'all that was picked, and what still hung there');
  Object.assign(m, { colder: { days: 20, gave: 900 } });
  farm.coldWas(land, m, 100);
  near(m.cold.gave, 10, 'the tail of a winter says nothing');
  m.cold = null;
  // Whoever could go themselves fears less for the bread.
  assert.equal(farm.staysFor(a), 1, 'among others they are bound');
  assert.ok(farm.weigh(a, [], 0, 1, 0.5).much > farm.weigh(a, [], 0, 1, 1).much);
  // Let in: where it all goes.
  const comes = (c, v) => {
    farm.stranger = () => c;
    village.population.stranger = () => c;
    village.population.admits = () => v && { by: a, yes: true, why: 'THERE IS ENOUGH TO SHARE', lasts: 1, alone: 0, ...v };
    village.settlements.data.strangerChance = 1;
    for (const n of village.everyone) heart(n, 1);
    const place = village.settlements.placeOf(a);
    place.crowding.sample();
    const was = [village.everyone.length, s.seed, s.grain];
    village.population.spawn(false, place);
    counted(farm, 'with a stranger in');
    const came = village.everyone.slice(was[0]);
    return { came, seed: s.seed - was[1], grain: s.grain - was[2] };
  };
  farm.book.brought += farm.stores.reduce((n, o) => n + o.grain + o.seed + o.dried, 0) - (farm.book.brought - farm.book.eaten - farm.book.spoilt - farm.book.robbed + farm.book.dried);
  const sack = { grain: 20, seed: 20, dried: 0 };
  const own = comes(kind({ sack: { ...sack }, kids: 1, child: 2, heart: 0.5 }), { offers: [] });
  assert.equal(own.came.length, 2, 'they come with the child');
  const [them, kid] = own.came;
  assert.ok(kid.carer === them && kid.years === 2 && kid.parents[0] === them.data.name && them.years >= 20, 'who is theirs');
  near(them.life.value / them.life.max, 0.5, 'as thin as they stood there', 0.03);
  const mine = farm.storeOf(them);
  assert.deepEqual([mine.grain, mine.seed, own.seed], [20, 20, 0], 'what they carry is theirs');
  assert.match(told(teller, 'arrived'), /They carried 20 measures of food and 20 of seed, and had a heart 50% full\. .* let them stay: .* had a child along: \S+, aged 2\./);
  const gives = comes(kind({ sack: { ...sack } }), { offers: ['seed'] });
  assert.deepEqual([gives.seed, farm.storeOf(gives.came[0]).grain, farm.storeOf(gives.came[0]).seed], [20, 20, 0], 'or the seed goes to whoever let them in');
  const works = comes(kind({ sack: { ...sack } }), { offers: ['work'] });
  assert.ok(works.grain === 20 && s.keepers.includes(works.came[0]), 'or all of it, and they live by that store');
  const out = comes(kind({ sack: { ...sack } }), { offers: ['outside'] });
  const npc = out.came[0];
  for (const o of farm.stores) if (o !== s && o.keepers.includes(npc)) Object.assign(o, { grain: 0, seed: 0 });
  s.grain = 900;
  s.keepers = [a];
  a.asleep = false;
  npc.place(a.x + 5, a.y);
  farm.mind(npc).dread = 1;
  assert.ok(!farm.joinFor(npc, village.clock.elapsed), 'whoever said they would live by no store does not ask to');
  assert.ok(farm.joinFor(npc, village.clock.elapsed + 366 * DAY), 'for a year');
  assert.ok(events.length > 0);
});

claim(4, 'hard times teach the next year\'s work', () => {
  const one = live(6);
  const { village, farm, events, teller } = one;
  village.step(300);
  const [a, b] = grown(village);
  for (const n of village.everyone) plain(n);
  const m = farm.mind(a);
  const reset = (more = {}) => Object.assign(m, { dread: 0.5, hope: 4, craft: 100, lesson: 1, base: 1, bad: 0, low: 1, fear: 0, taught: -Infinity, ...more });
  const learns = (more, hard = true) => { reset(more); farm.taught(a, m, hard); return m.lesson; };
  assert.ok(learns({ low: 0.1 }) > 1.7, 'whoever starved lays by for much more');
  assert.match(told(teller, 'lesson'), /had gone hungry, and would lay by for \S+ days from now on, not (?:ninety|90)\./);
  near(learns({ low: 0.9, fear: 1 }), 1.5, 'whoever feared to learns half as much');
  // The same bad spring, back after three good weeks.
  Object.assign(m, { low: 0.9, fear: 1 });
  farm.day += 20;
  farm.taught(a, m, true);
  near(m.lesson, 1.5, 'one winter teaches once');
  farm.day += 365;
  Object.assign(m, { low: 0.9, fear: 1 });
  farm.taught(a, m, true);
  near(m.lesson, 2.25, 'and another, on top of it');
  assert.ok(learns({ dread: 0.1 }, false) < 0.6 && learns({ dread: 1 }, false) === 1, 'an easy winter makes the undreading careless, and nobody else');
  // What that does: more strips, more to dry, farther for it.
  const s = farm.storeOf(a);
  s.keepers = [a];
  const wants = (lesson) => { reset({ lesson, hope: 2 }); return farm.wants(a, s); };
  assert.ok(wants(2) > wants(1) && wants(1) > wants(0.4), 'they want more strips');
  assert.ok((reset({ lesson: 40 }), farm.dreads(a)) <= 365, 'but nobody lays by for longer than a year');
  const went = [];
  const wild = farm.hooks.wild;
  farm.hooks.wild = (n, far) => { went.push(far ?? 1); return wild(n, far); };
  for (const o of farm.stores) Object.assign(o, { grain: 0, seed: 0, dried: 0 });
  for (const f of village.foodSpots) village.setFood(f, true);
  heart(a, 1);
  farm.hooks.hungry = () => false;
  reset({ lesson: 2 });
  assert.equal(farm.workFor(a)?.field.task, 'drying');
  assert.ok(went.includes(2), 'and they go farther for it');
  farm.hooks.wild = wild;
  // Together.
  s.keepers = [a, b];
  Object.assign(farm.mind(b), { dread: 0, lesson: 1 });
  reset({ dread: 0.8 });
  const [own, both, careless] = [farm.dreads(a), farm.plans(a, s), farm.plans(b, s)];
  assert.ok(both < own * 0.9 && careless > 1, 'with somebody careless at the table the frightened lay by less, and the careless more');
  assert.ok(events.length > 0);
});

claim(5, 'whoever leaves a store has a claim to the ground they worked', () => {
  const parts = (values, hate, theirs = 12, others = 2) => {
    const one = live(6);
    const { village, farm, land, events, teller } = one;
    village.step(120);
    const [a, c] = grown(village);
    for (const n of village.everyone) { plain(n); n.memories.forget(a); n.memories.forget(c); }
    stores(farm);
    for (const x of farm.stores) x.keepers = [];
    const s = farm.start(a, [a, c]);
    s.grain = 90;
    Object.assign(a, { values: { ...VALUES, ...values } });
    farm.mind(a).dread = 0;
    farm.mind(c).dread = 0;
    heart(c, 1);
    if (hate) a.memories.add(c, 'stoleFromMe', hate, village.clock.elapsed);
    const [p, q] = land.strips;
    for (const x of [p, q]) Object.assign(x, { state: 'ripe', seed: 30, grown: 1000, plants: 1, weeds: 0, reaped: 0, got: 0, gone: 0, by: s, broken: true, rested: 1, soil: 1, done: 0 });
    p.hands = new Map([[c, theirs], [a, others]]);
    q.hands = new Map([[a, 12]]);
    farm.reap(a, p, s, 6.5);
    const had = farm.stores.reduce((n, x) => n + x.grain + x.seed + x.dried, 0);
    farm.part(c, a, s, true);
    near(farm.stores.reduce((n, x) => n + x.grain + x.seed + x.dried, 0), had, 'nothing is lost');
    return { ...one, a, c, s, p, q, e: last(events, 'parted'), text: told(teller, 'parted') };
  };
  const given = parts({ SHARING: 60 }, 0);
  assert.ok(given.p.by === given.farm.storeOf(given.c) && given.p.by !== given.s && given.q.by === given.s, 'the strip they worked goes with them, and no other');
  assert.match(given.text, /kept the strip \S+ had worked, with a crop on it\.$/);
  given.farm.reap(given.c, given.p, given.p.by, 6.5);
  const h = last(given.events, 'harvest');
  assert.deepEqual([h.detail.sown, h.detail.got], [15, 90], 'and what is left to reap on it is theirs, and only that');
  given.farm.reap(given.a, given.q, given.s, 13);
  const g = last(given.events, 'harvest');
  assert.deepEqual([g.detail.sown, g.detail.got], [45, 270], 'what was in already stays on the account of the store that had it');
  const strict = parts({ SHARING: -60 }, 0);
  assert.ok(strict.e.detail.how !== 'GIVEN' && strict.p.by !== strict.s, 'one who holds that everybody keeps their own gives no bread, but lets them have their own ground');
  const hated = parts({ SHARING: 0 }, -8);
  assert.ok(hated.p.by === hated.s && hated.c.memories.has(hated.a, ['keptMyGround']), 'a grudge refuses it, and that is remembered');
  assert.match(hated.text, /would not let them have the strip/);
  // No bread, but their ground: the children stay with the store that feeds them.
  {
    const { village, farm, a, c } = strict;
    const kid = village.everyone.find((n) => n.years < 12);
    kid.carer = c;
    const s = farm.start(a, [a, c, kid]);
    s.grain = 90;
    kid.data.x = s.x; kid.data.y = s.y;
    c.values = { ...VALUES, SHARING: 90, LOYALTY: 90 };
    const strip = farm.lands[0].strips[2];
    Object.assign(strip, { state: 'sown', seed: 30, by: s, broken: true, hands: new Map([[c, 12]]) });
    for (const o of farm.stores) if (o !== s) o.keepers = o.keepers.filter((k) => k !== c && k !== kid);
    farm.part(c, a, s, true);
    assert.ok(strip.by !== s && strip.by.keepers.includes(c), 'given the ground');
    assert.equal(farm.stores.filter((o) => o.keepers.includes(kid)).length, 1, 'nobody keeps two stores');
  }
  const lent = parts({ SHARING: 60 }, 0, 2, 12);
  assert.ok(lent.p.by === lent.s && lent.e.detail.ground === 0, 'who hardly worked it has no claim');
});

claim(6, 'a cold land has its own calendar', () => {
  const { village, farm, land } = live(6);
  const spot = village.foodSpots.find((f) => f.texture === 'berry_bush');
  const at = (temperature) => {
    land.sky.climate.temperature = temperature;
    land.grows = farm.growingDays((d) => land.sky.usual(d));
    return (day) => Math.round(365 * farm.dateOver(spot, (day + 0.5) / 365) * 10) / 10;
  };
  const mild = at(10);
  for (const d of [0, 60, 120, 203, 260, 330]) near(mild(d), d + 0.5, 'a mild land keeps the dates as written', 1);
  const cold = at(2);
  assert.ok(cold(110) < 90 && cold(275) > 300, 'in a cold one spring comes later and autumn sooner');
  near(cold(202), 202.5, 'with midsummer where it was', 1);
  assert.ok(cold(0) < 20 && cold(20) < 30, 'and the depth of winter too');
  let was = cold(21);
  for (let d = 22; d < 365; d += 1) {
    const now = cold(d) < 20 ? cold(d) + 365 : cold(d); // (the last days of December there are like January)
    assert.ok(now > was, `the year runs forward (${d}: ${was}, ${now})`);
    was = now;
  }
  const hot = at(28);
  for (let d = 0; d < 365; d += 5) assert.ok(hot(d) > 80 && hot(d) < 325, 'and where it is never cold nothing sleeps');
  // On the bushes themselves: the same date, two lands.
  const { growth } = village;
  while (new Date(village.clock.now).getUTCMonth() !== 3) village.step(720);
  at(10);
  const mildly = growth.factors(spot).season;
  at(1);
  assert.ok(growth.factors(spot).season < mildly * 0.95, 'in April a cold land\'s bushes are behind');
});

claim(7, 'whoever has strayed knows the way home to their own store', () => {
  const back = (theirs) => {
    const { village, farm } = live(6);
    while (village.clock.hour !== 10) village.step(10);
    const [a, b] = grown(village);
    plain(a);
    const s = farm.storeOf(a);
    stores(farm);
    Object.assign(s, { seed: 200, keepers: [theirs ? a : b], x: a.data.x + 20, y: a.data.y });
    plain(b);
    Object.assign(farm.mind(a), { hope: 6, dread: 0.1 });
    a.place(a.data.x + 2000, a.data.y);
    const { eaten } = farm.book;
    for (const f of village.foodSpots) village.setFood(f, false);
    heart(a, 0.06);
    assert.equal(farm.larder(a) === s, theirs, `it has its own store in mind from there, and no other (${theirs})`);
    for (let i = 0; i < 60; i += 1) {
      for (const f of village.foodSpots) village.setFood(f, false);
      while (a.pouch.takeFood());
      for (const n of village.everyone) heart(n, n === a ? 0.06 : 1);
      if (farm.book.eaten > eaten) return true; // (eaten, not stolen)
      village.step(1);
    }
    return false;
  };
  assert.ok(back(true), 'starving two thousand pixels off, they go home to their seed');
  assert.ok(!back(false), "but not to somebody else's");
});

console.log('check-life-door: all good');
}
