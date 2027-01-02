/**
 * A VILLAGE: the lifted minds with ground under them (LIFE-LAYER.md card 5). It stands where the game's scenes stood: it
 * holds who is here and where food grows, builds the game's rule systems, joins them up as the game does, and moves the
 * whole thing on with `step`. Pure: no page, no clock of its own, no unseeded roll. Two villages in one program never
 * share their dice: each keeps its own place in the stream and puts it in for the length of a step.
 *
 * Left out, because they stayed in the game: a player's body, monsters, armour, users' dreams and Ink.
 */
import acts from './data/acts.json';
import brainData from './data/brain.json';
import crowdingData from './data/crowding.json';
import farmingData from './data/farming.json';
import generation from './data/generation.json';
import hardtimes from './data/hardtimes.json';
import influenceData from './data/influence.json';
import itemsData from './data/items.json';
import lifeData from './data/life.json';
import mindsData from './data/minds.json';
import populationData from './data/population.json';
import skillsData from './data/skills.json';
import socialData from './data/social.json';
import survivalData from './data/survival.json';
import timeData from './data/time.json';
import { Emitter } from './core/engine/Emitter';
import type { LifeConfig } from './core/life/lifeMath';
import type { Stage } from './core/Stage';
import type { Chat, GameEvent, GoneCause, ItemDef, NpcData, StageData, WorldData } from './core/shapes';
import { Brain, type BrainData, type DutyNow } from './core/sim/Brain';
import { Causes } from './core/sim/Causes';
import { isBaby, isSmall } from './core/sim/ages';
import { curve } from './core/sim/brainMath';
import { Crowding, type CrowdingData } from './core/sim/Crowding';
import { DayClock, darknessAt, type TimeData } from './core/sim/DayClock';
import { Farming, type FarmingData } from './core/sim/Farming';
import { FoodGrowth } from './core/sim/FoodGrowth';
import { HARD_KINDS, HardTimes, type HardTimesData } from './core/sim/HardTimes';
import { Influence, type InfluenceData } from './core/sim/Influence';
import { YOU, type MindsData } from './core/sim/Memories';
import type { EventDetail } from './core/sim/MindLog';
import { Mourning } from './core/sim/Mourning';
import { Needs, checkSurvival, type Spot, type SurvivalData } from './core/sim/Needs';
import { Population, type PopulationData } from './core/sim/Population';
import { Pouch } from './core/sim/Pouch';
import { Raising } from './core/sim/Raising';
import { pettiness } from './core/sim/reasons';
import { hashText } from './core/sim/Rng';
import { Settlements, type Place } from './core/sim/Settlements';
import { Skills, type SkillsData } from './core/sim/Skills';
import { Sky } from './core/sim/Sky';
import { Sleep, type Homing } from './core/sim/Sleep';
import { Social, type SocialData } from './core/sim/Social';
import { hypot, cos, sin } from './core/sim/steady';
import { firmness } from './core/sim/talkMath';
import { Upbringing } from './core/sim/Upbringing';
import { addActKinds, approval, type ActsData } from './core/sim/Values';
import { pick } from './core/sim/maths';
import { seedWorldRandom, setWorldRandomState, worldRandomState } from './core/sim/worldRandom';
import { makeGenerator, rollAt } from './core/world/generation';
import { Npc, type CharacterKit } from './core/world/Npc';
import { makeSites, type Site, type SiteGeneration } from './core/world/Sites';
import { featureSpot } from './core/world/tileArt';

/** One step of the world: a minute, the game's own biggest. */
export const STEP_MS = 60_000;
export const DAY_STEPS = 1440;

/** The people's names: plain ones made for this, none of the game's borrowed cast. */
export const NAMES = [
  'TOVA', 'ORIN', 'MARN', 'EDDA', 'WREN', 'HOLLIS', 'PELL', 'SABLE', 'CORVIN', 'ILSE', 'BRAM', 'YARA',
  'ODO', 'NESSA', 'THANE', 'LIESL', 'RUSK', 'AVEN', 'MIRA', 'JORN', 'KESTREL', 'DAGNY', 'FENN', 'OSWIN',
  'RUNA', 'TAMSIN', 'GALE', 'HESTER', 'IVO', 'LARK', 'MABEL', 'NILS', 'PETRA', 'ROWAN', 'SIGNE', 'ULF',
] as const;

/** The empty ground the plan's first site stands for: nobody lives there and nothing grows. */
const FIELD = { id: 'open', name: 'THE OPEN GROUND', x: 1024, y: 160 };
const PERSON = 'person';
const HEART = 26; // pixels the game draws a grown person with, which is the size of the heart: food heals whole pixels, so it sets what a meal is worth

/**
 * A village's own size. The game founded four small places of up to five people round the 40 nearest bushes and trees, and
 * they starved back to one or two within a fortnight. A village here has the food within everybody's walk (30 tiles), and
 * a founder for every `foodPerFounder` spots of it, in families of five.
 */
export const VILLAGE = { tiles: 30, most: 200, least: 120, foodPerFounder: 16, founders: 12, family: 5 } as const; /* REAL F6 F7 */

/** ...and that walk in pixels. */
const VILLAGE_WALK = VILLAGE.tiles * (generation as unknown as SiteGeneration).tile;

export type VillageOptions = { settlements?: number };

export class Village implements Stage {
  readonly worldEvents = new Emitter();
  readonly worldData: WorldData;
  readonly currentStage: StageData;
  readonly stageWidth = 2048;
  readonly walkArea = { top: 88, bottom: 232 };
  readonly chunkPx = 256;
  readonly sites: Site[];
  readonly foodSpots: Spot[];
  readonly embodied = false;
  readonly playerPos = { x: -1e7, y: -1e7 }; // nobody's body: far from everyone
  readonly notes: GameEvent[] = [];

  readonly clock: DayClock;
  readonly growth: FoodGrowth;
  readonly farming: Farming;
  readonly population: Population;
  readonly settlements: Settlements;
  readonly social: Social;
  readonly brain: Brain;
  readonly hardTimes: HardTimes;
  readonly upbringing: Upbringing;
  readonly raising: Raising;
  readonly mourning: Mourning;
  readonly sleep: Sleep;
  readonly causes: Causes;
  readonly skills: Skills;
  readonly needs = new Map<Npc, Needs>();

  private npcs: Npc[] = [];
  private readonly empty = new Set<Spot>();
  private readonly homings = new WeakMap<Npc, Homing>();
  private readonly items: Map<string, ItemDef>;
  private readonly kit: CharacterKit;
  private readonly chat: Chat;
  private nextId = 1;
  private worldTime = 0;
  private rolls: number[];

  constructor(
    readonly seed: number,
    options: VillageOptions = {},
  ) {
    const before = worldRandomState();
    seedWorldRandom(seed);
    const survival = survivalData as unknown as SurvivalData;
    const social = socialData as unknown as SocialData;
    const minds = structuredClone(mindsData) as unknown as MindsData;
    minds.values.kinds = {}; // (leanings the game gave its own cast by name)
    addActKinds(minds.kinds, acts as unknown as ActsData);
    const people = populationData as unknown as PopulationData;
    const time = timeData as unknown as TimeData;
    const hard = structuredClone(hardtimes) as unknown as HardTimesData;
    hard.text.stoleStash = "{name} STOLE {item} FROM {other}'S STORE{seen}"; // (the game had one stash, yours; a village has its stores)
    const crowd = structuredClone(crowdingData) as unknown as CrowdingData;
    crowd.text.leftFor = '{name} left for the {stage}: too little bread here'; // (here they go by the bread they know of)
    const skills = skillsData as unknown as SkillsData;
    const gen = generation as unknown as SiteGeneration;
    const plan: SiteGeneration = {
      ...gen,
      settlements: {
        ...gen.settlements,
        sites: 1 + (options.settlements ?? 1),
        food: { tiles: VILLAGE.tiles, most: VILLAGE.most, least: VILLAGE.least },
        founders: VILLAGE.founders,
        foodPerFounder: VILLAGE.foodPerFounder,
      },
    };

    this.items = new Map((itemsData as unknown as { items: ItemDef[] }).items.map((i) => [i.id, i]));
    checkSurvival(survival, this.items);
    this.worldData = { seed, chunkWidthTiles: 16, walkArea: this.walkArea };
    this.sites = makeSites(plan, seed, FIELD, { makeGenerator, rollAt, featureSpot });
    this.foodSpots = this.sites.flatMap((s) => s.food);
    this.kit = {
      looks: { pixels: () => HEART, frameWidth: () => 8, canLie: () => true, drawn: () => new Set(), bounds: () => ({ x: 0, y: 0, w: 8, h: 16 }) },
      life: lifeData as unknown as LifeConfig,
      minds,
      social: social as unknown as { min: number; max: number },
    };
    const kind = (name: string): NpcData => ({ name, says: [], texture: PERSON, x: 0, y: 0, speed: 12, wander: 40, pauseMs: [800, 3000] });
    this.currentStage = { id: FIELD.id, name: FIELD.name, widthChunks: 8, npcs: [] };
    const families = this.found(plan, kind);

    this.clock = new DayClock(time.clock.newDayAt, Date.UTC(2001, 2, 1, 6), time.clock.yearDays);
    const notes = this.notes;
    const clock = this.clock;
    this.chat = {
      notes,
      note: (text, who = []) => {
        notes.push({ day: clock.day, time: clock.timeText(time.clock.stepMinutes), text, who });
        this.worldEvents.emit('note', text, who);
      },
      characterSay: () => {},
      ask: () => {},
    };
    this.skills = new Skills(skills);
    this.growth = new FoodGrowth(survival.growth, this.clock, this, (s) => this.farming.overBush(s).grows, () => 1, (s) => this.farming.overBush(s).loses, (s, share) => this.farming.dateOver(s, share));
    // (Before the minds that forget: who was whose decides who has a store when its keeper dies.)
    this.farming = new Farming(farmingData as unknown as FarmingData, this.clock, this, {
      items: this.items,
      values: (npc) => this.social.valuesOf(npc),
      hungry: (npc) => this.needs.get(npc)?.hungry ?? false,
      wild: (npc, far = 1) => this.nearestFood(npc, { x: npc.data.x, y: npc.data.y, radius: VILLAGE_WALK * far }, (s) => !this.takenFirst(npc, s)),
      pick: (npc, spot) => {
        if (!this.harvest(spot)) return 0;
        this.skills.did(npc, 'FORAGING', spot.texture);
        return this.farming.hooks.worth(spot);
      },
      eatsADay: (npc) => (npc.life.max * survival.hunger.drain * DAY_STEPS * STEP_MS) / survival.hunger.drainEveryMs,
      burn: (npc, hours) => this.needs.get(npc)?.burn((hours * 3_600_000 * survival.hunger.drain) / survival.hunger.drainEveryMs),
      worth: (spot) => {
        const from = survival.food.sources[spot.texture];
        return from.amount * (this.items.get(from.item)?.heal ?? 0);
      },
      bond: minds.family?.bond ?? 0,
      hateAt: social.hateAt,
      guilt: (npc) => {
        const act = this.social.acts?.enabled ? this.social.acts.acts[hard.choices.steal.act] : null;
        return act ? Math.max(0, -approval(act, this.social.valuesOf(npc))) * hard.guilt : 0;
      },
      firm: (npc) => this.social.firmness(npc),
      saw: (npc) => this.social.watchers(hard.choices.steal.act, npc, [npc]),
      soil: (x, y) => this.growth.soil({ texture: 'field', x, y }),
      remember: (npc, about, kind, ev) => this.social.ofStores(npc, about, kind, ev),
      month: () => new Date(this.clock.now).getUTCMonth() + 1,
      dayOfYear: () => {
        const d = new Date(this.clock.now);
        return Math.min(364, Math.floor((this.clock.now - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86_400_000));
      },
      alone: (npc) => this.brain.alone(npc),
      spoke: (npc) => this.brain.spoke(npc),
      raised: (npc) => this.population.youngOf(npc).filter((c) => c.carer === npc),
      forChild: (npc) => this.hardTimes.forChild(npc),
      setOut: (goers, ev) => {
        if (!this.settlements.goToPeople(goers, ev)) this.outOfHere(goers, ev);
      },
    });
    this.fields(plan, seed);
    this.farming.shareOut(this.foodSpots);
    this.population = new Population(people, this.clock, this, this.chat);
    this.population.spareNames = NAMES;
    this.population.admits = (at, c) => this.farming.admits(at, c);
    this.population.stranger = () => this.farming.stranger();
    this.population.settles = (npcs, c, v) => this.farming.settles(npcs, c, v);
    // (Strangers who come later take the names nobody here was given.)
    const used = new Set(this.npcs.map((n) => n.data.name));
    this.currentStage.npcs.push(...NAMES.filter((n) => !used.has(n)).map(kind));
    // (Before the minds that forget: whoever is asked to take a child in still knows the one who died.)
    this.raising = new Raising(this.clock, this, (npc) => this.social.valuesOf(npc));
    this.mourning = new Mourning(this.clock, this, (npc) => this.social.valuesOf(npc), (npc) => this.brain.alone(npc));
    this.social = new Social(social, minds, this.clock, this, this.chat, (npc) => !!this.needs.get(npc)?.busy || npc.asleep);
    this.settlements = new Settlements(plan.settlements, survival, this.items, this.clock, this, false, {
      fighting: () => false,
      yourHome: () => this.playerPos,
      asks: (npc, others, at) => this.asksAtDoor(npc, others, at),
      fromSack: (npc) => this.farming.fromSack(this.npcs.find((n) => n.id === npc.journey?.with) ?? npc),
      nowhere: (npcs) => this.outOfHere(npcs, npcs[0].journey?.ev ?? null),
      note: (text, who) => this.chat.note(text, who),
    }, crowd.text as unknown as { reached: string; reachedHungry: string }, this.foodNearby(plan));
    const crowdingAt = (place: Place) => new Crowding(crowd, survival, this.clock, this, this.growth, {
      items: this.items,
      stash: () => null,
      homeSet: () => false,
      bag: () => [],
      you: () => ({ value: 1, max: 1 }),
      yourHome: () => this.playerPos,
      trust: () => 'neutral',
      playerName: '',
      roomIn: () => false,
      stashFor: (npc) => !!this.farming.larder(npc) || !!this.farming.spares(npc),
      mayUseStash: (npc) => !!npc && !!this.farming.storeOf(npc),
      kept: (at) => this.farming.kept(at),
      bread: { short: (npc) => this.farming.short(npc), wouldRaise: (a, b, extra) => this.farming.wouldRaise(a, b, extra) },
      hope: (npc) => this.hardTimes.hope(npc),
      takenFirst: (npc, spot) => this.takenFirst(npc, spot),
      walkOn: (npc, _side, note, hungry) => this.walkOff(npc, note, hungry),
      wanderOff: (npc, _side, note, hungry) => this.walkOff(npc, note, hungry),
      say: () => {},
      note: (text, who) => this.chat.note(text, who),
    }, place);
    for (const place of this.settlements.places) {
      place.crowding = crowdingAt(place);
      place.crowding.population = this.population;
      place.crowding.settlements = this.settlements;
    }
    this.population.crowding = this.settlements.field.crowding;
    this.population.settlements = this.settlements;
    this.settlements.population = this.population;
    this.settlements.refresh(true);
    for (const family of families) this.age(family, people);
    this.population.countYears();
    // (Every grown-up who founded the place brought a sack of grain: one store to a household.)
    for (const { parents, children } of families) this.farming.found([...parents, ...children], parents.length);
    for (const n of this.npcs) if (!this.farming.stores.some((s) => s.keepers.includes(n))) this.farming.found([n], 1);
    this.population.gave = (parent, child, item) => this.social.gave(parent, child, item);
    this.social.mayLove = (a, b) => this.population.mayLove(a, b);
    this.social.on('log', () => this.settlements.heard(this.social.log[this.social.log.length - 1]));

    this.sleep = new Sleep(time.sleep, this.clock);
    const { drainEveryMs } = survival.hunger;
    this.npcs.forEach((npc, i) => this.feed(npc, survival, hard, drainEveryMs - ((i + 1) * drainEveryMs) / (this.npcs.length + 1)));
    this.worldEvents.on('npc-added', (npc: Npc) => this.feed(npc, survival, hard, this.clock.elapsed + drainEveryMs));
    this.worldEvents.on('npc-removed', (npc: Npc) => {
      this.needs.delete(npc);
      this.sleep.forget(npc);
    });

    const brain = brainData as unknown as BrainData;
    this.brain = new Brain(brain, this.clock, (seed ^ hashText(FIELD.id)) >>> 0, {
      others: () => this.npcs,
      idOf: (who) => (who === YOU ? YOU : who.id),
      pos: (who) => (who === YOU ? this.playerPos : who),
      life: (who) => (who === YOU ? this.npcs[0].life : who.life),
      asleep: (who) => who === YOU || who.asleep,
      walking: (npc) => npc.walking,
      out: () => true,
      duties: (who) => this.dutiesOf(who),
      hungry: (who) => who !== YOU && (this.needs.get(who)?.hungry ?? false),
      eating: (who) => who !== YOU && (this.needs.get(who)?.busy ?? false),
      bedtime: (who) => who !== YOU && this.sleep.bedtime(who),
      goingHome: (who) => who !== YOU && this.sleep.goingHome(who, who.walking),
      smithing: () => false,
      armourKeen: () => 0,
      armourWork: () => 0,
      values: (npc) => this.social.valuesOf(npc),
      young: (npc) => this.population.youngOf(npc),
      care: (npc, child) => this.careFor(npc, child),
      before: (npc, child) => this.sharper(npc, child),
      foodFor: (npc) => this.nearestFood(npc, { x: npc.x, y: npc.y, radius: hard.choices.search.radius }, (s) => !this.takenFirst(npc, s)),
      gather: (npc, spot) => this.needs.get(npc)?.gather(spot) ?? false,
      larder: (npc, child) => this.farming.larder(npc, child),
      takeSome: (npc, child) => this.farming.takeSome(npc, child),
      cries: (npc) => this.cries(npc),
      toVisit: (npc) => this.mourning.toVisit(npc),
      shares: (npc, dead) => this.mourning.shares(npc, dead),
      visit: (npc, id) => this.mourning.visit(npc, id),
      spareFood: (npc) => !!npc.pouch?.hasFood && !(this.needs.get(npc)?.hungry ?? false) && !this.keptForChild(npc),
      give: (npc, to, repaid) => {
        const item = npc.pouch?.takeFood();
        if (!item) return false;
        to.pouch?.add(item.id);
        this.social.gave(npc, to, item, 0, repaid);
        return true;
      },
      lookedAfter: (who) => (who === YOU ? 1 : this.settlements.crowdingOf(who).support(who).total),
      fighting: () => false,
      routineWants: () => false,
      socialiseOn: () => false,
      threat: () => null,
      bounds: () => ({ left: -Infinity, right: Infinity, top: -Infinity, bottom: Infinity }),
    }, () => brain.drives);
    this.sleep.may = (who) => this.brain.may(who as Npc, 'sleep');
    this.social.mindLog = this.brain.log;
    this.causes = new Causes(this.brain.log, this.clock, FIELD.id, (id) => {
      const n = this.npcs.find((o) => o.id === id);
      return n ? { x: n.x, y: n.y } : null;
    });
    this.population.causes = this.causes;
    this.raising.causes = this.causes;
    this.mourning.causes = this.causes;
    this.farming.causes = this.causes;
    this.social.mourning = this.mourning;
    for (const place of this.settlements.places) place.crowding.causes = this.causes;
    this.settlements.causes = this.causes;
    this.social.causes = this.causes;
    this.worldEvents.on('npc-removed', (npc: Npc, _left: boolean, cause: GoneCause = 'other') => {
      const death = this.causes.gone(npc, cause);
      this.raising.told(death);
      this.mourning.told(death);
      this.farming.told();
    });
    // (Whose deeds a memory traces back to: with no users in the world, nobody's.)
    this.social.influence = new Influence(influenceData as unknown as InfluenceData, {
      owner: () => null,
      users: () => [],
      people: () => this.npcs,
      now: () => this.clock.elapsed,
      event: (id) => this.brain.log.find(id),
    }, social.max ?? 10);

    const night = time.night;
    this.social.acts = acts as unknown as ActsData;
    this.social.darkness = () => darknessAt(this.clock.hour, night) / Math.max(0.01, night.alpha);
    this.social.random = () => this.brain.random();
    this.social.firmness = (npc, value) => {
      const base = firmness(minds.firmness, npc.birth === null ? null : this.clock.yearsSince(npc.birth), npc.life.value / Math.max(1, npc.life.max), this.brain.mood(npc));
      const tag = value && this.upbringing.tagged(npc, value) ? minds.growing.effects.firm : 0;
      return Math.min(1, Math.max(minds.firmness.min, base - this.upbringing.shock(npc) + tag));
    };
    this.social.talkative = (a, b) => 1 + Math.max(this.brain.alone(a), this.brain.alone(b));
    this.social.kept = (npc, other) => this.keptForChild(npc, other);
    this.mourning.kept = (npc) => this.keptForChild(npc);
    this.social.petty = (npc) => pettiness(this.social.valuesOf(npc), this.social.firmness(npc), this.brain.mood(npc));
    this.population.arrived = (npc) => this.social.newcomer(npc);
    this.upbringing = new Upbringing(minds.growing, this.clock, this, this.chat, {
      values: (npc) => this.social.valuesOf(npc),
      playerValues: () => minds.values.player,
      playerName: '',
      playerPos: () => this.playerPos,
      firmness: (npc, value) => this.social.firmness(npc, value),
      moment: (npc, d) =>
        void this.causes.event('growth-moment', npc.id, d.tag ?? 'NO TAG', {
          detail: { tag: d.tag, value: d.value, values: { ...d.values }, had: [...d.had], by: d.by } as unknown as EventDetail,
        }),
    });
    this.social.upbringing = this.upbringing;
    this.social.on('moment', (a: Npc | typeof YOU, b: Npc | typeof YOU) => {
      this.brain.moment(a, b);
      this.upbringing.moment(a, b);
      this.skills.did(a, 'TALKING', 'moment');
      if (a !== YOU && b !== YOU) this.farming.talked(a, b);
    });
    this.social.on('gave-food', (giver: Npc | typeof YOU, to: Npc | typeof YOU) => {
      const own = giver !== YOU && to !== YOU && to.parents.includes(giver.data.name) && this.population.isYoung(to);
      this.skills.did(giver, 'CARING', own ? 'fed_young' : 'gave_food');
    });

    this.hardTimes = new HardTimes(hard, this.clock, {
      others: () => this.npcs,
      area: (npc) => this.settlements.placeOf(npc).area(this),
      hateAt: social.hateAt,
      items: this.items,
      inReach: (npc) => this.settlements.crowdingOf(npc).foodInReach(npc),
      foodNear: (npc, radius) => this.nearestFood(npc, { x: npc.x, y: npc.y, radius }, (s) => !this.takenFirst(npc, s)),
      hasFood: (spot) => this.hasFood(spot),
      gather: (npc, spot) => this.needs.get(npc)?.gather(spot) ?? false,
      eating: (npc) => this.needs.get(npc)?.busy ?? false,
      hungry: (npc) => this.needs.get(npc)?.hungry ?? false,
      spareAt: (npc, x) => this.settlements.crowdingOf(npc).spareAtLastCount(x),
      values: (npc) => this.social.valuesOf(npc),
      act: (id) => (this.social.acts?.enabled ? (this.social.acts.acts[id] ?? null) : null),
      watchers: (id, at, skip) => this.social.watchers(id, at, skip),
      sees: (id, pos, at) => this.social.sees(id, pos, at),
      playerName: '',
      giftLikes: (id) => {
        const item = this.items.get(id);
        return item ? this.social.giftLikes(item) : 0;
      },
      family: (a, b) => a.parents.includes(b.data.name) || b.parents.includes(a.data.name) || a.parents.some((p) => b.parents.includes(p)) || a.partner === b,
      young: (npc) => this.population.youngOf(npc),
      care: (npc, child) => this.careFor(npc, child),
      // (Food for it the usual way: on a bush by the door, or out of a store it may be fed from.)
      childInReach: (npc, child) => !!this.nearestFood(npc, { x: npc.data.x, y: npc.data.y, radius: survival.hunger.npcSearchRadius }, (s) => !this.takenFirst(npc, s)) || !!this.farming.larder(npc, child) || !!this.farming.spares(npc),
      weighsChild: (giver) => (farmingData.join.life * Math.max(0, this.social.valuesOf(giver).LIFE)) / 100,
      sharper: (npc, child) => this.sharper(npc, child),
      kept: (npc, other) => this.keptForChild(npc, other),
      canGive: (keeper, asker) => this.farming.canGive(keeper, asker),
      canSpare: (keeper, asker) => this.farming.canSpare(keeper, asker),
      handOut: (keeper, asker) => this.farming.handOut(keeper, asker),
      rationed: (npc, child) => this.farming.rationed(npc, child),
      breakRation: (npc, child, sooner) => this.farming.breakRation(npc, child, sooner),
      countedIn: (npc) => this.mourning.countedIn(npc).map((d) => d.name),
      stash: (npc) => {
        const s = this.farming.storeToRob(npc, hard.choices.steal.radius);
        return s && { x: s.x, y: s.y, food: this.farming.holds(s), of: this.farming.keeperAt(s) };
      },
      stashReach: hard.choices.steal.radius,
      mayUseStash: () => false,
      stealFromStash: (npc) => {
        const s = this.farming.storeToRob(npc, hard.choices.steal.radius);
        return s && this.farming.rob(npc, s);
      },
      you: () => null,
      wouldYouGive: () => 0,
      askYou: () => {},
      plead: (asker, giver, chance, fetch, child) => this.social.askFor(asker, giver, chance, fetch, child),
      traded: (asker, giver, thing, food, child) => this.social.traded(asker, giver, thing, food, child),
      refusedTrade: (asker, giver, thing, child) => this.social.refusedTrade(asker, giver, thing, child),
      stole: (thief, victim, item, at, why) => this.social.stole(thief, victim, item, at, hard.choices.steal.caught, why),
      gave: (giver, to, item) => this.social.gave(giver, to, item),
      bandMates: (a, b, by) => this.social.bandMates(a, b, by),
      random: () => this.brain.random(),
      say: () => {},
      note: (text, who) => this.chat.note(text, who),
    });
    this.brain.hard = this.hardTimes;
    this.brain.land = this.farming;
    // (Someone gone is forgotten everywhere: nobody stays in a band with the dead.)
    this.worldEvents.on('npc-removed', (npc: Npc) => {
      this.brain.forget(npc);
      this.social.forgetAsked(npc);
      this.hardTimes.forget(npc);
    });
    this.rolls = worldRandomState();
    setWorldRandomState(before);
  }

  // ---------- time ----------

  /** Moves the whole village on by a number of minutes. */
  step(minutes = 1): void {
    const before = worldRandomState();
    setWorldRandomState(this.rolls);
    for (let i = 0; i < minutes; i++) this.minute();
    this.rolls = worldRandomState();
    setWorldRandomState(before);
  }

  // One minute, the systems in the game's own order (its World.step, without those that stayed behind).
  private minute(): void {
    this.worldTime += STEP_MS;
    for (const npc of this.npcs) if (!isBaby(npc)) npc.update(this.worldTime, STEP_MS);
    this.raising.update();
    for (const npc of this.npcs) if (!npc.journey && !isBaby(npc)) this.skills.walked(npc, FIELD.id, npc.path, npc.ground);
    this.clock.update(STEP_MS);
    this.brain.update();
    for (const [npc, n] of [...this.needs]) {
      n.held = !!npc.journey;
      n.fedByHand = isSmall(npc);
      n.autonomous = this.brain.may(npc, 'eat') !== false;
      n.update();
      npc.busy = n.busy || n.held || this.brain.busy(npc) || !!npc.journey;
      npc.activity = n.activity ?? this.settlements.activity(npc) ?? this.brain.activity(npc) ?? (this.sleep.goingHome(npc, npc.walking) ? 'home' : null);
      if (npc.life.value <= 0) this.population.starved(npc);
    }
    this.hardTimes.update();
    this.settlements.update();
    for (const npc of [...this.npcs]) if (!isBaby(npc)) this.sleep.update(npc, undefined, false, this.homingOf(npc));
    this.growth.update();
    this.farming.update();
    this.population.update();
    this.upbringing.update();
    this.mourning.update();
    this.social.update();
    this.settlements.travelOn(STEP_MS);
  }

  // ---------- who is here ----------

  get others(): readonly Npc[] {
    return this.npcs;
  }

  get everyone(): readonly Npc[] {
    return this.npcs;
  }

  addNpc(data: NpcData, id?: string): Npc {
    const npc = new Npc(this.kit, data, this.worldData);
    npc.id = id && !this.npcs.some((n) => n.id === id) ? id : `p${this.nextId++}`;
    this.npcs.push(npc);
    this.worldEvents.emit('npc-added', npc);
    return npc;
  }

  removeNpc(npc: Npc, left = false, cause: GoneCause = 'other'): void {
    this.npcs = this.npcs.filter((n) => n !== npc);
    this.worldEvents.emit('npc-removed', npc, left, cause);
  }

  // A founding family's ages (population.json foundersYears): the parents', then their children's, the eldest first. No child
  // is older than its younger parent less love's age and a pregnancy, and no two were born closer than two births can be.
  private age({ parents, children }: { parents: Npc[]; children: Npc[] }, people: PopulationData): void {
    const { love, foundersYears } = people;
    for (const p of parents) p.birth = this.population.adultBirth(foundersYears.parents);
    if (!children.length) return;
    const apart = (love.betweenMs ?? 0) + (love.pregnancyMs ?? 0);
    const now = this.clock.now;
    const yearMs = this.clock.yearDays * DAY_STEPS * STEP_MS;
    const eldest = Math.max(...parents.map((p) => p.birth!)) + love.minYears * yearMs + (love.pregnancyMs ?? 0);
    const births = children.map(() => this.population.adultBirth(foundersYears.children)).sort((a, b) => a - b);
    // (From the youngest back: each at least that much older than the next, and all of them after the eldest may be.)
    for (let i = births.length - 1; i >= 0; i--) births[i] = Math.min(births[i], i === births.length - 1 ? now : births[i + 1] - apart);
    births[0] = Math.max(births[0], eldest);
    for (let i = 1; i < births.length; i++) births[i] = Math.min(now, Math.max(births[i], births[i - 1] + apart));
    children.forEach((c, i) => {
      c.birth = births[i];
      c.carer = parents[i % parents.length];
    });
    for (const p of parents) p.lastBirth = births[births.length - 1];
  }

  // The ground that could be tilled round each settlement (squares of land with nothing growing that would have to be felled or
  // rolled away), its wild grass, and the weather it lies under.
  private fields(plan: SiteGeneration, seed: number): void {
    const { tiles, reach } = this.farming.data.strip;
    const ground = makeGenerator(plan, seed);
    const inTheWay = ['tree', 'dead_tree', 'apple_tree', 'berry_bush', 'rock'];
    this.sites.forEach((site, k) => {
      if (site.field) return;
      const [cx, cy, n] = [Math.floor(site.x / plan.tile), Math.floor(site.y / plan.tile), Math.floor(reach / plan.tile)];
      const strips: { x: number; y: number }[] = [];
      const tufts: { x: number; y: number }[] = [];
      for (let y = -n; y < n; y += tiles)
        for (let x = -n; x < n; x += tiles) {
          const all = Array.from({ length: tiles * tiles }, (_, i) => ground.tile(cx + x + (i % tiles), cy + y + Math.floor(i / tiles)));
          for (const t of all) if (t.feature === this.farming.data.wild.feature) tufts.push(featureSpot(t.x, t.y));
          if (all.every((t) => t.surface === 'land' && !inTheWay.includes(t.feature ?? ''))) strips.push({ x: (cx + x + tiles / 2) * plan.tile, y: (cy + y + tiles / 2) * plan.tile });
        }
      const { temperature, humidity } = ground.tile(cx, cy);
      this.farming.addLand(site.id, site, strips, tufts, new Sky(this.farming.data.sky, (seed ^ hashText(`sky ${k}`)) >>> 0, { temperature, humidity }));
    });
  }

  // The founding families, as the game founds them: two parents, their children, then neighbours; no more than
  // the food can feed. Everyone gets a name of their own.
  private found(plan: SiteGeneration, kind: (name: string) => NpcData): { parents: Npc[]; children: Npc[] }[] {
    const s = plan.settlements;
    const names = NAMES.map((name, i) => ({ name, at: rollAt(this.seed, s.salt + 40, i, 0) })).sort((a, b) => a.at - b.at || (a.name < b.name ? -1 : 1));
    const families: { parents: Npc[]; children: Npc[] }[] = [];
    let named = 0;
    this.sites.forEach((site, k) => {
      if (site.field) return;
      const made: Npc[] = [];
      const founders = s.foodPerFounder ? Math.min(s.founders, Math.max(2, Math.floor(site.food.length / s.foodPerFounder))) : s.founders;
      for (let i = 0; i < founders; i++) {
        const roll = (j: number) => rollAt(this.seed, s.salt + 10 + j, k, i);
        const base = names[named % names.length].name;
        const name = named < names.length ? base : `${base} ${1 + Math.floor(named / names.length)}`;
        named++;
        const a = roll(1) * Math.PI * 2;
        const r = s.homes * Math.sqrt(roll(2));
        const npc = new Npc(this.kit, { ...kind(name), x: Math.round(site.x + cos(a) * r), y: Math.round(site.y + sin(a) * r * 0.6) }, this.worldData);
        npc.id = `p${this.nextId++}`;
        made.push(npc);
        this.npcs.push(npc);
      }
      for (let i = 0; i + 1 < made.length; i += VILLAGE.family) {
        const [mother, father, ...rest] = made.slice(i, i + VILLAGE.family);
        const children = rest.slice(0, s.children);
        for (const c of children) c.parents = [mother.data.name, father.data.name];
        mother.children = father.children = children.length;
        [mother.partner, father.partner] = [father, mother];
        families.push({ parents: [mother, father], children });
      }
    });
    return families;
  }

  // Hunger, a pouch and a favourite food for one person.
  private feed(npc: Npc, survival: SurvivalData, hard: HardTimesData, firstDrainMs: number): void {
    const { npcSearchRadius, eatBelow, pouchSize } = survival.hunger;
    const { reach } = survival.food;
    npc.pouch = new Pouch(this.items, pouchSize);
    npc.favourite ??= pick([...this.items.values()].filter((i) => i.food && this.foodSpots.some((s) => survival.food.sources[s.texture]?.item === i.id)))?.id ?? null;
    const near = (radius: number) => () => this.nearestFood(npc, { x: npc.data.x, y: npc.data.y, radius });
    this.needs.set(npc, new Needs(survival, this.clock, this.items, {
      life: npc.life,
      pos: npc,
      get walking() {
        return npc.walking;
      },
      eatBelow,
      walkTo: (x, y) => npc.walkTo(x, y),
      // (Whoever is starving goes as far for a bite as others do to dry some: all over the village's own ground, day or night.)
      findFood: () => near(npcSearchRadius)() ?? this.farming.spares(npc) ?? (this.needs.get(npc)?.starving ? near(VILLAGE_WALK)() : null),
      findFar: near(hard.choices.search.radius),
      explore: () => null,
      standSpot: (spot) => ({ x: spot.x + (npc.x < spot.x ? -reach : reach), y: spot.y }),
      bag: npc.pouch,
      say: () => {},
      harvest: (spot) => this.harvest(spot),
      picked: (source) => this.skills.did(npc, 'FORAGING', source),
      quicker: () => this.skills.quicker(npc, 'FORAGING'),
      ate: () => this.social.witnessEating(npc),
      stash: () => this.farming.larder(npc),
      fromStash: () => this.farming.draw(npc),
      burns: () => this.farming.burns(npc),
      get asleep() {
        return npc.asleep;
      },
      harvestable: (spot) => this.hasFood(spot),
      holdsOff: () => this.providing(npc),
      starving: () => this.causes.blame(npc, 'starved', this.causes.event('starving', npc.id, 'STARVING', { detail: { heart: npc.life.value, of: npc.life.max, ...this.raisedBy(npc) } })),
    }, firstDrainMs));
  }

  // Is a small child it raises too hungry to sleep, by the line it gets up at for itself, and is there food it would give it? Then it's no
  // night for sleeping, whoever it is. And with no food to give, it is up as it would be for its own hunger, which wakes it food or none,
  // when the child's is as much its own as that (HardTimes.forChild).
  private cries(npc: Npc): boolean {
    const wakes = curve(this.hardTimes.data.desperation, this.sleep.data.wakeIfBelow);
    if (this.population.youngOf(npc).some((c) => isSmall(c) && this.hardTimes.wantFor(npc, c) >= wakes)) return true;
    return this.npcs.some((child) => child.carer === npc && isSmall(child) && this.sleep.starving(child) && !child.pouch?.hasFood && (!!npc.pouch?.hasFood || !!this.nearestFood(npc, { x: npc.x, y: npc.y, radius: hardtimes.choices.search.radius }, (s) => !this.takenFirst(npc, s)) || !!this.farming.larder(npc, child)));
  }

  // How far a child's hunger is its carer's, 0-1: how close they are, and whether the carer is one to hold to their own.
  private careFor(npc: Npc, child: Npc): number {
    return Math.min(1, Math.max(0, this.raising.bond(npc, child) + this.social.valuesOf(npc).LOYALTY / 200));
  }

  // Is that child's hunger, as far as it is its carer's, sharper than what the carer has of their own?
  private sharper(npc: Npc, child: Npc): boolean {
    const empty = (n: Npc) => 1 - n.life.value / Math.max(1, n.life.max);
    return empty(child) * this.careFor(npc, child) > empty(npc);
  }

  // Is the food somebody is after a child's just now: they are feeding one, or going the hard way for food, and one of theirs is emptier
  // than they are with nothing on it?
  private providing(npc: Npc): boolean {
    const goal = this.brain.goals(npc)[0];
    if (!goal || goal.duty || (goal.kind !== 'feed' && !(HARD_KINDS as readonly string[]).includes(goal.kind))) return false;
    return this.population.youngOf(npc).some((c) => !c.pouch?.hasFood && this.sharper(npc, c));
  }

  // Who raises a child that has begun to starve, and, where its hunger is not wholly theirs, why not.
  private raisedBy(child: Npc): { by: string; felt: number; short?: string } | null {
    const by = child.carer;
    if (!by) return null;
    const felt = this.careFor(by, child);
    const why = felt >= 1 ? null : this.social.valuesOf(by).LOYALTY < 0 ? 'THEY HOLD LOOSELY TO THEIR OWN' : 'NOT THEIR OWN CHILD';
    return { by: by.data.name, felt: Math.round(felt * 100), ...(why && { short: why }) };
  }

  // Is what it has in hand wanted for a child it raises, whose hunger is its own at all? Then it is no more spare than when it is hungry
  // itself: not to give, share or be asked for. (`to` = who would have it: the child itself may.)
  private keptForChild(npc: Npc, to?: Npc): boolean {
    const { below, older } = (brainData as unknown as BrainData).actions.feed;
    return this.population.youngOf(npc).some((c) => c !== to && !c.pouch?.hasFood && c.life.value < c.life.max * (isSmall(c) ? below : older) && this.careFor(npc, c) > 0);
  }

  private dutiesOf(who: Npc | typeof YOU): DutyNow[] {
    return who !== YOU && this.settlements.activity(who) ? [{ kind: 'leave' }] : [];
  }

  // Nowhere else to live: whoever leaves goes out of the village's world for good.
  private walkOff(npc: Npc, note: string, hungry: boolean): void {
    this.chat.note(note.replace('{name}', npc.data.name), [npc.data.name]);
    this.removeNpc(npc, true, hungry ? 'hungry' : 'left');
  }

  // Those who shut their door, with no other in this world to knock at: what becomes of them isn't known here. (The small ones first: nobody
  // is asked to take in a child that goes along.)
  private outOfHere(goers: readonly Npc[], ev: number | null): void {
    for (const n of [...goers].sort((a, b) => (a.years ?? 99) - (b.years ?? 99))) {
      if (!this.npcs.includes(n)) continue;
      if (ev !== null) this.causes.blame(n, 'left', ev);
      this.removeNpc(n, true, 'left');
    }
  }

  // They came to another door, as strangers, and ask as strangers do.
  private asksAtDoor(npc: Npc, others: Npc[], at: { x: number; y: number }): boolean {
    const c = this.farming.callerOf(npc, others);
    const v = this.farming.admits(at, c);
    const detail = { ...this.population.atDoor(v, c), name: npc.data.name };
    if (v && !v.yes) {
      this.population.stats.sentOn++;
      this.causes.event('sent-on', v.by.id, v.why, { target: npc.id, causedBy: npc.journey?.ev ?? null, detail });
      return false;
    }
    // (Its home is here from this moment: so is the store its sack becomes.)
    [npc.data.x, npc.data.y] = [Math.round(at.x), Math.round(at.y)];
    this.causes.event('taken-in', npc.id, v?.why ?? 'NOBODY TO ASK', { target: v?.by.id, causedBy: npc.journey?.ev ?? null, detail });
    this.farming.settles([npc, ...others], c, v);
    return true;
  }

  private homingOf(npc: Npc): Homing {
    let h = this.homings.get(npc);
    if (!h) {
      h = {
        get home() {
          return { x: npc.data.x, y: npc.data.y };
        },
        pos: npc,
        get walking() {
          return npc.walking;
        },
        walkTo: (x, y) => npc.walkTo(x, y),
      };
      this.homings.set(npc, h);
    }
    return h;
  }

  // ---------- the food ----------

  hasFood(spot: Spot): boolean {
    return !this.empty.has(spot);
  }

  setFood(spot: Spot, food: boolean): void {
    if (food) this.empty.delete(spot);
    else this.empty.add(spot);
  }

  harvest(spot: Spot): boolean {
    if (!this.hasFood(spot)) return false;
    this.setFood(spot, false);
    this.worldEvents.emit('food-picked', spot);
    return true;
  }

  nearestFood(from: { x: number; y: number }, area?: { x: number; y: number; radius: number }, counts?: (spot: Spot) => boolean): Spot | null {
    let best: Spot | null = null;
    let least = Infinity;
    for (const s of this.foodSpots) {
      if (area && (Math.abs(s.x - area.x) > area.radius || Math.abs(s.y - area.y) > area.radius)) continue;
      if (this.empty.has(s) || (counts && !counts(s))) continue;
      const d = hypot(s.x - from.x, s.y - from.y);
      if (d < least) [best, least] = [s, d];
    }
    return best;
  }

  // Someone nearer is already on the way to that food.
  private takenFirst(npc: Npc, spot: Spot): boolean {
    const d = hypot(npc.x - spot.x, npc.y - spot.y);
    for (const [other, needs] of this.needs) if (other !== npc && needs.foodSpot === spot && hypot(other.x - spot.x, other.y - spot.y) < d) return true;
    return false;
  }

  // The wild food a traveller passes, read off the generated ground.
  private foodNearby(plan: SiteGeneration): (x: number, y: number, tiles: number) => string | null {
    const ground = makeGenerator(plan, this.seed);
    return (x, y, tiles) => {
      const tx = Math.floor(x / plan.tile);
      const ty = Math.floor(y / plan.tile);
      for (let dy = -tiles; dy <= tiles; dy++)
        for (let dx = -tiles; dx <= tiles; dx++) {
          const t = ground.tile(tx + dx, ty + dy);
          if (t.food && t.surface === 'land' && t.feature) return t.feature;
        }
      return null;
    };
  }

  // ---------- the ground ----------

  onField(x: number, y: number): boolean {
    return x >= 0 && x <= this.stageWidth && y >= this.walkArea.top && y <= this.walkArea.bottom;
  }

  staying(_from: { x: number; y: number }, x: number, y: number): { x: number; y: number } {
    return { x, y };
  }

  noteStanding(): void {}

  stageAt(x: number, y: number): { id: string; name: string } {
    const site = this.sites.find((s) => hypot(s.x - x, s.y - y) <= s.radius);
    return site ? { id: site.id, name: site.name } : { id: FIELD.id, name: FIELD.name };
  }
}
