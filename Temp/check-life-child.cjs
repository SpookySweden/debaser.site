/**
 * A CHILD'S HUNGER, AND ONE'S OWN WORD (LIFE SIX; app/lib/life/core/sim/HardTimes.ts, Farming.ts, Raising.ts, Social.ts, village.ts). The
 * claims are about the laws, never about how many live or starve:
 *   1. a child's hunger is its carer's hunger, by how close they are and by who the carer is, before the carer's own heart is low; not while
 *      either has food on them or there is food for the child the usual way;
 *   2. so they ask, and steal if they are someone who would, and the child eats; guilt holds back as it did;
 *   3. whoever is asked weighs that it is for a child, by what a life is to them; one who keeps a store may give out of it, never the seed, and
 *      less readily when it will not see their own table through; a no is still a no;
 *   4. the carer is up in the night as for their own hunger, when the child's is as much their own as that;
 *   5. asking to live by a store, their children count: so many more mouths, so many more lives;
 *   6. somebody with their own food on rations thinks of breaking the ration before robbing, and a new morning is a new promise;
 *   7. some still rob first, and the log says why;
 *   8. the seed kept back is such a promise too;
 *   9. at a shared table the word given to the others weighs, and so do their eyes;
 *  10. what a carer has in hand is their hungry child's before it is spare: they don't give or offer it about;
 *  11. a child emptier than themselves is fed before they eat, as far as its hunger is theirs, however hungry they are.
 *
 *   node Temp/check-life-child.cjs             (built first; `npm run checks -- --names check-life-child.cjs` does both)
 *   node Temp/check-life-child.cjs --plants    (each claim broken in turn must be caught)
 *   node Temp/check-life-child.cjs --only 1,2  (those claims alone)
 *
 *   npx tsc app/lib/life/tell.ts --outDir Temp/life-child-out --rootDir app/lib/life --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule --strict --types node
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const BUILT = path.join(__dirname, 'life-child-out');
const HARD = 'core/sim/HardTimes.js';
const FARM = 'core/sim/Farming.js';

/** name: [claim, compiled file, from, to] */
const PLANTS = {
  'child-is-nothing': [1, 'village.js', 'return Math.min(1, Math.max(0, this.raising.bond', 'return 0 * Math.min(1, Math.max(0, this.raising.bond'],
  'hand-is-spare': [10, 'village.js', '&& !this.keptForChild(npc)', ''],
  'offers-it-about': [10, 'core/sim/Social.js', '|| this.kept?.(giver)', ''],
  'eats-first': [11, 'core/sim/Brain.js', 'if (o.felt)', 'if (false)'],
  'felt-always': [11, 'core/sim/Brain.js', 'h.before(npc, c) ?', 'true ?'],
  'snatched-back': [11, HARD, '|| (h.young(npc).includes(o) && h.sharper(npc, o))', ''],
  'sits-down-first': [11, 'core/sim/Brain.js', 'own.score = 0;', ';'],
  'hunger-overrides': [11, 'core/sim/Needs.js', '!e.holdsOff?.()', 'true'],
  'left-at-the-grave': [10, 'core/sim/Mourning.js', '!this.kept?.(npc) &&', ''],
  'given-on-arrival': [10, 'core/sim/Social.js', 'giver.pouch?.hasFood && !this.kept?.(giver, asker)) || fetch', 'giver.pouch?.hasFood) || fetch'],
  'handed-anyway': [10, 'core/sim/Social.js', 'giver.pouch?.hasFood && !this.kept?.(giver, asker) ? ', 'giver.pouch?.hasFood ? '],
  'all-carers-alike': [1, 'village.js', '.LOYALTY / 200)', '.LOYALTY / 1e9)'],
  'anybodys-child': [1, 'core/sim/Raising.js', 'return this.blood(npc, child, null)?.much ??', 'return 1 ||'],
  'bush-forgotten': [1, HARD, '&& !this.hooks.childInReach(npc, child)', ''],
  'pouch-forgotten': [1, HARD, 'npc.pouch?.hasFood || child.pouch?.hasFood', 'child.pouch?.hasFood'],
  'only-own-need': [2, HARD, 'const { des, child } = this.felt(npc);', 'const { des, child } = { des: this.desperation(npc), child: null };'],
  'life-unweighed': [3, 'village.js', '.join.life * Math.max', '.join.life * 0 * Math.max'],
  'hands-only': [3, HARD, 'const keepers = child ?', 'const keepers = false ?'],
  'gives-the-seed': [3, FARM, '(s.dried >= 1 || s.grain >= 1) && this.near', '(s.dried >= 1 || s.grain >= 1 || s.seed >= 1) && this.near'],
  'spares-anything': [3, FARM, 'return clamp01(this.daysLeft(s) / Math.max(1, this.ahead(keeper)));', 'return 1;'],
  'sleeps-through': [4, 'village.js', '.some((c) => (0, ages_1.isSmall)(c) &&', '.some((c) => false &&'],
  'bushes-win': [8, FARM, 'return !s.broke.has(npc) && this.leaves(npc, s);', 'return this.leaves(npc, s);'],
  'sooner-than-nobody': [8, HARD, 'if (best && best.score > 0)', 'if (true)'],
  'childs-bread-given': [3, 'core/sim/Social.js', 'fetch?.())', 'undefined)'],
  'kids-uncounted': [5, FARM, 'const kids = this.hooks.raised(npc).filter((c) => !this.mayEat(c, s)).length;', 'const kids = 0;'],
  'join-unmoved': [5, FARM, 'of?.want ?? 0);', '0);'],
  'no-second-thought': [6, HARD, 'const mine = h.rationed(npc, child ?? undefined);', 'const mine = null;'],
  'robs-anyway': [6, HARD, 'mine.score >= best.score', 'false'],
  'broke-for-ever': [6, FARM, 's.broke.clear();', ''],
  'broke-nothing': [6, FARM, 'if (s.broke.has(npc))', 'if (false)'],
  'no-reason': [7, HARD, "best.own = guilt <= 0 ?", "best.unsaid = guilt <= 0 ?"],
  'seed-is-no-word': [8, FARM, 'return best && { s: best, seed: true };', 'return null;'],
  'seed-stays-shut': [8, FARM, '|| s.broke.has(npc)', ''],
  'table-is-nobody': [9, HARD, 'mine.mates.length ? Math.max(mine.ready, mine.keeps) : mine.ready', 'mine.ready'],
  'nobody-watches': [9, HARD, '.filter((n) => mine.mates.includes(n)).length', '.filter(() => false).length'],
};

if (process.argv.includes('--plants')) {
  const only = process.argv[process.argv.indexOf('--plants') + 1]?.split(',');
  const left = Object.entries(PLANTS).filter(([name]) => !only || only.includes(name));
  let bad = 0;
  const next = () => {
    const one = left.shift();
    if (!one) return;
    const [name, [claim, file, from, to]] = one;
    const dir = path.join(__dirname, `life-child-plant-${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    const code = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n');
    const planted = code.replace(from, () => to);
    fs.writeFileSync(path.join(dir, file), planted);
    let said = '';
    const run = spawn(process.execPath, [__filename, '--only', String(claim)], { env: { ...process.env, LIFE_CHILD_OUT: dir }, stdio: ['ignore', 'ignore', 'pipe'] });
    run.stderr.on('data', (d) => (said += d));
    run.on('close', (status) => {
      const caught = planted !== code && status !== 0 && /AssertionError/.test(said);
      console.log(`${planted === code ? 'NO PLANT TEXT' : caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(said.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 170)})` : ` ${said.slice(0, 300)}`}`);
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
const OUT = path.resolve(process.env.LIFE_CHILD_OUT || BUILT);
const { Village } = require(path.join(OUT, 'village.js'));
const { Teller } = require(path.join(OUT, 'tell.js'));
const { seedWorldRandom } = require(path.join(OUT, 'core/sim/worldRandom.js'));
const { curve } = require(path.join(OUT, 'core/sim/brainMath.js'));
const YEAR = 365 * 86_400_000;
const near = (a, b, what, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, not ${b}`);
const live = (seed) => {
  const village = new Village(seed);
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
const share = (npc) => npc.life.value / npc.life.max;
const empty = (npc) => {
  while (npc.pouch.takeFood());
};
const bare = (village) => {
  for (const s of village.foodSpots) village.setFood(s, false);
};
const VALUES = { LIFE: 0, SHARING: 0, LOYALTY: 0, STRENGTH: 0 };
const plain = (npc, values = {}) => {
  Object.assign(npc, { partner: null, parents: [], band: null, carer: null, dead: [] });
  npc.values = { ...VALUES, ...values };
  npc.valuesBase = { ...npc.values };
};
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',').map(Number) : null;
const claim = (n, what, test) => {
  if (only && !only.includes(n)) return;
  seedWorldRandom(n);
  test();
  console.log(`${n}. ${what}`);
};

/**
 * Three people at ten in the morning on bare ground: A, who raises a baby of their own with nothing in store, and B next door, who keeps
 * `grain` measures of it. Everybody else is out of the world.
 */
const street = ({ grain = 500, seed = 6, values = {}, theirs = {} } = {}) => {
  const one = live(seed);
  const { village, farm } = one;
  while (village.clock.hour !== 10) village.step(10);
  const [a, b] = grown(village);
  const kid = village.everyone.find((n) => n !== a && n !== b);
  for (const n of [...village.everyone].reverse()) if (![a, b, kid].includes(n)) village.removeNpc(n, true, 'left');
  plain(a, values);
  plain(b, theirs);
  plain(kid);
  for (const n of [a, b, kid]) for (const m of [a, b, kid]) n.memories.forget(m); // (nobody has anything on anybody)
  aged(village, kid, 0);
  Object.assign(kid, { carer: a, parents: [a.data.name] });
  const home = village.sites.find((s) => !s.field);
  for (const [n, x] of [[a, 0], [kid, 0], [b, 60]]) {
    [n.data.x, n.data.y] = [home.x + x, home.y];
    n.place(home.x + x, home.y);
    n.asleep = false;
    empty(n);
    heart(n, 1);
  }
  farm.stores.splice(0);
  const s = farm.start(b, [b]);
  s.grain = grain;
  bare(village);
  const fresh = () => {
    village.hardTimes.theirs.clear();
    village.hardTimes.need.clear();
  };
  return { ...one, a, b, kid, s, home, fresh };
};
const felt = (one) => {
  one.fresh();
  return one.village.hardTimes.forChild(one.a);
};
const choices = (one, npc = one.a) => {
  one.fresh();
  return one.village.hardTimes.options(npc, one.village.clock.elapsed);
};

claim(1, "a child's hunger is its carer's hunger", () => {
  const one = street();
  const { village, farm, a, b, kid, fresh } = one;
  heart(kid, 0.3);
  const want = curve(village.hardTimes.data.desperation, share(kid));
  assert.ok(want > 0.4, 'a baby that thin would be desperate, were it grown');
  assert.equal(felt(one)?.child, kid);
  near(felt(one).want, want, 'and its carer is, as much as for their own');
  assert.equal(village.hardTimes.desperation(a), 0, 'with a heart full');
  const open = choices(one);
  assert.ok(open.some((o) => o.kind === 'steal') && open.every((o) => o.for === kid && o.why.includes(`FOR ${kid.data.name}`)), `so hard times' choices are open to them, for the child (${open.map((o) => o.kind)})`);
  // By who the carer is.
  a.values.LOYALTY = -100;
  near(felt(one).want, want / 2, 'one who holds to nobody feels half of it');
  a.values.LOYALTY = 100;
  near(felt(one).want, want, 'and nobody more than all of it');
  a.values.LOYALTY = 0;
  // By how close they are.
  kid.parents = ['SOMEBODY'];
  assert.equal(felt(one), null, "another's child, that they think nothing of");
  a.values.LIFE = 100;
  near(felt(one).want, want * 0.4, 'and as far as a life is a life to them');
  a.values.LIFE = 0;
  kid.parents = [a.data.name];
  // Not while there is food the usual way.
  a.pouch.add('bread');
  assert.equal(felt(one), null, 'with food on them they just feed it');
  empty(a);
  kid.pouch.add('bread');
  assert.equal(felt(one), null);
  empty(kid);
  const spot = village.foodSpots[0];
  [a.data.x, a.data.y] = [spot.x + 20, spot.y];
  village.setFood(spot, true);
  assert.equal(felt(one), null, 'nor with a bush by the door');
  bare(village);
  assert.ok(felt(one), 'bare, they are');
  [a.data.x, a.data.y] = [b.data.x - 60, b.data.y];
  farm.start(a, [a]).grain = 5;
  assert.equal(felt(one), null, 'nor with their own store to take from');
  heart(kid, 0.8);
  fresh();
  assert.equal(village.hardTimes.forChild(a), null);
});

claim(2, 'they ask, or take, and the child eats', () => {
  const one = street({ values: { LOYALTY: 0 } });
  const { village, a, b, kid, events } = one;
  heart(kid, 0.3);
  const fed = () => events.filter((e) => ['theft', 'gave-food', 'trade'].includes(e.type) && e.detail?.for === kid.data.name);
  for (let i = 0; i < 40 * 60 && village.everyone.includes(kid); i += 1) {
    bare(village);
    if (i % 60 === 0) for (const n of [a, b]) if (village.everyone.includes(n)) heart(n, 1);
    village.step(1);
  }
  assert.ok(village.everyone.includes(kid), 'the baby is there the day after next');
  assert.ok(fed().length > 0, 'fed by what was asked or taken for it');
  assert.match(one.teller.moments.map((m) => m.text).join(' '), new RegExp(`for ${kid.data.name[0]}${kid.data.name.slice(1).toLowerCase()}`), 'and the story says for whom');
  // Guilt holds back as it did.
  const two = street();
  heart(two.kid, 0.3);
  const worth = (sharing) => {
    two.a.values.SHARING = sharing;
    return choices(two).find((o) => o.kind === 'steal')?.score ?? 0;
  };
  assert.ok(worth(0) > worth(40) && worth(40) > worth(100), `one who holds that taking is wrong is slower to it (${worth(0)}, ${worth(40)}, ${worth(100)})`);
});

claim(3, 'whoever is asked weighs that it is for a child', () => {
  const one = street();
  const { village, farm, land, a, b, kid, s, events } = one;
  heart(kid, 0.3);
  const hard = village.hardTimes;
  const chance = (child, life) => {
    b.values.LIFE = life;
    const n = hard.wouldShare(a, b, child, 0);
    b.values.LIFE = 0;
    return n;
  };
  near(chance(kid, 100) - chance(null, 100), 0.2, 'a life is a life: likelier');
  near(chance(kid, -50), chance(null, -50), 'and to one to whom it is nothing, as for anybody');
  assert.ok(chance(kid, 100) < 1, 'some still say no');
  const asked = () => choices(one).find((o) => o.kind === 'plead');
  assert.equal(asked()?.target, b, 'somebody with a store and empty hands may be asked, for a child');
  assert.ok(farm.canGive(b, a));
  Object.assign(s, { grain: 0, seed: 90 });
  assert.ok(!farm.canGive(b, a) && !asked(), 'but never for the seed');
  Object.assign(s, { grain: 500, seed: 0 });
  empty(b);
  b.pouch.add('bread');
  const eaten = farm.book.eaten;
  assert.ok(village.social.askFor(a, b, 1, () => farm.handOut(b, a), kid));
  assert.ok(a.pouch.hasFood && s.grain === 499 && farm.book.eaten === eaten + 1, 'out of their store, and counted');
  assert.ok(b.pouch.hasFood, 'and what is in their hands stays there');
  empty(b);
  assert.equal(events.filter((e) => e.type === 'gave-food').pop().detail.for, kid.data.name);
  empty(a);
  assert.ok(!village.social.askFor(a, b, 0, () => farm.handOut(b, a), kid));
  assert.ok(!a.pouch.hasFood && s.grain === 499, 'and a no leaves the store as it was');
  assert.equal(events.filter((e) => e.type === 'refused-food').pop().detail.for, kid.data.name);
  // In the lean months, out of a store that will not see them through.
  const well = chance(kid, 0);
  land.thin = 1;
  Object.assign(farm.mind(b), { winter: 200, lean: 0 });
  s.grain = 100;
  assert.ok(farm.canSpare(b, a) < 0.5 && chance(kid, 0) < well * 0.6, 'they give it that much less readily');
  land.thin = 0;
});

claim(4, "up in the night for a child's hunger as for one's own", () => {
  const one = street({ grain: 0 });
  const { village, a, kid, fresh } = one;
  const up = (child, loyalty) => {
    a.values.LOYALTY = loyalty;
    heart(kid, child);
    bare(village);
    fresh();
    return village.cries(a);
  };
  assert.ok(up(0.2, 0), 'a baby starving, and no food anywhere: they are up, there is somebody to ask');
  assert.ok(!up(0.45, 0), 'not for a baby that is only hungry');
  assert.ok(!up(0.2, -100), 'and one who holds to nobody sleeps longer through it');
});

claim(5, 'their children count, asking to live by a store', () => {
  const one = street();
  const { farm, a, b, kid, s, village } = one;
  heart(a, 1);
  heart(kid, 0.14);
  Object.assign(farm.mind(a), { dread: 0.1 });
  one.fresh();
  const to = farm.joinFor(a, village.clock.elapsed);
  assert.ok(to && to.why.includes(`FOR ${kid.data.name}`), `they ask for the child's sake (${to?.why})`);
  heart(kid, 1);
  one.fresh();
  const without = farm.joinFor(a, village.clock.elapsed);
  assert.ok(to.score > without.score, `and more readily than for themselves (${to.score}, ${without.score})`);
  heart(kid, 0.14);
  one.fresh();
  const weigh = farm.weigh;
  const seen = [];
  farm.weigh = (...args) => {
    seen.push({ lasts: args[2], lives: args[3] });
    return weigh.apply(farm, args);
  };
  farm.lets(b, a, s);
  kid.carer = null;
  kid.parents = [];
  farm.lets(b, a, s);
  delete farm.weigh;
  assert.equal(seen[0].lives, 2, 'two lives in the balance');
  assert.equal(seen[1].lives, 1);
  near(seen[0].lasts * 3, seen[1].lasts * 2, 'and two more mouths at a table of one, not one');
});

/** A alone with a store of their own on rations (they will eat from it under `line`), and B next door with food in hand, asleep. */
const rationed = ({ values = { SHARING: 60 }, line = 0.3, heartOfA = 0.35, holds = { grain: 20 }, mates = 0 } = {}) => {
  const one = street({ grain: 0, values });
  const { village, farm, a, b, kid } = one;
  village.removeNpc(kid, true, 'left');
  farm.stores.splice(0);
  const mine = farm.start(a, mates ? [a, b] : [a]);
  Object.assign(mine, holds);
  if (holds.grain) mine.lines.set(a, line);
  Object.assign(farm.mind(a), { dread: 0.6, hope: 4, winter: 100, lean: 0 });
  heart(a, heartOfA);
  if (!mates) {
    b.pouch.add('bread');
    b.asleep = true;
  }
  return { ...one, mine };
};
const kinds = (one) => choices(one).map((o) => o.kind);

claim(6, 'breaking the ration comes to mind before robbing', () => {
  const one = rationed();
  const { village, farm, a, mine, events } = one;
  assert.equal(farm.larder(a), null, 'on rations they would not open it');
  const open = choices(one);
  const own = open.find((o) => o.kind === 'ration');
  assert.ok(own, `it is one of the things they weigh (${open.map((o) => o.kind)})`);
  assert.ok(!open.some((o) => o.kind === 'steal'), 'and robbing is not thought of while it looks the better');
  const ration = village.hardTimes.hooks.rationed;
  village.hardTimes.hooks.rationed = () => null;
  assert.ok(choices(one).some((o) => o.kind === 'steal'), 'though there is somebody to rob, and they would');
  village.hardTimes.hooks.rationed = ration;
  assert.ok(village.hardTimes.run(a, { kind: 'ration' }, own, village.clock.elapsed));
  assert.equal(events.filter((e) => e.type === 'broke-ration').length, 1);
  assert.equal(events.find((e) => e.type === 'broke-ration').detail.sooner, 1, 'sooner than rob, it says, for there was somebody to rob');
  assert.equal(farm.larder(a), mine, 'then it is open to them');
  const had = mine.grain;
  for (let i = 0; i < 40 && mine.grain === had; i += 1) {
    bare(village);
    village.step(1);
  }
  assert.ok(mine.grain < had && !events.some((e) => e.type === 'theft'), 'and they eat from it');
  farm.reckon(mine, farm.lands[0], false);
  assert.equal(mine.broke.size, 0, 'a new morning, a new promise');
});

claim(7, 'some still rob first, and the log says why', () => {
  const one = rationed({ values: { SHARING: 0 }, heartOfA: 0.4 });
  const open = choices(one);
  const theft = open.find((o) => o.kind === 'steal');
  assert.ok(theft, `one whom taking does not trouble (${open.map((o) => o.kind)})`);
  assert.equal(theft.own, 'TAKING DOES NOT TROUBLE THEM');
  assert.match(theft.why, /SOONER THAN OPEN MY OWN: TAKING DOES NOT TROUBLE THEM/);
  const { village, a, b, events } = one;
  b.place(a.x, a.y);
  assert.ok(village.hardTimes.run(a, { kind: 'steal' }, theft, village.clock.elapsed));
  assert.equal(events.filter((e) => e.type === 'theft').pop()?.detail.own, 'TAKING DOES NOT TROUBLE THEM');
});

claim(8, 'the seed kept back is such a promise too', () => {
  const one = rationed({ holds: { seed: 40 }, heartOfA: 0.3 });
  const { village, farm, a, b, mine, events } = one;
  empty(b);
  farm.mind(a).hope = 6;
  assert.ok(!farm.touchesSeed(a) && farm.larder(a) === null, 'they would not touch it yet');
  const own = choices(one).find((o) => o.kind === 'ration');
  assert.match(own?.why ?? '', /ONLY THE SEED/);
  village.hardTimes.run(a, { kind: 'ration' }, own, village.clock.elapsed);
  assert.equal(events.find((e) => e.type === 'broke-ration').detail.sooner, 0, 'with nobody to take from, it says no such thing');
  // (A bush that bears a walk away, past the door: a store that was being spared for it is opened all the same.)
  const spot = village.foodSpots[0];
  Object.assign(spot, { x: a.data.x + 400, y: a.data.y });
  village.setFood(spot, true);
  assert.equal(farm.larder(a), mine, 'having made up their mind, they do not spare it for the bushes');
  a.place(mine.x, mine.y);
  assert.ok(farm.draw(a), 'and then they do');
  assert.ok(mine.seed < 40 && events.some((e) => e.type === 'ate-seed'));
  // And for a child: sooner than rob, they open it for them too.
  const two = street({ grain: 500, values: { SHARING: 60 } });
  const kept = two.farm.start(two.a, [two.a]);
  kept.seed = 40;
  Object.assign(two.farm.mind(two.a), { hope: 6, dread: 0.3 });
  heart(two.kid, 0.3);
  assert.equal(two.farm.larder(two.a, two.kid), null, 'the seed is not touched for a baby this full');
  const open = choices(two);
  const seed = open.find((o) => o.kind === 'ration');
  assert.ok(seed && seed.for === two.kid && !open.some((o) => o.kind === 'steal'), `it comes to mind before the neighbour's store (${open.map((o) => o.kind)})`);
  two.village.hardTimes.run(two.a, { kind: 'ration' }, seed, two.village.clock.elapsed);
  assert.equal(two.farm.larder(two.a, two.kid), kept, 'and is open for the child');
});

claim(9, 'at a shared table the word given weighs, and so do their eyes', () => {
  // (The ration's own worth, whatever else is to be had.)
  const score = (mates, awake, values = { SHARING: 30, LOYALTY: 80 }) => {
    const one = rationed({ values, mates, heartOfA: 0.3 });
    const { b, mine, a, farm, village } = one;
    b.asleep = !awake;
    b.place(a.x + 5, a.y);
    // (The store as long for two as for one.)
    if (mates) mine.grain = 40;
    farm.mind(a).dread = 0.3;
    one.fresh();
    return village.hardTimes.ration(a, village.hardTimes.desperation(a), '', null)?.score ?? 0;
  };
  const [alone, shared, watched] = [score(0, false), score(1, false), score(1, true)];
  assert.ok(alone > shared, `their own they open more readily (${alone}, ${shared})`);
  assert.ok(shared > watched, `and at a shared one not so readily under the others' eyes (${shared}, ${watched})`);
});

claim(10, "what is in their hand is the hungry child's before it is spare", () => {
  const one = street({ values: { SHARING: 90 } });
  const { village, a, b, kid } = one;
  const spare = (child) => {
    heart(kid, child);
    empty(a);
    a.pouch.add('bread');
    return [village.brain.hooks.spareFood(a), !village.social.kept(a)];
  };
  assert.deepEqual(spare(1), [true, true], 'with the child full, what they carry is theirs to give');
  assert.deepEqual(spare(0.4), [false, false], 'with the child hungry it is not');
  // And nobody offered it gets it.
  heart(b, 0.4);
  empty(b);
  b.place(a.x + 5, a.y);
  const offer = village.social.data.trade.offer;
  const usual = offer.chance;
  offer.chance = 1e9;
  village.social.offerFood([a], [b]);
  offer.chance = usual;
  assert.ok(a.pouch.hasFood && !b.pouch.hasFood, 'however generous they are');
  // Asked for it as they stand there, or on the way to a grave: it stays with them.
  spare(0.4);
  assert.ok(!village.brain.hooks.shares(a, { hold: 0.9 }), 'none of it is left at a grave');
  assert.ok(!village.social.handOver(a, b) && a.pouch.hasFood, 'nor handed over');
  const noes = () => one.events.filter((e) => e.type === 'refused-food').length;
  const before = noes();
  village.social.askFor(b, a, 1);
  assert.ok(a.pouch.hasFood && !b.pouch.hasFood && noes() === before + 1, 'and whoever asks is told no');
  a.values.LOYALTY = -100;
  kid.parents = ['SOMEBODY'];
  assert.deepEqual(spare(0.4), [true, true], "another's child that is nothing to them: the food is spare, and that is a cause one can name");
});

claim(11, 'a child emptier than they are is fed before they eat', () => {
  const one = street();
  const { village, farm, a, kid } = one;
  farm.start(a, [a]).grain = 200;
  heart(a, 0.58);
  heart(kid, 0.12);
  village.needs.get(a).feasting = true; // (they were eating already)
  const weighed = () => {
    one.fresh();
    const out = village.brain.options(a, village.brain.mind(a), village.clock.elapsed);
    const of = (kind) => out.find((o) => o.kind === kind)?.score ?? 0;
    return { eat: of('eat'), feed: of('feed') };
  };
  const own = weighed();
  assert.ok(own.feed >= 1 - 1e-9, `their child's hunger weighs as their own would at its sharpest (${own.feed})`);
  assert.equal(own.eat, 0, 'and where it is the sharper one they do not sit down to eat first, even if they were eating');
  a.values.LOYALTY = -100;
  const loose = weighed();
  assert.ok(loose.feed < own.feed, 'and less so in one who holds to nobody');
  a.values.LOYALTY = 0;
  heart(a, 0.1);
  heart(kid, 0.25);
  const emptier = weighed();
  assert.ok(emptier.eat > emptier.feed, `but whoever is emptier than their child still eats first (${emptier.eat}, ${emptier.feed})`);
  // Nor do they take back out of the hand of the hungrier child what they just gave.
  aged(village, kid, 2);
  farm.stores.splice(0); // (no store anywhere: what there is to take is in the child's hand)
  const takes = (mine, theirs) => {
    heart(a, mine);
    heart(kid, theirs);
    empty(a);
    empty(kid);
    kid.pouch.add('bread');
    return choices(one).some((o) => o.kind === 'steal' && o.target === kid);
  };
  assert.ok(takes(0.12, 0.6), 'somebody starving would take from a child who is better fed');
  assert.ok(!takes(0.2, 0.12), 'but not from one who is hungrier than they are');
  aged(village, kid, 0);
  empty(kid);
  heart(a, 0.5);
  farm.start(a, [a]).grain = 200;
  // And so it goes, minute by minute, when they are starving too: theirs eats first.
  heart(a, 0.45);
  heart(kid, 0.12);
  empty(a);
  empty(kid);
  const mind = village.brain.mind(a);
  Object.assign(mind, { goals: [], nextThink: 0, cooldown: {}, pending: null });
  const [was, had] = [a.life.value, kid.life.value];
  let first = '';
  for (let i = 0; i < 180 && !first; i += 1) {
    bare(village);
    village.step(1);
    if (kid.life.value > had) first = 'the child';
    else if (a.life.value > was) first = 'themselves';
  }
  assert.equal(first, 'the child', 'a carer under half a heart feeds the emptier child before they eat');
});

console.log('check-life-child: all good');
}
