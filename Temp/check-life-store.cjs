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

console.log('check-life-store: all good');
}
