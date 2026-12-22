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
import type { Climate, Sky, SkyData } from './Sky';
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
  };
  work: { label: string; weight: number; spellMs: number; burns: number; child: number; weedFrom: number; far: [number, number][] };
  join: {
    label: string; weight: number; radius: number; near: number; giveUpMs: number; againAfterMs: number;
    yesFrom: number; liking: number; sharing: number; life: number; hands: number; short: number; dread: number;
  };
}

/** What somebody knows, believes and fears about the land (Npc.land). */
export interface LandMind {
  craft: number; // hours
  hope: number; // measures one sown gives back, as it believes
  dread: number; // 0-1
  bush: { spot: Spot; hours: number } | null; // the one it's stripping, and the hours at it
  asked: Map<number, number>; // the stores it asked to share, and when (world time)
}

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
  wild(npc: Npc): Spot | null; // the nearest wild food within a walk of its home that it could get to first
  pick(npc: Npc, spot: Spot): number; // it picks it: heart pixels (0 = somebody was there first)
  eatsADay(npc: Npc): number; // heart pixels
  burn(npc: Npc, hours: number): void; // work makes hungry
  soil(x: number, y: number): number;
  remember(npc: Npc, about: Npc, kind: string, ev: number | null): void;
  month(): number; // 1-12
  dayOfYear(): number; // 0-364
}

/** The ground of one settlement: its strips, its wild grass, its weather. */
export interface Land {
  place: string;
  x: number;
  y: number;
  strips: Strip[];
  tufts: { x: number; y: number; left: number }[];
  sky: Sky;
  water: number; // in the ground
}

const HOUR_MS = 3_600_000;
const REACH = 14; // px: near enough to work it, or to put a hand in the store
const NONE = (): Record<Hurt, number> => ({ dry: 0, wet: 0, weeds: 0, frost: 0, standing: 0 });
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export class Farming implements LandBrain {
  readonly kinds = ['field', 'join'] as const;
  causes: Causes | null = null;
  readonly stores: Store[] = [];
  readonly lands: Land[] = [];
  /** Every measure of grain there ever was: where it came from, and where it went. */
  readonly book = { brought: 0, reaped: 0, gleaned: 0, dried: 0, eaten: 0, sown: 0, spoilt: 0, robbed: 0 };
  readonly stats = { strips: 0, crops: 0, lostCrops: 0, joined: 0, turnedAway: 0, seedEaten: 0, inherited: 0 };
  private nextId = 1;
  private day: number;
  private lastWork = new Map<Npc, number>();
  private ripens = new Map<string, boolean>();
  private pending: (() => void)[] = []; // told once the going that caused it is on record

  constructor(
    readonly data: FarmingData,
    private clock: DayClock,
    private main: Stage,
    private hooks: FarmingHooks,
  ) {
    this.day = clock.day;
    // (Heard before anybody forgets the one who has gone: who was whose decides who has the store now.)
    main.worldEvents.on('npc-removed', (gone: Npc, left: boolean, cause = 'other') => this.lost(gone, left, cause));
  }

  // ---------- the ground ----------

  addLand(place: string, at: { x: number; y: number }, strips: { x: number; y: number }[], tufts: { x: number; y: number }[], sky: Sky): void {
    this.lands.push({
      place, ...at, sky, water: 1,
      strips: strips.map((s) => ({ id: this.nextId++, ...s, soil: this.hooks.soil(s.x, s.y), rested: 1, state: 'rough', broken: false, by: null, done: 0, seed: 0, grown: 0, plants: 1, weeds: 1, reaped: 0, got: 0, gone: 0, lost: NONE() })),
      tufts: tufts.map((t) => ({ ...t, left: this.data.wild.perTuft })),
    });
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
    const m = this.data.mind;
    const rng = new Rng(hashText(`land|${this.main.worldData.seed}|${npc.data.name}|${npc.id}`));
    const between = ([a, b]: [number, number]) => a + (b - a) * rng.next();
    const grown = can(npc, 'fend');
    const farmed = grown && rng.next() < m.farmed;
    return (npc.land = { craft: farmed ? between(m.craft) : 0, hope: farmed ? between(m.hope) : 1, dread: grown ? rng.next() : 0, bush: null, asked: new Map() });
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
    return Math.ceil((this.atTable(s).length * this.dreads(npc) * this.mealsADay(npc)) / gives);
  }

  /** The days without wild food it reckons with. */
  private dreads(npc: Npc): number {
    return this.data.mind.leanDays * this.mind(npc).dread;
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
    const s: Store = { id: this.nextId++, x: npc.data.x, y: npc.data.y, grain: 0, seed: 0, dried: 0, damp: 0, keepers: [...keepers], harvests: [], now: null };
    this.stores.push(s);
    return s;
  }

  /** May it eat from it: it keeps it, or it's the partner, the child, the carer or the band-mate of somebody who does. */
  mayEat(npc: Npc, s: Store): boolean {
    if (!s.keepers.length) return true; // (nobody's: whoever finds it)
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

  /** Where it would go for food out of a store now, for itself (or for a `child`, by how empty the child's heart is). */
  larder(npc: Npc, child?: Npc): Store | null {
    const s = this.stocked(npc, child);
    return s && this.leaves(npc, s) ? null : s;
  }

  /** The wild food it goes to, further off than usual, sooner than open a store it could eat from (null = it isn't sparing one). */
  spares(npc: Npc): Spot | null {
    const s = this.stocked(npc);
    return s && this.leaves(npc, s) ? this.hooks.wild(npc) : null;
  }

  // It leaves the store be while any bush within a walk bears, unless there's more in it than it dreads needing. (A child goes
  // by the grown-ups who keep it: it has no winters of its own to dread.)
  private leaves(npc: Npc, s: Store): boolean {
    if (!s.keepers.length) return false;
    const says = can(npc, 'care') ? [npc] : [npc, ...s.keepers.filter((k) => can(k, 'care'))];
    return Math.max(...says.map((n) => this.dreads(n))) > this.daysLeft(s) && !!this.hooks.wild(npc);
  }

  // The nearest store with something in it that it may eat, and would (the seed: touchesSeed).
  private stocked(npc: Npc, child?: Npc): Store | null {
    let best: Store | null = null;
    for (const s of this.stores) {
      if (!this.mayEat(npc, s) || !this.near(npc, s)) continue;
      if (s.dried < 1 && s.grain < 1 && !(s.seed >= 1 && this.touchesSeed(npc, child))) continue;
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
    this.fill(npc, s, child);
    return one;
  }

  /** ...only what its hands hold, for a child. True = it has some. */
  takeSome(npc: Npc, child: Npc): boolean {
    const s = this.larder(npc, child);
    if (!s || this.far(npc, s) > REACH * 2) return false;
    this.fill(npc, s, child);
    return !!npc.pouch?.hasFood;
  }

  private fill(npc: Npc, s: Store, child?: Npc): void {
    while (npc.pouch && !npc.pouch.full) {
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
    else if (s.seed >= 1 && this.touchesSeed(npc, child)) {
      const first = this.stats.seedEaten;
      s.seed--;
      this.stats.seedEaten++;
      if (!this.ateSeed.has(s)) this.causes?.event('ate-seed', npc.id, child ? 'FED A CHILD THE SEED CORN' : 'ATE THE SEED CORN', { target: child?.id, detail: { left: Math.floor(s.seed), hope: Math.round(this.mind(npc).hope * 10) / 10, nth: first } });
      this.ateSeed.add(s);
    } else return null;
    if (this.holds(s) < 1) this.causes?.event('store-empty', npc.id, 'THE STORE IS EMPTY', { detail: { mouths: this.atTable(s).length } });
    return item;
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

  // A day's weather over the strips.
  private weather(l: Land, doy: number): void {
    const { strip, hurts: h } = this.data;
    const warm = l.sky.warmth(this.day, doy);
    l.water = l.sky.soaked(l.water, this.day, doy);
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
      if (warm < h.frost.below) hit('frost', h.frost.perDay);
      if (p.state === 'sown') {
        if (l.water < h.dry.below) hit('dry', (h.dry.perDay * (h.dry.below - l.water)) / h.dry.below);
        if (l.water > h.wet.above) hit('wet', h.wet.perDay);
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
    if (m.dread > 0 && can(npc, 'forage') && !this.hooks.hungry(npc) && (!s || this.daysLeft(s) < this.dreads(npc))) {
      const spot = this.hooks.wild(npc);
      const short = s ? 1 - this.daysLeft(s) / this.dreads(npc) : 1;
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
    if (npc.journey || (mine && this.holds(mine) >= this.data.strip.seed)) return null;
    const m = this.mind(npc);
    const need = Math.max(m.dread, 1 - npc.life.value / Math.max(1, npc.life.max));
    let best: Option | null = null;
    for (const s of this.stores) {
      if (s === mine || !s.keepers.length || this.mayEat(npc, s) || this.holds(s) < this.data.strip.seed || now - (m.asked.get(s.id) ?? -Infinity) < j.againAfterMs) continue;
      const to = s.keepers.filter((k) => can(k, 'care') && !k.asleep && !k.journey && this.far(npc, k) <= j.radius && npc.impressionOf(k) > -4);
      if (!to.length) continue;
      const k = to.reduce((a, b) => (npc.impressionOf(b) > npc.impressionOf(a) ? b : a));
      const o: Option = { kind: 'join', score: score(j.weight, [need, 0.5 + npc.impressionOf(k) / 20]), target: k, store: s, why: `${mine ? 'MY STORE IS EMPTY' : 'I HAVE NO STORE'}, ${k.data.name} HAS ONE, DREADS THE LEAN MONTHS ${pct(m.dread)}` };
      if (!best || o.score > best.score) best = o;
    }
    return best;
  }

  /** Would the keepers' `k` let `npc` live by their store? How much for it (from yesFrom: yes), and what weighed most. No roll. */
  lets(k: Npc, npc: Npc, s: Store): { much: number; yes: boolean; why: string } {
    const j = this.data.join;
    const v = this.hooks.values(k);
    const mouths = this.atTable(s).length;
    const lasts = (this.daysLeft(s) * mouths) / (mouths + 1) / this.toHarvest(s);
    const parts: [string, number][] = [
      [k.impressionOf(npc) < 0 ? 'NO LOVE FOR THEM' : 'FOND OF THEM', (j.liking * k.impressionOf(npc)) / 10],
      [v.SHARING > 0 ? 'THERE IS ENOUGH TO SHARE' : 'KEEPS WHAT IS THEIRS', (j.sharing * v.SHARING) / 100],
      [v.LIFE > 0 ? 'A LIFE IS A LIFE' : 'ONE LIFE LESS IS NOTHING', (j.life * v.LIFE) / 100],
      ['THEY KNOW THE LAND', this.knows(npc) ? j.hands : 0],
      ['IT WOULD NOT LAST', -j.short * clamp01(1 - lasts)],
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

  /** How much of an hour's work it gets done in an hour: by its craft, its age and how weak it is. */
  pace(npc: Npc): number {
    const skill = 0.6 + 0.4 * Math.min(1, this.mind(npc).craft / this.data.mind.masterAt);
    const heart = npc.life.value / Math.max(1, npc.life.max);
    return skill * (can(npc, 'band') ? 1 : this.data.work.child) * Math.min(1, heart * 2);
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

  /** Two spent a moment together: what one who has worked the land believes of it rubs off on one who likes them, good or bad. */
  talked(a: Npc, b: Npc): void {
    if (!can(a, 'choose') || !can(b, 'choose') || !this.knows(b)) return;
    const mine = this.mind(a);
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

const pct = (n: number) => `${Math.round(n * 100)}%`;
