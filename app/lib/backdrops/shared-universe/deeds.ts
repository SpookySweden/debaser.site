/**
 * ONE SHARED UNIVERSE (`?shared=1`, off): what one person changes, all see. Every page works out the same untouched universe by itself; SERVER keeps a short list of DEEDS and everybody lays the same list
 * over it by the same laws. Here: what a deed is, what goes over the line, and what a page's sky holds of it. The list's keeper: `keeper.ts`; the line: `line.ts` and `app/api/omega/shared`.
 *
 * Two deeds so far: a black hole dropped in the web (a place and a moment), and being at work (on a world, riding a storm, changing something), which slows the universe for all (`shared-pace.ts`).
 * Pure but for what the sky holds (`SHARED`).
 */
import { LAW, TURNS, depthAt, turnTo, type Turn, type Why } from '../starfieldplus/shared-pace';

/** A hole as it stands in the list: `at` in SERVER's real ms, its place in the web's own units. */
export type Hole = { id: string; at: number; x: number; y: number };
/** What SERVER says: what stands, and the pace's lines (`whole`: all of them, as one comes; else only the new ones). `boot`: which list it is (a fresh one after each restart). `here`: how many pages listen. */
export type News = { boot: string; now: number; whole: boolean; holes: readonly Hole[]; turns: readonly Turn[]; here: number };
/** What a page sends. */
export type Ask = { hole?: { id: string; x: number; y: number }; work?: Why };

/** A dropped hole is gone after so many seconds of the universe's (`sim.ts` POKE.fade). */
export const HOLE_LIVES = 180;
/** How many stand at a time: for all together, for one person; and how long one waits between two (seconds). */
export const ROOM = { all: 12, one: 3, wait: 5 };

let asked: boolean | null = null;
/** Whether this page's address asks for it (once asked, it stays, whatever a window does to the address). Never on the server. */
export const sharedAsked = (): boolean => (asked ??= typeof window === 'undefined' || window.location === undefined ? null : new URLSearchParams(window.location.search).get('shared') === '1') ?? false;
/** One universe for all is one length of cycle for all: these of one's own settings wait while it is on. (And a press drops a hole, the one thing there is to do together so far.) */
export const SAME_FOR_ALL = { minutes: 60, parallel: 'off', pbh: 'middle', pointer: 'hole' } as const;

/** What a page's sky holds of it: its switch, the holes heard of, which of them are its own, those on their way to SERVER, and who is at work here. `seen` goes up with every change. */
export const SHARED = { on: false as boolean, seen: 0, holes: [] as readonly Hole[], mine: new Set<string>(), waiting: [] as Hole[], out: [] as Hole[], /** The one a press has just made: not sent before the hand lets go of it. */ held: null as string | null, work: '' as Why, saidWork: '' as Why, deed: false };

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';
export const newId = (random: () => number): string => Array.from({ length: 12 }, () => ALPHABET[Math.floor(random() * ALPHABET.length)]).join('');
export const isId = (id: unknown): id is string => typeof id === 'string' && /^[a-z0-9]{12}$/.test(id);

/** The sky hears the list. */
export function hear(news: News): void {
  if (news.whole) TURNS.list = news.turns;
  else {
    const from = TURNS.list[TURNS.list.length - 1]?.at ?? -Infinity;
    const more = news.turns.filter((t) => t.at > from);
    if (more.length > 0) TURNS.list = [...TURNS.list, ...more];
  }
  SHARED.holes = news.holes;
  const there = new Set(news.holes.map((h) => h.id));
  SHARED.waiting = SHARED.waiting.filter((h) => !there.has(h.id));
  for (const id of SHARED.mine) if (!there.has(id) && !SHARED.waiting.some((h) => h.id === id)) SHARED.mine.delete(id);
  SHARED.seen += 1;
}
/** One was refused: it was never there. */
export function refused(id: string): void {
  SHARED.waiting = SHARED.waiting.filter((h) => h.id !== id);
  SHARED.mine.delete(id);
  SHARED.seen += 1;
}
/** SERVER is not heard any more: the universe runs on by its own laws, quick again if nobody can say otherwise. `real`: seconds since the epoch. */
export function unheard(real: number): void {
  const last = TURNS.list[TURNS.list.length - 1];
  if (last !== undefined && last.to > 0) turnTo(Math.max(real, last.at), 0, LAW.lets * depthAt(Math.max(real, last.at)), '');
}
/** What the sky has to say since it was last asked; null: nothing. */
export function takeOut(): { holes: Hole[]; work?: Why } | null {
  const work: Why = SHARED.deed ? 'deed' : SHARED.work;
  SHARED.deed = false;
  const changed = work !== SHARED.saidWork;
  if (SHARED.out.length === 0 && !changed) return null;
  const holes = SHARED.out.splice(0);
  SHARED.saidWork = work === 'deed' ? '' : work;
  return changed ? { holes, work } : { holes };
}
