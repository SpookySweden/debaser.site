import type { Reading } from './readings';
import type { Heard } from './sounds';
import type { Watch } from './things';

/** What the phone's MEDIA remembers, in this browser only: where one was last, and what one can go on with. */
export type Kind = 'watch' | 'read' | 'listen';
/** One thing begun: where in it (an episode, seconds), and when that was. */
export type Begun = { thing: Watch; season?: number; episode?: number; at: number; length?: number; when: number; player?: string };

/** One thing opened to be read: what it is, and when. */
export type Opened = { thing: Reading; when: number };

const KEY = 'debaser.media.way.v1';
const MOST = 12;
const MOST_OPENED = 40;
const MOST_HEARD = 24;
type Kept = { kind: Kind | null; parts: Partial<Record<Kind, string>>; begun: Begun[]; opened: Opened[]; heard: Heard[]; /** The newest headline one has had before one's eyes (an ISO date). */ newsSeen: string | null };
const NONE: Kept = { kind: null, parts: {}, begun: [], opened: [], heard: [], newsSeen: null };

let held: Kept | null = null;
const listeners = new Set<() => void>();

function read(): Kept {
  if (held !== null) return held;
  held = NONE;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as Partial<Kept> | null;
    if (raw !== null && typeof raw === 'object')
      held = {
        kind: raw.kind === 'watch' || raw.kind === 'read' || raw.kind === 'listen' ? raw.kind : null,
        parts: typeof raw.parts === 'object' && raw.parts !== null ? raw.parts : {},
        begun: Array.isArray(raw.begun) ? raw.begun.filter((each) => typeof each?.thing?.id === 'string' && typeof each.thing.title === 'string' && Array.isArray(each.thing.words)).slice(0, MOST) : [],
        opened: Array.isArray(raw.opened) ? raw.opened.filter((each) => typeof each?.thing?.id === 'string' && typeof each.thing.title === 'string' && typeof each.thing.href === 'string').slice(0, MOST_OPENED) : [],
        heard: Array.isArray(raw.heard) ? raw.heard.filter((each) => typeof each?.thing?.id === 'string' && typeof each.thing.title === 'string' && typeof each.index === 'number' && typeof each.at === 'number').slice(0, MOST_HEARD) : [],
        newsSeen: typeof raw.newsSeen === 'string' ? raw.newsSeen : null,
      };
  } catch {
    // Nothing remembered.
  }
  return held;
}

function write(next: Kept) {
  held = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // For this visit, then.
  }
  listeners.forEach((tell) => tell());
}

export const subscribeKept = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};
export const keptNow = (): Kept => read();
export const keptOnServer = (): Kept => NONE;

export const keepKind = (kind: Kind | null) => write({ ...read(), kind });
export const keepPart = (kind: Kind, part: string) => write({ ...read(), parts: { ...read().parts, [kind]: part } });
/** Opened to be read: marked in its list from then on. */
export const keepOpened = (thing: Reading) => write({ ...read(), opened: [{ thing: { ...thing, ...(thing.about ? { about: thing.about.slice(0, 160) } : {}) }, when: Date.now() }, ...read().opened.filter((each) => each.thing.id !== thing.id)].slice(0, MOST_OPENED) });
export const keepHeard = (heard: Heard) => write({ ...read(), heard: [heard, ...read().heard.filter((each) => each.thing.id !== heard.thing.id)].slice(0, MOST_HEARD) });
export const keepNewsSeen = (newest: string) => write({ ...read(), newsSeen: newest });
/** Begun, or further on. What is as good as over goes from the list (a series goes on with its next episode). */
export function keepBegun(begun: Begun) {
  const rest = read().begun.filter((each) => each.thing.id !== begun.thing.id);
  const over = begun.length !== undefined && begun.length > 60 && begun.at > begun.length * 0.95;
  if (!over) return write({ ...read(), begun: [begun, ...rest].slice(0, MOST) });
  const next = nextEpisode(begun.thing, begun.season, begun.episode);
  write({ ...read(), begun: next === null ? rest : [{ thing: begun.thing, ...next, at: 0, when: begun.when }, ...rest].slice(0, MOST) });
}

export function episodeBefore(thing: Watch, season = 1, episode = 1): { season: number; episode: number } | null {
  if (episode > 1) return { season, episode: episode - 1 };
  const earlier = thing.seasons?.find((each) => each.season === season - 1);
  return earlier === undefined ? null : { season: season - 1, episode: earlier.episodes };
}

export function nextEpisode(thing: Watch, season = 1, episode = 1): { season: number; episode: number } | null {
  const here = thing.seasons?.find((each) => each.season === season);
  if (here !== undefined && episode < here.episodes) return { season, episode: episode + 1 };
  const later = thing.seasons?.find((each) => each.season === season + 1);
  return later === undefined ? null : { season: season + 1, episode: 1 };
}
