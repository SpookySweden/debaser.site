import { hypot } from './steady';
import type { ItemDef } from '../shapes';
import type { Activity } from '../shapes';
import type { Npc } from '../world/Npc';
import type { Goal, HardKind, Option } from './Brain';
import { curve, hardScore } from './brainMath';
import type { DayClock } from './DayClock';
import type { Spot } from './Needs';
import { YOU } from './Memories';
import { can, isBaby } from './ages';
import { approval, type Act, type Values } from './Values';
import { worldRandom } from './worldRandom';

// The choices a character has in hard times (hardtimes.json choices).
export const HARD_KINDS: readonly HardKind[] = ['search', 'move', 'trade', 'plead', 'steal', 'band', 'ration'];

interface Choice {
  label: string;
  weight: number;
}

// Shape of /public/data/hardtimes.json.
export interface HardTimesData {
  enabled: boolean;
  below: number;
  desperation: [number, number][];
  guilt: number;
  eatWhenNoFood: number;
  hopeFrom: number;
  hopeMs: number;
  giveUpMs: number;
  checkMs: number;
  choices: {
    search: Choice & { radius: number; distance: [number, number][] };
    move: Choice & { candidates: number; minSpare: number; better: number; attachment: { partner: number; friend: number; most: number; radius: number; friendFrom: number } };
    trade: Choice & { radius: number; againAfterMs: number; agree: { base: number; perImpression: number; perLike: number } };
    plead: Choice & { radius: number; againAfterMs: number; askYou: boolean; agree: { base: number; perImpression: number; perMember: number; paidBack: number } };
    steal: Choice & { act: string; radius: number; stash: boolean; awake: number; perWatcher: number; caught: number };
    band: Choice & { radius: number; likeFrom: number; most: number; near: number; shareEveryMs: number; breakAfterMs: number; mate: number; inBand: { guilt: number; chance: number } };
    ration: Choice;
  };
  activity: Record<HardKind, Activity>;
  text: Record<'moved' | 'banded' | 'joined' | 'leftBand' | 'stole' | 'stoleStash' | 'seenBy' | 'unseen' | 'traded' | 'pleaded' | 'pleadRefused' | 'broke' | 'brokeSeed', string>;
  lines: Record<HardKind, string[]> & { sayChance: number };
}

// What hard times need from the rest of the game (HudScene makes it).
export interface HardTimesHooks {
  others(): readonly Npc[];
  area(npc: Npc): { left: number; right: number; top: number; bottom: number }; // the ground of the settlement it lives in
  hateAt: number;
  items: Map<string, ItemDef>;
  // Food: is there any near its home it could get to first, or in your stash it may eat (Crowding.foodInReach)? The
  // nearest food within `radius` px sideways of `from` that nobody nearer is going for; picking it (Needs.gather).
  inReach(npc: Npc): boolean;
  foodNear(npc: Npc, radius: number): Spot | null;
  hasFood(spot: Spot): boolean;
  gather(npc: Npc, spot: Spot): boolean;
  eating(npc: Npc): boolean; // getting food or eating (Needs.busy)
  hungry(npc: Npc): boolean;
  // The food that grows back a day within reach of x, shared with those living there, against what one eats a day
  // (Crowding.foodToSpare / count.need).
  spareAt(npc: Npc, x: number): number;
  values(npc: Npc): Values;
  act(id: string): Act | null; // acts.json (null = acts off)
  watchers(act: string, at: { x: number; y: number }, skip: readonly Npc[]): Npc[];
  sees(act: string, pos: { x: number; y: number }, at: { x: number; y: number }): boolean; // (your character, for thefts)
  playerName: string;
  giftLikes(id: string): number;
  family(a: Npc, b: Npc): boolean;
  young(npc: Npc): Npc[];
  // A child's hunger (the carer's): how far it is the carer's own, 0-1; and whether there is food for the child in the usual reach.
  care(npc: Npc, child: Npc): number;
  childInReach(npc: Npc, child: Npc): boolean;
  weighsChild(giver: Npc): number; // how much likelier one asked for a child says yes, by what a life is to them
  // ...asking somebody for food out of the store they keep (Farming.canGive, canSpare, handOut).
  sharper(npc: Npc, child: Npc): boolean; // is that child's hunger, as far as it is its own, sharper than what it has itself?
  kept(npc: Npc, other?: Npc): boolean; // is the food on it wanted for a child of its own (not `other`)
  canGive(keeper: Npc, asker: Npc): boolean;
  canSpare(keeper: Npc, asker: Npc): number;
  handOut(keeper: Npc, asker: Npc): ItemDef | null;
  // Its own food, kept from it by its ration (Farming.rationed, breakRation).
  rationed(npc: Npc, child?: Npc): { x: number; y: number; seed: boolean; short: number; ready: number; keeps: number; mates: Npc[] } | null;
  breakRation(npc: Npc, child?: Npc, sooner?: boolean): void;
  countedIn(npc: Npc): string[]; // the dead it still counts as its own (Mourning.ts), by name
  // Your stash and your main character.
  // (`npc` = whose eyes: in a village, the nearest store that isn't its own, and `of`, the keeper it would be robbing.)
  stash(npc: Npc): { x: number; y: number; food: number; of?: Npc } | null;
  stashReach: number;
  mayUseStash(npc: Npc): boolean;
  stealFromStash(npc: Npc): ItemDef | null;
  you(): { x: number; y: number; hasFood: boolean; asleep: boolean } | null;
  wouldYouGive(npc: Npc): number; // how likely your character gives it food (Dealings: 1 yes, 0 no, else asking you)
  askYou(npc: Npc): void; // it asks your character for food (Social.askPlayer: your character asks you)
  // What happens between them (Social.ts): memories, the Social log, acts judged by onlookers.
  // asks for food, agreed with that chance (Social.askFor); `fetch` takes it out of the giver's store; `child` = who it is for
  plead(asker: Npc, giver: Npc, chance: number, fetch?: () => ItemDef | null, child?: Npc): boolean;
  traded(asker: Npc, giver: Npc, thing: ItemDef, food: ItemDef, child?: Npc): void;
  refusedTrade(asker: Npc, giver: Npc, thing: ItemDef, child?: Npc): void;
  stole(thief: Npc, victim: Npc | null, item: ItemDef, at: { x: number; y: number }, why?: { child?: Npc; own?: string }): Npc[];
  gave(giver: Npc, to: Npc, item: ItemDef): void;
  bandMates(a: Npc, b: Npc, by: number): void;
  random(): number; // the minds' seeded random numbers
  say(npc: Npc, text: string): void;
  note(text: string, who: string[]): void;
}

const REACH = 12; // px: close enough to talk to them, take from them, be home

// Hard times (MINDS.md step 5, desperation): what a character does when it can't get food the usual way. Every choice
// is weighed up by the brain with everything else it could do (Brain.options asks `options`), as (how much it meets
// the need x the chance it works) - guilt x (1 - desperation) (brainMath.hardScore): SEARCH FURTHER for food beyond
// its home, MOVE HOUSE to where there's food to spare, TRADE a thing it carries for food, NEGOTIATE (ask someone with
// food, its band behind it), STEAL FOOD (from a pouch, or your stash), BAND TOGETHER with others in hard times (they
// live together, share what they find, stand by each other, negotiate and steal more boldly). Nothing is scripted: who
// does what comes from its values, who it likes, where the food is and how hungry it is. Leaving the stage to find
// food (Crowding.starvingLeave) is the last resort: only once it has no hope here (`hope`). The bands are kept on the
// characters (Npc.band: the id of the one who started it), so they're saved with them.
export class HardTimes {
  readonly stats = {
    chosen: {} as Record<HardKind, number>,
    done: {} as Record<HardKind, number>,
    failed: {} as Record<HardKind, number>,
    moved: 0,
    traded: 0,
    tradeRefused: 0,
    pleaded: 0,
    pleadRefused: 0,
    askedYou: 0,
    stolen: 0,
    stolenStash: 0,
    seen: 0,
    unseen: 0,
    bands: 0,
    joined: 0,
    leftBand: 0,
    shared: 0,
  };
  private since = new Map<Npc, number>(); // when each one fell into hard times (world time)
  private best = new Map<Npc, number>(); // its best hard-times choice's score, last time it thought
  private active = new Map<Npc, number>(); // when it was last doing one of them
  private fed = new Map<Npc, number>(); // a band member out of hard times: since when
  private gathered = new Map<Npc, Spot>(); // SEARCH FURTHER: the food it set off for
  private asked = new Map<Npc, Map<string, number>>(); // whom it last traded with or asked for food, and when (by id)
  private need = new Map<Npc, { at: number; yes: boolean }>(); // inNeed, as worked out at that moment (world time)
  private theirs = new Map<Npc, { at: number; of: { child: Npc; want: number } | null }>(); // ...and forChild
  private nextShare: number;
  private nextCheck = 0;

  constructor(
    readonly data: HardTimesData,
    private clock: DayClock,
    private hooks: HardTimesHooks,
  ) {
    for (const k of HARD_KINDS) this.stats.chosen[k] = this.stats.done[k] = this.stats.failed[k] = 0;
    this.nextShare = clock.elapsed + data.choices.band.shareEveryMs;
  }

  get kinds(): readonly string[] {
    return HARD_KINDS;
  }

  label(kind: string): string | undefined {
    return (this.data.choices as Record<string, Choice>)[kind]?.label;
  }

  activity(kind: string): Activity {
    return this.data.activity[kind as HardKind] ?? 'search';
  }

  // Is it in hard times now: not yours or on a quest, its heart under `below`, no food in its pouch, none near home
  // it could get to first and none in your stash it may eat?
  inNeed(npc: Npc): boolean {
    if (!this.data.enabled || npc.yours || npc.quest || npc.data.beast || !can(npc, 'choose')) return false;
    if (npc.life.value >= npc.life.max * this.data.below || npc.pouch?.hasFood) return false;
    // (Whether there's food in reach is worked out once a moment: the brain asks more than once as it thinks.)
    const now = this.clock.elapsed;
    const known = this.need.get(npc);
    if (known && known.at === now) return known.yes;
    const yes = !this.hooks.inReach(npc);
    this.need.set(npc, { at: now, yes });
    return yes;
  }

  // How desperate it is, 0-1 (the desperation curve, by its heart); 0 = not in hard times.
  desperation(npc: Npc): number {
    if (!this.inNeed(npc)) return 0;
    return curve(this.data.desperation, npc.life.value / Math.max(1, npc.life.max));
  }

  // A CHILD'S HUNGER IS ITS CARER'S. The young one it raises whose want it feels most: the desperation that child's heart would be its own,
  // as far as the child is one with it (care: how close they are, and who it is). Nothing while either has food on them, or there is food
  // for the child the usual way. Null = none.
  forChild(npc: Npc): { child: Npc; want: number } | null {
    if (!this.data.enabled || npc.yours || npc.quest || npc.data.beast || !can(npc, 'care')) return null;
    const now = this.clock.elapsed;
    const known = this.theirs.get(npc);
    if (known && known.at === now) return known.of;
    let of: { child: Npc; want: number } | null = null;
    for (const child of this.hooks.young(npc)) {
      const want = this.wantFor(npc, child);
      if (want > (of?.want ?? 0)) of = { child, want };
    }
    this.theirs.set(npc, { at: now, of });
    return of;
  }

  // ...and how much of one child's want it feels, 0-1.
  wantFor(npc: Npc, child: Npc): number {
    if (npc.pouch?.hasFood || child.pouch?.hasFood) return 0;
    const want = curve(this.data.desperation, child.life.value / Math.max(1, child.life.max)) * this.hooks.care(npc, child);
    return want > 0 && !this.hooks.childInReach(npc, child) ? want : 0;
  }

  // What it goes by: its own desperation, or that of a child it raises, whichever is more (`child` = whose it is).
  felt(npc: Npc): { des: number; child: Npc | null } {
    const own = this.desperation(npc);
    const of = this.forChild(npc);
    return of && of.want > own ? { des: of.want, child: of.child } : { des: own, child: null };
  }

  // What plain EAT is worth now (the brain multiplies its score by this): in hard times, little, since there's no food
  // it can get the usual way (eatWhenNoFood); otherwise as usual.
  eatFactor(npc: Npc): number {
    return this.inNeed(npc) ? this.data.eatWhenNoFood : 1;
  }

  // Has it still some hope here (Crowding.starvingLeave asks before it sets off to find food)? It's trying one of
  // its choices, or its best one is worth trying (hopeFrom), and it hasn't been in hard times for hopeMs.
  hope(npc: Npc): boolean {
    if (!this.data.enabled) return false;
    const now = this.clock.elapsed;
    const since = this.since.get(npc);
    if (since !== undefined && now - since >= this.data.hopeMs) return false;
    return (this.active.get(npc) ?? -Infinity) >= now - 60_000 || (this.best.get(npc) ?? 0) >= this.data.hopeFrom;
  }

  // Who's in its band (it too), the one who started it first (empty = it isn't in one).
  bandOf(npc: Npc): Npc[] {
    if (!npc.band) return [];
    return this.hooks.others().filter((o) => o.band === npc.band).sort((a, b) => (a.id === npc.band ? -1 : b.id === npc.band ? 1 : 0));
  }

  // Every band now: its members, the one who started it first.
  get bands(): Npc[][] {
    const ids = [...new Set(this.hooks.others().map((o) => o.band).filter((b): b is string => !!b))];
    return ids.map((id) => this.hooks.others().filter((o) => o.band === id).sort((a, b) => (a.id === id ? -1 : b.id === id ? 1 : 0)));
  }

  // How long it has been in hard times (ms; 0 = it isn't).
  sinceOf(npc: Npc): number {
    const s = this.since.get(npc);
    return s === undefined ? 0 : this.clock.elapsed - s;
  }

  // It has gone: what was kept about it goes too, and its band carries on without it (another starts it, if it did).
  forget(npc: Npc): void {
    this.since.delete(npc);
    this.best.delete(npc);
    this.active.delete(npc);
    this.fed.delete(npc);
    this.gathered.delete(npc);
    this.asked.delete(npc);
    this.need.delete(npc);
    this.theirs.delete(npc);
    const id = npc.band;
    npc.band = null;
    if (!id) return;
    const rest = this.hooks.others().filter((o) => o !== npc && o.band === id);
    if (rest.length <= 1) for (const o of rest) o.band = null;
    else if (id === npc.id) for (const o of rest) o.band = rest[0].id;
  }

  // Call every step: bands share their food, and those whose hard times are over drift off.
  update(): void {
    if (!this.data.enabled) return;
    const now = this.clock.elapsed;
    if (now < this.nextCheck) return;
    this.nextCheck = now + this.data.checkMs;
    for (const npc of this.hooks.others()) {
      const own = this.inNeed(npc);
      if (own && !this.since.has(npc)) this.since.set(npc, now);
      if (!own) this.since.delete(npc); // (how long it has had no hope here is its own hunger's: it leaves for that)
      if (own || this.forChild(npc)) this.fed.delete(npc);
      else {
        this.best.delete(npc);
        if (npc.band && !this.fed.has(npc)) this.fed.set(npc, now);
      }
    }
    const b = this.data.choices.band;
    // Out of hard times for a while: it leaves its band (its home stays where it is).
    for (const [npc, at] of [...this.fed]) {
      if (!npc.band) {
        this.fed.delete(npc);
        continue;
      }
      if (now - at < b.breakAfterMs) continue;
      const first = this.bandOf(npc)[0];
      this.fed.delete(npc);
      this.stats.leftBand++;
      this.note(this.data.text.leftBand, { name: npc.data.name, other: first?.data.name ?? '' }, [npc.data.name]);
      this.forget(npc);
    }
    if (now < this.nextShare) return;
    this.nextShare = now + b.shareEveryMs;
    // (Done with what was worked out about each one this moment: nothing about a gone one lingers.)
    this.need.clear();
    this.theirs.clear();
    // A band shares what it finds: one with food to spare gives one to the hungriest band-mate in hard times.
    for (const band of this.bands) {
      const hungry = band.filter((n) => this.felt(n).des > 0 && !n.asleep).sort((x, y) => this.felt(y).des - this.felt(x).des || x.life.value / x.life.max - y.life.value / y.life.max)[0];
      const giver = hungry && band.find((n) => n !== hungry && n.pouch?.hasFood && !this.hooks.hungry(n) && !n.asleep && !this.hooks.kept(n, hungry));
      const item = giver?.pouch?.takeFood();
      if (!giver || !item) continue;
      hungry.pouch?.add(item.id);
      this.hooks.gave(giver, hungry, item);
      this.stats.shared++;
    }
  }

  // ---------- the brain asks ----------

  // Every hard-times choice it has now, scored (none when it isn't in hard times).
  options(npc: Npc, now: number): Option[] {
    const { des, child } = this.felt(npc);
    if (des <= 0) {
      this.best.delete(npc);
      return [];
    }
    if (this.inNeed(npc) && !this.since.has(npc)) this.since.set(npc, now);
    const c = this.data.choices;
    const h = this.hooks;
    const me = npc;
    const dist = (p: { x: number; y: number }) => hypot(p.x - me.x, p.y - me.y);
    const pct = (n: number) => `${Math.round(n * 100)}%`;
    const hard = `DESPERATE ${pct(des)}${child ? ` FOR ${child.data.name}` : ''}`;
    const others = h.others().filter((o) => o !== npc && !o.data.beast);
    const band = this.bandOf(npc);
    const inBand = band.length > 1;
    const out: Option[] = [];

    // SEARCH FURTHER: the nearest food beyond its usual reach.
    // (What a child can't do yet, it doesn't weigh up: ages.ts.)
    const spot = can(npc, 'roam') ? h.foodNear(npc, c.search.radius) : null;
    if (spot) {
      const d = dist(spot);
      out.push({ kind: 'search', score: hardScore(c.search.weight, [des, curve(c.search.distance, d)], 0, des), spot, why: `${hard}, FOOD ${Math.round(d)} PX AWAY` });
    }

    // MOVE HOUSE: the best place in the stage to live now, if it's clearly better than home.
    const place = can(npc, 'roam') ? this.betterHome(npc, band) : null;
    if (place) {
      const attach = this.attachment(npc);
      out.push({
        kind: 'move',
        score: hardScore(c.move.weight, [des, Math.min(1, place.spare / (2 * c.move.minSpare)), 1 - attach], 0, des),
        place: place.at,
        why: `${hard}, FOOD TO SPARE ${place.spare.toFixed(1)} THERE (${place.here.toFixed(1)} HERE)`,
      });
    }

    // Those with food to spare who'd deal with it (awake, near enough, not someone who can't stand it), and whether it
    // traded with or asked them lately.
    const withFood = others.filter((o) => can(o, 'answer') && !o.asleep && o.pouch?.hasFood && !h.hungry(o) && !h.kept(o, npc) && o.impressionOf(npc) > h.hateAt && !band.includes(o));
    const lately = (id: string, within: number) => (this.asked.get(npc)?.get(id) ?? -Infinity) > now - within;

    // TRADE FOR FOOD: a thing it carries (that isn't food) for one food.
    const thing = npc.things.map((id) => h.items.get(id)).find((it): it is ItemDef => !!it && !it.food && it.gift !== false);
    if (thing) {
      const a = c.trade.agree;
      let best: Option | null = null;
      for (const o of withFood) {
        const d = dist(o);
        if (d > c.trade.radius || lately(o.id, c.trade.againAfterMs)) continue;
        const chance = clamp01(a.base + a.perImpression * o.impressionOf(npc) + a.perLike * h.giftLikes(thing.id) + (child ? h.weighsChild(o) : 0));
        const s = hardScore(c.trade.weight, [des, chance, 1 - d / c.trade.radius / 2], 0, des);
        if (!best || s > best.score) best = { kind: 'trade', score: s, target: o, thing: thing.id, why: `${hard}, ${o.data.name} MIGHT TAKE MY ${thing.name.toUpperCase()} (${pct(chance)})` };
      }
      if (best) out.push(best);
    }

    // NEGOTIATE: asks someone with food (or your character), its band behind it.
    {
      const a = c.plead.agree;
      // (Its dead stand behind it too, as it sees it; the one it asks sees who's there.)
      const dead = h.countedIn(npc);
      let best: Option | null = null;
      // (For a child, whoever keeps a store may be asked too, with nothing in their hands.)
      const keepers = child ? others.filter((o) => !withFood.includes(o) && can(o, 'answer') && !o.asleep && o.impressionOf(npc) > h.hateAt && !band.includes(o) && h.canGive(o, npc)) : [];
      for (const o of [...withFood, ...keepers]) {
        const d = dist(o);
        if (d > c.plead.radius || lately(o.id, c.plead.againAfterMs)) continue;
        const chance = this.wouldShare(npc, o, child, Math.max(0, band.length - 1) + dead.length);
        const s = hardScore(c.plead.weight, [des, chance, 1 - d / c.plead.radius / 2], 0, des);
        if (chance > 0 && (!best || s > best.score)) best = { kind: 'plead', score: s, target: o, why: `${hard}, ${o.data.name} MIGHT SHARE (${pct(chance)})${dead.length ? `, COUNTING ${names(dead)}` : ''}` };
      }
      const you = c.plead.askYou ? h.you() : null;
      if (you && you.hasFood && !you.asleep && dist(you) <= c.plead.radius && !lately(YOU, c.plead.againAfterMs)) {
        const chance = h.wouldYouGive(npc);
        const s = hardScore(c.plead.weight, [des, chance, 1 - dist(you) / c.plead.radius / 2], 0, des);
        if (chance > 0 && (!best || s > best.score)) best = { kind: 'plead', score: s, target: YOU, why: `${hard}, YOU MIGHT SHARE (${pct(chance)})` };
      }
      if (best) out.push(best);
    }

    // STEAL FOOD: from a pouch, or your stash; guilt by its own values (less in a band, the more desperate the less).
    const act = h.act(c.steal.act);
    if (act && can(npc, 'steal')) {
      // (Your character, awake and close enough, would see it too.)
      const you = h.you();
      const youSee = (at: { x: number; y: number }) => (you && !you.asleep && h.sees(c.steal.act, you, at) ? 1 : 0);
      const guilt = Math.max(0, -approval(act, h.values(npc))) * this.data.guilt * (inBand ? c.band.inBand.guilt : 1);
      const nerve = inBand ? c.band.inBand.chance : 0;
      let best: Option | null = null;
      for (const o of others) {
        // (Nor out of the hand of a child of their own who is the hungrier of the two.)
        if (isBaby(o) || !o.pouch?.hasFood || band.includes(o) || (h.young(npc).includes(o) && h.sharper(npc, o))) continue;
        const d = dist(o);
        if (d > c.steal.radius) continue;
        const seen = h.watchers(c.steal.act, o, [npc, o]).length + youSee(o);
        const chance = clamp01((o.asleep ? 1 : c.steal.awake) - c.steal.perWatcher * seen + nerve);
        const s = hardScore(c.steal.weight, [des, chance, 1 - d / c.steal.radius / 2], guilt, des);
        if (!best || s > best.score) best = { kind: 'steal', score: s, target: o, why: `${hard}, ${o.data.name} HAS FOOD${o.asleep ? ' AND IS ASLEEP' : ''}${seen ? ` (${seen} WATCHING)` : ''}, GUILT ${guilt.toFixed(2)}` };
      }
      const stash = c.steal.stash ? h.stash(npc) : null;
      if (stash && stash.food > 0 && !h.mayUseStash(npc) && dist(stash) <= h.stashReach) {
        const seen = h.watchers(c.steal.act, stash, [npc]).length + youSee(stash);
        const chance = clamp01(1 - c.steal.perWatcher * seen + nerve);
        const s = hardScore(c.steal.weight, [des, chance, 1 - dist(stash) / h.stashReach / 2], guilt, des);
        if (!best || s > best.score) best = { kind: 'steal', score: s, stash: true, why: `${hard}, ${stash.of ? `${stash.of.data.name}'S STORE` : 'YOUR STASH'} HAS FOOD${seen ? ` (${seen} WATCHING)` : ''}, GUILT ${guilt.toFixed(2)}` };
      }
      // BREAK ITS OWN RATION comes to mind first: its own food, against what it promised itself about the lean months. It robs only if
      // that still looks the better.
      const mine = this.ration(npc, des, hard, child);
      if (mine) {
        if (mine.score > 0 && (!best || mine.score >= best.score)) {
          if (best && best.score > 0) [mine.sooner, mine.why] = [true, `${mine.why}, SOONER THAN TAKE`];
          out.push(mine);
          best = null;
        } else if (best && best.score > 0) {
          best.own = guilt <= 0 ? 'TAKING DOES NOT TROUBLE THEM' : mine.seen ? 'THE OTHERS WOULD SEE THEM AT IT' : mine.cost > guilt ? 'THEIR OWN HAS TO LAST' : 'ANOTHER\'S WAS NEARER TO HAND';
          best.why += `, SOONER THAN OPEN MY OWN: ${best.own}`;
        }
      }
      if (best && best.score > 0) out.push(best);
    } else {
      const mine = this.ration(npc, des, hard, child);
      if (mine && mine.score > 0) out.push(mine);
    }

    // BAND TOGETHER: others in hard times close by whom it likes (or family), or a band one of them is in.
    if (!npc.band && can(npc, 'band')) {
      let best: { o: Npc; n: number } | null = null;
      for (const o of others) {
        if (!can(o, 'band') || o.asleep || dist(o) > c.band.radius) continue;
        if (!(npc.impressionOf(o) >= c.band.likeFrom || h.family(npc, o)) || o.impressionOf(npc) <= h.hateAt) continue;
        const theirs = this.bandOf(o);
        if (theirs.length >= c.band.most || (!o.band && !this.inNeed(o))) continue;
        const n = Math.max(2, theirs.length + 1);
        if (!best || n > best.n) best = { o, n };
      }
      if (best) out.push({ kind: 'band', score: hardScore(c.band.weight, [des, Math.min(1, best.n / 3)], 0, des), target: best.o, why: `${hard}, ${best.o.data.name}${best.o.band ? "'S BAND" : ''} (${best.n} TOGETHER)` });
    }

    if (child) for (const o of out) o.for = child;
    const top = out.reduce((m, o) => Math.max(m, o.score), 0);
    this.best.set(npc, top);
    return out;
  }

  // A RATION IS A PROMISE TO ONESELF. What opening its own store is worth: it is sure to get food, and it costs what the promise is to it
  // (how short the store would fall, times how far it was ready to go hungry, or, at a shared table, how far it holds to what was said),
  // the less the more desperate it is, as guilt is. The others at the table who would see it count against it as those who see a theft do.
  private ration(npc: Npc, des: number, hard: string, child: Npc | null): (Option & { seen: number; cost: number }) | null {
    const h = this.hooks;
    const mine = h.rationed(npc, child ?? undefined);
    if (!mine) return null;
    const c = this.data.choices;
    const cost = mine.short * (mine.mates.length ? Math.max(mine.ready, mine.keeps) : mine.ready);
    const seen = mine.mates.length ? h.watchers(c.steal.act, mine, [npc]).filter((n) => mine.mates.includes(n)).length : 0;
    const d = Math.min(c.steal.radius, hypot(mine.x - npc.x, mine.y - npc.y));
    const s = hardScore(c.steal.weight, [des, clamp01(1 - c.steal.perWatcher * seen), 1 - d / c.steal.radius / 2], cost, des);
    return { kind: 'ration', score: s, seen, cost, why: `${hard}, ${mine.seed ? 'MY OWN STORE HAS ONLY THE SEED' : 'MY OWN STORE IS ON RATIONS'}${seen ? ` (${seen} AT THE TABLE WOULD SEE)` : ''}, THE PROMISE ${cost.toFixed(2)}` };
  }

  // The chance `giver` shares with `asker`, as far as the asker can tell: what it thinks of them, who stands behind them, what was paid
  // back; for a child, what a life is to the giver; and out of their store, how far it will see their own table through.
  private wouldShare(asker: Npc, giver: Npc, child: Npc | null, behind: number): number {
    const a = this.data.choices.plead.agree;
    const paid = giver.memories.has(asker, ['repaidMe']) ? a.paidBack : 0;
    const chance = clamp01(a.base + a.perImpression * giver.impressionOf(asker) + a.perMember * behind + paid + (child ? this.hooks.weighsChild(giver) : 0));
    return child && this.fromStore(giver) ? chance * this.hooks.canSpare(giver, asker) : chance;
  }

  // Would what `o` gave come out of its store? (With food in its hands and not hungry, it gives that.)
  private fromStore(o: Npc): boolean {
    return !o.pouch?.hasFood || this.hooks.hungry(o) || this.hooks.kept(o);
  }

  // Is its hard-times choice done (or has it failed)? null = carry on. `o` = the option it was chosen with (null after
  // a world was loaded: it starts again), `since` = how long ago it started, `reached` = when it got there.
  ended(npc: Npc, g: Goal, o: Option | null, since: number, reached: number | null): { reason: string; failed?: boolean } | null {
    const kind = g.kind as HardKind;
    if (reached !== null) return { reason: 'DONE' };
    if (!o) return { reason: 'START AGAIN' };
    if (this.felt(npc).des <= 0 && kind !== 'band' && kind !== 'move') {
      if (kind === 'search' && this.gathered.has(npc)) {
        this.stats.done.search++;
        this.gathered.delete(npc);
        return { reason: 'FOUND FOOD' };
      }
      return { reason: 'HARD TIMES ARE OVER' };
    }
    const target = typeof o.target === 'object' ? o.target : null;
    if (o.target && o.target !== YOU && (!target || !this.hooks.others().includes(target))) return { reason: 'GONE', failed: true };
    if (kind === 'search' && o.spot && !this.hooks.hasFood(o.spot) && !this.hooks.eating(npc)) return { reason: 'SOMEONE GOT THERE FIRST', failed: true };
    if (kind === 'steal' && !o.stash && target && !target.pouch?.hasFood) return { reason: 'NOTHING TO TAKE', failed: true };
    if (kind === 'steal' && o.stash && !(this.hooks.stash(npc)?.food ?? 0)) return { reason: 'NOTHING TO TAKE', failed: true };
    return since > this.data.giveUpMs ? { reason: "COULDN'T DO IT", failed: true } : null;
  }

  // Carries its choice out (the brain calls it every step while it's the one it chose): walks where it has to, and
  // does it when it gets there. True = done (or it can't be done: `ended` says so next).
  run(npc: Npc, g: Goal, o: Option | null, now: number): boolean {
    if (!o) return false;
    this.active.set(npc, now);
    const kind = g.kind as HardKind;
    const h = this.hooks;
    if (kind === 'ration') {
      const seed = h.rationed(npc, o.for)?.seed;
      h.breakRation(npc, o.for, o.sooner);
      this.line(npc, 'ration');
      this.note(seed ? this.data.text.brokeSeed : this.data.text.broke, { name: npc.data.name }, [npc.data.name]);
      this.stats.done.ration++;
      return true;
    }
    const target = typeof o.target === 'object' ? o.target : null;
    const you = o.target === YOU ? h.you() : null;
    const at = o.place ?? o.spot ?? (o.stash ? h.stash(npc) : null) ?? target ?? you;
    if (!at) return false;
    if (kind === 'search') {
      // Picking it is Needs' job (it walks there, picks it into its pouch, then eats it).
      if (o.spot && this.gathered.get(npc) !== o.spot && h.hasFood(o.spot) && h.gather(npc, o.spot)) {
        this.gathered.set(npc, o.spot);
        this.line(npc, 'search');
      }
      return false;
    }
    const d = hypot(at.x - npc.x, at.y - npc.y);
    if (d > REACH) {
      const goal = npc.goal;
      if (!npc.walking || !goal || hypot(goal.x - at.x, goal.y - at.y) > REACH / 2) npc.walkTo(at.x, at.y);
      return false;
    }
    if (npc.walking) npc.stop();
    if (kind === 'trade' || kind === 'plead') {
      const asked = this.asked.get(npc) ?? new Map<string, number>();
      for (const [id, t] of asked) if (t < now - Math.max(this.data.choices.trade.againAfterMs, this.data.choices.plead.againAfterMs)) asked.delete(id);
      this.asked.set(npc, asked.set(target?.id ?? YOU, now));
    }
    switch (kind) {
      case 'move':
        this.moveHouse(npc, o.place!);
        break;
      case 'trade':
        if (target) this.trade(npc, target, o.thing ?? '', o.for);
        break;
      case 'plead':
        this.plead(npc, target, o.for);
        break;
      case 'steal':
        this.steal(npc, target, !!o.stash, { child: o.for, own: o.own });
        break;
      case 'band':
        if (target) this.join(npc, target);
        break;
    }
    this.stats.done[kind]++;
    return true;
  }

  // The brain chose one (for the counts).
  chose(kind: string): void {
    if (HARD_KINDS.includes(kind as HardKind)) this.stats.chosen[kind as HardKind]++;
  }

  // It gave up on one (for the counts).
  failed(kind: string): void {
    if (HARD_KINDS.includes(kind as HardKind)) this.stats.failed[kind as HardKind]++;
  }

  // ---------- doing them ----------

  private moveHouse(npc: Npc, at: { x: number; y: number }): void {
    const movers = [npc, ...this.hooks.young(npc)];
    // One who started a band brings its band along (they live together).
    if (npc.band === npc.id) movers.push(...this.bandOf(npc).filter((o) => o !== npc));
    for (const m of movers) this.settle(m, at, m === npc ? 0 : this.data.choices.band.near);
    this.stats.moved++;
    this.line(npc, 'move');
    this.note(this.data.text.moved, { name: npc.data.name }, [npc.data.name]);
  }

  // Its home is now at (or near) `at`.
  private settle(npc: Npc, at: { x: number; y: number }, spread: number): void {
    const { left, right, top, bottom } = this.hooks.area(npc);
    const r = spread ? (this.hooks.random() - 0.5) * 2 * spread : 0;
    npc.data.x = Math.round(Math.min(right, Math.max(left, at.x + r)));
    npc.data.y = Math.round(Math.min(bottom, Math.max(top, at.y + r * 0.4)));
  }

  private trade(npc: Npc, other: Npc, id: string, child?: Npc): void {
    const h = this.hooks;
    const thing = h.items.get(id);
    if (!thing || !npc.things.includes(id) || !other.pouch?.hasFood || h.kept(other, npc)) return;
    this.line(npc, 'trade', other.data.name, thing.name.toLowerCase());
    const a = this.data.choices.trade.agree;
    const chance = clamp01(a.base + a.perImpression * other.impressionOf(npc) + a.perLike * h.giftLikes(id) + (child ? h.weighsChild(other) : 0));
    if (worldRandom() >= chance) {
      h.refusedTrade(npc, other, thing, child);
      this.stats.tradeRefused++;
      return;
    }
    const food = other.pouch.takeFood()!;
    npc.things.splice(npc.things.indexOf(id), 1);
    other.things.push(id);
    npc.pouch?.add(food.id);
    h.traded(npc, other, thing, food, child);
    this.stats.traded++;
    this.note(this.data.text.traded, { name: npc.data.name, other: other.data.name, item: thing.name.toUpperCase() }, [npc.data.name, other.data.name]);
  }

  private plead(npc: Npc, other: Npc | null, child?: Npc): void {
    const h = this.hooks;
    const band = this.bandOf(npc);
    this.line(npc, 'plead', other?.data.name ?? '');
    if (!other) {
      // Your main character: it asks you, or answers by itself (how you told it to deal with them: Dealings).
      h.askYou(npc);
      this.stats.askedYou++;
      return;
    }
    const chance = this.wouldShare(npc, other, child ?? null, Math.max(0, band.length - 1));
    const fetch = child && this.fromStore(other) && h.canGive(other, npc) ? () => h.handOut(other, npc) : undefined;
    const yes = h.plead(npc, other, chance, fetch, child);
    if (yes) this.stats.pleaded++;
    else this.stats.pleadRefused++;
    const n = String(Math.max(1, band.length));
    this.note(yes ? this.data.text.pleaded : this.data.text.pleadRefused, { name: npc.data.name, other: other.data.name, n }, [npc.data.name, other.data.name]);
  }

  private steal(npc: Npc, victim: Npc | null, fromStash: boolean, why: { child?: Npc; own?: string } = {}): void {
    const h = this.hooks;
    let item: ItemDef | null = null;
    const robbed = fromStash ? (h.stash(npc)?.of ?? null) : victim;
    if (fromStash) item = h.stealFromStash(npc);
    else if (victim?.pouch?.hasFood) item = victim.pouch.takeFood();
    if (!item) return;
    npc.pouch?.add(item.id); // eaten from the pouch as soon as it's free
    this.line(npc, 'steal');
    const saw = h.stole(npc, robbed, item, npc, why);
    const you = h.you();
    const youSaw = !!you && !you.asleep && h.sees(this.data.choices.steal.act, you, npc);
    this.stats[fromStash ? 'stolenStash' : 'stolen']++;
    this.stats[saw.length || youSaw ? 'seen' : 'unseen']++;
    const t = this.data.text;
    const who = [...saw.map((n) => n.data.name), ...(youSaw ? [h.playerName] : [])];
    const seen = who.length ? fill(t.seenBy, { names: names(who) }) : t.unseen;
    const vars = { name: npc.data.name, other: robbed?.data.name ?? '', item: item.name.toUpperCase(), seen };
    this.note(fromStash ? t.stoleStash : t.stole, vars, [npc.data.name, ...(robbed ? [robbed.data.name] : []), ...saw.map((n) => n.data.name)]);
  }

  // Joins `other`'s band, or starts one with it (it agrees if it likes it back, or they're family). Its home moves next
  // to the home of the one who started it (they live together; its young children's too).
  private join(npc: Npc, other: Npc): void {
    const h = this.hooks;
    const c = this.data.choices.band;
    if (npc.band) return;
    let id = other.band;
    if (!id) {
      if (!(other.impressionOf(npc) >= c.likeFrom || h.family(npc, other))) return this.failed('band');
      id = other.id;
      other.band = id;
      this.stats.bands++;
    }
    const band = this.hooks.others().filter((o) => o.band === id);
    if (band.length >= c.most) return this.failed('band');
    npc.band = id;
    const first = band.find((o) => o.id === id) ?? other;
    for (const m of band) h.bandMates(npc, m, c.mate);
    for (const m of [npc, ...h.young(npc)]) this.settle(m, first.data, c.near);
    this.line(npc, 'band');
    if (band.length === 1) this.note(this.data.text.banded, { names: names([first.data.name, npc.data.name]) }, [first.data.name, npc.data.name]);
    else this.note(this.data.text.joined, { name: npc.data.name, other: first.data.name }, [npc.data.name, first.data.name]);
    this.stats.joined++;
  }

  // ---------- weighing up ----------

  // The best place in the stage to live now (and the food to spare there and at home), if it's clearly better than
  // home: candidates spread over the stage, and next to each band-mate.
  private betterHome(npc: Npc, band: readonly Npc[]): { at: { x: number; y: number }; spare: number; here: number } | null {
    const m = this.data.choices.move;
    const h = this.hooks;
    // A band-mate who didn't start the band lives where its band does.
    if (npc.band && npc.band !== npc.id) return null;
    const { left, right, top, bottom } = h.area(npc);
    const here = h.spareAt(npc, npc.data.x);
    let best: { at: { x: number; y: number }; spare: number } | null = null;
    const at = (x: number) => ({ x: Math.round(x), y: Math.round(top + (bottom - top) * h.random()) });
    const places = [
      ...Array.from({ length: m.candidates }, (_, i) => at(left + ((right - left) * (i + h.random())) / m.candidates)),
      ...band.filter((o) => o !== npc).map((o) => ({ x: o.data.x, y: o.data.y })),
    ];
    for (const p of places) {
      // (It shares that food with those already there, and the band it brings.)
      const spare = h.spareAt(npc, p.x) / Math.max(1, band.length || 1);
      if (!best || spare > best.spare) best = { at: p, spare };
    }
    if (!best || best.spare < m.minSpare || best.spare < m.better * Math.max(here, 0.05)) return null;
    return { ...best, here };
  }

  // How much it would leave behind by moving (0-1): its partner living near its home, and its friends there.
  private attachment(npc: Npc): number {
    const a = this.data.choices.move.attachment;
    const near = (o: Npc) => Math.abs(o.data.x - npc.data.x) <= a.radius;
    let n = npc.partner && near(npc.partner) ? a.partner : 0;
    for (const o of this.hooks.others()) if (o !== npc && o !== npc.partner && near(o) && npc.impressionOf(o) >= a.friendFrom) n += a.friend;
    return Math.min(a.most, n);
  }

  // ---------- words ----------

  private line(npc: Npc, kind: HardKind, name = '', item = ''): void {
    const lines = this.data.lines[kind];
    if (!lines?.length || this.hooks.random() >= this.data.lines.sayChance) return;
    this.hooks.say(npc, fill(lines[Math.floor(this.hooks.random() * lines.length)], { name: name.toLowerCase(), item }));
  }

  private note(text: string, vars: Record<string, string>, who: string[]): void {
    if (text) this.hooks.note(fill(text, vars), who);
  }
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const fill = (text: string, vars: Record<string, string>) => text.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
const names = (list: string[]) => (list.length <= 1 ? list.join('') : `${list.slice(0, -1).join(', ')} AND ${list[list.length - 1]}`);
