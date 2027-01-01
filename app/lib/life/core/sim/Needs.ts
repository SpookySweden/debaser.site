import { hypot } from './steady';
import type { ItemDef } from '../shapes';
import type { Life } from '../life/Life';
import type { DayClock } from './DayClock';
import type { GrowthData } from './FoodGrowth';
import type { FoodBag } from './Pouch';
import { LAKE_FISH, type Activity } from '../shapes';
import { pick } from './maths';

// Shape of /public/data/survival.json.
export interface SurvivalData {
  huntBoost: { times: number; ms: number }; // the lunge when a hunt starts (Space)
  dayText: string; // {n} = day number, {time} = the time on the clock
  hunger: {
    drainEveryMs: number;
    drain: number; // share of the heart pixels lost each drainEveryMs (fractions of a pixel add up)...
    drainOf?: 'full' | 'left'; // ...of a full heart (the same every time, so hunger can kill), or of what's left (it burns less as it starves)
    eatBelow: number; // other characters start eating below this share of a full heart
    playerEatBelow: number; // the same, for the player's character
    npcs: boolean;
    npcSearchRadius: number;
    pouchSize: number;
    starvingBelow: number; // only complains about hunger below this share of a full heart
  };
  food: {
    sources: Record<string, FoodSource>; // by decoration texture (and lake_fish)
    reach: number; // px to the side of a source the character stands to pick it
    eatDelayMs: number;
    retryMs: number;
  };
  growth: GrowthData;
  thoughts: Record<Thought, string[]>;
  noPreyText: string; // said when the eat-nearest test key finds no one to eat
}

export interface FoodSource {
  item: string; // id in items.json
  amount: number;
  emptyTexture: string; // how it looks once picked
  workMs?: number; // how long picking takes (fishing)
  picked?: string[]; // what the character says when it picks this (instead of thoughts.picked)
}

export type Thought =
  | 'hungry' | 'searching' | 'noFood' | 'picked' | 'ate' | 'starving'
  | 'hunt' | 'huntCancelled' | 'ateCharacter' | 'hunted' | 'eatMe';

// A spot where food grows (a decoration, or a fish spot in the lake), by its base.
export interface Spot {
  texture: string;
  x: number;
  y: number;
}

// A character that gets hungry: the player, or another character. Needs only works through this.
export interface Eater {
  readonly life: Life;
  readonly pos: { x: number; y: number };
  readonly walking: boolean;
  readonly eatBelow: number; // starts eating below this share of a full heart (then eats until full)
  walkTo(x: number, y: number): void;
  findFood(): Spot | null; // the nearest food it knows about
  findFar?(): Spot | null; // ...and further off, starving, with nobody watching (Needs.coarseBite)
  explore(): number | null; // an x to walk to, to look for food (null = nowhere left to look)
  standSpot(spot: Spot): { x: number; y: number }; // where it stands to pick food at `spot`
  readonly bag: FoodBag | null; // where spare food goes, and where it eats from first
  say(text: string): void;
  harvest(spot: Spot): boolean; // picks the food at a spot; false if it's already been picked
  picked?(source: string): void; // it picked food from a source (survival.json food.sources: Skills.ts FORAGING)
  quicker?(): number; // the share of the usual time fishing takes it (a FORAGING level: 1 = as usual)
  ate?(item: ItemDef): void; // told after it eats (others may have seen it)
  readonly asleep?: boolean; // asleep: it doesn't go looking for food (Sleep.ts wakes it if it gets too hungry)
  harvestable?(spot: Spot): boolean; // is there food on this spot right now (for orders)
  pickFailed?(): void; // told to pick some food, but someone got there first
  stash?(): { x: number; y: number } | null; // where it stands to take food from your stash, if it may now (Dealings.ts)
  fromStash?(): ItemDef | null; // it's at the stash: takes some food out to eat (null = none left, or not there)
  burns?(): number; // what its body burns now, against a full one's (1): Farming.burns
  starving?(): void; // told the moment hunger takes it below the starving line (hunger.starvingBelow): where starving to death begins (Causes.ts)
  holdsOff?(): boolean; // the food it is after is a child's just now: not even starving does it turn to eating it
}

// What the character is busy with.
// `keep` = told to pick it (an order): everything picked goes in the bag, nothing is eaten.
type Doing =
  | { kind: 'nothing' }
  | { kind: 'goingToFood'; spot: Spot; keep?: boolean }
  | { kind: 'working'; spot: Spot; at: number; keep?: boolean } // picking takes a while (fishing): done at `at` (game time)
  | { kind: 'searching' } // walking towards places it hasn't seen yet, looking for food
  | { kind: 'goingToStash' } // walking to your stash for food (Dealings.ts)
  | { kind: 'eating'; at: number; item: ItemDef } // has some food; eats it at `at` (game time)
  | { kind: 'hunting'; prey: Prey; consume: () => void }; // chasing another character, to eat it (a command)

// Another character that can be hunted and eaten.
export interface Prey {
  readonly name: string;
  readonly pos: { x: number; y: number };
  readonly life: Life;
  readonly gone: boolean; // no longer in the world (the hunt is off)
}

// A character's needs, and what it does about them on its own (the game is a sim).
// For now that's hunger: every `drainEveryMs` it loses `drain` of a full heart. Eating heals (`heal` in
// items.json): when its heart drops below `eatBelow` it eats food from its bag, or walks to the nearest food it knows of,
// picks it and eats, until its heart is full again. It says what it wants out loud (thoughts).
export class Needs {
  private nextDrain: number; // game time of the next drain
  private doing: Doing = { kind: 'nothing' };
  private waitUntil = 0; // nothing to eat anywhere: don't look again until then
  private feasting = false; // started eating: keeps going until full
  autonomous = true; // goes looking for food by itself when hungry (false while the player's orders keep it busy)
  fedByHand = false; // too small to fetch its own food (ages.ts): it eats what it's given, whenever it's given, and no more
  private ordered = false; // what it's doing was an order (EAT, PICK, a hunt), not its own idea
  private paused = false; // busy with something more urgent (a fight): it only gets hungrier
  private owed = 0; // hunger not taken yet: a fraction of a heart pixel (taken once it adds up to a whole one)

  // Held by something more urgent (a fight, see Combat.ts): meanwhile it only gets hungrier. Holding it drops
  // whatever it was doing.
  set held(v: boolean) {
    if (v && !this.paused) this.interrupt();
    this.paused = v;
  }

  get held(): boolean {
    return this.paused;
  }

  // `firstDrainMs` = game time of its first drain (later ones follow every drainEveryMs), so characters can drain at different times.
  constructor(
    private data: SurvivalData,
    private clock: DayClock,
    private items: Map<string, ItemDef>,
    private eater: Eater,
    firstDrainMs = data.hunger.drainEveryMs,
  ) {
    if (!(data.hunger.drainEveryMs > 0)) throw new Error('survival.json: "hunger.drainEveryMs" must be more than 0');
    this.nextDrain = firstDrainMs;
  }

  // Game time it next gets hungrier (for saving).
  get nextDrainAt(): number {
    return this.nextDrain;
  }

  // Wants to eat: its heart dropped below eatBelow, and it hasn't eaten its fill since.
  get hungry(): boolean {
    const { value, max } = this.eater.life;
    if (value >= max) this.feasting = false;
    else if (value < max * this.eater.eatBelow) this.feasting = true;
    return this.feasting;
  }

  // Doing something about its needs right now (walking to food, looking for it, eating), so it shouldn't wander off.
  get busy(): boolean {
    return this.doing.kind !== 'nothing';
  }

  get hunting(): boolean {
    return this.doing.kind === 'hunting';
  }

  // It ate more than its heart can hold (a monster's meal: a whole person): the rest keeps it going later, a pixel at
  // a time, before it gets any hungrier (`pixels` of heart it doesn't lose to hunger).
  store(pixels: number): void {
    if (pixels > 0) this.owed -= pixels;
  }

  // Hard work makes hungry: `share` of a full heart, on top of what goes anyway.
  burn(share: number): void {
    if (share > 0) this.owed += share * this.eater.life.max;
  }

  // Busy getting itself food, on its own (not because it was told to): orders wait until it's done.
  get gettingFoodForItself(): boolean {
    return this.busy && !this.ordered;
  }

  // What it's busy doing, as a word for the hover box (null = nothing in particular).
  get activity(): Activity | null {
    const d = this.doing;
    switch (d.kind) {
      case 'eating':
        return 'eat';
      case 'goingToFood':
      case 'working':
        return d.spot.texture === LAKE_FISH ? 'fish' : 'forage';
      case 'searching':
        return 'search';
      case 'hunting':
        return 'hunt';
      case 'goingToStash':
        return 'stash';
      default:
        return null;
    }
  }

  // The hunger due up to world time `t`, by the same due times at every tier (Tiers.ts).
  drainTo(t: number): void {
    while (t >= this.nextDrain) {
      this.nextDrain += this.data.hunger.drainEveryMs;
      this.drain();
    }
  }

  // A catch-up worked out in closed form (Tiers.ts): the hunger up to `t` isn't taken (hunger mustn't compound over a
  // long gap: nobody comes back to a mass grave).
  skipDrains(t: number): void {
    const every = this.data.hunger.drainEveryMs;
    if (t > this.nextDrain) this.nextDrain += Math.ceil((t - this.nextDrain) / every) * every;
  }

  // A test of the catch-up (Tiers.devGap): its hunger is this far behind.
  pushDrainsBack(ms: number): void {
    this.nextDrain -= ms;
  }

  // With nobody watching (Tiers.ts): hungry, it takes one bite at once, from its pouch, else from the food it knows of,
  // picked as usual (the rest in its pouch); starving, from further off too (as SEARCH FURTHER would: nobody walks here,
  // so hard times' other choices aren't weighed up). True = it ate.
  coarseBite(): boolean {
    if (!this.hungry) return false;
    const e = this.eater;
    let item = e.bag?.takeFood() ?? null;
    if (!item) {
      const spot = e.findFood() ?? (this.starving ? (e.findFar?.() ?? null) : null);
      if (!spot || !e.harvest(spot)) return false;
      e.picked?.(spot.texture);
      const source = this.data.food.sources[spot.texture];
      item = this.items.get(source.item)!;
      for (let i = 1; i < source.amount; i++) e.bag?.add(source.item);
    }
    if (item.heal) e.life.change(item.heal);
    return true;
  }

  // Call every frame.
  update(): void {
    const now = this.clock.elapsed;
    const e = this.eater;
    this.drainTo(now);
    if (this.paused) return;
    const d = this.doing;
    if (d.kind === 'hunting') {
      // Keeps following it (it may be running) until close enough to eat it.
      const p = d.prey.pos;
      const { reach } = this.data.food;
      if (d.prey.gone) this.doing = { kind: 'nothing' };
      else if (hypot(p.x - e.pos.x, p.y - e.pos.y) <= reach + 1) this.devour(d.prey, d.consume);
      else e.walkTo(p.x + (e.pos.x < p.x ? -reach : reach), p.y);
    } else if (d.kind === 'eating') {
      if (now >= d.at) this.eat(d.item);
    } else if (d.kind === 'working') {
      if (now >= d.at) this.pick(d.spot, d.keep);
    } else if (d.kind === 'goingToFood') {
      if (!e.walking) {
        const work = (this.data.food.sources[d.spot.texture].workMs ?? 0) * (this.eater.quicker?.() ?? 1);
        if (work > 0) this.doing = { kind: 'working', spot: d.spot, at: now + work, keep: d.keep };
        else this.pick(d.spot, d.keep);
      }
    } else if (d.kind === 'goingToStash') {
      // At the stash (or stopped on the way): food out of it, if there's still some; otherwise it looks again.
      if (!e.walking) {
        const item = e.fromStash?.() ?? null;
        this.doing = { kind: 'nothing' };
        if (item) this.startEating(item);
      }
    } else if (d.kind === 'searching') {
      // Spotted some food on the way: go for it. Otherwise keep going until it gets where it was heading.
      const spot = e.findFood();
      if (spot) this.goTo(spot);
      else if (!e.walking) this.doing = { kind: 'nothing' };
    } else if (this.fedByHand) {
      const given = this.hungry ? e.bag?.takeFood() : null;
      if (given) this.startEating(given);
    } else if (!e.asleep && this.hungry && now >= this.waitUntil && (this.autonomous || (this.starving && !e.holdsOff?.()))) {
      // Busy with orders, it doesn't go off for food by itself, unless it's starving: then food comes first (but not before an emptier child).
      this.ordered = false;
      this.findFood();
    }
  }

  // The food spot it's on its way to, or picking, to eat or keep (null = none).
  get foodSpot(): Spot | null {
    const d = this.doing;
    return d.kind === 'goingToFood' || d.kind === 'working' ? d.spot : null;
  }

  // Below `starvingBelow` of a full heart.
  get starving(): boolean {
    const { value, max } = this.eater.life;
    return value < max * this.data.hunger.starvingBelow;
  }

  // An order: eat something now, hungry or not. `item` = this food (already taken out of the bag); otherwise food from
  // the bag, else the nearest food it knows of, else it goes looking. If there's no food anywhere it says so.
  eatNow(item?: ItemDef | null): void {
    this.ordered = true;
    if (item) this.startEating(item);
    else this.findFood();
  }

  // An order: go and pick the food at `spot`, and keep it all in the bag. False if there's no food on it now.
  gather(spot: Spot): boolean {
    if (!this.eater.harvestable?.(spot)) return false;
    this.ordered = true;
    this.goTo(spot, true);
    return true;
  }

  // Stops whatever it's doing (an order came in). Food it was about to eat is eaten straight away, so it isn't lost.
  interrupt(): void {
    const d = this.doing;
    if (d.kind === 'eating') this.eat(d.item);
    else if (d.kind === 'hunting') this.cancelHunt();
    this.doing = { kind: 'nothing' };
  }

  // A command: chase `prey` and eat it. `consume` takes it out of the world. Drops whatever it was doing.
  hunt(prey: Prey, consume: () => void): void {
    this.ordered = true;
    this.doing = { kind: 'hunting', prey, consume };
    this.say('hunt', prey.name);
  }

  // Calls the hunt off (the same command again).
  cancelHunt(): void {
    const d = this.doing;
    if (d.kind !== 'hunting') return;
    this.doing = { kind: 'nothing' };
    this.say('huntCancelled', d.prey.name);
  }

  // Caught it: it's gone, and its heart pixels heal the eater.
  private devour(prey: Prey, consume: () => void): void {
    this.doing = { kind: 'nothing' };
    const gain = prey.life.value;
    consume();
    this.eater.life.change(gain);
    this.say('ateCharacter', prey.name);
  }

  // Hungry: food in the bag first, then the nearest food it knows of (or your stash, if it's nearer: Dealings.ts),
  // then go and look for some.
  private findFood(): void {
    const e = this.eater;
    const inBag = e.bag?.takeFood();
    if (inBag) return this.startEating(inBag);
    const spot = e.findFood();
    const stash = e.stash?.() ?? null;
    const far = (p: { x: number; y: number }) => hypot(p.x - e.pos.x, p.y - e.pos.y);
    if (stash && (!spot || far(stash) <= far(e.standSpot(spot)))) {
      this.say('hungry');
      e.walkTo(stash.x, stash.y);
      this.doing = { kind: 'goingToStash' };
      return;
    }
    if (spot) {
      this.say('hungry');
      return this.goTo(spot);
    }
    const unseen = e.explore();
    if (unseen !== null) {
      this.say('searching');
      e.walkTo(unseen, e.pos.y);
      this.doing = { kind: 'searching' };
      return;
    }
    this.say('noFood');
    this.waitUntil = this.clock.elapsed + this.data.food.retryMs;
  }

  // Walks to where it can pick the food.
  private goTo(spot: Spot, keep = false): void {
    const at = this.eater.standSpot(spot);
    this.eater.walkTo(at.x, at.y);
    this.doing = { kind: 'goingToFood', spot, keep };
  }

  // At the food: picks it, keeps the rest in the bag (if there's room), and eats one in a moment.
  // `keep` (told to pick it): it all goes in the bag; only if the bag is full does it eat one there and then.
  private pick(spot: Spot, keep = false): void {
    const source = this.data.food.sources[spot.texture];
    const item = this.items.get(source.item)!;
    if (!this.eater.harvest(spot)) {
      this.doing = { kind: 'nothing' }; // someone got there first: look again next frame
      if (keep) this.eater.pickFailed?.();
      return;
    }
    this.eater.picked?.(spot.texture);
    this.sayLine(source.picked ?? this.data.thoughts.picked);
    if (keep) {
      let kept = 0;
      for (let i = 0; i < source.amount; i++) if (this.eater.bag?.add(source.item)) kept++;
      if (kept === 0) this.startEating(item);
      else this.doing = { kind: 'nothing' };
      return;
    }
    for (let i = 1; i < source.amount; i++) this.eater.bag?.add(source.item); // a full bag just leaves the rest
    this.startEating(item);
  }

  // Eats in a moment (a short pause, so one bite at a time).
  private startEating(item: ItemDef): void {
    this.doing = { kind: 'eating', at: this.clock.elapsed + this.data.food.eatDelayMs, item };
  }

  private eat(item: ItemDef): void {
    this.doing = { kind: 'nothing' };
    if (item.heal) this.eater.life.change(item.heal);
    this.say('ate');
    this.eater.ate?.(item);
  }

  // Time has passed: it loses `drain` of a full heart (or, with drainOf "left", of the heart pixels it has). Heart
  // pixels are whole, so fractions add up until they make a whole pixel: a small heart (9 pixels) and a big one (72)
  // empty just as fast. Never below 0.
  private drain(): void {
    const life = this.eater.life;
    if (life.value <= 0) return;
    const of = this.data.hunger.drainOf === 'left' ? life.value : life.max;
    this.owed += of * this.data.hunger.drain * (this.eater.burns?.() ?? 1);
    const whole = Math.floor(this.owed);
    if (whole <= 0) return;
    this.owed -= whole;
    const line = life.max * this.data.hunger.starvingBelow;
    const was = life.value < line;
    life.changeBody(-whole); // armour doesn't stop hunger
    if (life.value < line) {
      if (!was) this.eater.starving?.(); // (it just crossed the line: where starving to death begins)
      this.say('starving');
    }
  }

  // `name` fills in {name} in the line (who it's hunting or ate).
  private say(thought: Thought, name = ''): void {
    this.sayLine((this.data.thoughts[thought] ?? []).map((l) => l.replace('{name}', name)));
  }

  private sayLine(lines: string[]): void {
    if (lines?.length) this.eater.say(pick(lines));
  }
}

// A random line of thought `thought` (e.g. what prey says when hunted), or null if there are none.
export function thoughtLine(data: SurvivalData, thought: Thought): string | null {
  const lines = data.thoughts[thought];
  return lines?.length ? pick(lines) : null;
}

// Stops the game with a clear message if survival.json names food that isn't in items.json.
export function checkSurvival(data: SurvivalData, items: Map<string, ItemDef>): void {
  for (const [texture, source] of Object.entries(data.food.sources)) {
    const item = items.get(source.item);
    if (!item) throw new Error(`survival.json: food source "${texture}" gives "${source.item}", which isn't in items.json`);
    if (!item.food) throw new Error(`survival.json: food source "${texture}" gives "${source.item}", which isn't "food": true in items.json`);
  }
}
