import { visitAddress, neverBroughtIn } from './visit-address';
import type { Visit, VisitIn } from './types';

/**
 * YOUR BROWSER'S OWN HISTORY (SPEC-bring-your-history.md, step 3): what the DEBASER extension hands over, read into lines HISTORY
 * keeps. Pure. The extension has already left out what may never come (ownhistory.js); everything is checked again here, and again
 * by the database, which is the lock.
 */

/** The most lines taken from one hand-over: the extension sends 400, and a few more only when they share a moment. */
export const OWN_MOST = 1000;
/** A YouTube watch and the visit to its page are one thing when they are this close: Google's file and the browser write different seconds. */
export const SAME_WATCH_MS = 10 * 60_000;
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const field = (value: unknown, name: string): unknown => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[name] : undefined);

export type OwnAnswer = {
  on: boolean;
  /** Why it gives nothing: the browser's leave is gone, nobody it knows is signed in, or it belongs to another account. */
  why: 'leave' | 'nobody' | 'other' | 'unread' | null;
  name: string;
  mark: string | null;
  lines: VisitIn[];
  more: boolean;
  last: number | null;
  wipe: { name: string; mark: string } | null;
};

const MARK = /^[\w.:-]{1,64}$/;
/** What the extension calls a browser: EDGE QRS. */
const NAME = /^[A-Z]{2,10} [A-Z]{3}$/;

/** A YouTube video's id, when that is what the address is. */
function videoOf(address: string): { id: string; music: boolean } | null {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(?:www|m)\./, '');
  const id = host === 'youtu.be' ? url.pathname.slice(1) : host === 'youtube.com' || host === 'music.youtube.com' ? (url.pathname === '/watch' ? url.searchParams.get('v') : (/^\/(?:shorts|live)\/([^/]+)$/.exec(url.pathname)?.[1] ?? null)) : null;
  return id !== null && VIDEO_ID.test(id) ? { id, music: host === 'music.youtube.com' } : null;
}

/** One visit as HISTORY keeps it, or null. A YouTube video becomes a YOUTUBE line, under one address per video, without the tab's trimmings. */
export function ownLine(value: unknown, browser: string): VisitIn | null {
  const address = visitAddress(field(value, 'address'));
  const at = field(value, 'at');
  if (address === null || neverBroughtIn(address) || typeof at !== 'number' || !Number.isFinite(at)) return null;
  const said = field(value, 'title');
  // A mail page's title carries somebody's address: cut, here as in the extension.
  const title = (typeof said === 'string' ? said : '').replace(/[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]+/g, '...').replace(/\s+/g, ' ').trim().slice(0, 300);
  const video = videoOf(address);
  if (video === null) return { source: 'browser', browser, address, title, maker: '', at };
  // "(3) A Video - YouTube": how many notices wait, and the site's own name.
  const name = title.replace(/^\(\d+\+?\) /, '').replace(/ - YouTube(?: Music)?$/, '');
  return { source: video.music ? 'youtube-music' : 'youtube', browser, address: `https://www.youtube.com/watch?v=${video.id}`, title: name === 'YouTube' || name === 'YouTube Music' ? '' : name, maker: '', at };
}

/** The extension's answer, with only what has the known shape and size taken from it. Null: no extension here, or one too old. */
export function ownAnswer(value: unknown): OwnAnswer | null {
  const on = field(value, 'on');
  if (field(value, 'see') !== 'own-history' || typeof on !== 'boolean') return null;
  const named = (said: unknown) => (typeof said === 'string' && NAME.test(said) ? said : '');
  const name = named(field(value, 'name'));
  const mark = field(value, 'mark');
  const why = field(value, 'why');
  const last = field(value, 'last');
  const wipeName = named(field(field(value, 'wipe'), 'name'));
  const wipeMark = field(field(value, 'wipe'), 'mark');
  const lines = field(value, 'lines');
  return {
    on,
    why: why === 'leave' || why === 'nobody' || why === 'other' || why === 'unread' ? why : null,
    name,
    mark: typeof mark === 'string' && MARK.test(mark) ? mark : null,
    lines: name === '' || !Array.isArray(lines) ? [] : lines.slice(0, OWN_MOST).map((line) => ownLine(line, name)).filter((line) => line !== null),
    more: field(value, 'more') === true,
    last: typeof last === 'number' && Number.isFinite(last) ? last : null,
    wipe: wipeName !== '' && typeof wipeMark === 'string' && MARK.test(wipeMark) ? { name: wipeName, mark: wipeMark } : null,
  };
}

const isYouTube = (source: string) => source === 'youtube' || source === 'youtube-music';

/** The lines that say something new: a YouTube watch already kept from elsewhere within ten minutes (or known by its day alone) is not written twice. */
export function notYetKept(lines: readonly VisitIn[], kept: readonly Pick<Visit, 'source' | 'address' | 'visitedAt' | 'dayOnly'>[]): VisitIn[] {
  const times = new Map<string, { at: number; dayOnly: boolean }[]>();
  for (const visit of kept) if (isYouTube(visit.source)) times.set(visit.address, [...(times.get(visit.address) ?? []), { at: Date.parse(visit.visitedAt), dayOnly: visit.dayOnly }]);
  return lines.filter((line) => !isYouTube(line.source) || !(times.get(line.address) ?? []).some((each) => !each.dayOnly && Math.abs(each.at - line.at) <= SAME_WATCH_MS));
}
