import type { Stage } from '../Stage';
import type { ItemDef } from '../shapes';
import type { Npc } from '../world/Npc';
import { can } from './ages';
import type { Goal, LandBrain, Option } from './Brain';
import { curve, score } from './brainMath';
import type { Causes } from './Causes';
import type { DayClock } from './DayClock';
import { hashText, Rng } from './Rng';
import type { Spot } from './Needs';
import { MOST_WATER, type Climate, type Sky, type SkyData } from './Sky';
import { hypot, pow } from './steady';
import type { Values } from './Values';

// FOOD THAT IS MADE AND KEPT. The laws of it, and nothing about how it should turn out:
//  - a STRIP of ground gives by its soil, how rested it is, the seed put in, the work put in and the weather it gets;
//  - a STORE holds grain, spoils (faster if it came in damp), feeds whoever may eat from it, and can be shared or robbed;
//  - a MIND works the land by what it knows (`craft`, by doing and by watching), what it believes a seed gives back (`hope`,
//    by the harvests it saw and what it's told) and how it dreads the lean months (`dread`, by the hunger it lived through and
//    the deaths it saw). Someone who doesn't know how, or has seen it fail, doesn't sow, and nothing makes them.
// Grain comes from the sacks founders bring, from a reaped strip and from wild grass, fruit from the bushes, and neither from
// anywhere else (`book`, which a check adds up). No rolls while it runs: what a newcomer knows is theirs by seed and name; the weather is worked out from the seed.
// Numbers: data/farming.json; where each comes from: docs/lanes/life/FOOD-LAWS.md.

export interface FarmingData {
  strip: {
    tiles: number;
    reach: number; // px from the middle of the settlement
    hours: Record<'breaking' | 'digging' | 'sowing' | 'reaping', number>;
    weedingPerHour: number;
    seed: number; // measures a strip takes
    seedLeast: number; // with less, nobody thinks it worth a strip
    returns: number; // measures one gives back on middling soil when nothing hurts it
    ripeAfter: number; // warmth added up, in degrees x days over growsFrom
    growsFrom: number;
    growsUpTo: number;
    tiredBy: number; // the share of its goodness a crop takes
    restedInDays: number; // half of what's gone is back after this
  };
  hurts: {
    dry: { below: number; perDay: number };
    wet: { above: number; perDay: number };
    weeds: { perDay: number; growPerDay: number };
    frost: { below: number; perDay: number };
    standing: { perDay: number }; // ripe and unreaped: birds, and what falls
  };
  sky: SkyData;
  store: { item: string; driedItem: string; sack: number; spoilsPerDay: number; dampSpoils: number; reach: number; seedMost: [number, number] };
  wild: { feature: string; perTuft: number; perHour: number; months: number[] };
  drying: { keeps: number; hours: number; spoilsPerDay: number }; // wild fruit laid by: the share of its worth that's left, the hours a bush takes, how fast it goes
  mind: {
    farmed: number; // the share of grown-ups who come from people who farm
    craft: [number, number]; // hours of it they have behind them
    knowsFrom: number;
    masterAt: number;
    hope: [number, number];
    sureAt: number;
    leanDays: number; // the days without wild food somebody full of dread reckons with
    dreadPerHungryDay: number;
    dreadPerDeath: number;
    dreadHalfLifeDays: number;
    seen: number; // how far a harvest of one's own moves what one believes
    heardOf: number; // ...and a neighbour's
    talk: number;
    watching: number;
    watchRadius: number;
    winter: [number, number]; // the days a year the bushes don't feed people, as it was wherever they come from
    reckonsOnDay: number; // of the year: the height of summer, when what the last winter was is known
    wholeYear: number; // days one must have been here to know a year
    planMost: number; // days: nobody lays by for longer than this
    carries: number; // measures one grown-up takes along on the road
    forgets: number; // how much of what a hard winter taught a good one undoes, and how careless it makes those who dread nothing
  };
  body: {
    spares: number; // the share a body burns less as its heart empties
    shivers: number; // ...and more, for each degree of frost
  };
  // Eating less (see lineOf).
  ration: {
    least: number; // the heart nobody goes below beside food
    faith: number; // how much less one with no faith in the ground holds out
    child: number; // how much more with a child at the table
    liking: number; // how much more, or less, by who else is
    margin: number; // over what was said by this much is more than was said
    keeps: number; // how far somebody of no great loyalty keeps to what was said
  };
  work: { label: string; weight: number; spellMs: number; burns: number; child: number; weedFrom: number; far: [number, number][] };
  join: {
    label: string; weight: number; radius: number; near: number; giveUpMs: number; againAfterMs: number;
    yesFrom: number; liking: number; sharing: number; life: number; hands: number; short: number; dread: number; alone: number;
  };
  // A stranger off the road.
  caller: { heart: [number, number]; child: number; childYears: [number, number] };
}

/** What somebody knows, believes and fears about the land (Npc.land). */
export interface LandMind {
  craft: number; // hours
  hope: number; // measures one sown gives back, as it believes
  dread: number; // 0-1
  bush: { spot: Spot; hours: number } | null; // the one it's stripping, and the hours at it
  asked: Map<number, number>; // the stores it asked to share, and when (world time)
  winter: number; // the days a year the bushes don't feed those who live by them, as far as it knows
  lean: number; // ...so far, since the height of last summer
  days: number; // the days it has been counting
  saw: Map<number, Seen>; // each store, as it last saw it or heard of it
  fruit: number; // the most dried fruit it knew of in the village at once since last summer...
  fruits: number; // ...and in the year before: what it thinks can be laid by
  // The cold months, when the bushes sleep: how many days they were, and the measures a day the bushes gave all the same (null = it hasn't
  // seen any here); and as far as it has counted this winter.
  cold: { days: number; gave: number } | null;
  colder: { days: number; gave: number };
  // What the last hard times taught (see taught): how much more, or less, it lays by than its dread alone would have it; the emptiest its
  // heart has been since they began, how far it feared the store would fall short, and the day it last learned.
  lesson: number;
  low: number;
  fear: number;
  taught: number;
  base: number; // (what `lesson` was before that, and how bad the times were: one winter teaches once, by the worst of it)
  bad: number;
  goes: number; // mornings running that more has pulled it down the road than held it here
  stays: boolean; // (told already why it stays)
  outside: number; // it said it would live by no store here, up to then (world time)
}

/** What somebody carries on the road, in measures. */
export type Sack = { grain: number; seed: number; dried: number };

/** Somebody at the door, as far as whoever is asked can see or is told. */
export interface Caller {
  land: LandMind;
  heart: number; // 0-1
  sack: Sack;
  hands: number; // how many can work
  kids: number; // ...and how many can't yet
  child: number | null; // (somebody new) the age of the child on their arm
}

/** What somebody at the door offers when a plain no was the answer: their seed, their work, to live by no store here. */
export type Offer = 'seed' | 'work' | 'outside';

/** What somebody knows of a store, and since when (world time). */
export type Seen = { food: number; dried: number; seed: number; at: number };

/** What somebody makes of one more mouth: how much of the lean months the village's bread would last (1 = all of them), as far as they know. */
export type Verdict = { by: Npc; yes: boolean; why: string; lasts: number; offers: Offer[]; alone: number };

export type Hurt = 'dry' | 'wet' | 'weeds' | 'frost' | 'standing';
export type StripState = 'rough' | 'dug' | 'sown' | 'ripe';

export interface Strip {
  id: number;
  x: number;
  y: number;
  soil: number;
  rested: number; // 0-1: what its last crops left of its goodness
  state: StripState;
  broken: boolean; // dug before, ever
  by: Store | null; // whose it is
  done: number; // hours put into the work it's in
  seed: number;
  grown: number; // warmth added up
  plants: number; // 0-1: the share of them alive
  weeds: number; // 0-1
  reaped: number; // 0-1: the share brought in
  got: number; // measures, into the store whose it is
  gone: number; // 0-1: the share brought in by a store that had it before (its account, not this one's)
  lost: Record<Hurt, number>; // the share of the crop each took
  hands: Map<Npc, number>; // the hours each has put into this crop, or the last one
}

export interface Harvest {
  day: number;
  strips: number;
  sown: number;
  got: number;
  lost: Record<Hurt, number>; // measures, against what the same seed and soil would have given
}

export interface Store {
  id: number;
  x: number;
  y: number;
  grain: number; // to eat
  seed: number; // kept back
  dried: number; // wild fruit, laid by
  damp: number; // 0-1: how much of it came in wet
  keepers: Npc[];
  harvests: Harvest[];
  now: Harvest | null; // the one coming in
  // In the lean months (see reckon): how full a heart may be and still be fed from it, as those who keep it agreed (null = nobody said
  // anything), and as each of them holds to it; who took more than that this winter.
  said: number | null;
  lines: Map<Npc, number>;
  took: Set<Npc>;
  sour: Map<string, number>; // the mornings one who keeps it has woken up unable to stand another: `id id`
  out: Set<Npc>; // who left it, or was put out: kin or not, they don't eat here till they are let in again
  spoke: boolean; // it was told already this winter
  broke: Set<Npc>; // who has broken their own ration since this morning: a new one is a new promise
}

type Task = 'breaking' | 'digging' | 'sowing' | 'weeding' | 'reaping' | 'gleaning' | 'drying';
export interface FieldWork {
  task: Task;
  strip: Strip | null; // (null: gleaning, drying)
  spot?: Spot; // (drying) the bush
  at: { x: number; y: number };
}

export interface FarmingHooks {
  items: Map<string, ItemDef>;
  values(npc: Npc): Values;
  hungry(npc: Npc): boolean;
  wild(npc: Npc, far?: number): Spot | null; // the nearest wild food within a walk of its home (`far` times a walk) that it could get to first
  pick(npc: Npc, spot: Spot): number; // it picks it: heart pixels (0 = somebody was there first)
  eatsADay(npc: Npc): number; // heart pixels
  burn(npc: Npc, hours: number): void; // work makes hungry
  soil(x: number, y: number): number;
  worth(spot: Spot): number; // heart pixels of food there when it bears
  bond: number; // what family is worth on top of everything else (minds.json)
  hateAt: number; // from here down somebody can't stand another (social.json)
  guilt(npc: Npc): number; // what taking food that isn't theirs weighs on it (HardTimes')
  firm(npc: Npc): number; // how set in its ways it is now, 0-1 (talkMath.firmness)
  saw(npc: Npc): Npc[]; // who sees what it does now
  remember(npc: Npc, about: Npc, kind: string, ev: number | null): void;
  month(): number; // 1-12
  dayOfYear(): number; // 0-364
  alone(npc: Npc): number; // how much it needs people, after a long time without, 0-1 (Brain)
  raised(npc: Npc): Npc[]; // the young it raises, who go where it goes
  forChild(npc: Npc): { child: Npc; want: number } | null; // the hunger of one of them it feels as its own, 0-1 (HardTimes)
  spoke(npc: Npc): void; // it had somebody to speak to
  // They shut the door and set off (the first of them speaks for the rest): to other people, or, with none in this world, out of it.
  setOut(goers: Npc[], ev: number | null): void;
}

/** What the weather does to wild bushes: how much of their usual pace they grow at, and the share of what hangs on them that a day takes. */
export type Bush = { grows: number; loses: number };

/** The ground of one settlement: its strips, its wild grass, its weather. */
export interface Land {
  place: string;
  x: number;
  y: number;
  strips: Strip[];
  tufts: { x: number; y: number; left: number }[];
  sky: Sky;
  water: number; // in the ground
  warm: number; // today
  bush: Bush; // what today does to it
  spots: Spot[]; // the wild food round it
  picked: number; // heart pixels taken off them since yesterday morning
  lean: boolean; // what hung on them and what was picked would not have fed those who live here
  thin: number; // 0-1: how many of the last days were lean, the last week counting most
  hard: boolean; // the lean months are on, and nobody has yet had time to think back on them
  asleep: boolean; // the cold months: the bushes sleep
  grows: number; // days a year there's warmth to grow in, usually
}

const HOUR_MS = 3_600_000;
const MORNING = 7; // o'clock: when they look at what there is
const A_WEEK = 7; // days: one good morning doesn't end the lean months, nor one bad one begin them
const REACH = 14; // px: near enough to work it, or to put a hand in the store
const NONE = (): Record<Hurt, number> => ({ dry: 0, wet: 0, weeds: 0, frost: 0, standing: 0 });
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

const LOOK_BACK = 0.2; // `thin` under this: the lean months are over

export class Farming implements LandBrain {
  readonly kinds = ['field', 'join'] as const;
  causes: Causes | null = null;
  readonly stores: Store[] = [];
  readonly lands: Land[] = [];
  /** Every measure of grain there ever was: where it came from, and where it went. */
  readonly book = { brought: 0, reaped: 0, gleaned: 0, dried: 0, eaten: 0, sown: 0, spoilt: 0, robbed: 0, came: 0, went: 0 };
  readonly stats = { strips: 0, crops: 0, lostCrops: 0, joined: 0, turnedAway: 0, seedEaten: 0, inherited: 0, rationed: 0, tookMore: 0, putOut: 0, walkedOut: 0, tookAnyway: 0, setOut: 0, groundGiven: 0, groundKept: 0 };
  private nextId = 1;
  private callers = 0; // strangers there have been at the door
  private day: number;
  private mornings: number;
  private nextLook = 0;
  private readonly groundOf = new Map<Spot, Land>();
  private lastWork = new Map<Npc, number>();
  private ripens = new Map<string, boolean>();
  private pending: (() => void)[] = []; // told once the going that caused it is on record

  constructor(
    readonly data: FarmingData,
    private clock: DayClock,
    private main: Stage,
    readonly hooks: FarmingHooks,
  ) {
    this.day = clock.day;
    this.mornings = clock.day - 1;
    main.worldEvents.on('food-picked', (s: Spot) => {
      const l = this.groundOf.get(s);
      if (l) l.picked += this.hooks.worth(s);
    });
    // (Heard before anybody forgets the one who has gone: who was whose decides who has the store now.)
    main.worldEvents.on('npc-removed', (gone: Npc, left: boolean, cause = 'other') => this.lost(gone, left, cause));
  }

  // ---------- the ground ----------

  addLand(place: string, at: { x: number; y: number }, strips: { x: number; y: number }[], tufts: { x: number; y: number }[], sky: Sky): void {
    const warm = sky.warmth(this.day, this.hooks.dayOfYear());
    const grows = this.growingDays((d) => sky.usual(d));
    this.lands.push({
      place, ...at, sky, water: 1, warm, bush: { grows: 1, loses: 0 }, spots: [], picked: 0, lean: false, thin: 0, hard: false, asleep: this.growsAt(sky.usual(this.hooks.dayOfYear())) <= 0, grows,
      strips: strips.map((s) => ({ id: this.nextId++, ...s, soil: this.hooks.soil(s.x, s.y), rested: 1, state: 'rough', broken: false, by: null, done: 0, seed: 0, grown: 0, plants: 1, weeds: 1, reaped: 0, got: 0, gone: 0, lost: NONE(), hands: new Map() })),
      tufts: tufts.map((t) => ({ ...t, left: this.data.wild.perTuft })),
    });
  }

  /** Whose bushes are whose: each to the land it's nearest to. Call once the lands are all there. */
  shareOut(spots: readonly Spot[]): void {
    for (const s of spots) {
      const l = this.lands.reduce<Land | null>((a, b) => (!a || hypot(b.x - s.x, b.y - s.y) < hypot(a.x - s.x, a.y - s.y) ? b : a), null);
      if (!l) continue;
      l.spots.push(s);
      this.groundOf.set(s, l);
    }
  }

  landOf(at: { x: number; y: number }): Land | null {
    return this.lands.find((l) => hypot(l.x - at.x, l.y - at.y) <= 512) ?? null;
  }

  climateOf(land: Land): Climate {
    return land.sky.climate;
  }

  // ---------- the minds ----------

  // What it knows, believes and fears. A grown newcomer's is its own from wherever it came from (by the village's seed and its
  // name: no roll, and two of the same name in two villages are two people); a child starts with none.
  mind(npc: Npc): LandMind {
    if (npc.land) return npc.land;
    return (npc.land = this.drawn(new Rng(hashText(`land|${this.main.worldData.seed}|${npc.data.name}|${npc.id}`)), can(npc, 'fend')));
  }

  private drawn(rng: Rng, grown: boolean): LandMind {
    const m = this.data.mind;
    const between = ([a, b]: [number, number]) => a + (b - a) * rng.next();
    const farmed = grown && rng.next() < m.farmed;
    return { craft: farmed ? between(m.craft) : 0, hope: farmed ? between(m.hope) : 1, dread: grown ? rng.next() : 0, winter: grown ? between(m.winter) : 0, lean: 0, days: 0, saw: new Map(), fruit: 0, fruits: 0, bush: null, asked: new Map(), cold: null, colder: { days: 0, gave: 0 }, lesson: 1, low: 1, fear: 0, taught: this.day, base: 1, bad: 0, goes: 0, stays: false, outside: -Infinity };
  }

  knows(npc: Npc): boolean {
    return this.mind(npc).craft >= this.data.mind.knowsFrom;
  }

  /** How far it trusts the ground to pay, 0-1: a seed that only comes back once is worth nothing. */
  trust(npc: Npc): number {
    return clamp01((this.mind(npc).hope - 1) / (this.data.mind.sureAt - 1));
  }

  // The strips it would have sown: what those at its table would eat in the days it dreads, by what it believes a strip gives.
  wants(npc: Npc, s: Store): number {
    const gives = this.data.strip.seed * (this.mind(npc).hope - 1);
    if (gives <= 0) return 0;
    return Math.ceil((this.atTable(s).length * this.plans(npc, s) * this.mealsADay(npc)) / gives);
  }

  /** The days without wild food it lays by for: by its dread, and by what the last hard times taught it. */
  private dreads(npc: Npc): number {
    return Math.min(this.data.mind.planMost, this.data.mind.leanDays * this.mind(npc).dread * this.mind(npc).lesson);
  }

  // ...as it works towards them for a store it shares. Nobody can lay by for themselves alone: those who keep it come to the middle of
  // what they'd each do, the careless with the frightened, and each works to that as far as they hold to what is said (as in reckon).
  private plans(npc: Npc, s: Store): number {
    const own = this.dreads(npc);
    const says = s.keepers.filter((k) => can(k, 'fend') && !k.journey);
    if (says.length < 2 || !says.includes(npc)) return own;
    const said = says.reduce((a, k) => a + this.dreads(k), 0) / says.length;
    return own + (said - own) * this.keepsTo(npc, this.atTable(s));
  }

  private mealsADay(npc: Npc): number {
    return this.hooks.eatsADay(npc) / this.meal;
  }

  private get meal(): number {
    return this.hooks.items.get(this.data.store.item)?.heal ?? 1;
  }

  // ---------- the stores ----------

  /** A sack for every grown-up who founds the place, one store a household. Whether it's called seed or supper is up to who knows. */
  found(household: Npc[], sacks: number): Store {
    const s = this.start(household[0], household);
    s.grain = sacks * this.data.store.sack;
    this.book.brought += s.grain;
    this.keepSeed(s);
    return s;
  }

  private start(npc: Npc, keepers: Npc[]): Store {
    const s: Store = { id: this.nextId++, x: npc.data.x, y: npc.data.y, grain: 0, seed: 0, dried: 0, damp: 0, keepers: [...keepers], harvests: [], now: null, said: null, lines: new Map(), took: new Set(), sour: new Map(), out: new Set(), spoke: false, broke: new Set() };
    this.stores.push(s);
    return s;
  }

  /** May it eat from it: it keeps it, or it's the partner, the child, the carer or the band-mate of somebody who does. */
  mayEat(npc: Npc, s: Store): boolean {
    if (!s.keepers.length) return true; // (nobody's: whoever finds it)
    if (s.out.has(npc)) return false;
    return s.keepers.some((k) => k === npc || k.partner === npc || npc.carer === k || k.carer === npc || npc.parents.includes(k.data.name) || (!!k.band && k.band === npc.band));
  }

  atTable(s: Store): Npc[] {
    return s.keepers.length ? this.main.everyone.filter((n) => !n.journey && this.livesBy(n, s)) : [];
  }

  /** The store it works for and lives by: its own first, else the nearest it may eat from. */
  storeOf(npc: Npc): Store | null {
    const own = this.stores.find((s) => s.keepers.includes(npc));
    if (own) return own;
    let best: Store | null = null;
    for (const s of this.stores) if (s.keepers.length && this.mayEat(npc, s) && this.near(npc, s) && (!best || this.far(npc, s) < this.far(npc, best))) best = s;
    return best;
  }

  /** What could be taken out of it, in whole measures: fruit, grain and seed. (Crumbs feed nobody and tempt nobody.) */
  holds(s: Store): number {
    return Math.floor(s.dried) + Math.floor(s.grain) + Math.floor(s.seed);
  }

  private far(npc: Npc, at: { x: number; y: number }): number {
    return hypot(npc.x - at.x, npc.y - at.y);
  }

  private near(npc: Npc, s: Store): boolean {
    return this.far(npc, s) <= this.data.store.reach;
  }

  // The seed is next year's bread: how empty a heart must be before this one touches it. The surer it is that the ground
  // pays, the longer it goes hungry beside it.
  touchesSeed(npc: Npc, child: Npc = npc): boolean {
    const heart = child.life.value / Math.max(1, child.life.max);
    return heart < 0.5 - 0.4 * this.trust(npc);
  }

  // ...or it has made up its mind to, sooner than take another's.
  private mayTouchSeed(s: Store, npc: Npc, child?: Npc): boolean {
    return this.touchesSeed(npc, child) || s.broke.has(npc);
  }

  /** Where it would go for food out of a store now, for itself (or for a `child`, by how empty the child's heart is). */
  larder(npc: Npc, child?: Npc): Store | null {
    const s = this.stocked(npc, child);
    return s && (this.spared(npc, s) || (!child && this.holdsBack(npc, s))) ? null : s;
  }

  /** The wild food it goes to, further off than usual, sooner than open a store it could eat from (null = it isn't sparing one). */
  spares(npc: Npc): Spot | null {
    const s = this.stocked(npc);
    return s && (this.spared(npc, s) || this.holdsBack(npc, s)) ? this.hooks.wild(npc) : null;
  }

  // Is it sparing the store while the bushes bear? Not once it has made up its mind to open it.
  private spared(npc: Npc, s: Store): boolean {
    return !s.broke.has(npc) && this.leaves(npc, s);
  }

  // On short rations: its heart is as full as it lets the store keep it.
  private holdsBack(npc: Npc, s: Store): boolean {
    const line = s.lines.get(npc);
    if (s.broke.has(npc)) return false;
    return line !== undefined && line < 1 && heartOf(npc) >= line;
  }

  // ---------- a ration is a promise to oneself, and so is the seed ----------

  // The store of its own that it is keeping itself from just now: by its ration, or because nothing but the seed is left in it. (A ration
  // never keeps a child from a store: only the seed can, when it is for one.)
  private promised(npc: Npc, child?: Npc): { s: Store; seed: boolean } | null {
    const open = this.stocked(npc, child);
    if (open) return !child && this.holdsBack(npc, open) ? { s: open, seed: false } : null;
    let best: Store | null = null;
    for (const s of this.stores) if (s.seed >= 1 && (this.mayEat(npc, s) || (!!child && this.mayEat(child, s))) && (this.homeAt(npc, s) || this.near(npc, s)) && (!best || this.far(npc, s) < this.far(npc, best))) best = s;
    return best && { s: best, seed: true };
  }

  /**
   * What breaking its word to itself would be to it: the share of the lean months it thinks the store will fall short by (`short`), how far it
   * is ready to go hungry so that it won't (`ready`), how far it holds to what was said (`keeps`), who else eats there by that word, and
   * whether it is the seed. Null = nothing of its own is being kept from it.
   */
  rationed(npc: Npc, child?: Npc): { x: number; y: number; seed: boolean; short: number; ready: number; keeps: number; mates: Npc[] } | null {
    const mine = this.promised(npc, child);
    if (!mine) return null;
    const { s, seed } = mine;
    const table = this.atTable(s);
    return {
      x: s.x, y: s.y, seed, short: 1 - clamp01(this.daysLeft(s) / Math.max(1, this.ahead(npc))), ready: this.resolve(npc, table), keeps: this.keepsTo(npc, table),
      mates: table.filter((n) => n !== npc && can(n, 'witness')),
    };
  }

  /** It breaks its word until the morning, and goes to its store as anybody would (Needs). Whoever sees it eat takes it as they would. */
  breakRation(npc: Npc, child?: Npc, sooner = false): void {
    const mine = this.promised(npc, child);
    if (!mine) return;
    mine.s.broke.add(npc);
    const why = `${mine.seed ? 'THE SEED' : 'THEIR RATION'}, ${sooner ? 'SOONER THAN ANOTHER\'S BREAD' : 'WITH NOBODY TO TAKE FROM'}`;
    this.causes?.event('broke-ration', npc.id, why, { target: child && child.id, detail: { ...(child && { for: child.data.name }), sooner: sooner ? 1 : 0, store: mine.s.id, seed: mine.seed ? 1 : 0, heart: Math.round(heartOf(npc) * 100), grown: this.atTable(mine.s).filter((n) => n !== npc && can(n, 'witness')).length } });
  }

  // ---------- asked for a child ----------

  /** Does `keeper` keep a store with food in it, at hand, that `asker` has no claim on? (Never the seed: that is next year's.) */
  canGive(keeper: Npc, asker: Npc): boolean {
    return !!this.givingStore(keeper, asker);
  }

  /** How far `keeper` thinks that store will see its table through the lean months, 0-1 (1 = all of them, or they aren't on). */
  canSpare(keeper: Npc, asker: Npc): number {
    const s = this.givingStore(keeper, asker);
    if (!s || (this.landOf(s)?.thin ?? 0) < 0.5) return 1;
    return clamp01(this.daysLeft(s) / Math.max(1, this.ahead(keeper)));
  }

  /** `keeper` takes one measure out of it for `asker`: the store's, not what is in the keeper's hands. Null = none. */
  handOut(keeper: Npc, asker: Npc): ItemDef | null {
    const store = this.givingStore(keeper, asker);
    const item = store ? this.out(keeper, store) : null;
    if (item) this.book.eaten++;
    return item;
  }

  private givingStore(keeper: Npc, asker: Npc): Store | null {
    return this.stores.find((s) => s.keepers.includes(keeper) && (s.dried >= 1 || s.grain >= 1) && this.near(keeper, s) && !this.mayEat(asker, s)) ?? null;
  }

  // It leaves the store be while any bush within a walk bears, unless there's more in it than it dreads needing. (A child goes
  // by the grown-ups who keep it: it has no winters of its own to dread.)
  private leaves(npc: Npc, s: Store): boolean {
    if (!s.keepers.length) return false;
    const says = can(npc, 'care') ? [npc] : [npc, ...s.keepers.filter((k) => can(k, 'care'))];
    return Math.max(...says.map((n) => this.dreads(n))) > this.daysLeft(s) && !!this.hooks.wild(npc);
  }

  // It lives beside it: however far it has strayed, it knows the way home to its own bread.
  private homeAt(npc: Npc, s: Store): boolean {
    return hypot(npc.data.x - s.x, npc.data.y - s.y) <= this.data.store.reach;
  }

  // The nearest store with something in it that it may eat, and would (the seed: touchesSeed).
  private stocked(npc: Npc, child?: Npc): Store | null {
    let best: Store | null = null;
    for (const s of this.stores) {
      // (For a child that belongs there whoever raises it may take some, though they don't eat there themselves.)
      if (!(this.mayEat(npc, s) || (child && this.mayEat(child, s))) || !(this.near(npc, s) || this.homeAt(npc, s))) continue;
      if (s.dried < 1 && s.grain < 1 && !(s.seed >= 1 && this.mayTouchSeed(s, npc, child))) continue;
      if (!best || this.far(npc, s) < this.far(npc, best)) best = s;
    }
    return best;
  }

  /** It takes one out to eat, and what its hands hold for the way. Null = none. */
  draw(npc: Npc, child?: Npc): ItemDef | null {
    const s = this.larder(npc, child);
    if (!s || this.far(npc, s) > REACH * 2) return null;
    if (!s.keepers.length) this.takeOver(npc, s);
    const one = this.out(npc, s, child);
    if (!one) return null;
    this.book.eaten++;
    if (!child) this.tookMore(npc, s);
    this.fill(npc, s, child, heartOf(npc) + (one.heal ?? 0) / Math.max(1, npc.life.max));
    return one;
  }

  /** ...only what its hands hold, for a child. True = it has some. */
  takeSome(npc: Npc, child: Npc): boolean {
    const s = this.larder(npc, child);
    if (!s || this.far(npc, s) > REACH * 2) return false;
    this.fill(npc, s, child);
    return !!npc.pouch?.hasFood;
  }

  // (`heart` = how full its own is by now: on short rations it takes no more for the way than would fill it that far.)
  private fill(npc: Npc, s: Store, child?: Npc, heart = 0): void {
    const line = child ? 1 : (s.lines.get(npc) ?? 1);
    while (npc.pouch && !npc.pouch.full) {
      const held = npc.pouch.items.reduce((a, i) => a + (i.heal ?? 0), 0) / Math.max(1, npc.life.max);
      if (line < 1 && heart + held >= line) return;
      const item = this.out(npc, s, child);
      if (!item) return;
      npc.pouch.add(item.id);
      this.book.eaten++;
    }
  }

  private out(npc: Npc, s: Store, child?: Npc): ItemDef | null {
    const dried = s.dried >= 1; // (what keeps worst goes first)
    const item = this.hooks.items.get(dried ? this.data.store.driedItem : this.data.store.item) ?? null;
    if (dried) s.dried--;
    else if (s.grain >= 1) s.grain--;
    else if (s.seed >= 1 && this.mayTouchSeed(s, npc, child)) {
      const first = this.stats.seedEaten;
      s.seed--;
      this.stats.seedEaten++;
      if (!this.ateSeed.has(s)) this.causes?.event('ate-seed', npc.id, child ? 'FED A CHILD THE SEED CORN' : 'ATE THE SEED CORN', { target: child?.id, detail: { left: Math.floor(s.seed), hope: Math.round(this.mind(npc).hope * 10) / 10, nth: first } });
      this.ateSeed.add(s);
    } else return null;
    if (this.holds(s) < 1) this.causes?.event('store-empty', npc.id, 'THE STORE IS EMPTY', { detail: { mouths: this.atTable(s).length } });
    return item;
  }

  // It has just eaten with a heart fuller than was said. Whoever is by sees it, and holds it against them if they live by that store too.
  private tookMore(npc: Npc, s: Store): void {
    if (s.said === null || s.lines.size < 2 || !s.lines.has(npc) || heartOf(npc) < s.said + this.data.ration.margin) return;
    const by = this.hooks.saw(npc).filter((n) => n !== npc && this.livesBy(n, s));
    const first = !s.took.has(npc);
    s.took.add(npc);
    if (!first && !by.length) return;
    if (first) this.stats.tookMore++;
    const ev = first ? (this.causes?.event('took-more', npc.id, by.length ? 'SEEN' : 'NOBODY SAW', { target: by[0]?.id, detail: { store: s.id, heart: Math.round(heartOf(npc) * 100), said: Math.round(s.said * 100), saw: by.map((n) => n.data.name).join(', ') } }) ?? null) : null;
    for (const n of by) this.hooks.remember(n, npc, 'ateMore', ev);
  }

  private readonly ateSeed = new Set<Store>(); // (told once a harvest)

  /** The store of somebody else nearest to it, with anything in it: what the desperate look at. */
  storeToRob(npc: Npc, radius: number): Store | null {
    let best: Store | null = null;
    for (const s of this.stores) {
      if (this.holds(s) < 1 || this.mayEat(npc, s) || this.far(npc, s) > radius) continue;
      if (!best || this.far(npc, s) < this.far(npc, best)) best = s;
    }
    return best;
  }

  /** The keeper a thief would have to face: the one nearest the store, of those at home and old enough to mind (else of them all). */
  keeperAt(s: Store): Npc {
    const minds = s.keepers.filter((k) => can(k, 'choose') && !k.journey);
    return (minds.length ? minds : s.keepers).reduce((a, b) => (this.far(b, s) < this.far(a, s) ? b : a));
  }

  /** What two hands carry off: one is returned, the rest is in the thief's pouch. */
  rob(npc: Npc, s: Store): ItemDef | null {
    const take = (): ItemDef | null => {
      const what = s.dried >= 1 ? 'dried' : s.grain >= 1 ? 'grain' : s.seed >= 1 ? 'seed' : null;
      if (!what) return null;
      s[what]--;
      this.book.robbed++;
      return this.hooks.items.get(what === 'dried' ? this.data.store.driedItem : this.data.store.item) ?? null;
    };
    const item = take();
    const more = item && npc.pouch && npc.pouch.items.length + 1 < 2 ? take() : null;
    if (more) npc.pouch!.add(more.id);
    return item;
  }

  /** Days those who eat from it could live on it alone. */
  daysLeft(s: Store): number {
    const eat = this.atTable(s).reduce((a, n) => a + this.mealsADay(n), 0);
    return eat > 0 ? (s.grain + s.dried) / eat : Infinity;
  }

  /** Days until the next grain could be in, by the weather there usually is: what stands in the ground, else what could be sown next (`fresh`: only that). */
  toHarvest(s: Store, fresh = false): number {
    const land = this.landOf(s);
    if (!land) return 365;
    // (A crop not sown yet: the same answer all day, for everybody there.)
    if (!fresh) return this.daysToHarvest(s, land, false);
    const key = `${land.place} ${this.hooks.dayOfYear()}`;
    let days = this.freshIn.get(key);
    if (days === undefined) this.freshIn.set(key, (days = this.daysToHarvest(s, land, true)));
    return days;
  }
  private readonly freshIn = new Map<string, number>();

  private daysToHarvest(s: Store, land: Land, fresh: boolean): number {
    const standing = fresh ? [] : land.strips.filter((p) => p.by === s && (p.state === 'sown' || p.state === 'ripe'));
    const from = this.hooks.dayOfYear();
    const ripe = this.data.strip.ripeAfter;
    let need = standing.length ? ripe - Math.max(...standing.map((p) => p.grown)) : Infinity;
    for (let d = 0; d < 365; d++) {
      if (need === Infinity && this.wouldRipen(land, (from + d) % 365)) need = ripe;
      if (need <= 0) return d + 1;
      need -= this.growsAt(land.sky.usual((from + d) % 365));
    }
    return 365;
  }

  /**
   * Heart pixels a day a settlement's stores can give (Crowding counts it with what grows back): spread over the days until a
   * crop not sown yet could be in, so that a place doesn't look rich for a week because its grain is ripe.
   */
  kept(place: { x: number; y: number }): number {
    let n = 0;
    for (const s of this.stores) if (s.keepers.length && hypot(s.x - place.x, s.y - place.y) <= 512) n += ((s.grain + s.dried) * this.meal) / this.toHarvest(s, true);
    return n;
  }

  // ---------- keeping seed back ----------

  // Whoever knows best at the table says how much is kept back: enough for the strips they want next, but no more than a
  // share of it all, the bigger the surer they are.
  private keepSeed(s: Store): void {
    const all = s.grain + s.seed;
    const [least, more] = this.data.store.seedMost;
    const best = this.master(s);
    const want = best ? Math.min(this.wants(best, s) * this.data.strip.seed, all * (s.harvests.length ? least + more * this.trust(best) : 1)) : 0;
    s.seed = Math.floor(want);
    s.grain = all - s.seed;
  }

  // The one at the table who knows the land best (null = nobody knows it).
  private master(s: Store): Npc | null {
    const who = this.atTable(s).filter((n) => can(n, 'choose') && this.knows(n));
    return who.length ? who.reduce((a, b) => (this.mind(b).craft > this.mind(a).craft ? b : a)) : null;
  }

  // ---------- who has it when somebody goes ----------

  private lost(gone: Npc, left: boolean, cause: string): void {
    this.lastWork.delete(gone);
    for (const s of this.stores) {
      s.lines.delete(gone);
      s.took.delete(gone);
      s.out.delete(gone);
      s.broke.delete(gone);
    }
    for (const l of this.lands) for (const p of l.strips) p.hands.delete(gone);
    if (!left && cause === 'starved') for (const n of this.main.everyone) if (n !== gone && can(n, 'witness') && n.settlement === gone.settlement) this.fear(n, this.data.mind.dreadPerDeath);
    for (const s of this.stores) {
      if (!s.keepers.includes(gone)) continue;
      const heirs = this.main.everyone.filter((n) => n !== gone && !n.journey && this.livesBy(n, s));
      s.keepers = s.keepers.filter((k) => k !== gone);
      if (s.keepers.length) continue;
      s.keepers = heirs.filter((n) => !this.stores.some((o) => o !== s && o.keepers.includes(n)));
      if (!s.keepers.length) this.abandon(s);
      const first = s.keepers[0];
      if (first && this.holds(s) >= 1) this.pending.push(() => this.handed(first, s, gone.data.name));
    }
  }

  // Its ground is nobody's. (What stands on it is whoever's who reaps it.)
  private abandon(s: Store): void {
    s.now = null; // (nobody is left to have had a harvest)
    for (const l of this.lands)
      for (const p of l.strips) {
        if (p.by !== s) continue;
        p.by = null;
        // (What was brought in is with the store that had it: whoever reaps the rest has only the rest to count.)
        [p.gone, p.got] = [p.reaped, 0];
        if (p.state === 'dug') p.state = 'rough';
      }
  }

  private handed(npc: Npc, s: Store, from: string): void {
    this.stats.inherited++;
    this.causes?.event('inherited', npc.id, 'HAS THE STORE NOW', { detail: { from, left: Math.floor(this.holds(s)) } });
  }

  // The going is on record: what it led to comes after it.
  told(): void {
    for (const tell of this.pending.splice(0)) tell();
  }

  // It leaves the store it kept for `s`. If nobody else kept that one, all of it comes along, its ground too.
  private bring(npc: Npc, s: Store): void {
    for (const mine of this.stores) {
      if (mine === s || !mine.keepers.includes(npc)) continue;
      mine.keepers = mine.keepers.filter((n) => n !== npc);
      if (mine.keepers.length) continue;
      const all = s.grain + s.seed + mine.grain + mine.seed;
      s.damp = all > 0 ? (s.damp * (s.grain + s.seed) + mine.damp * (mine.grain + mine.seed)) / all : 0;
      s.grain += mine.grain;
      s.seed += mine.seed;
      s.dried += mine.dried;
      mine.grain = mine.seed = mine.dried = 0;
      // (The part of its harvest that is in already goes on the same account.)
      if (mine.now) this.count(s, { ...mine.now });
      mine.now = null;
      for (const l of this.lands) for (const p of l.strips) if (p.by === mine) p.by = s;
    }
  }

  private takeOver(npc: Npc, s: Store): void {
    if (this.stores.some((o) => o !== s && o.keepers.includes(npc))) return; // (it has its own: it only eats here)
    s.keepers = [npc];
    this.handed(npc, s, '');
  }

  private fear(npc: Npc, by: number): void {
    const m = this.mind(npc);
    m.dread += by * (1 - m.dread);
  }

  // ---------- the days ----------

  // Call every step.
  update(): void {
    while (this.day < this.clock.day) {
      this.day++;
      this.daily();
    }
    if (this.clock.elapsed >= this.nextLook) {
      this.nextLook = this.clock.elapsed + HOUR_MS;
      this.look();
    }
    if (this.mornings < this.day && this.clock.hour >= MORNING) {
      this.mornings = this.day;
      this.morning();
    }
  }

  // ---------- the mornings: what there is, and how long it must last ----------

  private morning(): void {
    const { mind: m } = this.data;
    const height = this.hooks.dayOfYear() === m.reckonsOnDay;
    for (const l of this.lands) {
      const here = this.main.everyone.filter((n) => !n.journey && this.livesOn(n, l));
      const hangs = l.spots.reduce((a, s) => a + (this.main.hasFood(s) ? this.hooks.worth(s) : 0), 0);
      l.lean = hangs + l.picked < here.reduce((a, n) => a + this.hooks.eatsADay(n), 0);
      const given = l.picked / this.meal;
      l.picked = 0;
      l.thin += ((l.lean ? 1 : 0) - l.thin) / A_WEEK;
      const slept = l.asleep;
      l.asleep = this.growsAt(l.sky.usual(this.hooks.dayOfYear())) <= 0;
      if (l.thin >= 0.5) l.hard = true;
      const over = l.hard && l.thin < LOOK_BACK;
      if (over) l.hard = false;
      // (A winter that asked nothing of anybody teaches too: when the bushes wake, or, where they never sleep, on the first of March.)
      const spring = !l.hard && (slept ? !l.asleep : l.grows >= 365 && this.hooks.dayOfYear() === 59);
      for (const n of here) {
        if (!can(n, 'witness')) continue;
        const mine = this.mind(n);
        mine.days++;
        if (l.lean) mine.lean++;
        if (height) this.winterWas(n, mine);
        if (l.asleep) {
          mine.colder.days++;
          mine.colder.gave += given;
        } else if (slept) this.coldWas(l, mine, hangs / this.meal);
        if (l.thin >= 0.5) this.felt(n, mine);
        if (over || (spring && this.day - mine.taught > 180)) this.taught(n, mine, over);
      }
      this.roads(l, here);
      for (const s of [...this.stores]) {
        if (this.landOf(s) !== l) continue;
        this.fallOut(s);
        this.reckon(s, l, height);
      }
    }
  }

  // The bushes are awake again. What they gave while they slept: all that was picked off them, and what was still hanging there at the end.
  private coldWas(l: Land, mine: LandMind, hangs: number): void {
    const { days, gave } = mine.colder;
    mine.colder = { days: 0, gave: 0 };
    if (days * 2 < 365 - l.grows) return; // (seen by half or less, it says nothing)
    const was = { days, gave: (gave + hangs) / days };
    const by = mine.cold ? this.data.mind.seen : 1;
    mine.cold = { days: (mine.cold?.days ?? 0) * (1 - by) + was.days * by, gave: (mine.cold?.gave ?? 0) * (1 - by) + was.gave * by };
  }

  // ---------- what hard times teach the next year's work ----------

  // A morning in the lean months: how empty its heart is, and how far short it reckons what it lives by will fall.
  private felt(npc: Npc, mine: LandMind): void {
    const s = this.storeOf(npc);
    mine.low = Math.min(mine.low, heartOf(npc));
    if (can(npc, 'choose')) mine.fear = Math.max(mine.fear, 1 - clamp01((s ? this.daysLeft(s) : 0) / Math.max(1, this.ahead(npc))));
  }

  // They are over. Whoever starved in them, or feared to (which teaches half as much), lays by that much more for the next. After an easy
  // winter half of what was learned is forgotten, and whoever dreads little lays by less than before.
  private taught(npc: Npc, mine: LandMind, hard: boolean): void {
    const was = mine.lesson;
    const [starved, feared] = [clamp01(1 - 2 * mine.low), mine.fear / 2];
    const same = hard && mine.bad > 0 && this.day - mine.taught <= 180; // (the same hard times, come back after a few good weeks)
    const bad = hard ? Math.max(starved, feared, same ? mine.bad : 0) : 0;
    const { forgets } = this.data.mind;
    if (hard && bad <= 0 && this.day - mine.taught <= 180) return;
    if (!same) mine.base = was;
    mine.bad = bad;
    mine.lesson = bad > 0 ? mine.base * (1 + bad) : (1 + (was - 1) * (1 - forgets)) * (1 - forgets * (1 - mine.dread));
    [mine.low, mine.fear, mine.taught] = [1, 0, this.day];
    const now = this.dreads(npc);
    const before = Math.min(this.data.mind.planMost, this.data.mind.leanDays * mine.dread * was);
    if (!can(npc, 'fend') || Math.abs(now - before) < 5) return;
    this.causes?.event('lesson', npc.id, bad <= 0 ? (hard ? 'CAME THROUGH WELL' : 'AN EASY WINTER') : starved >= feared ? 'WENT HUNGRY' : 'FEARED TO GO HUNGRY', { detail: { was: Math.round(was * 100), now: Math.round(mine.lesson * 100), before: Math.round(before), plans: Math.round(now) } });
  }

  // ---------- the road ----------

  /**
   * Would it shut the door and walk to where people are? What pulls (having nobody, bread that won't last) against what holds it here: a
   * grave, a field sown, more bread than it can carry off, and the road itself, which it dreads as it dreads the lean months, and more in them.
   */
  wouldGo(npc: Npc): { pull: [string, number][]; hold: [string, number][]; much: number } {
    const m = this.mind(npc);
    const l = this.landOf(npc.data);
    const s = this.storeOf(npc);
    const lasts = clamp01(this.lasts(npc, 0));
    const sown = !!s && !!l?.strips.some((p) => p.by === s && (p.state === 'sown' || p.state === 'ripe'));
    const grave = npc.dead.reduce((a, d) => (d.hold > (a?.hold ?? 0) ? d : a), null as { name: string; hold: number } | null);
    const pull: [string, number][] = [['HAD NOBODY LEFT', this.hooks.alone(npc)], ['THE BREAD WOULD NOT LAST', (1 - lasts) * Math.max(m.dread, 1 - heartOf(npc))]];
    const hold: [string, number][] = [[`THE GRAVE OF ${grave?.name ?? ''}`, grave?.hold ?? 0], ['A FIELD SOWN', sown ? this.trust(npc) : 0], ['BREAD TO STAY FOR', lasts * m.dread], ['DREADS THE ROAD', m.dread * ((l?.thin ?? 0) >= 0.5 ? 1 : 0.5)]];
    const all = (parts: [string, number][]) => parts.reduce((a, [, n]) => a + n, 0);
    return { pull, hold, much: all(pull) - all(hold) - this.data.join.yesFrom }; // (nobody leaves home over a trifle)
  }

  // Whoever is left alone here, and two with nothing in store: only they could shut the door behind them.
  private last(npc: Npc, l: Land): boolean {
    const grown = this.main.everyone.filter((n) => !n.journey && can(n, 'leave') && this.livesOn(n, l));
    return grown.includes(npc) && (grown.length === 1 || (grown.length === 2 && this.stores.every((s) => !this.mayEat(npc, s) || this.landOf(s) !== l || this.holds(s) < 1)));
  }

  // Every morning they ask themselves. After a week of mornings that all say go, they go. Two who are each other's go together or stay
  // together; whoever of the two is still being raised goes along.
  private roads(l: Land, here: Npc[]): void {
    const could = here.filter((n) => this.last(n, l));
    for (const n of here) if (!could.includes(n)) this.mind(n).goes = 0;
    for (const n of could) {
      const { pull, hold, much } = this.wouldGo(n);
      const m = this.mind(n);
      m.goes = much > 0 ? m.goes + 1 : 0;
      if (much > 0 || m.stays || pull[0][1] < 0.5) continue;
      m.stays = true;
      const [why, by] = hold.reduce((a, b) => (b[1] > a[1] ? b : a));
      this.causes?.event('stays-on', n.id, why, { detail: { alone: Math.round(pull[0][1] * 100), much: Math.round(by * 100) } });
    }
    const minor = (n: Npc) => !can(n, 'love') && could.some((o) => o !== n && (n.carer === o || n.parents.includes(o.data.name)));
    const ready = could.filter((n) => this.mind(n).goes >= A_WEEK && !minor(n));
    if (!ready.length) return;
    const stays = could.filter((n) => !ready.includes(n) && !minor(n));
    if (stays.some((o) => ready.some((n) => this.own(n, o)))) return;
    const goers = [...ready, ...could.filter(minor)];
    this.setOut([...goers, ...here.filter((n) => !could.includes(n) && !can(n, 'leave') && (!stays.length || (n.carer && goers.includes(n.carer))))], l);
  }

  // They take what they can carry: seed first, up to half of it, if they know the ground, then what keeps worst.
  private setOut(goers: Npc[], l: Land): void {
    const [first] = goers;
    const { pull, hold } = this.wouldGo(first);
    const sack: Sack = { grain: 0, seed: 0, dried: 0 };
    let room = goers.filter((n) => can(n, 'fend')).length * this.data.mind.carries || this.data.mind.carries / 2;
    const mine = this.stores.filter((s) => this.landOf(s) === l && goers.some((n) => this.mayEat(n, s)));
    const take = (what: keyof Sack, most: number) => {
      for (const s of mine) {
        const n = Math.min(s[what], most, room);
        s[what] -= n;
        sack[what] += n;
        most -= n;
        room -= n;
      }
    };
    if (goers.some((n) => this.knows(n) && this.trust(n) > 0)) take('seed', room / 2);
    take('dried', room);
    take('grain', room);
    take('seed', room);
    this.book.went += sack.grain + sack.seed + sack.dried;
    first.sack = sack;
    // (The door is shut: what is left belongs to those who stay, or to whoever finds it.)
    for (const s of this.stores) {
      if (!s.keepers.some((k) => goers.includes(k))) continue;
      s.keepers = s.keepers.filter((k) => !goers.includes(k));
      if (!s.keepers.length) this.abandon(s);
    }
    this.stats.setOut += goers.length;
    const top = (parts: [string, number][]) => parts.reduce((a, b) => (b[1] > a[1] ? b : a));
    const ev = this.causes?.event('set-out', first.id, top(pull)[0], {
      detail: {
        with: goers.slice(1).map((n) => n.data.name).join(', '), took: Math.round(sack.grain + sack.dried), seed: Math.round(sack.seed), left: Math.round(mine.reduce((a, s) => a + this.holds(s), 0)),
        alone: Math.round(pull[0][1] * 100), short: Math.round(pull[1][1] * 100), held: top(hold)[1] >= 0.05 ? top(hold)[0] : '', heart: Math.round(heartOf(first) * 100),
      },
    }) ?? null;
    this.hooks.setOut(goers, ev);
  }

  /** One out of the sack on the road (what keeps worst first, the seed last). */
  fromSack(npc: Npc): ItemDef | null {
    const sack = npc.sack;
    const what = (['dried', 'grain', 'seed'] as const).find((k) => (sack?.[k] ?? 0) >= 1);
    if (!sack || !what) return null;
    sack[what]--;
    return this.hooks.items.get(what === 'dried' ? this.data.store.driedItem : this.data.store.item) ?? null;
  }

  /** The next stranger down the road: what they know, how thin they are, what they still have of the sack they set off with, who is with them. By the seed. */
  stranger(): Caller {
    const { caller: c, mind: m } = this.data;
    const rng = new Rng(hashText(`caller|${this.main.worldData.seed}|${++this.callers}`));
    const between = ([a, b]: [number, number]) => a + (b - a) * rng.next();
    const land = this.drawn(rng, true);
    const heart = between(c.heart);
    const has = rng.next() * m.carries;
    const seed = land.craft >= m.knowsFrom ? has / 2 : 0;
    const child = rng.next() < c.child ? Math.floor(between([c.childYears[0], c.childYears[1] + 1])) : null;
    return { land, heart, sack: { grain: has - seed, seed, dried: 0 }, hands: 1, kids: child === null ? 0 : 1, child };
  }

  /** Those of this world who come to another door: what can be seen of them. */
  callerOf(npc: Npc, others: Npc[]): Caller {
    const kids = others.filter((n) => !can(n, 'fend')).length;
    return { land: this.mind(npc), heart: heartOf(npc), sack: npc.sack ?? { grain: 0, seed: 0, dried: 0 }, hands: 1 + others.length - kids, kids, child: null };
  }

  /** They were let in (or there was nobody to ask): what they carry goes where they said it would. */
  settles(npcs: Npc[], c: Caller, v: Verdict | null): void {
    const [npc] = npcs;
    npc.land = c.land;
    npc.land.taught = this.day; // (whatever the winters were where they come from, they weren't here for them)
    npc.sack = null;
    const host = v ? this.storeOf(v.by) : null;
    const { sack } = c;
    const all = sack.grain + sack.seed + sack.dried;
    this.book.came += all;
    const into = (s: Store, what: Partial<Sack>) => {
      for (const k of ['grain', 'seed', 'dried'] as const) s[k] += what[k] ?? 0;
    };
    if (v?.offers.includes('outside')) for (const n of npcs) this.mind(n).outside = this.clock.elapsed + 365 * 24 * HOUR_MS;
    if (host && v?.offers.includes('work')) {
      into(host, sack);
      this.stats.joined++;
      for (const n of npcs) {
        if (!host.keepers.includes(n)) host.keepers.push(n);
        host.out.delete(n);
      }
      return;
    }
    const given = host && v?.offers.includes('seed') ? sack.seed : 0;
    if (host) host.seed += given;
    if (all - given > 0) into(this.start(npc, npcs), { ...sack, seed: sack.seed - given });
  }

  // The days of the year there's warmth to grow in.
  private growingDays(usual: (d: number) => number): number {
    let n = 0;
    for (let d = 0; d < 365; d++) if (this.growsAt(usual(d)) > 0) n++;
    return n;
  }

  /**
   * A LAND'S OWN CALENDAR. The seasons food grows by are written down for a mild land (survival.json). Its plants wake when it's warm enough
   * to grow, bear, and sleep when it's too cold; so do another land's, on its own days. The growing days there are laid over the growing
   * days of the mild land, from the middle of summer either way, and the cold ones over the cold: `share` = the date there (0-1 of the
   * year), and what comes back is the date it's like. A short cold summer hurries through all of it; a land that is never cold never sleeps.
   */
  dateOver(spot: Spot, share: number): number {
    const l = this.groundOf.get(spot);
    if (!l) return share;
    this.mildGrows ??= this.growingDays((d) => l.sky.usual(d, this.data.sky.mild));
    const summer = this.data.sky.coldestDay / 365 + 0.5;
    const [here, mild] = [l.grows / 730, this.mildGrows / 730];
    const off = ((share - summer + 1.5) % 1) - 0.5; // -0.5 to 0.5: from the middle of summer
    const by = Math.abs(off);
    const like = by <= here ? (by / here) * mild : mild + ((by - here) / (0.5 - here)) * (0.5 - mild);
    return (summer + Math.sign(off) * like + 1) % 1;
  }
  private mildGrows: number | null = null;

  private livesOn(npc: Npc, l: Land): boolean {
    return this.landOf(npc.data) === l;
  }

  // At the height of summer it knows what the last winter was. Seen whole, it counts for as much as all it knew before; seen in part,
  // only if that part was longer already than any it knew.
  private winterWas(npc: Npc, mine: LandMind): void {
    const { seen, wholeYear } = this.data.mind;
    const [knew, was] = [mine.winter, mine.lean];
    if (mine.days >= wholeYear || (knew > 0 && was > knew)) {
      mine.winter = knew > 0 ? knew + (was - knew) * seen : was; // (the first one it ever saw is all it knows)
      this.causes?.event('winter', npc.id, was > knew ? 'LONGER THAN IT RECKONED' : 'SHORTER THAN IT RECKONED', { detail: { knew: Math.round(knew), was, now: Math.round(mine.winter) } });
    }
    [mine.lean, mine.days, mine.fruits, mine.fruit] = [0, 0, mine.fruit, 0];
  }

  // ---------- what each knows of the village's bread ----------

  // Everybody knows the store they live by; anybody else's only by having stood beside it.
  private look(): void {
    for (const n of this.main.everyone) {
      if (n.journey || !can(n, 'witness')) continue;
      for (const s of this.stores) {
        const d = this.far(n, s);
        if (d <= this.data.store.reach && (this.mayEat(n, s) || (!n.asleep && d <= this.data.mind.watchRadius))) this.knowsOf(n, s.id, { food: s.grain + s.dried, dried: s.dried, seed: s.seed, at: this.clock.elapsed });
      }
    }
  }

  private knowsOf(npc: Npc, id: number, seen: Seen): void {
    const m = this.mind(npc);
    m.saw.set(id, seen);
    let fruit = 0;
    for (const s of this.stores) fruit += m.saw.get(s.id)?.dried ?? 0;
    m.fruit = Math.max(m.fruit, fruit);
  }

  /**
   * How much of the lean months the village's bread would last with `extra` more to feed (1 = all of them), as far as `npc` knows: the stores
   * as it last saw them or heard of them, against the days it reckons with. In the lean months that is what's there, for the days that
   * are left. The rest of the year, and for a child, who won't be here until the next ones (`child`), it's the whole of the next ones,
   * and what it believes the ground will give over the seed, and the fruit they laid by last year, count too.
   * Whoever has seen the cold months through counts what the bushes gave in them too, against every mouth there is.
   * (`more`: what somebody at the door carries, and whether they'd live by no store here: then they only eat what the bushes give.)
   */
  lasts(npc: Npc, extra: number, child = false, more: { food?: number; seed?: number; outside?: boolean } = {}): number {
    const l = this.landOf(npc.data);
    if (!l) return 0;
    const m = this.mind(npc);
    const meals = this.main.everyone.reduce((a, n) => a + (!n.journey && this.livesOn(n, l) ? this.mealsADay(n) : 0), 0);
    const mouths = extra * this.mealsADay(npc);
    const known = { food: more.food ?? 0, seed: more.seed ?? 0 };
    for (const s of this.stores) {
      const seen = this.landOf(s) === l ? m.saw.get(s.id) : undefined;
      if (!seen) continue;
      known.food += seen.food;
      known.seed += seen.seed;
    }
    const lean = l.thin >= 0.5;
    const now = (lean || (!!m.cold && l.asleep)) && !child;
    const left = m.cold ? Math.abs(m.cold.days - m.colder.days) : this.ahead(npc);
    const days = now ? left : m.cold ? m.cold.days : m.winter;
    const bushes = m.cold?.gave ?? 0;
    const eaten = more.outside ? Math.max(0, meals - Math.max(0, bushes - mouths)) : Math.max(0, meals + mouths - bushes);
    if (days < 1 || eaten <= 0) return 1;
    let has = known.food;
    if (!now) {
      // (Anybody can see what stands in the fields.)
      const inGround = l.strips.reduce((a, p) => a + (p.state === 'sown' || p.state === 'ripe' ? p.seed * (1 - p.reaped) : 0), 0);
      if (lean || (m.cold && l.asleep)) has = Math.max(0, has - left * eaten);
      has = Math.max(has, m.fruits) + (known.seed + inGround) * Math.max(0, m.hope - 1);
    }
    return has / (days * eaten);
  }

  /** The lean months are on, and it doesn't think the bread will last them. */
  short(npc: Npc): boolean {
    return (this.landOf(npc.data)?.thin ?? 0) >= 0.5 && this.lasts(npc, 0) < 1;
  }

  /** A stranger at `at`: whoever is nearest and awake is asked, and decides as they would for a store of their own. Null = nobody to ask. */
  // (`c` = what can be seen of them: a mouth, two hands and what they carry. A plain no isn't the end of it: they offer what they have, one
  // thing after another. Whoever is asked has had somebody to speak to, whatever the answer.)
  admits(at: { x: number; y: number }, c: Caller | null = null): Verdict | null {
    const l = this.landOf(at);
    const here = this.main.everyone.filter((n) => !n.journey && can(n, 'care') && l && this.livesOn(n, l));
    const awake = here.filter((n) => !n.asleep);
    const by = (awake.length ? awake : here).reduce<Npc | null>((a, n) => (!a || this.far(n, at) < this.far(a, at) ? n : a), null);
    if (!by) return null;
    const alone = this.hooks.alone(by);
    let said: Verdict | null = null;
    const tried = new Set<Offer>();
    for (const offers of c ? this.offers(by, c) : [[]]) {
      const outside = offers.includes('outside');
      // (Whoever would live by no store here eats their own: it feeds nobody else.)
      const food = c ? { food: outside ? 0 : c.sack.grain + c.sack.dried, seed: outside && !offers.includes('seed') ? 0 : c.sack.seed, outside } : {};
      const lasts = this.lasts(by, c ? c.hands + c.kids : 1, false, food);
      said = { by, lasts, offers, alone, ...this.weigh(by, c ? this.sees(by, c, offers, lasts) : [], lasts, 1 + (c?.kids ?? 0), this.staysFor(by)) };
      if (said.yes) break;
      for (const o of offers) tried.add(o);
    }
    if (said && !said.yes) said.offers = [...tried];
    this.hooks.spoke(by);
    return said;
  }

  // What somebody at the door offers, in turn: nothing yet; the seed they carry; their work besides, if they have the strength; and last to
  // live by no store here, if they dare: whoever dreads the lean months most, and isn't starving, sooner tries the next door.
  private offers(by: Npc, c: Caller): Offer[][] {
    const host = this.storeOf(by);
    const seed: Offer[] = host && c.sack.seed >= this.data.strip.seedLeast ? ['seed'] : [];
    const out: Offer[][] = [[]];
    if (seed.length) out.push(seed);
    if (host && c.heart >= 0.5) out.push([...seed, 'work']);
    if (c.land.dread < 0.5 || c.heart < 0.5) out.push([...seed, 'outside']);
    return out;
  }

  // What it makes of them besides one more mouth: two hands, as strong as they look and half taken up by a child; what they know of the
  // land, which somebody who knows nothing of it can only half believe; and what they offer. In the cold months there is nothing for two hands
  // to do: they are worth something only so far as the bread would last until there is.
  private sees(by: Npc, c: Caller, offers: Offer[], lasts: number): [string, number][] {
    const hands = this.data.join.hands * (this.landOf(by.data)?.asleep ? clamp01(lasts) : 1);
    const strong = c.heart * Math.max(0.5, c.hands - c.kids / 2);
    return [
      ['TWO HANDS MORE', hands * strong],
      ['THEY KNOW THE LAND', c.land.craft >= this.data.mind.knowsFrom ? hands * (this.knows(by) ? 1 : 0.5) : 0],
      ['THEIR SEED', offers.includes('seed') ? this.data.join.hands * this.trust(by) * Math.min(1, c.sack.seed / this.data.strip.seed) : 0],
      ['THEY WOULD WORK FOR IT', offers.includes('work') ? hands * strong : 0],
    ];
  }

  // How far it is bound to this place, 0.5-1: whoever could shut the door themselves if the bread fails fears that less.
  private staysFor(npc: Npc): number {
    const l = this.landOf(npc.data);
    return l && this.last(npc, l) ? (1 + clamp01(this.wouldGo(npc).hold.reduce((a, [, n]) => a + n, 0))) / 2 : 1;
  }

  /** Would these two have a child now, by the bread they know of? The more somebody dreads the lean months, the more of them it must last. `extra` = the children on the way. */
  wouldRaise(a: Npc, b: Npc, extra: number): boolean {
    return [a, b].every((n) => this.lasts(n, 1 + extra, true) >= this.mind(n).dread);
  }

  // ---------- a shared store that ends ----------

  /** What it feels for another it lives with: what it thinks of them, and that they are its own. */
  private feels(a: Npc, b: Npc): number {
    return Math.min(10, a.impressionOf(b) + (this.own(a, b) ? this.hooks.bond : 0));
  }

  private own(a: Npc, b: Npc): boolean {
    return a.partner === b || b.partner === a || a.parents.includes(b.data.name) || b.parents.includes(a.data.name);
  }

  // Two who keep a store together, and for a week one has not been able to stand the other: it can't go on. The rest of the table decides
  // without a word, by whom they'd sooner keep; where they don't care either way, whoever was there first stays.
  private fallOut(s: Store): void {
    const grown = s.keepers.filter((k) => can(k, 'leave') && !k.journey);
    const was = s.sour;
    s.sour = new Map();
    let worst: [Npc, Npc] | null = null;
    for (const a of grown)
      for (const b of grown) {
        if (a === b || this.feels(a, b) > this.hooks.hateAt) continue;
        const key = `${a.id} ${b.id}`;
        const mornings = (was.get(key) ?? 0) + 1;
        s.sour.set(key, mornings);
        if (mornings >= A_WEEK && (!worst || this.feels(a, b) < this.feels(...worst))) worst = [a, b];
      }
    if (!worst) return;
    const [a, b] = worst;
    const sooner = grown.reduce((n, k) => (k === a || k === b ? n : n + this.feels(k, a) - this.feels(k, b)), 0);
    const goes = sooner > 0 ? b : sooner < 0 ? a : grown.indexOf(a) < grown.indexOf(b) ? b : a;
    this.part(goes, goes === a ? b : a, s, goes === b);
  }

  // `npc` goes, with the children it's raising, and what is their share of what's there: given, or taken anyway, or not at all.
  private part(npc: Npc, from: Npc, s: Store, putOut: boolean): void {
    const j = this.data.join;
    const table = this.atTable(s);
    const held = this.holds(s);
    // (Its children too, whether they came with it or were born here since.)
    const kids = table.filter((k) => k.carer === npc && !can(k, 'fend'));
    const goers = [npc, ...kids];
    const share = goers.length / Math.max(goers.length, table.length);
    // (Whoever has kept it longest of those who stay speaks for it.)
    const head = s.keepers.find((k) => !goers.includes(k) && can(k, 'leave') && !k.journey) ?? from;
    const v = this.hooks.values(head);
    const said = (sharing: number) => (j.liking * this.feels(head, npc)) / 10 + (j.sharing * sharing) / 100 + (j.life * v.LIFE) / 100 - j.dread * this.mind(head).dread;
    const gives = said(v.SHARING) >= 0;
    const need = Math.max(this.mind(npc).dread, 1 - heartOf(npc));
    const takes = gives || need > this.hooks.guilt(npc);
    s.keepers = s.keepers.filter((k) => k !== npc && !(takes && kids.includes(k)));
    s.out.add(npc);
    for (const n of goers) s.lines.delete(n);
    let food = 0;
    if (takes && held >= 1) {
      const own = this.start(npc, goers);
      own.damp = s.damp;
      for (const k of ['grain', 'seed', 'dried'] as const) {
        const part = s[k] * share;
        own[k] += part;
        s[k] -= part;
        food += part;
      }
    }
    // THE GROUND THEY WORKED: a strip that was mostly their hands' work. Whoever holds that all is shared lets them have it, and whoever holds
    // that everybody keeps their own lets them too, unless there's a grudge that outweighs it, or fear for the bread.
    const worked = this.strips((p) => p.by === s && p.broken && this.handsOf(p, goers) > 0.5);
    const standing = worked.filter((p) => p.state === 'sown' || p.state === 'ripe');
    const ground = worked.length > 0 && said(Math.abs(v.SHARING)) + j.hands >= 0;
    if (ground) {
      const own = this.stores.find((o) => o !== s && o.keepers.includes(npc)) ?? this.start(npc, takes ? goers : [npc]); // (with no food to take, the children still belong to the store that feeds them)
      for (const p of worked) {
        // (What was brought in is with the store that had it, and on its account.)
        if (p.reaped > p.gone) this.count(s, { day: this.day, strips: 1, sown: p.seed * (p.reaped - p.gone), got: p.got, lost: NONE() });
        [p.by, p.gone, p.got] = [own, p.reaped, 0];
      }
      const l = this.landOf(s);
      if (l && !l.strips.some((o) => o.by === s && (o.state === 'sown' || o.state === 'ripe'))) this.home(s, l, null);
    }
    if (worked.length) this.stats[ground ? 'groundGiven' : 'groundKept'] += worked.length;
    this.stats[putOut ? 'putOut' : 'walkedOut']++;
    if (takes && !gives && food >= 1) this.stats.tookAnyway++;
    const ev = this.causes?.event('parted', npc.id, putOut ? 'PUT OUT' : 'LEFT', { target: from.id, detail: { store: s.id, held, took: Math.round(food), how: gives ? 'GIVEN' : takes ? 'TAKEN' : 'NOTHING', head: head.data.name, kids: takes ? kids.map((k) => k.data.name).join(', ') : '', ground: worked.length, standing: standing.length, theirs: ground ? 1 : 0 } }) ?? null;
    if (putOut) this.hooks.remember(npc, from, 'putMeOut', ev);
    if (worked.length && !ground) this.hooks.remember(npc, head, 'keptMyGround', ev);
    if (takes && !gives && food >= 1) for (const k of s.keepers) if (can(k, 'resent')) this.hooks.remember(k, npc, 'tookAnyway', ev);
  }

  private strips(which: (p: Strip) => boolean): Strip[] {
    return this.lands.flatMap((l) => l.strips.filter(which));
  }

  // The share of the work in it that these did.
  private handsOf(p: Strip, who: Npc[]): number {
    const all = [...p.hands.values()].reduce((a, n) => a + n, 0);
    return all > 0 ? who.reduce((a, n) => a + (p.hands.get(n) ?? 0), 0) / all : 0;
  }

  /** The lean days it thinks are still to come this winter. (Once a winter has gone on longer than any it knew, it expects as much again as that.) */
  ahead(npc: Npc): number {
    const m = this.mind(npc);
    return Math.abs(m.winter - m.lean);
  }

  // The lean months, and a store that somebody thinks won't last them: each grown-up at the table reckons for themselves how far to go
  // hungry, those who keep it agree on the middle of it, and each holds to that as far as they can.
  private reckon(s: Store, l: Land, height: boolean): void {
    s.lines.clear();
    s.broke.clear();
    s.said = null;
    if (height) {
      s.took.clear();
      s.spoke = false;
    }
    if (l.thin < 0.5 || this.daysLeft(s) < 1) return;
    const table = this.atTable(s);
    const eaters = table.filter((n) => can(n, 'fend'));
    const own = new Map(eaters.map((n) => [n, this.lineOf(n, s, table)]));
    const says = eaters.filter((n) => s.keepers.includes(n));
    if (!says.length) return;
    const said = says.reduce((a, n) => a + own.get(n)!, 0) / says.length;
    if (said > 0.99) return;
    s.said = said;
    for (const n of eaters) {
      const mine = own.get(n)!;
      const means = mine + (said - mine) * this.keepsTo(n, table);
      // (Meaning to is one thing. The young, the hungry and the low in spirits give in sooner.)
      s.lines.set(n, means + (1 - means) * (1 - this.hooks.firm(n)));
    }
    if (s.spoke) return;
    s.spoke = true;
    this.stats.rationed++;
    const first = says.reduce((a, b) => (own.get(b)! < own.get(a)! ? b : a));
    this.causes?.event('rationed', first.id, 'IT WOULD NOT LAST THE WINTER', { detail: { store: s.id, days: Math.round(this.daysLeft(s)), ahead: Math.round(this.ahead(first)), said: Math.round(said * 100), grown: eaters.length } });
  }

  // How full a heart it would stop at (1 = it eats as ever). As empty as makes the store last, by what a body can spare, but only so far
  // as it's ready to go hungry for it: by its dread, its faith that there will be another harvest, and who else is at the table.
  private lineOf(npc: Npc, s: Store, table: Npc[]): number {
    const { least } = this.data.ration;
    const lasts = this.daysLeft(s) / Math.max(1, this.ahead(npc));
    if (lasts >= 1) return 1;
    const need = Math.max(least, 1 - (1 - lasts) / this.data.body.spares);
    return 1 - this.resolve(npc, table) * (1 - need);
  }

  // How far it is ready to go hungry so that the store lasts, 0-1.
  private resolve(npc: Npc, table: Npc[]): number {
    const { faith, child, liking } = this.data.ration;
    const ready = this.mind(npc).dread - faith * (1 - this.trust(npc)) + (table.some((n) => !can(n, 'fend')) ? child : 0) + liking * this.fond(npc, table);
    return clamp01(ready);
  }

  // What it thinks of the others at the table, -1 to 1.
  private fond(npc: Npc, table: Npc[]): number {
    const others = table.filter((n) => n !== npc);
    return others.length ? others.reduce((a, n) => a + this.feels(npc, n), 0) / others.length / 10 : 0;
  }

  // How far it holds to what was said and not to what it would do itself, 0-1: by its loyalty, and what it thinks of the others.
  private keepsTo(npc: Npc, table: Npc[]): number {
    return clamp01(this.data.ration.keeps + this.hooks.values(npc).LOYALTY / 200 + this.fond(npc, table) / 2);
  }

  /**
   * What its body burns, against a full one's (1): less the emptier its heart, as a starved body does, but in frost it shivers, and
   * the thin shiver most.
   */
  burns(npc: Npc): number {
    const empty = 1 - clamp01(heartOf(npc));
    const l = this.landOf(npc);
    const frost = l ? Math.max(0, this.data.hurts.frost.below - l.warm) : 0;
    return 1 - this.data.body.spares * empty + this.data.body.shivers * frost * empty;
  }

  private daily(): void {
    const { mind: m, store: st, strip, wild } = this.data;
    const doy = this.hooks.dayOfYear();
    for (const l of this.lands) this.weather(l, doy);
    if (doy === 0) for (const l of this.lands) for (const t of l.tufts) t.left = wild.perTuft;
    // (When the ground opens for sowing they look at what's left again.)
    for (const s of this.stores) {
      const l = this.landOf(s);
      const best = l && this.wouldRipen(l, doy) && !this.wouldRipen(l, (doy + 364) % 365) ? this.master(s) : null;
      if (!best) continue;
      const more = Math.min(this.wants(best, s) * strip.seed - s.seed, (s.grain * this.trust(best)) / 2);
      if (more <= 0) continue;
      s.seed += more;
      s.grain -= more;
    }
    const restDay = 1 - pow(0.5, 1 / strip.restedInDays);
    for (const l of this.lands) for (const p of l.strips) if (p.state !== 'sown' && p.state !== 'ripe') p.rested += (1 - p.rested) * restDay;
    for (const s of this.stores) {
      const rate = st.spoilsPerDay * (1 + (st.dampSpoils - 1) * s.damp);
      this.book.spoilt += (s.grain + s.seed) * rate + s.dried * this.data.drying.spoilsPerDay;
      s.dried *= 1 - this.data.drying.spoilsPerDay;
      s.grain *= 1 - rate;
      s.seed *= 1 - rate;
      // (Whoever moved to another village keeps nothing here.)
      const kept = s.keepers.length;
      s.keepers = s.keepers.filter((k) => k.journey || this.near2(k, s));
      if (kept && !s.keepers.length) this.abandon(s);
    }
    // An empty store nobody keeps is no store.
    for (const s of this.stores.filter((s) => !s.keepers.length && this.holds(s) < 1)) {
      this.book.spoilt += s.dried + s.grain + s.seed; // (the crumbs)
      this.stores.splice(this.stores.indexOf(s), 1);
      this.abandon(s);
    }
    const fades = pow(0.5, 1 / m.dreadHalfLifeDays);
    for (const n of this.main.everyone) {
      const mine = this.mind(n);
      mine.dread *= fades;
      if (can(n, 'choose') && n.life.value < n.life.max / 2) this.fear(n, m.dreadPerHungryDay);
    }
  }

  // May eat from it and lives where it is (kin in another village are no mouths here, and no heirs).
  private livesBy(npc: Npc, s: Store): boolean {
    return this.near2(npc, s) && this.mayEat(npc, s);
  }

  private near2(npc: Npc, s: Store): boolean {
    return hypot(npc.data.x - s.x, npc.data.y - s.y) <= 1024;
  }

  private growsAt(warmth: number): number {
    return Math.max(0, Math.min(warmth, this.data.strip.growsUpTo) - this.data.strip.growsFrom);
  }

  // What a day's weather takes from what stands out in it, a share for each way: the field's crop and what hangs on the bushes alike.
  private takes(warm: number, water: number): Pick<Record<Hurt, number>, 'dry' | 'wet' | 'frost'> {
    const { dry, wet, frost } = this.data.hurts;
    return {
      frost: warm < frost.below ? frost.perDay : 0,
      dry: water < dry.below ? (dry.perDay * (dry.below - water)) / dry.below : 0,
      wet: water > wet.above ? wet.perDay : 0,
    };
  }

  // A bush in dry ground makes less the drier it is, and in drowned ground less the more it stands in water (asleep in the cold, its roots
  // don't mind the wet, nor does what hangs on it rot). The cold there usually is
  // (`usual`) is in its calendar already (FoodGrowth's seasons), and it's used to it: a frost hurts it by how much harder it is than that.
  private overBushes(warm: number, usual: number, water: number): Bush {
    const { dry, wet, frost } = this.data.hurts;
    const t = this.takes(warm, water);
    const hard = warm < frost.below ? clamp01((usual - warm) / this.data.sky.warmSpell) : 0;
    const drowned = water > wet.above && this.growsAt(warm) > 0;
    const drinks = water < dry.below ? water / dry.below : drowned ? Math.max(0, (MOST_WATER - water) / (MOST_WATER - wet.above)) : 1;
    return { grows: drinks * (1 - hard), loses: Math.min(1, t.dry + (drowned ? t.wet : 0) + t.frost * hard) };
  }

  /** The weather over a bush today (one far from any land: none). */
  overBush(spot: Spot): Bush {
    return this.groundOf.get(spot)?.bush ?? { grows: 1, loses: 0 };
  }

  // A day's weather over the bushes and the strips.
  private weather(l: Land, doy: number): void {
    const { strip, hurts: h } = this.data;
    const warm = (l.warm = l.sky.warmth(this.day, doy));
    l.water = l.sky.soaked(l.water, this.day, doy);
    l.bush = this.overBushes(warm, l.sky.usual(doy), l.water);
    const taken = this.takes(warm, l.water);
    const grow = this.growsAt(warm);
    for (const p of l.strips) {
      if (p.state === 'rough') continue;
      if (grow > 0 && p.state !== 'ripe') p.weeds = Math.min(1, p.weeds + h.weeds.growPerDay * Math.min(1, grow / 10));
      if (p.state === 'dug') continue;
      const hit = (why: Hurt, share: number) => {
        if (share <= 0) return;
        const gone = p.plants * Math.min(1, share);
        p.plants -= gone;
        p.lost[why] += gone;
      };
      hit('frost', taken.frost);
      if (p.state === 'sown') {
        hit('dry', taken.dry);
        hit('wet', taken.wet);
        if (grow > 0) hit('weeds', h.weeds.perDay * p.weeds);
        p.grown += grow;
        if (p.grown >= strip.ripeAfter) p.state = 'ripe';
      } else hit('standing', h.standing.perDay);
      if (p.plants < 0.05) this.finish(p, l, null); // nothing left worth bending for
    }
  }

  /** Would a strip sown on this day of the year usually ripen before the cold takes it? What somebody who knows the place knows. */
  wouldRipen(l: Land, doy: number): boolean {
    const key = `${l.place} ${doy}`;
    let yes = this.ripens.get(key);
    if (yes === undefined) {
      yes = false;
      let sum = 0;
      for (let d = 0; d < 330; d++) {
        const t = l.sky.usual((doy + d) % 365);
        if (t < this.data.hurts.frost.below) break;
        sum += this.growsAt(t);
        if (sum >= this.data.strip.ripeAfter) {
          yes = true;
          break;
        }
      }
      if (this.growsAt(l.sky.usual(doy)) <= 0) yes = false; // (nothing comes up in cold ground)
      this.ripens.set(key, yes);
    }
    return yes;
  }

  // ---------- the brain asks ----------

  label(kind: string): string | undefined {
    return kind === 'field' ? this.data.work.label : kind === 'join' ? this.data.join.label : undefined;
  }

  activity(kind: string): 'forage' | 'plead' {
    return kind === 'field' ? 'forage' : 'plead';
  }

  options(npc: Npc, now: number): Option[] {
    const out: Option[] = [];
    const work = can(npc, 'toil') ? this.workFor(npc) : null;
    if (work) out.push(work);
    const join = can(npc, 'band') ? this.joinFor(npc, now) : null;
    if (join) out.push(join);
    return out;
  }

  // The work on the land it would do now, and how much it's worth to it.
  workFor(npc: Npc): Option | null {
    const land = this.landOf(npc);
    if (!land || npc.journey) return null;
    const s = this.storeOf(npc);
    const w = this.data.work;
    const m = this.mind(npc);
    const trust = this.trust(npc);
    const knows = this.knows(npc);
    let best: Option | null = null;
    const offer = (task: Task, strip: Strip | null, at: { x: number; y: number }, how: number[], why: string) => {
      const o: Option = { kind: 'field', score: score(w.weight, [...how, curve(w.far, this.far(npc, at))]), why, field: { task, strip, at } };
      if (!best || o.score > best.score) best = o;
    };
    const nearest = (list: Strip[]) => list.reduce<Strip | null>((a, p) => (!a || this.far(npc, p) < this.far(npc, a) ? p : a), null);
    if (s) {
      const mine = land.strips.filter((p) => p.by === s);
      // Anybody can see that it's ripe.
      const ripe = nearest(land.strips.filter((p) => p.state === 'ripe' && (p.by === s || !p.by)));
      if (ripe) offer('reaping', ripe, ripe, [1], 'THE GRAIN IS RIPE');
      if (knows || s.keepers.some((k) => k !== npc && this.knows(k))) {
        const weedy = mine.filter((p) => p.state === 'sown' && p.weeds >= w.weedFrom).sort((a, b) => b.weeds - a.weeds)[0];
        if (weedy) offer('weeding', weedy, weedy, [Math.min(1, weedy.weeds + 0.3), trust], `WEEDS IN THE GRAIN ${pct(weedy.weeds)}`);
      }
      if (knows && trust > 0) {
        const doy = this.hooks.dayOfYear();
        const dug = mine.filter((p) => p.state === 'dug');
        const ready = nearest(dug);
        if (ready && s.seed >= this.data.strip.seedLeast && this.wouldRipen(land, doy)) offer('sowing', ready, ready, [trust], `THE GROUND IS READY, ONE SOWN GIVES ${m.hope.toFixed(1)}`);
        const standing = mine.filter((p) => p.state === 'sown').length;
        const plan = this.wants(npc, s);
        const seedFor = Math.floor(s.seed / this.data.strip.seed + 0.5);
        if (dug.length < seedFor && dug.length + standing < plan && this.wouldRipen(land, (doy + 10) % 365)) {
          const p = this.choose(npc, land, s);
          if (p) offer(p.broken ? 'digging' : 'breaking', p, p, [trust, 0.4 + 0.6 * m.dread], `DREADS THE LEAN MONTHS ${pct(m.dread)}, ONE SOWN GIVES ${m.hope.toFixed(1)}, WANTS ${plan} STRIPS`);
        }
      }
    }
    if (knows && trust > 0 && this.data.wild.months.includes(this.hooks.month()) && (s ? s.seed + s.grain : 0) < this.data.strip.seed * Math.max(1, s ? this.wants(npc, s) : 1)) {
      const t = land.tufts.filter((t) => t.left > 0).reduce<Land['tufts'][number] | null>((a, t) => (!a || this.far(npc, t) < this.far(npc, a) ? t : a), null);
      if (t) offer('gleaning', null, t, [trust, 0.4 + 0.6 * m.dread], 'WILD GRASS IS IN SEED, AND I HAVE TOO LITTLE');
    }
    // Laying by: more hangs on the bushes than it can eat, and it dreads the months when nothing will. Anybody can dry fruit.
    if (m.dread > 0 && can(npc, 'forage') && !this.hooks.hungry(npc) && (!s || this.daysLeft(s) < this.plans(npc, s))) {
      const spot = this.hooks.wild(npc, Math.min(2, Math.max(1, m.lesson))); // (whoever learned what winter is goes farther for it, up to twice as far)
      const short = s ? 1 - this.daysLeft(s) / this.plans(npc, s) : 1;
      if (spot) {
        offer('drying', null, spot, [m.dread, 0.4 + 0.6 * short], `THE BUSHES BEAR NOW, DREADS THE LEAN MONTHS ${pct(m.dread)}`);
        const o = best as Option | null; // (set by `offer`, which the compiler can't see)
        if (o?.field?.task === 'drying') o.field.spot = spot;
      }
    }
    return best;
  }

  // The strip it would open next: the best ground it can tell apart (the more it knows, the better it tells), not far off, and
  // the one already begun before another.
  private choose(npc: Npc, l: Land, s: Store): Strip | null {
    const eye = Math.min(1, this.mind(npc).craft / this.data.mind.masterAt);
    let best: Strip | null = null;
    let most = -Infinity;
    for (const p of l.strips) {
      if (p.state !== 'rough' || (p.by && p.by !== s)) continue;
      const looks = 1 + (p.soil * p.rested - 1) * eye - hypot(p.x - s.x, p.y - s.y) / 600 + (p.by === s && p.done > 0 ? 1 : 0);
      if (looks > most) [best, most] = [p, looks];
    }
    return best;
  }

  // Asking somebody to let it live by their store too: it has none, or an empty one, and dreads the winter or is hungry now.
  private joinFor(npc: Npc, now: number): Option | null {
    const j = this.data.join;
    const mine = this.storeOf(npc);
    if (npc.journey || now < this.mind(npc).outside || (mine && this.holds(mine) >= this.data.strip.seed)) return null;
    const m = this.mind(npc);
    const of = this.hooks.forChild(npc);
    const need = Math.max(m.dread, 1 - npc.life.value / Math.max(1, npc.life.max), of?.want ?? 0);
    const forThem = of && of.want >= need ? `, FOR ${of.child.data.name}` : '';
    let best: Option | null = null;
    for (const s of this.stores) {
      if (s === mine || !s.keepers.length || this.mayEat(npc, s) || this.holds(s) < this.data.strip.seed || s.keepers.some((k) => can(k, 'leave') && npc.impressionOf(k) <= this.hooks.hateAt) || now - (m.asked.get(s.id) ?? -Infinity) < j.againAfterMs) continue;
      const to = s.keepers.filter((k) => can(k, 'care') && !k.asleep && !k.journey && this.far(npc, k) <= j.radius && npc.impressionOf(k) > -4);
      if (!to.length) continue;
      const k = to.reduce((a, b) => (npc.impressionOf(b) > npc.impressionOf(a) ? b : a));
      const o: Option = { kind: 'join', score: score(j.weight, [need, 0.5 + npc.impressionOf(k) / 20]), target: k, store: s, why: `${mine ? 'MY STORE IS EMPTY' : 'I HAVE NO STORE'}, ${k.data.name} HAS ONE, DREADS THE LEAN MONTHS ${pct(m.dread)}${forThem}` };
      if (!best || o.score > best.score) best = o;
    }
    return best;
  }

  /** Would the keepers' `k` let `npc` live by their store? How much for it (from yesFrom: yes), and what weighed most. No roll. */
  lets(k: Npc, npc: Npc, s: Store): { much: number; yes: boolean; why: string } {
    const j = this.data.join;
    const mouths = this.atTable(s).length;
    // (Whoever they raise comes with them: so many more mouths, and so many lives in the balance, as at the door.)
    const kids = this.hooks.raised(npc).filter((c) => !this.mayEat(c, s)).length;
    const lasts = (this.daysLeft(s) * mouths) / (mouths + 1 + kids) / this.toHarvest(s);
    // (Whoever else keeps it and can't stand them says so, too.)
    const worst = Math.min(0, ...s.keepers.filter((o) => o !== k && can(o, 'leave') && o.impressionOf(npc) <= this.hooks.hateAt).map((o) => o.impressionOf(npc)));
    return this.weigh(k, [['SOMEBODY THERE CANNOT STAND THEM', (j.liking * worst) / 10], [k.impressionOf(npc) < 0 ? 'NO LOVE FOR THEM' : 'FOND OF THEM', (j.liking * k.impressionOf(npc)) / 10], ['THEY KNOW THE LAND', this.knows(npc) ? j.hands : 0]], lasts, 1 + kids);
  }

  // One more mouth: what `k` holds dear, how long the bread would last (`lasts`: 1 = long enough), its dread, and what it knows of them.
  // (`lives` = how many would be let go with a no; `bound` = how far it stands or falls with this place.)
  private weigh(k: Npc, them: [string, number][], lasts: number, lives = 1, bound = 1): { much: number; yes: boolean; why: string } {
    const j = this.data.join;
    const v = this.hooks.values(k);
    const parts: [string, number][] = [
      ...them,
      [v.SHARING > 0 ? 'THERE IS ENOUGH TO SHARE' : 'KEEPS WHAT IS THEIRS', (j.sharing * v.SHARING) / 100],
      [v.LIFE > 0 ? 'A LIFE IS A LIFE' : 'ONE LIFE LESS IS NOTHING', (j.life * v.LIFE * lives) / 100],
      ['HAD NOBODY LEFT', j.alone * this.hooks.alone(k)],
      ['IT WOULD NOT LAST', -j.short * clamp01(1 - lasts) * bound],
      ['DREADS THE LEAN MONTHS', -j.dread * this.mind(k).dread],
    ];
    const much = parts.reduce((a, [, n]) => a + n, 0);
    const way = much >= j.yesFrom ? 1 : -1;
    // (Only what pulled that way: with nothing against somebody, a no is for want of a reason to say yes.)
    const [why] = parts.filter(([, n]) => n * way > 0).reduce((a, b) => (b[1] * way > a[1] * way ? b : a), ['HARDLY KNEW THEM', 0]);
    return { much, yes: way > 0, why };
  }

  ended(npc: Npc, g: Goal, o: Option | null, since: number, reached: number | null): { reason: string; failed?: boolean } | null {
    if (reached !== null) return { reason: 'DONE' };
    if (!o) return { reason: 'START AGAIN' };
    if (g.kind === 'join') {
      const k = typeof o.target === 'object' ? o.target : null;
      if (!k || !this.main.everyone.includes(k)) return { reason: 'GONE', failed: true };
      return since > this.data.join.giveUpMs ? { reason: "COULDN'T REACH THEM", failed: true } : null;
    }
    if (!o.field || !this.toDo(npc, o.field)) return { reason: 'THAT WORK IS DONE' };
    return since > this.data.work.spellMs ? { reason: 'WORKED A WHILE' } : null;
  }

  // Is there still that work to do?
  private toDo(npc: Npc, { task, strip: p, at, spot }: FieldWork): boolean {
    const s = this.storeOf(npc);
    if (task === 'gleaning') return !!this.landOf(npc)?.tufts.some((t) => t.left > 0 && t.x === at.x && t.y === at.y);
    if (task === 'drying') return !!spot && this.main.hasFood(spot);
    if (!p || !s || (p.by && p.by !== s)) return false;
    if (task === 'breaking' || task === 'digging') return p.state === 'rough';
    if (task === 'sowing') return p.state === 'dug' && s.seed >= this.data.strip.seedLeast;
    if (task === 'weeding') return p.state === 'sown' && p.weeds > 0.02;
    return p.state === 'ripe';
  }

  // Carries it out: the brain calls it every step while that's what it chose.
  run(npc: Npc, g: Goal, o: Option | null, now: number): boolean {
    if (!o) return false;
    if (g.kind === 'join') return this.askToJoin(npc, o, now);
    const f = o.field;
    if (!f || !this.toDo(npc, f)) return false;
    if (this.far(npc, f.at) > REACH) {
      this.lastWork.delete(npc);
      if (!npc.walking || !npc.goal || hypot(npc.goal.x - f.at.x, npc.goal.y - f.at.y) > REACH / 2) npc.walkTo(f.at.x, f.at.y);
      return false;
    }
    if (npc.walking) npc.stop();
    const last = this.lastWork.get(npc);
    this.lastWork.set(npc, now);
    if (last === undefined || now - last > HOUR_MS / 4) return false; // (just got here)
    this.work(npc, f, (now - last) / HOUR_MS);
    return false;
  }

  // ---------- the work ----------

  /** How much of an hour's work it gets done in an hour: by its craft, its age and how weak it is (a body that burns less does less). */
  pace(npc: Npc): number {
    const skill = 0.6 + 0.4 * Math.min(1, this.mind(npc).craft / this.data.mind.masterAt);
    const heart = heartOf(npc);
    return skill * (can(npc, 'band') ? 1 : this.data.work.child) * Math.min(1, heart * 2) * (1 - this.data.body.spares * (1 - heart));
  }

  private work(npc: Npc, f: FieldWork, hours: number): void {
    this.hooks.burn(npc, hours * this.data.work.burns);
    if (f.task !== 'drying') this.learn(npc, hours);
    const done = hours * this.pace(npc);
    const p = f.strip;
    if (f.task === 'drying') return this.dry(npc, f, done);
    if (!p) return this.glean(npc, f, done);
    const s = this.storeOf(npc)!;
    const { hours: takes, weedingPerHour } = this.data.strip;
    p.by ??= s;
    if (p.state === 'rough' && !p.done) p.hands.clear(); // (a new crop: last year's hands have had theirs)
    p.hands.set(npc, (p.hands.get(npc) ?? 0) + done);
    if (f.task === 'weeding') {
      p.weeds = Math.max(0, p.weeds - weedingPerHour * done);
      return;
    }
    if (f.task === 'reaping') return this.reap(npc, p, s, done);
    p.done += done;
    if (f.task === 'sowing') {
      if (p.done < takes.sowing) return;
      const seed = Math.min(this.data.strip.seed, s.seed);
      s.seed -= seed;
      this.book.sown += seed;
      this.stats.crops++;
      Object.assign(p, { state: 'sown', done: 0, seed, grown: 0, plants: 1, reaped: 0, got: 0, gone: 0, lost: NONE() });
      this.causes?.event('sowed', npc.id, 'SOWED A STRIP', { detail: { seed: Math.round(seed), soil: Math.round(p.soil * 100), strip: p.id, store: s.id, hope: Math.round(this.mind(npc).hope * 10) / 10, dread: Math.round(this.mind(npc).dread * 100) } });
      return;
    }
    if (p.done < (p.broken ? takes.digging : takes.breaking)) return;
    if (!p.broken) this.stats.strips++;
    Object.assign(p, { state: 'dug', done: 0, broken: true, weeds: 0 });
  }

  /** What stands on a strip now, in measures: seed, soil, rest and what's alive of it. */
  stands(p: Strip): number {
    return p.seed * this.data.strip.returns * p.soil * p.rested * p.plants;
  }

  private reap(npc: Npc, p: Strip, s: Store, hours: number): void {
    const land = this.landOf(p)!;
    const share = Math.min(1 - p.reaped, hours / this.data.strip.hours.reaping);
    const got = this.stands(p) * share;
    // (It goes in as wet as the day it's cut.)
    const wet = clamp01(land.sky.rain(this.day) - 1);
    const all = s.grain + s.seed;
    s.damp = all + got > 0 ? (s.damp * all + wet * got) / (all + got) : 0;
    s.grain += got;
    p.got += got;
    p.reaped += share;
    this.book.reaped += got;
    if (p.reaped >= 1 - 1e-9) this.finish(p, land, npc);
  }

  // A crop is over: reaped, or nothing left of it. Those who had it in hand learn what the land gives.
  private finish(p: Strip, l: Land, npc: Npc | null): void {
    const s = p.by;
    const full = p.seed * this.data.strip.returns * p.soil * p.rested;
    const mine = 1 - p.gone;
    const lost = NONE();
    for (const k of Object.keys(p.lost) as Hurt[]) lost[k] = p.lost[k] * full * mine;
    if (s) this.count(s, { day: this.day, strips: 1, sown: p.seed * mine, got: p.got, lost });
    if (p.got < p.seed * mine) this.stats.lostCrops++;
    p.rested *= 1 - this.data.strip.tiredBy;
    Object.assign(p, { state: 'rough', done: 0, seed: 0, grown: 0, plants: 1, weeds: 1, reaped: 0, got: 0, gone: 0, lost: NONE() });
    if (s && !l.strips.some((o) => o.by === s && (o.state === 'sown' || o.state === 'ripe'))) this.home(s, l, npc);
  }

  // More of the harvest that's coming in to a store.
  private count(s: Store, more: Harvest): void {
    const h = (s.now ??= { day: more.day, strips: 0, sown: 0, got: 0, lost: NONE() });
    h.day = Math.max(h.day, more.day);
    h.strips += more.strips;
    h.sown += more.sown;
    h.got += more.got;
    for (const k of Object.keys(more.lost) as Hurt[]) h.lost[k] += more.lost[k];
  }

  // The last of a store's crop is in: everybody at the table saw what a seed gave back, the neighbours heard.
  private home(s: Store, l: Land, npc: Npc | null): void {
    const h = s.now;
    if (!h) return;
    s.now = null;
    s.harvests.push(h);
    this.ateSeed.delete(s);
    const gave = h.sown > 0 ? h.got / h.sown : 0;
    const m = this.data.mind;
    const table = this.atTable(s);
    for (const n of this.main.everyone) {
      if (!can(n, 'witness') || this.landOf(n) !== l) continue;
      const mine = this.mind(n);
      mine.hope += (gave - mine.hope) * (table.includes(n) ? m.seen : m.heardOf);
    }
    this.keepSeed(s);
    const who = npc ?? this.master(s) ?? s.keepers[0];
    const worst = (Object.keys(h.lost) as Hurt[]).reduce((a, b) => (h.lost[b] > h.lost[a] ? b : a));
    if (who) {
      this.causes?.event('harvest', who.id, 'THE HARVEST IS IN', {
        detail: {
          store: s.id, strips: h.strips, sown: Math.round(h.sown), got: Math.round(h.got), seed: Math.round(s.seed), mouths: table.length,
          days: table.length ? Math.round(this.daysLeft(s)) : 0, worst, lost: Math.round(h.lost[worst]), damp: Math.round(s.damp * 100),
        },
      });
    }
  }

  private glean(npc: Npc, f: FieldWork, hours: number): void {
    const t = this.landOf(npc)?.tufts.find((t) => t.x === f.at.x && t.y === f.at.y);
    if (!t) return;
    const got = Math.min(t.left, hours * this.data.wild.perHour);
    t.left -= got;
    if (t.left < 1e-9) t.left = 0;
    let s = this.storeOf(npc);
    if (!s) {
      s = this.start(npc, [npc]);
      this.causes?.event('gleaned', npc.id, 'BEGAN A STORE FROM WILD GRASS', { detail: { store: s.id } });
    }
    s.seed += got;
    this.book.gleaned += got;
  }

  // It strips a bush and spreads what it bore to dry: less than it was, but it keeps.
  private dry(npc: Npc, f: FieldWork, hours: number): void {
    // (Kept with the person, not the errand: that is weighed afresh every few minutes.)
    const m = this.mind(npc);
    if (m.bush?.spot !== f.spot) m.bush = { spot: f.spot!, hours: 0 };
    m.bush!.hours += hours;
    if (m.bush!.hours < this.data.drying.hours) return;
    m.bush = null;
    const worth = this.hooks.pick(npc, f.spot!);
    if (!worth) return;
    const got = (worth * this.data.drying.keeps) / this.meal;
    let s = this.storeOf(npc);
    if (!s) {
      s = this.start(npc, [npc]);
      this.causes?.event('laid-by', npc.id, 'BEGAN A STORE OF DRIED FRUIT', { detail: { store: s.id, dread: Math.round(this.mind(npc).dread * 100) } });
    }
    s.dried += got;
    this.book.dried += got;
  }

  // Doing it teaches it, and so does watching somebody do it.
  private learn(npc: Npc, hours: number): void {
    const m = this.data.mind;
    this.mind(npc).craft += hours;
    for (const o of this.main.everyone) {
      if (o === npc || o.asleep || !can(o, 'witness') || hypot(o.x - npc.x, o.y - npc.y) > m.watchRadius) continue;
      this.mind(o).craft += hours * m.watching;
    }
  }

  /** Two spent a moment together: what one has seen of the stores is told, and what one who has worked the land believes of it rubs off on one who likes them, good or bad. */
  talked(a: Npc, b: Npc): void {
    if (!can(a, 'choose') || !can(b, 'choose')) return;
    const mine = this.mind(a);
    // (What b has seen of the stores since a did, if a would take their word.)
    if (a.impressionOf(b) > 0) for (const [id, seen] of this.mind(b).saw) if (seen.at > (mine.saw.get(id)?.at ?? -1)) this.knowsOf(a, id, seen);
    if (!this.knows(b)) return;
    mine.hope += (this.mind(b).hope - mine.hope) * this.data.mind.talk * clamp01(a.impressionOf(b) / 5);
  }

  // ---------- sharing a store ----------

  private askToJoin(npc: Npc, o: Option, now: number): boolean {
    const k = typeof o.target === 'object' ? (o.target as Npc) : null;
    const s = o.store;
    if (!k || !s || !s.keepers.includes(k)) return true;
    if (this.far(npc, k) > this.data.join.near) {
      if (!npc.walking) npc.walkTo(k.x, k.y);
      return false;
    }
    if (npc.walking) npc.stop();
    this.mind(npc).asked.set(s.id, now);
    const answer = this.lets(k, npc, s);
    const detail = { store: s.id, holds: Math.floor(this.holds(s)), days: Math.round(Math.min(999, this.daysLeft(s))), for: Math.round(answer.much * 100) };
    if (!answer.yes) {
      this.stats.turnedAway++;
      const ev = this.causes?.event('turned-away', k.id, answer.why, { target: npc.id, detail }) ?? null;
      this.hooks.remember(npc, k, 'turnedAway', ev);
      return true;
    }
    this.stats.joined++;
    // (What it had of its own goes in with the rest, its ground too.)
    this.bring(npc, s);
    s.keepers.push(npc);
    s.out.delete(npc);
    const ev = this.causes?.event('shared-store', k.id, answer.why, { target: npc.id, detail }) ?? null;
    this.hooks.remember(npc, k, 'tookMeIn', ev);
    return true;
  }

  // ---------- for the count ----------

  stock(): { grain: number; dried: number; seed: number; people: number; days: number; stores: number } {
    const grain = this.stores.reduce((a, s) => a + s.grain, 0);
    const seed = this.stores.reduce((a, s) => a + s.seed, 0);
    const dried = this.stores.reduce((a, s) => a + s.dried, 0);
    const eat = this.main.everyone.reduce((a, n) => a + this.mealsADay(n), 0);
    return { grain: Math.round(grain), dried: Math.round(dried), seed: Math.round(seed), people: this.main.everyone.length, days: eat > 0 ? Math.round((grain + dried + seed) / eat) : 0, stores: this.stores.filter((s) => this.holds(s) >= 1).length };
  }
}

const heartOf = (npc: Npc): number => npc.life.value / Math.max(1, npc.life.max);
const pct = (n: number) => `${Math.round(n * 100)}%`;
