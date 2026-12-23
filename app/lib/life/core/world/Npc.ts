import { hypot } from '../sim/steady';
import { Life } from '../life/Life';
import { LifeConfig } from '../life/lifeMath';
import type { Pouch } from '../sim/Pouch';
import { Memories, MindsData, YOU } from '../sim/Memories';
import { holds, isSmall } from '../sim/ages';
import type { Dead } from '../sim/Mourning';
import type { LandMind, Sack } from '../sim/Farming';
import type { Values } from '../sim/Values';
import type { SkillRecord } from '../sim/Skills';
import type { InfluenceWipe } from '../sim/Influence';
import type { Deference, DreamIdea, DreamRecord, NudgeRecord } from '../shapes';
import type { Standing } from '../shapes';
import type { CreatorOrder } from '../shapes';
import type { Journey } from '../sim/Settlements';
import type { ArmourPiece, Material } from '../shapes';
import type { Activity } from '../shapes';
import { NpcData, WorldData } from '../shapes';
import { MAX_STEP_MS } from '../sim/FrameTime';
import { worldRandom } from '../sim/worldRandom';
import { between, Drawn, Looks, Pose } from './Drawn';

// How far (px) the one it loves can be from its home and still be wandered near (further than a settlement is wide).
const PARTNER_NEAR = 4096;

// How far (px) a small child strays from whoever raises it.
const BESIDE = 16;

// What a character has set out to do (see Npc.quest).
export type Quest = 'baby' | 'ally' | 'home' | null;

// A child on the way (population.json love.pregnancyMs): who with (the other parent's name, kept even if it goes),
// when it was conceived and when it's due (on the world's calendar, like the clock's `now`), the child as it was
// worked out then (a mix of both parents) and the heart pixels its parents gave it.
export interface Pregnancy {
  with: string;
  conceived: number;
  due: number;
  child: NpcData;
  gift: number;
  ev?: number; // the `expecting` event in the event log (Causes.ts): the birth points back at it
}

// Growing up (minds.json growing; src/sim/Upbringing.ts): who raised it (weights by name: time spent near them while
// it was little), the tags its strongest leanings hardened into, and how many growth moments it has had.
export interface Growth {
  raised: Record<string, number>;
  tags: string[];
  moments: number;
}

// When a character was born or arrived: the day number (DAY n) and, since game time became real time, the date and
// time (`at`, the clock's `now`). `arrived` = it wandered in, it wasn't born here. (Its age counts from Npc.birth.)
export interface Born {
  day: number;
  arrived: boolean;
  at?: number;
}

// What every character record is made with (once, by MainScene): what it needs to know about its art (Looks), and the
// data files its heart and memories are set up from.
export interface CharacterKit {
  looks: Looks;
  life: LifeConfig;
  minds: MindsData;
  social: { min: number; max: number };
}

// Another character on the field: plain data the rules change (step 15: characters are data). It walks to a random
// spot near where it started, waits a moment, and repeats. Its sprite is made and kept by the drawing side
// (src/view/SpriteView.ts), which reads x, y, flipX, texture and pose once a frame and never writes them. Its depth
// is its y, so it passes in front of or behind things depending on how close it is.
export class Npc implements Drawn {
  x: number;
  y: number;
  flipX = false;
  pose: Pose = 'stand';
  readonly life: Life; // a default character's heart: one pink pixel per pixel it is drawn with, nothing extra
  private target: { x: number; y: number } | null = null;
  private wandering = false; // the target is a spot it chose to wander to (not one it was sent to: walkTo)
  // Where it went in the last step: the x, y of where it started, of each spot it turned at, and where it ended (so
  // what it walked over can be noticed, like pixels it picks up on the way: NpcSmithing.ts), even in a big step.
  readonly path: number[] = [];
  private waitUntil = 0;
  // Who it is, for good (its name can be taken by someone else: a newcomer gets a number): given by MainScene when it
  // first comes into the world ('plains-12': the stage it first came into and a count there), saved, and kept
  // wherever it goes (another stage, out in the world). The minds' event log knows characters by it (MindLog.ts).
  id = '';
  busy = false; // set while it's doing something on purpose (e.g. getting food): no wandering off
  pouch: Pouch | null = null; // spare food (given by the HUD when it gets hungry like everyone else)
  things: string[] = []; // what else it carries, apart from food (item ids: coins, a potion...: src/sim/Things.ts)
  // What it remembers about the others and about the player's character, which is what it thinks of them
  // (src/sim/Memories.ts): see impressionOf, impressions and opinionOfPlayer.
  readonly memories: Memories;
  values: Values | null = null;
  valuesBase: Values | null = null; // where a grown-up's values settled (Upbringing's anchor: what it learns is pulled back towards it; saved) // what it holds right or wrong (Values.ts; given the first time it's needed: Social.valuesOf)
  partner: Npc | null = null; // the one it's in love with: it stays near them
  favourite: string | null = null; // the food it likes best (an item id): it barters other food for it (see Social.ts)
  hopping = false; // jumping up and down (for joy)
  asleep = false; // lying down asleep (see src/sim/Sleep.ts): it doesn't move until it wakes up
  activity: Activity | null = null; // what it's busy doing (set by the HUD from its needs), for the hover box
  // Its story, for the Info view: the day it was born or arrived (null = here from the start), its parents' names
  // (none = it wandered in, or was here from the start), and how many children it has had.
  born: Born | null = null;
  // Its date of birth, on the world's calendar (like the clock's `now`): its age counts from it, one day a day
  // (DayClock.age). Grown-ups come in at a random adult age, children start at 0 (see Population.ts).
  birth: number | null = null;
  // Its age in whole years, as of this minute (kept by Population from `birth`; null = a grown-up of unknown age): what it
  // can do goes by it (src/sim/ages.ts).
  years: number | null = null;
  // Under 13: who raises it (Raising.ts), who carries it while it's a baby and has it beside them until it's five. null =
  // nobody has it.
  carer: Npc | null = null;
  dead: Dead[] = []; // the dead it is still bound to (Mourning.ts)
  land: LandMind | null = null; // what it knows, believes and fears about growing food (Farming.ts; given the first time it's asked)
  lastBirth: number | null = null; // when it last had a child (on the world's calendar), whoever carried it
  parents: string[] = [];
  children = 0;
  // A child on the way (Population.ts: one of a couple carries it, and gives birth wherever it is when it's due).
  pregnant: Pregnancy | null = null;
  // Growing up (MINDS.md step 4, src/sim/Upbringing.ts): who raised it (moments near each one, by name), the tags its
  // strongest leanings hardened into at its growth moments, and how many growth moments it has had. null = none yet.
  growth: Growth | null = null;
  held = false; // kept standing where it is (e.g. chatting with the player's character): no wandering off
  napUntil?: number; // game time: a nap during the day lasts until then (see Sleep.ts)
  // Armour (see src/armour/NpcSmithing.ts): the cloth and metal pixels it carries, how many it has picked up today
  // (at most as many a day as it is drawn with), the armour it wears, how keen it is on armour by nature (0-1), and
  // how frightened it is (0-1: someone died near it lately). Its armour slows it down (never below minSpeed).
  pixels: Record<Material, number> = { cloth: 0, metal: 0 };
  picked = { day: 0, n: 0 };
  armour: ArmourPiece | null = null;
  ambition = 0;
  fright = 0;
  slow = 0;
  minSpeed = 0;
  // Your character's bonds (src/sim/Bonds.ts): a roll that decides, once and for all, whether it can have a spark for
  // your character (below spark.chance in social.json), and what it has set out to do (src/sim/BabyRun.ts): baby = it
  // heads for the baby; ally = it helps the one going for the baby (questWith); home = it walks back home after; null = nothing.
  sparkRoll = worldRandom();
  quest: Quest = null;
  band: string | null = null; // in hard times, the band it joined up with: the id of the one who started it (HardTimes.ts)
  // What it has grown skilled at by doing (src/sim/Skills.ts, skills.json): each skill's xp and how many times it did
  // each thing that taught it; and the ground it has seen (FINDING: the squares it has walked into, by stage).
  skills: SkillRecord = {};
  ground: Record<string, 1> = {};
  // Users' influence over it that was wiped out (src/sim/Influence.ts, influence.json wipes): for whom, which types,
  // up to when, and why.
  wipes: InfluenceWipe[] = [];
  // Users' dreams (src/sim/Dreams.ts, dreams.json inWorld): those it was given, what it took from them and is still
  // weighing, what it has tried that isn't everyday (how creative it is), and when it put a user's idea above its own.
  dreams: DreamRecord[] = [];
  ideas: DreamIdea[] = [];
  tried: string[] = [];
  deference: Deference[] = [];
  nudgeLog: NudgeRecord[] = []; // users' nudges (step 26: nudges.json): what each was towards, and how it ended
  owner: string | null = null; // the user it's a creator character of (step 27: Control.ts; null = an ordinary character)
  creatorOrder: CreatorOrder | null = null; // an order its user gave it, being carried out (Control.ts)
  questWith: string | null = null;
  questFor: string | null = null; // the user whose baby run it's on (step 29: UserRuns.ts; null = the old spark run, or none)
  // The figure from the website's character creator it is (step 29: a baby run brought it; null = an ordinary character).
  creator: { characterId: string; version: number } | null = null;
  // One of your own characters (src/sim/Party.ts), and whether it's engaged (the world window follows it).
  yours = false;
  engaged = false;
  starred = false; // one of your favourites (starred in People, listed first)
  order: Standing | null = null; // one of yours: what you told it to do (src/sim/PartyOrders.ts)
  // Sent somewhere by a devSend wish (World.ts: Dev Tools' SEND): where, and, once there, until when it stays.
  sent: { x: number; y: number; until: number | null } | null = null;
  // The settlement its home is in (step 33: worked out from its home by Settlements.ts; null = it has none, on the road)
  // and, on its way to live in another one, its journey.
  settlement: string | null = null;
  journey: Journey | null = null;
  sack: Sack | null = null; // what it took along when it shut its door (Farming.ts)
  // Simulated coarsely (src/sim/Tiers.ts): nobody's watching where it lives, so the per-step rules leave it out, and it
  // has a plain goal instead of walking anywhere.
  coarse = false;
  coarseGoal: string | null = null;
  private shownAsleep = false; // it's lying down (its pose is sleep)
  private trueForm: { texture: string; hostility: number } | null = null; // a monster showing what it really is

  constructor(
    private kit: CharacterKit,
    readonly data: NpcData,
    private world: WorldData,
  ) {
    this.x = data.x;
    this.y = data.y;
    this.life = new Life(kit.life, kit.looks.pixels(data.texture), { purple: 0, gold: 0, brown: 0, silver: 0 });
    this.memories = new Memories(kit.minds, kit.social);
    this.memories.may = (kind, value) => holds(this, value, kind === 'parent');
  }

  // Its picture right now: its own look, or (a monster showing itself) its true form.
  get texture(): string {
    return this.trueForm ? this.trueForm.texture : this.data.texture;
  }

  // How wide its frame is (px).
  get width(): number {
    return this.kit.looks.frameWidth(this.data.texture);
  }

  // Is it walking somewhere right now (rather than standing and waiting)?
  get walking(): boolean {
    return this.target !== null;
  }

  // Where it's walking to (null = standing).
  get goal(): { x: number; y: number } | null {
    return this.target;
  }

  // How fast it walks (px per second): its kind's speed, slower in armour.
  get speed(): number {
    return this.slow > 0 ? Math.max(Math.min(this.minSpeed, this.data.speed), this.data.speed - this.slow) : this.data.speed;
  }

  // Lying down asleep, drawn with its sleep animation (so whatever it wears lies down too).
  get lying(): boolean {
    return this.shownAsleep && this.kit.looks.canLie(this.data.texture);
  }

  // A monster showing its true form (it looks like something else for now).
  get revealed(): boolean {
    return this.trueForm !== null;
  }

  // Sends it somewhere on purpose (e.g. to food), instead of wandering: anywhere on the plane (step 32: no edges).
  // Being sent somewhere wakes it up.
  walkTo(x: number, y: number): void {
    this.asleep = false;
    this.wandering = false;
    this.target = { x: Math.round(x), y: Math.round(y) };
  }

  // Sets it down at x, y without walking (knocked back, pulled by a black hole, put at its home when it comes in).
  place(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }

  // Turns it to face world x.
  face(x: number): void {
    if (Math.abs(x - this.x) > 0.5) this.flipX = x < this.x;
  }

  // How hostile it looks (0-1): a monster in disguise looks as friendly as its data says, until it shows itself.
  get hostility(): number {
    return this.trueForm ? this.trueForm.hostility : (this.data.hostility ?? 0);
  }

  // A monster shows its true form (a one-frame picture), or (null) goes back to looking like a person.
  reveal(form: { texture: string; hostility: number } | null): void {
    this.trueForm = form;
    if (!form) this.pose = 'stand';
  }

  // It looks different from now on (your child growing up: src/sim/GrowingUp.ts): its picture and animations, and its
  // heart, which has one pink pixel for every pixel it's drawn with, so it grows with it (keeping the share it has).
  setLook(texture: string): void {
    this.data.texture = texture;
    this.shownAsleep = false; // asleep, it lies down again in its new look (update)
    this.pose = 'stand';
    this.life.regrow(this.kit.looks.pixels(texture));
  }

  // What it thinks of `other` (+ liked, - disliked; 0 = no memories of them): the sum of its memories about them.
  impressionOf(other: Npc): number {
    return this.memories.opinion(other);
  }

  // What it thinks of each other character it remembers.
  get impressions(): ReadonlyMap<Npc, number> {
    return this.memories.others();
  }

  // What it thinks of the player's character (+ liked, - disliked), from its memories of it.
  get opinionOfPlayer(): number {
    return this.memories.opinion(YOU);
  }

  // It has just got here (the devPlace wish: step 51): it waits its usual pause before wandering on, as on arriving.
  arrived(time: number): void {
    this.waitUntil = time + between(...this.data.pauseMs);
  }

  // Stops where it is (it was walking somewhere).
  stop(): void {
    if (!this.target) return;
    this.target = null;
    if (!this.asleep) this.pose = 'stand';
  }

  update(time: number, delta: number): void {
    this.path.length = 0;
    this.path.push(this.x, this.y);
    // Asleep: lies down (its "sleep" animation, if its art has one) and stays put.
    if (this.asleep) {
      this.target = null;
      this.pose = 'sleep';
      this.shownAsleep = true;
      return;
    }
    if (this.shownAsleep) {
      this.shownAsleep = false;
      this.pose = 'stand';
    }
    if (delta > MAX_STEP_MS) return this.bigStep(time, delta);
    if (!this.target) {
      if (time < this.waitUntil || this.busy || this.held) return;
      this.target = this.wanderSpot();
      this.wandering = true;
    }
    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = hypot(dx, dy);
    const step = (this.speed * delta) / 1000;
    if (dist <= step) {
      this.x = this.target.x;
      this.y = this.target.y;
      this.target = null;
      this.waitUntil = time + between(...this.data.pauseMs);
      this.pose = 'stand';
    } else {
      this.x += (dx / dist) * step;
      this.y += (dy / dist) * step;
      if (Math.abs(dx) > 0.5) this.flipX = dx < 0;
      this.pose = 'walk';
    }
    this.path.push(this.x, this.y);
  }

  // How far it wanders either way: a small child stays beside whoever raises it.
  private get wanders(): number {
    return this.carer && isSmall(this) ? BESIDE : this.data.wander;
  }

  // How far up and down it wanders: over the field's depth if it lives on the field, else around its home.
  private wanderDepth(): { top: number; bottom: number } {
    if (this.carer && isSmall(this)) return { top: this.carer.y - BESIDE, bottom: this.carer.y + BESIDE };
    const { top, bottom } = this.world.walkArea;
    const y = this.data.y;
    return y >= top && y <= bottom ? { top, bottom } : { top: y - this.data.wander, bottom: y + this.data.wander };
  }

  // The x it wanders about: its home's, or the one it loves' while they live nearby (one who has gone to live far away
  // isn't wandered after).
  private get wandersFrom(): number {
    if (this.carer && isSmall(this)) return this.carer.x;
    return this.partner && Math.abs(this.partner.x - this.data.x) <= PARTNER_NEAR ? this.partner.x : this.data.x;
  }

  // Somewhere to wander to: near home, or near the one it loves. That's its choice, not a wall: it can be sent anywhere.
  private wanderSpot(): { x: number; y: number } {
    const { top, bottom } = this.wanderDepth();
    const x = this.wandersFrom;
    const wander = this.wanders;
    return { x: between(x - wander, x + wander), y: between(top, bottom) };
  }

  // A big step (the world running flat out: the year simulator's steps are a minute long) is walked a piece at a time,
  // as small steps would walk it: it gets where it was wandering to, waits its pause there and wanders on, all within
  // the step. Sent somewhere (walkTo: to food, home to bed...), it stops once it gets there, for the rest of the step,
  // so whatever sent it there sees it arrive (as in small steps).
  private bigStep(time: number, delta: number): void {
    const speed = this.speed;
    const [shortest, longest] = this.data.pauseMs;
    // Where it may wander to (as wanderSpot: the same rolls), worked out once for the step. (It can wander a dozen
    // times in a minute: this runs often.)
    const { top, bottom } = this.wanderDepth();
    const home = this.wandersFrom;
    const left = home - this.wanders;
    const right = home + this.wanders;
    let { x, y } = this;
    let now = time - delta; // how far into the step it has got (world time)
    let walking = false; // still on its way somewhere at the end of the step
    for (let pieces = 0; pieces < 1000; pieces++) {
      if (!this.target) {
        if (this.busy || this.held || this.waitUntil >= time) break;
        now = Math.max(now, this.waitUntil); // its pause is over
        this.target = { x: between(left, right), y: between(top, bottom) };
        this.wandering = true;
      }
      const dx = this.target.x - x;
      const dy = this.target.y - y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const reach = (speed * (time - now)) / 1000;
      if (Math.abs(dx) > 0.5) this.flipX = dx < 0;
      if (dist > reach) {
        x += (dx / dist) * reach;
        y += (dy / dist) * reach;
        walking = true;
        break;
      }
      x = this.target.x;
      y = this.target.y;
      this.path.push(x, y);
      this.target = null;
      now += speed > 0 ? (dist / speed) * 1000 : 0; // when it got there
      this.waitUntil = now + between(shortest, longest);
      if (!this.wandering) break; // it was sent here: it stays for the rest of the step
    }
    this.x = x;
    this.y = y;
    this.pose = walking ? 'walk' : 'stand';
    this.path.push(x, y);
  }
}
