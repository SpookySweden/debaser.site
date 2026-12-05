import type { ShownCharacter } from './profile-character-repository';

/**
 * The shown characters this tab has read for portraits beside names (SPEC-character-everywhere.md push 1).
 *
 * A board page has a handful of authors and dozens of rows. Every portrait asks here; people asked for within
 * PORTRAIT_BATCH_MS of each other go to the store in one read (the pattern of R1130-53's profile-cache: a cold board asked
 * for its authors one request each). An answer, "nobody shown" included, is held for PORTRAIT_HOLD_MS, so moving between
 * pages does not read again; the owner's own change in this browser drops theirs at once (`dropPortrait`). A refused
 * read is held for nobody, so the next portrait asks again.
 *
 * The store is handed in, so this file needs nothing but its shape (the checks give it a counting stand-in).
 */
export type PortraitStore = { getShownMany(persons: string[]): Promise<Map<string, ShownCharacter | null>> };

export const PORTRAIT_BATCH_MS = 10;
/** At most this many people in one read, so the address of the request stays short. */
export const PORTRAIT_BATCH_MAX = 50;
export const PORTRAIT_HOLD_MS = 60_000;

type Clock = () => number;
type Held = { shown: ShownCharacter | null; at: number };
type Waiter = { promise: Promise<ShownCharacter | null>; resolve: (shown: ShownCharacter | null) => void; reject: (failure: unknown) => void };

const held = new Map<string, Held>();
/** The people waiting to be asked for, per store (one store per tab; the checks make several). */
const batches = new Map<PortraitStore, Map<string, Waiter>>();
const watchers = new Map<string, Set<() => void>>();

function wake(person: string): void {
  for (const listener of watchers.get(person) ?? []) listener();
}

/** Told when `person`'s held answer changes (read, or dropped), for `useSyncExternalStore`. */
export function subscribeToPortrait(person: string, listener: () => void): () => void {
  const listeners = watchers.get(person) ?? new Set<() => void>();
  listeners.add(listener);
  watchers.set(person, listeners);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) watchers.delete(person);
  };
}

/** The held answer: the character, null for "nobody shown", undefined when not read (or held too long). */
export function heldPortrait(person: string, now: Clock = Date.now): ShownCharacter | null | undefined {
  const known = held.get(person);
  if (known === undefined || now() - known.at > PORTRAIT_HOLD_MS) return undefined;
  return known.shown;
}

/**
 * What this tab last read for `person`, however long ago: what a portrait draws while a fresh read is made, so an old
 * answer past its hold never blanks the picture. undefined only when never read (or dropped).
 */
export function knownPortrait(person: string): ShownCharacter | null | undefined {
  return held.get(person)?.shown;
}

/** Forgets one person: their owner changed what they show in this browser. */
export function dropPortrait(person: string): void {
  if (held.delete(person)) wake(person);
}

/** Forgets everything. For the checks. */
export function forgetPortraits(): void {
  held.clear();
  batches.clear();
}

function sendBatch(store: PortraitStore, waiting: Map<string, Waiter>, now: Clock): void {
  if (batches.get(store) === waiting) batches.delete(store);
  const entries = [...waiting];
  for (let start = 0; start < entries.length; start += PORTRAIT_BATCH_MAX) {
    const part = entries.slice(start, start + PORTRAIT_BATCH_MAX);
    Promise.resolve()
      .then(() => store.getShownMany(part.map(([person]) => person)))
      .then(
        (found) => {
          const at = now();
          for (const [person, waiter] of part) {
            const shown = found.get(person) ?? null;
            held.set(person, { shown, at });
            waiter.resolve(shown);
            wake(person);
          }
        },
        (failure: unknown) => {
          for (const [, waiter] of part) waiter.reject(failure);
        },
      );
  }
}

/** One person's shown character: held, already on its way, or gathered with the others asked for in the same moment. */
export function readPortrait(store: PortraitStore, person: string, now: Clock = Date.now): Promise<ShownCharacter | null> {
  const known = heldPortrait(person, now);
  if (known !== undefined) return Promise.resolve(known);

  let waiting = batches.get(store);
  if (waiting === undefined) {
    const fresh = new Map<string, Waiter>();
    batches.set(store, fresh);
    setTimeout(() => sendBatch(store, fresh, now), PORTRAIT_BATCH_MS);
    waiting = fresh;
  }

  const queued = waiting.get(person);
  if (queued !== undefined) return queued.promise;

  let resolve!: Waiter['resolve'];
  let reject!: Waiter['reject'];
  const promise = new Promise<ShownCharacter | null>((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  waiting.set(person, { promise, resolve, reject });
  return promise;
}
