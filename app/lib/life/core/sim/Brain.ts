import { hypot, pow } from './steady';
import type { Npc } from '../world/Npc';
import { DAY_MS, type DayClock } from './DayClock';
import type { Activity } from '../shapes';
import { MindLog, tickOf, type SavedMindLog } from './MindLog';
import { YOU } from './Memories';
import { Rng } from './Rng';
import { approach, curve, pickBest, score } from './brainMath';
import type { ValueName, Values } from './Values';
import type { Spot } from './Needs';
import type { DreamIdea } from '../shapes';
import type { FieldWork, Store } from './Farming';
import { can, isBaby, isSmall } from './ages';
import type { Dead } from './Mourning';

// Shape of /public/data/brain.json.
export interface BrainData {
  enabled: boolean;
  drives: boolean;
  thinkEveryMs: number;
  minActionMs: number;
  commitBonus: number;
  topWindow: number;
  topMost: number;
  queueMost: number;
  values: { base: number; per: number; baseFor?: Partial<Record<ActionKind, number>>; perFor?: Partial<Record<ActionKind, number>>; actions: Partial<Record<ActionKind, ValueName>> }; // values as considerations
  log: { keep: number };
  duties: Record<DutyKind, { label: string; priority: number }>;
  actions: {
    eat: ActionData;
    sleep: ActionData;
    armour: ActionData & { tryMs: number };
    friend: ActionData & { likedFrom: number; radius: number; near: number; stayMs: number; giveUpMs: number };
    repay: ActionData & { withinMs: number; radius: number; near: number; giveUpMs: number };
    share: ActionData & { below: number; radius: number; near: number; giveUpMs: number; hateAt: number };
    feed: ActionData & { below: number; older: number; near: number; giveUpMs: number };
    mourn: ActionData & { near: number; stayMs: number; giveUpMs: number };
    child: ActionData & { near: number; far: number; stayMs: number; giveUpMs: number };
    away: ActionData & { radius: number; hateAt: number };
    routine: ActionData;
    socialise: ActionData;
    wander: ActionData;
    dream: ActionData;
  };
  needs: { hunger: { curve: [number, number][] }; company: { lonelyAfterMs: number; curve: [number, number][] }; solitude: { halfAfterDays: number; easesInDays: number }; distance: { curve: [number, number][] } };
  mood: { start: number; everyMs: number; upPerHour: number; downPerHour: number; treatedFull: number; factors: Record<MoodFactor, number>; words: [number, string][] };
}

interface ActionData {
  label: string;
  weight: number;
}

// Goals the game gives a character (brain.json duties), and what it may choose for itself (actions).
export type DutyKind = 'fight' | 'flee' | 'hunted' | 'talk' | 'order' | 'quest' | 'hunt' | 'leave' | 'stash' | 'sent';
export type ActionKind = 'eat' | 'sleep' | 'armour' | 'friend' | 'repay' | 'share' | 'feed' | 'mourn' | 'child' | 'away' | 'routine' | 'socialise' | 'wander' | 'dream' | HardKind | LandKind;
// On the land (Farming.ts, farming.json): work it, ask somebody to share their store.
export type LandKind = 'field' | 'join';
// In hard times (HardTimes.ts, hardtimes.json): search further, move house, trade, negotiate, steal, band together.
export type HardKind = 'search' | 'move' | 'trade' | 'plead' | 'steal' | 'band' | 'ration';
export type GoalKind = DutyKind | ActionKind;
type MoodFactor = 'fed' | 'lookedAfter' | 'company' | 'safe' | 'rested' | 'treated';
type Who = Npc | typeof YOU;

// One goal in a character's queue.
export interface Goal {
  kind: GoalKind;
  target?: string; // who it's about: a character id (Npc.id), or 'you'
  duty: boolean; // given by the game (a fight, your order...), not chosen
  score?: number; // what it scored when chosen
  since: number; // the tick it was taken up (MindLog.tickOf)
  ev: number; // the id of the event that added it (MindLog)
}

// One character's mind, as saved (with the character; your main character's with the world).
export interface SavedMind {
  goals: Goal[];
  mood: number;
  lastMoment: number; // world time (the clock's elapsed) of its last moment together with anyone
  started: number; // world time its chosen action started
  alone?: number; // how much it needs people, after a long time without (see alone)
  repaid: [string, number][]; // whose kindness it has repaid (character id, when the kindness was)
}

// The minds' world-wide state, as saved with the world.
export interface SavedMinds {
  log: SavedMindLog;
  rng: number[];
  you?: SavedMind;
}

// A duty a system says a character has now (BrainHooks.duties).
export interface DutyNow {
  kind: DutyKind;
  target?: string;
}

// One thing it weighed up: the action, who it's about, its score, and why (in words), and (if a memory led to it)
// the event that memory was logged as.
export interface Option {
  kind: ActionKind;
  score: number;
  why: string;
  target?: Who;
  at?: number; // (REPAY A KINDNESS) when the kindness was
  ev?: number;
  // (Hard times: HardTimes.ts) the food it's going for, the place it's moving to, the thing it trades, your stash.
  spot?: Spot;
  place?: { x: number; y: number };
  thing?: string;
  dead?: Dead; // (VISIT THE DEAD) who it's going to
  stash?: boolean;
  for?: Npc; // (hard times) the child whose hunger it goes by
  own?: string; // (STEAL) why it would sooner do this than open its own rationed store
  sooner?: boolean; // (BREAK MY RATION) there was somebody to take from, and this looked the better
  felt?: number; // (FEED A CHILD) what the child's hunger is worth to them as their own
  idea?: DreamIdea; // (a user's dream: Dreams.ts)
  field?: FieldWork; // (WORK THE LAND) what there is to do, and where
  store?: Store; // (ASK TO SHARE A STORE) which
}

// The hard-times choices (HardTimes.ts): the brain weighs them up with the rest, and they carry themselves out.
export interface HardTimesBrain {
  readonly kinds: readonly string[];
  label(kind: string): string | undefined;
  options(npc: Npc, now: number): Option[];
  ended(npc: Npc, g: Goal, o: Option | null, since: number, reached: number | null): { reason: string; failed?: boolean } | null;
  run(npc: Npc, g: Goal, o: Option | null, now: number): boolean;
  activity(kind: string): Activity;
  chose(kind: string): void;
  failed(kind: string): void;
  eatFactor(npc: Npc): number; // plain EAT is worth this much of its usual (in hard times: little)
}

// The land's choices (Farming.ts): weighed up with the rest in the same way, in hard times or not.
export type LandBrain = Pick<HardTimesBrain, 'kinds' | 'label' | 'options' | 'ended' | 'run' | 'activity'>;

interface Mind {
  goals: Goal[];
  mood: number;
  moodAt: number;
  lastMoment: number;
  alone: number; // 0-1
  started: number;
  nextThink: number;
  reached: number | null; // when it got where it was going (SEEK A FRIEND, LOOK AFTER MY CHILD), or began (MAKE ARMOUR)
  repaid: Map<string, number>;
  cooldown: Partial<Record<ActionKind, number>>; // it tried and couldn't: not again before then (world time)
  why: Option[]; // what it weighed up last time, best first (not saved)
  pending: Option | null; // the chosen action's option (its target, the kindness to repay...)
}

// Ideas from users' dreams (Dreams.ts): the brain weighs them with the rest, and they carry themselves out.
export interface DreamsBrain {
  options(npc: Npc, eatScore: number, now: number): Option[];
  tip(npc: Npc, options: Option[], now: number): void;
  chose(npc: Npc, kind: string | undefined, target: string | undefined, picked: Option | null, options: Option[]): void;
  tried(npc: Npc, what: string): void;
  run(npc: Npc, o: Option | null): boolean;
  ended(npc: Npc, g: Goal, o: Option | null, since: number, reached: number | null, now: number): { reason: string; failed?: boolean } | null;
}

// What the brain asks the game (HudScene makes it).
export interface BrainHooks {
  others(): readonly Npc[];
  idOf(who: Who): string;
  pos(who: Who): { x: number; y: number };
  life(who: Who): { value: number; max: number };
  asleep(who: Who): boolean;
  walking(npc: Npc): boolean;
  out(): boolean; // your main character has passed out
  duties(who: Who): DutyNow[];
  hungry(who: Who): boolean; // wants to eat (survival.json eatBelow, until full)
  eating(who: Who): boolean; // busy getting food or eating (Needs.busy)
  bedtime(who: Who): boolean;
  goingHome(who: Who): boolean; // walking home to bed
  smithing(npc: Npc): boolean; // collecting pixels, walking to an anvil or forging (NpcSmithing.activity)
  armourKeen(npc: Npc): number; // how keen on armour, 0-1
  armourWork(npc: Npc): number; // how much there is to do about armour now, 0-1 (pixels close by, enough to forge, armour to repair)
  values(npc: Npc): Values; // what it holds right or wrong (Values.ts)
  young(npc: Npc): Npc[]; // its young children here (population.json young)
  care(npc: Npc, child: Npc): number; // how far that child's hunger is its own, 0-1
  before(npc: Npc, child: Npc): boolean; // is that child's hunger, as far as it is its own, sharper than what it has itself?
  foodFor(npc: Npc): Spot | null; // the nearest food it could fetch for one of them
  gather(npc: Npc, spot: Spot): boolean; // fetches it, into its pouch
  larder(npc: Npc, child: Npc): { x: number; y: number } | null; // the store it could take some from for a child (Farming.ts)
  takeSome(npc: Npc, child: Npc): boolean; // it's there: takes some, into its pouch
  cries(npc: Npc): boolean; // a small child it raises is starving, and there's food it could bring: no night for sleeping
  toVisit(npc: Npc): Dead | null; // the dead one it would go to now (Mourning.ts)
  shares(npc: Npc, dead: Dead): boolean; // would it leave them some food (its own hunger against its hold on them)
  visit(npc: Npc, id: string): void; // it's where they lived
  spareFood(npc: Npc): boolean;
  give(npc: Npc, to: Npc, repaid: boolean): boolean; // gives one food from its pouch (Social.gave)
  lookedAfter(who: Who): number; // 0-1 (crowding.json support; yours: 1)
  fighting(who: Who): boolean;
  routineWants(): boolean; // your main character's daily routine has something for now
  socialiseOn(): boolean; // Preferences: SOCIALISE
  threat(): { x: number; y: number } | null; // someone your main character would keep away from (Preferences: AVOID HOSTILES)
  bounds(npc: Npc): { left: number; right: number; top: number; bottom: number }; // where it may walk from where it is
}

const HOUR_MS = 3_600_000;
const RUN_BY_BRAIN: ActionKind[] = ['friend', 'repay', 'share', 'feed', 'mourn', 'child', 'away', 'dream'];

// The characters' brain, The Sims' way (EMERGENT_DESIGN.md's Minds; the numbers in brain.json): each character has a
// goal queue, most important first: the duties the game gives it (a fight, your order, the baby quest, leaving...)
// on top, then the action it chose for itself. Now and then (thinkEveryMs), or when that action is done, it weighs
// up what it could do (eat, sleep, make armour, seek a friend, repay a kindness, look after its child, keep away from
// an enemy, its daily routine, socialise, wander) and picks one: score = weight x each consideration, softened
// (brainMath.score), +commitBonus for what it's doing, at random among the best (pickBest, with the minds' own
// seeded random numbers). The game's systems then do it: Needs eats only while the brain says EAT, Sleep puts it to
// bed only for SLEEP, NpcSmithing goes for pixels only for MAKE ARMOUR, your character's routine and chores only for
// theirs (may()); the brain walks it itself to a friend, its child, someone to repay, or away from an enemy. With
// `drives` off (or Dev Tools' OLD MINDS) it only watches: the queue shows what the game decided, the old way. Every
// goal taken up, dropped or reordered is logged with its tick, who, why and what caused it (MindLog). Each also has
// a MOOD (0-1, no effects yet). Nothing here reads a clock or Math.random: world time comes from the DayClock's
// elapsed (ticks: MindLog.tickOf), random numbers from `rng` (saved with the world).
export class Brain {
  readonly log: MindLog;
  private rng: Rng;
  private minds = new Map<Who, Mind>();
  readonly stats = { thinks: 0, chosen: 0, done: 0, failed: 0, repaid: 0, shared: 0 };
  hard: HardTimesBrain | null = null; // the hard-times choices (set by the HUD: HardTimes.ts)
  land: LandBrain | null = null; // the land's choices (Farming.ts)
  dreams: DreamsBrain | null = null; // ideas from users' dreams (set by the HUD: Dreams.ts)

  constructor(
    readonly data: BrainData,
    private clock: DayClock,
    seed: number,
    private hooks: BrainHooks,
    private driving: () => boolean, // whether the brain decides (brain.json drives, and not Dev Tools' OLD MINDS)
  ) {
    this.log = new MindLog(data.log.keep);
    this.rng = new Rng(seed);
  }

  get on(): boolean {
    return this.data.enabled;
  }

  get drives(): boolean {
    return this.data.enabled && this.driving();
  }

  // Call every step, before the characters' needs (it says what each may do this step).
  update(): void {
    if (!this.data.enabled) return;
    const now = this.clock.elapsed;
    for (const npc of this.hooks.others()) if (can(npc, 'choose')) this.think(npc, now);
    if (!this.hooks.out()) this.think(YOU, now);
  }

  // ---------- what the game asks ----------

  // May `who` do `kind` now (the game's systems ask before acting by themselves)? null = the brain has no say (it's
  // off, only watching, or a duty is on: the game decides as before); true = it's what the brain chose (for your
  // main character, WANDER also allows its chores and SOCIALISE); false = not now.
  may(who: Who, kind: ActionKind | 'chore'): boolean | null {
    if (!this.drives) return null;
    const top = this.minds.get(who)?.goals[0];
    if (!top || top.duty) return null;
    if (top.kind === kind) return true;
    return who === YOU && top.kind === 'wander' && (kind === 'chore' || kind === 'socialise');
  }

  // Is the brain walking it somewhere itself (a friend, its child, someone to repay, away from an enemy)?
  busy(npc: Npc): boolean {
    const top = this.minds.get(npc)?.goals[0];
    return this.drives && !!top && !top.duty && (RUN_BY_BRAIN.includes(top.kind as ActionKind) || this.isHard(top.kind));
  }

  private isHard(kind: string): boolean {
    return !!this.system(kind);
  }

  // The system that carries this choice out itself (hard times', or the land's).
  private system(kind: string): LandBrain | null {
    return [this.hard, this.land].find((s) => s?.kinds.includes(kind)) ?? null;
  }

  // An action's label (brain.json actions; hard times: hardtimes.json choices).
  actionLabel(kind: string): string | undefined {
    return this.data.actions[kind as keyof BrainData['actions']]?.label ?? this.system(kind)?.label(kind);
  }

  // The hover box's word for what the brain has it doing (null = nothing of its own).
  activity(npc: Npc): Activity | null {
    if (!this.busy(npc)) return null;
    const kind = this.minds.get(npc)!.goals[0].kind;
    if (this.isHard(kind)) return this.system(kind)!.activity(kind);
    return kind === 'friend' ? 'visit' : kind === 'repay' || kind === 'share' || kind === 'feed' ? 'give' : kind === 'child' || kind === 'mourn' ? 'family' : kind === 'dream' ? 'dream' : 'avoid';
  }

  // Its goal queue, most important first.
  goals(who: Who): readonly Goal[] {
    return this.minds.get(who)?.goals ?? [];
  }

  // What it weighed up last time, best first (Info's WHY).
  why(who: Who): readonly Option[] {
    return this.minds.get(who)?.why ?? [];
  }

  // Its mood, 0-1, and the word for it.
  mood(who: Who): number {
    return this.minds.get(who)?.mood ?? this.data.mood.start;
  }

  // A roll from the minds' seeded random numbers (talking rolls with them too: Social.random).
  random(): number {
    return this.rng.next();
  }

  moodWord(n: number): string {
    let word = '';
    for (const [from, w] of this.data.mood.words) if (n >= from) word = w;
    return word;
  }

  // How lonely it is now, 0-1 (brain.json needs.company).
  lonely(who: Who): number {
    const m = this.minds.get(who);
    if (!m) return 0;
    const c = this.data.needs.company;
    return curve(c.curve, (this.clock.elapsed - m.lastMoment) / c.lonelyAfterMs);
  }

  // BEING ALONE IS A HUNGER OF ITS OWN, 0-1 (brain.json needs.solitude). `lonely` is the need of a day: full after half a day without a
  // word, and gone with one. This one is slow, as a famine is beside a missed meal: it grows with every day there's nobody to speak to,
  // sooner in the loyal, who live by their people, and later in those who don't, and it takes days of company to ease.
  alone(who: Who): number {
    return this.minds.get(who)?.alone ?? 0;
  }

  // It spoke with somebody who isn't one of those who live here (a stranger at the door).
  spoke(who: Who): void {
    const m = this.minds.get(who);
    if (m) m.lastMoment = this.clock.elapsed;
  }

  private solitude(who: Who, m: Mind, now: number, dt: number): void {
    const s = this.data.needs.solitude;
    const days = dt / DAY_MS;
    if (now - m.lastMoment < this.data.needs.company.lonelyAfterMs) m.alone *= pow(0.5, days / s.easesInDays);
    else m.alone += (1 - m.alone) * (1 - pow(0.5, days / (s.halfAfterDays * pow(2, -this.hooks.values(who as Npc).LOYALTY / 100))));
  }

  // How a goal reads: its label, and who it's about (`nameOf` gives a name for an id).
  label(g: Goal, nameOf: (id: string) => string): string {
    const l = g.duty ? this.data.duties[g.kind as DutyKind]?.label : this.actionLabel(g.kind);
    return `${l ?? g.kind.toUpperCase()}${g.target ? `: ${nameOf(g.target)}` : ''}`;
  }

  // `a` and `b` had a moment together (Social): neither is lonely now.
  moment(a: Who, b: Who): void {
    const now = this.clock.elapsed;
    for (const w of [a, b]) {
      const m = this.minds.get(w);
      if (m) m.lastMoment = now;
    }
  }

  // It has gone: its mind goes with it.
  forget(npc: Npc): void {
    this.minds.delete(npc);
  }

  // ---------- saving ----------

  save(who: Who): SavedMind | undefined {
    const m = this.minds.get(who);
    if (!m) return undefined;
    return { goals: m.goals.map((g) => ({ ...g })), mood: Math.round(m.mood * 1000) / 1000, lastMoment: m.lastMoment, alone: m.alone, started: m.started, repaid: [...m.repaid] };
  }

  restore(who: Who, s: SavedMind | undefined): void {
    if (!s) return;
    const m = this.mind(who);
    m.goals = (s.goals ?? []).filter((g) => g.duty || this.actionLabel(g.kind));
    m.mood = s.mood ?? m.mood;
    m.lastMoment = s.lastMoment ?? m.lastMoment;
    m.alone = s.alone ?? m.alone;
    m.started = s.started ?? m.started;
    m.repaid = new Map(s.repaid ?? []);
  }

  saveAll(): SavedMinds {
    return { log: this.log.save(), rng: this.rng.state, you: this.save(YOU) };
  }

  restoreAll(s: SavedMinds | undefined): void {
    if (!s) return;
    this.log.restore(s.log);
    if (s.rng) this.rng.state = s.rng;
    this.restore(YOU, s.you);
  }

  // ---------- thinking ----------

  private mind(who: Who): Mind {
    let m = this.minds.get(who);
    if (!m) {
      const now = this.clock.elapsed;
      // Characters think at different moments (by their id), so they don't all think in the same step.
      const id = this.hooks.idOf(who);
      let h = 0;
      for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
      m = { goals: [], mood: this.data.mood.start, moodAt: now, lastMoment: now, alone: 0, started: now, nextThink: now + (h % this.data.thinkEveryMs), reached: null, repaid: new Map(), cooldown: {}, why: [], pending: null };
      this.minds.set(who, m);
    }
    return m;
  }

  private think(who: Who, now: number): void {
    const m = this.mind(who);
    this.feel(who, m, now);
    this.dutiesNow(who, m, now);
    if (m.goals[0]?.duty) return; // a duty: the game decides how it goes about it
    let cur: Goal | null = m.goals[0] ?? null;
    if (!this.driving()) return this.watch(who, m, now, cur);
    if (cur) {
      const end = this.ended(who, m, cur, now);
      if (end) {
        this.stats[end.failed ? 'failed' : 'done']++;
        if (end.failed) m.cooldown[cur.kind as ActionKind] = now + this.data.minActionMs;
        if (end.failed) this.hard?.failed(cur.kind);
        this.drop(who, m, cur, end.reason, null);
        cur = null;
      }
    }
    if (!cur || now >= m.nextThink) this.choose(who, m, now, cur);
    const act = m.goals[0];
    if (act && !act.duty && who !== YOU) this.run(who, m, act, now);
  }

  // The game's duties for it now, on top of its queue, highest first: new ones are added, finished ones dropped.
  private dutiesNow(who: Who, m: Mind, now: number): void {
    const prio = (k: GoalKind) => this.data.duties[k as DutyKind]?.priority ?? 0;
    const want = this.hooks.duties(who).sort((a, b) => prio(b.kind) - prio(a.kind));
    const key = (g: { kind: GoalKind; target?: string }) => `${g.kind}|${g.target ?? ''}`;
    const wantKeys = new Set(want.map(key));
    for (const g of m.goals.filter((g) => g.duty && !wantKeys.has(key(g)))) this.drop(who, m, g, 'OVER', null);
    const before = m.goals.filter((g) => g.duty).map(key).join(',');
    for (const d of want)
      if (!m.goals.some((g) => g.duty && key(g) === key(d))) {
        const label = this.data.duties[d.kind]?.label ?? d.kind;
        this.add(who, m, { kind: d.kind, target: d.target, duty: true, since: tickOf(now), ev: 0 }, label, null);
      }
    // Keep the duties in order of priority, above what it chose.
    const duties = m.goals.filter((g) => g.duty).sort((a, b) => prio(b.kind) - prio(a.kind));
    const after = duties.map(key).join(',');
    m.goals = [...duties, ...m.goals.filter((g) => !g.duty)];
    if (before && after !== before && before.split(',').length === after.split(',').length)
      this.log.add({ tick: tickOf(now), actor: this.hooks.idOf(who), type: 'goal-reordered', reason: 'PRIORITY', causedBy: null, detail: { order: after } });
  }

  // Watching only (drives off): its chosen goal is whatever the game has it doing (what it would choose is still
  // weighed up, for Info's WHY).
  private watch(who: Who, m: Mind, now: number, cur: Goal | null): void {
    const npc = who === YOU ? null : who;
    const seen: ActionKind = this.hooks.eating(who) || (this.hooks.hungry(who) && !this.hooks.asleep(who)) // (hungry until full: not each bite)
      ? 'eat'
      : this.hooks.asleep(who) || this.hooks.goingHome(who)
        ? 'sleep'
        : npc && this.hooks.smithing(npc)
          ? 'armour'
          : 'wander';
    if (now >= m.nextThink) {
      m.nextThink = now + this.data.thinkEveryMs;
      m.why = this.options(who, m, now).sort((a, b) => b.score - a.score).slice(0, 3);
    }
    if (cur?.kind === seen) return;
    if (cur) this.drop(who, m, cur, 'SEEN', null);
    this.add(who, m, { kind: seen, duty: false, since: tickOf(now), ev: 0 }, 'SEEN', null);
  }

  // Weighs up what it could do and picks one (keeping what it's doing unless something else is better).
  private choose(who: Who, m: Mind, now: number, cur: Goal | null): void {
    this.stats.thinks++;
    m.nextThink = now + this.data.thinkEveryMs;
    const options = this.options(who, m, now);
    const same = (o: Option) => !!cur && o.kind === cur.kind && (o.kind !== 'dream' || o.idea === m.pending?.idea) && (o.target === undefined ? !cur.target : this.hooks.idOf(o.target) === cur.target);
    for (const o of options) if (same(o)) o.score *= this.data.commitBonus;
    // What it's doing, if not on offer now (it got to its friend or child, so they're no longer far away), keeps the
    // score it was chosen with until it's done (ended: it stayed long enough).
    if (cur && m.pending && !options.some(same)) options.push({ ...m.pending, score: (cur.score ?? 0) * this.data.commitBonus });
    m.why = [...options].sort((a, b) => b.score - a.score).slice(0, 3);
    let pick: Option | null;
    if (cur && now - m.started < this.data.minActionMs) {
      // Just started: only something clearly better (no random pick).
      const best = m.why[0];
      pick = best && !same(best) && best.score > (options.find(same)?.score ?? 0) ? best : null;
    } else pick = pickBest(options, this.data.topWindow, this.data.topMost, this.rng.next());
    // (what it's doing now may be just what a dream said)
    if (who !== YOU && this.dreams && (who.ideas.length || pick?.idea)) {
      const kind = pick ? pick.kind : cur?.kind;
      const target = pick ? (pick.target === undefined ? undefined : this.hooks.idOf(pick.target)) : cur?.target;
      this.dreams.chose(who, kind, target, pick, options);
    }
    if (!pick || same(pick)) {
      if (cur && pick) {
        cur.score = Math.round(pick.score * 100) / 100;
        m.pending = pick;
      }
      return;
    }
    if (cur) this.drop(who, m, cur, `OUTSCORED BY ${this.actionLabel(pick.kind)}`, null);
    this.hard?.chose(pick.kind);
    const target = pick.target === undefined ? undefined : this.hooks.idOf(pick.target);
    this.add(who, m, { kind: pick.kind, target, duty: false, score: Math.round(pick.score * 100) / 100, since: tickOf(now), ev: 0 }, pick.why, pick.ev ?? null);
    this.stats.chosen++;
    m.started = now;
    m.reached = null;
    m.pending = pick;
  }

  // Everything it could do now, scored.
  private options(who: Who, m: Mind, now: number): Option[] {
    const a = this.data.actions;
    const h = this.hooks;
    const out: Option[] = [];
    const off = (k: ActionKind) => (m.cooldown[k] ?? 0) > now;
    const me = h.pos(who);
    const dist = (p: { x: number; y: number }) => hypot(p.x - me.x, p.y - me.y);
    const far = (d: number) => curve(this.data.needs.distance.curve, d);
    const pct = (n: number) => `${Math.round(n * 100)}%`;
    const life = h.life(who);
    if (h.hungry(who) && !off('eat')) {
      const hunger = curve(this.data.needs.hunger.curve, life.max ? life.value / life.max : 1);
      const hard = who !== YOU && this.hard ? this.hard.eatFactor(who) : 1; // (no food it can get: hard times)
      out.push({ kind: 'eat', score: score(a.eat.weight, [hunger]) * hard, why: `HUNGRY ${pct(hunger)}${hard < 1 ? ', NO FOOD NEAR' : ''}` });
    }
    if (h.bedtime(who) && (who === YOU || !h.cries(who))) out.push({ kind: 'sleep', score: score(a.sleep.weight, [1]), why: 'BEDTIME' });
    const lonely = this.lonely(who);
    if (who === YOU) {
      if (h.routineWants()) out.push({ kind: 'routine', score: score(a.routine.weight, [1]), why: 'MY ROUTINE' });
      if (h.socialiseOn() && lonely > 0) out.push({ kind: 'socialise', score: score(a.socialise.weight, [lonely]), why: `LONELY ${pct(lonely)}` });
      const t = h.threat();
      if (t) out.push({ kind: 'away', score: score(a.away.weight, [1]), why: 'SOMEONE HOSTILE NEAR' });
    } else {
      const npc = who;
      const others = h.others().filter((o) => o !== npc && !o.data.beast);
      // MAKE ARMOUR
      // (Mostly how close the pixels are, as it always was; the keener, the more readily.)
      const work = off('armour') ? 0 : h.armourWork(npc);
      if (work > 0) {
        const keen = h.armourKeen(npc);
        out.push({ kind: 'armour', score: score(a.armour.weight, [work, 0.5 + keen / 2]), why: `ARMOUR WORK ${pct(work)}, KEEN ${pct(keen)}` });
      }
      // SEEK A FRIEND: the one it likes most that it could get to. (One long alone walks further, and to somebody who is no friend yet.)
      const alone = this.alone(who);
      if (!off('friend') && lonely > 0) {
        let best: Option | null = null;
        for (const o of others) {
          const like = npc.impressionOf(o);
          const d = dist(o);
          if (like < a.friend.likedFrom * (1 - alone) || isBaby(o) || o.asleep || d > a.friend.radius * (1 + alone)) continue;
          const s = score(a.friend.weight, [lonely, Math.min(1, Math.max(like / 10, alone / 2)), far(d / (1 + alone))]);
          if (!best || s > best.score) best = { kind: 'friend', score: s, target: o, why: `LONELY ${pct(lonely)}, LIKES ${o.data.name} ${like > 0 ? '+' : ''}${like}` };
        }
        if (best) out.push(best);
      }
      // REPAY A KINDNESS: the newest kindness not yet repaid, from someone here, while it has food to spare.
      if (!off('repay') && h.spareFood(npc) && !h.hungry(npc)) {
        for (const { about, memory } of npc.memories.recent(['fedMe', 'gaveMe'], now - a.repay.withinMs)) {
          if (about === YOU || !others.includes(about) || about.asleep) continue;
          if ((m.repaid.get(about.id) ?? -1) >= memory.at) continue;
          const d = dist(about);
          if (d > a.repay.radius) continue;
          out.push({ kind: 'repay', score: score(a.repay.weight, [Math.min(1, memory.value / 4), far(d)]), target: about, at: memory.at, ev: memory.ev, why: `${about.data.name} GAVE ME ${memory.item ?? 'SOMETHING'}` });
          break;
        }
      }
      // SHARE FOOD: it has food to spare and someone close by is going hungry with none: it takes them one, unasked.
      // How readily goes by its SHARING (brain.json values), so this is where what it holds shows in what it does.
      if (!off('share') && h.spareFood(npc) && !h.hungry(npc)) {
        let best: Option | null = null;
        for (const o of others) {
          if (o.asleep || o.pouch?.hasFood || o.life.value >= o.life.max * a.share.below || npc.impressionOf(o) <= a.share.hateAt) continue;
          const d = dist(o);
          if (d > a.share.radius) continue;
          const need = 1 - o.life.value / Math.max(1, o.life.max * a.share.below);
          const s = score(a.share.weight, [0.5 + need / 2, far(d)]);
          if (!best || s > best.score) best = { kind: 'share', score: s, target: o, why: `${o.data.name} IS GOING HUNGRY` };
        }
        if (best) out.push(best);
      }
      // FEED A CHILD: one of its own is going hungry with nothing to eat (a small one, who can't fetch its own; an older one
      // only once it's starving): it takes it what it has, or goes and fetches some. (How readily goes by its LOYALTY, as with its friends: brain.json values.)
      if (!off('feed')) {
        let best: Option | null = null;
        const worth = (o: Option) => Math.max(o.score, o.felt ?? 0);
        for (const c of h.young(npc)) {
          const has = c.life.value / Math.max(1, c.life.max);
          if (has >= (isSmall(c) ? a.feed.below : a.feed.older) || c.pouch?.hasFood) continue;
          const spot = npc.pouch?.hasFood ? undefined : h.foodFor(npc);
          if (spot === null && !h.larder(npc, c)) continue;
          const s = score(a.feed.weight, [curve(this.data.needs.hunger.curve, has)]);
          // (Where the child's is the sharper hunger, it weighs as their own would, as far as it is theirs: against eating it themselves, too.)
          const felt = h.before(npc, c) ? score(a.eat.weight, [curve(this.data.needs.hunger.curve, has)]) * h.care(npc, c) : 0;
          if (!best || Math.max(s, felt) > worth(best)) best = { kind: 'feed', felt, score: s, target: c, spot: spot ?? undefined, why: `${c.data.name} ${isSmall(c) ? "CAN'T FEED ITSELF" : 'IS STARVING'}, HEART ${pct(has)} FULL` };
        }
        if (best) out.push(best);
        // (Where the child's is the sharper hunger, they don't sit down to eat first.)
        const own = best && h.before(npc, best.target as Npc) ? out.find((o) => o.kind === 'eat') : undefined;
        if (own) own.score = 0;
      }
      // VISIT THE DEAD: somebody it's still bound to, where they lived.
      const dead = off('mourn') ? null : h.toVisit(npc);
      if (dead) out.push({ kind: 'mourn', score: score(a.mourn.weight, [dead.hold]), dead, place: { x: dead.x, y: dead.y }, why: `STILL WITH ${dead.name}, WHO IS DEAD` });
      // LOOK AFTER MY CHILD: the young child of its that's furthest off.
      if (!off('child')) {
        let best: Option | null = null;
        for (const c of h.young(npc)) {
          const d = dist(c);
          if (d <= a.child.near) continue;
          const urge = Math.min(1, (d - a.child.near) / Math.max(1, a.child.far - a.child.near));
          const s = score(a.child.weight, [urge]);
          if (!best || s > best.score) best = { kind: 'child', score: s, target: c, why: `MY CHILD ${c.data.name} IS ${Math.round(d)} PX AWAY` };
        }
        if (best) out.push(best);
      }
      // KEEP AWAY FROM ENEMIES: the nearest one it can't stand.
      let enemy: Option | null = null;
      for (const o of others) {
        const op = npc.impressionOf(o);
        const d = dist(o);
        if (op > a.away.hateAt || d >= a.away.radius) continue;
        const s = score(a.away.weight, [1 - d / a.away.radius, Math.min(1, -op / 10 + 0.5)]);
        if (!enemy || s > enemy.score) {
          enemy = { kind: 'away', score: s, target: o, ev: npc.memories.lastBadEv(o), why: `CAN'T STAND ${o.data.name} (${op})` };
        }
      }
      if (enemy) out.push(enemy);
      // In hard times (HardTimes.ts): search further, move house, trade, negotiate, steal, band together.
      if (this.hard) for (const o of this.hard.options(npc, now)) if (!off(o.kind)) out.push(o);
      // On the land (Farming.ts): sow, weed, reap, or ask to share a store.
      if (this.land) for (const o of this.land.options(npc, now)) if (!off(o.kind)) out.push(o);
      // Ideas from users' dreams (Dreams.ts).
      if (this.dreams && npc.ideas.length) {
        this.dreams.tip(npc, out, now);
        if (!off('dream')) out.push(...this.dreams.options(npc, out.find((o) => o.kind === 'eat')?.score ?? 0, now));
      }
    }
    out.push({ kind: 'wander', score: score(a.wander.weight, []), why: 'NOTHING BETTER TO DO' });
    // What it holds right or wrong tips some choices (brain.json values: a high SHARING one repays kindness more
    // readily, a LOYAL one seeks its friends, a STRONG one makes armour): a consideration of base + value x per.
    if (who !== YOU) {
      const vals = h.values(who);
      const vd = this.data.values;
      for (const o of out) {
        const name = vd.actions[o.kind];
        if (name) o.score = score(1, [Math.min(1, Math.max(0.05, (vd.baseFor?.[o.kind] ?? vd.base) + vals[name] * (vd.perFor?.[o.kind] ?? vd.per)))]) * o.score;
        if (o.felt) o.score = Math.max(o.score, o.felt);
      }
    }
    return out;
  }

  // Is its chosen action done (or has it failed)? null = carry on.
  private ended(who: Who, m: Mind, g: Goal, now: number): { reason: string; failed?: boolean } | null {
    const a = this.data.actions;
    const h = this.hooks;
    const target = g.target ? h.others().find((o) => o.id === g.target) : undefined;
    const since = now - m.started;
    if (this.isHard(g.kind)) return this.system(g.kind)!.ended(who as Npc, g, m.pending, since, m.reached);
    if (g.kind === 'dream') return this.dreams?.ended(who as Npc, g, m.pending, since, m.reached, now) ?? { reason: 'DONE' };
    switch (g.kind as ActionKind) {
      case 'eat':
        // It stays hungry until it's full, food in reach or not (Needs looks again now and then): EAT stays on.
        return !h.hungry(who) && !h.eating(who) ? { reason: 'FULL' } : null;
      case 'sleep':
        if (who !== YOU && h.cries(who)) return { reason: 'A CHILD OF THEIRS IS STARVING' };
        return !h.bedtime(who) && !h.asleep(who) ? { reason: 'MORNING' } : null;
      case 'armour': {
        const npc = who as Npc;
        if (h.smithing(npc)) m.reached ??= now;
        else if (m.reached !== null) return { reason: 'DONE' };
        return m.reached === null && since > a.armour.tryMs ? { reason: 'NOTHING TO DO', failed: true } : null;
      }
      case 'friend':
      case 'child': {
        const x = g.kind === 'friend' ? a.friend : a.child;
        if (!target) return { reason: 'GONE', failed: true };
        if (g.kind === 'friend' && target.asleep) return { reason: 'ASLEEP' };
        // (One long alone doesn't let them go so soon.)
        if (m.reached !== null && now - m.reached >= x.stayMs * (g.kind === 'friend' ? 1 + this.alone(who) : 1)) return { reason: 'SPENT TIME TOGETHER' };
        return m.reached === null && since > x.giveUpMs ? { reason: "COULDN'T REACH THEM", failed: true } : null;
      }
      case 'repay':
        if (!target) return { reason: 'GONE', failed: true };
        if (m.reached !== null) return { reason: 'REPAID' };
        if (!h.spareFood(who as Npc)) return { reason: 'NO FOOD TO SPARE', failed: true };
        return since > a.repay.giveUpMs ? { reason: "COULDN'T REACH THEM", failed: true } : null;
      case 'share':
        if (!target) return { reason: 'GONE', failed: true };
        if (m.reached !== null) return { reason: 'SHARED' };
        if (!h.spareFood(who as Npc)) return { reason: 'NO FOOD TO SPARE', failed: true };
        if (target.pouch?.hasFood) return { reason: 'THEY HAVE FOOD NOW' };
        return since > a.share.giveUpMs ? { reason: "COULDN'T REACH THEM", failed: true } : null;
      case 'mourn':
        if (m.reached !== null && now - m.reached >= a.mourn.stayMs) return { reason: 'STAYED A WHILE' };
        return m.reached === null && since > a.mourn.giveUpMs ? { reason: "COULDN'T GET THERE", failed: true } : null;
      case 'feed': {
        if (!target) return { reason: 'GONE', failed: true };
        if (m.reached !== null) return { reason: 'FED' };
        if (target.pouch?.hasFood) return { reason: 'THEY HAVE FOOD NOW' };
        if (!(who as Npc).pouch?.hasFood && !h.eating(who) && since > 0 && !h.foodFor(who as Npc) && !h.larder(who as Npc, target)) return { reason: 'NO FOOD TO BE HAD', failed: true };
        return since > a.feed.giveUpMs ? { reason: "COULDN'T FIND ANY", failed: true } : null;
      }
      case 'away': {
        if (who === YOU) return h.threat() ? null : { reason: 'FAR ENOUGH' }; // (your autopilot walks it away)
        if (!target) return { reason: 'GONE' };
        const me = h.pos(who);
        return hypot(target.x - me.x, target.y - me.y) >= a.away.radius && !h.walking(who as Npc) ? { reason: 'FAR ENOUGH' } : null;
      }
      case 'routine':
        return h.routineWants() ? null : { reason: 'ROUTINE OVER' };
      case 'socialise':
        return h.socialiseOn() ? null : { reason: 'SOCIALISE OFF' };
      default:
        return null;
    }
  }

  // The actions the brain carries out itself: walking to a friend or its child and staying near, taking food to
  // someone who was kind to it, walking away from an enemy. (Getting food and being asleep come first.)
  private run(who: Who, m: Mind, g: Goal, now: number): void {
    const npc = who as Npc;
    if (this.isHard(g.kind)) {
      if (!npc.asleep && !npc.held && (g.kind === 'search' || !this.hooks.eating(npc)) && this.system(g.kind)!.run(npc, g, m.pending, now)) m.reached ??= now;
      return;
    }
    if (!RUN_BY_BRAIN.includes(g.kind as ActionKind) || this.hooks.eating(npc) || npc.asleep || npc.held) return;
    const a = this.data.actions;
    const target = g.target ? this.hooks.others().find((o) => o.id === g.target) : undefined;
    if (g.kind === 'dream') {
      if (this.dreams?.run(npc, m.pending)) m.reached ??= now;
      return;
    }
    if (g.kind === 'mourn') {
      const o = m.pending;
      if (!o?.dead || !o.place || m.reached !== null) return;
      // (It brings them something: what it has, or what it can find first.)
      if (!npc.pouch?.hasFood && this.hooks.shares(npc, o.dead)) {
        const spot = this.hooks.foodFor(npc);
        if (spot && this.hooks.gather(npc, spot)) return;
      }
      if (hypot(o.place.x - npc.x, o.place.y - npc.y) <= a.mourn.near) {
        if (npc.walking) npc.stop();
        m.reached = now;
        this.hooks.visit(npc, o.dead.id);
      } else if (!npc.walking) npc.walkTo(o.place.x, o.place.y);
      return;
    }
    if (!target) return;
    const d = hypot(target.x - npc.x, target.y - npc.y);
    const goNear = (near: number) => {
      const side = npc.x < target.x ? -1 : 1;
      const b = this.hooks.bounds(npc);
      npc.walkTo(Math.min(b.right, Math.max(b.left, target.x + side * near * 0.8)), Math.min(b.bottom, Math.max(b.top, target.y)));
    };
    switch (g.kind) {
      case 'friend':
      case 'child': {
        const near = g.kind === 'friend' ? a.friend.near : a.child.near;
        if (d <= near) {
          m.reached ??= now;
          if (npc.walking) npc.stop();
        } else if (m.reached === null || d > near * 2) {
          if (!npc.walking || !npc.goal || hypot(npc.goal.x - target.x, npc.goal.y - target.y) > near) goNear(near);
        }
        break;
      }
      case 'repay':
        if (d <= a.repay.near) {
          if (this.hooks.give(npc, target, true)) {
            m.repaid.set(target.id, m.pending?.at ?? now);
            m.reached = now;
            this.stats.repaid++;
          }
        } else if (!npc.walking) goNear(a.repay.near);
        break;
      case 'share':
        if (d <= a.share.near) {
          if (this.hooks.give(npc, target, false)) {
            m.reached = now;
            this.stats.shared++;
          }
        } else if (!npc.walking) goNear(a.share.near);
        break;
      case 'feed':
        if (!npc.pouch?.hasFood) {
          // (From the store, or off a bush: whichever is nearer.)
          const spot = this.hooks.foodFor(npc);
          const store = this.hooks.larder(npc, target);
          const far = (p: { x: number; y: number }) => hypot(p.x - npc.x, p.y - npc.y);
          if (store && (!spot || far(store) <= far(spot))) {
            if (far(store) > a.feed.near) npc.walkTo(store.x, store.y);
            else this.hooks.takeSome(npc, target);
          } else if (spot) this.hooks.gather(npc, spot);
        } else if (d <= a.feed.near) {
          if (this.hooks.give(npc, target, false)) m.reached = now;
        } else if (!npc.walking) goNear(a.feed.near);
        break;
      case 'away':
        if (!npc.walking && d < a.away.radius) {
          const dx = npc.x - target.x || 1;
          const dy = npc.y - target.y;
          const len = hypot(dx, dy) || 1;
          const b = this.hooks.bounds(npc);
          const go = a.away.radius + 8;
          npc.walkTo(Math.min(b.right, Math.max(b.left, target.x + (dx / len) * go)), Math.min(b.bottom, Math.max(b.top, target.y + (dy / len) * go)));
        }
        break;
    }
  }

  // Its mood heads for how it's doing (brain.json mood), at most upPerHour / downPerHour.
  private feel(who: Who, m: Mind, now: number): void {
    const dt = now - m.moodAt;
    if (dt < this.data.mood.everyMs) return;
    m.moodAt = now;
    if (who !== YOU) this.solitude(who, m, now, dt);
    const md = this.data.mood;
    const h = this.hooks;
    const life = h.life(who);
    let safe = h.fighting(who) ? 0 : 1;
    let treated = 0.5;
    if (who === YOU) {
      if (safe && h.threat()) safe = 0.3;
      const others = h.others().filter((o) => !o.data.beast);
      if (others.length) treated = Math.min(1, Math.max(0, 0.5 + others.reduce((s, o) => s + o.opinionOfPlayer, 0) / others.length / (2 * md.treatedFull)));
    } else {
      const me = who;
      if (safe && h.others().some((o) => o !== who && who.impressionOf(o) <= this.data.actions.away.hateAt && hypot(o.x - me.x, o.y - me.y) < this.data.actions.away.radius)) safe = 0.3;
      treated = Math.min(1, Math.max(0, 0.5 + who.memories.feel(now - this.data.actions.repay.withinMs) / (2 * md.treatedFull)));
    }
    const f: Record<MoodFactor, number> = {
      fed: life.max ? life.value / life.max : 1,
      lookedAfter: h.lookedAfter(who),
      company: 1 - this.lonely(who),
      safe,
      rested: h.asleep(who) || !h.bedtime(who) ? 1 : 0.4,
      treated,
    };
    let sum = 0;
    let w = 0;
    for (const k of Object.keys(md.factors) as MoodFactor[]) {
      sum += md.factors[k] * (f[k] ?? 0);
      w += md.factors[k];
    }
    const target = w ? sum / w : md.start;
    m.mood = approach(m.mood, target, (md.upPerHour * dt) / HOUR_MS, (md.downPerHour * dt) / HOUR_MS);
  }

  // ---------- the queue, and the log ----------

  private add(who: Who, m: Mind, g: Goal, reason: string, causedBy: number | null): void {
    g.ev = this.log.add({ tick: g.since, actor: this.hooks.idOf(who), type: 'goal-added', reason, causedBy, goal: g.kind, target: g.target, detail: g.score !== undefined ? { score: g.score } : undefined });
    if (who !== YOU && !g.duty) this.dreams?.tried(who, g.kind);
    if (g.duty) m.goals.unshift(g);
    else m.goals.push(g);
    // Too many: the least important go (only ever chosen ones: duties stay while the game says so).
    while (m.goals.length > this.data.queueMost) {
      const last = [...m.goals].reverse().find((x) => !x.duty);
      if (!last) break;
      this.drop(who, m, last, 'QUEUE FULL', g.ev);
    }
  }

  private drop(who: Who, m: Mind, g: Goal, reason: string, causedBy: number | null): void {
    const i = m.goals.indexOf(g);
    if (i < 0) return;
    m.goals.splice(i, 1);
    this.log.add({ tick: tickOf(this.clock.elapsed), actor: this.hooks.idOf(who), type: 'goal-dropped', reason, causedBy: causedBy ?? g.ev, goal: g.kind, target: g.target });
  }
}
