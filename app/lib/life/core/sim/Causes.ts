import type { GoneCause } from '../shapes';
import type { Npc } from '../world/Npc';
import type { DayClock } from './DayClock';
import { tickOf, type EventDetail, type MindLog, type WorldEventType } from './MindLog';

// What caused what, for the event log (MindLog.ts; docs/MASTER_PLAN.md step 11: "every event carries a tick number,
// an actor and the id of the event that caused it"). The world's events (a death, a leaving, a birth, an arrival, and
// what led to them) are logged here, in the one log the minds use, so they have one id series and the analysts can
// follow a chain from a death back to where it began starving, from someone eaten back to the monster's hunt, from a
// leaving back to the decision to leave, from a birth back to the pregnancy.
//
// The log only ever points backwards, so each system tells it the cause as it happens (blame): per character id and
// per way of going, the last event that may lead to it. When the character goes (gone), the `gone` event points at
// the pending cause for that way of going. Kept in plain Maps keyed by the character's id, so the live state saves it
// and a world saved and loaded carries the same causes on; forgotten when the character goes.
//
// Nothing here rolls random numbers or reads a clock: ticks come from the world's elapsed time (MindLog.tickOf).

// The ways of going that need a cause, and the pending cause each one points at (crowding.json: left and hungry both
// come from the decision to leave).
type Way = 'starved' | 'eaten' | 'crowding' | 'left' | 'swallowed' | 'killed' | 'exploded' | 'hunted';
const WAY_OF: Partial<Record<GoneCause, Way>> = { starved: 'starved', eaten: 'eaten', crowding: 'crowding', left: 'left', hungry: 'left', swallowed: 'swallowed', killed: 'killed', exploded: 'exploded', hunted: 'hunted' };

// One fact of the chronicle (docs/MASTER_PLAN.md step 19; .conductor/CONTRACTS.md, step 19): one of the world's
// events, as the events table will keep it. `place` = where it happened, in world pixels (null = nowhere in
// particular); `users` = the users it credits (none until there are users: step 20); `caused_by` = the id of the
// earlier fact that led to it.
export interface Fact {
  id: string;
  tick: number;
  type: WorldEventType;
  actor: string | null;
  target: string | null;
  place: { x: number; y: number } | null;
  users: string[];
  details: Record<string, unknown>; // (what happened, in plain values; a fact that mints Ink also has ink and mint: Ink.ts)
  caused_by: string | null;
}

// Where someone is now (a character id, a beast's, 'you'), for a fact's place: null = not in the stage.
export type Where = (actor: string) => { x: number; y: number } | null;

export class Causes {
  private pending = new Map<string, Partial<Record<Way, number>>>(); // character id -> the last event that may lead to each way of going
  // The chronicle: every world event logged here is also a fact, kept until it's handed out (takeFacts), then let go
  // (the events table keeps it from then on). It's part of the world's state (the live fields), so a world saved and
  // loaded hands out exactly the rest: a fact is handed out once, ever, however the run is cut. (Every event a gone,
  // born or arrived points at is a world event logged here too, so every cause is an earlier fact.)
  private facts: Fact[] = [];
  private handedOut = 0; // facts handed out since the world began
  private dropped = 0; // facts let go untaken (only where nobody takes them)
  private legendUntil = -1; // the tick a world's pre-history ended on (none: -1)
  // Nobody takes the facts in live play yet (no server): there only the newest `keepUntaken` are kept, so the save
  // stays small. The engine and world commands take them at the end of every run, and keep them all till then.
  static keepUntaken = 500;
  // Told about each fact as it's made (Ink.noticed: who it credits, and what it mints).
  onFact: ((id: number, causedBy: number | null, fact: Fact) => void) | null = null;

  constructor(
    private log: MindLog,
    private clock: DayClock,
    private stage = '', // the stage's id: facts' ids are unique in the world (each stage counts its own events)
    private where: Where = () => null,
  ) {}

  // Logs a world event now and returns its id. `actor` = who it happened to (a character id, 'you', or 'world').
  // `place` = where it happened (else the detail's x, y, else where the actor is now).
  event(type: WorldEventType, actor: string, reason: string, more: { target?: string; causedBy?: number | null; detail?: EventDetail; place?: { x: number; y: number } | null; users?: string[] } = {}): number {
    const tick = tickOf(this.clock.elapsed);
    const causedBy = more.causedBy ?? null;
    const id = this.log.add({ tick, actor, type, reason, causedBy, target: more.target, detail: more.detail });
    const d = more.detail;
    const place = more.place ?? (typeof d?.x === 'number' && typeof d?.y === 'number' ? { x: d.x, y: d.y } : this.where(actor));
    const fact: Fact = {
      id: this.factId(id),
      tick,
      type,
      actor: actor ?? null,
      target: more.target ?? null,
      place: place ? { x: Math.round(place.x), y: Math.round(place.y) } : null,
      users: more.users ?? [],
      details: { reason, ...(d ?? {}), ...(tick <= this.legendUntil ? { legend: true } : {}) },
      caused_by: causedBy === null ? null : this.factId(causedBy),
    };
    this.facts.push(fact);
    this.onFact?.(id, causedBy, fact);
    if (this.facts.length > Causes.keepUntaken) this.dropped += this.facts.splice(0, this.facts.length - Causes.keepUntaken).length;
    return id;
  }

  factId(ev: number): string {
    return `${this.stage}-e${ev}`;
  }

  // The facts not handed out yet, in the order they happened; from now on they count as handed out (and are let go).
  takeFacts(): Fact[] {
    const out = this.facts;
    this.facts = [];
    this.handedOut += out.length;
    return out;
  }

  // A world's pre-history ends at tick `until` (step 35: tools/engineCommands.mjs genesis). Its legends, already handed
  // out, are to be handed out again, first; they still count once. A fact bearing that tick or an earlier one is a
  // legend too: the first step after it logs some of its facts before the clock moves on, so they bear that very tick.
  endPrehistory(legends: Fact[], until: number): void {
    this.facts = [...legends, ...this.facts];
    this.handedOut -= legends.length;
    this.legendUntil = until;
  }

  // Facts handed out since the world began; facts let go untaken; facts waiting.
  get factsTotal(): number {
    return this.handedOut;
  }
  get factsDropped(): number {
    return this.dropped;
  }
  get factsWaiting(): number {
    return this.facts.length;
  }

  // Event `ev` is the latest thing that may make `npc` go that `way` (it began starving, a monster is hunting it...).
  blame(npc: Npc, way: Way, ev: number): void {
    let p = this.pending.get(npc.id);
    if (!p) this.pending.set(npc.id, (p = {}));
    p[way] = ev;
  }

  // The pending cause of `npc` going that way (null = none logged).
  causeOf(npc: Npc, way: Way): number | null {
    return this.pending.get(npc.id)?.[way] ?? null;
  }

  // `npc` left the world (died, or walked out of the stage) because of `cause` (MainScene.removeNpc): the `gone`
  // event, pointing at the pending cause for that way of going. What was pending for it is forgotten.
  gone(npc: Npc, cause: GoneCause): number {
    const way = WAY_OF[cause];
    const causedBy = way ? this.causeOf(npc, way) : null;
    this.pending.delete(npc.id);
    return this.event('gone', npc.id, cause.toUpperCase(), { causedBy, detail: { cause, name: npc.data.name }, place: { x: npc.x, y: npc.y } });
  }

  // A character came into the world here (born, or arrived): logged, and its first pending cause for starving is that
  // event (one born or arriving too hungry ever to cross the starving line still has a cause to point at).
  came(npc: Npc, type: 'born' | 'arrived', reason: string, more: { target?: string; causedBy?: number | null; detail?: Record<string, number | string> } = {}): number {
    const ev = this.event(type, npc.id, reason, { ...more, detail: { name: npc.data.name, ...more.detail }, place: { x: npc.x, y: npc.y } });
    this.pending.delete(npc.id); // (an id used before, by one that left and came back: a clean slate)
    this.blame(npc, 'starved', ev);
    return ev;
  }
}
