/**
 * The lines of a Google Takeout file, as HISTORY keeps them (SPEC-bring-your-history.md, step 1). Pure: no browser, no network.
 *
 * `app/lib/recommender/takeout.ts` makes a summary from the same file and keeps no video; this keeps each watch (address, title,
 * channel, time) for the person's own HISTORY. Formats read, as `takeout.ts` reads them:
 *   - `watch-history.json`: a list of `{ header: 'YouTube' | 'YouTube Music', title: 'Watched …', titleUrl, subtitles: [{ name }], time }`.
 *   - `watch-history.html`: the same as Takeout's page, one block per watch.
 *   - the Watch Later playlist, `Watch later-videos.csv` (`Video ID,Playlist video creation timestamp`): addresses and the day each was added, no titles.
 * No real YouTube download was on the machine when this was written (only a Chrome one): the three shapes are the ones
 * `takeout.ts` and its check already hold, and the playlist CSV's is Google's documented header. Anything else is "could not be read",
 * never guessed at.
 */

export type VisitSource = 'youtube' | 'youtube-music';
export type VisitLine = { source: VisitSource; address: string; title: string; maker: string; at: number };
export type SavedLine = { address: string; addedAt: number };

export type TakeoutFile =
  | { ok: true; kind: 'history'; lines: VisitLine[]; unreadable: number; hint?: string }
  | { ok: true; kind: 'watch-later'; lines: SavedLine[]; unreadable: number }
  | { ok: false; problem: string };

/** Whole seconds: the JSON file's times carry milliseconds and the HTML's do not, so the same watch from both is one line. */
const wholeSeconds = (at: number): number => Math.floor(at / 1000) * 1000;

/**
 * The zone words Takeout's HTML ends its times with, as hours from UTC. `Date.parse` knows only GMT, UTC and the US ones, so a UK
 * summer file (BST) or a CET one would be all unreadable. IST (India, Ireland and Israel) is left out on purpose: it is three
 * different zones, so a line ending in it is "could not be read" rather than a guess.
 */
const ZONES: Readonly<Record<string, number>> = {
  GMT: 0, UTC: 0, UT: 0, Z: 0, WET: 0, BST: 1, WEST: 1, CET: 1, CEST: 2, EET: 2, EEST: 3, MSK: 3, SAST: 2, PKT: 5, SGT: 8, HKT: 8, AWST: 8, JST: 9, KST: 9, ACST: 9.5, AEST: 10, AEDT: 11, NZST: 12, NZDT: 13,
};

/** An HTML time ("Jul 1, 2024, 10:15:30 PM BST") as milliseconds, or NaN when its zone word is not one we know. */
export function htmlTime(text: string): number {
  const zone = /\s([A-Z]{1,5})$/.exec(text)?.[1];
  if (zone === undefined) return Date.parse(text);
  const hours = ZONES[zone];
  if (hours === undefined) return Date.parse(text);
  const sign = hours < 0 ? '-' : '+';
  const whole = Math.floor(Math.abs(hours));
  const minutes = Math.round((Math.abs(hours) - whole) * 60);
  return Date.parse(text.slice(0, -zone.length) + `GMT${sign}${String(whole).padStart(2, '0')}${String(minutes).padStart(2, '0')}`);
}

const clean = (text: unknown, max: number): string => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** Takeout writes "Watched Some title": the word is Google's, not the title's. */
const untitled = (title: string): string => title.replace(/^(watched|listened to|viewed)\s+/i, '');

/** A watch's address in one form, so the same video from the file and from anywhere else is the same line: no list, no time-in-video. */
export function canonicalVideo(address: unknown, music: boolean): string | null {
  if (typeof address !== 'string') return null;
  let url: URL;
  try {
    url = new URL(address.trim());
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (host !== 'www.youtube.com' && host !== 'youtube.com' && host !== 'm.youtube.com' && host !== 'music.youtube.com' && host !== 'youtu.be') return null;
  const shorts = /^\/shorts\/([\w-]{6,20})$/.exec(url.pathname)?.[1];
  const id = host === 'youtu.be' ? url.pathname.slice(1) : url.pathname === '/watch' ? url.searchParams.get('v') : shorts;
  if (id === null || id === undefined || !/^[\w-]{6,20}$/.test(id)) return null;
  const base = music || host === 'music.youtube.com' ? 'https://music.youtube.com' : 'https://www.youtube.com';
  return shorts !== undefined ? `${base}/shorts/${id}` : `${base}/watch?v=${id}`;
}

function fromJson(text: string): { lines: VisitLine[]; unreadable: number } | null {
  let list: unknown;
  try {
    list = JSON.parse(text);
  } catch {
    return null;
  }
  if (!Array.isArray(list)) return null;
  const lines: VisitLine[] = [];
  let unreadable = 0;
  for (const entry of list) {
    if (typeof entry !== 'object' || entry === null) continue;
    const { header, title, titleUrl, subtitles, time, details } = entry as Record<string, unknown>;
    if (header !== 'YouTube' && header !== 'YouTube Music') continue;
    // "From Google Ads": an advert that played, not something they chose. Not theirs, so not counted either.
    if (Array.isArray(details) && details.length > 0) continue;
    const music = header === 'YouTube Music';
    // From the link alone (as the HTML reader does), so the same watch is the same line from either file.
    const address = canonicalVideo(titleUrl, false);
    const at = typeof time === 'string' ? Date.parse(time) : NaN;
    // A video since removed, a post, a search: no address to keep.
    if (address === null || !Number.isFinite(at)) {
      unreadable += 1;
      continue;
    }
    const maker = Array.isArray(subtitles) ? clean((subtitles[0] as { name?: unknown } | undefined)?.name, 100) : '';
    lines.push({ source: music ? 'youtube-music' : 'youtube', address, title: untitled(clean(title, 330)).slice(0, 300), maker, at: wholeSeconds(at) });
  }
  return { lines, unreadable };
}

const ENTITIES: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
const plain = (html: string): string =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, name: string) => {
      const known = ENTITIES[name.toLowerCase()];
      if (known !== undefined) return known;
      const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : /^#/.test(name) ? parseInt(name.slice(1), 10) : NaN;
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : whole;
    });

function fromHtml(text: string): { lines: VisitLine[]; unreadable: number; badDates: number } | null {
  if (!/content-cell/.test(text)) return null;
  const lines: VisitLine[] = [];
  let unreadable = 0;
  let badDates = 0;
  const cells = [...text.matchAll(/<div class="content-cell[^"]*mdl-cell--6-col[^"]*"[^>]*>/g)];
  for (let n = 0; n < cells.length; n += 1) {
    const at0 = cells[n].index ?? 0;
    const block = text.slice(at0 + cells[n][0].length, n + 1 < cells.length ? (cells[n + 1].index ?? text.length) : text.length);
    // The entry's own header ("YouTube" or "YouTube Music") sits in the cell before its content.
    const header = [...text.slice(Math.max(0, at0 - 800), at0).matchAll(/mdl-typography--title">\s*([^<]*)/g)].at(-1)?.[1]?.trim();
    const body = block.slice(0, block.indexOf('</div>') === -1 ? undefined : block.indexOf('</div>'));
    const video = /<a href="(https:\/\/(?:www|music)\.youtube\.com\/(?:watch\?v=|shorts\/)[^"]*)">([\s\S]*?)<\/a>/.exec(body);
    if (video === null) {
      // A video since removed: nothing to keep, and not a date problem.
      if (/Watched|Listened/.test(body)) unreadable += 1;
      continue;
    }
    const channel = /<a href="https:\/\/www\.youtube\.com\/(?:channel\/|@|user\/|c\/)[^"]*">([\s\S]*?)<\/a>/.exec(body);
    const parts = body.split(/<br\s*\/?>/i).map((line) => plain(line).replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
    const at = htmlTime(parts.at(-1) ?? '');
    // The address comes from the link alone, as in the JSON reader, so the same watch is the same line from either file.
    const address = canonicalVideo(plain(video[1]).trim(), false);
    if (address === null || !Number.isFinite(at)) {
      unreadable += 1;
      badDates += 1;
      continue;
    }
    const isMusic = header === 'YouTube Music' || address.startsWith('https://music.');
    lines.push({ source: isMusic ? 'youtube-music' : 'youtube', address, title: clean(plain(video[2]), 300), maker: channel === null ? '' : clean(plain(channel[1]), 100), at: wholeSeconds(at) });
  }
  return { lines, unreadable, badDates };
}

/** `Video ID,Playlist video creation timestamp` rows. */
function fromWatchLater(text: string): { lines: SavedLine[]; unreadable: number } | null {
  const rows = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((row) => row.trim() !== '');
  const head = rows[0]?.split(',').map((cell) => cell.trim().toLowerCase());
  if (head === undefined || head[0] !== 'video id' || !head[1]?.startsWith('playlist video creation')) return null;
  const lines: SavedLine[] = [];
  let unreadable = 0;
  for (const row of rows.slice(1)) {
    const [id, stamp] = row.split(',').map((cell) => cell.trim());
    const address = canonicalVideo(`https://www.youtube.com/watch?v=${id}`, false);
    const addedAt = Date.parse(stamp ?? '');
    if (address === null || !Number.isFinite(addedAt)) {
      unreadable += 1;
      continue;
    }
    lines.push({ address, addedAt });
  }
  return { lines, unreadable };
}

/** Whether a file's name says it is the Watch Later playlist (Takeout names it `Watch later-videos.csv`). */
export const isWatchLaterName = (name: string): boolean => /watch[ _-]?later/i.test(name);

/** One file's text, by its name: what it holds, or what is wrong with it in plain words. */
export function readTakeoutFile(name: string, text: string): TakeoutFile {
  const start = text.replace(/^\uFEFF/, '').slice(0, 200).trimStart();
  if (/\.csv$/i.test(name) || /^video id\b/i.test(start)) {
    if (!isWatchLaterName(name)) return { ok: false, problem: `${name.toUpperCase()} LOOKS LIKE A PLAYLIST, NOT YOUR WATCH LATER. CHOOSE THE FILE NAMED "WATCH LATER-VIDEOS".` };
    const later = fromWatchLater(text);
    if (later === null) return { ok: false, problem: `${name.toUpperCase()} IS NOT A WATCH LATER FILE FROM GOOGLE TAKEOUT.` };
    return { ok: true, kind: 'watch-later', ...later };
  }
  const history = start.startsWith('[') ? fromJson(text) : fromHtml(text);
  if (history === null) return { ok: false, problem: `${name.toUpperCase()} IS NOT A WATCH HISTORY FILE FROM GOOGLE TAKEOUT. CHOOSE THE FILE NAMED WATCH-HISTORY, OR WATCH LATER-VIDEOS.` };
  if (history.lines.length === 0 && history.unreadable === 0) return { ok: false, problem: `NO WATCHED VIDEOS COULD BE READ FROM ${name.toUpperCase()}. IN TAKEOUT, SET HISTORY TO JSON AND TRY AGAIN.` };
  // An HTML file with dates that could not be read: JSON has no such problem, and can be dropped on top without doubling a line. A removed video is not a date problem.
  const badDates: number = 'badDates' in history ? (history as { badDates: number }).badDates : 0;
  const hint = badDates > 0 ? `${badDates} LINES IN ${name.toUpperCase()} HAD A DATE THAT COULD NOT BE READ (ITS TIME ZONE OR LANGUAGE). IN TAKEOUT, SET HISTORY TO JSON AND DROP THAT FILE TOO: NOTHING COMES IN TWICE.` : undefined;
  return { ok: true, kind: 'history', lines: history.lines, unreadable: history.unreadable, ...(hint === undefined ? {} : { hint }) };
}
