/**
 * A YEAR, TOLD: watches a village live and writes down the days that mattered, with why each choice was made. The rule:
 * every reason is read off the mind that made the choice, when it made it (its goal's own words, what it remembers of the
 * other one, its heart); nothing is explained afterwards. Where the minds kept no reason, the telling gives the facts and
 * stops. Pure, and the same seed tells the same year.
 */
import mindsData from './data/minds.json';
import type { GoneCause } from './core/shapes';
import type { MindEvent } from './core/sim/MindLog';
import { VALUE_NAMES, valueWord, type ValuesData } from './core/sim/Values';
import type { Npc } from './core/world/Npc';
import { DAY_STEPS, Village } from './village';

type Kind = 'love' | 'hate' | 'theft' | 'share' | 'repay' | 'refused' | 'born' | 'gone' | 'arrived' | 'band' | 'insult' | 'moved';
type Moment = { day: number; time: string; kind: Kind; who: string; to: string; text: string };
type Errand = { day: number; time: string; goal: string; reason: string };

/** How much each kind of moment matters, and the most of it a year's telling holds. */
const MATTERS: Record<Kind, { weight: number; most: number }> = {
  gone: { weight: 12, most: 6 },
  born: { weight: 11, most: 6 },
  love: { weight: 10, most: 4 },
  arrived: { weight: 9, most: 3 },
  moved: { weight: 9, most: 3 },
  theft: { weight: 8, most: 4 },
  hate: { weight: 7, most: 4 },
  share: { weight: 6, most: 3 },
  refused: { weight: 5, most: 3 },
  insult: { weight: 5, most: 2 },
  repay: { weight: 4, most: 2 },
  band: { weight: 4, most: 2 },
};
const MOST = 20;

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
  heardBad: (a, b) => `the talk ${a} had heard against ${b}`,
  heardGood: (a, b) => `the good ${a} had heard of ${b}`,
  deepTalk: (a, b) => `${a} and ${b} had talked deeply`,
  lied: (a, b) => `${b} had lied to ${a}`,
  liedAboutMe: (a, b) => `${b} had told lies about ${a}`,
  toldOnMe: (a, b) => `${b} had told on ${a}`,
  turnedDown: (a, b) => `${b} had turned ${a} down`,
  insulted: (a, b) => `${b} had insulted ${a}`,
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

const nice = (name: string): string => name.charAt(0) + name.slice(1).toLowerCase();
const number = (n: number): string => WORDS[n] ?? String(n);
const list = (parts: string[]): string => (parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`);
const signed = (n: number): string => (n > 0 ? `+${Math.round(n)}` : String(Math.round(n)));
const times = (n: number): string => (n <= 1 ? '' : n === 2 ? ' (twice)' : ` (${number(n)} times)`);

export class Teller {
  readonly moments: Moment[] = [];
  private readonly names = new Map<string, string>();
  private readonly byName = new Map<string, Npc>();
  private readonly goals = new Map<string, MindEvent>(); // each one's latest goal of each kind: `id kind`
  private readonly errands = new Map<string, Errand[]>();
  private readonly events = new Map<number, { day: number; type: string }>();
  private readonly told = new Set<string>();
  private readonly start: { npc: Npc; age: number; values: Record<string, number> }[];
  private readonly counts: Record<string, number> = {};
  private readonly plates: { day: number; to: string; by: string; fed: boolean }[] = []; // who was given food, or refused it, by whom
  private readonly turns = new Map<string, { people: number; bearing: number }>(); // each season's first morning

  constructor(readonly village: Village) {
    for (const npc of village.everyone) this.meet(npc);
    this.start = village.everyone.map((npc) => ({ npc, age: this.age(npc), values: { ...village.social.valuesOf(npc) } }));
    village.worldEvents.on('npc-added', (npc: Npc) => this.meet(npc));
    village.worldEvents.on('note', (text: string, who: string[]) => this.noted(text, who));
    village.brain.log.on((e) => this.heard(e));
    village.worldEvents.on('food-picked', () => (this.counts.picked = (this.counts.picked ?? 0) + 1));
    this.look();
    village.clock.on('day', () => this.look());
  }

  // The first morning of each season: how many live here, and how much of the ground bears food.
  private look(): void {
    const s = `${this.season(this.village.clock.day)}`;
    if (!this.turns.has(s)) this.turns.set(s, { people: this.village.everyone.length, bearing: this.village.foodSpots.filter((f) => this.village.hasFood(f)).length });
  }

  private meet(npc: Npc): void {
    this.names.set(npc.id, nice(npc.data.name));
    this.byName.set(npc.data.name, npc);
  }

  private age(npc: Npc): number {
    return this.village.clock.yearsSince(npc.birth ?? this.village.clock.now);
  }

  private get now(): { day: number; time: string } {
    return { day: this.village.clock.day, time: this.village.clock.timeText() };
  }

  private add(kind: Kind, who: string, to: string, text: string): void {
    this.counts[kind] = (this.counts[kind] ?? 0) + 1;
    this.moments.push({ ...this.now, kind, who, to, text });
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
    return list(parts);
  }

  // ---------- what is noticed as it happens ----------

  private heard(e: MindEvent): void {
    const who = this.names.get(e.actor);
    const { day, time } = this.now;
    if (e.type !== 'goal-dropped' && e.type !== 'goal-added' && e.type !== 'memory') this.events.set(e.id, { day, type: e.type });
    if (!who) return;
    const npc = this.village.everyone.find((n) => n.id === e.actor);
    const other = this.village.everyone.find((n) => n.id === e.target);
    const to = other ? nice(other.data.name) : '';
    if (e.type === 'goal-added' && e.goal) {
      this.goals.set(`${e.actor} ${e.goal}`, e);
      this.counts[`goal ${e.goal}`] = (this.counts[`goal ${e.goal}`] ?? 0) + 1;
      const mine = this.errands.get(who) ?? [];
      mine.push({ day, time, goal: e.goal, reason: e.reason });
      this.errands.set(who, mine);
    } else if (e.type === 'gave-food' && npc && other) this.gave(npc, other, String(e.detail?.item ?? 'food').toLowerCase());
    else if (e.type === 'refused-food' && npc && other) {
      this.plates.push({ day, to, by: who, fed: false });
      const spare = this.because(npc, other, -1, 2);
      this.add('refused', who, to, `${to} asked ${who} for food, with a heart ${this.heart(other)} full, and ${who} said no.${spare ? ` What ${who} held against ${to}: ${spare}.` : ` ${who}'s own heart was ${this.heart(npc)} full.`}`);
    } else if (e.type === 'insult' && npc && other) {
      const why = this.because(npc, other, -1);
      this.add('insult', who, to, `${who} insulted ${to} to their face.${why ? ` Behind it: ${why}.` : ''}`);
    } else if (e.type === 'gone') this.gone(who, e);
    else if (e.type === 'born' && npc) {
      const [a, b] = npc.parents.map(nice);
      const from = e.causedBy === null ? undefined : this.events.get(e.causedBy);
      const cares = npc.parents.map((p) => this.byName.get(p)).filter((p): p is Npc => !!p && this.village.everyone.includes(p));
      this.add('born', who, a, `${who} was born to ${a} and ${b}${from?.type === 'expecting' ? `, expected since ${this.date(from.day)}` : ''}. The village is ${number(this.village.everyone.length)} now.${cares.length === 2 ? ` ${a}'s heart was ${this.heart(cares[0])} full that day and ${b}'s ${this.heart(cares[1])}.` : ''}`);
    } else if (e.type === 'arrived' && npc) this.add('arrived', who, '', `A stranger came in off the open ground: ${who}, aged ${this.age(npc)}. There was food enough for one more.`);
    else if (e.type === 'band' && npc && other) this.add('band', who, to, `${who} and ${to} agreed to share whatever they found. ${who}'s heart was ${this.heart(npc)} full, ${to}'s ${this.heart(other)}.`);
    else if (e.type === 'moved' && this.village.sites.length > 2) this.add('moved', who, '', `${who} went to live at ${this.village.sites.filter((s) => s.id === e.detail?.to).map((s) => nice(s.name))[0] ?? 'another village'}.`);
  }

  private gave(npc: Npc, other: Npc, item: string): void {
    const [who, to] = [nice(npc.data.name), nice(other.data.name)];
    this.plates.push({ day: this.now.day, to, by: who, fed: true });
    const goal = this.village.brain.goals(npc)[0];
    if (goal?.kind === 'share' && goal.target === other.id) {
      const sharing = this.village.social.valuesOf(npc).SHARING;
      this.add('share', who, to, `${who} saw that ${to} was going hungry (a heart ${this.heart(other)} full, and nothing to eat) and took them ${item}, unasked. ${who} ${this.holds('SHARING', sharing)} (${signed(sharing)}), and thought ${this.opinion(npc, other)} of ${to}.`);
    } else if (goal?.kind === 'repay' && goal.target === other.id) this.add('repay', who, to, `${who} brought ${to} ${item} to pay back a kindness: ${to} had fed ${who} before.`);
  }

  private opinion(a: Npc, b: Npc): string {
    const n = a.impressionOf(b);
    return `${n >= 4 ? 'the world' : n >= 1 ? 'well' : n > -1 ? 'nothing much' : 'badly'} (${signed(n)})`;
  }

  private gone(who: string, e: MindEvent): void {
    const cause = String(e.detail?.cause ?? 'other') as GoneCause;
    const from = e.causedBy === null ? undefined : this.events.get(e.causedBy);
    const since = from?.type === 'starving' ? ` Their heart had been under half full since ${this.date(from.day)}.` : '';
    const mourners = this.village.everyone.filter((n) => nice(n.data.name) !== who && n.memories.opinion(this.byName.get(who.toUpperCase())!) >= 4).map((n) => nice(n.data.name));
    this.add('gone', who, '', `${who} ${DEATHS[cause] ?? 'was gone'}.${since}${this.lastWeek(who)}${mourners.length ? ` ${list(mourners)} had cared for them.` : ''}`);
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

  // A name, with the age of a child after it.
  private aged(npc: Npc): string {
    const years = this.age(npc);
    return `${nice(npc.data.name)}${years < 13 ? ` (${years < 1 ? 'not yet one' : `aged ${years}`})` : ''}`;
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
      this.add('love', x, y, `${x} and ${y} fell in love.${one ? ` What they had to go on: ${one}.` : ''}${two ? ` ${y} also had this: ${two}.` : ''}`);
    } else if (/ NOW HATES /.test(text)) {
      const again = this.told.has(`${x} ${y}`);
      this.told.add(`${x} ${y}`);
      const why = this.because(a, b, -1);
      const still = this.because(a, b, 1, 1);
      if (!again) this.add('hate', x, y, `${x} came to hate ${y}${a.partner === b ? ', their partner' : ''}${why ? `: ${why}` : ''}.${still ? ` Yet ${still}.` : ''}`);
    } else if (/ STOLE /.test(text)) {
      const item = /STOLE (\w+) FROM/.exec(text)?.[1].toLowerCase() ?? 'food';
      const seen = /SEEN BY ([^)]*)\)/.exec(text)?.[1];
      const goal = this.goals.get(`${a.id} steal`);
      const guilt = /GUILT ([\d.]+)/.exec(goal?.reason ?? '')?.[1];
      const need = /DESPERATE (\d+)%/.exec(goal?.reason ?? '')?.[1];
      const asleep = / IS ASLEEP/.test(goal?.reason ?? '');
      const why = `${need ? ` ${x} was ${need}% desperate` : ''}${guilt ? `, felt a guilt of ${guilt} out of 1 about it` : ''}${need ? `, and went ahead.` : ''}`;
      this.add('theft', x, y, `${this.aged(a)} stole ${item === 'apple' ? 'an apple' : item} from ${y}${asleep ? ` while ${y} slept` : ''}.${why} ${seen ? `Seen by ${list(seen.split(/, | AND /).map(nice))}.` : 'Nobody saw.'}`);
    }
  }

  // ---------- the telling ----------

  private date(day: number): string {
    const d = new Date(this.village.clock.dateOf(day));
    return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  }

  private season(day: number): string {
    return SEASONS[Math.floor(((new Date(this.village.clock.dateOf(day)).getUTCMonth() + 1) % 12) / 3)];
  }

  private holds(v: (typeof VALUE_NAMES)[number], n: number): string {
    return valueWord((mindsData as unknown as { values: ValuesData }).values, v, n).toLowerCase();
  }

  private person({ npc, age, values }: (typeof this.start)[number]): string {
    const strongest = [...VALUE_NAMES].sort((a, b) => Math.abs(values[b]) - Math.abs(values[a])).slice(0, 2);
    const family = npc.parents.length ? `, child of ${list(npc.parents.map(nice))}` : '';
    const food = npc.favourite ? { apple: 'apples', berries: 'berries' }[npc.favourite] : null;
    return `- **${nice(npc.data.name)}**, ${age}${family}. ${list(strongest.map((v) => this.holds(v, values[v]))).replace(/^./, (c) => c.toUpperCase())}.${food ? ` Likes ${food} best.` : ''}`;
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
    ranked.sort((a, b) => MATTERS[b.m.kind].weight - MATTERS[a.m.kind].weight || a.turn - b.turn || a.i - b.i);
    const kept: { m: Moment; i: number }[] = [];
    for (const one of ranked) {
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
      const s = this.season(m.day);
      const turn = this.turns.get(s);
      if (s !== season) lines.push(`### ${s}`, '', ...(turn ? [`*On its first morning ${number(turn.people)} people lived here, and ${turn.bearing} of the ${place.food.length} bushes and trees bore food.*`, ''] : []));
      season = s;
      lines.push(`**${this.date(m.day)}, ${m.time}.** ${m.text}`, '');
    }
    lines.push(...this.ordinary(), '', '## Where the year left them', '');
    if (this.counts.born) lines.push('Children grow up faster here than the calendar, by the rule the minds came with.', '');
    for (const npc of village.everyone) lines.push(this.ending(npc));
    const c = (k: string) => this.counts[k] ?? 0;
    lines.push('', '## The year in numbers', '', `- Bushes and trees picked: ${c('picked')}.`);
    lines.push(`- Food taken to the hungry unasked: ${c('share')}. Kindnesses paid back: ${c('repay')}. Refusals: ${c('refused')}. Thefts: ${c('theft')}.`);
    lines.push(`- Born: ${c('born')}. Came in: ${c('arrived')}. Died or left: ${c('gone')}. Living here at the end: ${village.everyone.length}.`, '');
    return lines.join('\n');
  }

  private ending(npc: Npc): string {
    const { village } = this;
    const who = nice(npc.data.name);
    const others = village.everyone.filter((o) => o !== npc && !npc.parents.includes(o.data.name) && !o.parents.includes(npc.data.name) && o !== npc.partner);
    const by = others.map((o) => ({ o: nice(o.data.name), n: npc.impressionOf(o) })).sort((a, b) => b.n - a.n || (a.o < b.o ? -1 : 1));
    const parts: string[] = [];
    if (npc.partner && village.everyone.includes(npc.partner)) parts.push(`with ${nice(npc.partner.data.name)}`);
    if (by.length && by[0].n >= 1) parts.push(`closest friend ${by[0].o} (${signed(by[0].n)})`);
    const worst = by[by.length - 1];
    if (worst && worst.n <= -1) parts.push(`can't abide ${worst.o} (${signed(worst.n)})`);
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
    case 'child':
      return 'Went to look after their child.';
    case 'search':
      return `Walked further than usual for food: ${pct}% desperate.`;
    case 'steal':
      return `Set out to steal from ${name(/, ([A-Z]+) HAS/)}: ${pct}% desperate.`;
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
