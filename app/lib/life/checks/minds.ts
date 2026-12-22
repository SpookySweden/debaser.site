// Checks the characters' memories (src/sim/Memories.ts) with the real minds.json and social.json: what one thinks of
// someone is the sum of its memories about them, kept between min and max; timed memories are forgotten when their
// time is up; many of one kind never count many times over; running totals fade; saving and loading gives the same;
// an older save's plain numbers come back as a memory from before; chemistry is the same both ways, every time.
// Run with:  npm run checks -- --names check-life-core.cjs
import { readFileSync } from 'node:fs';
import { Memories, YOU, chemistry, type MindsData } from '../core/sim/Memories';
import { calendarFor, grownBy } from '../core/sim/ageMath';
import { approach, curve, hardScore, pickBest, score } from '../core/sim/brainMath';
import { beliefChance, findClaim, findName, findPhrase, firmness, firmnessWord, hasKeyword, persuaded, retold } from '../core/sim/talkMath';
import { VALUE_NAMES, addActKinds, approval, bias, childValues, judged, startValues, valueWord, wear } from '../core/sim/Values';
import type { Npc } from '../core/world/Npc';

const read = (name: string) => JSON.parse(readFileSync(`app/lib/life/data/${name}.json`, 'utf8'));
const minds: MindsData = read('minds');
const social: { min: number; max: number } = read('social');
const socialAll: { hateAt: number; tickMs: number; talkChance: number; goodChance: number; momentWorth?: number } = read('social');

const problems: string[] = [];
const expect = (ok: boolean, msg: string) => ok || problems.push(msg);

// Stand-ins for characters (Memories only needs them as keys, and their names when saving).
const someone = (name: string) => ({ data: { name } }) as unknown as Npc;
const dave = someone('DAVE');
const linda = someone('LINDA');
const nameOf = (n: Npc) => n.data.name;
const find = (name: string) => [dave, linda].find((n) => n.data.name === name);
const DAY = 86_400_000;

// A timed memory counts in full, then fades, then is forgotten.
{
  const m = new Memories(minds, social);
  const lasts = minds.kinds.fedMe.lastsMs!;
  m.add(dave, 'fedMe', 3, 0, { item: 'FISH' });
  expect(m.opinion(dave) === 3, `fedMe +3: opinion ${m.opinion(dave)}, not 3`);
  expect(m.reasons(dave, 0)[0]?.label === 'GAVE ME FISH', `the label reads "${m.reasons(dave, 0)[0]?.label}"`);
  m.update(lasts * minds.fadeShare * 0.9);
  expect(m.opinion(dave) === 3, 'fedMe should still count in full before it starts to fade');
  m.update(lasts + 1);
  expect(m.opinion(dave) === 0 && !m.knows(dave), 'fedMe should be forgotten once its time is up');
}

// Many of one kind count less and less, and the total stays between min and max.
{
  const m = new Memories(minds, social);
  for (let i = 0; i < 20; i++) m.add(dave, 'fedMe', 3, i * 1000);
  const stack = minds.kinds.fedMe.stack ?? 1;
  expect(m.count === stack, `20 fedMe kept ${m.count}, not ${stack}`);
  expect(m.opinion(dave) <= social.max, `opinion ${m.opinion(dave)} is over max ${social.max}`);
  expect(m.opinion(dave) < 3 * stack, 'five fedMe should count less than five times one');
  for (let i = 0; i < 20; i++) m.add(dave, 'atePartner', -30, i);
  expect(m.opinion(dave) >= social.min, `opinion ${m.opinion(dave)} is under min ${social.min}`);
}

// A running total (chats) adds up within its own limits and fades a little a day.
{
  const m = new Memories(minds, social);
  const r = minds.kinds.chats.running!;
  for (let i = 0; i < 30; i++) m.add(linda, 'chats', 1, 0);
  expect(m.opinion(linda) === Math.min(r.max, social.max), `30 chats: ${m.opinion(linda)}`);
  m.update(0);
  m.update(2 * DAY);
  expect(m.opinion(linda) === Math.min(r.max, social.max) - 2 * r.fadePerDay, `chats after 2 days: ${m.opinion(linda)}`);
  m.update(2 * DAY + 100 * DAY);
  expect(!m.knows(linda), 'chats should fade to nothing in the end');
}

// What it thinks of someone is the sum of its reasons, kept between min and max.
{
  const m = new Memories(minds, social);
  m.add(dave, 'chats', 4, 0);
  m.add(dave, 'refusedMe', -1, 10);
  m.add(dave, 'gaveMe', 4, 20, { item: 'COIN' });
  m.add(YOU, 'sawEat', -4, 30, { name: 'DAVE' });
  const sum = m.reasons(dave, 30).reduce((a, r) => a + r.n, 0);
  expect(m.opinion(dave) === Math.max(social.min, Math.min(social.max, sum)), `opinion ${m.opinion(dave)} isn't the sum of its reasons (${sum})`);
  expect(m.opinion(YOU) === -4 && m.others().size === 1, 'memories of you are kept apart from the others');

  // Saving and loading gives the same opinions and reasons.
  const back = new Memories(minds, social);
  back.load(JSON.parse(JSON.stringify(m.save(nameOf))), find, 30);
  expect(back.opinion(dave) === m.opinion(dave) && back.opinion(YOU) === m.opinion(YOU), 'a save and load changed the opinions');
  expect(JSON.stringify(back.reasons(dave, 30)) === JSON.stringify(m.reasons(dave, 30)), 'a save and load changed the reasons');
  expect(back.count === m.count, 'a save and load changed how many memories there are');
  // ...and plain numbers (out in the world) come back as a memory from before.
  const plain = new Memories(minds, social);
  plain.restore(m.plain(nameOf), find, 0);
  expect(plain.opinion(dave) === m.opinion(dave) && plain.opinion(YOU) === m.opinion(YOU), 'plain numbers came back different');
  expect(plain.reasons(dave, 0)[0]?.kind === 'past', 'plain numbers should come back as a memory from before');
}

// An older save (impressions, opinionOfPlayer) is put back as memories from before.
{
  const m = new Memories(minds, social);
  m.restore({ impressions: [['DAVE', 6], ['NOBODY', 3]], opinionOfPlayer: -2 }, find, 0);
  expect(m.opinion(dave) === 6 && m.opinion(YOU) === -2 && m.others().size === 1, 'an older save came back wrong');
}

// Family (minds.json family, Social.familyTies): the bond outweighs chats. Even the worst chats can't make a parent
// hate its child, so it takes deeds (insults, refusals, a death) to get there. And one day's moments together can't
// swing an opinion from one end of the scale to the other (social.json momentWorth, talkChance, tickMs).
{
  const m = new Memories(minds, social);
  const child = someone('CHILD');
  const bond = minds.family?.bond ?? 0;
  expect(bond > 0, 'minds.json family.bond is set');
  m.add(child, 'child', bond, 0);
  const r = minds.kinds.chats.running!;
  m.add(child, 'chats', r.min, 0);
  expect(m.opinion(child) > socialAll.hateAt, `the worst chats (${r.min}) with a bond (${bond}) stay above hate (${socialAll.hateAt})`);
  const momentsAday = (86_400_000 / socialAll.tickMs) * socialAll.talkChance;
  expect((2 * socialAll.goodChance - 1) * momentsAday * (socialAll.momentWorth ?? 1) < (r.max - r.min) / 2, 'on average, a whole day of moments together moves chats less than half way across the scale');
}

// Chemistry: the same both ways, the same every time, between -1 and 1, and mostly around its mean.
{
  const names = ['DAVE', 'LINDA', 'WANDERER', 'SMALL ONE', 'TALL BRAMBLE', 'DORAN ALDER', 'YOU', 'WREN THE QUIET WEAVER'];
  let sum = 0;
  let n = 0;
  for (const a of names)
    for (const b of names) {
      const c = chemistry(minds, a, b);
      expect(c === chemistry(minds, b, a), `chemistry ${a} / ${b} isn't the same both ways`);
      expect(c >= -1 && c <= 1, `chemistry ${a} / ${b} = ${c}`);
      sum += c;
      n++;
    }
  expect(Math.abs(sum / n - minds.chemistry.mean) < 0.3, `chemistry averages ${(sum / n).toFixed(2)}, far from its mean ${minds.chemistry.mean}`);
}

// The brain's sums (src/sim/brainMath.ts, with the real brain.json): curves, scores, picking among the best.
{
  const brain = read('brain');
  const hunger: [number, number][] = brain.needs.hunger.curve;
  expect(curve(hunger, 0) === 1 && curve(hunger, 1) === hunger[hunger.length - 1][1], 'the hunger curve ends wrong');
  for (let x = 0; x < 1; x += 0.01) expect(curve(hunger, x) >= curve(hunger, x + 0.01) - 1e-9, `the hunger curve rises at ${x.toFixed(2)}`);
  expect(curve([[0, 0], [10, 1]], 5) === 0.5 && curve([[0, 0], [10, 1]], 20) === 1, 'a curve is wrong between or beyond its points');
  expect(Math.abs(score(1, [0.5, 0.5]) - 0.390625) < 1e-9, `two 0.5s should score 0.39 (Dave Mark's table), not ${score(1, [0.5, 0.5])}`);
  expect(score(0.8, [1, 1, 1]) === 0.8 && score(1, [0.7, 0]) === 0, 'all 1s should give the weight, any 0 should veto');
  expect(score(1, [0.6, 0.6, 0.6]) > 0.6 ** 3, 'softening should lift a product of several considerations');
  const opts = [{ k: 'a', score: 1 }, { k: 'b', score: 0.95 }, { k: 'c', score: 0.5 }];
  expect(pickBest(opts, 0.1, 3, 0)?.k === 'a' && pickBest(opts, 0.1, 3, 0.99)?.k === 'b', 'pickBest should pick among the best within the window');
  expect(pickBest(opts, 0.1, 1, 0.99)?.k === 'a' && pickBest([{ score: 0 }], 0.1, 3, 0) === null, 'pickBest: at most `most`, nothing above 0 = none');
  expect(approach(0.5, 1, 0.1, 0.2) === 0.6 && approach(0.5, 0, 0.1, 0.2) === 0.3 && approach(0.5, 0.55, 0.1, 0.2) === 0.55, 'approach is wrong');
}

// Values and acts (src/sim/Values.ts, with the real minds.json and acts.json).
{
  const acts = read('acts');
  const vd = minds.values;
  const a1 = startValues(vd, 'WANDERER|plains-1', 'WANDERER', false);
  const a2 = startValues(vd, 'WANDERER|plains-1', 'WANDERER', false);
  expect(JSON.stringify(a1) === JSON.stringify(a2), 'a character should always start with the same values');
  let spread = 0;
  let monsterLife = 0;
  for (let i = 0; i < 400; i++) {
    const v = startValues(vd, `X|${i}`, 'X', false);
    expect(VALUE_NAMES.every((n) => v[n] >= -100 && v[n] <= 100), `values out of range: ${JSON.stringify(v)}`);
    spread += Math.abs(v.LIFE - vd.start.LIFE[0]);
    monsterLife += startValues(vd, `M|${i}`, 'DAVE', true).LIFE;
  }
  expect(spread / 400 > 5, 'values should differ from one character to the next');
  expect(monsterLife / 400 < -30, `monsters should hold eating people fine (LIFE ${Math.round(monsterLife / 400)} on average)`);
  const kid = childValues(vd, [{ LIFE: 90, SHARING: 90, LOYALTY: 90, STRENGTH: 90 }, { LIFE: 90, SHARING: 90, LOYALTY: 90, STRENGTH: 90 }], 'K');
  expect(Math.abs(kid.LIFE - 90 * 2 * vd.child.parentShare) < 50, `a child takes after its parents (LIFE ${kid.LIFE})`);
  // MINDS.md's example: eating someone horrifies a high-LIFE onlooker, and impresses a low-LIFE, high-STRENGTH one.
  const eat = acts.acts.eat_person;
  const kind = { LIFE: 80, SHARING: 0, LOYALTY: 0, STRENGTH: 0 };
  const brute = { LIFE: -10, SHARING: 0, LOYALTY: 0, STRENGTH: 70 };
  expect(judged(eat, kind, 0, -4, 6, acts.bias) < -3, `a high-LIFE onlooker should think much worse of an eater (${judged(eat, kind, 0, -4, 6, acts.bias).toFixed(2)})`);
  expect(judged(eat, brute, 0, -4, 6, acts.bias) > 0, `a low-LIFE, high-STRENGTH onlooker should be a little impressed (${judged(eat, brute, 0, -4, 6, acts.bias).toFixed(2)})`);
  expect(judged(eat, kind, -4, -4, 6, acts.bias) < judged(eat, kind, 6, -4, 6, acts.bias), 'blame counts more against someone it hates than someone it loves');
  expect(Math.abs(bias(-1, -4, -4, 6, acts.bias) - acts.bias.hate) < 1e-9 && Math.abs(bias(-1, 6, -4, 6, acts.bias) - acts.bias.love) < 1e-9 && bias(-1, 0, -4, 6, acts.bias) === 1, 'bias: x hate at hateAt, x1 a stranger, x love at loveAt');
  expect(approval(acts.acts.give_food, { LIFE: 0, SHARING: 100, LOYALTY: 0, STRENGTH: 0 }) === 1, 'giving food is approved by one who lives to share');
  const worn = wear(kind, eat, acts.own.wear);
  expect(worn.LIFE === kind.LIFE - acts.own.wear && worn.STRENGTH === acts.own.wear, `doing it wears values towards it (${JSON.stringify(worn)})`);
  expect(valueWord(vd, 'LIFE', 80) !== '' && valueWord(vd, 'LIFE', 80) !== valueWord(vd, 'LIFE', -80), 'values have words, different at each end');
}

// Talking (MINDS.md step 3: talkMath.ts, and the memories' gossip queries).
{
  const t = minds.talk;
  const c = minds.chat;
  // Believing: more from a friend, never from one it can't stand, more when it already thinks the same way.
  const b = t.gossip.believe;
  expect(beliefChance(b, 5, 0, -3) > beliefChance(b, 0, 0, -3), 'a story from a friend is believed more readily');
  expect(beliefChance(b, b.never, 0, -3) === 0, "a story from someone it can't stand is never believed");
  expect(beliefChance(b, 0, -3, -3) > beliefChance(b, 0, 3, -3), 'something bad is believed more readily about someone it already dislikes');
  expect(beliefChance(b, 100, 0, -3) <= b.most, 'never more likely than most');
  // Retelling: weaker each time, bigger when exaggerated.
  expect(Math.abs(retold(-4, t.gossip.retell, false, t.gossip.exaggerateBy)) < 4, 'a story passed on counts less');
  expect(Math.abs(retold(-4, t.gossip.retell, true, t.gossip.exaggerateBy)) > Math.abs(retold(-4, t.gossip.retell, false, t.gossip.exaggerateBy)), 'exaggerated, it counts more');
  let v = -6;
  let hops = 0;
  while (Math.abs(v) >= t.gossip.minHeard && hops < 50) {
    v = retold(v, t.gossip.retell, false, 1);
    hops++;
  }
  expect(hops < 10, `gossip should die out after a few retellings (${hops})`);
  // Firmness: babies open, grown-ups set, less when hungry or unhappy, never outside min-1.
  const f = minds.firmness;
  expect(firmness(f, 0, 1, 0.7) < firmness(f, 40, 1, 0.7), 'babies are more open than grown-ups');
  expect(firmness(f, 40, 0.2, 0.7) < firmness(f, 40, 1, 0.7), 'hungry, it is less firm');
  expect(firmness(f, 40, 1, 0.1) < firmness(f, 40, 1, 0.7), 'unhappy, it is less firm');
  expect(firmness(f, 0, 0, 0) >= f.min && firmness(f, 99, 1, 1) <= 1, 'firmness stays between min and 1');
  expect(firmnessWord(f, 0) !== firmnessWord(f, 1), 'firmness has words');
  // Persuasion: moves towards the persuader, never past it, less when firm, not at all with no liking.
  expect(persuaded(0, 80, 6, 0.2, 1) > 0 && persuaded(0, 80, 6, 0.2, 1) <= 80, 'persuaded towards the persuader');
  expect(persuaded(78, 80, 6, 0, 1) === 80, 'never past the persuader');
  expect(persuaded(0, 80, 6, 0.9, 1) < persuaded(0, 80, 6, 0.1, 1), 'the firmer, the less it moves');
  expect(persuaded(0, 80, 6, 0, 0) === 0, "not at all by someone it doesn't like");
  // Reading the chat: names, claims, phrases.
  const people = [{ name: 'LINDA', near: 50 }, { name: 'DORAN ALDER', near: 20 }, { name: 'WREN THE QUIET WEAVER', near: 90 }, { name: 'WREN THE QUIET WEAVER 2', near: 10 }, { name: 'SMALL ONE', near: 5 }];
  expect(findName('linda refused me food', people, c.stopWords) === 'LINDA', 'a name in the message');
  expect(findName('alder is greedy', people, c.stopWords) === 'DORAN ALDER', 'a word of a name');
  expect(findName('wren the quiet weaver ate dave', people, c.stopWords) === 'WREN THE QUIET WEAVER', 'the whole name wins');
  expect(findName('wren ate dave', people, c.stopWords) === 'WREN THE QUIET WEAVER 2', 'several alike: the nearest');
  expect(findName('a small berry', people, c.stopWords) === null, "common words aren't names");
  expect(findClaim('LINDA REFUSED FOOD', c.claims)?.id === 'refused', "a claim's words");
  expect(findClaim('linda is a greedy hoarder!', c.claims)?.id === 'refused', 'any of its words, punctuation ignored');
  expect(findClaim('linda shares', c.claims)?.good === true, 'a good claim');
  expect(findPhrase('sharing is good, people', c.persuade.phrases)?.value === 'SHARING', 'a persuasion phrase');
  expect(!hasKeyword('date', ['ate']), 'whole words only');
  // The memories: heard, not seen; what can be told; deeds.
  addActKinds(minds.kinds, read('acts'));
  const m = new Memories(minds, social);
  m.add(dave, 'refusedMe', -3, 0);
  m.add(linda, 'chats', 5, 0);
  m.add(YOU, 'act:eat_person', -6, 0, { name: 'WREN' });
  const told = m.tellable(0, -1, t.gossip.minTell, () => false);
  expect(told?.about === YOU && told.memory.kind === 'act:eat_person', 'the strongest thing worth telling (not a running total like chats)');
  expect(m.tellable(0, -1, t.gossip.minTell, (a) => a === YOU)?.about === dave, 'skipping someone, the next strongest');
  m.add(linda, 'heardBad', -2, 0, { from: 'DAVE', story: 'EATS PEOPLE', act: 'eat_person', hops: 1 });
  expect(m.heard(linda, 'DAVE', 'EATS PEOPLE') && !m.heard(linda, 'WREN', 'EATS PEOPLE'), 'it knows who told it what');
  expect(m.reasons(linda, 0).some((r) => r.label === 'HEARD FROM DAVE: EATS PEOPLE'), 'gossip reads HEARD FROM {who}: {what}');
  expect(m.heardCount === 1, 'one heard memory');
  const back = new Memories(minds, social);
  back.load(m.save(nameOf), find, 0);
  expect(back.heard(linda, 'DAVE', 'EATS PEOPLE'), 'where gossip came from is saved and loaded');
  expect(m.deeds(linda, 0) === -2 && m.opinion(linda) === 3, 'deeds leave out running totals like chats');
  expect(m.has(dave, ['refusedMe']) && !m.has(dave, ['fedMe']), 'has: its own memories of a kind');
}

// Children growing up faster (population.json age.childSpeed; ageMath.ts).
{
  const pop = read('population');
  const speed: [number, number][] = pop.age.childSpeed;
  const YEAR = 365 * DAY;
  const grownAt = calendarFor(18, speed, YEAR) / YEAR;
  expect(Math.abs(grownAt - 5.4) < 0.05, `grown up after about 5.4 years of the calendar (${grownAt.toFixed(2)})`);
  expect(Math.abs(grownBy(0, 1 * YEAR, speed, YEAR) / YEAR - 4) < 1e-9, 'a baby is 4 after its first year');
  expect(Math.abs(grownBy(0, grownAt * YEAR, speed, YEAR) / YEAR - 18) < 1e-6, 'grown up (18) when calendarFor says');
  expect(Math.abs(grownBy(30 * YEAR, YEAR, speed, YEAR) / YEAR - 31) < 1e-9, 'grown-ups age a year a year');
  // In pieces or all at once, it comes out the same (a day at a time, or a closed game's month in one go).
  let bio = 0;
  for (let d = 0; d < 400; d++) bio = grownBy(bio, DAY, speed, YEAR);
  expect(Math.abs(bio - grownBy(0, 400 * DAY, speed, YEAR)) < 1, 'growing a day at a time = all at once');
  bio = 10 * YEAR;
  for (let d = 0; d < 800; d++) bio = grownBy(bio, DAY, speed, YEAR);
  expect(Math.abs(bio - grownBy(10 * YEAR, 800 * DAY, speed, YEAR)) < 1, 'across the 11 and 18 points too');
  expect(grownBy(5 * YEAR, YEAR, [[0, 1]], YEAR) === 6 * YEAR, 'with a speed of 1, a year a year');
}

// Hard times (hardtimes.json, MINDS.md 4.5): (need x chance) - guilt x (1 - desperation).
{
  const ht = read('hardtimes');
  const steal = (des: number) => hardScore(1, [des, 0.9], 0.7, des);
  expect(steal(0.8) > 0 && steal(0.3) === 0, `starving steals, well fed doesn't (${steal(0.8).toFixed(2)}, ${steal(0.3).toFixed(2)})`);
  expect(hardScore(1, [0.5], 0, 0.5) === score(1, [0.5]), 'no guilt: the usual score');
  expect(hardScore(1, [1], 5, 0) === 0, 'never below 0');
  expect(hardScore(1, [0.9, 0.9], 0.6, 1) === score(1, [0.9, 0.9]), 'fully desperate: guilt holds nothing back');
  expect(curve(ht.desperation, ht.below) === 0 && curve(ht.desperation, 0) === 1, 'desperation: none at hardtimes below, full at an empty heart');
  for (const k of ['search', 'move', 'trade', 'plead', 'steal', 'band']) expect(!!ht.choices[k]?.label && ht.choices[k].weight > 0, `hardtimes.json choice ${k} has a label and a weight`);
}

if (problems.length) {
  console.error(`check-minds: ${problems.length} problem(s):\n  ${problems.slice(0, 30).join('\n  ')}`);
  process.exit(1);
}
console.log('check-minds: memories OK (fading, stacking, running totals, sums, saving, older saves, chemistry); the brain\'s sums OK (curves, scores, picking among the best); values and acts OK (seeded, kinds, children, judging, bias, wearing, words); talking OK (believing, retelling, firmness, persuasion, reading the chat, heard memories); growing up faster OK (grown at 5.4 years, a day at a time = all at once); hard times OK (desperation, guilt, choices).');
