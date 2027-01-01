// The minds' event log: every goal a character takes up, drops or puts in a different order (Brain.ts), and what
// caused it (a memory, a need, an order...), as one event each with its own number (id), the tick it happened on, who
// it happened to (a character id: Npc.id, or 'you') and the id of the event that caused it (null = nothing logged
// did: the clock, a need running low). The conductor's analysts read it (docs/MASTER_PLAN.md: "every event carries a
// tick number, an actor and the id of the event that caused it"). Only the last `keep` are kept in memory (Dev Info
// shows them); anything that wants all of them (the year simulator) listens with on().

import { MAX_STEP_MS } from './FrameTime';

// One tick = the world's normal step (100 ms of world time): a day is 864,000 ticks. Worked out from the world time
// lived (the clock's elapsed), so it's the same whatever size of step the world runs in, and nothing reads a clock.
export const TICK_MS = MAX_STEP_MS;
export const tickOf = (elapsed: number) => Math.floor(elapsed / TICK_MS);

export type MindEventType = 'goal-added' | 'goal-dropped' | 'goal-reordered' | 'memory' | 'need' | 'order';

// The world's own events, in the same log (Causes.ts; docs/MASTER_PLAN.md step 11): what happens to the characters
// (gone, born, arrived) and what caused it (where it began starving, a hunt, a beast's attack, the decision to leave,
// a black hole, the explosion, a pregnancy...), and what the characters do to each other that leaves memories (food
// given or refused, a gift, a trade, a swap, a theft, an insult, a deep talk, gossip, an act seen...).
export type WorldEventType =
  | 'gone' | 'born' | 'arrived' | 'catch-up'
  | 'starving' | 'hunt' | 'attack' | 'leaving' | 'pressure' | 'black-hole' | 'explosion'
  | 'expecting' | 'couple' | 'split'
  | 'act' | 'gave-food' | 'refused-food' | 'gift' | 'trade' | 'refused-trade' | 'swap' | 'refused-swap' | 'theft' | 'band'
  | 'insult' | 'deep-talk' | 'gossip' | 'ate' | 'ate-person' | 'claim' | 'heard-of-you' | 'turned-down' | 'woke'
  | 'set-out' // it shut its door and set off to look for people (Farming.ts setOut)
  | 'stays-on' // left alone, and it doesn't go: why (roads)
  | 'taken-in' // it came to another door, and was let in
  | 'lesson' // what hard times, or an easy winter, taught it of laying by (taught)
  | 'sent-on' // a stranger came by, and whoever they asked didn't let them stay (Farming.ts admits)
  | 'parted' // somebody left a shared store, or was put out of it (Farming.ts)
  | 'rationed' | 'took-more' | 'winter' // on the land (Farming.ts): a store put on short rations, somebody who ate more than was said, what a winter taught
  | 'broke-ration' // ...somebody who opened what they had promised themselves to keep, sooner than rob
  | 'intent' // a user's wish, accepted or refused (step 20: World.applyIntent)
  | 'heard' // what a user said, and who heard it (step 41: World.applyIntent; details.channel, text, radius, heard)
  | 'memory' // a memory that traces back to a user (step 25: details.kind, about, worth, reason)
  | 'dream-acted' // a character acted on an idea from a user's dream (step 25: details.act; caused by the intent)
  | 'nudge-acted' // a character took up a nudged act (step 26: details.act, why; caused by the intent)
  | 'nudge-faded' // a nudge ended unused, or at once for an abhorred act (step 26: details.act, reason; caused by the intent)
  | 'deference' // it gave something up to do so (step 25: influence only)
  | 'ask' // a creator character puts a question to its user (step 27: details.kind, options, mode, expires)
  | 'answer' // ...and how it was decided (step 27: details.kind, choice, by, why; caused by the ask)
  | 'death-payout' // a creator character died: its owner's one payout (step 27: minted by Ink.ts; caused by the gone fact)
  | 'moved' // someone reached another settlement to live there (step 33: Settlements.ts; details.from, details.to)
  | 'natural-baby-run' // a character set off on a baby run for a user by itself (step 29: UserRuns.ts; caused by its watch)
  | 'baby-run-ended' // a user's baby run came home or failed (step 29: details.how, why)
  | 'became-creator' // the baby became one of its user's creator characters (step 29: details.characterId, version, by)
  | 'resurrected' // a dead creator character came back from hell (step 29: details.death, effects)
  | 'took-in' // somebody took a child whose carer had gone (Raising.ts; details.from)
  | 'left-alone' // ...or nobody did (details.from, why: what held each back)
  | 'bound' // somebody close to one who died stays bound to them (Mourning.ts; details.tie, hold; caused by the death)
  | 'visited-dead' // ...went where they lived (details.days, item: the food it left them)
  | 'counted-in' // ...asked for food for them too (details.dead)
  | 'let-go' // ...and isn't bound any more (details.days, visits)
  | 'hates' // it came to hate somebody (details.said: the grievance it gives, weighed: the one that weighed most; memory kinds)
  | 'sowed' // a strip was sown (Farming.ts; details.seed, soil, hope, dread)
  | 'harvest' // the last of a store's crop is in (details.strips, sown, got, seed, mouths, days, worst, lost)
  | 'gleaned' // somebody began a store from the seed of wild grass
  | 'laid-by' // ...or from fruit it dried
  | 'ate-seed' // ...ate the seed kept back for next year
  | 'store-empty' // ...took the last of it
  | 'shared-store' // ...let somebody live by their store too (target; the reason weighed most)
  | 'turned-away' // ...or wouldn't
  | 'inherited' // a store passed on, or was found with nobody to keep it (details.from, left)
  | 'growth-moment' // a child's growth moment (step 29: details.tag, value, values, had, by)
  | 'leaf-absorbed' // a newcomer's leaf took a hurt whole (step 51: Newcomers.ts; details.how, left)
  | 'leaf-spent' // ...and has no hurts left
  | 'newcomer-ended' // a newcomer's stink and leaf ended (step 51: details.why 'timed out')
  | 'lesson'; // the tutorial showed a user a lesson (step 50: Tutorial.ts; details.lesson, text; caused_by its trigger)

export type EventDetail = Record<string, number | string | boolean | { id: string; d: number }[]>;

export interface MindEvent {
  id: number;
  tick: number;
  actor: string; // who it happened to: a character id (Npc.id) or 'you' (your main character); 'world' = nobody in particular
  type: MindEventType | WorldEventType;
  reason: string; // in plain words: "HUNGRY", "OUTSCORED BY SLEEP", "GAVE ME FISH"...
  causedBy: number | null; // the id of the event that caused it
  goal?: string; // the goal it's about (goal events), e.g. 'eat'
  target?: string; // who or what the goal or memory is about (a character id, 'you', a name)
  detail?: EventDetail; // anything else worth knowing (scores, the order of the queue)
}

export interface SavedMindLog {
  next: number; // the next event's id
}

export class MindLog {
  readonly recent: MindEvent[] = [];
  readonly counts: Partial<Record<MindEventType | WorldEventType, number>> = {}; // events of each type since the game was opened
  private next = 1;
  private listeners: ((e: MindEvent) => void)[] = [];

  constructor(private keep: number) {}

  // Logs an event and returns its id.
  add(e: Omit<MindEvent, 'id'>): number {
    const event: MindEvent = { id: this.next++, ...e };
    this.recent.push(event);
    if (this.recent.length > this.keep) this.recent.splice(0, this.recent.length - this.keep);
    this.counts[e.type] = (this.counts[e.type] ?? 0) + 1;
    for (const l of this.listeners) l(event);
    return event.id;
  }

  // The event with this id, if it's still kept (ids only go up, so a binary search finds it).
  find(id: number): MindEvent | undefined {
    let lo = 0;
    let hi = this.recent.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const e = this.recent[mid];
      if (e.id === id) return e;
      if (e.id < id) lo = mid + 1;
      else hi = mid - 1;
    }
    return undefined;
  }

  // Calls `listener` with every event from now on (returns a function that stops it).
  on(listener: (e: MindEvent) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  save(): SavedMindLog {
    return { next: this.next };
  }

  restore(s: SavedMindLog | undefined): void {
    if (s && s.next > this.next) this.next = s.next;
  }
}
