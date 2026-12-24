'use client';

import { subscribeVisits } from '../history/visits/client';
import { newestFirst, youtubeOf, type LaterThing, type SavedAs, type Words } from './later';
import { laterRepository } from './repository';

/**
 * WATCH LATER, held once for everything that draws it: the list on MEDIA, the list in the MEDIA window and the key on every card.
 * Read the first time one of them is drawn for a signed-in person, so a plain visit to MEDIA asks for nothing.
 */
export type LaterState = { person: string | null; status: 'idle' | 'reading' | 'ready' | 'failed'; things: readonly LaterThing[] };

export const NO_LATER: LaterState = { person: null, status: 'idle', things: [] };
let state: LaterState = NO_LATER;
let reads = 0;
const listeners = new Set<() => void>();
const set = (next: LaterState): void => {
  state = next;
  for (const listener of listeners) listener();
};

export const laterState = (): LaterState => state;
export const laterStateOnServer = (): LaterState => NO_LATER;
export function subscribeToLater(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Reads the list; an answer that a later read or another person has overtaken is dropped. */
async function read(person: string): Promise<void> {
  reads += 1;
  const mine = reads;
  set({ person, status: 'reading', things: state.person === person ? state.things : [] });
  try {
    const things = (await laterRepository()?.list(person)) ?? [];
    if (mine === reads) set({ person, status: 'ready', things });
  } catch {
    if (mine === reads) set({ ...state, status: 'failed' });
  }
}

let following = false;
/** Read once for whoever is signed in; `again` after a failure. An import, an ERASE or a FORGET in HISTORY reads it again by itself. */
export function openLater(person: string, again = false): void {
  if (!following) {
    following = true;
    subscribeVisits(() => {
      if (state.person !== null) void read(state.person);
    });
  }
  if (state.person === person && !again) return;
  void read(person);
}

/** Puts a change in what is drawn, or reads again when a read was still on its way (its answer may be older than the change). */
function change(person: string, next: (things: readonly LaterThing[]) => LaterThing[]): void {
  if (state.person !== person) return;
  if (state.status === 'ready') set({ ...state, things: next(state.things) });
  else void read(person);
}

export async function saveLater(person: string, thing: LaterThing): Promise<SavedAs | 'failed'> {
  try {
    const as = (await laterRepository()?.save(person, thing)) ?? 'failed';
    if (as === 'saved') change(person, (things) => [thing, ...things.filter((each) => each.address !== thing.address)].sort(newestFirst));
    return as;
  } catch {
    return 'failed';
  }
}

export async function takeLater(person: string, address: string): Promise<boolean> {
  const repository = laterRepository();
  if (repository === null) return false;
  try {
    await repository.take(person, address);
    change(person, (things) => things.filter((each) => each.address !== address));
    return true;
  } catch {
    return false;
  }
}

/** DONE: watched, or pressed by hand. The list in view moves the line to its DONE part at once. */
export async function markDone(person: string, address: string, at: number = Date.now()): Promise<boolean> {
  const repository = laterRepository();
  if (repository === null) return false;
  try {
    await repository.done(person, address, at);
    change(person, (things) => things.map((thing) => (thing.address === address && thing.doneAt === null ? { ...thing, doneAt: at } : thing)));
    return true;
  } catch {
    return false;
  }
}

/** Back on the list, to watch again. */
export async function markNotDone(person: string, address: string): Promise<boolean> {
  const repository = laterRepository();
  if (repository === null) return false;
  try {
    await repository.notDone(person, address);
    change(person, (things) => things.map((thing) => (thing.address === address ? { ...thing, doneAt: null } : thing)));
    return true;
  } catch {
    return false;
  }
}

/* --- the names of what was brought in ------------------------------------------------------------- */

/** Videos asked about at once. */
const AT_ONCE = 8;
/** Each is asked about once a page load. */
const askedFor = new Set<string>();

/**
 * One video's title and channel from YouTube's own public oEmbed (the address youtube-player.ts asks): the video's id, and nothing of
 * the person asking. 'gone' only on YouTube's 404 (no such video: taken down, or never there), because a gone line is kept as gone
 * and never asked about again. Null for every other answer, so the line stays as it is and is asked again on a later visit: a 401
 * (its owner keeps it off other sites; it still plays on YouTube, and your room says THIS VIDEO CAN'T BE EMBEDDED), a 403 (private,
 * which its owner may undo, or YouTube refusing for a while), a 5xx, a timeout or no answer at all.
 */
async function askYouTube(video: string): Promise<Words | null> {
  try {
    const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${video}`)}`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(6000) });
    if (response.status === 404) return 'gone';
    if (!response.ok) return null;
    const body = (await response.json()) as { title?: unknown; author_name?: unknown };
    return typeof body.title === 'string' && body.title.trim() !== '' ? { title: body.title.trim(), maker: typeof body.author_name === 'string' ? body.author_name.trim() : '' } : null;
  } catch {
    return null;
  }
}

/**
 * Reads the names of the brought-in videos on screen (Google's file holds only their ids) and keeps them on their lines, so each is
 * asked about once ever. A few at a time, each group drawn as it comes.
 */
export async function nameTheNameless(person: string, things: readonly LaterThing[]): Promise<void> {
  const nameless = things.filter((thing) => thing.title === '' && !thing.gone && youtubeOf(thing.address) !== null && !askedFor.has(thing.address)).map((thing) => thing.address);
  for (const address of nameless) askedFor.add(address);
  for (let at = 0; at < nameless.length; at += AT_ONCE) {
    const found = new Map<string, Words>();
    await Promise.all(
      nameless.slice(at, at + AT_ONCE).map(async (address) => {
        const words = await askYouTube(youtubeOf(address) as string);
        if (words !== null) found.set(address, words);
      }),
    );
    // One at a time: the mock site's copy is one list in this browser, read and written whole.
    for (const [address, words] of found) await laterRepository()?.name(person, address, words).catch(() => undefined);
    if (found.size > 0 && state.person === person)
      set({
        ...state,
        things: state.things.map((thing) => {
          const words = found.get(thing.address);
          return words === undefined ? thing : words === 'gone' ? { ...thing, gone: true } : { ...thing, title: words.title, maker: words.maker };
        }),
      });
  }
}
