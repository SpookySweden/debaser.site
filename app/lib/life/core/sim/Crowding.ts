import { pow } from './steady';
import { dev } from '../shapes';
import type { ItemDef } from '../shapes';
import type { Stage as MainScene } from '../Stage';
import type { Npc } from '../world/Npc';
import type { Causes } from './Causes';
import { DAY_MS, type DayClock } from './DayClock';
import type { FoodGrowth } from './FoodGrowth';
import type { Spot, SurvivalData } from './Needs';
import type { Population } from './Population';
import { can } from './ages';
import type { SocialEvent } from './Social';
import type { Place, Settlements } from './Settlements';
import { worldRandom } from './worldRandom';
import { clamp, pick } from './maths';

// Shape of /public/data/crowding.json.
export interface CrowdingData {
  sampleMs: number; // how often the stage is counted (game time)
  smoothing: number; // 0-1: each count moves the stage's room this share of the way to what it is now
  food: { stockDays: number; growsBackShare: number }; // the food there now feeds people for stockDays days; growsBackShare of what grows back reaches those who need it
  infrastructure: Built[];
  social: {
    min: number; // the room is multiplied by min (nobody looks after anybody) to max (everyone looks after everyone)
    max: number;
    neutral: number; // a factor with nothing to go on (nobody asked for food yet) counts this much (0-1)
    fadeMs: number; // food shared and refused counts half as much after this long
    friendFrom: number; // one that thinks this much of another (or more) is its friend
    enemyFrom: number; // ...this little (or less): its enemy
    poorestShare: number; // "the poorest" = this share of the people here, the worst fed
    factors: Factor<SocialFactor>[];
  };
  support: { factors: Factor<SupportFactor>[]; friendsFull: number; enemyCost: number; yours: number; words: Word[] };
  effects: {
    births: { fullUntil: number; noneFrom: number; lookedAfter: number; foodToSpare: number };
    arrivals: { stopFrom: number; foodToSpare: number };
    leave: { from: number; share: number; most: number; below: number; roomBelow: number; unvisitedMost: number; starvingBelow: number; contested?: boolean; partnerGoes?: boolean };
    die: { from: number; below: number; chance: number };
  };
  levels: Word[]; // a word for how crowded it is
  noRoom: string; // ...where nothing grows at all (no room)
  text: { died: string; leftFor: string; wanderedOff: string; leftNoFood: string; wanderedOffNoFood: string; leftHungry: string; wanderedOffHungry: string; reached: string; reachedHungry: string };
  lines: { leaving: string[] };
}

// Something built that supports people (crowding.json infrastructure): each one there adds `share` of the room it
// has, and `people` more. The game counts the kinds it knows (see BUILT below); others are listed but count 0.
interface Built {
  id: string;
  label: string;
  share: number;
  people: number;
}

type SocialFactor = 'sharing' | 'friends' | 'families' | 'trust' | 'poorest';
type SupportFactor = 'fed' | 'food' | 'friends' | 'partner' | 'family' | 'shared' | 'trusted';
interface Factor<Id extends string> {
  id: Id;
  label: string;
  weight: number;
}

// A word for a number: the first one whose `below` it's under (the last has none: everything else).
interface Word {
  below?: number;
  word: string;
}

// What the HUD tells it about the world beyond the characters.
export interface CrowdingHooks {
  items: Map<string, ItemDef>;
  stash(): { items: { id: string }[] } | null; // your stash in this stage (null = there's none)
  homeSet(): boolean; // you set your main character's home in this stage (SET HOME HERE)
  bag(): string[]; // the food in your main character's bag and hand (item ids)
  you(): { value: number; max: number }; // your main character's heart
  yourHome(): { x: number; y: number }; // ...and where it lives (the food around it feeds it)
  trust(npc: Npc): 'trusted' | 'neutral' | 'distrusted' | 'mixed'; // what your characters were told about it
  playerName: string; // your main character in the Social log
  roomIn(stage: string): boolean; // has that stage room for more people (from its own count, saved with it)?
  stashFor(npc: Npc): boolean; // may it eat from your stash now (it's hungry, there's food in it, it's near enough, it may: Dealings.ts)?
  mayUseStash(npc: Npc | null): boolean; // may it ever eat from your stash (null = your main character: Dealings.mayTake)?
  kept?(place: { x: number; y: number }): number; // heart pixels a day the stores here can give until the next harvest (Farming.ts)
  // The bread people know of (Farming.ts). With it nobody asks the sum over the ground any more whether there's enough: a stranger is let in,
  // a child had and the village left by what each of them knows of its stores.
  bread?: { short(npc: Npc): boolean; wouldRaise(a: Npc, b: Npc, extra: number): boolean };
  // Has it still some hope here, starving (hard times: it's trying something, or has something worth trying:
  // HardTimes.hope)? Then it doesn't set off to find food yet. (Nobody watching: hard times aren't tried, so no.)
  hope(npc: Npc): boolean;
  // Is someone else, nearer to this food than `npc`, already on the way to it or picking it (its own needs, an order)?
  takenFirst(npc: Npc, spot: Spot): boolean;
  // Walks off that edge into the stage past it, or out of the world (it's kept there: Wilds.ts); `hungry` = it left to
  // find food (otherwise: too crowded).
  walkOn(npc: Npc, side: 'left' | 'right', note: string, hungry: boolean): void;
  wanderOff(npc: Npc, side: 'left' | 'right', note: string, hungry: boolean): void;
  say(npc: Npc, text: string): void;
  note(text: string, who: string[]): void;
}

// One count of the stage, and everything it was worked out from (the Census window's WHY page and Dev Info).
// Food is counted in heart pixels: what eating it heals.
export interface CrowdingCount {
  people: number; // everyone living here, your main character too
  need: number; // heart pixels one of them eats a day, on average
  growsBack: number; // heart pixels of food growing back a day (by the growth rules, with the food there now)
  onGround: number; // heart pixels of food on the bushes, trees and in the lake now
  reach: { spots: number; all: number }; // food spots within reach of where someone lives, of all of them
  carried: number; // ...in pouches, your bag and hand
  stored: number; // ...in your stash (only the share of it for those who may eat from it: stashShare)
  stashShare: number; // the share of the people living here who may eat from your stash (0 = no stash)
  lake: { fish: number; spots: number; growsBack: number };
  fed: number; // how many people the food feeds
  built: (Built & { count: number })[];
  builtShare: number;
  builtPeople: number;
  social: (Factor<SocialFactor> & { value: number })[];
  socialScore: number; // 0-1
  socialTimes: number; // what the room is multiplied by
  room: number; // the room it has, this count
  capacity: number; // the room it has, smoothed over the counts so far
  level: number; // people / capacity (Infinity = no room at all: no food grows here)
}

// How looked after one character is (0-1), and why.
export interface Support {
  total: number;
  parts: (Factor<SupportFactor> & { value: number })[];
  enemies: number;
  yours: boolean;
}

// Saved with the world.
export interface SavedCrowding {
  next: number;
  capacity: number | null;
  level: number | null;
  shared: number;
  refused: number;
  asks: [string, number, number][]; // name, food given to it, asks it was refused (fading)
  // Who's on its way out: name, the edge, the stage past it, and why (too crowded, starving, or going with a parent;
  // older saves: too crowded).
  leaving: [string, 'left' | 'right', string | null, Why?][];
}

// Why someone is leaving: too crowded, starving with nothing in reach, a young child going with its parent (its
// name, and whether the parent left to find food), or a parent taking its starving young child away to find food
// (the child's name).
type Why = 'crowded' | 'starving' | { with: string; hungry: boolean } | { for: string };

// The things built that the game knows how to count (crowding.json infrastructure lists what each is worth).
// To add one (an anvil, a workshop, a production chain...): a counter here, and an entry in crowding.json.
// (The stash counts for the share of people who may use it: Crowding.stashShare.)
const BUILT: Record<string, (hooks: CrowdingHooks, crowding: Crowding) => number> = {
  stash: (_h, c) => c.stashShare,
  home: (h, c) => (c.bodyHere && h.homeSet() ? 1 : 0),
};

// How crowded a settlement is for the people living there (step 33: one of these per place, Settlements.ts; before, one
// for the stage): overcrowding is a statistic of the place, not of who stands next to whom. Every sampleMs it counts:
//  - the food: what grows back a day (by the growth rules, FoodGrowth.chancesIfEmpty), what's there now (on bushes
//    and trees, in the lake, in pouches, your bag and the stash), against what a person eats a day: how many it feeds;
//  - what's been built that supports people (your stash, the home you set: crowding.json infrastructure);
//  - how well the way they get on supports them: food shared against refused, friends against enemies, families and
//    partners, who your characters trust, how well fed the poorest are.
// The room it has = the people the food feeds x (1 + what's built) x the social multiplier (+ what's built for
// people), smoothed over the counts (smoothing) so it doesn't jump about. Crowding = people / room.
// What it does (Population.ts asks): near and over 100%, fewer children are born and nobody new comes in; over it,
// those least looked after (no food, no friends, nobody sharing with them) leave for a stage with room, or wander off;
// well over, the least looked after may die of it. Your characters are looked after through you: they stay and live.
// Those who wander off out of the world aren't thrown away: they're kept out there (Wilds.ts), and come back as
// newcomers when a stage has room again (Population.ts).
// Dev Tools' OLD CROWDING RULE switches all of that off for the old one (4 neighbours close by = dies); it's still
// counted and shown.
export class Crowding {
  private next: number;
  private every = 1; // counts once in this many sampleMs (a place nobody's been watching: Tiers.ts)
  private capacity: number | null = null;
  private lastCount: CrowdingCount | null = null;
  private shared = 0; // food given or swapped lately, fading (fadeMs)
  private refused = 0; // ...and asks refused
  private asks = new Map<string, { got: number; refused: number }>(); // the same, for each one who asked
  private chances: number[] | null = null; // each food spot's chance of growing back, at the last count
  private leavers = new Map<Npc, { side: 'left' | 'right'; to: string | null; why: Why }>();
  population: Population | null = null; // its counts (who left) and who looks after whom, set by the HUD
  settlements: Settlements | null = null; // where those who leave go (set by the HUD)
  // The event log (Causes.ts; set by the HUD): the decision to leave (with the crowding and how looked after it was),
  // and dying of crowding, are logged; the leaving or death itself points back at them.
  causes: Causes | null = null;

  constructor(
    readonly data: CrowdingData,
    private survival: SurvivalData,
    private clock: DayClock,
    private main: MainScene,
    private growth: FoodGrowth,
    private hooks: CrowdingHooks,
    private place: Place, // who lives here, and its food spots (with the old rules: everyone, and all of them)
  ) {
    if (!(data.sampleMs > 0)) throw new Error('crowding.json: "sampleMs" must be more than 0');
    this.next = clock.elapsed; // the first count is at once (a saved stage puts its own back: restore)
    main.worldEvents.on('npc-removed', (npc: Npc) => {
      this.leavers.delete(npc);
      this.asks.delete(npc.data.name);
    });
  }

  // The Social log: food shared and refused (Social.ts emits 'log' for each thing that happens).
  heard(e: SocialEvent): void {
    if (e.kind === 'give' || e.kind === 'swap') this.shared++;
    if (e.kind === 'refuse' || e.kind === 'noSwap') this.refused++;
    if (e.kind !== 'give' && e.kind !== 'refuse') return;
    // b = the one who asked (or was given food).
    const a = this.asks.get(e.b) ?? { got: 0, refused: 0 };
    if (e.kind === 'give') a.got++;
    else a.refused++;
    this.asks.set(e.b, a);
  }

  // How often it's counted (Tiers.ts): back to every count, the next is at once at most an `every` away, never later.
  countEvery(n: number): void {
    if (n === this.every) return;
    this.every = n;
    this.next = Math.min(this.next, this.clock.elapsed + this.data.sampleMs * n);
  }

  // The settlement's name.
  get placeName(): string {
    return this.place.name;
  }

  // Does your main character live here?
  get bodyHere(): boolean {
    return this.place.body;
  }

  // Is the old rule (dies with 4 neighbours close by) switched back on in Dev Tools?
  get oldRule(): boolean {
    return dev.toggles.oldCrowding;
  }

  // The last count (null until the first).
  get count(): CrowdingCount | null {
    return this.lastCount;
  }

  // How crowded it is: people / room (1 = full; Infinity = no room at all). 0 until the first count.
  get level(): number {
    return this.lastCount?.level ?? 0;
  }

  // A word for how crowded it is (crowding.json levels; noRoom where nothing grows at all).
  get word(): string {
    return Number.isFinite(this.level) ? wordFor(this.data.levels, this.level) : this.data.noRoom;
  }

  // Its counts and who's leaving, for saving, and putting them back when a saved world is loaded.
  save(): SavedCrowding {
    return {
      next: this.next,
      capacity: this.capacity,
      level: this.lastCount ? (Number.isFinite(this.lastCount.level) ? this.lastCount.level : null) : null,
      shared: this.shared,
      refused: this.refused,
      asks: [...this.asks].map(([name, a]): [string, number, number] => [name, a.got, a.refused]),
      leaving: [...this.leavers].map(([n, p]): [string, 'left' | 'right', string | null, Why] => [n.data.name, p.side, p.to, p.why]),
    };
  }

  restore(s?: SavedCrowding): void {
    if (!s) return;
    this.next = s.next;
    this.capacity = s.capacity;
    this.shared = s.shared;
    this.refused = s.refused;
    for (const [name, got, refused] of s.asks ?? []) this.asks.set(name, { got, refused });
    for (const [name, side, to, why] of s.leaving ?? []) {
      const npc = this.place.people.find((n) => n.data.name === name);
      if (npc) this.leavers.set(npc, { side, to, why: why ?? 'crowded' });
    }
    this.lastCount = this.measure(false); // shown at once, from the saved room
  }

  // Call every step (after the characters' needs, so getting food comes first).
  update(): void {
    while (this.clock.elapsed >= this.next) {
      this.next += this.data.sampleMs * this.every;
      this.sample();
      this.starvingLeave();
    }
    this.walkOut();
  }

  // Counts the stage now (Dev Tools' MEASURE NOW: the room jumps straight to what it is now, no smoothing).
  sample(fresh = false): void {
    // Food shared and refused fades (half as much every fadeMs).
    const fade = pow(0.5, (this.data.sampleMs * this.every) / Math.max(1, this.data.social.fadeMs));
    this.shared *= fade;
    this.refused *= fade;
    for (const [name, a] of this.asks) {
      a.got *= fade;
      a.refused *= fade;
      if (a.got + a.refused < 0.01) this.asks.delete(name);
    }
    if (fresh) this.capacity = null;
    this.lastCount = this.measure(true);
  }

  // ---------- the count ----------

  // Works the count out now. `smooth` = this is a real count: the room moves `smoothing` of the way to what it is
  // now (the first count takes it as it is); otherwise the room stays as it was (after loading a saved world).
  private measure(smooth: boolean): CrowdingCount {
    const d = this.data;
    const others = this.place.people;
    const body = this.place.body; // (no player body, step 20: only the others live and eat here)
    const people = others.length + (body ? 1 : 0); // your main character eats too
    const hearts = [...others.map((n) => n.life.max), ...(body || !others.length ? [this.hooks.you().max] : [])];
    const h = this.survival.hunger;
    const perHeart = h.drain * (DAY_MS / h.drainEveryMs); // a full heart's share eaten a day
    const need = Math.max(0.01, perHeart * (hearts.reduce((a, b) => a + b, 0) / hearts.length));

    // The food: what grows back a day, and what's there now (and how much of it is within reach of where someone
    // lives: people look for food near their home, and newcomers settle where there's food to spare: foodToSpare).
    const spots = this.place.spots;
    // With the weather as it is on average, and what each spot can keep giving with people living on it (picked every
    // time it grows: a spot left alone for a while grows back faster for a time, but that doesn't make room for more).
    const chances = this.growth.chancesIfEmpty(true, true, spots);
    this.chances = chances;
    const lake = { fish: 0, spots: 0, growsBack: 0 };
    const homes = [...others.map((n) => n.data.x), ...(body ? [this.hooks.yourHome().x] : [])];
    const reach = { spots: spots.filter((s) => homes.some((x) => this.inReach(s.x, x))).length, all: spots.length };
    let growsBack = 0;
    let onGround = 0;
    spots.forEach((s, i) => {
      const y = this.yieldOf(s.texture);
      const grows = y * chances[i] * this.growth.perDay;
      growsBack += grows;
      const has = this.main.hasFood(s);
      if (has) onGround += y;
      if (s.texture === 'lake_fish') {
        lake.spots++;
        if (has) lake.fish++;
        lake.growsBack += grows;
      }
    });
    const heal = (id: string) => this.hooks.items.get(id)?.heal ?? 0;
    const carried = others.reduce((a, n) => a + (n.pouch?.items ?? []).reduce((b, it) => b + (it.heal ?? 0), 0), 0) + (body ? this.hooks.bag().reduce((a, id) => a + heal(id), 0) : 0);
    // Food in your stash feeds only those who may eat from it (your characters that use it, and those they trust).
    const stashShare = this.stashShare;
    const stored = stashShare * (this.hooks.stash()?.items ?? []).reduce((a, t) => a + (this.hooks.items.get(t.id)?.food ? heal(t.id) : 0), 0);
    // (What's in the village's own stores counts by the days it has to last, for the share who may eat from them.)
    const kept = this.keptHere(others);
    const fed = (kept + growsBack * d.food.growsBackShare + (onGround + carried + stored) / Math.max(0.01, d.food.stockDays)) / need;

    // What's been built.
    const built = d.infrastructure.map((b) => ({ ...b, count: BUILT[b.id]?.(this.hooks, this) ?? 0 }));
    const builtShare = built.reduce((a, b) => a + b.share * b.count, 0);
    const builtPeople = built.reduce((a, b) => a + b.people * b.count, 0);

    // How well they look after each other.
    const social = d.social.factors.map((f) => ({ ...f, value: this.socialFactor(f.id) }));
    const weight = social.reduce((a, f) => a + f.weight, 0);
    const socialScore = weight > 0 ? social.reduce((a, f) => a + f.weight * f.value, 0) / weight : d.social.neutral;
    const socialTimes = d.social.min + (d.social.max - d.social.min) * socialScore;

    const room = Math.max(0, fed * (1 + builtShare) * socialTimes + builtPeople);
    // (a count standing for `every` counts moves the room as far as they would have)
    const moves = this.every === 1 ? d.smoothing : 1 - pow(1 - d.smoothing, this.every);
    if (smooth) this.capacity = this.capacity === null ? room : this.capacity + moves * (room - this.capacity);
    const capacity = this.capacity ?? room;
    const level = capacity > 0.01 ? people / capacity : Infinity;
    return { people, need, growsBack, onGround, reach, carried, stored, stashShare, lake, fed, built, builtShare, builtPeople, social, socialScore, socialTimes, room, capacity, level };
  }

  // The share of the people living here (your main character too) who may eat from your stash: your characters that
  // use it, and those your characters trust (Dealings.mayTake). The food in it, and what having it adds to the room
  // (infrastructure), count only for them: a stash nobody else may touch feeds nobody else (before, a hoarded stash
  // counted as food for everyone, and the stage invited twice the people it could feed: FINDINGS_001 F2). With Dev
  // Tools' OLD RULE: A HOARDED STASH FEEDS EVERYONE, everyone, as before. 0 = there's no stash.
  get stashShare(): number {
    if (!this.hooks.stash()) return 0;
    if (dev.toggles.oldStashRoom) return 1;
    const others = this.place.people;
    const body = this.place.body;
    const may = (body && this.hooks.mayUseStash(null) ? 1 : 0) + others.filter((n) => this.hooks.mayUseStash(n)).length;
    return may / Math.max(1, others.length + (body ? 1 : 0));
  }

  // Is food at x within reach of someone living at `home` x (people look for food within hunger.npcSearchRadius
  // sideways of their home)?
  private inReach(x: number, home: number): boolean {
    return Math.abs(x - home) <= this.survival.hunger.npcSearchRadius;
  }

  // How good a place to live x is, for a newcomer (Population.settleSpot): the food that grows back a day within reach
  // of it (heart pixels, with the weather as it is on average, and what it can keep giving: as in the count), shared
  // with everyone already living within reach of it (and the newcomer).
  foodToSpare(x: number, known?: readonly number[]): number {
    const spots = this.place.spots;
    const chances = known && known.length === spots.length ? known : this.growth.chancesIfEmpty(true, true, spots);
    let grows = 0;
    spots.forEach((s, i) => {
      if (this.inReach(s.x, x)) grows += this.yieldOf(s.texture) * chances[i] * this.growth.perDay;
    });
    grows += this.hooks.kept?.(this.place) ?? 0;
    const sharing = this.place.people.filter((n) => this.inReach(n.data.x, x)).length + (this.place.body && this.inReach(this.hooks.yourHome().x, x) ? 1 : 0);
    return grows / (1 + sharing);
  }

  // What the stores here give a day, for the share of the people who may eat from one.
  private keptHere(people: readonly Npc[]): number {
    const kept = this.hooks.kept?.(this.place) ?? 0;
    return kept > 0 ? (kept * people.filter((n) => this.hooks.mayUseStash(n)).length) / Math.max(1, people.length) : 0;
  }

  // Heart pixels one pick of this kind of food heals (berries: 2 berries of 2 each).
  private yieldOf(texture: string): number {
    const src = this.survival.food.sources[texture];
    return src ? src.amount * (this.hooks.items.get(src.item)?.heal ?? 0) : 0;
  }

  // One of the social factors, 0-1 (crowding.json social.factors).
  private socialFactor(id: SocialFactor): number {
    const s = this.data.social;
    const others = this.place.people;
    switch (id) {
      // Food given and swapped, against asks refused, lately.
      case 'sharing':
        return this.shared + this.refused >= 0.5 ? this.shared / (this.shared + this.refused) : s.neutral;
      // What they think of each other: friends against enemies (each one's opinion of each other one here).
      case 'friends': {
        let friends = 0;
        let enemies = 0;
        for (const n of others)
          for (const [o, v] of n.impressions) {
            if (!others.includes(o)) continue;
            if (v >= s.friendFrom) friends++;
            else if (v <= s.enemyFrom) enemies++;
          }
        return friends + enemies ? friends / (friends + enemies) : s.neutral;
      }
      // The share who have a partner, a parent or a child here.
      case 'families':
        return others.length ? others.filter((n) => this.hasFamily(n) || (!!n.partner && others.includes(n.partner))).length / others.length : s.neutral;
      // Who your characters trust (they share with them, let them use the stash...) against who they distrust.
      case 'trust': {
        const theirs = others.filter((n) => !n.yours);
        if (!theirs.length) return s.neutral;
        const t = theirs.filter((n) => this.hooks.trust(n) === 'trusted').length;
        const dt = theirs.filter((n) => this.hooks.trust(n) === 'distrusted').length;
        return clamp(0.5 + (0.5 * (t - dt)) / theirs.length, 0, 1);
      }
      // How well fed the worst-fed are: their hearts, on average (your main character too).
      case 'poorest': {
        const you = this.hooks.you();
        const fed = [...others.map((n) => n.life.value / Math.max(1, n.life.max)), ...(this.place.body || !others.length ? [you.value / Math.max(1, you.max)] : [])].sort((a, b) => a - b);
        const worst = fed.slice(0, Math.max(1, Math.ceil(fed.length * s.poorestShare)));
        return worst.reduce((a, b) => a + b, 0) / worst.length;
      }
    }
  }

  private hasFamily(npc: Npc): boolean {
    return this.place.people.some((o) => o !== npc && (npc.parents.includes(o.data.name) || o.parents.includes(npc.data.name)));
  }

  // ---------- each character ----------

  // How looked after `npc` is, 0-1, and why (crowding.json support): fed, food on it, friends, a partner and family
  // here, others sharing food with it, your characters trusting it; enemies take some off. Your characters are
  // looked after through you (support.yours on top).
  support(npc: Npc): Support {
    const d = this.data.support;
    const s = this.data.social;
    const others = this.place.people;
    const value = (id: SupportFactor): number => {
      switch (id) {
        case 'fed':
          return npc.life.value / Math.max(1, npc.life.max);
        case 'food':
          return npc.pouch?.hasFood ? 1 : 0;
        case 'friends': {
          const n = others.filter((o) => o !== npc && npc.impressionOf(o) >= s.friendFrom && o.impressionOf(npc) >= s.friendFrom).length;
          return Math.min(1, n / Math.max(1, d.friendsFull));
        }
        case 'partner':
          return npc.partner && others.includes(npc.partner) ? 1 : 0;
        case 'family':
          return this.hasFamily(npc) ? 1 : 0;
        case 'shared': {
          const a = this.asks.get(npc.data.name);
          return a && a.got + a.refused >= 0.3 ? a.got / (a.got + a.refused) : s.neutral;
        }
        case 'trusted': {
          const t = this.hooks.trust(npc);
          return t === 'trusted' ? 1 : t === 'distrusted' ? 0 : s.neutral;
        }
      }
    };
    const parts = d.factors.map((f) => ({ ...f, value: value(f.id) }));
    const weight = parts.reduce((a, f) => a + f.weight, 0);
    const enemies = others.filter((o) => o !== npc && (npc.impressionOf(o) <= s.enemyFrom || o.impressionOf(npc) <= s.enemyFrom)).length;
    const base = weight > 0 ? parts.reduce((a, f) => a + f.weight * f.value, 0) / weight : s.neutral;
    const total = clamp(base - enemies * d.enemyCost + (npc.yours ? d.yours : 0), 0, 1);
    return { total, parts, enemies, yours: npc.yours };
  }

  // A word for how looked after someone is (support.words).
  supportWord(total: number): string {
    return wordFor(this.data.support.words, total);
  }

  // Everyone here (not yours, not on a quest), the least looked after first: who the crowding falls on.
  get atRisk(): { npc: Npc; support: Support }[] {
    return this.place.people
      .filter((n) => !n.yours && !n.quest && !n.sent) // (sent somewhere, it isn't free to leave: World.sendOn)
      .map((npc) => ({ npc, support: this.support(npc) }))
      .sort((a, b) => a.support.total - b.support.total);
  }

  // ---------- what it does (Population.ts asks) ----------

  // How readily a child is born now (love children; and splits, with Dev Tools' old rule), 0-1: only when the stage
  // can support one more. Counted with the child (and `extra`: the children already born this generation): as usual
  // up to births.fullUntil, fewer and fewer up to births.noneFrom, none from there. None while anyone living here is
  // starving with nothing in reach: hard times mean no babies. The old rule: as usual.
  // (Where people know what bread there is, it's theirs to say: `couple`.)
  birthChance(extra = 0, couple?: [Npc, Npc]): number {
    if (this.oldRule || !this.lastCount) return 1;
    if (this.hungry.length) return 0;
    if (this.hooks.bread) return !couple || this.hooks.bread.wouldRaise(...couple, extra) ? 1 : 0;
    const b = this.data.effects.births;
    const l = this.withMore(1 + extra);
    if (l <= b.fullUntil) return 1;
    if (l >= b.noneFrom) return 0;
    return 1 - (l - b.fullUntil) / Math.max(0.001, b.noneFrom - b.fullUntil);
  }

  // ...as it is now, for one more child (Dev Info, the Census window's WHY page).
  get births(): number {
    return this.birthChance(0);
  }

  // Can these two bring up a child? Only when both are looked after (support: at least births.lookedAfter; your
  // characters always are, through you), and there's food to spare where they live for one more (the food growing
  // back within reach of the home of one of them, shared with everyone living within reach of it and the child: at
  // least births.foodToSpare of what one eats a day; see spareAt). The old rule: yes.
  canRaise(a: Npc, b: Npc): boolean {
    if (this.oldRule) return true;
    const { lookedAfter, foodToSpare } = this.data.effects.births;
    if (this.support(a).total < lookedAfter || this.support(b).total < lookedAfter) return false;
    if (this.hooks.bread) return true;
    return Math.max(this.spareAt(a.data.x), this.spareAt(b.data.x)) >= foodToSpare;
  }

  // Does anyone new come in? Only with room for one more (the crowding, with the newcomer counted, under
  // arrivals.stopFrom), while nobody living here is starving with nothing in reach (word gets round: nobody moves
  // to where people are going hungry), and only if there's a place to settle with food to spare (Population.settleSpot:
  // see spareAt) of at least arrivals.foodToSpare of what one eats a day. The old rule: yes.
  get welcomes(): boolean {
    if (this.hooks.bread && !this.oldRule && this.place.people.length) return !!this.lastCount && !this.hungry.length;
    return this.oldRule || (!!this.lastCount && this.withMore(1) < this.data.effects.arrivals.stopFrom && !this.hungry.length);
  }

  // Is `x` a good enough place for a newcomer to settle (arrivals.foodToSpare)? The old rule: anywhere.
  canSettle(x: number): boolean {
    return this.oldRule || this.spareAt(x) >= this.data.effects.arrivals.foodToSpare;
  }

  // ...as spareAt, with each food spot's chance of growing back as it was at the last count (hourly: it changes slowly),
  // not worked out again (hard times weigh up many places, often: HardTimes.ts MOVE HOUSE).
  spareAtLastCount(x: number): number {
    const need = this.lastCount?.need ?? 0;
    return need > 0 ? (this.foodToSpare(x, this.chances ?? undefined) * this.data.food.growsBackShare) / need : 0;
  }

  // The food to spare at x for one more, against what one eats a day: the food that grows back a day within reach of
  // x (with the weather as it is on average), shared with everyone living within reach of it and one more (foodToSpare),
  // the share of it that reaches mouths (food.growsBackShare), over what one person eats a day. 1 = one more would
  // just get by on it. (Food in the stash, pouches and bags isn't counted: it doesn't grow back.)
  spareAt(x: number): number {
    const need = this.lastCount?.need ?? 0;
    return need > 0 ? (this.foodToSpare(x) * this.data.food.growsBackShare) / need : 0;
  }

  // Those living here (not yours, not on a quest) who are starving with nothing to eat in reach (see starving).
  get hungry(): Npc[] {
    return this.place.people.filter((n) => !n.yours && !n.quest && this.starving(n));
  }

  // How crowded it would be with `n` more people (Infinity = no room at all).
  private withMore(n: number): number {
    const c = this.lastCount;
    if (!c) return 0;
    return c.capacity > 0.01 ? (c.people + n) / c.capacity : Infinity;
  }

  // A generation (Population.ts): over 100%, who goes. Those least looked after leave (leave: how many, from below how
  // looked after); well over (die.from), those barely looked after (die.below) may die of it (die.chance). (The
  // starving leave at every count: starvingLeave.) Never
  // yours, nor anyone on a quest, nor anyone already leaving. Leavers set off at once (see walkOut). A young child
  // whose parent lives here doesn't leave on its own: it goes with its parent (and its parent feeds it: Population).
  pressure(): Npc[] {
    if (this.oldRule || !this.lastCount) return [];
    const e = this.data.effects;
    const level = this.level;
    const ranked = this.atRisk.filter((r) => !this.leavers.has(r.npc) && !this.population?.cared(r.npc));
    // (Where there are stores to look at, nobody dies of a sum: the hungry starve or go. And whoever nobody looks after sets off once
    // the lean months are on and they don't think the bread will last them, one at a time.)
    if (this.hooks.bread) {
      const goes = ranked.find((r) => r.support.total < e.leave.below && can(r.npc, 'leave') && this.hooks.bread!.short(r.npc));
      if (goes) this.leave(goes.npc, 'crowded');
      return [];
    }
    // (Nobody dies of it where nothing grows at all, like the Hellfire Realm: they leave, or starve.)
    const dying = level >= e.die.from && Number.isFinite(level) ? ranked.filter((r) => r.support.total < e.die.below && worldRandom() < e.die.chance) : [];
    // (in the event log: dying of crowding, with the crowding and how looked after it was: Causes.ts)
    for (const r of dying) {
      const ev = this.causes?.event('pressure', r.npc.id, 'DYING OF CROWDING', { detail: { crowding: Math.round(level * 100), lookedAfter: Math.round(r.support.total * 100) } });
      if (ev !== undefined) this.causes!.blame(r.npc, 'crowding', ev);
    }
    if (level > e.leave.from) {
      const people = this.lastCount.people;
      const n = Math.min(e.leave.most, Math.ceil((Math.min(level, 10) - e.leave.from) * people * e.leave.share));
      for (const r of ranked.filter((r) => !dying.some((d) => d.npc === r.npc) && r.support.total < e.leave.below && can(r.npc, 'leave')).slice(0, n)) this.leave(r.npc, 'crowded');
    }
    return dying.map((r) => r.npc);
  }

  // Hard times where it lives, however roomy the stage: starving (heart under leave.starvingBelow) with no food on
  // it, none it knows of within reach and none in your stash it may eat, it sets off rather than starve (at most
  // leave.most at a time). Checked at every count (sampleMs, an hour), which comes before that hour's food grows back
  // (World.step): before, it was checked only at a generation (every 5 hours), the very moment food grows
  // back, so a starving character always saw food that had just grown, someone nearer picked it within minutes, and
  // it starved where it was (FINDINGS_001 F6).
  private starvingLeave(): void {
    if (this.oldRule || !this.lastCount) return;
    const most = this.data.effects.leave.most;
    const ranked = this.atRisk.filter((r) => !this.leavers.has(r.npc) && !this.population?.cared(r.npc));
    // (Leaving is the last resort: not while it has something it could still try here: hard times, HardTimes.ts.)
    for (const r of ranked.filter((r) => can(r.npc, 'leave') && this.starving(r.npc) && !this.hooks.hope(r.npc)).slice(0, most)) this.leave(r.npc, 'starving');
    // A young child starving with nothing in reach: a parent here takes it away to find food (the whole young family
    // goes: see leave). With no parent who can go (yours, or on a quest), it goes on its own if it's old enough to.
    const starvingYoung = this.place.people.filter((n) => !n.yours && !n.quest && !n.sent && !n.journey && !this.leavers.has(n) && this.population?.cared(n) && this.starving(n));
    for (const child of starvingYoung.slice(0, most)) {
      if (this.leavers.has(child) || child.journey) continue; // (going already, with a parent who set off just now)
      const parent = this.population!.parentsHere(child).find((p) => !p.yours && !p.quest && !p.journey && !this.leavers.has(p));
      if (parent) this.leave(parent, { for: child.data.name });
      else if (can(child, 'leave')) this.leave(child, 'starving');
    }
  }

  // Starving with nothing to eat within reach: its heart under leave.starvingBelow, no food in its pouch, no food on
  // the bushes, trees or in the lake within its reach (around its home: hunger.npcSearchRadius in survival.json) that
  // it could get to first (leave.contested: food someone nearer to it is already going for, or picking, doesn't count:
  // the last fish in the lake, with four grown-ups at the shore, is no food for a baby 300 px off), and none in your
  // stash it may eat (Dealings.ts: one your characters trust, near enough).
  starving(npc: Npc): boolean {
    const leave = this.data.effects.leave;
    if (npc.life.value >= npc.life.max * leave.starvingBelow || npc.pouch?.hasFood) return false;
    return !this.foodInReach(npc);
  }

  // Is there food within its reach it could get to first, or in your stash it may eat (the test above, whatever its
  // heart; hard times ask it too: HardTimes.inNeed)?
  foodInReach(npc: Npc): boolean {
    const mine = this.data.effects.leave.contested ? (spot: Spot) => !this.hooks.takenFirst(npc, spot) : undefined;
    if (this.main.nearestFood(npc, { x: npc.data.x, y: npc.data.y, radius: this.survival.hunger.npcSearchRadius }, mine)) return true;
    return this.hooks.stashFor(npc);
  }

  // `npc` sets off (`why`): for the nearest edge with a stage past it that has room, or else the nearest edge (it
  // wanders off, out of the world). Its young children here go with it (Population.young).
  private leave(npc: Npc, why: Why): void {
    if (npc.journey) return;
    if (this.settlements && !this.settlements.oldWay) return this.walkTo(npc, why);
    const stage = this.main.currentStage;
    const near: ('left' | 'right')[] = npc.x < this.main.stageWidth / 2 ? ['left', 'right'] : ['right', 'left'];
    const side = near.find((s) => {
      const to = stage.neighbours?.[s];
      return !!to && this.hooks.roomIn(to);
    });
    const plan = side ? { side, to: stage.neighbours![side]! } : { side: near[0], to: null };
    this.leavers.set(npc, { ...plan, why });
    // The decision, in the event log (Causes.ts): why, how crowded the stage is and how looked after it was; its
    // leaving points back at it. Starving: at where it began starving.
    const whyWord = why === 'starving' ? 'STARVING' : why === 'crowded' ? 'TOO CROWDED' : 'for' in why ? 'CHILD STARVING' : 'WITH PARENT';
    const level = this.level;
    const ev = this.causes?.event('leaving', npc.id, whyWord, {
      causedBy: why === 'starving' ? this.causes.causeOf(npc, 'starved') : null,
      detail: { crowding: Number.isFinite(level) ? Math.round(level * 100) : -1, lookedAfter: Math.round(this.support(npc).total * 100), to: plan.to ?? 'out of the world' },
    });
    if (ev !== undefined) this.causes!.blame(npc, 'left', ev);
    const lines = this.data.lines.leaving;
    if (lines.length && !(typeof why === 'object' && 'with' in why)) this.hooks.say(npc, pick(lines));
    const hungry = why === 'starving' || (typeof why === 'object' && 'for' in why);
    for (const child of this.population?.youngOf(npc) ?? [])
      if (!child.yours && !child.quest && !this.leavers.has(child)) {
        this.leavers.set(child, { ...plan, why: { with: npc.data.name, hungry } });
        // (the child goes because its parent goes)
        const cev = this.causes?.event('leaving', child.id, 'WITH PARENT', { causedBy: ev, target: npc.id, detail: { to: plan.to ?? 'out of the world' } });
        if (cev !== undefined) this.causes!.blame(child, 'left', cev);
      }
  }

  // `npc` sets off for another settlement (step 33): the one with the most room, or, starving, wherever there's most to
  // eat for each one. With nowhere better it stays. Its partner and young children here go with it, each at its own pace.
  private walkTo(npc: Npc, why: Why): void {
    const s = this.settlements!;
    const hungry = why === 'starving' || (typeof why === 'object' && 'for' in why);
    const to = s.destination(this.place, hungry);
    if (!to) return;
    const word = why === 'starving' ? 'STARVING' : why === 'crowded' ? (this.hooks.bread ? 'TOO LITTLE BREAD' : 'TOO CROWDED') : 'for' in why ? 'CHILD STARVING' : 'WITH PARENT';
    const level = this.level;
    const ev = this.causes?.event('leaving', npc.id, word, {
      causedBy: why === 'starving' ? this.causes.causeOf(npc, 'starved') : null,
      detail: { crowding: Number.isFinite(level) ? Math.round(level * 100) : -1, lookedAfter: Math.round(this.support(npc).total * 100), to: to.id },
    }) ?? null;
    const lines = this.data.lines.leaving;
    if (lines.length) this.hooks.say(npc, pick(lines));
    const t = this.data.text;
    const text = hungry ? t.leftHungry : t.leftFor;
    if (text) this.hooks.note(text.replace('{name}', npc.data.name).replace('{stage}', to.name), [npc.data.name]);
    // (who goes with it is worked out before it counts as gone from here)
    const partner = npc.partner && this.data.effects.leave.partnerGoes !== false && npc.partner.settlement === npc.settlement && this.place.people.includes(npc.partner) ? npc.partner : null;
    // (its young children, and its partner's going with it: step 29 found a partner's baby left behind on its own)
    const kin = [...new Set([...(this.population?.youngOf(npc) ?? []), ...(partner ? (this.population?.youngOf(partner) ?? []) : [])])];
    s.setOff(npc, this.place, to, hungry, word, ev);
    for (const kid of [...kin, ...(partner ? [partner] : [])]) {
      if (kid.yours || kid.quest || kid.journey || kid.sent) continue;
      const kev = this.causes?.event('leaving', kid.id, kid === partner ? 'WITH PARTNER' : 'WITH PARENT', { causedBy: ev, target: npc.id, detail: { to: to.id } }) ?? null;
      s.setOff(kid, this.place, to, hungry, kid === partner ? 'WITH PARTNER' : 'WITH PARENT', kev);
    }
  }

  // What it's doing, for the hover box: LEAVING while it's on its way out.
  activity(npc: Npc): 'leave' | null {
    return this.leavers.has(npc) ? 'leave' : null;
  }

  get leavingNow(): { npc: Npc; to: string | null }[] {
    return [...this.leavers].map(([npc, p]) => ({ npc, to: p.to }));
  }

  // Those leaving walk to their edge (getting food, fights and sleep come first), then go. One who set off starving
  // and isn't any more (it ate, food grew back within its reach, it may eat from your stash) stays after all, and so
  // does a parent whose child isn't starving any more; a child going with its parent stays if its parent does (and
  // goes on if its parent has gone).
  private walkOut(): void {
    for (const [npc, plan] of [...this.leavers]) {
      if (!this.place.people.includes(npc)) {
        this.leavers.delete(npc);
        continue;
      }
      const why = plan.why;
      const named = (name: string) => this.place.people.find((n) => n.data.name === name);
      const parent = typeof why === 'object' && 'with' in why ? named(why.with) : undefined;
      const child = typeof why === 'object' && 'for' in why ? named(why.for) : undefined;
      if ((why === 'starving' && !this.starving(npc)) || (parent && !this.leavers.has(parent)) || (child && !this.starving(child))) {
        this.leavers.delete(npc);
        continue;
      }
      if (npc.busy || npc.asleep) continue;
      npc.busy = true;
      const half = Math.ceil(npc.width / 2);
      const edgeX = plan.side === 'right' ? this.main.stageWidth - half : half;
      if (Math.abs(npc.x - edgeX) > 2) {
        if (!npc.goal) npc.walkTo(edgeX, npc.y);
        continue;
      }
      this.leavers.delete(npc);
      // Left to find food: starving, a parent taking its starving child away, or a young child going with a parent who
      // left to find food (otherwise: too crowded).
      const hungry = why === 'starving' || (typeof why === 'object' && ('for' in why || why.hungry));
      if (this.population) {
        this.population.stats.left++;
        if (hungry) this.population.stats.hungry++;
      }
      const t = this.data.text;
      const noFood = !Number.isFinite(this.level); // nothing grows here at all
      // The stage past the edge may have filled up while it walked (others got there first): then it wanders off.
      if (plan.to && !this.hooks.roomIn(plan.to)) plan.to = null;
      if (plan.to) this.hooks.walkOn(npc, plan.side, noFood ? t.leftNoFood : hungry ? t.leftHungry : t.leftFor, hungry);
      else this.hooks.wanderOff(npc, plan.side, (noFood ? t.wanderedOffNoFood : hungry ? t.wanderedOffHungry : t.wanderedOff).replace('{name}', npc.data.name), hungry);
    }
  }
}

function wordFor(words: Word[], n: number): string {
  return (words.find((w) => w.below === undefined || n < w.below) ?? words[words.length - 1])?.word ?? '';
}
