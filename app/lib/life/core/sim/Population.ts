import type { Caller, Verdict } from './Farming';
import { cos, sin, hypot } from './steady';
import type { Chat } from '../shapes';
import { dev } from '../shapes';
import type { GoneCause } from '../shapes';
import type { Stage as MainScene } from '../Stage';
import type { ItemDef } from '../shapes';
import type { Npc } from '../world/Npc';
import type { NpcData } from '../shapes';
import type { Causes } from './Causes';
import type { EventDetail } from './MindLog';
import type { Crowding } from './Crowding';
import type { Place, Settlements } from './Settlements';
import { grownBy } from './ageMath';
import { OLDEST_CARRIER } from './ages';
import { DAY_MS, type DayClock } from './DayClock';
import { worldRandom } from './worldRandom';
import { between, clamp, pick } from './maths';

// Shape of /public/data/population.json.
export interface PopulationData {
  foundersYears: { parents: [number, number]; children: [number, number] }; // a founding family's ages (step 33: generation.json settlements)
  spawnEveryMs: number;
  spawnIfFood: number; // the old rules (Dev Tools): a newcomer only arrives if at least this share of food spots have food on them
  generationMs: number;
  radius: number; // px: other characters this close count as neighbours
  split: number[]; // neighbour counts at which a character may split in two
  splitChance: number; // 0-1
  dieFrom: number; // the old overcrowding rule (Dev Tools: OLD CROWDING RULE): this many neighbours or more = dies
  breedAbove: number; // only a character with at least this share of a full heart can have a child
  maxPopulation: number;
  childOffset: number; // px between a parent and its child
  settle: { candidates: number; radius: number; together: number; home: number }; // where newcomers make their home (see settleSpot)
  // minYears = only grown-ups fall in love (and have children); monstersTogether = two monsters may fall in love (and
  // have monster children); false = a monster only ever falls for a person.
  // pregnancyMs = how long a child is carried (on the world's calendar; 0 or missing = born at once).
  // monsterChildren = a child with a monster for a parent is a monster too (false: it takes after whichever parent it
  // copies first, as before: a coin toss).
  // betweenMs = how long after a birth before either parent has another.
  love: { radius: number; chance: number; minYears: number; betweenMs?: number; monstersTogether?: boolean; monsterChildren?: boolean; pregnancyMs?: number };
  // Young children (under `years`) are looked after by their parents: a parent here feeds one that's hungry (see
  // feedYoung), and it doesn't leave on its own while a parent lives here: it goes with them (Crowding.ts).
  young: { years: number; checkMs: number; feedBelow: number; parentAbove: number; radius: number };
  eatMeChance: number;
  // Ages (see DayClock.age): grown-ups come in aged startYears[0] to [1]; your main character starts at playerYears;
  // at oldAgeYears a character dies of old age (0 = never).
  // childSpeed = how fast children grow up: [from years, speed] points (ageMath.ts; missing = a day a day).
  age: { startYears: [number, number]; playerYears: [number, number]; oldAgeYears: number; childSpeed?: [number, number][] };
  census: { sampleMs: number; keep: number };
  text: { spawned: string; born: string; loveChild: string; expecting?: string; died: string; starved: string; oldAge: string };
}

// The other characters coming and going, by their circumstances.
// Every spawnEveryMs a newcomer may come in, when the stage has room for one more, nobody here is starving and there's
// a place to settle with food to spare. Every generationMs all of them are checked at once (everything is worked out
// first, then it all happens together): lovers may have a child together, a mix of both, but only when the stage can
// support one more, nobody here is starving, both are looked after and there's food to spare where they live
// (Crowding.ts births, canRaise). Having a child costs heart pixels, so only well-fed characters do. Only grown-ups
// fall in love, and never with their own family (mayLove). Parents feed their young children (feedYoung), and a
// young child goes where its parent goes. How crowded the stage is, is a
// statistic of the whole stage (Crowding.ts: its food, what's built, how well they look after each other): over its
// room those least looked after leave (or, well over, die of it). Nobody splits in two any more: Dev Tools' OLD RULE:
// SPLITTING IN TWO brings it back (few neighbours = may split in two), and OLD CROWDING RULE the old overcrowding
// (dieFrom neighbours = dies).
// Everyone ages one day a day, from its date of birth (Npc.birth): grown-ups come in at a random adult age, children
// start at 0, and at oldAgeYears a character dies of old age.
// A newcomer is one of those out in the world first (Wilds.ts: characters who left a crowded stage with nowhere to
// go), when there's one: only when none is out there is a brand-new copy of one of the stage's kinds made up.
export class Population {
  private nextSpawn: number;
  private nextGeneration: number;
  private counts = new Map<string, number>(); // highest number used after each base name, so names stay unique
  // How many so far, for the Census view (old = died of old age; crowded = died of crowding; left = left because it
  // was too crowded: for another stage, or out of the world; returned = those of the arrivals who came in from out in
  // the world: Wilds.ts; splits and love = the children born each way; gone = everyone who left the world, by why: see
  // GoneCause in MainScene.ts).
  // hungry = of those who left, how many left starving, to find food.
  readonly stats = { arrived: 0, sentOn: 0, born: 0, crowded: 0, starved: 0, old: 0, left: 0, hungry: 0, returned: 0, splits: 0, love: 0, fed: 0, gone: {} as Partial<Record<GoneCause, number>> };
  crowding: Crowding | null = null; // how crowded the old field is (set by the HUD); none = the old rule
  settlements: Settlements | null = null; // the places people live (step 33; set by the HUD: each has its own crowding)
  // Those out in the world (Wilds.ts, set by the HUD): at each arrival time any who have reached old age out there are
  // found out (check), and a newcomer is one of them first (comeBack: true if one came in; it counts it).
  outThere: { check(): void; comeBack(): boolean } | null = null;
  arrived: ((npc: Npc) => void) | null = null; // a newcomer came in (set by the HUD: it hears what people say of you)
  // How old those who died were, in days, and whether they were born here (since the game started: not saved; every
  // one of them, counted by age): how long characters live (Dev Info, the year simulator). Leaving isn't dying.
  readonly deathAges = new DeathAges();
  // A parent gave its child some food (set by the HUD: Social.gave, so it's in the Social log and they like each
  // other more).
  gave: ((parent: Npc, child: Npc, item: ItemDef) => void) | null = null;
  private nextFeed: number;
  // Up to when (on the world's calendar) children have been grown faster (ageChildren): the time since is done next.
  private agedTo: number;
  // The event log (Causes.ts; set by the HUD): every birth and arrival is logged, a birth pointing back at the
  // pregnancy (or the couple's, or the split's, decision when it's born at once).
  causes: Causes | null = null;
  // Who lets a stranger in, and why (Farming.admits; null = nobody to ask). Not set: the crowding alone decides.
  admits: ((at: { x: number; y: number }, c: Caller | null) => Verdict | null) | null = null;
  // The next stranger down the road (Farming.stranger), and what becomes of what they carry once they live here (Farming.settles).
  stranger: (() => Caller) | null = null;
  settles: ((npcs: Npc[], c: Caller, v: Verdict | null) => void) | null = null;
  spareNames: readonly string[] = []; // plain names for a child when every cut of its parents' names is taken

  constructor(
    private data: PopulationData,
    private clock: DayClock,
    private main: MainScene,
    private chat: Chat,
  ) {
    if (!(data.spawnEveryMs > 0) || !(data.generationMs > 0))
      throw new Error('population.json: "spawnEveryMs" and "generationMs" must be more than 0');
    // (Counted from now: a stage seen for the first time late in a game doesn't catch up on every arrival and
    // generation it never had. A saved stage puts its own back: restore.)
    this.nextSpawn = clock.elapsed + data.spawnEveryMs;
    this.nextGeneration = clock.elapsed + data.generationMs;
    this.nextFeed = clock.elapsed + data.young.checkMs;
    this.agedTo = clock.now;
    // The stage's own characters' names are taken too, even once they're gone (so no two ever share a name).
    for (const { name } of main.currentStage.npcs) this.taken(name);
    for (const { data } of main.others) this.taken(data.name); // (the founders of the other settlements too)
    // Characters here when the world begins are grown-ups of a random age. (In a world saved before characters had
    // dates of birth, everyone gets one now, once, and it's saved with them: see birthOf.)
    for (const npc of main.others) npc.birth ??= this.birthOf(npc);
    this.countYears();
    main.worldEvents.on('npc-removed', (npc: Npc, _left: boolean, cause: GoneCause = 'other') => {
      this.stats.gone[cause] = (this.stats.gone[cause] ?? 0) + 1;
      if (DEATHS.includes(cause)) this.died(npc.birth, undefined, !!npc.born && !npc.born.arrived);
    });
  }

  // Someone died (here, or out in the world: Wilds.ts), born at `birth` (on the world's calendar): its age is noted
  // (or `days`: the age it died at, when that's known better).
  died(birth: number | null | undefined, days?: number, here = false): void {
    if (days === undefined && (birth === null || birth === undefined)) return;
    this.deathAges.add(Math.max(0, days ?? this.clock.daysSince(birth!)), here);
  }

  // A date of birth for a character that came without one (a world saved before characters had them): born here
  // since game time became real time (Npc.born.at), that's its date of birth; otherwise it's a grown-up.
  private birthOf(npc: Npc): number {
    return npc.born && !npc.born.arrived && npc.born.at !== undefined ? npc.born.at : this.adultBirth();
  }

  // A date of birth (on the world's calendar, like the clock's `now`) for a grown-up arriving now: a random age
  // between years[0] and years[1] years (any day of them, any time of day). Your main character's uses playerYears.
  adultBirth(years: [number, number] = this.data.age.startYears): number {
    const yearDays = this.clock.yearDays;
    const days = between(years[0] * yearDays, (years[1] + 1) * yearDays - 1);
    return Math.round(this.clock.now - days * DAY_MS - worldRandom() * DAY_MS);
  }

  // Game ms (on the world's calendar) until a character born at `birth` dies of old age (null = nobody does).
  untilOldAge(birth: number): number | null {
    const old = this.data.age.oldAgeYears;
    return old > 0 ? birth + old * this.clock.yearDays * DAY_MS - this.clock.now : null;
  }

  // Remembers the number in a name as used ("TOVA 3": no new TOVA will be 3 or lower).
  taken(name: string): void {
    const m = name.match(/^(.*) (\d+)$/);
    const [base, n] = m ? [m[1], Number(m[2])] : [name, 1];
    this.counts.set(base, Math.max(this.counts.get(base) ?? 1, n));
  }

  // Its timers and counts, for saving, and putting them back when a saved world is loaded (an older save has no
  // count of deaths of old age, of those who left or came back, of the children born each way or of why everyone
  // went: they start at 0).
  save() {
    return { nextSpawn: this.nextSpawn, nextGeneration: this.nextGeneration, counts: [...this.counts], stats: { ...this.stats, gone: { ...this.stats.gone } }, agedTo: this.agedTo };
  }

  restore(s: Omit<ReturnType<Population['save']>, 'stats' | 'agedTo'> & { stats: Partial<Population['stats']>; agedTo?: number }): void {
    // (Children grow faster from when it was saved, the time the world rested while closed included. An older save
    // has no agedTo: from now.)
    if (s.agedTo !== undefined) this.agedTo = Math.min(s.agedTo, this.clock.now);
    this.nextSpawn = s.nextSpawn;
    this.nextGeneration = s.nextGeneration;
    for (const [base, n] of s.counts) this.counts.set(base, Math.max(this.counts.get(base) ?? 1, n));
    Object.assign(this.stats, s.stats);
  }

  // Call every frame.
  update(): void {
    const now = this.clock.elapsed;
    this.countYears();
    while (now >= this.nextSpawn) {
      this.nextSpawn += this.data.spawnEveryMs;
      this.outThere?.check(); // any out in the world who reached old age there are found out
      for (const p of this.placesNow) this.spawn(false, p);
    }
    while (now >= this.nextGeneration) {
      this.nextGeneration += this.data.generationMs;
      for (const p of this.placesNow) this.generation(p);
    }
    if (now >= this.nextFeed) {
      this.nextFeed = now + this.data.young.checkMs;
      this.feedYoung();
    }
    this.ageChildren();
    // A child on the way is born when it's due, wherever the one carrying it is.
    for (const npc of [...this.main.everyone]) if (npc.pregnant && this.clock.now >= npc.pregnant.due) this.deliver(npc);
    // Old age: a character dies when it turns oldAgeYears (your other characters too; your main character never dies).
    const old = this.data.age.oldAgeYears;
    if (old > 0)
      for (const npc of [...this.main.everyone]) {
        npc.birth ??= this.birthOf(npc); // anyone who came in without a date of birth (an older save)
        if (this.clock.yearsSince(npc.birth) >= old) this.diedOfOldAge(npc);
      }
  }

  // Everybody's age in whole years, for what they can do (ages.ts).
  countYears(): void {
    for (const npc of this.main.everyone) npc.years = npc.birth === null ? null : this.clock.yearsSince(npc.birth);
  }

  // A character turned oldAgeYears: it dies of old age (everything it carried is left on the floor, its partner is
  // heartbroken... as for any death: see the npc-removed handlers).
  private diedOfOldAge(npc: Npc): void {
    this.stats.old++;
    const text = this.data.text.oldAge;
    const years = String(this.clock.yearsSince(npc.birth ?? this.clock.now));
    if (text) this.chat.note(text.replace('{name}', npc.data.name).replace('{years}', years), [npc.data.name]);
    this.main.removeNpc(npc, false, 'old');
  }

  // A newcomer: one of those out in the world (Wilds.ts: one who used to live here first, then one from a
  // neighbouring stage, then anyone), over an edge; or, with nobody out there, a new character wanders in at a random
  // spot: a copy of one of the stage's own characters.
  // Only if the stage has room for one more (Crowding.ts welcomes: its food, what's built, how well they look after
  // each other; `force` = always, and always a new one: the debug key, Dev Tools' +1): nobody moves somewhere with no
  // room. (With Dev Tools' OLD RULE: FOOD GROWS BY NEIGHBOURS or OLD CROWDING RULE, as before: also only with food on
  // spawnIfFood of the food spots.)
  // (`place` = the settlement it comes to, step 33. With no old rule, the one coming is a stranger, by
  // settlements.strangerChance: those leaving walk from one settlement to another now. One who was out in the world in
  // an older save still comes back, to the field.)
  spawn(force = false, place: Place | null = this.settlements?.field ?? null): void {
    const kinds = this.main.currentStage.npcs;
    const people = place?.people ?? this.main.everyone;
    if (!kinds.length || people.length >= this.data.maxPopulation) return;
    const crowding = place?.crowding ?? this.crowding;
    if (!force && !this.welcomeIn(place)) return;
    // Somewhere to settle with food to spare (Crowding.canSettle; the old rules: anywhere).
    // (With nobody there to ask, the stranger goes by what the ground gives, as ever.)
    if (!force && (!this.admits || !people.length) && crowding && !crowding.canSettle(this.settleSpot(undefined, place).x)) return;
    const oldWay = !this.settlements || this.settlements.oldWay;
    if (!force && (oldWay || place?.site?.field) && this.outThere?.comeBack()) return;
    if (!force && !oldWay && worldRandom() >= this.settlements!.data.strangerChance) return;
    const at = this.settleSpot(undefined, place);
    const caller = force ? null : (this.stranger?.() ?? null);
    const asked = force ? null : (this.admits?.(at, caller) ?? null);
    const said = this.atDoor(asked, caller);
    if (asked && said && !asked.yes) {
      this.stats.sentOn++;
      this.causes?.event('sent-on', asked.by.id, asked.why, { detail: said });
      return;
    }
    // (A stranger has a name nobody here has had, while there is one.)
    const unused = kinds.filter((k) => !this.counts.has(k.name));
    const kind = pick(unused.length ? unused : kinds);
    const npc = this.main.addNpc({ ...kind, name: unused.length ? this.newName(kind.name) : this.childName(kind.name, pick(kinds).name), ...at });
    npc.born = { day: this.clock.day, arrived: true, at: this.clock.now };
    const small = caller?.child ?? null;
    // (A grown-up of any adult age; one with a small child on the arm, of an age to have one.)
    npc.birth = this.adultBirth(small === null ? undefined : [this.data.love.minYears + small + 1, OLDEST_CARRIER + small]);
    npc.years = this.clock.yearsSince(npc.birth);
    this.stats.arrived++;
    this.causes?.came(npc, 'arrived', 'NEWCOMER', said ? { detail: said } : {});
    this.arrived?.(npc);
    const both = small === null ? [npc] : [npc, this.onTheArm(npc, small, kinds)];
    if (caller) {
      npc.life.change(Math.round(npc.life.max * caller.heart) - npc.life.value);
      this.settles?.(both, caller, asked);
    }
    this.note(this.data.text.spawned, { name: npc.data.name });
  }

  /** What was said at the door, for the record: who was asked and why it went as it did, and what they saw. */
  atDoor(v: Verdict | null, c: Caller | null) {
    if (!v && !c) return null;
    const round = (n: number) => Math.round(n);
    return {
      ...(v && { by: v.by.data.name, why: v.why, lasts: round(Math.min(9.99, v.lasts) * 100), alone: round(v.alone * 100), offers: v.offers.join(', ') }),
      ...(c && { food: round(c.sack.grain + c.sack.dried), seed: round(c.sack.seed), heart: round(c.heart * 100), kids: c.kids, hands: c.hands }),
    };
  }

  // The small child a stranger carries: theirs, and raised by them.
  private onTheArm(npc: Npc, years: number, kinds: readonly NpcData[]): Npc {
    const unused = kinds.filter((k) => !this.counts.has(k.name));
    const kind = pick(unused.length ? unused : kinds);
    const child = this.main.addNpc({ ...kind, name: unused.length ? this.newName(kind.name) : this.childName(kind.name, npc.data.name), x: npc.data.x, y: npc.data.y });
    child.born = { day: this.clock.day, arrived: true, at: this.clock.now };
    child.birth = this.adultBirth([years, years]);
    child.years = this.clock.yearsSince(child.birth);
    child.parents = [npc.data.name];
    child.carer = npc;
    child.place(npc.x, npc.y);
    npc.children++;
    npc.lastBirth = child.birth;
    this.stats.arrived++;
    this.causes?.came(child, 'arrived', 'ON THE ARM', { detail: { with: npc.data.name } });
    this.note(this.data.text.spawned, { name: child.data.name });
    return child;
  }

  // Where a newcomer settles (its home): where there's food to spare, and better still with neighbours. It weighs up
  // settle.candidates places next to someone who lives here (within settle.radius px of their home) and as many
  // anywhere in the stage: the food that grows back within its reach, shared with those already living there
  // (Crowding.foodToSpare), times settle.together next to someone (people settle where others live, so neighbours
  // meet, make friends and fall in love). `home` = where it lived before (one coming back): that's weighed up too,
  // times settle.home (it would rather go back home, unless there's little to eat there now). Only places with enough
  // food to spare for it (Crowding.canSettle) are weighed up, when there are any. Without the stage's crowding (the
  // old rule): back home, or anywhere.
  // (`place` = in this settlement, step 33: its ground, its people, its food.)
  settleSpot(home?: { x: number; y: number }, place: Place | null = this.settlements?.field ?? null): { x: number; y: number } {
    const area = place?.area(this.main) ?? { left: 16, right: this.main.stageWidth - 16, top: this.main.worldData.walkArea.top, bottom: this.main.worldData.walkArea.bottom };
    const s = this.data.settle;
    const anywhere = () => ({ x: between(area.left, area.right), y: between(area.top, area.bottom) });
    const crowding = place?.crowding ?? this.crowding;
    if (!crowding || crowding.oldRule) return home ?? anywhere();
    const nextTo = (n: Npc) => {
      const a = worldRandom() * Math.PI * 2;
      const r = s.radius * (0.4 + 0.6 * worldRandom());
      return {
        x: clamp(Math.round(n.data.x + cos(a) * r), area.left, area.right),
        y: clamp(Math.round(n.data.y + sin(a) * r * 0.6), area.top, area.bottom),
      };
    };
    const others = [...(place?.people ?? this.main.everyone)];
    const places = [
      ...(home ? [{ at: home, together: s.home }] : []),
      ...(others.length ? Array.from({ length: s.candidates }, () => ({ at: nextTo(pick(others)), together: s.together })) : []),
      ...Array.from({ length: s.candidates }, () => ({ at: anywhere(), together: 1 })),
    ];
    const enough = places.filter((p) => crowding.canSettle(p.at.x));
    let best = (enough.length ? enough : places)[0];
    let score = -Infinity;
    for (const p of enough.length ? enough : places) {
      const v = crowding.foodToSpare(p.at.x) * p.together;
      if (v > score) [best, score] = [p, v];
    }
    return best.at;
  }

  // Would a newcomer come in now (at an arrival time)? Only into a stage with room for one more (Crowding.ts). With
  // the old food rule or the old crowding rule (Dev Tools), also only with food on spawnIfFood of the food spots, as
  // before (the old crowding rule on its own welcomes anyone, so without this a newcomer would come in every
  // spawnEveryMs, food or none).
  get welcome(): boolean {
    return this.welcomeIn(this.settlements?.field ?? null);
  }

  private welcomeIn(place: Place | null): boolean {
    const spots = place?.spots ?? this.main.foodSpots;
    const crowding = place?.crowding ?? this.crowding;
    const oldWay = dev.toggles.oldFoodGrowth || !crowding || crowding.oldRule;
    if (oldWay && spots.filter((s) => this.main.hasFood(s)).length < spots.length * this.data.spawnIfFood) return false;
    return !crowding || crowding.welcomes;
  }

  // The places where people live: every settlement's own (none yet: only while the world is being made).
  private get placesNow(): (Place | null)[] {
    return this.settlements ? this.settlements.places.filter((p) => p.site || p.people.length) : [null];
  }

  // Those who live where `near` lives (a settlement's limit is its own).
  private neighboursOf(near: Npc): readonly Npc[] {
    return this.settlements?.placeOf(near).people ?? this.main.everyone;
  }

  // A character's heart ran out.
  starved(npc: Npc): void {
    this.stats.starved++;
    this.note(this.data.text.starved, { name: npc.data.name });
    this.main.removeNpc(npc, false, 'starved');
  }

  // One generation: who leaves or dies of crowding, and which lovers have a child, all worked out first, then it all
  // happens together. Crowding (Crowding.ts): over the stage's room the least looked after leave or, well over, die
  // (pressure); a couple only has a child when the stage can support one more (births: the room it has, with the
  // child counted) and both of them are looked after (canRaise). Hard times mean no babies, not dead babies.
  // The old rules (Dev Tools): dieFrom neighbours or more = dies (OLD CROWDING RULE); characters with few neighbours
  // split in two on their own (OLD RULE: SPLITTING IN TWO).
  // (`place` = a settlement's generation, step 33: its own people and its own crowding.)
  generation(place: Place | null = this.settlements?.field ?? null): void {
    const { radius, split, splitChance, dieFrom, love } = this.data;
    const everyone = [...(place?.people ?? this.main.everyone)];
    const crowding = place?.crowding ?? this.crowding;
    const old = !crowding || crowding.oldRule;
    const splits = dev.toggles.oldSplitting;
    const neighbours = new Map<Npc, number>(
      old || splits ? everyone.map((a) => [a, everyone.filter((b) => b !== a && dist(a, b) <= radius).length]) : [],
    );
    const dying = old ? everyone.filter((n) => neighbours.get(n)! >= dieFrom) : crowding.pressure();
    // Each child born this generation counts as one more mouth for the next couple's chance (the stage's room is
    // shared out, not promised to every couple at once).
    // (So does each child on the way.)
    let born = everyone.filter((n) => n.pregnant).length;
    const chance = (couple?: [Npc, Npc]) => (old ? 1 : crowding.birthChance(born, couple));
    const splitting = splits
      ? everyone.filter((n) => !dying.includes(n) && split.includes(neighbours.get(n)!) && this.wellFed(n) && worldRandom() < splitChance * chance() && ++born > 0)
      : [];
    const couples = everyone.filter(
      (n) =>
        n.partner && everyone.indexOf(n) < everyone.indexOf(n.partner) && !dying.includes(n) && !dying.includes(n.partner) &&
        this.wellFed(n) && this.wellFed(n.partner) && (dist(n, n.partner) <= love.radius || (n.coarse && n.partner.coarse)) && this.mayBear(n, n.partner) && (old || crowding.canRaise(n, n.partner)) &&
        worldRandom() < love.chance * chance([n, n.partner]) && ++born > 0,
    );

    for (const npc of dying) {
      this.stats.crowded++;
      const text = old ? this.data.text.died : crowding.data.text.died;
      this.note(text, { name: npc.data.name });
      this.main.removeNpc(npc, false, 'crowding');
    }
    // Splitting on its own (only with Dev Tools' OLD RULE: SPLITTING IN TWO): the child is a copy, and takes half
    // the parent's heart.
    for (const parent of splitting) {
      const ev = this.causes?.event('split', parent.id, 'SPLIT IN TWO') ?? null;
      const child = this.birth(parent, { ...parent.data, name: this.newName(parent.data.name) }, [[parent, 1 / 2]], ev);
      if (!child) continue;
      this.stats.splits++;
      this.note(this.data.text.born, { name: parent.data.name, child: child.data.name });
    }
    // Lovers: the child is a mix of both, and takes a third of each one's heart. One of them carries it, and gives birth
    // when it's due (love.pregnancyMs; 0 = born at once).
    for (const a of couples) {
      const b = a.partner!;
      const [first, second] = worldRandom() < 0.5 ? [a, b] : [b, a];
      const data = this.childData(a, b, first, second);
      const carry = this.data.love.pregnancyMs ?? 0;
      if (carry > 0) {
        // (either of them, but one past carrying never)
        const roll = worldRandom() < 0.5 ? a : b;
        const carrier = this.mayCarry(roll) ? roll : roll === a ? b : a;
        const other = carrier === a ? b : a;
        carrier.pregnant = { with: other.data.name, conceived: this.clock.now, due: this.clock.now + carry, child: data, gift: this.give([[a, 1 / 3], [b, 1 / 3]]) };
        // (in the event log: the birth, when it's due, points back at this)
        const ev = this.causes?.event('expecting', carrier.id, 'EXPECTING A CHILD', { target: other.id, detail: { with: other.data.name, child: data.name } });
        if (ev !== undefined) carrier.pregnant.ev = ev;
        this.note(this.data.text.expecting ?? '', { a: carrier.data.name, b: other.data.name });
        continue;
      }
      const ev = this.causes?.event('couple', a.id, 'HAVE A CHILD', { target: b.id, detail: { child: data.name } }) ?? null;
      const child = this.birth(a, data, [[a, 1 / 3], [b, 1 / 3]], ev);
      if (!child) continue;
      this.stats.love++;
      this.note(this.data.text.loveChild, { a: a.data.name, b: b.data.name, child: child.data.name });
    }
  }

  // A child of a and b: a mix of both (first's name half, second's other half, one of their looks...).
  private childData(a: Npc, b: Npc, first: Npc, second: Npc): NpcData {
      const data: NpcData = {
        ...first.data,
        name: this.childName(first.data.name, second.data.name),
        texture: pick([a.data.texture, b.data.texture]),
        says: [...first.data.says.slice(0, 2), ...second.data.says.slice(2)],
        speed: Math.round((a.data.speed + b.data.speed) / 2),
        wander: Math.round((a.data.wander + b.data.wander) / 2),
        hostility: ((a.data.hostility ?? 0) + (b.data.hostility ?? 0)) / 2,
        portrait: undefined, // no parent's own picture: its look's (profiles.json portraits)
      };
      // A monster's child is a monster too (monsters.json: they hunt everyone who isn't one, so its parent spares it).
      if (this.data.love.monsterChildren !== false && (a.data.monster || b.data.monster)) data.monster = true;
      // (a parent loaded from a save has `monster: undefined` where one that never was saved has no such field: the
      // child on the way mustn't differ for it, or a world saved and loaded isn't the same world)
      else if (data.monster === undefined) delete data.monster;
      return data;
  }

  // A long catch-up worked out at once (Tiers.ts): it died of crowding, as at a generation, with its cause in the log.
  diedCrowded(npc: Npc): void {
    const ev = this.causes?.event('pressure', npc.id, 'DYING OF CROWDING', { detail: { catchUp: true } });
    if (ev !== undefined) this.causes!.blame(npc, 'crowding', ev);
    this.stats.crowded++;
    this.note(this.settlements?.crowdingOf(npc).data.text.died ?? this.data.text.died, { name: npc.data.name });
    this.main.removeNpc(npc, false, 'crowding');
  }

  // ...a child born to a couple among `people` (or else to any two who may have one, with no time carried: it's long
  // done). False = nobody here could have one.
  bornCatchingUp(people: readonly Npc[]): boolean {
    const grown = people.filter((n) => this.mayLove(n, n));
    // (its own partner, or, with none here, anybody: whoever may have a child now, by the same rules as ever)
    const withWhom = (n: Npc) => (n.partner && people.includes(n.partner) ? [n.partner] : grown.filter((o) => !o.partner || !people.includes(o.partner))).find((o) => o !== n && this.mayBear(n, o));
    const a = grown.find((n) => n.partner && this.mayCarry(n) && withWhom(n)) ?? grown.find((n) => this.mayCarry(n) && withWhom(n));
    const b = a && withWhom(a);
    if (!a || !b) return false;
    const ev = this.causes?.event('couple', a.id, 'HAVE A CHILD', { target: b.id, detail: { catchUp: true } }) ?? null;
    const child = this.birth(a, { ...a.data, name: this.childName(a.data.name, b.data.name), portrait: undefined }, [[a, 0], [b, 0]], ev);
    if (!child) return false;
    this.stats.love++;
    this.note(this.data.text.loveChild, { a: a.data.name, b: b.data.name, child: child.data.name });
    return true;
  }

  // Dev worlds (the devChild wish, step 29): a and b have a child now, born next to a through the game's own birth, as
  // when a pregnancy comes due (its born fact names both by id). An ordinary character from birth, whoever a and b are.
  // Null = they may not have one now (mayBear).
  devChild(a: Npc, b: Npc): Npc | null {
    if (!this.mayBear(a, b)) return null;
    if (!this.mayCarry(a)) [a, b] = [b, a]; // (it's born to the one who could have carried it)
    const ev = this.causes?.event('couple', a.id, 'HAVE A CHILD', { target: b.id, detail: { dev: true } }) ?? null;
    const child = this.place(a, this.childData(a, b, a, b), this.give([[a, 1 / 3], [b, 1 / 3]]), [a.data.name, b.data.name], ev, [a.id, b.id]);
    if (!child) return null;
    this.hadChild(a, b);
    this.stats.love++;
    this.note(this.data.text.loveChild, { a: a.data.name, b: b.data.name, child: child.data.name });
    return child;
  }

  // How many children are on the way here.
  get expecting(): number {
    return this.main.everyone.filter((n) => n.pregnant).length;
  }

  // `carrier`'s child is due: it's born next to it (with the heart pixels its parents gave it when it was conceived),
  // child of it and the one it was expecting it with (even if that one has gone since). The stage being full
  // (maxPopulation) holds it back until there's room.
  private deliver(carrier: Npc): void {
    const p = carrier.pregnant!;
    const other = this.main.everyone.find((o) => o.data.name === p.with) ?? null;
    const child = this.place(carrier, { ...p.child }, p.gift, [carrier.data.name, p.with], p.ev ?? null);
    if (!child) return;
    carrier.pregnant = null;
    this.hadChild(carrier, ...(other ? [other] : []));
    this.stats.love++;
    this.note(this.data.text.loveChild, { a: carrier.data.name, b: p.with, child: child.data.name });
  }

  // Children grow up faster than the calendar (age.childSpeed: RimWorld's 4x until 11...): each one's date of birth is
  // moved back by the extra it grew since the last time (on the world's calendar: the time the world rested counts
  // too), so its age, its steps of growing up and everything that goes by its age come sooner. Grown-ups age a day a
  // day, as before.
  private ageChildren(): void {
    const now = this.clock.now;
    const dt = now - this.agedTo;
    this.agedTo = now;
    if (dt <= 0) return;
    for (const npc of this.main.everyone) this.catchUpAge(npc, dt);
  }

  // `npc` lived `realMs` more of the calendar, just now: as a child it grew that much faster (see ageChildren). Also
  // for one back from out in the world (where children age a day a day), for the time it was away.
  catchUpAge(npc: Npc, realMs: number): void {
    const curve = this.data.age.childSpeed;
    if (!curve?.length || npc.birth === null || realMs <= 0) return;
    const yearMs = this.clock.yearDays * DAY_MS;
    const before = Math.max(0, this.clock.now - npc.birth - realMs); // its age before that time
    if (before >= curve[curve.length - 1][0] * yearMs) return; // grown up already
    const extra = grownBy(before, realMs, curve, yearMs) - before - realMs;
    if (extra > 0) npc.birth -= extra;
  }

  // A child appears next to `near`, with heart pixels given by its parents (share of each one's heart). `cause` = the
  // event that led to it (the couple's, or the split).
  private birth(near: Npc, data: NpcData, parents: [Npc, number][], cause: number | null): Npc | null {
    if (this.neighboursOf(near).length >= this.data.maxPopulation) return null;
    const child = this.place(near, data, this.give(parents), parents.map(([p]) => p.data.name), cause);
    if (child) this.hadChild(...parents.map(([p]) => p));
    return child;
  }

  // They had a child just now: not another for a while (love.betweenMs).
  private hadChild(...parents: Npc[]): void {
    for (const p of parents) {
      p.children++;
      p.lastBirth = this.clock.now;
    }
  }

  // The heart pixels parents give a child: `share` of each one's heart (from its heart, not its armour, nor its gold
  // pixels). Returns how many.
  private give(parents: [Npc, number][]): number {
    let gift = 0;
    for (const [parent, share] of parents) {
      const before = parent.life.value;
      parent.life.changeBody(-Math.floor(before * share));
      gift += before - parent.life.value;
    }
    return gift;
  }

  // A newborn appears next to `near` with `gift` heart pixels, child of `parents` (by name). Null = the stage is full.
  // `cause` = the event in the log its birth points back at (the pregnancy, the couple's decision, a split).
  private place(near: Npc, data: NpcData, gift: number, parents: string[], cause: number | null, parentIds?: string[]): Npc | null {
    if (this.neighboursOf(near).length >= this.data.maxPopulation) return null;
    const angle = worldRandom() * Math.PI * 2;
    // (on the field it stays on the field; out on the plane, next to its parent)
    const { x, y } = this.main.staying(near, Math.round(near.x + cos(angle) * this.data.childOffset), Math.round(near.y + sin(angle) * this.data.childOffset), 16);
    const child = this.main.addNpc({ ...data, x, y, eatMe: worldRandom() < this.data.eatMeChance });
    // (Born on the road it has no journey of its own: whoever carries it does, and Raising puts it where they are.)
    child.life.change(Math.max(1, gift) - child.life.value);
    child.born = { day: this.clock.day, arrived: false, at: this.clock.now };
    child.birth = this.clock.now; // 0 years old
    child.years = 0;
    child.carer = near;
    child.parents = [...parents];
    this.stats.born++;
    if (parentIds && this.causes) this.causes.event('born', child.id, 'BORN', { causedBy: cause, detail: { name: child.data.name, parents: parentIds } as unknown as EventDetail, place: { x: child.x, y: child.y } });
    else this.causes?.came(child, 'born', 'BORN', { causedBy: cause, detail: { parents: parents.join(' & ') } });
    return child;
  }

  private wellFed(npc: Npc): boolean {
    return npc.life.value >= npc.life.max * this.data.breedAbove;
  }

  // ---------- families ----------

  // May these two fall in love, and have children? Only grown-ups (love.minYears and over: one without a date of
  // birth counts as one), and never family: not a parent and its child, nor two with a parent in common.
  mayLove(a: Npc, b: Npc): boolean {
    const grown = (n: Npc) => n.birth === null || this.clock.yearsSince(n.birth) >= this.data.love.minYears;
    if (!grown(a) || !grown(b)) return false;
    if (this.data.love.monstersTogether === false && a.data.monster && b.data.monster) return false;
    if (a.parents.includes(b.data.name) || b.parents.includes(a.data.name)) return false;
    return !a.parents.some((p) => b.parents.includes(p));
  }

  // May these two have a child now? In love's terms (mayLove), with nobody carrying already, long enough since either last
  // had one, and one of them still able to carry it.
  mayBear(a: Npc, b: Npc): boolean {
    const between = this.data.love.betweenMs ?? 0;
    const rested = (n: Npc) => !n.pregnant && (n.lastBirth === null || this.clock.now - n.lastBirth >= between);
    return this.mayLove(a, b) && rested(a) && rested(b) && (this.mayCarry(a) || this.mayCarry(b));
  }

  // Can this one carry a child to its birth before it's too old (ages.ts)?
  private mayCarry(n: Npc): boolean {
    if (n.birth === null) return true;
    const yearMs = this.clock.yearDays * DAY_MS;
    return this.clock.now + (this.data.love.pregnancyMs ?? 0) - n.birth < (OLDEST_CARRIER + 1) * yearMs;
  }

  // Is it a young child (under young.years)?
  isYoung(npc: Npc): boolean {
    return npc.birth !== null && this.clock.yearsSince(npc.birth) < this.data.young.years;
  }

  // Those who look after it, living here: whoever raises it (Raising.ts), then its parents.
  parentsHere(npc: Npc): Npc[] {
    const all = this.main.everyone.filter((o) => o !== npc && (npc.carer === o || npc.parents.includes(o.data.name)) && o.settlement === npc.settlement);
    return all.sort((a, b) => Number(npc.carer === b) - Number(npc.carer === a));
  }

  // A young child looked after by a parent living here (it doesn't leave on its own: Crowding.ts).
  cared(npc: Npc): boolean {
    return this.isYoung(npc) && this.parentsHere(npc).length > 0;
  }

  // Its young children living here, and any it took in (they go where it goes).
  youngOf(npc: Npc): Npc[] {
    return this.main.everyone.filter((c) => c !== npc && (c.carer === npc || c.parents.includes(npc.data.name)) && this.isYoung(c) && c.settlement === npc.settlement);
  }

  // Parents feed their young: every young.checkMs, a young child here that's hungry (heart under young.feedBelow) with
  // no food on it gets one from a parent within young.radius px that has some in its pouch and isn't hungry itself
  // (heart at least young.parentAbove). Not with the old crowding rule (as before).
  private feedYoung(): void {
    if (!this.crowding || this.crowding.oldRule) return;
    const y = this.data.young;
    for (const child of this.main.everyone) {
      if (child.yours || child.pouch?.hasFood || child.life.value >= child.life.max * y.feedBelow || !this.isYoung(child)) continue;
      const parent = this.parentsHere(child).find(
        (p) => !!p.pouch?.hasFood && p.life.value >= p.life.max * y.parentAbove && !p.asleep && dist(p, child) <= y.radius,
      );
      const item = parent?.pouch?.takeFood();
      if (!parent || !item) continue;
      child.pouch?.add(item.id); // eaten from the pouch as soon as it's free (a small child's: at once, by hand)
      this.stats.fed++;
      this.gave?.(parent, child, item);
    }
  }

  // "TOVA" -> "TOVA 2", "TOVA 3"... (a child of "TOVA 2" is still "TOVA <next number>").
  newName(name: string): string {
    const base = name.replace(/ \d+$/, '');
    // (A name nobody has ever had comes without a number. The game's own kinds are all taken from the start.)
    if (!this.counts.has(base) && !this.main.everyone.some((o) => o.data.name.replace(/ \d+$/, '') === base)) {
      this.counts.set(base, 1);
      return base;
    }
    const n = Math.max(this.counts.get(base) ?? 1, ...this.main.everyone.map((o) => numberIn(o.data.name, base))) + 1;
    this.counts.set(base, n);
    return `${base} ${n}`;
  }

  // A child's name, one nobody has ever had here, the dead included: its parents' names joined, half and half or cut some
  // other way; then a plain one; a number only when all of those are gone. It's the child's from now on (`counts`).
  private childName(first: string, second: string): string {
    const name = [...nameCuts(first, second), ...this.spareNames].find((n) => !this.counts.has(n) && !this.main.everyone.some((o) => o.data.name === n));
    if (!name) return this.newName(hybridName(first, second));
    this.taken(name);
    return name;
  }

  private note(text: string, values: Record<string, string>): void {
    if (text) this.chat.note(Object.entries(values).reduce((t, [k, v]) => t.replace(`{${k}}`, v), text), Object.values(values));
  }
}

// The reasons for leaving the world that are deaths (the others, like leaving for another stage or out into the
// world, aren't: they live on elsewhere).
export const DEATHS: GoneCause[] = ['starved', 'crowding', 'old', 'eaten', 'swallowed', 'killed', 'exploded', 'hunted', 'other'];

// The ages at death (in whole days), counted: how many died at each age, everyone and those born here. Every death
// counts however many there are (a long run with the old rules has tens of thousands), and it stays small: one count
// for each age in days that anyone died at.
export class DeathAges {
  private byDay = new Map<number, { all: number; here: number }>();
  count = 0; // everyone who died
  countHere = 0; // ...of them, born here

  add(days: number, here: boolean): void {
    const d = Math.floor(days);
    const c = this.byDay.get(d) ?? { all: 0, here: 0 };
    c.all++;
    if (here) c.here++;
    this.byDay.set(d, c);
    this.count++;
    if (here) this.countHere++;
  }

  // The middle age at death, in days (`here` = of those born here only; 0 = nobody).
  median(here = false): number {
    const n = here ? this.countHere : this.count;
    if (!n) return 0;
    const ages = [...this.byDay].sort((a, b) => a[0] - b[0]);
    // The middle one (or the two in the middle, for an even number).
    const at = (k: number) => {
      let seen = 0;
      for (const [d, c] of ages) if ((seen += here ? c.here : c.all) > k) return d;
      return 0;
    };
    return n % 2 ? at((n - 1) / 2) : (at(n / 2 - 1) + at(n / 2)) / 2;
  }

  // The oldest anyone died at, in days (0 = nobody).
  get oldest(): number {
    let most = 0;
    for (const d of this.byDay.keys()) most = Math.max(most, d);
    return most;
  }
}

// A child's name: the first half of one parent's name and the second half of the other's.
// By words when a name has several ("BRAMBLE" + "ORIN" = "MEGA ORIN"), by letters otherwise
// ("TOVA" + "PIP" = "WAND ONE"; two one-word names join up: "TOVA" + "WREN" = "WANDNIC").
// Numbers at the end are left off.
export function hybridName(a: string, b: string): string {
  const oneWord = (name: string) => !name.replace(/ \d+$/, '').includes(' ');
  const half = (name: string, first: boolean): string => {
    const words = name.replace(/ \d+$/, '').split(' ');
    if (words.length > 1) {
      const cut = Math.ceil(words.length / 2);
      return (first ? words.slice(0, cut) : words.slice(cut)).join(' ');
    }
    const cut = Math.ceil(words[0].length / 2);
    return first ? words[0].slice(0, cut) : words[0].slice(cut);
  };
  return `${half(a, true)}${oneWord(a) && oneWord(b) ? '' : ' '}${half(b, false)}`.trim();
}

// Every way to join the front of one name to the back of the other, the even halves first (hybridName both ways round), then
// the cuts nearest them: only what can be said aloud (a vowel, no letter or consonant piled up) and is no parent's name.
export function nameCuts(a: string, b: string): string[] {
  const [x, y] = [a, b].map((n) => n.replace(/ \d+$/, ''));
  if (/ /.test(x + y)) return [hybridName(a, b), hybridName(b, a)];
  const cuts = [hybridName(a, b), hybridName(b, a)];
  const all: { name: string; off: number }[] = [];
  for (const [p, q] of [[x, y], [y, x]])
    for (let i = 1; i <= p.length; i++)
      for (let j = 0; j < q.length; j++) all.push({ name: p.slice(0, i) + q.slice(j), off: Math.abs(i - p.length / 2) + Math.abs(j - q.length / 2) });
  cuts.push(...all.sort((m, n) => m.off - n.off).map((c) => c.name));
  return [...new Set(cuts)].filter((n) => n !== x && n !== y && n.length >= 3 && n.length <= 8 && /[AEIOUY]/.test(n) && !/(.)\1\1|[^AEIOUY]{4}|^([^AEIOUY])\2|^[^AEIOUY]{3}|[^AEIOUY]{3}$/.test(n));
}

// The number after `base` in a name ("TOVA 4" -> 4), or 1 for the plain name.
function numberIn(name: string, base: string): number {
  if (name === base) return 1;
  const m = name.match(/ (\d+)$/);
  return m && name.slice(0, -m[0].length) === base ? Number(m[1]) : 0;
}

function dist(a: Npc, b: Npc): number {
  return hypot(a.x - b.x, a.y - b.y);
}
