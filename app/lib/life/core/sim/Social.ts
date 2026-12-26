import { pow, hypot } from './steady';
import { Emitter } from '../engine/Emitter';
import type { Chat } from '../shapes';
import type { ItemDef } from '../shapes';
import type { Life } from '../life/Life';
import type { Stage as MainScene } from '../Stage';
import type { Npc } from '../world/Npc';
import type { Causes } from './Causes';
import type { Influence } from './Influence';
import type { DayClock } from './DayClock';
import { chemistry as chemistryOf, fillLabel, HEARD_BAD, HEARD_GOOD, MindsData, YOU, type Memory, type MemoryNames } from './Memories';
import { tickOf, type MindLog } from './MindLog';
import { worldRandom } from './worldRandom';
import { beliefChance, findClaim, findName, findPhrase, persuaded, retold, type Claim, type Phrase } from './talkMath';
import { childValues, judged, startValues, type Act, type ActsData, type ValueName, type Values } from './Values';
import { pick } from './maths';
import { can, holds, isSmall } from './ages';
import type { Mourning } from './Mourning';
import { given } from './reasons';

// Shape of /public/data/social.json.
export interface SocialData {
  tickMs: number;
  talkRadius: number;
  talkChance: number;
  goodChance: number;
  goodPerImpression: number;
  momentWorth?: number; // what one moment together adds to a running total of chats (1 if left out)
  min: number;
  max: number;
  loveAt: number;
  hateAt: number;
  turnedDown?: number; // what being turned down for a dead partner's sake is worth to a suitor (-2 if left out)
  overHateAt: number; // a change of heart is noted again only once it has got over it (its opinion back up to this)
  avoidRadius: number;
  fleeDistance: number;
  sayChance: number;
  stores: Record<string, number>; // what being let live by a store, or not, is worth
  witness: { radius: number; below: number; change: number };
  trade: { below: number; radius: number; seekRadius: number; cooldownMs: number; base: number; perImpression: number; perSharing?: number; offer?: { from: number; chance: number; radius: number }; thanks: number; given: number; refused: number };
  barter: { radius: number; chance: number; base: number; perImpression: number; agreed: number; refused: number };
  lines: Record<'good' | 'bad' | 'love' | 'hate' | 'ask' | 'give' | 'refuse' | 'witness' | 'heartbroken' | 'offer' | 'swap' | 'noSwap', string[]>;
  text: { love: string; hate: string };
  log: { keep: number; text: Record<SocialEvent['kind'], string> };
  player: { sawEat: number; atePartner: number; askBelow: number; askRadius: number; askCooldownMs: number; asksYou: string };
  gifts: GiftsData;
}

// Gifts that aren't food (social.json gifts; Things.ts): how much more someone likes the giver for each (by item id;
// anything else: likesOther), how much the giver likes them more, coins passed on by themselves (passOn), the notes
// in the Events ({a} gave {b} {item}; "" = none) and what's said.
export interface GiftsData {
  likes: Record<string, number>;
  likesOther: number;
  given: number;
  passOn: { items: string[]; everyMs: number; chance: number; most: number; radius: number; likeFrom: number; backAfterMs?: number; perSharing?: number };
  note: string;
  lines: string[]; // said by one passing a gift on ({name} = who to, {item})
}

// The player's character, as the other characters see it (they have opinions of it too: Npc.opinionOfPlayer).
export interface SocialPlayer {
  readonly name: string; // what it's called in the log (the chat's name for it)
  readonly pos: { x: number; y: number };
  readonly life: Life;
  readonly asleep: boolean;
  readonly absent?: boolean; // there's no player body in the world (step 20: Dev Tools' OLD PLAYER BODY off): nobody sees, avoids or asks it
  readonly busy: boolean; // doing what it was told, or getting food: it doesn't ask for food
  hasFood(): boolean; // food in the bag
  receive(itemId: string): boolean; // food given to it goes in the bag
  say(text: string): void;
}

// How your characters deal with the others (src/sim/Dealings.ts, set by the HUD): it only changes the odds for your
// characters; everyone else carries on as usual.
export interface SocialDealings {
  chatChance(a: Npc, b: Npc): number; // times talkChance: how readily these two have a moment together (1 = as usual)
  shareChance(giver: Npc, asker: Npc | 'you', usual: number): number; // the chance giver gives food (or agrees to a swap)
  willAsk(asker: Npc | 'you', giver: Npc): number; // 0 = it won't ask them for food (or offer a swap), 1 = it may, 2 = rather them
  keepAway(npc: Npc, everyone: readonly Npc[], radius: number): { x: number; y: number } | null; // someone it walks away from
}

// One thing that happened between two characters, for the Social monitor view.
// a = the one it's about, b = the other; n = a's impression of b afterwards; item / item2 = food that changed hands.
export interface SocialEvent {
  kind: 'good' | 'bad' | 'give' | 'refuse' | 'swap' | 'noSwap' | 'love' | 'hate' | 'witness' | 'gift' | 'gossip' | 'insult' | 'deep' | 'steal' | 'trade';
  a: string;
  b: string;
  n: number;
  item?: string;
  item2?: string;
}

// How the other characters get on: every moment they spend close together leaves each with a better or worse
// impression of the other (a memory: see Memories.ts and Npc.memories; how well they get on by nature, their
// chemistry, tips the odds). What they remember changes what they do:
// lovers stay together, share food and can have children (Population.ts); enemies avoid each other;
// food is shared more readily with friends; and watching someone eat while you starve leaves a bad impression.
// Each has a favourite food, and two with spare food may barter: swap one of their own for the other's.
// Everything that happens is kept in `log` (emits 'log'), shown by the Social monitor view.
export class Social extends Emitter {
  readonly log: SocialEvent[] = [];
  private next: number;
  private nextTidy = 0; // when the memories are next tidied up (faded, forgotten)
  offered = 0; // food offered without being asked (Dev Info; not saved: since the game was opened)
  private askedAt = new Map<Npc, number>(); // when each character last asked for food (game time)
  // Who each one has been noted as hating (NOW HATES in the Events): noted once, and again only after it has got over
  // it (social.json overHateAt), so an opinion bobbing about the hate line isn't a change of heart every time.
  private hating = new Map<Npc, Set<Npc>>();

  // Someone has gone (died or left): when it last asked for food is forgotten.
  forgetAsked(npc: Npc): void {
    this.askedAt.delete(npc);
  }
  private playerAskedAt = -Infinity; // when the player's character last asked for food
  player: SocialPlayer | null = null; // the player's character (set by the HUD)
  mindLog: MindLog | null = null; // the minds' event log, where memories are logged (set by the HUD: Brain.log)
  // The world's events in that log (Causes.ts; set by the HUD): everything here that leaves memories (food given or
  // refused, a gift, a trade, a swap, a theft, an insult, a deep talk, gossip, an act seen...) is logged as one event
  // first, and the memories it leaves point back at it.
  causes: Causes | null = null;
  // Users' influence (Influence.ts; set by the HUD): which users each memory traces back to, kept on the memory.
  influence: Influence | null = null;
  // Acts and values (acts.json, Values.ts; set by the HUD): the acts, how dark it is (0-1: fewer see an act), your
  // character's values (a child of yours takes after them) and what it makes of its own acts.
  acts: ActsData | null = null;
  darkness: () => number = () => 0;
  playerValues: (() => Values) | null = null;
  ownAct: ((id: string) => void) | null = null;
  readonly acted: Record<string, number> = {}; // acts done, by act, since the game was opened
  judgedBy = 0; // how many times an onlooker changed its mind over an act
  // Talking (MINDS.md step 3, minds.json talk / chat; set by the HUD): the minds' seeded random numbers (Brain.random),
  // and how set in its ways each one is (talkMath.firmness: by its age, heart and mood).
  random: () => number = worldRandom;
  firmness: (npc: Npc, value?: ValueName) => number = () => 0.6; // (value: one it has a tag on is held firmer)
  petty: (npc: Npc) => number = () => 0; // how far from the truth of a grudge it keeps now (reasons.ts pettiness)
  mourning: Mourning | null = null; // the dead the living are still bound to
  // Growing up (Upbringing.ts; set by the HUD): learning from what it sees and what's done to it, and how much more
  // strongly its tags make it judge an act.
  upbringing: { learn(npc: Npc, act: Act, sign: 1 | -1): void; likes(opinion: number): boolean; judgeBy(npc: Npc, act: Act): number } | null = null;
  talkative: (a: Npc, b: Npc) => number = () => 1; // how much more readily these two talk: one long alone doesn't let a passer-by go
  // What came of talking, since the game was opened (Dev Info, the year simulator).
  readonly talked = {
    gossip: 0, believed: 0, doubted: 0, exaggerated: 0, aboutYou: 0, deep: 0, insults: 0, persuaded: 0, hates: 0,
    claims: 0, claimsBelieved: 0, knew: 0, doubtedYou: 0, caught: 0, persuadedByYou: 0, infamy: 0,
  };
  private persuadedAt = new Map<string, number>(); // when each character last let you change one of its values
  askPlayer: ((asker: Npc) => void) | null = null; // a hungry character asks the player's character for food (set by the HUD)
  dealings: SocialDealings | null = null; // how your characters deal with the others (set by the HUD)
  // May these two fall in love (set by the HUD: Population.mayLove: both grown up, and not family)? null = anyone.
  mayLove: ((a: Npc, b: Npc) => boolean) | null = null;
  // Is the food on them wanted for a child of theirs (the village's)? Then they don't offer it about.
  kept: ((npc: Npc, other?: Npc) => boolean) | null = null;

  constructor(
    private data: SocialData,
    private minds: MindsData,
    private clock: DayClock,
    private main: MainScene,
    private chat: Chat,
    private busy: (npc: Npc) => boolean, // getting food etc.: not free to chat, trade or move away
  ) {
    super();
    this.next = data.tickMs;
    // A lover who dies (or is eaten) leaves a broken heart. Everyone forgets them.
    main.worldEvents.on('npc-removed', (gone: Npc) => {
      this.hating.delete(gone);
      for (const set of this.hating.values()) set.delete(gone);
      for (const npc of main.everyone) {
        npc.memories.forget(gone);
        if (npc.partner === gone) {
          npc.partner = null;
          this.say(npc, this.data.lines.heartbroken, gone.data.name);
        }
      }
    });
  }

  // Its timer and log, for saving, and putting them back when a saved world is loaded.
  save(): { next: number; log: SocialEvent[] } {
    return { next: this.next, log: [...this.log] };
  }

  restore(s: { next: number; log: SocialEvent[] }): void {
    this.next = s.next;
    this.log.push(...s.log.slice(-this.data.log.keep));
  }

  // Call every frame.
  update(): void {
    while (this.clock.elapsed >= this.next) {
      this.next += this.data.tickMs;
      this.tick();
    }
    // Memories fade and are forgotten (once a frame at most, however fast the world runs).
    if (this.clock.elapsed >= this.nextTidy) {
      this.nextTidy = this.clock.elapsed + this.minds.updateEveryMs;
      for (const npc of this.main.others) {
        npc.memories.update(this.clock.elapsed);
        this.heldHates(npc);
        this.familyTies(npc);
      }
    }
  }

  // A parent and its child know each other from the start (minds.json family): MY PARENT and MY CHILD, kept for good.
  // Looked at every tidy-up, not only at a birth, so a child born just now, one in an older save and one back from out
  // in the world (which keeps only plain numbers) all have it. (The same names mean family as in Population.mayLove.)
  private familyTies(npc: Npc): void {
    const bond = this.minds.family?.bond ?? 0;
    if (!bond || !npc.parents.length) return;
    const now = this.clock.elapsed;
    for (const parent of this.main.others) {
      if (parent === npc || !npc.parents.includes(parent.data.name)) continue;
      if (!npc.memories.has(parent, ['parent'])) npc.memories.add(parent, 'parent', bond, now);
      if (!parent.memories.has(npc, ['child'])) parent.memories.add(npc, 'child', bond, now);
    }
  }

  // Who `npc` hates now counts as noted (one that came to hate someone without a memory, as one fades, or a world just
  // loaded), and those it has got over are forgotten.
  private heldHates(npc: Npc): void {
    let noted = this.hating.get(npc);
    for (const [other, v] of npc.impressions) {
      if (v > this.data.hateAt) continue;
      if (!noted) this.hating.set(npc, (noted = new Set()));
      noted.add(other);
    }
    if (noted) for (const other of noted) if (npc.impressionOf(other) >= this.data.overHateAt) noted.delete(other);
  }

  // How well `npc` gets on with `other` (or the player's character) by nature: -1 to 1 (see Memories.chemistry).
  chemistry(npc: Npc, other: Npc | typeof YOU): number {
    return chemistryOf(this.minds, npc.data.name, other === YOU ? this.playerName : other.data.name);
  }

  // `eater` just ate: anyone close by who is starving with no food of their own takes it badly.
  witnessEating(eater: Npc): void {
    const w = this.data.witness;
    let ev: number | null | undefined; // (the meal, in the event log, once someone minds it)
    for (const npc of this.main.others) {
      if (npc === eater || dist(npc, eater) > w.radius) continue;
      if (npc.life.value >= npc.life.max * w.below || npc.pouch?.hasFood || !can(npc, 'resent') || !can(eater, 'answer')) continue;
      ev ??= this.causes?.event('ate', eater.id, 'ATE IN FRONT OF THE HUNGRY') ?? null;
      this.remember(npc, eater, 'ateInFront', w.change, {}, ev);
      this.record('witness', npc, eater);
      if (worldRandom() < this.data.sayChance) this.say(npc, this.data.lines.witness, eater.data.name);
    }
  }

  // With nobody watching (Tiers.ts): `count` moments together among `people`, each between two picked at random (nobody
  // walks, so it can't go by who's close), by the same rules as anywhere.
  coarseMoments(people: readonly Npc[], count: number): void {
    for (let k = 0; k < count; k++) {
      const a = pick(people);
      const b = pick(people);
      if (a === b) continue;
      this.meet(a, b);
      this.meet(b, a);
      this.talkTogether(a, b);
    }
  }

  private tick(): void {
    const everyone = [...this.main.others];
    // (A child born this step is family before it first asks for food: the tidy-up below comes after the moments.)
    for (const npc of everyone) this.familyTies(npc);
    // (A baby spends no moments with anyone, and one under five answers for nothing: it's neither asked nor asks. ages.ts)
    const free = everyone.filter((n) => !this.busy(n) && can(n, 'talk'));
    const d = this.data;

    // Moments together.
    for (let i = 0; i < free.length; i++)
      for (let j = i + 1; j < free.length; j++) {
        const [a, b] = [free[i], free[j]];
        if (dist(a, b) > d.talkRadius || worldRandom() >= d.talkChance * this.chatChance(a, b) * this.talkative(a, b)) continue;
        this.meet(a, b);
        this.meet(b, a);
        this.talkTogether(a, b);
      }

    // Enemies keep their distance (and so do those who can't stand the player's character); your characters keep away
    // from whoever you told them to (Dealings.ts).
    const player = this.player && !this.player.absent ? this.player : null;
    for (const npc of free) {
      const enemy = everyone.find((o) => o !== npc && npc.impressionOf(o) <= d.hateAt && dist(npc, o) <= d.avoidRadius);
      const away =
        enemy ??
        (player && npc.opinionOfPlayer <= d.hateAt && distTo(npc, player.pos) <= d.avoidRadius ? player.pos : null) ??
        this.dealings?.keepAway(npc, everyone, d.avoidRadius) ??
        null;
      if (!away || npc.held) continue;
      const dx = npc.x - away.x || worldRandom() - 0.5;
      const dy = npc.y - away.y;
      const len = hypot(dx, dy) || 1;
      npc.walkTo(npc.x + (dx / len) * d.fleeDistance, npc.y + (dy / len) * d.fleeDistance);
    }

    // The player's character, hungry with no food in its bag, asks someone close by.
    const p = d.player;
    if (
      player && !player.asleep && !player.busy && !player.hasFood() &&
      player.life.value < player.life.max * p.askBelow &&
      this.clock.elapsed >= this.playerAskedAt + p.askCooldownMs
    ) {
      const giver = everyone
        .filter((o) => !o.asleep && o.pouch?.hasFood && distTo(o, player.pos) <= p.askRadius && this.willAsk('you', o) > 0)
        .sort((x, y) => this.willAsk('you', y) - this.willAsk('you', x))[0];
      if (giver) {
        this.playerAskedAt = this.clock.elapsed;
        this.playerAsks(giver);
      }
    }

    // Spare food is bartered: one that has food it doesn't love swaps it for its favourite.
    const b = d.barter;
    const askable = free.filter((n) => can(n, 'answer'));
    for (const a of askable) {
      if (!a.favourite || !a.pouch?.hasFood || a.pouch.has(a.favourite) || worldRandom() >= b.chance) continue;
      const want = a.favourite;
      const offer = a.pouch.items.find((item) => item.id !== want);
      const other = offer && askable.find((o) => o !== a && dist(a, o) <= b.radius && o.pouch?.has(want) && !o.pouch.has(offer.id) && this.willAsk(a, o) > 0);
      if (other) this.barter(a, other, offer.id);
    }

    // The generous don't wait to be asked.
    this.offerFood(askable, [...free, ...everyone.filter((n) => !can(n, 'talk') && !n.pouch?.hasFood)]);

    // The hungry ask for food.
    const t = d.trade;
    for (const asker of askable) {
      if (asker.pouch?.hasFood || asker.life.value >= asker.life.max * t.below) continue;
      const withFood = everyone.filter((o) => o !== asker && can(o, 'answer') && o.pouch?.hasFood && !this.kept?.(o, asker) && this.willAsk(asker, o) > 0);
      const near = withFood.filter((o) => dist(asker, o) <= t.radius).sort((x, y) => this.willAsk(asker, y) - this.willAsk(asker, x))[0];
      if (near) {
        if ((this.askedAt.get(asker) ?? -Infinity) + t.cooldownMs > this.clock.elapsed) continue;
        this.askedAt.set(asker, this.clock.elapsed);
        this.ask(asker, near);
      } else if (player && this.askPlayer && !player.asleep && player.hasFood() && distTo(asker, player.pos) <= t.radius) {
        // Nobody else close has food, but the player's character does: it asks it (your character asks you).
        if ((this.askedAt.get(asker) ?? -Infinity) + t.cooldownMs > this.clock.elapsed) continue;
        this.askedAt.set(asker, this.clock.elapsed);
        this.say(asker, d.lines.ask, player.name);
        this.askPlayer(asker);
      } else {
        // Go to the friendliest one with food nearby.
        const friend = withFood
          .filter((o) => dist(asker, o) <= t.seekRadius && asker.impressionOf(o) >= 0)
          .sort((a, b) => asker.impressionOf(b) - asker.impressionOf(a))[0];
        if (friend) asker.walkTo(friend.x, friend.y);
      }
    }
  }

  // `a` spends a moment with `b`: a's impression of b goes up or down (first impressions stick, and some just click).
  // Then love or hate may follow.
  private meet(a: Npc, b: Npc): void {
    const d = this.data;
    const before = a.impressionOf(b);
    const good = worldRandom() < d.goodChance + d.goodPerImpression * before + this.minds.chemistry.goodChance * this.chemistry(a, b);
    const worth = d.momentWorth ?? 1;
    // (A small child is only ever liked for a moment together, and likes: a poor one passes it by. ages.ts)
    const passes = !good && (!can(a, 'resent') || !can(b, 'answer'));
    const cameToHate = !passes && this.remember(a, b, 'chats', good ? worth : -worth);
    this.emit('moment', a, b); // (neither is lonely now: Brain.moment)
    if (!passes) this.record(good ? 'good' : 'bad', a, b);
    if (worldRandom() < d.sayChance) this.say(a, good ? d.lines.good : d.lines.bad, b.data.name);
    const now = a.impressionOf(b);
    if (cameToHate) {
      this.say(a, d.lines.hate, b.data.name);
      this.record('hate', a, b);
    }
    if (!a.partner && !b.partner && now >= d.loveAt && b.impressionOf(a) >= d.loveAt && (this.mayLove?.(a, b) ?? true) && !this.turnedDown(a, b)) {
      a.partner = b;
      b.partner = a;
      this.say(a, d.lines.love, b.data.name);
      this.record('love', a, b);
      if (d.text.love) this.chat.note(d.text.love.replace('{a}', a.data.name).replace('{b}', b.data.name), [a.data.name, b.data.name]);
    }
  }

  // Would one of these two, about to fall in love, not have it for a dead partner's sake? The one turned down remembers it.
  private turnedDown(a: Npc, b: Npc): boolean {
    const m = this.mourning;
    if (!m) return false;
    const faith = [a, b].map((n) => m.keepsFaithWith(n));
    if (!faith[0] && !faith[1]) return false;
    if (faith[0] && faith[1]) return true; // (both still with their dead: neither asks)
    const [npc, suitor, dead] = faith[0] ? [a, b, faith[0]] : [b, a, faith[1]!];
    if (suitor.memories.has(npc, ['turnedDown'])) return true; // (not asked again so soon)
    m.stats.turnedDown++;
    const ev = this.causes?.event('turned-down', npc.id, `STILL WITH ${dead.name}`, { target: suitor.id, detail: { dead: dead.name, days: m.daysDead(dead) } }) ?? null;
    this.remember(suitor, npc, 'turnedDown', this.data.turnedDown ?? -2, {}, ev);
    return true;
  }

  // What `npc` has against `other`: the reason it gives, and the one that weighs most (kinds of memory; reasons.ts).
  // Null = nothing.
  grudge(npc: Npc, other: Npc): { said: string; weighed: string } | null {
    const g = given(npc.memories.reasons(other, this.clock.elapsed), (r) => r.n, this.petty(npc));
    return g && { said: g.said.kind, weighed: g.weighed.kind };
  }

  // ---------- talking: insults, deep talks, gossip, persuasion (MINDS.md 4.4, minds.json talk) ----------

  // One more thing `a` and `b` may do in a moment together, at most one: an insult (feuds grow by themselves), a deep
  // talk (good chemistry), gossip (one tells the other about someone else) or persuasion (a strong value rubs off).
  private talkTogether(a: Npc, b: Npc): void {
    const t = this.minds.talk;
    if (!t?.enabled || !can(a, 'choose') || !can(b, 'choose')) return;
    const r = this.random;
    const [x, y] = r() < 0.5 ? [a, b] : [b, a]; // who starts
    const chem = this.chemistry(x, y);
    // The one who dislikes the other more may insult it.
    const [hater, other] = x.impressionOf(y) <= y.impressionOf(x) ? [x, y] : [y, x];
    if (hater.impressionOf(other) <= t.insult.dislikeFrom && r() < t.insult.chance * (1 + Math.max(0, -chem)) * (2 - hater.life.value / Math.max(1, hater.life.max))) { // (the hungry have a short temper)
      const ev = this.causes?.event('insult', hater.id, 'INSULTED', { target: other.id }) ?? null;
      this.remember(other, hater, 'insulted', t.insult.value, {}, ev);
      this.talked.insults++;
      this.record('insult', other, hater);
      if (r() < this.data.sayChance) this.say(hater, t.lines.insult, other.data.name);
      return;
    }
    const grown = can(x, 'confide') && can(y, 'confide');
    if (grown && chem >= t.deep.chemistryFrom && x.impressionOf(y) >= t.deep.likeFrom && y.impressionOf(x) >= t.deep.likeFrom && r() < t.deep.chance) {
      const ev = this.causes?.event('deep-talk', x.id, 'A DEEP TALK', { target: y.id }) ?? null;
      this.remember(x, y, 'deepTalk', t.deep.value, {}, ev);
      this.remember(y, x, 'deepTalk', t.deep.value, {}, ev);
      this.talked.deep++;
      this.record('deep', x, y);
      if (r() < this.data.sayChance) this.say(x, t.lines.deep, y.data.name);
      return;
    }
    if (r() < t.gossip.chance && this.gossip(x, y)) return;
    if (grown && r() < t.persuade.chance) this.persuade(x, y);
  }

  // `teller` tells `listener` the strongest thing it remembers about someone else (not about the listener), from the
  // last few days. The listener believes it by how much it likes the teller (and more readily when it already thinks
  // the same way of them), and remembers it as heard from the teller: weaker each time it's passed on, now and then
  // exaggerated; an act it judges by its own values. False = it had nothing to tell (or nothing new for them).
  private gossip(teller: Npc, listener: Npc): boolean {
    const g = this.minds.talk.gossip;
    const now = this.clock.elapsed;
    const here = this.main.others;
    // (Against somebody, what's passed on is the reason it gives, told with all the weight of what it feels: reasons.ts. When
    // that's nothing one can tell, like never having got on, it keeps the rest to itself, and tells of somebody else.)
    const kept = new Set<Npc | typeof YOU>();
    let found: ReturnType<typeof teller.memories.tellable>;
    let m: Memory | undefined;
    do {
      found = teller.memories.tellable(now, now - g.recentMs, g.minTell, (about) => about === listener || kept.has(about) || (about !== YOU && !here.includes(about)));
      if (!found) return false;
      const { about, worth, memory } = found;
      const why = worth < 0 && about !== YOU ? this.grudge(teller, about)?.said : null;
      m = why ? teller.memories.grievances(about, now, now - g.recentMs).filter((x) => x.kind === why).sort((a, b) => b.at - a.at)[0] : memory;
      if (!m) kept.add(about);
    } while (!m);
    const { about, worth } = found;
    const k = this.minds.kinds[m.kind];
    const story = m.from && m.story ? m.story : fillLabel(k.told ?? k.label, m, teller.data.name);
    if (listener.memories.heard(about, teller.data.name, story)) return false; // nothing new to them
    this.talked.gossip++;
    if (about === YOU) this.talked.aboutYou++;
    if (this.random() < this.data.sayChance) this.say(teller, this.minds.talk.lines.gossip, listener.data.name);
    const opinion = about === YOU ? listener.opinionOfPlayer : listener.impressionOf(about);
    if (this.random() >= beliefChance(g.believe, listener.impressionOf(teller), opinion, worth)) {
      this.talked.doubted++;
      return true;
    }
    this.talked.believed++;
    const hops = (m.hops ?? 0) + 1;
    const act = m.act ?? (m.kind.startsWith('act:') ? m.kind.slice(4) : undefined);
    const exaggerated = this.random() < g.exaggerate;
    if (exaggerated) this.talked.exaggerated++;
    const a = act && this.acts?.enabled ? this.acts.acts[act] : undefined;
    const value = a
      ? judged(a, this.valuesOf(listener), opinion, this.data.hateAt, this.data.loveAt, this.acts!.bias) * this.minds.chat.hearsay * pow(g.retell, (hops - 1)) * (exaggerated ? g.exaggerateBy : 1)
      : retold(worth, g.retell, exaggerated, g.exaggerateBy);
    if (Math.abs(value) < g.minHeard) return true; // believed, but it doesn't change its mind
    const aboutName = about === YOU ? this.playerName : about.data.name;
    const ev = this.causes?.event('gossip', teller.id, 'TOLD', { target: listener.id, detail: { about: aboutName, story } }) ?? null;
    this.heard(listener, about, value, { from: teller.data.name, story, act, hops, name: m.name }, ev);
    this.note('gossip', listener.data.name, aboutName, about === YOU ? listener.opinionOfPlayer : listener.impressionOf(about), story, teller.data.name);
    if (about === YOU && g.note)
      this.chat.note(g.note.replace('{a}', teller.data.name).replace('{b}', listener.data.name).replace('{story}', story), [teller.data.name, listener.data.name], false);
    return true;
  }

  // `talker` talks `listener` round: its strongest value (strong enough: talk.persuade.strongFrom) rubs off on the
  // listener, if the listener likes it enough, by how open the listener is (1 - firmness).
  private persuade(talker: Npc, listener: Npc): void {
    const p = this.minds.talk.persuade;
    if (listener.impressionOf(talker) < p.likeFrom) return;
    const tv = this.valuesOf(talker);
    const name = (Object.keys(tv) as ValueName[]).sort((x, y) => Math.abs(tv[y]) - Math.abs(tv[x]))[0];
    if (!name || Math.abs(tv[name]) < p.strongFrom) return;
    const lv = this.valuesOf(listener);
    const was = lv[name];
    lv[name] = Math.round(persuaded(was, tv[name], p.step, this.firmness(listener, name), 1) * 10) / 10;
    if (lv[name] === was) return;
    this.talked.persuaded++;
    if (this.random() < this.data.sayChance) this.say(talker, this.minds.talk.lines.persuade, listener.data.name);
  }

  // `npc` believed something it heard about `about`, worth `value`: a memory of gossip, bad or good.
  private heard(npc: Npc, about: Npc | typeof YOU, value: number, names: MemoryNames, cause: number | null = null): void {
    this.remember(npc, about, value < 0 ? HEARD_BAD : HEARD_GOOD, value, names, cause);
  }

  // `asker` asks `giver` for food. The more the giver likes them, the likelier it shares.
  private ask(asker: Npc, giver: Npc): void {
    const t = this.data.trade;
    this.askFor(asker, giver, Math.max(0, t.base + t.perImpression * giver.impressionOf(asker)));
  }

  // Someone who holds that sharing is good (SHARING above trade.offer.from), not hungry itself and with food on it,
  // offers one to the hungriest with none, close by, without being asked: the higher its SHARING, the more readily. So
  // what it values shows in what it does, not only in what it says yes to. Never to someone it hates, and one of yours
  // only as you told it to treat them (Dealings).
  private offerFood(givers: Npc[], takers: Npc[]): void {
    const t = this.data.trade;
    if (!t.offer) return;
    for (const giver of givers) {
      if (!giver.pouch?.hasFood || giver.life.value < giver.life.max * t.below || this.kept?.(giver)) continue;
      const keen = (this.valuesOf(giver).SHARING - t.offer.from) / 100;
      if (keen <= 0) continue;
      const hungry = takers
        .filter((o) => o !== giver && !o.pouch?.hasFood && o.life.value < o.life.max * t.below && dist(giver, o) <= t.offer!.radius && giver.impressionOf(o) > this.data.hateAt)
        .sort((a, b) => a.life.value / a.life.max - b.life.value / b.life.max)[0];
      if (!hungry || worldRandom() >= t.offer.chance * keen * this.shareChance(giver, hungry, 1)) continue;
      const item = giver.pouch.takeFood() as ItemDef;
      hungry.pouch?.add(item.id);
      this.say(giver, this.data.lines.give, hungry.data.name, item.name.toLowerCase());
      const ev = this.gaveFood(giver, hungry, item, 'OFFERED FOOD');
      this.remember(hungry, giver, 'fedMe', t.thanks, { item: item.name.toUpperCase() }, ev);
      this.remember(giver, hungry, 'iFedThem', t.given, { item: item.name.toUpperCase() }, ev);
      this.record('give', giver, hungry, item.name.toUpperCase());
      this.act(giver, 'give_food', hungry.data.name, giver, [hungry], ev);
      this.offered++;
    }
  }

  // `asker` asks `giver` for food, and it gives some with `usual` chance (one of your characters by how you told it
  // to deal with them: Dealings). (Hard times' NEGOTIATE asks this way too, its band behind it: HardTimes.ts.) True =
  // it got some.
  // (`fetch` takes the food out of the giver's store, if it says yes; `child` = who it is asked for.)
  askFor(asker: Npc, giver: Npc, usual: number, fetch?: () => ItemDef | null, child?: Npc): boolean {
    this.say(asker, this.data.lines.ask, giver.data.name);
    // (One still bound to its dead asks for them too.)
    for (const d of this.mourning?.countedIn(asker) ?? []) this.causes?.event('counted-in', asker.id, `ASKED FOR ${d.name} TOO`, { target: giver.id, detail: { dead: d.name, days: this.mourning!.daysDead(d) } });
    // A user's creator character puts it to its user (step 27: Control.ts), unless it's set to decide by itself: then
    // it has decided already (true = it gives some).
    const asked = giver.owner ? this.question?.(giver, asker) : undefined;
    if (asked !== undefined) {
      if (asked === true) return this.handOver(giver, asker, child);
      if (asked === false) this.refuseFood(giver, asker, child);
      return false;
    }
    const chance = this.shareChance(giver, asker, this.bySharing(giver, usual));
    // (`fetch` = it comes out of their store: what is in their hands stays there.)
    // (Asked again as they stand there: a child of theirs may have gone hungry while the asker was on the way.)
    if (((giver.pouch?.hasFood && !this.kept?.(giver, asker)) || fetch) && worldRandom() < chance) return this.handOver(giver, asker, child, fetch?.());
    this.refuseFood(giver, asker, child);
    return false;
  }

  // A creator character asked for food asks its user (Control.put): true / false = it decided at once (AUTO),
  // 'waiting' = its user (or the timer) will. Undefined = not a creator character's question.
  question: ((giver: Npc, asker: Npc) => boolean | 'waiting' | undefined) | null = null;

  // `giver` hands `asker` one food from its pouch (false: it has none).
  handOver(giver: Npc, asker: Npc, child?: Npc, fromStore?: ItemDef | null): boolean {
    const t = this.data.trade;
    const item = fromStore ?? (giver.pouch?.hasFood && !this.kept?.(giver, asker) ? giver.pouch.takeFood() : null);
    if (!item) return false;
    asker.pouch?.add(item.id); // eaten from the pouch as soon as it's free
    this.say(giver, this.data.lines.give, asker.data.name, item.name.toLowerCase());
    const ev = this.gaveFood(giver, asker, item, 'GAVE FOOD', child);
    this.remember(asker, giver, 'fedMe', t.thanks, { item: item.name.toUpperCase() }, ev);
    this.remember(giver, asker, 'iFedThem', t.given, { item: item.name.toUpperCase() }, ev);
    this.record('give', giver, asker, item.name.toUpperCase());
    this.act(giver, 'give_food', asker.data.name, giver, [asker], ev);
    return true;
  }

  // `giver` won't give `asker` food.
  refuseFood(giver: Npc, asker: Npc, child?: Npc): void {
    const t = this.data.trade;
    this.say(giver, this.data.lines.refuse, asker.data.name);
    const ev = this.causes?.event('refused-food', giver.id, 'REFUSED FOOD', { target: asker.id, ...(child && { detail: { for: child.data.name } }) }) ?? null;
    this.remember(asker, giver, 'refusedMe', t.refused, {}, ev);
    this.record('refuse', giver, asker);
    this.act(giver, 'refuse_food', asker.data.name, giver, [asker], ev);
  }

  // Food given, in the event log (Causes.ts): the memories it leaves point back at it.
  private gaveFood(giver: Npc | typeof YOU, to: Npc | typeof YOU, item: ItemDef, reason = 'GAVE FOOD', child?: Npc): number | null {
    this.emit('gave-food', giver, to); // (Skills.ts: CARING)
    return this.causes?.event('gave-food', giver === YOU ? YOU : giver.id, reason, { target: to === YOU ? YOU : to.id, detail: { item: item.name.toUpperCase(), ...(child && { for: child.data.name }) } }) ?? null;
  }

  // ---------- hard times (HardTimes.ts, hardtimes.json) ----------

  // `asker` traded `giver` a thing (a coin...) for one of its food: the giver likes the gift (as any gift: gifts.likes),
  // the asker remembers the deal. In the Social log.
  traded(asker: Npc, giver: Npc, thing: ItemDef, food: ItemDef, child?: Npc): void {
    const ev = this.causes?.event('trade', asker.id, 'TRADED FOR FOOD', { target: giver.id, detail: { gave: thing.name.toUpperCase(), got: food.name.toUpperCase(), ...(child && { for: child.data.name }) } }) ?? null;
    this.remember(giver, asker, 'gaveMe', this.giftLikes(thing), { item: thing.name.toUpperCase() }, ev);
    this.remember(asker, giver, 'tradedWithMe', this.data.barter.agreed, { item: thing.name.toUpperCase() }, ev);
    this.record('trade', asker, giver, thing.name.toUpperCase(), food.name.toUpperCase());
  }

  // `giver` wouldn't trade its food for `asker`'s thing: like a swap turned down.
  refusedTrade(asker: Npc, giver: Npc, thing: ItemDef, child?: Npc): void {
    const ev = this.causes?.event('refused-trade', giver.id, 'REFUSED A TRADE', { target: asker.id, detail: { offered: thing.name.toUpperCase(), ...(child && { for: child.data.name }) } }) ?? null;
    this.remember(asker, giver, 'noSwap', this.data.barter.refused, {}, ev);
    this.record('noSwap', asker, giver, thing.name.toUpperCase(), 'FOOD');
  }

  // `thief` stole `item` (from `victim`'s pouch, or, with no victim, your stash) at `at`. Everyone awake who sees it
  // judges it by their own values (acts.json steal_food); the one robbed, if it sees (awake and near enough), also
  // remembers it was robbed (minds.json stoleFromMe, worth hardtimes.json steal.caught). Who saw it.
  stole(thief: Npc, victim: Npc | null, item: ItemDef, at: { x: number; y: number }, caught: number, why?: { child?: Npc; own?: string }): Npc[] {
    const name = victim ? victim.data.name : this.playerName;
    const ev = this.causes?.event('theft', thief.id, 'STOLE FOOD', { target: victim ? victim.id : YOU, detail: { item: item.name.toUpperCase(), ...(why?.child && { for: why.child.data.name }), ...(why?.own && { own: why.own }) } }) ?? null;
    const saw = this.act(thief, 'steal_food', name, at, victim ? [victim] : [], ev);
    const a = this.acts?.enabled ? this.acts.acts.steal_food : undefined;
    if (victim && !victim.asleep && distTo(victim, at) <= (a?.seenRadius ?? this.data.witness.radius)) {
      this.remember(victim, thief, 'stoleFromMe', caught, { item: item.name.toUpperCase() }, ev);
      if (!saw.includes(victim)) saw.push(victim);
    }
    this.record('steal', thief, victim ?? thief, item.name.toUpperCase());
    return saw;
  }

  // `about` let `npc` live by its store, or wouldn't, or ate more of it than was said... (Farming.ts; social.json stores).
  ofStores(npc: Npc, about: Npc, kind: string, ev: number | null): void {
    this.remember(npc, about, kind, this.data.stores[kind], {}, ev);
  }

  // `a` and `b` banded together in hard times: they think better of each other (minds.json bandMate).
  bandMates(a: Npc, b: Npc, by: number): void {
    const ev = this.causes?.event('band', a.id, 'BANDED TOGETHER', { target: b.id }) ?? null;
    this.remember(a, b, 'bandMate', by, {}, ev);
    this.remember(b, a, 'bandMate', by, {}, ev);
  }

  // `a` offers `other` its `offer` for one of other's food that `a` loves. Other always agrees if it gets its own
  // favourite; otherwise, the more it likes `a`, the likelier. It never gives away its own favourite.
  private barter(a: Npc, other: Npc, offer: string): void {
    const b = this.data.barter;
    const want = a.favourite!;
    const offered = a.pouch!.items.find((item) => item.id === offer)!.name.toLowerCase();
    const wanted = other.pouch!.items.find((item) => item.id === want)!.name.toLowerCase();
    this.say(a, this.data.lines.offer, other.data.name, offered, wanted);
    const usual = offer === other.favourite ? 1 : b.base + b.perImpression * other.impressionOf(a);
    const yes = want !== other.favourite && worldRandom() < this.shareChance(other, a, offer === other.favourite ? usual : this.bySharing(other, usual));
    if (yes) {
      // Both take theirs out first, so a full pouch still has room for what it gets.
      const given = a.pouch!.take(offer)!;
      const got = other.pouch!.take(want)!;
      other.pouch!.add(given.id);
      a.pouch!.add(got.id);
      this.say(other, this.data.lines.swap, a.data.name, offered, wanted);
      const ev = this.causes?.event('swap', a.id, 'SWAPPED FOOD', { target: other.id, detail: { gave: offered.toUpperCase(), got: wanted.toUpperCase() } }) ?? null;
      this.remember(a, other, 'swapped', b.agreed, {}, ev);
      this.remember(other, a, 'swapped', b.agreed, {}, ev);
      this.record('swap', a, other, offered.toUpperCase(), wanted.toUpperCase());
    } else {
      this.say(other, this.data.lines.noSwap, a.data.name, offered, wanted);
      const ev = this.causes?.event('refused-swap', other.id, 'REFUSED A SWAP', { target: a.id, detail: { offered: offered.toUpperCase(), wanted: wanted.toUpperCase() } }) ?? null;
      this.remember(a, other, 'noSwap', b.refused, {}, ev);
      this.record('noSwap', other, a, wanted.toUpperCase(), offered.toUpperCase());
    }
  }

  // ---------- your other characters' orders (PartyOrders.ts) ----------

  // One of your characters was told to talk to `b` (TALK TO): they spend a moment together, so each comes away liking
  // the other more or less, as in any moment together (then love or hate may follow).
  moment(a: Npc, b: Npc): void {
    this.meet(a, b);
    this.meet(b, a);
  }

  // `giver` (one of yours, told to: GIVE FOOD TO, GATHER FOR) gave `to` some food: `to` likes it more for it (`bonus`
  // more for its favourite food), and the giver it a little more, as when food is shared.
  // (`repaid` = it was paying back a kindness, the brain's REPAY A KINDNESS: remembered as PAID ME BACK, which isn't a
  // kindness to repay in turn, or the two would hand food to and fro for ever.)
  gave(giver: Npc, to: Npc, item: ItemDef, bonus = 0, repaid = false): void {
    const t = this.data.trade;
    const ev = this.gaveFood(giver, to, item, repaid ? 'PAID BACK A KINDNESS' : 'GAVE FOOD');
    this.remember(to, giver, repaid ? 'repaidMe' : 'fedMe', t.thanks + bonus, { item: item.name.toUpperCase() }, ev);
    this.remember(giver, to, 'iFedThem', t.given, { item: item.name.toUpperCase() }, ev);
    this.record('give', giver, to, item.name.toUpperCase());
    // (Feeding a small child of one's own is no act of sharing for the others to judge.)
    if (!isSmall(to) || (to.carer !== giver && !to.parents.includes(giver.data.name))) this.act(giver, 'give_food', to.data.name, giver, [to], ev);
  }

  // ---------- gifts that aren't food (a coin, a potion...: Things.ts) ----------

  // `giver` gave `to` something that isn't food (passed a coin on to someone it likes a lot, or one of yours was told
  // to: GIVE COIN TO): a moment between them. `to` likes the giver more (gifts.likes: a coin about as much as a
  // favourite food), the giver it a little more. In the Social log and the Events.
  gift(giver: Npc, to: Npc, item: ItemDef): void {
    const g = this.data.gifts;
    const ev = this.causes?.event('gift', giver.id, 'GAVE A GIFT', { target: to.id, detail: { item: item.name.toUpperCase() } }) ?? null;
    this.remember(to, giver, 'gaveMe', this.giftLikes(item), { item: item.name.toUpperCase() }, ev);
    this.remember(giver, to, 'iGaveThem', g.given, { item: item.name.toUpperCase() }, ev);
    this.record('gift', giver, to, item.name.toUpperCase());
    if (worldRandom() < this.data.sayChance) this.say(giver, g.lines, to.data.name, item.name.toLowerCase());
    this.giftNote(giver.data.name, to.data.name, item);
  }

  // How much more someone likes the giver for a gift of `item` (not food).
  giftLikes(item: ItemDef): number {
    return this.data.gifts.likes[item.id] ?? this.data.gifts.likesOther;
  }

  private giftNote(a: string, b: string, item: ItemDef): void {
    const text = this.data.gifts.note;
    if (text) this.chat.note(text.replace('{a}', a).replace('{b}', b).replace('{item}', item.name.toUpperCase()), [a, b], false);
  }

  // ---------- the player's character ----------

  // The player's character spent a moment with `npc` (it was told to talk to it): its opinion of the player goes up
  // or down, the same way as moments between characters (first impressions stick). True if it went well.
  playerMoment(npc: Npc): boolean {
    const d = this.data;
    const good = worldRandom() < d.goodChance + d.goodPerImpression * npc.opinionOfPlayer + this.minds.chemistry.goodChance * this.chemistry(npc, YOU);
    this.remember(npc, YOU, 'chats', good ? 1 : -1);
    this.emit('moment', npc, YOU);
    this.note(good ? 'good' : 'bad', npc.data.name, this.playerName, npc.opinionOfPlayer);
    return good;
  }

  // `npc` heard something the player typed (see src/chat/Reactions.ts): it thinks `by` more (or less) of it.
  playerSaid(npc: Npc, by: number): void {
    if (!by) return;
    this.remember(npc, YOU, 'said', by);
    this.note(by > 0 ? 'good' : 'bad', npc.data.name, this.playerName, npc.opinionOfPlayer);
  }

  // Your character said no when `npc` (with a spark for it) asked for a baby: it thinks `by` less of it (Bonds.ts).
  playerTurnedDown(npc: Npc, by: number): void {
    const ev = this.causes?.event('turned-down', YOU, 'TURNED DOWN', { target: npc.id }) ?? null;
    this.remember(npc, YOU, 'turnedDown', by, {}, ev);
    this.note('bad', npc.data.name, this.playerName, npc.opinionOfPlayer);
  }

  // The player said no when `npc` asked it for food: it thinks less of it (like a refusal between characters).
  playerRefused(npc: Npc): void {
    const ev = this.causes?.event('refused-food', YOU, 'REFUSED FOOD', { target: npc.id }) ?? null;
    this.remember(npc, YOU, 'refusedMe', this.data.trade.refused, {}, ev);
    this.note('refuse', this.playerName, npc.data.name, npc.opinionOfPlayer);
    this.act(YOU, 'refuse_food', npc.data.name, this.player?.pos ?? npc, [npc], ev);
  }

  // `npc` thinks a bit less of the player's character: it was woken up.
  playerAnnoyed(npc: Npc): void {
    const ev = this.causes?.event('woke', YOU, 'WOKE', { target: npc.id }) ?? null;
    this.remember(npc, YOU, 'wokeMe', -1, {}, ev);
    this.note('bad', npc.data.name, this.playerName, npc.opinionOfPlayer);
  }

  // The player's character gave `npc` some food: it likes the player more (`bonus` more for its favourite food).
  playerGave(npc: Npc, item: ItemDef, bonus = 0): void {
    const ev = this.gaveFood(YOU, npc, item);
    this.remember(npc, YOU, 'fedMe', this.data.trade.thanks + bonus, { item: item.name.toUpperCase() }, ev);
    this.note('give', this.playerName, npc.data.name, npc.opinionOfPlayer, item.name.toUpperCase());
    this.act(YOU, 'give_food', npc.data.name, this.player?.pos ?? npc, [npc], ev);
  }

  // The player's character gave `npc` something that isn't food (HOLD it, then GIVE COIN...): it likes the player more
  // for it (`liked`: gifts.likes, unless said otherwise). In the Social log and the Events.
  playerGift(npc: Npc, item: ItemDef, liked = this.giftLikes(item)): void {
    const ev = this.causes?.event('gift', YOU, 'GAVE A GIFT', { target: npc.id, detail: { item: item.name.toUpperCase() } }) ?? null;
    this.remember(npc, YOU, 'gaveMe', liked, { item: item.name.toUpperCase() }, ev);
    this.note('gift', this.playerName, npc.data.name, npc.opinionOfPlayer, item.name.toUpperCase());
    this.giftNote(this.playerName, npc.data.name, item);
  }

  // The player's character ate `victim`: everyone close enough to see it thinks much worse of it,
  // and the victim's partner can't stand it (for good, unless you're extraordinarily kind to it after).
  // (Those who saw it judge it by their own values: acts.json eat_person; with acts off, sawEat for everyone.)
  playerAte(victim: Npc): void {
    const p = this.data.player;
    const partner = victim.partner && this.main.others.includes(victim.partner) ? victim.partner : null;
    const ev = this.causes?.event('ate-person', YOU, 'ATE', { target: victim.id, detail: { name: victim.data.name } }) ?? null;
    if (partner) {
      this.remember(partner, YOU, 'atePartner', p.atePartner, { name: victim.data.name }, ev);
      this.note('witness', partner.data.name, this.playerName, partner.opinionOfPlayer);
    }
    for (const npc of this.act(YOU, 'eat_person', victim.data.name, victim, [victim, ...(partner ? [partner] : [])], ev))
      this.note('witness', npc.data.name, this.playerName, npc.opinionOfPlayer);
  }

  // A monster ate `prey` (Mimics.ts): those who saw it judge it (it showed its true form doing it), and the one it ate's
  // partner can't stand it from then on.
  monsterAte(monster: Npc, prey: Npc): void {
    const partner = prey.partner && prey.partner !== monster && this.main.others.includes(prey.partner) ? prey.partner : null;
    const ev = this.causes?.event('ate-person', monster.id, 'ATE', { target: prey.id, detail: { name: prey.data.name }, causedBy: this.causes.causeOf(prey, 'eaten') }) ?? null;
    if (partner) this.remember(partner, monster, 'atePartner', this.data.player.atePartner, { name: prey.data.name }, ev);
    this.act(monster, 'eat_person', prey.data.name, prey, [prey, ...(partner ? [partner] : [])], ev);
  }

  // `doer` did act `id` (acts.json) to `name` at `at`: everyone awake who could see it (within its seenRadius, less in the
  // dark), but not those in `skip`, judges it by their own values and remembers the doer for it (Values.judged). Your
  // character judges its own acts too (ownAct). Returns those who changed their mind about the doer.
  // `cause` = the event in the log this act is (food given, a theft...); without one, the act is logged as its own.
  act(doer: Npc | typeof YOU, id: string, name: string, at: { x: number; y: number }, skip: readonly Npc[] = [], cause: number | null = null): Npc[] {
    const acts = this.acts;
    const a = acts?.enabled ? acts.acts[id] : undefined;
    const ev = cause ?? this.causes?.event('act', doer === YOU ? YOU : doer.id, id.toUpperCase().replace(/_/g, ' '), { detail: { about: name } }) ?? null;
    if (!acts || !a) {
      // No acts: the old rule for eating someone (sawEat), nothing for the rest.
      if (id !== 'eat_person') return [];
      const saw = this.main.others.filter((n) => n !== doer && !skip.includes(n) && !n.asleep && distTo(n, at) <= this.data.witness.radius);
      for (const n of saw) this.remember(n, doer, 'sawEat', this.data.player.sawEat, { name }, ev);
      return saw;
    }
    const judges: Npc[] = [];
    for (const npc of this.watchers(id, at, [...skip, ...(doer === YOU ? [] : [doer])])) {
      const opinion = doer === YOU ? npc.opinionOfPlayer : npc.impressionOf(doer);
      const change = judged(a, this.valuesOf(npc), opinion, this.data.hateAt, this.data.loveAt, acts.bias) * (this.upbringing?.judgeBy(npc, a) ?? 1);
      // Learning from life: seeing someone it likes do it, it comes to approve of it a little (Upbringing.ts).
      if (this.upbringing?.likes(opinion)) this.upbringing.learn(npc, a, 1);
      if (Math.abs(change) < acts.minChange) continue;
      this.remember(npc, doer, `act:${id}`, change, { name }, ev);
      judges.push(npc);
    }
    // ...and those on the wrong end of it (the one refused, the eaten one's partner) turn against it. (Not acts that
    // do them good: food given, a fight on their behalf.)
    if (this.upbringing && approvalSign(a) < 0) for (const v of skip) if (v !== doer && this.main.others.includes(v) && can(v, 'resent')) this.upbringing.learn(v, a, -1);
    this.acted[id] = (this.acted[id] ?? 0) + 1;
    this.judgedBy += judges.length;
    if (doer === YOU) this.ownAct?.(id);
    return judges;
  }

  // Would someone (awake) at `pos` see act `id` done at `at` (the same reach as watchers: less in the dark)? Your main
  // character, for hard times' thefts (HardTimes.ts).
  sees(id: string, pos: { x: number; y: number }, at: { x: number; y: number }): boolean {
    const a = this.acts?.enabled ? this.acts.acts[id] : undefined;
    if (!a) return false;
    const radius = a.seenRadius * (1 - this.acts!.darkSight * Math.min(1, Math.max(0, this.darkness())));
    return hypot(pos.x - at.x, pos.y - at.y) <= radius;
  }

  // Who would see act `id` (acts.json) done at `at`: everyone awake within its seenRadius (less in the dark), but not
  // those in `skip` (the eye: EAT (2 WATCHING) in the menu, and an eye over each of them). With acts off, nobody.
  watchers(id: string, at: { x: number; y: number }, skip: readonly Npc[] = []): Npc[] {
    const a = this.acts?.enabled ? this.acts.acts[id] : undefined;
    if (!a) return [];
    const radius = a.seenRadius * (1 - this.acts!.darkSight * Math.min(1, Math.max(0, this.darkness())));
    return this.main.others.filter((n) => can(n, 'witness') && !skip.includes(n) && !n.asleep && distTo(n, at) <= radius);
  }

  // ---------- what you say in the chat: claims (gossip, lies) and persuasion (MINDS.md 4.4, minds.json chat) ----------

  // What a message of yours is: a claim about someone (their name and one of a claim's words), persuasion (one of a
  // phrase's words), or neither (null: the usual reactions, reactions.json).
  parseTalk(text: string): { claim: Claim; about: Npc } | { phrase: Phrase } | null {
    const c = this.minds.chat;
    if (!c) return null;
    const claim = findClaim(text, c.claims);
    if (claim) {
      const me = this.player?.pos ?? { x: 0, y: 0 };
      const name = findName(text, this.main.everyone.map((n) => ({ name: n.data.name, near: distTo(n, me) })), c.stopWords);
      const about = name ? this.main.everyone.find((n) => n.data.name === name) : undefined;
      if (about) return { claim, about };
    }
    const phrase = findPhrase(text, c.persuade.phrases);
    return phrase ? { phrase } : null;
  }

  // `npc` heard you say `claim` about `about`. Returns how it takes it (a key of minds.json chat.lines): it already
  // knew (KNEW), caught you lying (CAUGHT, or LIED ABOUT ME when it's about itself), was told on (TOLD ON), flattered,
  // believed you (BELIEVED: a memory heard from you, a lie believed makes a real one) or not (DOUBTED).
  heardClaim(npc: Npc, claim: Claim, about: Npc): string {
    const c = this.minds.chat;
    this.talked.claims++;
    const here = this.main.others;
    const isTrue = here.some((n) => n.memories.has(about, claim.evidence));
    const loyalty = Math.max(0, this.valuesOf(npc).LOYALTY) / 100;
    const negative = !claim.good;
    // (your claim, in the event log: what it makes of it points back at it)
    const ev = this.causes?.event('claim', YOU, isTrue ? 'TOLD THE TRUTH' : 'MADE A CLAIM', { target: npc.id, detail: { about: about.data.name, story: claim.story } }) ?? null;
    if (npc === about) {
      if (!negative) {
        this.remember(npc, YOU, 'said', 1, {}, ev);
        return 'flattered';
      }
      if (isTrue) {
        this.remember(npc, YOU, 'toldOnMe', c.caught.toldOn, {}, ev);
        return 'toldOn';
      }
      this.caught(npc, about, 'liedAboutMe', c.caught.liedAboutMe * (1 + loyalty), ev);
      return 'liedAboutMe';
    }
    if (npc.memories.has(about, claim.evidence)) {
      this.talked.knew++;
      return 'knew';
    }
    if (!isTrue && claim.contrary.length && npc.memories.has(about, claim.contrary)) {
      this.caught(npc, about, 'lied', c.caught.lied * (1 + loyalty), ev);
      return 'caught';
    }
    // The value it would have: what it makes of the act by its own values (less: it didn't see it), or the claim's.
    const opinion = npc.impressionOf(about);
    const act = claim.act && this.acts?.enabled ? this.acts.acts[claim.act] : undefined;
    const value = act ? judged({ ...act, size: claim.size ?? act.size * c.hearsay }, this.valuesOf(npc), opinion, this.data.hateAt, this.data.loveAt, this.acts!.bias) : (claim.value ?? 0);
    if (this.random() >= beliefChance(c.believe, npc.opinionOfPlayer, opinion, value || (negative ? -1 : 1))) {
      this.talked.doubtedYou++;
      return 'doubted';
    }
    this.talked.claimsBelieved++;
    if (Math.abs(value) >= c.minHeard) {
      this.heard(npc, about, value, { from: this.playerName, story: claim.story, act: claim.act, hops: 1 }, ev);
      this.note('gossip', npc.data.name, about.data.name, npc.impressionOf(about), claim.story, this.playerName);
    }
    return 'believed';
  }

  // `npc` caught you lying about `about`: it remembers you for it (`kind`: LIED TO ME, or TOLD LIES ABOUT ME), and the
  // Events say so.
  private caught(npc: Npc, about: Npc, kind: string, by: number, cause: number | null = null): void {
    this.talked.caught++;
    this.remember(npc, YOU, kind, by, {}, cause);
    this.note('bad', npc.data.name, this.playerName, npc.opinionOfPlayer);
    const n = this.minds.chat.notes;
    const text = npc === about ? n.liedAboutMe : n.caught;
    if (text) this.chat.note(text.replace('{name}', npc.data.name).replace('{about}', about.data.name), npc === about ? [npc.data.name] : [npc.data.name, about.data.name], false);
  }

  // `npc` heard you say something to change what it holds right or wrong (`phrase`). Returns how it takes it (a key of
  // minds.json chat.lines): it doesn't listen to you (IGNORED), disagrees (its value is too far the other way), or
  // agrees (its value moves your way, by how open it is and how much it likes you; at most once per `cooldownMs` each).
  heardPersuasion(npc: Npc, phrase: Phrase, cooldownMs: number): string {
    const p = this.minds.chat.persuade;
    const like = npc.opinionOfPlayer;
    if (like < p.likeFrom) return 'ignored';
    const name = phrase.value as ValueName;
    const v = this.valuesOf(npc);
    if (!(name in v)) return 'ignored';
    if (v[name] * phrase.sign <= -p.against) return 'disagreed';
    const key = `${npc.id}|${name}`;
    const now = this.clock.elapsed;
    if (now - (this.persuadedAt.get(key) ?? -Infinity) < cooldownMs) return 'agreed';
    for (const [k, at] of this.persuadedAt) if (now - at >= cooldownMs) this.persuadedAt.delete(k); // (only those still cooling down are kept)
    this.persuadedAt.set(key, now);
    const was = v[name];
    v[name] = Math.round(persuaded(was, phrase.sign * 100, p.step, this.firmness(npc, name), like / p.likeFull) * 10) / 10;
    if (v[name] !== was) this.talked.persuadedByYou++;
    return 'agreed';
  }

  // A newcomer (a stranger, or one back from out in the world) hears what the people here say about you (minds.json
  // infamy, like Kenshi's bounties): the average of what each one who knows you thinks of you for what you've done.
  newcomer(npc: Npc): void {
    const f = this.minds.infamy;
    if (!f?.enabled) return;
    const now = this.clock.elapsed;
    const told = this.main.everyone.filter((n) => n !== npc && n.memories.knows(YOU)).map((n) => n.memories.deeds(YOU, now));
    if (!told.length) return;
    const value = (told.reduce((a, b) => a + b, 0) / told.length) * f.share;
    if (Math.abs(value) < f.minChange) return;
    this.talked.infamy++;
    const ev = this.causes?.event('heard-of-you', npc.id, 'HEARD OF YOU', { target: YOU, detail: { from: told.length } }) ?? null;
    this.heard(npc, YOU, value, { from: f.from, story: value < 0 ? f.badStory : f.goodStory, hops: 1 }, ev);
  }

  // What `npc` holds right or wrong (Values.ts): given the first time it's needed (a newcomer's from its kind and
  // nature; one born here, a share of its parents' plus a little noise) and kept (saved with it).
  valuesOf(npc: Npc): Values {
    if (npc.values) return npc.values;
    const v = this.minds.values;
    const seed = `${npc.data.name}|${npc.id}`;
    const parents = npc.parents
      .map((p) => (p === this.playerName ? (this.playerValues?.() ?? null) : (this.main.everyone.find((o) => o.data.name === p)?.values ?? null)))
      .filter((x): x is Values => !!x);
    npc.values = parents.length ? childValues(v, parents, seed) : startValues(v, seed, npc.data.name.replace(/ \d+$/, ''), !!npc.data.monster);
    return npc.values;
  }

  // The player's character asks `giver` for food: the more it likes the player, the likelier it shares.
  private playerAsks(giver: Npc): void {
    const t = this.data.trade;
    const player = this.player!;
    player.say(pick(this.data.lines.ask).replace('{name}', giver.data.name));
    if (worldRandom() < this.shareChance(giver, 'you', this.bySharing(giver, Math.max(0, t.base + t.perImpression * giver.opinionOfPlayer)))) {
      const item = giver.pouch!.takeFood() as ItemDef;
      player.receive(item.id);
      this.say(giver, this.data.lines.give, this.playerName, item.name.toLowerCase());
      const ev = this.gaveFood(giver, YOU, item);
      this.remember(giver, YOU, 'iFedThem', t.given, { item: item.name.toUpperCase() }, ev);
      this.note('give', giver.data.name, this.playerName, giver.opinionOfPlayer, item.name.toUpperCase());
      this.act(giver, 'give_food', this.playerName, giver, [], ev);
    } else {
      this.say(giver, this.data.lines.refuse, this.playerName);
      const ev = this.causes?.event('refused-food', giver.id, 'REFUSED FOOD', { target: YOU }) ?? null;
      this.note('refuse', giver.data.name, this.playerName, giver.opinionOfPlayer);
      this.act(giver, 'refuse_food', this.playerName, giver, [], ev);
    }
  }

  // How your characters deal with the others (Dealings.ts): as usual for everyone else.
  private chatChance(a: Npc, b: Npc): number {
    return this.dealings?.chatChance(a, b) ?? 1;
  }

  // How readily `giver` shares, its own SHARING value counted (trade.perSharing): someone who holds that sharing is
  // good gives more readily than one who doesn't, even to a friend (`usual` can be over 1 for someone it likes a lot).
  // Never for someone it wouldn't give to at all (0).
  private bySharing(giver: Npc, usual: number): number {
    if (usual <= 0) return usual;
    return Math.min(1, Math.max(0, usual + ((this.data.trade.perSharing ?? 0) * this.valuesOf(giver).SHARING) / 100));
  }

  private shareChance(giver: Npc, asker: Npc | 'you', usual: number): number {
    return this.dealings?.shareChance(giver, asker, usual) ?? usual;
  }

  private willAsk(asker: Npc | 'you', giver: Npc): number {
    return this.dealings?.willAsk(asker, giver) ?? 1;
  }

  private get playerName(): string {
    return this.player?.name ?? '';
  }

  // `npc` remembers something about `about` (a memory of `kind` in minds.json, worth `by`). Every one that isn't a
  // running total (like chats) is logged in the minds' event log (MindLog.ts), and keeps the event's id: a goal it
  // leads to (the brain's REPAY A KINDNESS, KEEP AWAY) says it was caused by it. True = it came to hate them (a change
  // of heart, noted in the Events).
  // `cause` = the event in the log that made the memory (what was done: food given, a theft, gossip...).
  private remember(npc: Npc, about: Npc | typeof YOU, kind: string, by: number, names: MemoryNames = {}, cause: number | null = null): boolean {
    const k = this.minds.kinds[kind];
    // What a child is too small to hold against anybody, or anybody against it (ages.ts), is never remembered.
    if (!holds(npc, by) || (by < 0 && about !== YOU && !can(about, 'answer'))) return false;
    const now = this.clock.elapsed;
    const before = about === YOU ? 0 : npc.impressionOf(about);
    const ev =
      this.mindLog && k && !k.running && by
        ? this.mindLog.add({
            tick: tickOf(now),
            actor: npc.id,
            type: 'memory',
            reason: fillLabel(k.label, names),
            causedBy: cause,
            target: about === YOU ? YOU : about.id,
            detail: { kind, value: by },
          })
        : undefined;
    const users = by && k ? (this.influence?.credit(npc, about, kind, cause) ?? []) : [];
    npc.memories.add(about, kind, by, now, { ...names, ev, ...(users.length ? { users } : {}) });
    // A change of heart (whatever caused it: a moment together, gossip, an insult...): in the Events, once (until it
    // has got over it: heldHates).
    if (about === YOU) return false;
    const after = npc.impressionOf(about);
    let noted = this.hating.get(npc);
    if (after >= this.data.overHateAt) noted?.delete(about);
    if (!(before > this.data.hateAt && after <= this.data.hateAt) || noted?.has(about)) return false;
    if (!noted) this.hating.set(npc, (noted = new Set()));
    noted.add(about);
    this.talked.hates++;
    const why = this.grudge(npc, about);
    if (why) this.causes?.event('hates', npc.id, 'CAME TO HATE THEM', { target: about.id, causedBy: ev ?? null, detail: why });
    if (this.data.text.hate) this.chat.note(this.data.text.hate.replace('{a}', npc.data.name).replace('{b}', about.data.name), [npc.data.name, about.data.name], false);
    return true;
  }

  // Keeps a note of what happened, for the Social view.
  private record(kind: SocialEvent['kind'], a: Npc, b: Npc, item?: string, item2?: string): void {
    this.note(kind, a.data.name, b.data.name, a.impressionOf(b), item, item2);
  }

  private note(kind: SocialEvent['kind'], a: string, b: string, n: number, item?: string, item2?: string): void {
    this.log.push({ kind, a, b, n, item, item2 });
    if (this.log.length > this.data.log.keep) this.log.shift();
    this.emit('log');
  }

  private say(npc: Npc, lines: string[], name: string, item = '', item2 = ''): void {
    if (!lines.length || !this.main.others.includes(npc)) return;
    const line = pick(lines).replace('{name}', name).replace('{item}', item).replace('{item2}', item2);
    this.chat.characterSay(npc.data.name, line);
  }
}

function dist(a: Npc, b: Npc): number {
  return hypot(a.x - b.x, a.y - b.y);
}

// Whether an act is a kind thing (+1: its values add up to more than 0, like giving food) or not (-1: eating someone,
// refusing food).
function approvalSign(a: Act): number {
  return Math.sign(Object.values(a.values).reduce((s, w) => s + (w ?? 0), 0));
}

function distTo(a: Npc, p: { x: number; y: number }): number {
  return hypot(a.x - p.x, a.y - p.y);
}
