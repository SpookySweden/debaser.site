/**
 * THE LIFTED MINDS (app/lib/life: `core/`, `village.ts`, `tell.ts`; LIFE-LAYER.md card 5). The claims:
 *   1. nine of the game's own ten check scripts pass on the lifted code (`scripts/life-checks/`; the tenth tests the game's
 *      figure drawing, which stayed there);
 *   2. the steady sums (powers, logs, waves) agree with the built-in ones to 12 digits, and no rule uses the built-in ones;
 *   3. pure: no clock, no Math.random, no page, no network, no time zone anywhere in the code;
 *   4. the same seed is the same village, word for word and event for event, also when two villages take turns in one
 *      program and when the days are cut into odd pieces; another seed is another village;
 *   5. a village lives: everyone eats, nobody dies in the first ten days, every goal has its reason, and a hungry neighbour is
 *      brought food unasked;
 *   6. the telling only says what the minds recorded: every moment of every kind has its event or note, of that minute and those
 *      people; a theft's desperation is the thief's own; the ordinary day is that person's goals; a hatred names its worst
 *      grievance first; and the dead are forgotten (nobody stays in a band with them);
 *   7. ages go by the calendar: a child is carried 274 days, by nobody over 45, and the next is at least 18 months off, however
 *      it is made; founders are parents of 30 to 44 with small children; no two people ever share a name, the dead included;
 *   8. what a mind can do comes with age: a baby is carried and does nothing, a small child holds nothing against anybody nor
 *      they against it, and when whoever has it dies somebody takes it in, or nobody does and it dies, and the year says why;
 *   9. some stay bound to their dead: they go where they lived, leave them food, count them in and turn a suitor down, and it
 *      fades, or for the deepest doesn't; others don't;
 *  10. a hatred gives a reason: a real memory, often the worst but from some people the smallest, by who they are; the year
 *      prints both, and gossip passes on the one they give;
 *  11. nothing outside app/lib/life imports the village, the telling, the core or its data: no page can have grown;
 *  12. the game's borrowed cast is not in the folder.
 * `--plants` breaks the compiled code one way at a time and proves each break is caught (`--plants name,name`: only those).
 *
 *   npx tsc app/lib/life/tell.ts app/lib/life/core/sim/DreamReader.ts app/lib/life/core/sim/dreamMath.ts app/lib/life/core/sim/inkMath.ts app/lib/life/core/sim/legends.ts app/lib/life/core/sim/tierMath.ts app/lib/life/core/sim/Tutorial.ts app/lib/life/core/viewer/compare.ts --outDir Temp/life-core-out --rootDir app/lib/life --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule --strict --types node
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const BUILT = path.join(__dirname, 'life-core-out');
const GAME_CHECKS = ['life', 'minds', 'ink', 'generation', 'tiers', 'legends', 'viewer', 'dreams', 'tutorial'];

/** name: [compiled file, from, to] */
const PLANTS = {
  'game-check': ['core/sim/tierMath.js', 'return k / (', 'return k * ('],
  'steady-sine': ['core/sim/steady.js', '(2 * i * (2 * i + 1))', '(2 * i * (2 * i + 2))'],
  'built-in-power': ['core/sim/Crowding.js', '(0, steady_1.pow)(', 'Math.pow('],
  'clock-read': ['village.js', 'this.worldTime += ', 'Date.now(); this.worldTime += '],
  'unseeded-roll': ['core/sim/Rng.js', 'return (t >>> 0) / 4294967296;', 'return Math.random();'],
  'shared-dice': ['village.js', '(0, worldRandom_1.setWorldRandomState)(this.rolls);', ''],
  'no-share': ['core/sim/Brain.js', "!off('share')", "false && !off('share')"],
  'heart-too-big': ['village.js', 'const HEART = 26;', 'const HEART = 90;'],
  'reason-lost': ['core/sim/MindLog.js', '{ id: this.next++, ...e }', "{ id: this.next++, ...e, reason: '' }"],
  'mildest-first': ['core/sim/reasons.js', 'weight(a) - weight(b)', 'weight(b) - weight(a)'],
  'short-pregnancy': ['data/population.json', '"pregnancyMs": 23673600000', '"pregnancyMs": 5184000000'],
  'fast-childhood': ['core/sim/Population.js', 'const curve = this.data.age.childSpeed;', 'const curve = [[0, 4], [18, 1]];'],
  'old-carrier': ['core/sim/ages.js', 'OLDEST_CARRIER = 45', 'OLDEST_CARRIER = 60'],
  'no-gap': ['core/sim/Population.js', 'p.lastBirth = this.clock.now;', ''],
  'catching-up-anyone': ['core/sim/Population.js', 'o !== n && this.mayBear(n, o)', 'o !== n'],
  'grown-founders': ['data/population.json', '"children": [0, 14]', '"children": [18, 30]'],
  'same-name': ['core/sim/Population.js', '!this.counts.has(n) && ', ''],
  'baby-thinks': ['core/sim/ages.js', 'choose: 5', 'choose: 0'],
  'toddler-strays': ['core/world/Npc.js', 'const BESIDE = 16;', 'const BESIDE = 400;'],
  'baby-left-behind': ['core/sim/Raising.js', 'child.place(by.x, by.y);', ';'],
  'baby-forages': ['village.js', 'n.fedByHand = (0, ages_1.isSmall)(npc);', ''],
  'child-resents': ['core/world/Npc.js', '(0, ages_1.holds)(this, value,', '(0, ages_1.holds)(this, Math.abs(value),'],
  'hates-a-toddler': ['core/sim/Social.js', "(0, ages_1.can)(about, 'answer')", 'true'],
  'asks-a-baby': ['core/sim/Social.js', "(0, ages_1.can)(o, 'answer') && o.pouch", 'o.pouch'],
  'unfed': ['core/sim/Brain.js', "!off('feed')", 'false'],
  'nobody-takes-it': ['core/sim/Raising.js', 'const WILLING = 0.35;', 'const WILLING = 9;'],
  'anybody-takes-it': ['core/sim/Raising.js', 'const WILLING = 0.35;', 'const WILLING = -9;'],
  'nobody-bound': ['core/sim/Mourning.js', 'const BOUND_FROM = 0.45;', 'const BOUND_FROM = 2;'],
  'all-bound': ['core/sim/Mourning.js', 'const BOUND_FROM = 0.45;', 'const BOUND_FROM = -1;'],
  'never-fades': ['core/sim/Mourning.js', 'd.hold -= (d.fades * days) / (1 + this.alone(npc));', ''],
  'all-fade': ['core/sim/Mourning.js', 'Math.max(0, FOR_EVER - strong)', '(1.2 - strong)'],
  'no-visit': ['core/sim/Brain.js', "off('mourn') ? null", 'true ? null'],
  'nothing-kept': ['core/sim/Mourning.js', '1 - d.hold;', '9;'],
  'not-counted': ['core/sim/Mourning.js', 'd.hold >= COUNTS', 'false'],
  'faithless': ['core/sim/Social.js', '&& !this.turnedDown(a, b)', ''],
  'always-the-worst': ['core/sim/reasons.js', 'petty >= ', 'petty >= 9 + '],
  'always-the-smallest': ['core/sim/reasons.js', 'petty >= ', 'petty >= -9 + '],
  'one-reason-told': ['tell.js', ' What weighed most was that ${weighed}.', ''],
  'gossip-tells-the-worst': ['core/sim/Social.js', 'worth < 0 && about', 'false && about'],
  'dropped-at-five': ['core/sim/Raising.js', "can)(child, 'fend')", "can)(child, 'choose')"],
  'band-with-the-dead': ['village.js', 'this.hardTimes.forget(npc);', ''],
  'made-up-moment': ['tell.js', "this.plates.push({ day, to, by: who, fed: false });", "this.plates.push({ day, to, by: who, fed: false }); this.add('refused', to, who, 'made up');"],
  'made-up-day': ['tell.js', 'goal: e.goal, reason: e.reason', "goal: 'repay', reason: 'NOBODY GAVE ME BERRIES'"],
  'made-up-need': ['tell.js', '${need}% desperate', '${need + 1}% desperate'],
  'borrowed-name': ['village.js', "'TOVA'", "'SONIC'"],
};
if (process.argv.includes('--plants')) {
  const only = process.argv[process.argv.indexOf('--plants') + 1]?.split(','); // (only these: --plants name,name)
  const left = Object.entries(PLANTS).filter(([name]) => !only || only.includes(name));
  let bad = 0;
  const next = () => {
    const one = left.shift();
    if (!one) return;
    const [name, [file, from, to]] = one;
    const dir = path.join(__dirname, `life-core-plant-${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    const code = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n');
    const planted = code.replace(from, () => to);
    fs.writeFileSync(path.join(dir, file), planted);
    let said = '';
    const run = spawn(process.execPath, [__filename], { env: { ...process.env, LIFE_CORE_OUT: dir }, stdio: ['ignore', 'ignore', 'pipe'] });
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
const OUT = path.resolve(process.env.LIFE_CORE_OUT || BUILT);
const files = (dir, ext) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name), ext) : e.name.endsWith(ext) ? [path.join(dir, e.name)] : []));
const bare = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const compiled = files(OUT, '.js');

// 1. The game's own checks.
for (const name of GAME_CHECKS) {
  const run = spawnSync(process.execPath, [path.join(ROOT, 'scripts/life-checks', `${name}.cjs`)], { cwd: ROOT, env: { ...process.env, LIFE_CORE_OUT: OUT }, encoding: 'utf8' });
  assert.equal(run.status, 0, `the game's check "${name}" fails: ${(run.stdout + run.stderr).slice(-400)}`);
}
console.log(`the game's checks: ${GAME_CHECKS.length} pass`);

// 2. The steady sums.
{
  const S = require(path.join(OUT, 'core/sim/steady.js'));
  const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)), `${what}: ${a}, not ${b}`);
  for (let i = -400; i <= 400; i += 1) {
    const x = i / 13;
    near(S.sin(x), Math.sin(x), `sin ${x}`);
    near(S.cos(x), Math.cos(x), `cos ${x}`);
    near(S.exp(x), Math.exp(x), `exp ${x}`);
    if (i > 0) near(S.log(x), Math.log(x), `log ${x}`);
    if (i > 0) near(S.pow(x, 0.37), x ** 0.37, `pow ${x}`);
    near(S.pow(0.5, x), 0.5 ** x, `half to ${x}`);
    near(S.hypot(x, 3), Math.hypot(x, 3), `hypot ${x}`);
  }
  assert.equal(S.pow(0, 0), 1);
  assert.equal(S.log(0), -Infinity);
}

// 2 and 3. What the code may not call.
for (const f of compiled) {
  const code = bare(fs.readFileSync(f, 'utf8'));
  const what = path.relative(OUT, f);
  const curved = /Math\.(sin|cos|tan|exp|log|pow|hypot|atan2?|cbrt|log2|log10)\b|[\w)\]]\s*\*\*\s*[\w(]/.exec(code);
  assert.equal(curved, null, `${what} uses a built-in curve: ${curved?.[0]}`);
  const impure = /Math\.random|Date\.now|new Date\(\)|performance\.|\bwindow\.|\bdocument\.|\bnavigator\.|localStorage|\bfetch\(|setTimeout|setInterval|require\("node:|process\.|getTimezoneOffset|\.get(Hours|Minutes|Day|Date|Month|FullYear)\(|new Date\([^()]*,|\.toLocale|localeCompare|Intl\./.exec(code);
  assert.equal(impure, null, `${what} is not pure: ${impure?.[0]}`);
}
console.log(`steady sums right to 12 digits; ${compiled.length} files pure`);

const DAY = 86_400_000;
const YEAR = 365 * DAY;

// 4. The same seed, the same village.
const { Village, NAMES } = require(path.join(OUT, 'village.js'));
const { Teller } = require(path.join(OUT, 'tell.js'));
const live = (seed) => {
  const village = new Village(seed);
  const teller = new Teller(village);
  const events = [];
  village.brain.log.on((e) => events.push(JSON.stringify({ day: village.clock.day, time: village.clock.timeText(), ...e })));
  return { village, teller, events };
};
const DAYS = 12;
const one = live(11);
const two = live(11);
const other = live(7);
for (let d = 0; d < DAYS; d += 1) {
  one.village.step(1440);
  // (The same day in odd pieces, with another village living its own day in between.)
  two.village.step(700);
  other.village.step(1440);
  two.village.step(740);
}
assert.equal(two.events.length, one.events.length, 'as many events');
assert.deepEqual(two.events, one.events, 'the same seed gives the same events, whoever else lives in between');
assert.equal(two.teller.text(), one.teller.text(), 'and the same telling');
assert.notDeepEqual(other.events.slice(0, 50), one.events.slice(0, 50), 'another seed is another village');
assert.notEqual(other.teller.text(), one.teller.text());
console.log(`village 11 twice, ${DAYS} days: ${one.events.length} events alike; village 7 is another place`);

// (7 to 10 come before 5 and 6, so that a break in them is caught by its own claim, not by who happened to live.)

// 7. Ages by the calendar.
const aged = (village, npc, years) => {
  npc.birth = Math.round(village.clock.now - years * YEAR);
  village.population.countYears();
};
// Two grown people of no kin, both 30, who have had no child: a couple.
const couple = (village) => {
  const [a, b] = village.everyone.filter((n) => n.years >= 18);
  for (const n of village.everyone) if (n.partner === a || n.partner === b) n.partner = null;
  for (const n of [a, b]) {
    Object.assign(n, { parents: [], lastBirth: null, pregnant: null });
    aged(village, n, 30);
  }
  [a.partner, b.partner] = [b, a];
  return [a, b];
};
{
  let small = 0;
  for (let seed = 1; seed <= 20; seed += 1) {
    const { everyone, clock } = new Village(seed);
    for (const c of everyone.filter((n) => n.parents.length)) {
      const parents = everyone.filter((n) => c.parents.includes(n.data.name));
      for (const p of parents) {
        assert.ok(p.years >= 30 && p.years <= 44, `village ${seed}: founder ${p.data.name}, a parent, is ${p.years}`);
        assert.ok(c.birth - p.birth >= 18 * YEAR, `village ${seed}: ${p.data.name} was a grown-up when ${c.data.name} was born`);
      }
      assert.ok(c.birth <= clock.now, `village ${seed}: ${c.data.name} is born`);
      if (c.years < 5) small += 1;
      for (const o of everyone) if (o !== c && o.parents[0] === c.parents[0]) assert.ok(Math.abs(o.birth - c.birth) >= 2 * YEAR, `village ${seed}: ${c.data.name} and ${o.data.name} came at least two years apart`);
    }
  }
  assert.ok(small >= 8, `some founders have small children (${small} in twenty villages)`);

  const { village, events } = live(3);
  const { population: people } = village;
  const [a, b] = couple(village);
  for (const n of [a, b]) n.life.change(n.life.max);
  // Who can have a child, and who carries it.
  assert.ok(people.mayBear(a, b));
  aged(village, a, 50);
  assert.ok(people.mayBear(a, b), 'one of 50 may have a child with one of 30');
  aged(village, b, 45.9);
  assert.ok(!people.mayBear(a, b), 'nobody would still be 45 when it came');
  assert.ok(people.devChild(a, b) === null, 'not even by a wish');
  assert.equal(people.bornCatchingUp([a, b]), false, 'nor by catching up');
  aged(village, b, 30);
  // (The crowding is set aside, so that the couple decides the first time it's asked.)
  const place = village.settlements.placeOf(a);
  Object.assign(place.crowding, { birthChance: () => 1, canRaise: () => true, pressure: () => [] });
  for (let i = 0; i < 40 && !b.pregnant; i += 1) {
    for (const n of [a, b]) n.life.change(n.life.max);
    a.place(b.x, b.y);
    people.generation(place);
  }
  assert.ok(b.pregnant && !a.pregnant, 'the one of 30 carries it, not the one of 50');
  assert.equal(Math.round((b.pregnant.due - b.pregnant.conceived) / DAY), 274, 'for 274 days');
  const name = b.pregnant.child.name;
  // (Its last day, without living all of them.)
  b.pregnant.due = village.clock.now + DAY;
  for (let i = 0; i < 30; i += 1) {
    for (const n of [a, b]) n.life.change(n.life.max);
    village.step(60);
  }
  const child = village.everyone.find((n) => n.data.name === name);
  assert.ok(child, 'the child comes when it is due');
  assert.ok(b.pregnant === null);
  aged(village, a, 30);
  assert.ok(!people.mayBear(a, b), 'no other child at once');
  assert.ok(people.devChild(a, b) === null, 'not even by a wish');
  assert.equal(people.bornCatchingUp([a, b]), false, 'nor by catching up');
  const had = b.lastBirth;
  for (const [months, may] of [[17, false], [18.1, true]]) {
    for (const n of [a, b]) n.lastBirth = Math.round(village.clock.now - (months / 12) * YEAR);
    assert.equal(people.mayBear(a, b), may, `${months} months after a birth`);
  }
  for (const n of [a, b]) n.lastBirth = had;
  // A day a day.
  const born = child.birth;
  village.step(1440);
  assert.equal(child.birth, born, 'a child ages a day a day');

  // No two names alike, whoever lives or died.
  const names = new Set(village.everyone.map((n) => n.data.name));
  assert.equal(names.size, village.everyone.length);
  for (let i = 0; i < 40; i += 1) {
    for (const n of [a, b]) Object.assign(n, { lastBirth: null, pregnant: null });
    const c = people.devChild(a, b);
    assert.ok(c && !names.has(c.data.name) && !/\d/.test(c.data.name), `child ${i + 1} has a name of its own: ${c?.data.name}`);
    names.add(c.data.name);
    village.removeNpc(c, false, 'other');
  }
  assert.ok(events.length > 0);
  console.log(`ages: carried 274 days, by nobody over 45, 18 months apart; ${small} small children among twenty villages' founders; 40 children, 40 names`);
}

// 8. Babies are babies.
{
  // (Whole people are compared with ===, never by assert.equal: it would print everything they are tied to.)
  const { village, teller, events } = live(3);
  village.step(180);
  const [a, b] = couple(village);
  const baby = village.population.devChild(a, b);
  const toddler = village.population.devChild(...couple(village));
  aged(village, toddler, 2);
  assert.ok(baby.carer === a);
  const others = village.everyone.filter((n) => n.years >= 18 && n !== a);
  const ids = [baby.id, toddler.id];
  let asleep = 0;
  for (let i = 0; i < 6 * 24 * 3; i += 1) {
    // (Well fed people with food on them, so that nobody dies and there's something to ask for.)
    for (const n of village.everyone) if (n.years >= 5) n.life.change(Math.round(n.life.max * (i % 2 ? 0.45 : 0.95)) - n.life.value);
    baby.pouch.add('berries');
    village.step(10);
    assert.deepEqual([baby.x, baby.y], [a.x, a.y], 'a baby is wherever its carer is');
    if (!toddler.asleep && !a.asleep) assert.ok(Math.hypot(toddler.x - toddler.carer.x, toddler.y - toddler.carer.y) <= 64, 'a small child is near whoever raises it');
    asleep += toddler.asleep ? 1 : 0;
    for (const c of [baby, toddler]) {
      assert.ok(village.everyone.includes(c), `${c.data.name} is kept alive by whoever has it`);
      assert.equal(village.needs.get(c).foodSpot, null, `${c.data.name} doesn't forage`);
    }
  }
  assert.ok(asleep > 0, 'a small child sleeps at night');
  const all = events.map((e) => JSON.parse(e));
  const did = all.filter((e) => ids.includes(e.actor) && !['born', 'memory', 'starving'].includes(e.type));
  assert.deepEqual(did.slice(0, 3), [], 'a small child sets out to do nothing and does nothing to anybody');
  assert.deepEqual(all.filter((e) => ids.includes(e.target) && ['refused-food', 'insult'].includes(e.type)).slice(0, 3), [], 'and nobody asks it for anything');
  const now = village.clock.elapsed;
  for (const c of [baby, toddler]) {
    c.memories.add(b, 'refusedMe', -5, now);
    assert.ok(village.everyone.every((o) => c.memories.reasons(o, now).every((r) => r.n > 0)), 'it holds nothing against anybody');
    for (const o of others) {
      for (let i = 0; i < 30; i += 1) village.social.remember(o, c, 'chats', -0.4);
      assert.ok(o.memories.reasons(c, now).every((r) => r.n > 0), 'and nobody anything against it');
    }
  }
  assert.ok(a.memories.has(baby, ['child']), 'though it is remembered from its first day');
  // Fed by hand, by whoever has it.
  baby.pouch.takeFood();
  baby.pouch.takeFood();
  let fed = false;
  for (let i = 0; i < 60 && !fed; i += 1) {
    a.life.change(a.life.max);
    if (!a.pouch.hasFood) a.pouch.add('berries');
    baby.life.change(Math.round(baby.life.max * 0.4) - baby.life.value);
    village.step(10);
    fed = events.slice(all.length).map((e) => JSON.parse(e)).some((e) => e.type === 'goal-added' && e.goal === 'feed' && e.actor === a.id && ids.includes(e.target));
  }
  assert.ok(fed, 'its carer sets out to feed it when it is hungry');
  // Whoever raised it still feeds it when it's seven, kin or not.
  const kin = toddler.parents;
  toddler.parents = [];
  aged(village, toddler, 7);
  village.step(1);
  assert.ok(village.population.youngOf(toddler.carer ?? a).includes(toddler), 'nobody drops a child at five');
  toddler.parents = kin;
  // Older ones, bit by bit.
  const { can } = require(path.join(OUT, 'core/sim/ages.js'));
  const steps = { 0: '', 3: 'walk talk', 8: 'walk talk choose resent steal forage', 14: 'walk talk choose resent steal forage band leave', 20: 'walk talk choose resent steal forage band leave love' };
  for (const [years, may] of Object.entries(steps)) assert.equal(['walk', 'talk', 'choose', 'resent', 'steal', 'forage', 'band', 'leave', 'love'].filter((w) => can({ years: Number(years) }, w)).join(' '), may, `at ${years}`);

  // Its carer dies: the other parent has it; then somebody who is no kin, if they have it in them.
  const told = () => teller.moments.filter((m) => m.kind === 'taken-in').map((m) => m.text).pop() ?? '';
  village.population.starved(a);
  assert.ok(baby.carer === b, 'its other parent has it');
  assert.match(told(), /was left to raise \S+ \((not yet one|aged 2)\) alone\.$/);
  village.removeNpc(toddler, false, 'other');
  for (const n of village.everyone) if (n !== b && n.years >= 5) {
    n.parents = [];
    n.life.change(n.life.max);
    n.memories.forget(b);
    n.values = { LIFE: -80, SHARING: -80, LOYALTY: 0, STRENGTH: 0 };
  }
  const kind = village.everyone.find((n) => n.years >= 18 && n !== b);
  kind.values = { LIFE: 90, SHARING: 60, LOYALTY: 0, STRENGTH: 0 };
  for (const o of village.everyone) o.memories.forget(baby);
  village.population.starved(b);
  assert.ok(baby.carer === kind, 'the one who holds life dear takes it');
  assert.match(told(), /holds that no life should be let go\.$/);
  // Nobody has it in them: it is left, and the year says what held them back.
  kind.values = { LIFE: -80, SHARING: -80, LOYALTY: 0, STRENGTH: 0 };
  for (const o of village.everyone) o.memories.forget(baby);
  village.population.starved(kind);
  assert.ok(baby.carer === null, 'nobody takes it');
  assert.match(told(), /^With \S+ gone, nobody took \S+ \((not yet one|aged 2)\) in: \S+.*(nothing to|one more mouth|starving)/i);
  for (let i = 0; i < 24 * 4 && village.everyone.includes(baby); i += 1) {
    for (const o of village.everyone) o.memories.forget(baby);
    for (const o of village.everyone) if (o.pouch.hasFood) while (o.pouch.takeFood());
    village.step(60);
  }
  assert.ok(!village.everyone.includes(baby), 'and it dies');
  console.log('babies: carried, fed by hand, blameless; taken in by whoever has it in them, or left');
}

// 9. The dead stay, for some.
{
  const { village, teller, events } = live(5);
  village.step(600);
  const [a, dead] = couple(village);
  const grown = village.everyone.filter((n) => n.years >= 18 && n !== a && n !== dead);
  const [friend, suitor] = grown;
  const now = village.clock.elapsed;
  for (const n of [a, friend, suitor]) n.memories.forget(dead);
  for (const kind of ['fedMe', 'fedMe', 'bandMate', 'deepTalk']) a.memories.add(dead, kind, 3, now);
  a.values = { LIFE: 50, SHARING: 0, LOYALTY: 90, STRENGTH: 0 };
  friend.memories.add(dead, 'fedMe', 3, now);
  friend.memories.add(dead, 'deepTalk', 3, now);
  friend.values = { LIFE: 50, SHARING: 0, LOYALTY: 10, STRENGTH: 0 };
  village.population.starved(dead);
  assert.deepEqual(a.dead.map((d) => d.name), [dead.data.name], 'the loyal one stays bound to a dead partner');
  assert.equal(friend.dead.length, 0, 'a friend who liked them well enough does not');
  assert.ok(a.partner === null, 'the clean-up is as it was: a band or a love with the dead is over');
  const deepest = a.dead[0];
  assert.ok(deepest.hold > 0.8 && deepest.fades === 0, `so deep it never fades (${deepest.hold})`);
  // Counted in, and faithful.
  const [asker, giver] = [a, friend];
  if (!giver.pouch.hasFood) giver.pouch.add('berries');
  village.social.askFor(asker, giver, 0);
  const all = () => events.map((e) => JSON.parse(e));
  assert.ok(all().some((e) => e.type === 'counted-in' && e.actor === a.id && e.detail.dead === dead.data.name), 'it asks for food for them too');
  assert.ok(teller.moments.some((m) => m.kind === 'dead' && / too\. .* said no\.$/.test(m.text)));
  Object.assign(suitor, { partner: null, parents: [], dead: [] });
  aged(village, suitor, 30);
  const court = (n) => {
    for (const [x, y] of [[n, suitor], [suitor, n]]) {
      x.memories.forget(y);
      for (const kind of ['fedMe', 'repaidMe', 'deepTalk']) x.memories.add(y, kind, 4, village.clock.elapsed);
    }
    village.social.meet(n, suitor);
  };
  court(a);
  assert.ok(a.partner === null, 'it turns a living suitor down');
  assert.ok(suitor.memories.has(a, ['turnedDown']), 'who remembers it');
  assert.ok(teller.moments.some((m) => m.kind === 'suitor' && m.who.toUpperCase() === a.data.name && m.text.includes('was still with them')));
  // It goes where they lived, and leaves them food.
  const visits = () => all().filter((e) => e.type === 'visited-dead' && e.actor === a.id);
  for (let i = 0; i < 6 * 24 * 5 && !visits().some((e) => e.detail.item); i += 1) {
    for (const n of village.everyone) n.life.change(n.life.max - n.life.value);
    village.step(10);
  }
  assert.ok(visits().length, 'it goes where they lived');
  const kept = visits().find((e) => e.detail.item);
  assert.ok(kept, 'and leaves them a share');
  assert.ok(all().some((e) => e.type === 'goal-added' && e.goal === 'mourn' && e.actor === a.id && e.reason === `STILL WITH ${dead.data.name}, WHO IS DEAD`));
  assert.ok(teller.moments.some((m) => m.kind === 'dead' && /to where \S+ had lived, and left (it|them) there for/.test(m.text)));
  // A weaker bond fades, and then it's free to love; the deepest hasn't moved.
  const before = deepest.hold;
  deepest.fades = 0;
  const weaker = { ...deepest, id: 'px', name: 'NOBODY', hold: 0.5, fades: 0.05 };
  a.dead.push(weaker);
  for (let d = 0; d < 7; d += 1) {
    for (const n of village.everyone) n.life.change(n.life.max - n.life.value);
    village.step(1440);
  }
  assert.deepEqual([a.dead.length, a.dead[0]?.hold], [1, before], 'one bond has faded, the other never does');
  assert.ok(all().some((e) => e.type === 'let-go' && e.actor === a.id && e.target === 'px'));
  a.dead = [];
  court(a);
  assert.ok(a.partner === suitor, 'free of the dead, it loves the living');
  console.log(`the dead: one of two stays bound; ${visits().length} visits, a share kept, a suitor turned down, a bond that fades and one that doesn't`);
}

// 10. The reason they give.
{
  const { pettiness, given } = require(path.join(OUT, 'core/sim/reasons.js'));
  const calm = { LIFE: 0, SHARING: 0, LOYALTY: 0, STRENGTH: 0 };
  assert.ok(pettiness({ ...calm, STRENGTH: 60 }, 0.6, 0.5) > pettiness({ ...calm, STRENGTH: -60 }, 0.6, 0.5), 'the proud are pettier');
  assert.ok(pettiness({ ...calm, LOYALTY: 60 }, 0.6, 0.5) < pettiness({ ...calm, LOYALTY: -60 }, 0.6, 0.5), 'the loyal less');
  assert.ok(pettiness(calm, 0.9, 0.5) < pettiness(calm, 0.2, 0.5) && pettiness(calm, 0.6, 0.9) < pettiness(calm, 0.6, 0.1), 'and the sure and the content');
  assert.equal(given([], (n) => n, 1), null);
  assert.deepEqual(given([-1, 5, -6, -3], (n) => n, 1), { said: -1, weighed: -6 });
  // In a village: one who gives a petty reason, one who doesn't, the same wrongs done to both.
  const { village, teller, events } = live(9);
  village.step(600);
  const [proud, plain, thief, ear] = village.everyone.filter((n) => n.years >= 18);
  proud.values = { ...calm, STRENGTH: 100, LOYALTY: -100 };
  plain.values = { ...calm, STRENGTH: -100, LOYALTY: 100 };
  const said = {};
  for (const n of [proud, plain]) {
    n.memories.forget(thief);
    village.social.remember(n, thief, 'ateInFront', -2);
    village.social.remember(n, thief, 'stoleFromMe', -6, { item: 'BERRIES' });
    const e = events.map((x) => JSON.parse(x)).filter((x) => x.type === 'hates' && x.actor === n.id && x.target === thief.id).pop();
    said[n.id] = e?.detail;
    const told = teller.moments.filter((m) => m.kind === 'hate').pop()?.text ?? '';
    assert.match(told, /Asked why, \S+ says that /);
    assert.ok(n.memories.has(thief, [e.detail.said]) && n.memories.has(thief, [e.detail.weighed]), 'both are real memories of theirs');
    if (n === proud) assert.match(told, /says that \S+ had eaten in front of .*\. What weighed most was that \S+ had stolen food/, told);
    else assert.match(told, /says that \S+ had stolen food from \S+, and that is what weighed most\./, told);
  }
  assert.deepEqual(said[proud.id], { said: 'ateInFront', weighed: 'stoleFromMe' });
  assert.deepEqual(said[plain.id], { said: 'stoleFromMe', weighed: 'stoleFromMe' });
  // Gossip passes on the one they give.
  village.social.random = () => 0.2;
  for (const [n, story] of [[proud, /^ATE IN FRONT OF /], [plain, /^STOLE FROM /]]) {
    for (const o of village.everyone) if (o !== thief) n.memories.forget(o);
    ear.memories.forget(n);
    ear.memories.forget(thief);
    ear.memories.add(n, 'deepTalk', 6, village.clock.elapsed);
    const from = events.length;
    assert.ok(village.social.gossip(n, ear), 'there is something to tell');
    const e = events.slice(from).map((x) => JSON.parse(x)).find((x) => x.type === 'gossip');
    assert.match(e?.detail.story ?? '', story, 'what goes round is the reason they give');
    assert.ok(ear.impressionOf(thief) < 0, 'and it is believed');
  }
  // One whose reason can't be told (they never got on) keeps the theft to itself.
  proud.memories.forget(thief);
  proud.memories.add(thief, 'chats', -1, village.clock.elapsed);
  proud.memories.add(thief, 'stoleFromMe', -6, village.clock.elapsed);
  ear.memories.forget(thief);
  assert.equal(village.social.grudge(proud, thief).said, 'chats');
  assert.equal(village.social.gossip(proud, ear), false, 'gossip never gives away a reason nobody was given');
  console.log('reasons: the proud give the smallest, the loyal the worst; the year prints both, and gossip carries the one given');
}

// 5. It lives.
for (const { village, events } of [one, other]) {
  const all = events.map((e) => JSON.parse(e));
  assert.ok(village.everyone.length >= 5, `village ${village.seed} has its people (${village.everyone.length})`);
  assert.ok(!all.some((e) => e.type === 'gone' && e.day <= 10), `village ${village.seed}: nobody dies or leaves in its first ten days`);
  assert.ok(all.filter((e) => e.type === 'goal-added').every((e) => e.reason.length > 3), 'every goal has its reason');
  for (const npc of village.everyone.filter((n) => n.years >= 5)) assert.ok(all.some((e) => e.type === 'goal-added' && e.goal === 'eat' && e.actor === npc.id), `${npc.data.name} went to eat`);
}
// A hungry neighbour with nothing, beside someone with food to spare who likes to share: they are brought some, unasked.
{
  const { village, events } = live(88);
  village.step(240);
  const [giver, hungry] = village.everyone.filter((n) => n.years >= 18);
  giver.values = { ...village.social.valuesOf(giver), SHARING: 90 };
  village.farming.mind(giver).dread = 0; // (one who dreads the winter lays food by first: check-life-food says so)
  let shared = null;
  for (let i = 0; i < 180 && !shared; i += 1) {
    while (hungry.pouch.takeFood());
    hungry.life.change(Math.round(hungry.life.max * 0.4) - hungry.life.value);
    hungry.place(giver.x + 30, giver.y);
    giver.life.change(giver.life.max - giver.life.value);
    if (!giver.pouch.hasFood) giver.pouch.add('berries');
    village.step(1);
    shared = events.map((e) => JSON.parse(e)).find((e) => e.type === 'goal-added' && e.goal === 'share' && e.actor === giver.id && e.target === hungry.id);
  }
  assert.ok(shared, 'somebody with food to spare sets out to feed a hungry neighbour, unasked');
  assert.match(shared.reason, /IS GOING HUNGRY$/);
}
console.log('they live: all eat, none dies in ten days, and a hungry neighbour is fed unasked');

// 6. The telling keeps to the record. (Someone is made to starve, a child is born and food is refused, so those are told too.)
{
  const { village, teller, events } = one;
  const [first, second, third] = village.everyone.filter((n) => n.years >= 18);
  // (Two who may have a child: grown, no kin, neither with one lately.)
  for (const n of [second, third]) Object.assign(n, { parents: [], lastBirth: null, birth: village.clock.now - 30 * YEAR });
  // (A theft, with nothing left to pick: one starving who doesn't hold with sharing, one with food beside them.)
  const bearing = village.foodSpots.filter((s) => village.hasFood(s));
  for (const s of bearing) village.setFood(s, false);
  second.values = { LIFE: 0, SHARING: -80, LOYALTY: -80, STRENGTH: 0 };
  for (let i = 0; i < 1440 && !teller.moments.some((m) => m.kind === 'theft'); i += 1) {
    for (const n of village.everyone) if (n !== second) n.life.change(n.life.max - n.life.value);
    second.life.change(Math.round(second.life.max * 0.2) - second.life.value);
    while (second.pouch.takeFood());
    third.pouch.add('berries');
    village.step(1);
  }
  for (const s of bearing) village.setFood(s, true);
  first.band = second.band = first.id;
  village.population.starved(first);
  assert.equal(second.band, null, 'nobody stays in a band with the dead');
  const child = village.population.devChild(second, third);
  assert.ok(child, 'a child is born');
  const birth = teller.moments.find((m) => m.kind === 'born');
  const lowered = (n) => n.charAt(0) + n.slice(1).toLowerCase();
  assert.ok(birth && [second, third].every((p) => birth.text.includes(lowered(p.data.name))), 'a birth names both its parents');
  if (!third.pouch.hasFood) third.pouch.add('berries');
  assert.equal(village.social.askFor(second, third, 0), false, 'somebody asks for food and is told no');
  const all = events.map((e) => JSON.parse(e));
  const low = (n) => n.charAt(0) + n.slice(1).toLowerCase();
  const name = new Map([first, ...village.everyone].map((n) => [n.id, low(n.data.name)]));
  const EVENT = { 'set-out': 'set-out', 'stays-on': 'stays-on', lesson: 'lesson', share: 'gave-food', repay: 'gave-food', refused: 'refused-food', born: 'born', gone: 'gone', arrived: 'arrived', band: 'band', insult: 'insult', expecting: 'expecting', 'taken-in': 'took-in', suitor: 'turned-down', dead: 'visited-dead', sowed: 'sowed', harvest: 'harvest', seed: 'ate-seed', store: 'shared-store', empty: 'store-empty', kept: 'inherited', rations: 'rationed', more: 'took-more', winter: 'winter', parted: 'parted', 'sent-on': 'sent-on' };
  const ALSO = { 'taken-in': ['left-alone'], dead: ['counted-in', 'let-go'], store: ['turned-away'], kept: ['gleaned', 'laid-by'], arrived: ['taken-in'] };
  const NOTE = { love: /^(.+) and (.+) fell in love$/, hate: /^(.+) NOW HATES (.+)$/, theft: /^(.+) STOLE \w+ FROM (.+?)(?:'S STORE)? \(/ };
  const kinds = new Set();
  for (const m of teller.moments) {
    kinds.add(m.kind);
    const pair = !['born', 'gone', 'arrived', 'taken-in', 'dead', 'sowed', 'harvest', 'seed', 'empty', 'kept', 'rations', 'winter', 'sent-on', 'set-out', 'stays-on', 'lesson'].includes(m.kind);
    const found = EVENT[m.kind]
      ? all.some((e) => (e.type === EVENT[m.kind] || ALSO[m.kind]?.includes(e.type)) && e.day === m.day && e.time === m.time && name.get(e.actor) === m.who && (!pair || (name.get(e.target) ?? '') === m.to))
      : village.notes.some((n) => {
          const who = NOTE[m.kind]?.exec(n.text);
          return who && n.day === m.day && low(who[1]) === m.who && low(who[2]) === m.to;
        });
    assert.ok(found, `told but not recorded: ${m.kind}: ${m.text}`);
    if (m.kind !== 'theft') continue;
    const goal = all.filter((e) => e.type === 'goal-added' && e.goal === 'steal' && name.get(e.actor) === m.who && e.day <= m.day).pop();
    const need = /DESPERATE (\d+)%/.exec(goal?.reason ?? '')?.[1];
    assert.ok(need && m.text.includes(` ${need}% desperate`), `${m.text} | the mind said: ${goal?.reason}`);
  }
  for (const k of ['theft', 'gone', 'born', 'refused']) assert.ok(kinds.has(k), `the days told hold a ${k} (${[...kinds].join(', ')})`);
  const text = teller.text();
  const [, who, date] = /## One ordinary day: (.+), (\d+) March/.exec(text);
  const { errand } = require(path.join(OUT, 'tell.js'));
  const errands = [...text.slice(text.indexOf('## One ordinary day')).matchAll(/^- \*\*(\d\d:\d\d)\*\* (.+)$/gm)];
  assert.ok(errands.length > 2, 'the ordinary day has its errands');
  for (const [, time, line] of errands) {
    const goals = all.filter((e) => e.type === 'goal-added' && e.day === Number(date) && e.time === time && name.get(e.actor) === who);
    assert.ok(goals.some((e) => errand(e) === line), `${who} at ${time}: "${line}"; the mind said: ${goals.map((e) => `${e.goal}, ${e.reason}`).join(' / ')}`);
  }
  // The worst grievance comes first.
  const now = village.clock.elapsed;
  second.memories.forget(third);
  second.memories.add(third, 'wokeMe', -1, now);
  second.memories.add(third, 'stoleFromMe', -6, now);
  village.social.petty = () => 0;
  assert.match(teller.grudge(second, third), /^ Asked why, \S+ says that \S+ had stolen food from \S+, and that is what weighed most\.$/, 'a hatred names its worst grievance');
  village.social.petty = () => 1;
  assert.match(teller.grudge(second, third), /says that \S+ had woken \S+ up\. What weighed most was that \S+ had stolen food/, 'and beside it the petty one somebody gives instead');
  console.log(`told: ${teller.moments.length} moments (${[...kinds].join(', ')}), each on the record; an ordinary day of ${errands.length} errands too`);
}

// 11. Nothing on a page.
{
  const outside = ['app', 'public', 'scripts'].flatMap((d) => [...files(path.join(ROOT, d), '.ts'), ...files(path.join(ROOT, d), '.tsx'), ...files(path.join(ROOT, d), '.js')]).filter((f) => !f.startsWith(path.join(ROOT, 'app', 'lib', 'life')));
  const asks = outside.filter((f) => /['"`][^'"`\n]*\blife\/(village|tell|core|data)\b/.test(fs.readFileSync(f, 'utf8')));
  assert.deepEqual(asks.map((f) => path.relative(ROOT, f)), [], 'no page or module outside the folder asks for the minds');
  console.log(`${outside.length} files outside app/lib/life, none imports the minds`);
}

// 12. The cast that stayed behind.
{
  const names = /sonic|hedgehog|devito|family guy|slender|\bmalo\b|scp-?\d|ben drowned|mega blob/i;
  for (const f of [...files(path.join(ROOT, 'app/lib/life'), '.ts'), ...files(path.join(ROOT, 'app/lib/life'), '.json'), ...files(path.join(ROOT, 'scripts/life-checks'), '.cjs'), ...compiled]) assert.ok(!names.test(fs.readFileSync(f, 'utf8')), `a borrowed character in ${path.basename(f)}`);
  assert.equal(new Set(NAMES).size, NAMES.length);
}
console.log('check-life-core: all good');
}
