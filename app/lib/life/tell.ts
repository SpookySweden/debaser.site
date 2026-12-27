/**
 * A YEAR, TOLD: watches a village live and writes down the days that mattered, with why each choice was made. The rule:
 * every reason is read off the mind that made the choice, when it made it (its goal's own words, what it remembers of the
 * other one, its heart); nothing is explained afterwards. Where the minds kept no reason, the telling gives the facts and
 * stops. Pure, and the same seed tells the same year.
 */
import mindsData from './data/minds.json';
import type { GoneCause } from './core/shapes';
import { can, isBaby, isSmall } from './core/sim/ages';
import type { MindEvent } from './core/sim/MindLog';
import { VALUE_NAMES, valueWord, type ValuesData } from './core/sim/Values';
import type { Npc } from './core/world/Npc';
import { DAY_STEPS, Village } from './village';

type Kind = 'love' | 'hate' | 'theft' | 'share' | 'repay' | 'refused' | 'born' | 'gone' | 'arrived' | 'band' | 'insult' | 'moved' | 'taken-in' | 'expecting' | 'dead' | 'suitor' | 'sowed' | 'harvest' | 'seed' | 'store' | 'empty' | 'kept' | 'rations' | 'more' | 'winter' | 'parted' | 'sent-on' | 'set-out' | 'stays-on' | 'lesson' | 'for-child' | 'broke';
type Moment = { day: number; time: string; kind: Kind; who: string; to: string; text: string; odd?: boolean }; // odd = told before others of its kind
type Errand = { day: number; time: string; goal: string; reason: string };

/** How much each kind of moment matters, and the most of it a year's telling holds. */
const MATTERS: Record<Kind, { weight: number; most: number }> = {
  gone: { weight: 12, most: 8 },
  'taken-in': { weight: 12, most: 4 },
  born: { weight: 11, most: 6 },
  love: { weight: 10, most: 4 },
  suitor: { weight: 10, most: 2 },
  dead: { weight: 9, most: 4 },
  arrived: { weight: 9, most: 3 },
  expecting: { weight: 8, most: 3 },
  harvest: { weight: 11, most: 3 },
  sowed: { weight: 9, most: 2 },
  store: { weight: 8, most: 3 },
  seed: { weight: 8, most: 2 },
  kept: { weight: 7, most: 1 },
  empty: { weight: 7, most: 2 },
  parted: { weight: 10, most: 3 },
  'sent-on': { weight: 7, most: 2 },
  'set-out': { weight: 12, most: 2 },
  'stays-on': { weight: 10, most: 2 },
  lesson: { weight: 7, most: 2 },
  rations: { weight: 8, most: 2 },
  more: { weight: 8, most: 2 },
  winter: { weight: 6, most: 2 },
  moved: { weight: 9, most: 3 },
  theft: { weight: 8, most: 4 },
  hate: { weight: 7, most: 4 },
  share: { weight: 6, most: 3 },
  refused: { weight: 5, most: 3 },
  'for-child': { weight: 9, most: 4 },
  broke: { weight: 6, most: 2 },
  insult: { weight: 5, most: 2 },
  repay: { weight: 4, most: 2 },
  band: { weight: 4, most: 2 },
};
const MOST = 28;
const LOYAL_FROM = 15; // minds.json: from here on somebody stands by their own
const A_SEASON = 3; // every season is heard from: this many of its days at least, when it has them

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SEASONS = ['Winter', 'Spring', 'Summer', 'Autumn'];
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/** What a memory of somebody says, in words: the one who remembers (a) and the one remembered (b). */
const MEMORY: Record<string, (a: string, b: string, way: 1 | -1) => string> = {
  chats: (a, b, way) => (way > 0 ? `${a} and ${b} had got on well` : `${a} and ${b} had not got on`),
  fedMe: (a, b) => `${b} had fed ${a}`,
  iFedThem: (a, b) => `${a} had fed ${b}`,
  repaidMe: (a, b) => `${b} had paid ${a} back for a kindness`,
  stoleFromMe: (a, b) => `${b} had stolen food from ${a}`,
  bandMate: (a, b) => `${b} had stood with ${a} in hard times`,
  refusedMe: (a, b) => `${b} had refused ${a} food`,
  swapped: (a, b) => `${b} had swapped food with ${a}`,
  noSwap: (a, b) => `${b} wouldn't swap food with ${a}`,
  ateInFront: (a, b) => `${b} had eaten in front of ${a} when ${a} was hungry`,
  wokeMe: (a, b) => `${b} had woken ${a} up`,
  parent: (a, b) => `${b} is ${a}'s parent`,
  child: (a, b) => `${b} is ${a}'s child`,
  heardBad: (a, b) => `${a} had heard bad things of ${b}`,
  heardGood: (a, b) => `${a} had heard good things of ${b}`,
  deepTalk: (a, b) => `${a} and ${b} had talked deeply`,
  lied: (a, b) => `${b} had lied to ${a}`,
  liedAboutMe: (a, b) => `${b} had told lies about ${a}`,
  toldOnMe: (a, b) => `${b} had told on ${a}`,
  turnedDown: (a, b) => `${b} had turned ${a} down`,
  insulted: (a, b) => `${b} had insulted ${a}`,
  tookMeIn: (a, b) => `${b} had let ${a} live by their store`,
  turnedAway: (a, b) => `${b} had not let ${a} live by their store`,
  putMeOut: (a, b) => `${b} had put ${a} out of their store`,
  tookAnyway: (a, b) => `${b} had taken food with them when they left ${a}'s store`,
  keptMyGround: (a, b) => `${b} had kept the ground ${a} worked`,
  ateMore: (a, b) => `${b} had eaten more of what they both lived by than was said`,
  tradedWithMe: (a, b) => `${b} had traded ${a} food`,
  'act:give_food': (a, b) => `${a} had seen ${b} share food`,
  'act:refuse_food': (a, b) => `${a} had seen ${b} turn the hungry away`,
  'act:steal_food': (a, b) => `${a} had seen ${b} steal`,
};

const DEATHS: Partial<Record<GoneCause, string>> = {
  starved: 'starved',
  crowding: 'died: there were too many here, and nobody looked after them',
  old: 'died of old age',
  left: 'left: it was too crowded here',
  hungry: 'left to find food',
};

/** Why somebody took a child in, or didn't: Raising's words, for the reader (a = they, c = the child, d = the one who went). */
const TAKING: Record<string, (a: string, c: string, d: string) => string> = {
  'MY CHILD': (a, c) => `${c} was ${a}'s own child`,
  'MY OWN BLOOD': (a, c) => `${c} was ${a}'s own blood`,
  'FOND OF THE CHILD': (a, c) => `${a} was fond of ${c}`,
  'FOR THE PARENT': (a, c, d) => `${a} had cared for ${d}`,
  'A LIFE IS A LIFE': (a) => `${a} holds that no life should be let go`,
  'THERE IS ENOUGH TO SHARE': (a) => `${a} holds that what there is should be shared`,
  STARVING: (a) => `${a} was starving`,
  'HANDS FULL': (a) => `${a} was carrying another`,
  'NO LOVE FOR THE PARENT': (a, c, d) => `${a} had never liked ${d}`,
  'ONE LIFE LESS IS NOTHING': (a) => `one life less was nothing to ${a}`,
  'ONE MORE MOUTH': (a) => `${a} saw one more mouth to feed`,
  'IT WAS NOTHING TO THEM': (a) => `it was nothing to ${a}`,
};

/** Why a store was shared, or wasn't: Farming's words, for the reader (a = whose store, b = who asked). */
const LETTING: Record<string, (a: string, b: string) => string> = {
  'FOND OF THEM': (a, b) => `${a} was fond of ${b}`,
  'NO LOVE FOR THEM': (a, b) => `${a} had no love for ${b}`,
  'THERE IS ENOUGH TO SHARE': (a) => `${a} holds that what there is should be shared`,
  'KEEPS WHAT IS THEIRS': (a) => `${a} holds that everybody should keep their own`,
  'A LIFE IS A LIFE': (a) => `${a} holds that no life should be let go`,
  'ONE LIFE LESS IS NOTHING': (a) => `one life less was nothing to ${a}`,
  'THEY KNOW THE LAND': (a, b) => `${b} knows how to work the land`,
  'SOMEBODY THERE CANNOT STAND THEM': (a, b) => `somebody else who lived by it could not stand ${b}`,
  'HARDLY KNEW THEM': (a, b) => `${a} had no reason to do it for ${b}`,
  'IT WOULD NOT LAST': () => 'it would not have lasted until the next harvest',
  'DREADS THE LEAN MONTHS': (a) => `${a} dreaded the lean months`,
  'HAD NOBODY LEFT': (a) => `${a} had been alone too long`,
  'TWO HANDS MORE': (a) => `${a} could use two hands more`,
  'THEIR SEED': (a) => `${a} wanted the seed`,
  'THEY WOULD WORK FOR IT': (a, b) => `${b} would work for it`,
};

/** What holds somebody at an empty hearth, or pulls them away from it: Farming's words, for the reader. */
const HOLDING: Record<string, (a: string) => string> = {
  'A FIELD SOWN': (a) => `${a} had a field sown`,
  'BREAD TO STAY FOR': (a) => `${a} had bread there, and dreaded being without`,
  'DREADS THE ROAD': (a) => `${a} dreaded the road`,
  'HAD NOBODY LEFT': (a) => `${a} had been alone too long`,
  'THE BREAD WOULD NOT LAST': (a) => `${a} did not think the bread there was would last`,
};
const holding = (why: string, a: string): string => (/^THE GRAVE OF /.test(why) ? `${nice(why.slice(13))} was buried there` : (HOLDING[why] ?? (() => why.toLowerCase()))(a));

/** What took the most of a crop, in words. */
const HURTS: Record<string, string> = { dry: 'drought', wet: 'standing water', weeds: 'weeds', frost: 'frost', standing: 'birds, while it stood ripe' };

const nice = (name: string): string => name.charAt(0) + name.slice(1).toLowerCase();
const number = (n: number): string => WORDS[n] ?? String(n);
const list = (parts: string[]): string => (parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`);
/** `X and Y had got on well`, `X and Y had talked deeply` -> `X and Y had got on well and talked deeply`. */
const folded = (parts: string[]): string[] =>
  parts.reduce<string[]>((out, p) => {
    const both = /^\S+ and \S+ had /.exec(p)?.[0];
    const i = both ? out.findIndex((o) => o.startsWith(both)) : -1;
    if (i < 0) return [...out, p];
    return out.map((o, k) => (k === i ? `${o} and ${p.slice(both!.length)}` : o));
  }, []);
const signed = (n: number): string => (n > 0 ? `+${Math.round(n)}` : String(Math.round(n)));
const times = (n: number): string => (n <= 1 ? '' : n === 2 ? ' (twice)' : ` (${number(n)} times)`);

export class Teller {
  readonly moments: Moment[] = [];
  private readonly late: Moment[] = []; // told after the next one
  private readonly names = new Map<string, string>();
  private readonly byName = new Map<string, Npc>();
  private readonly byId = new Map<string, Npc>(); // everybody there ever was, the gone too
  private readonly goals = new Map<string, MindEvent>(); // each one's latest goal of each kind: `id kind`
  private readonly errands = new Map<string, Errand[]>();
  private readonly events = new Map<number, { day: number; type: string }>();
  private asking: { by: string; of: string; day: number; time: string; said: Moment } | null = null; // the last time somebody asked for their dead too
  private readonly told = new Set<string>();
  private readonly turnedOff = new Set<string>(); // who of this world was sent on from another door
  private readonly deaths = new Map<string, number>(); // who went on which day
  private readonly widowed = new Map<Npc, Npc>(); // whose partner went, and who that was
  private readonly grudges = new Map<string, { said: string; weighed: string }>(); // the reason given for a hatred, and the one that weighed most
  private readonly start: { npc: Npc; age: number; values: Record<string, number>; love: string | null }[];
  private readonly counts: Record<string, number> = {};
  private readonly plates: { day: number; to: string; by: string; fed: boolean }[] = []; // who was given food, or refused it, by whom
  private readonly turns = new Map<string, { people: number; bearing: number; days: number; seed: boolean }>(); // each season's first morning

  constructor(readonly village: Village) {
    for (const npc of village.everyone) this.meet(npc);
    this.start = village.everyone.map((npc) => ({ npc, age: this.age(npc), values: { ...village.social.valuesOf(npc) }, love: npc.partner?.data.name ?? null }));
    village.worldEvents.on('npc-added', (npc: Npc) => this.meet(npc));
    village.worldEvents.on('note', (text: string, who: string[]) => this.noted(text, who));
    village.brain.log.on((e) => this.heard(e));
    village.worldEvents.on('food-picked', () => (this.counts.picked = (this.counts.picked ?? 0) + 1));
    this.look();
    village.clock.on('day', () => this.look());
  }

  // The first morning of each season: how many live here, and how much of the ground bears food.
  private look(): void {
    const s = this.turn(this.village.clock.day);
    if (this.turns.has(s)) return;
    const { days, seed } = this.village.farming.stock();
    this.turns.set(s, { people: this.village.everyone.length, bearing: this.village.foodSpots.filter((f) => this.village.hasFood(f)).length, days, seed: seed > 0 });
  }

  private meet(npc: Npc): void {
    this.names.set(npc.id, nice(npc.data.name));
    this.byName.set(npc.data.name, npc);
    this.byId.set(npc.id, npc);
  }

  private age(npc: Npc): number {
    return this.village.clock.yearsSince(npc.birth ?? this.village.clock.now);
  }

  private get now(): { day: number; time: string } {
    return { day: this.village.clock.day, time: this.village.clock.timeText() };
  }

  private add(kind: Kind, who: string, to: string, text: string, odd = false): void {
    this.counts[kind] = (this.counts[kind] ?? 0) + 1;
    this.moments.push({ ...this.now, kind, who, to, text, odd }, ...this.late.splice(0));
  }

  private heart(npc: Npc): string {
    return `${Math.round((100 * npc.life.value) / Math.max(1, npc.life.max))}%`;
  }

  // Why `a` thinks what it does of `b`, from its own memories: the strongest ones that pull that way.
  private because(a: Npc, b: Npc, way: 1 | -1, most = 3, not: readonly string[] = []): string {
    const [x, y] = [nice(a.data.name), nice(b.data.name)];
    const all = a.memories.reasons(b, this.village.clock.elapsed); // (best liked first)
    const parts = (way > 0 ? all : all.reverse())
      .filter((r) => Math.sign(r.n) === way && MEMORY[r.kind] && !not.includes(r.kind))
      .slice(0, most)
      .map((r) => `${MEMORY[r.kind](x, y, way)}${r.kind === 'chats' ? '' : times(r.count)}`);
    return list(folded(parts));
  }

  // One kind of memory of somebody, in words (the dead's too: by name).
  private memory(kind: string, x: string, y: string, way: 1 | -1, count = 1): string {
    const say = MEMORY[kind];
    return say ? `${say(x, y, way)}${kind === 'chats' ? '' : times(count)}` : '';
  }

  // Why `a` can't stand `b`: the reason it gives, and the one that weighs most, from its own mind (Social.grudge).
  private grudge(a: Npc, b: Npc, g = this.village.social.grudge(a, b)): string {
    if (!g) return '';
    const [x, y] = [nice(a.data.name), nice(b.data.name)];
    const count = (kind: string) => a.memories.reasons(b, this.village.clock.elapsed).find((r) => r.kind === kind)?.count ?? 1;
    const said = this.memory(g.said, x, y, -1, count(g.said));
    const weighed = this.memory(g.weighed, x, y, -1, count(g.weighed));
    if (!said || !weighed) return '';
    const all = a.memories.reasons(b, this.village.clock.elapsed).filter((r) => r.n < 0).length;
    return g.said === g.weighed ? ` Asked why, ${x} says that ${said}, and ${all > 1 ? 'that is what weighed most' : 'there was nothing more to it'}.` : ` Asked why, ${x} says that ${said}. What weighed most was that ${weighed}.`;
  }

  // What somebody was to one still bound to them.
  private tie(npc: Npc, id: string): string {
    const d = npc.dead.find((o) => o.id === id);
    if (!d) return '';
    const [x, y] = [nice(npc.data.name), nice(d.name)];
    const what = { partner: `${y} had been ${x}'s partner`, child: `${y} had been ${x}'s child`, parent: `${y} had been ${x}'s parent`, friend: '' }[d.tie];
    const why = d.why.filter((r) => r.kind !== 'parent' && r.kind !== 'child').map((r) => this.memory(r.kind, x, y, 1, r.count)).filter(Boolean).slice(0, 2);
    const loyal = this.village.social.valuesOf(npc).LOYALTY;
    // (Said only of the loyal, where it is part of why: "doesn't care about loyalty" beside a visit to the dead reads as a slip.)
    return ` ${list(folded([what, ...why].filter(Boolean)))}.${loyal >= LOYAL_FROM ? ` ${x} ${this.holds('LOYALTY', loyal)} (${signed(loyal)}).` : ''}`;
  }

  private daysDead(e: MindEvent): string {
    const days = Number(e.detail?.days ?? 0);
    return days < 1 ? 'less than a day' : days === 1 ? 'a day' : `${number(days)} days`;
  }

  // ---------- what is noticed as it happens ----------

  private heard(e: MindEvent): void {
    const who = this.names.get(e.actor);
    const { day, time } = this.now;
    if (e.type === 'gone') this.deaths.set(e.actor, day);
    if (e.type !== 'goal-dropped' && e.type !== 'goal-added' && e.type !== 'memory') this.events.set(e.id, { day, type: e.type });
    if (!who) return;
    const npc = this.village.everyone.find((n) => n.id === e.actor);
    const other = this.village.everyone.find((n) => n.id === e.target);
    const to = other ? nice(other.data.name) : '';
    if (e.type === 'visited-dead' && npc) {
      const dead = this.names.get(e.target ?? '') ?? '';
      const item = String(e.detail?.item ?? '').toLowerCase();
      if (item) this.counts['kept food'] = (this.counts['kept food'] ?? 0) + 1;
      // (Told the first time, and the first time they leave food.)
      const key = `${e.actor} ${e.target} ${item ? 'share' : 'visit'}`;
      if (this.told.has(key) || (!item && this.told.has(`${e.actor} ${e.target} share`))) return;
      this.told.add(key);
      const did = item ? `took ${item === 'apple' ? 'an apple' : item} to where ${dead} had lived, and left ${item === 'berries' ? 'them' : 'it'} there for ${dead}` : `went to where ${dead} had lived, and stayed a while`;
      this.add('dead', who, dead, `${this.aged(npc)} ${did}. ${dead} had been dead ${this.daysDead(e)}.${item ? ` ${who}'s own heart was ${this.heart(npc)} full.` : ''}${this.tie(npc, e.target ?? '')}`);
    } else if (e.type === 'counted-in' && npc && other) {
      const dead = nice(String(e.detail?.dead ?? ''));
      const key = `${e.actor} ${dead} counted`;
      if (this.told.has(key)) return;
      this.told.add(key);
      this.add('dead', who, dead, `${this.aged(npc)} asked ${this.aged(other)} for food, and asked for ${dead} too. ${dead} had been dead ${this.daysDead(e)}.`);
      const said = this.moments.filter((m) => m.kind === 'dead').pop()!;
      this.asking = { by: e.actor, of: e.target ?? '', day, time, said };
    } else if (e.type === 'let-go' && npc) {
      const visits = Number(e.detail?.visits ?? 0);
      const dead = this.names.get(e.target ?? '') ?? '';
      if (visits) this.add('dead', who, dead, `${who} let ${dead} go, ${this.daysDead(e)} after the death. ${who} had been to where ${dead} lived ${visits === 1 ? 'once' : visits === 2 ? 'twice' : `${number(visits)} times`}.`);
    } else if (e.type === 'turned-down' && npc && other) {
      const dead = nice(String(e.detail?.dead ?? ''));
      this.add('suitor', who, to, `${to} and ${who} would have fallen in love: ${to} thought ${this.opinion(other, npc)} of ${who}, and ${who} thought ${this.opinion(npc, other)} of ${to}. But ${who} turned ${to} down. ${dead} had been dead ${this.daysDead(e)}, and ${who} was still with them.`);
    } else if (e.type === 'hates' && e.target) this.grudges.set(`${e.actor} ${e.target}`, { said: String(e.detail?.said), weighed: String(e.detail?.weighed) });
    else if (e.type === 'goal-added' && e.goal) {
      this.goals.set(`${e.actor} ${e.goal}`, e);
      this.counts[`goal ${e.goal}`] = (this.counts[`goal ${e.goal}`] ?? 0) + 1;
      const mine = this.errands.get(who) ?? [];
      mine.push({ day, time, goal: e.goal, reason: e.reason });
      this.errands.set(who, mine);
    } else if (e.type === 'gave-food' && npc && other) {
      const item = String(e.detail?.item ?? 'food').toLowerCase();
      this.gave(npc, other, item);
      const small = nice(String(e.detail?.for ?? ''));
      if (small) this.add('for-child', to, small, `${this.aged(other)} asked ${this.aged(npc)} for food for ${small}, and ${who} gave them ${item === 'apple' ? 'an apple' : item}.`);
    } else if (e.type === 'broke-ration' && npc) {
      this.add('broke', who, '', `${this.aged(npc)} ${e.detail?.seed ? 'opened the seed that had been kept back' : 'broke their own ration'}, with a heart ${this.heart(npc)} full${e.detail?.sooner ? ", sooner than take another's" : ''}.`);
    }
    else if (e.type === 'refused-food' && npc && other) {
      this.plates.push({ day, to, by: who, fed: false });
      const small = nice(String(e.detail?.for ?? ''));
      // (Said already how it was asked: the answer goes with it.)
      const q = this.asking;
      if (q?.by === e.target && q?.of === e.actor && q?.day === day && q?.time === time) {
        q.said.text += ` ${who} said no.`;
        this.counts.refused = (this.counts.refused ?? 0) + 1;
        this.asking = null;
        return;
      }
      const spare = this.because(npc, other, -1, 2);
      this.add(small ? 'for-child' : 'refused', who, to, `${this.aged(other)} asked ${this.aged(npc)} for food${small ? ` for ${small}` : ''}, with a heart ${this.heart(other)} full, and ${who} said no.${spare ? ` What ${who} held against ${to}: ${spare}.` : ` ${who}'s own heart was ${this.heart(npc)} full.`}`);
    } else if (e.type === 'insult' && npc && other) {
      this.add('insult', who, to, `${this.aged(npc)} insulted ${this.aged(other)} to their face.${this.grudge(npc, other)}`);
    } else if (e.type === 'gone') this.gone(who, e);
    else if (e.type === 'expecting' && npc?.pregnant && other) this.add('expecting', who, to, `${who} and ${to} were expecting a child, ${who} to carry it until ${this.month(npc.pregnant.due)}. ${this.reckoned(npc)}`);
    else if (e.type === 'took-in' && npc && other) {
      const from = String(e.detail?.from ?? '');
      this.add('taken-in', who, to, e.reason === 'MY CHILD' && from ? `With ${nice(from)} gone, ${who} was left to raise ${this.aged(other)} alone.` : `${from ? `With ${nice(from)} gone, ` : `Nobody had been raising ${to}: `}${who} took ${this.aged(other)} in. ${(TAKING[e.reason] ?? (() => ''))(who, to, nice(from)).replace(/^./, (c) => c.toUpperCase())}.`);
    } else if (e.type === 'left-alone' && npc) {
      const from = nice(String(e.detail?.from ?? ''));
      const why = String(e.detail?.why ?? '').split('; ').filter(Boolean).map((w) => w.split(': ')).map(([n, r]) => (TAKING[r] ?? (() => r.toLowerCase()))(nice(n), who, from));
      this.add('taken-in', who, '', `With ${from} gone, nobody took ${this.aged(npc)} in${why.length ? `: ${list(why)}` : ': there was nobody left to'}.`);
    }
    else if (e.type === 'born' && npc) {
      const [a, b] = npc.parents.map(nice);
      const from = e.causedBy === null ? undefined : this.events.get(e.causedBy);
      const cares = npc.parents.map((p) => this.byName.get(p)).filter((p): p is Npc => !!p && this.village.everyone.includes(p));
      this.add('born', who, a, `${who} was born to ${a} and ${b}${from?.type === 'expecting' ? `, expected since ${this.date(from.day)}` : ''}. The village is ${number(this.village.everyone.length)} now.${npc.parents.filter((p) => !cares.some((n) => n.data.name === p)).map((p) => ` ${nice(p)} was gone by then.`).join('')}${cares.length === 2 ? ` ${a}'s heart was ${this.heart(cares[0])} full that day and ${b}'s ${this.heart(cares[1])}.` : ''}`);
    } else if (e.type === 'arrived' && npc && e.detail?.with) this.arm(who, npc);
    else if (e.type === 'arrived' && npc) this.add('arrived', who, '', `A stranger came in off the open ground: ${who}, aged ${this.age(npc)}.${this.seen(e)}${e.detail?.by ? ` ${nice(String(e.detail.by))} let them stay: ${this.letting(String(e.detail.why), nice(String(e.detail.by)), who, true)}.` : ' There was nobody to ask.'}`);
    else if (e.type === 'band' && npc && other) this.add('band', who, to, `${who} and ${to} agreed to share whatever they found. ${who}'s heart was ${this.heart(npc)} full, ${to}'s ${this.heart(other)}.`);
    else if (npc && this.farmed(e, npc, who, to, other)) return;
    else if (e.type === 'moved' && this.village.sites.length > 2) this.add('moved', who, '', `${who} went to live at ${this.village.sites.filter((s) => s.id === e.detail?.to).map((s) => nice(s.name))[0] ?? 'another village'}.`);
  }

  // What could be seen of a stranger at the door, and what they offered.
  private seen(e: MindEvent): string {
    const n = (k: string) => Number(e.detail?.[k] ?? 0);
    if (e.detail?.heart === undefined) return '';
    const sack = [...(n('food') ? [`${n('food')} measure${n('food') === 1 ? '' : 's'} of food`] : []), ...(n('seed') ? [`${n('seed')} of seed`] : [])];
    const offers = String(e.detail?.offers ?? '').split(', ').filter(Boolean).map((o) => ({ seed: 'the seed', work: 'to work for their keep', outside: 'to live by no store there' })[o] ?? o);
    return ` They carried ${sack.length ? list(sack) : 'nothing'}, and had a heart ${n('heart')}% full.${offers.length ? ` They offered ${list(offers)}.` : ''}`;
  }

  // The small child a stranger brought: told with the stranger.
  private arm(child: string, npc: Npc): void {
    const m = [...this.moments].reverse().find((o) => o.kind === 'arrived' && o.who === nice(npc.parents[0] ?? ''));
    this.counts.arrived = (this.counts.arrived ?? 0) + 1;
    if (m) m.text += ` ${m.who} had a child along: ${child}, ${this.age(npc) < 1 ? 'not yet one' : `aged ${this.age(npc)}`}.`;
  }

  // What somebody makes of the bread there will be, with a child more.
  private reckoned(npc: Npc): string {
    const lasts = Math.round(100 * this.village.farming.lasts(npc, 1, true));
    return `By what ${nice(npc.data.name)} knew of the village's stores and fields, there would be bread enough for ${lasts >= 100 ? 'all' : `${lasts}%`} of the next lean months.`;
  }

  private letting(why: string, a: string, b: string, stranger = false): string {
    // (A stranger asks for the village's bread, not a store's.)
    if (stranger && why === 'IT WOULD NOT LAST') return `${a} did not think the bread there was would last the lean months with one more`;
    return (LETTING[why] ?? (() => why.toLowerCase()))(a, b);
  }

  private readonly sown = new Map<number, number>(); // the day each store last had a strip sown

  // What the land and the stores brought. True = it was about them.
  private farmed(e: MindEvent, npc: Npc, who: string, to: string, other: Npc | undefined): boolean {
    const n = (k: string) => Number(e.detail?.[k] ?? 0);
    const keepers = (id: number) => (this.village.farming.stores.find((s) => s.id === id)?.keepers ?? []).map((k) => nice(k.data.name));
    if (e.type === 'sowed') {
      // (Told once a sowing: the first strip of it.)
      const last = this.sown.get(n('store'));
      const { day } = this.now;
      this.counts.strips = (this.counts.strips ?? 0) + 1;
      this.sown.set(n('store'), day);
      if (last !== undefined && day - last < 60) return true;
      const first = this.sown.size === 1 && last === undefined;
      this.add('sowed', who, '', `${this.aged(npc)} sowed ${first ? 'the first strip anybody had sown here' : 'a strip'}: ${n('seed')} measures of seed. ${who} believed that one sown gives ${n('hope').toFixed(1)} back, and dreaded the lean months (${n('dread')}%).`, first);
    } else if (e.type === 'harvest') {
      const by = keepers(n('store'));
      const back = n('sown') ? n('got') / n('sown') : 0;
      const lost = n('lost') > 0 && n('lost') >= n('got') * 0.15 ? ` ${HURTS[String(e.detail?.worst)].replace(/^./, (c) => c.toUpperCase())} had taken ${n('lost')} more.` : '';
      this.add('harvest', who, '', `${list(by) || who} had the harvest in, from ${number(n('strips'))} strip${n('strips') === 1 ? '' : 's'}: ${n('got')} measures for ${n('sown')} sown, ${back.toFixed(1)} for one.${lost}${n('damp') >= 50 ? ' It came in wet.' : ''} They kept ${n('seed')} back for seed.${n('mouths') ? ` What was left would feed the ${number(n('mouths'))} who eat from that store for ${n('days') === 1 ? 'a day' : `${n('days') ? number(n('days')) : 'no'} days`}.` : ''}`);
    } else if (e.type === 'ate-seed') this.add('seed', who, to, `${this.aged(npc)} ${other ? `took from the seed kept back for next year, for ${this.aged(other)}` : 'ate from the seed kept back for next year'}. There were ${n('left')} measures of it left, and ${other ? to : who}'s own heart was ${this.heart(other ?? npc)} full.`);
    else if (e.type === 'store-empty') this.add('empty', who, '', `${this.aged(npc)} took the last there was in their store.${n('mouths') ? ` ${number(n('mouths')).replace(/^./, (c) => c.toUpperCase())} had been living by it.` : ''}`);
    else if (e.type === 'rationed') this.add('rations', who, '', `${this.aged(npc)} said that the store would not last. It held enough for ${n('days') === 1 ? 'a day' : `${number(n('days'))} days`}, and ${who} reckoned on ${number(n('ahead'))} more before the bushes fed them again. ${n('grown') > 1 ? 'The grown-ups agreed to eat from it' : `${who} would eat from it`} only with a heart under ${n('said')}% full.`);
    else if (e.type === 'sent-on') {
      const kids = n('kids');
      if (e.detail?.name) this.turnedOff.add(nice(String(e.detail.name)));
      this.add('sent-on', who, '', `${e.detail?.name ? nice(String(e.detail.name)) : 'A stranger'} came by${kids ? ` with ${kids === 1 ? 'a child' : `${number(kids)} children`}` : ''} and asked ${this.aged(npc)} if they could stay.${this.seen(e)}${n('alone') >= 50 ? ` ${who} had been alone a long time (${n('alone')}%).` : ''} ${who} sent them on: ${this.letting(e.reason, who, 'them', true)}.`, n('alone') >= 50);
    } else if (e.type === 'set-out') {
      const along = String(e.detail?.with ?? '').split(', ').filter(Boolean).map(nice);
      const took = [...(n('took') ? [`${n('took')} measure${n('took') === 1 ? '' : 's'} of food`] : []), ...(n('seed') ? [`${n('seed')} of seed`] : [])];
      this.add('set-out', who, '', `${this.aged(npc)} shut the door and set off to look for people${along.length ? `, and ${list(along)} went too` : ''}. ${holding(e.reason, who).replace(/^./, (c) => c.toUpperCase())}. ${along.length ? 'They' : who} took ${took.length ? list(took) : 'nothing, for there was nothing to take'}${n('left') >= 1 ? `, and left ${n('left')} behind` : ''}.${e.detail?.held ? ` What had held them until then: ${holding(String(e.detail.held), who)}.` : ''}`);
    } else if (e.type === 'stays-on') {
      this.add('stays-on', who, '', `${this.aged(npc)} had been alone a long time (${n('alone')}%), and did not leave: ${holding(e.reason, who)}.`);
    } else if (e.type === 'taken-in') {
      this.add('arrived', who, to, `${this.aged(npc)} came to another door, and asked to stay.${this.seen(e)} ${other ? `${to} let them: ${this.letting(e.reason, to, who, true)}` : 'There was nobody left there to ask'}.`);
    } else if (e.type === 'lesson') {
      const why = { 'WENT HUNGRY': 'had gone hungry', 'FEARED TO GO HUNGRY': 'had feared that the store would not last', 'AN EASY WINTER': 'had come through an easy winter' }[e.reason] ?? 'had come through the lean months well';
      this.add('lesson', who, '', `${this.aged(npc)} ${why}, and would lay by for ${number(n('plans'))} days from now on, not ${number(n('before'))}.`);
    } else if (e.type === 'parted' && other) {
      const out = e.reason === 'PUT OUT';
      const kids = String(e.detail?.kids ?? '').split(', ').filter(Boolean).map(nice);
      const head = nice(String(e.detail?.head ?? ''));
      const how = String(e.detail?.how);
      const away = !n('held') || (how !== 'NOTHING' && !n('took')) ? 'There was nothing to share out.' : how === 'NOTHING' ? `${head} would give them nothing, and they took nothing.` : how === 'TAKEN' ? `${head} would give them nothing. ${who} took ${n('took')} measures anyway.` : `They were given their share: ${n('took')} measures.`;
      const [strips, standing] = [n('ground'), n('standing')];
      const field = `${strips === 1 ? 'the strip' : `the ${number(strips)} strips`} ${who} had worked${standing ? `${strips > standing ? `, ${number(standing)} of them` : ','} with a crop on ${standing === 1 ? 'it' : 'them'}` : ''}`;
      const ground = !strips ? '' : n('theirs') ? ` ${who} kept ${field}.` : ` ${head} would not let them have ${field}.`;
      this.add('parted', who, to, `${out ? `${who} was put out of the store they shared with ${to}` : `${who} would not live by the same store as ${to} any longer, and left it`}${kids.length ? `, and ${list(kids)} went too` : ''}.${out ? this.grudge(other, npc) : this.grudge(npc, other)} ${away}${ground}`, how === 'TAKEN');
    } else if (e.type === 'took-more') {
      const saw = String(e.detail?.saw ?? '').split(', ').filter(Boolean).map(nice);
      this.add('more', who, to, `${this.aged(npc)} ate from the store with a heart ${n('heart')}% full. It had been said that they would wait until ${n('said')}%. ${saw.length ? `Seen by ${list(saw)}.` : 'Nobody saw.'}`, saw.length > 0);
    } else if (e.type === 'winter') this.add('winter', who, '', `${this.aged(npc)} had reckoned with ${number(n('knew'))} days a year when the bushes don't feed them. It had been ${number(n('was'))}. From now on ${who} would reckon with ${number(n('now'))}.`);
    else if (e.type === 'gleaned') this.add('kept', who, '', `${this.aged(npc)} went out for the seed of wild grass, and began a store with it.`);
    else if (e.type === 'laid-by') this.add('kept', who, '', `${this.aged(npc)} began a store of dried fruit, dreading the lean months (${n('dread')}%).`);
    else if (e.type === 'inherited') {
      const from = String(e.detail?.from ?? '');
      this.add('kept', who, '', from ? `With ${nice(from)} gone, the store was ${who}'s: ${n('left')} measures.` : `${this.aged(npc)} found a store that nobody kept any more, with ${n('left')} measures in it, and took it.`);
    } else if ((e.type === 'shared-store' || e.type === 'turned-away') && other) {
      const yes = e.type === 'shared-store';
      const why = this.letting(e.reason, who, to);
      this.counts[yes ? 'let in' : 'turned away'] = (this.counts[yes ? 'let in' : 'turned away'] ?? 0) + 1;
      this.add('store', who, to, `${this.aged(other)} asked ${this.aged(npc)} to let them live by their store, which held ${n('holds')} measures. ${who} said ${yes ? 'yes' : 'no'}: ${why}.`, yes);
    } else return false;
    return true;
  }

  private gave(npc: Npc, other: Npc, item: string): void {
    const [who, to] = [nice(npc.data.name), nice(other.data.name)];
    this.plates.push({ day: this.now.day, to, by: who, fed: true });
    const goal = this.village.brain.goals(npc)[0];
    if (goal?.kind === 'share' && goal.target === other.id) {
      const sharing = this.village.social.valuesOf(npc).SHARING;
      this.add('share', who, to, `${this.aged(npc)} saw that ${this.aged(other)} was going hungry (a heart ${this.heart(other)} full, and nothing to eat) and took them ${item}, unasked. ${who} ${this.holds('SHARING', sharing)} (${signed(sharing)}), and thought ${this.opinion(npc, other)} of ${to}.`);
    } else if (goal?.kind === 'repay' && goal.target === other.id) this.add('repay', who, to, `${this.aged(npc)} brought ${this.aged(other)} ${item} to pay back a kindness: ${to} had fed ${who} before.`);
  }

  private opinion(a: Npc, b: Npc): string {
    const n = a.impressionOf(b);
    return `${n >= 4 ? 'the world' : n >= 1 ? 'well' : n > -1 ? 'nothing much' : 'badly'} (${signed(n)})`;
  }

  private gone(who: string, e: MindEvent): void {
    // (Whoever shut the door is told of already.)
    if (e.causedBy !== null && this.events.get(e.causedBy)?.type === 'set-out') {
      this.counts.gone = (this.counts.gone ?? 0) + 1;
      // (In a world with other doors: every one of them was shut.)
      if (this.turnedOff.has(who)) this.moments.push({ ...this.now, kind: 'gone', who, to: '', text: `${who} had been sent on from every door there was, and went out of this world. Nothing more is known of them here.` });
      return;
    }
    const cause = String(e.detail?.cause ?? 'other') as GoneCause;
    const from = e.causedBy === null ? undefined : this.events.get(e.causedBy);
    const since = from?.type === 'starving' ? ` Their heart had been under half full since ${this.date(from.day)}.` : '';
    const mourners = this.village.mourning.caredFor(e.actor).map((n) => nice(n.data.name));
    const npc = this.byId.get(e.actor)!;
    if (npc.partner) this.widowed.set(npc.partner, npc);
    const by = npc.carer && this.village.everyone.includes(npc.carer) ? ` ${nice(npc.carer.data.name)} had been ${isBaby(npc) ? 'carrying' : 'raising'} them.` : '';
    this.add('gone', who, '', `${this.aged(npc, true)} ${DEATHS[cause] ?? 'was gone'}.${npc.pregnant ? ` They were carrying a child, which would have come in ${this.month(npc.pregnant.due)}.` : ''}${by}${since}${this.lastWeek(who)}${mourners.length ? ` ${list(mourners)} had cared for them.` : ''}`);
  }

  // Who fed somebody in their last seven days, and who said no.
  private lastWeek(who: string): string {
    const day = this.now.day;
    const mine = this.plates.filter((p) => p.to === who && p.day > day - 7);
    const by = (fed: boolean) => [...new Set(mine.filter((p) => p.fed === fed).map((p) => p.by))];
    const [fed, refused] = [by(true), by(false).filter((n) => !by(true).includes(n))];
    if (!fed.length && !refused.length) return ' Nobody had given them food in their last week.';
    return ` In their last week ${fed.length ? `${list(fed)} had fed them` : 'nobody had fed them'}${refused.length ? `; ${list(refused)} had said no` : ''}.`;
  }

  // A name, with the age of a child after it (or anybody's: `always`).
  private aged(npc: Npc, always = false): string {
    const years = this.age(npc);
    return `${nice(npc.data.name)}${years < 18 || always ? ` (${years < 1 ? 'not yet one' : years < 18 ? `aged ${years}` : years})` : ''}`;
  }

  // The things only the village's own notes tell: a love, a hate, a theft and who saw it.
  private noted(text: string, who: string[]): void {
    const [a, b] = [this.byName.get(who[0] ?? ''), this.byName.get(who[1] ?? '')];
    if (!a || !b) return;
    const [x, y] = [nice(a.data.name), nice(b.data.name)];
    if (/ fell in love$/.test(text)) {
      const one = this.because(a, b, 1, 2);
      const same = a.memories.reasons(b, this.village.clock.elapsed).filter((m) => m.n > 0).slice(0, 2).map((m) => m.kind);
      const two = this.because(b, a, 1, 2, same);
      // (Who came before, when it isn't long ago.)
      const before = [a, b].flatMap((n) => {
        const last = this.widowed.get(n);
        const days = last ? this.now.day - this.deaths.get(last.id)! : Infinity;
        return last && days <= 365 ? [` ${nice(n.data.name)}'s partner ${nice(last.data.name)} had gone ${days < 1 ? 'that same day' : days === 1 ? 'the day before' : `${number(days)} days before`}.`] : [];
      });
      this.add('love', x, y, `${x} and ${y} fell in love.${before.join('')}${one ? ` What they had to go on: ${one}.` : ''}${two && !one.includes(two) ? ` ${y} also had this: ${two}.` : ''}`);
    } else if (/ NOW HATES /.test(text)) {
      const again = this.told.has(`${x} ${y}`);
      this.told.add(`${x} ${y}`);
      const why = this.grudge(a, b, this.grudges.get(`${a.id} ${b.id}`));
      const still = this.because(a, b, 1, 1);
      const g = this.grudges.get(`${a.id} ${b.id}`);
      if (!again) this.add('hate', x, y, `${this.aged(a)} came to hate ${this.aged(b)}${a.partner === b ? ', their partner' : ''}.${why}${still ? ` Yet ${still}.` : ''}`, !!g && g.said !== g.weighed);
    } else if (/ STOLE /.test(text)) {
      const item = /STOLE (\w+) FROM/.exec(text)?.[1].toLowerCase() ?? 'food';
      const store = /'S STORE/.test(text);
      const seen = /SEEN BY ([^)]*)\)/.exec(text)?.[1];
      const goal = this.goals.get(`${a.id} steal`);
      const guilt = /GUILT ([\d.]+)/.exec(goal?.reason ?? '')?.[1];
      const need = /DESPERATE (\d+)%/.exec(goal?.reason ?? '')?.[1];
      const asleep = / IS ASLEEP/.test(goal?.reason ?? '');
      const small = nice(/ FOR ([A-Z]+(?: \d+)?),/.exec(goal?.reason ?? '')?.[1] ?? '');
      const own = /SOONER THAN OPEN MY OWN: ([A-Z ]+)/.exec(goal?.reason ?? '')?.[1];
      const why = `${need ? ` ${x} was ${need}% desperate${small ? ` for ${small}` : ''}` : ''}${guilt ? `, felt a guilt of ${guilt} out of 1 about it` : ''}${need ? `, and went ahead.` : ''}${own ? ` ${x} had food of their own, and robbed sooner than open it: ${own.toLowerCase()}.` : ''}`;
      this.beforeHate(y, x);
      this.add('theft', x, y, `${this.aged(a)} stole ${item === 'apple' ? 'an apple' : item} from ${store ? `${y}'s store` : this.aged(b)}${store ? '' : b.parents.includes(a.data.name) ? ', their own child' : b.carer === a ? `, whom ${x} was raising` : ''}${asleep ? `, while ${y} slept` : ''}.${why} ${seen ? `Seen by ${list(seen.split(/, | AND /).map(nice))}.` : 'Nobody saw.'}`, !store && (b.carer === a || b.parents.includes(a.data.name)));
    }
  }

  // The hatred a theft raised is noted a breath before the theft itself: it's told after it.
  private beforeHate(victim: string, thief: string): void {
    const at = this.now;
    const i = this.moments.findIndex((m) => m.kind === 'hate' && m.who === victim && m.to === thief && m.day === at.day && m.time === at.time);
    if (i >= 0) this.late.push(...this.moments.splice(i, 1));
  }

  // ---------- the telling ----------

  private date(day: number): string {
    const d = new Date(this.village.clock.dateOf(day));
    return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  }

  // A day's season, told apart from the same season a year on.
  private turn(day: number): string {
    const again = day > this.village.clock.yearDays ? ' again' : '';
    return `${this.season(day)}${again}`;
  }

  private month(at: number): string {
    return MONTHS[new Date(at).getUTCMonth()];
  }

  private season(day: number): string {
    return SEASONS[Math.floor(((new Date(this.village.clock.dateOf(day)).getUTCMonth() + 1) % 12) / 3)];
  }

  private holds(v: (typeof VALUE_NAMES)[number], n: number): string {
    return valueWord((mindsData as unknown as { values: ValuesData }).values, v, n).toLowerCase().replace(/\bits own\b/, 'their own').replace(/\bitself\b/, 'themselves');
  }

  private person({ npc, age, values, love }: (typeof this.start)[number]): string {
    if (age < 5) return `- **${nice(npc.data.name)}**, ${age < 1 ? 'not yet one' : age}, child of ${list(npc.parents.map(nice))}.`;
    const strongest = [...VALUE_NAMES].sort((a, b) => Math.abs(values[b]) - Math.abs(values[a])).slice(0, 2);
    const family = npc.parents.length ? `, child of ${list(npc.parents.map(nice))}` : '';
    const food = npc.favourite ? { apple: 'apples', berries: 'berries' }[npc.favourite] : null;
    return `- **${nice(npc.data.name)}**, ${age}${family}${love ? `, with ${nice(love)}` : ''}. ${list(strongest.map((v) => this.holds(v, values[v]))).replace(/^./, (c) => c.toUpperCase())}.${food ? ` Likes ${food} best.` : ''}`;
  }

  // The days that mattered most, in the order they came.
  chosen(): Moment[] {
    const left = new Map(Object.entries(MATTERS).map(([k, m]) => [k, m.most]));
    const seen = new Set<string>();
    // (Within a kind, the first of each season comes before the second of any, so the whole year is heard from.)
    const nth = new Map<string, number>();
    const ranked = this.moments.map((m, i) => {
      const key = `${m.kind} ${this.season(m.day)}`;
      nth.set(key, (nth.get(key) ?? 0) + 1);
      return { m, i, turn: nth.get(key)! };
    });
    ranked.sort((a, b) => MATTERS[b.m.kind].weight - MATTERS[a.m.kind].weight || Number(b.m.odd ?? false) - Number(a.m.odd ?? false) || a.turn - b.turn || a.i - b.i);
    const kept: { m: Moment; i: number }[] = [];
    // (Each season's own best days first, then the best of the whole year.)
    const inSeason = new Map<string, number>();
    const firsts = ranked.filter(({ m }) => {
      const n = inSeason.get(this.season(m.day)) ?? 0;
      inSeason.set(this.season(m.day), n + 1);
      return n < A_SEASON;
    });
    for (const one of [...firsts, ...ranked]) {
      const { kind, who, to } = one.m;
      const same = kind === 'theft' ? `${kind} ${who} ${one.m.day}` : `${kind} ${who} ${to}`;
      if (kept.length >= MOST || !left.get(kind) || seen.has(same)) continue;
      seen.add(same);
      left.set(kind, left.get(kind)! - 1);
      kept.push(one);
    }
    return kept.sort((a, b) => a.i - b.i).map(({ m }) => m);
  }

  // One day of one person, by its errands: the day with the most different reasons to move.
  private ordinary(): string[] {
    let best: { who: string; day: number; list: Errand[]; score: number } | null = null;
    for (const [who, all] of [...this.errands].sort(([a], [b]) => (a < b ? -1 : 1))) {
      const days = new Map<number, Errand[]>();
      for (const e of all) if (e.goal !== 'wander') days.set(e.day, [...(days.get(e.day) ?? []), e]);
      if (this.start.every((p) => nice(p.npc.data.name) !== who)) continue;
      for (const [day, mine] of days) {
        const score = new Set(mine.map((e) => `${e.goal} ${e.reason.replace(/\d+/g, '')}`)).size - Math.max(0, mine.length - 9);
        if (!best || score > best.score) best = { who, day, list: mine, score };
      }
    }
    if (!best) return [];
    const { who, day } = best;
    return [`## One ordinary day: ${who}, ${this.date(day)}`, '', `Everything ${who} set out to do that day, and the reason ${who}'s mind gave at the time.`, '', ...best.list.map((e) => `- **${e.time}** ${errand(e)}`)];
  }

  text(): string {
    const { village } = this;
    const place = village.sites[1];
    const lines = [`# A year in ${nice(place.name.split(' ')[0])}${place.name.includes(' ') ? ` ${place.name.split(' ').slice(1).map(nice).join(' ')}` : ''}`, ''];
    lines.push(`Village ${village.seed}. ${number(this.start.length).replace(/^./, (c) => c.toUpperCase())} people founded it, on ground with ${place.food.length} bushes and fruit trees within a walk. The year runs from ${this.date(1)}.`, '');
    lines.push('Every reason below was read from the mind that had it, at the moment it acted. Nothing was explained afterwards. A heart is how well fed somebody is; the numbers in brackets are what one thinks of another, or holds dear.', '');
    lines.push('## Who lived there', '', ...this.start.map((p) => this.person(p)), '', '## The days that mattered', '');
    let season = '';
    for (const m of this.chosen()) {
      const s = this.turn(m.day);
      const turn = this.turns.get(s);
      if (s !== season) lines.push(`### ${s}`, '', ...(turn ? [`*On its first morning ${number(turn.people)} people lived here, and ${turn.bearing} of the ${place.food.length} bushes and trees bore food${turn.days ? `; the stores held enough for ${turn.days === 1 ? 'a day' : `${number(turn.days)} days`}${turn.seed ? ', counting the seed kept back for sowing' : ''}` : ''}.*`, ''] : []));
      season = s;
      lines.push(`**${this.date(m.day)}, ${m.time}.** ${m.text}`, '');
    }
    lines.push(...this.ordinary(), '', '## Where the year left them', '');
    for (const npc of village.everyone) lines.push(this.ending(npc));
    const c = (k: string) => this.counts[k] ?? 0;
    lines.push('', '## The year in numbers', '', `- Bushes and trees picked: ${c('picked')}.`);
    lines.push(`- Food taken to the hungry unasked: ${c('share')}. Kindnesses paid back: ${c('repay')}. Refusals: ${c('refused')}. Thefts: ${c('theft')}.`);
    const book = village.farming.book;
    const n = (x: number) => Math.round(x);
    if (book.sown) lines.push(`- The stores, in measures: ${n(book.brought)} of grain brought by the founders${n(book.came) ? `, ${n(book.came)} by strangers` : ''}, ${n(book.sown)} sown on ${c('strips')} strips, ${n(book.reaped)} reaped${n(book.gleaned) ? `, ${n(book.gleaned)} gathered from wild grass` : ''}${n(book.dried) ? `, and ${n(book.dried)} of fruit dried` : ''}. Taken out to eat: ${n(book.eaten)}. Spoilt: ${n(book.spoilt)}. Stolen from the stores: ${n(book.robbed)}.${n(book.went) ? ` Carried off by those who left: ${n(book.went)}.` : ''}`);
    if (c('let in') || c('turned away')) lines.push(`- Asked to live by somebody's store: ${c('let in') + c('turned away')} time${c('let in') + c('turned away') === 1 ? '' : 's'}; ${c('let in')} let in.`);
    if (c('kept food')) lines.push(`- Food left for the dead: ${c('kept food')} time${c('kept food') === 1 ? '' : 's'}.`);
    lines.push(`- Born: ${c('born')}. Came in: ${c('arrived')}. Died or left: ${c('gone')}. Living here at the end: ${village.everyone.length}.`, '');
    return lines.join('\n');
  }

  private ending(npc: Npc): string {
    const { village } = this;
    const who = nice(npc.data.name);
    const years = this.age(npc);
    if (isSmall(npc)) return `- **${who}**, ${years < 1 ? 'not yet one' : years}: ${npc.carer ? `${isBaby(npc) ? 'carried' : 'raised'} by ${nice(npc.carer.data.name)}` : 'with nobody to raise them'}.`;
    const others = village.everyone.filter((o) => can(o, 'answer') && o !== npc && !npc.parents.includes(o.data.name) && !o.parents.includes(npc.data.name) && o !== npc.partner);
    const by = others.map((o) => ({ o: nice(o.data.name), n: npc.impressionOf(o) })).sort((a, b) => b.n - a.n || (a.o < b.o ? -1 : 1));
    const parts: string[] = [];
    if (npc.partner && village.everyone.includes(npc.partner)) parts.push(`with ${nice(npc.partner.data.name)}`);
    if (by.length && by[0].n >= 1) parts.push(`closest friend ${by[0].o} (${signed(by[0].n)})`);
    const worst = by[by.length - 1];
    if (worst && worst.n <= -1) parts.push(`${worst.n <= -4 ? "can't abide" : 'on poor terms with'} ${worst.o} (${signed(worst.n)})`);
    for (const d of village.mourning.countedIn(npc)) parts.push(`still counts ${nice(d.name)} in, dead since ${this.date(d.day)}`);
    const then = this.start.find((s) => s.npc === npc);
    if (then) {
      const now = village.social.valuesOf(npc);
      const [v] = [...VALUE_NAMES].sort((a, b) => Math.abs(now[b] - then.values[b]) - Math.abs(now[a] - then.values[a]));
      if (Math.abs(now[v] - then.values[v]) >= 5) parts.push(`${{ LIFE: 'regard for life', SHARING: 'readiness to share', LOYALTY: 'loyalty', STRENGTH: 'admiration of strength' }[v]} went from ${signed(then.values[v])} to ${signed(now[v])}`);
    }
    return `- **${who}**, ${this.age(npc)}${npc.pregnant ? ', expecting a child' : ''}: ${parts.join('; ') || 'keeps to themselves'}.`;
  }
}

/** One goal in words, from the mind's own reason. */
export function errand({ goal, reason }: { goal: string; reason: string }): string {
  const pct = /(\d+)%/.exec(reason)?.[1];
  const name = (re: RegExp) => nice(re.exec(reason)?.[1] ?? 'someone');
  const like = /([+-]\d+)/.exec(reason)?.[1];
  switch (goal) {
    case 'eat':
      return `Went to eat: ${pct}% hungry${/NO FOOD NEAR/.test(reason) ? ', with no food near' : ''}.`;
    case 'sleep':
      return 'Went to bed.';
    case 'friend':
      return `Went to find ${name(/LIKES ([A-Z]+)/)}: ${pct}% lonely, and liked them (${like}).`;
    case 'away':
      return `Kept away from ${name(/STAND ([A-Z]+)/)}, whom they couldn't stand (${like}).`;
    case 'share':
      return `Took food to ${name(/^([A-Z]+) IS/)}, who was going hungry.`;
    case 'repay':
      return `Went to pay ${name(/^([A-Z]+) GAVE/)} back for ${/GAVE ME (\w+)/.exec(reason)?.[1].toLowerCase() ?? 'food'}.`;
    case 'feed':
      return `Went to feed ${name(/^([A-Z]+) /)}, ${/CAN'T/.test(reason) ? "who couldn't feed themselves" : 'who was starving'}: a heart ${pct}% full.`;
    case 'mourn':
      return `Went to where ${name(/WITH ([A-Z]+)/)} had lived. ${name(/WITH ([A-Z]+)/)} is dead.`;
    case 'child':
      return 'Went to look after their child.';
    case 'field': {
      const hope = /GIVES ([\d.]+)/.exec(reason)?.[1];
      if (/RIPE/.test(reason)) return 'Went to reap: the grain was ripe.';
      if (/WEEDS/.test(reason)) return `Went to weed the grain: ${pct}% overgrown.`;
      if (/READY/.test(reason)) return `Went to sow: the ground was ready, and one sown gives ${hope} back.`;
      if (/BUSHES BEAR/.test(reason)) return `Went to pick and dry fruit for the store: dreaded the lean months (${pct}%).`;
      if (/WILD GRASS/.test(reason)) return 'Went to gather the seed of wild grass, having too little.';
      return `Went to dig a strip: dreaded the lean months (${pct}%), and one sown gives ${hope} back.`;
    }
    case 'join':
      return `Went to ask ${name(/, ([A-Z]+) HAS ONE/)} to let them live by their store.`;
    case 'plead': {
      const small = / FOR ([A-Z]+(?: \d+)?),/.exec(reason)?.[1];
      return `Went to ask ${name(/, ([A-Z]+) MIGHT SHARE/)} for food${small ? ` for ${nice(small)}` : ''}: ${pct}% desperate.`;
    }
    case 'ration':
      return `${/ONLY THE SEED/.test(reason) ? 'Went to open the seed kept back' : 'Broke their own ration'}${/SOONER THAN TAKE/.test(reason) ? ', sooner than rob' : ''}.`;
    case 'search':
      return `Walked further than usual for food: ${pct}% desperate.`;
    case 'steal':
      return `Set out to steal from ${name(/, ([A-Z]+)(?:'S STORE)? HAS/)}: ${pct}% desperate.`;
    case 'band':
      return 'Looked for someone to face the hunger with.';
    default:
      return `${goal.replace(/^./, (c) => c.toUpperCase())}: ${reason.toLowerCase()}.`;
  }
}

/** One seeded village's year (or fewer days), in words. */
export function tellYear(seed: number, days = 365, onDay?: (day: number) => void): string {
  const teller = new Teller(new Village(seed));
  for (let d = 1; d <= days; d++) {
    teller.village.step(DAY_STEPS);
    onDay?.(d);
  }
  return teller.text();
}
