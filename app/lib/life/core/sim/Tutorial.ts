import { Emitter } from '../engine/Emitter';
import type { Causes, Fact } from './Causes';
import type { EventDetail } from './MindLog';

// Shape of /public/data/tutorial.json (.conductor/CONTRACTS.md, step 50).
export interface Lesson {
  id: string;
  when: unknown; // the fact that shows it: a fact type, "type:kind" (an intent's kind), a glob with *, a /regex/, or an object of fields
  only?: Record<string, unknown>; // ...and only when the fact's details have these values (an intent accepted or refused)
  onlyStarts?: Record<string, string>; // ...and only when these details start with these words (a refusal's reason)
  paid?: 'first' | 'repeat'; // ...and only when the fact paid the user Ink (first: whatever it paid; repeat: less than a first time)
  skipIfDone?: unknown; // never shown to a user who has already sent a fact like this (it knows already)
  clearsOn?: unknown; // the user's own fact that clears it from the screen (by default, whichever wish of its but a camera watch)
  title: string; // a few words, for the line at the bottom of the world window
  text: string; // the lesson, in plain words ({name} = the character it's about)
}

export interface TutorialData {
  enabled: boolean;
  lessons: Lesson[];
}

export interface TutorialHooks {
  nameOf(id: string): string | null; // a character's name, for {name}
}

// Does a fact match a "when" (the contract's forms: a fact type, "type:kind", a glob, a /regex/, an object of fields)?
export function factMatches(f: Fact, when: unknown): boolean {
  if (when && typeof when === 'object') return Object.entries(when as Record<string, unknown>).every(([k, v]) => (k === 'type' ? f.type === v : (f as unknown as Record<string, unknown>)[k] === v || f.details?.[k] === v));
  const w = String(when ?? '');
  if (!w) return false;
  const kind = f.details?.kind;
  const subjects = [f.type, typeof kind === 'string' && kind ? `${f.type}:${kind}` : null].filter((s): s is string => !!s);
  if (/^\/.+\/[a-z]*$/.test(w)) {
    const re = new RegExp(w.slice(1, w.lastIndexOf('/')), w.slice(w.lastIndexOf('/') + 1));
    return subjects.some((s) => re.test(s));
  }
  if (w.includes('*')) {
    const re = new RegExp(`^${w.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`);
    return subjects.some((s) => re.test(s));
  }
  return subjects.includes(w);
}

// The tutorial: RimWorld's learning helper, never a script. Every fact is told to it as it's made (after Ink, so it sees
// what a fact paid); a lesson whose trigger it is, for a user who hasn't had it, becomes a `lesson` fact for that one
// user, caused by it. Once per user, ever. A lesson stays open on that user's screen until the user acts (its next
// wish, or the one the lesson names). Kept as plain records by user, so the saved state keeps them exactly; a world
// with no users keeps nothing.
export class Tutorial extends Emitter {
  shown: Record<string, Record<string, number>> = {}; // user -> lesson id -> the tick it was shown on
  done: Record<string, Record<string, true>> = {}; // user -> the skipIfDone lessons it already knows ("lesson id")
  open: Record<string, { id: string; text: string }[]> = {}; // user -> the lessons on its screen now, newest last
  private writing = false; // (a lesson fact is itself a fact: never a trigger)

  readonly data: TutorialData;
  private causes: Causes;
  private hooks: TutorialHooks;

  // (plain fields, not parameter properties, so `npm test` runs this file in plain Node: tools/check-tutorial.ts)
  constructor(data: TutorialData, causes: Causes, hooks: TutorialHooks) {
    super();
    this.data = data;
    this.causes = causes;
    this.hooks = hooks;
  }

  // A fact was made (Causes.onFact): clears what the user's own act clears, then shows what it triggers.
  noticed(id: number, fact: Fact): void {
    if (this.writing || !this.data.enabled || fact.type === 'lesson' || fact.details?.legend) return;
    const actor = fact.type === 'intent' ? fact.actor : null;
    if (actor) this.acted(actor, fact);
    for (const lesson of this.data.lessons) {
      if (!factMatches(fact, lesson.when) || !this.onlyFits(fact, lesson)) continue;
      for (const user of this.forWhom(fact, lesson)) this.show(user, lesson, id, fact);
    }
  }

  // The users a fact would teach: an intent's own user; else each user it names (paid ones only, for a paid lesson).
  private forWhom(fact: Fact, lesson: Lesson): string[] {
    const users = fact.type === 'intent' ? (fact.actor ? [fact.actor] : []) : [...new Set(fact.users ?? [])];
    if (!lesson.paid) return users;
    const mint = (fact.details?.mint ?? {}) as Record<string, { repeat?: number; satiation?: number }>;
    const ink = (fact.details?.ink ?? {}) as Record<string, Record<string, number>>;
    return users.filter((u) => {
      const paid = Object.values(ink[u] ?? {}).reduce((s, n) => s + (Number(n) || 0), 0);
      if (!(paid > 0)) return false;
      return lesson.paid === 'first' || ((mint[u]?.repeat ?? 0) > 0 && (mint[u]?.satiation ?? 1) < 1);
    });
  }

  private onlyFits(fact: Fact, lesson: Lesson): boolean {
    return Object.entries(lesson.only ?? {}).every(([k, v]) => fact.details?.[k] === v) && Object.entries(lesson.onlyStarts ?? {}).every(([k, v]) => String(fact.details?.[k] ?? '').startsWith(v));
  }

  private show(user: string, lesson: Lesson, causeId: number, cause: Fact): void {
    if (this.shown[user]?.[lesson.id] !== undefined || this.done[user]?.[lesson.id]) return;
    const name = (cause.actor && this.hooks.nameOf(cause.actor)) || (typeof cause.details?.name === 'string' ? cause.details.name : null) || 'SOMEONE';
    const text = lesson.text.replace(/\{name\}/g, name);
    this.writing = true;
    try {
      this.causes.event('lesson', user, lesson.title, { causedBy: causeId, target: cause.actor ?? undefined, detail: { lesson: lesson.id, text } as EventDetail, place: cause.place, users: [user] });
    } finally {
      this.writing = false;
    }
    (this.shown[user] ??= {})[lesson.id] = cause.tick;
    (this.open[user] ??= []).push({ id: lesson.id, text });
    this.emit('lesson', user, lesson, text);
  }

  // The user acted (one of its own wishes): the lessons that act clears go from its screen; one it already knows
  // (skipIfDone) won't be shown.
  private acted(user: string, fact: Fact): void {
    for (const lesson of this.data.lessons) if (lesson.skipIfDone !== undefined && factMatches(fact, lesson.skipIfDone) && this.shown[user]?.[lesson.id] === undefined) (this.done[user] ??= {})[lesson.id] = true;
    const open = this.open[user];
    if (!open?.length) return;
    const kept = open.filter(({ id }) => {
      const lesson = this.data.lessons.find((l) => l.id === id);
      const clears = lesson?.clearsOn !== undefined ? factMatches(fact, lesson.clearsOn) : fact.details?.kind !== 'watch';
      return !clears;
    });
    if (kept.length === open.length) return;
    if (kept.length) this.open[user] = kept;
    else delete this.open[user];
    this.emit('cleared', user, kept);
  }

  // The lesson on a user's screen now (the newest open one), or null.
  current(user: string): { lesson: Lesson; text: string } | null {
    const top = this.open[user]?.[this.open[user].length - 1];
    const lesson = top ? this.data.lessons.find((l) => l.id === top.id) : undefined;
    return lesson && top ? { lesson, text: top.text } : null;
  }

  // The user dismissed it by hand (clicked it away).
  dismiss(user: string): void {
    if (!this.open[user]?.length) return;
    this.open[user].pop();
    if (!this.open[user].length) delete this.open[user];
    this.emit('cleared', user, this.open[user] ?? []);
  }
}
