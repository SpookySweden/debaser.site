import { refusesSignIn } from '../../seeing/server/sign-ins';
import { watcherAt } from '../../seeing/server/watchers-list';
import { wayOut } from '../../seeing/server/way-out';
import { wordsOf } from '../../seeing/server/words';
import type { BriefRow } from '../brief/feeds';
import { isReadingRow, readingRowAddresses } from '../brief/addresses';
import { AnySiteRefusal, SafeFetchError, buildUrl, safeFetchAnySite, safeFetchJson, type AnySiteWay, type FetchLike } from '../safe-fetch';
import { peertubeHosts } from '../search/peertube-index';
import { PT_SEARCH_COUNT, PT_SEARCH_HOSTS, pictureCandidates, sepiaBatchUrl } from '../search/providers/peertube';
import { TMDB_API_HOST, withTmdbToken } from '../tmdb';
import { ownPictureAddress } from './address';
import { keepable, PICTURE_TYPES } from './judge';
import { readShare, soundPicture, youtubeStill } from './share';
import { pictureGuard } from './guard';
import { BOOK_ID, bookCovers, FILM_ID, filmPicture, SHOW_ID, showPicture, TUBE_ID } from './sources';
import { openStore, picturesDir, type Method, type Note, type PictureStore } from './store';

/**
 * THE PICTURE HELPER (I:\DEBASER\sessions\thinkers\THUMBNAILS\DESIGN.md, part 2). Luke, 2026-12-17: "scrape a thumbnail one way or
 * another for most things", and in the box, to SERVER opening each linked story once for its share picture: "Yes, all stories
 * (Recommended)"; to a sound with no cover showing its wave: "Yes, show the wave (Recommended)".
 *
 * It looks for the pictures the feed came without, one at a time, behind the scenes: nobody ever waits for it, and the feed's answer
 * carries only what is already found. A story's page is opened once, its first quarter of a megabyte read for the picture it names,
 * and a small copy kept (store.ts). The browser names items, never an address: a story is one the server itself just read from a
 * feed, and a sound is an Openverse number. Every fetch goes through `safe-fetch.ts`. With the drive missing or the machine off,
 * MEDIA is exactly as it was. SERVER ONLY.
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Two visits to one site are at least this far apart. */
const BETWEEN_VISITS_MS = 2_000;
const PAGE_ENOUGH = 256 * 1024;
const PICTURE_BYTES = 6 * 1024 * 1024;
const TIMEOUT_MS = 10_000;
const REDIRECTS = 5;
/** A page that names no picture may gain one while it is news: one more look. */
const NONE_AGAIN = [6 * HOUR];
/** The site didn't answer, or was broken. */
const DOWN_AGAIN = [10 * MINUTE, HOUR, 6 * HOUR, DAY];
/** The site said no: it is left alone for a day, three times, then for good. */
const REFUSED_AGAIN = [DAY, DAY];
/** How many asks a day each method may make: Openverse gives everyone here 200 a day between them (adapters/openverse.ts); the rest are for good manners. */
const A_DAY: Partial<Record<Method, number>> = { freesound: 40, peertube: 600, tvmaze: 300, tmdb: 300, book: 300 };
/** A show or a film with no picture at its source seldom gains one; a video Sepia doesn't hold may be indexed later. */
const SOURCE_NONE_AGAIN = [7 * DAY, 30 * DAY];
const VIDEO_UNKNOWN_AGAIN = [DAY, 7 * DAY];
/** A batch of catalogue videos gives up after this long and puts the rest back in the line, so a slow instance never holds up the cards on screen. */
const BATCH_BUDGET_MS = 90_000;
/** Of a video's pictures, only the first two are tried in a batch. */
const TRIES_A_VIDEO = 2;
/** What a picture's site says when it wants to be left alone. */
const REFUSALS = [401, 402, 403, 429, 451];
const SEPIA_HOST = PT_SEARCH_HOSTS[0];
const WAITING_MOST = 1_000;

const SOUND = /^openverse:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

type Want = { id: string; method: Method; address: string };
export type HelperDeps = { way: AnySiteWay | null; dir: string; now?: () => number; sleep?: (ms: number) => Promise<void>; fetch?: FetchLike; tmdbToken?: string | null; caps?: Partial<Record<Method, number>>;
  /** Which ids that are not a story of the feed may be looked for: those this server sent, and the catalogue's. Not given: any. */
  guard?: { allows(id: string): boolean };
};

/** A found copy; a verdict of none with the times to look again; or no verdict (a site that was resting or did not answer), to try again after `wait` ms with no look spent. */
type Outcome = { key: string } | { again: readonly number[] } | { wait: number };
type Seen = { key: string } | { none: true } | { wait: number };

/** A site that said no today: nobody asks it again until it is done resting. */
class Resting extends Error {
  constructor(readonly ms: number) {
    super('RESTING');
  }
}
/** No answer, or the site's own trouble (a 5xx page): no verdict on the item. */
const isDown = (error: unknown): boolean => !(error instanceof AnySiteRefusal) || (error.status !== undefined && error.status >= 500) || /TOO LONG|DID NOT ANSWER|STOPPED|WHERE IT IS/.test(error.message);
/** An answer that will be the same tomorrow (a 400 or a 410, a file too large, not JSON): it is a verdict, and spends a look. */
const permanent = (error: unknown): boolean =>
  error instanceof SafeFetchError && !(error instanceof AnySiteRefusal) && ((error.status !== undefined && error.status < 500 && !REFUSALS.includes(error.status)) || /too large|not JSON|unexpected response shape|no body|host not allowed|redirect/.test(error.message));
/** The methods that look things up by id at a source's own API: their failures are no verdict on the item. */
const BY_ID: ReadonlySet<Method> = new Set<Method>(['peertube', 'tvmaze', 'tmdb', 'book']);

const hostOf = (address: string): string => new URL(address).hostname;
const refuses = (url: URL): string | null => (watcherAt(url.hostname)?.ad ? 'AN AD SERVER' : refusesSignIn(url));

export function createHelper(deps: HelperDeps) {
  const now = deps.now ?? Date.now;
  const caps: Partial<Record<Method, number>> = { ...A_DAY, ...deps.caps };
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((done) => setTimeout(done, ms).unref()));
  let store: PictureStore | null = null;
  let opening: Promise<PictureStore | null> | null = null;
  /** The stories in the feed as last read: the only pages that may be opened. */
  let stories = new Map<string, string>();
  const waiting = new Map<string, Want>();
  const ready = new Map<string, number>();
  /** The items being looked at right now: a card that asks again meanwhile must not start a second look. */
  const inflight = new Set<string>();
  /** A site that said no to a picture is left alone for a day (plan 5.3). */
  const blocked = new Map<string, number>();
  let working: Promise<void> | null = null;

  const open = (): Promise<PictureStore | null> =>
    (opening ??= openStore(deps.dir, now).then(
      (opened) => {
        // The sites that said no today are still resting after a rebuild.
        for (const [host, until] of opened.rests) blocked.set(host, until);
        return (store = opened);
      },
      () => null,
    ));

  /** A site said no: it rests for a day, here and in the folder. */
  function block(host: string): void {
    const until = now() + DAY;
    blocked.set(host, until);
    if (store !== null) void store.rest(host, until).catch(() => undefined);
  }

  const due = (note: Note | undefined): boolean => note === undefined || (note.key === undefined && note.next !== null && note.next !== undefined && note.next <= now());

  /** `first`: somebody has the card on their screen, so it goes to the front. */
  function queue(want: Want, first: boolean): void {
    if (store === null || deps.way === null || inflight.has(want.id) || !due(store.notes.get(want.id))) return;
    if (!first) {
      if (!waiting.has(want.id) && waiting.size < WAITING_MOST) waiting.set(want.id, want);
      return;
    }
    const rest = [...waiting.values()].filter((each) => each.id !== want.id);
    waiting.clear();
    for (const each of [want, ...rest].slice(0, WAITING_MOST)) waiting.set(each.id, each);
  }

  /** One real ask of a capped method, counted at once and written down, so a rebuild does not forget it. */
  function spend(method: Method): void {
    if (caps[method] === undefined || store === null) return;
    void store.spend(method, now()).catch(() => undefined);
  }

  /** How many asks a method has made in the last day, across rebuilds. */
  const usedToday = (method: Method, into: PictureStore): number => into.asksToday(method, now());

  /** A source's JSON, refusing to ask a host that said no today, and resting it for a day when it says no now. */
  async function ask(method: Method, url: string, options: Parameters<typeof safeFetchJson>[1]): Promise<unknown> {
    const host = hostOf(url);
    const rest = (blocked.get(host) ?? 0) - now();
    if (rest > 0) throw new Resting(rest);
    spend(method);
    try {
      return await safeFetchJson(url, options);
    } catch (error) {
      if (error instanceof SafeFetchError && error.status !== undefined && REFUSALS.includes(error.status)) block(host);
      throw error;
    }
  }
  async function picture(address: string, wave = false): Promise<string | null> {
    if (deps.way === null || store === null) return null;
    const answer = await safeFetchAnySite(address, { way: deps.way, accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8', maxBytes: PICTURE_BYTES, timeoutMs: TIMEOUT_MS, maxRedirects: REDIRECTS, types: PICTURE_TYPES, refuses }).catch((error) => {
      // A site that says no usually does it in a web page, which is refused as no picture, with its status.
      if (error instanceof SafeFetchError && error.status !== undefined && REFUSALS.includes(error.status)) block(hostOf(address));
      throw error;
    });
    if (REFUSALS.includes(answer.status)) block(hostOf(address));
    // The site's own trouble: it did not answer, which is no verdict on the picture.
    if (answer.status >= 500) throw new AnySiteRefusal('THE SOURCE DID NOT ANSWER', answer.status);
    const copy = answer.status === 200 ? await keepable(answer.body, wave) : null;
    return copy === null ? null : store.put(copy);
  }

  async function sharePage(address: string): Promise<Outcome> {
    const still = youtubeStill(address);
    if (still !== null) {
      return concluded(await firstOf([still], null), []);
    }
    const page = await safeFetchAnySite(address, { way: deps.way as AnySiteWay, accept: 'text/html,application/xhtml+xml', maxBytes: PAGE_ENOUGH, enough: true, timeoutMs: TIMEOUT_MS, maxRedirects: REDIRECTS, types: /^(?:text\/html|application\/xhtml\+xml)$/, refuses });
    if ([401, 402, 403, 429, 451].includes(page.status)) return { again: REFUSED_AGAIN };
    if (page.status >= 500) return { again: DOWN_AGAIN };
    if (page.status !== 200) return { again: [] };
    const { pictures, adult } = readShare(wordsOf(page.body, page.charset), page.url);
    if (adult) return { again: [] };
    // A picture's site that is down, or says 503, has given no verdict on the story: it waits and is looked at again.
    return concluded(await firstOf(pictures, null), NONE_AGAIN);
  }

  async function sound(address: string): Promise<Outcome> {
    const body = await safeFetchJson(address, { allowedHosts: ['api.openverse.org'], fetchImpl: deps.fetch, timeoutMs: 2 * TIMEOUT_MS });
    const found = soundPicture(body, address.split('/').at(-2) ?? '');
    if (found === null) return { again: [] };
    return concluded(await firstOf([found.address], null, found.wave), DOWN_AGAIN);
  }

  /** A picture from an address, after the pause its site is owed (a catalogue of one instance's videos is not a burst on it). */
  async function paced(address: string, method: Method | null, wave = false): Promise<string | null> {
    const host = hostOf(address);
    // A site that said no is not asked again today, and nobody waits for it.
    if ((blocked.get(host) ?? 0) > now()) return null;
    const wait = (ready.get(host) ?? 0) - now();
    if (wait > 0) await sleep(wait);
    if (method !== null) spend(method);
    try {
      return await picture(address, wave);
    } finally {
      ready.set(host, now() + BETWEEN_VISITS_MS);
    }
  }

  /** The first of these addresses that gives a good picture. A bad one (private, SVG, blank...) is passed over, never fatal. */
  async function firstOf(addresses: readonly string[], method: Method | null, wave = false): Promise<Seen> {
    let wait = 0;
    for (const address of addresses) {
      const host = hostOf(address);
      const resting = (blocked.get(host) ?? 0) - now();
      // A site resting, or one that did not answer, has given no verdict on the picture: the item is looked at again later, no look spent.
      if (resting > 0) {
        wait = Math.max(wait, resting);
        continue;
      }
      try {
        const key = await paced(address, method, wave);
        if (key !== null) return { key };
      } catch (error) {
        if (isDown(error)) wait = Math.max(wait, HOUR);
      }
      wait = Math.max(wait, (blocked.get(host) ?? 0) - now());
    }
    return wait > 0 ? { wait } : { none: true };
  }

  const concluded = (seen: Seen, none: readonly number[]): Outcome => ('key' in seen ? { key: seen.key } : 'wait' in seen ? { wait: seen.wait } : { again: none });

  async function show(id: string): Promise<Outcome> {
    const number = SHOW_ID.exec(id)?.[1];
    if (number === undefined) return { again: [] };
    const body = await ask('tvmaze', buildUrl('api.tvmaze.com', ['shows', number]), { allowedHosts: ['api.tvmaze.com'], fetchImpl: deps.fetch, timeoutMs: 2 * TIMEOUT_MS }).catch((error) => {
      if (error instanceof SafeFetchError && error.status === 404) return null;
      throw error;
    });
    const address = showPicture(body);
    if (address === null) return { again: body === null ? [] : SOURCE_NONE_AGAIN };
    return concluded(await firstOf([address], 'tvmaze'), DOWN_AGAIN);
  }

  async function film(id: string): Promise<Outcome> {
    const qid = FILM_ID.exec(id)?.[1];
    const token = deps.tmdbToken === undefined ? process.env.TMDB_READ_TOKEN : deps.tmdbToken;
    if (qid === undefined || !token) return { again: DOWN_AGAIN };
    const body = await ask('tmdb', buildUrl(TMDB_API_HOST, ['3', 'find', qid], [['external_source', 'wikidata_id']]), { allowedHosts: [TMDB_API_HOST], fetchImpl: withTmdbToken(token, deps.fetch), timeoutMs: 2 * TIMEOUT_MS, maxBytes: 512 * 1024 });
    const address = filmPicture(body);
    if (address === null) return { again: SOURCE_NONE_AGAIN };
    return concluded(await firstOf([address], 'tmdb'), DOWN_AGAIN);
  }

  async function book(id: string): Promise<Outcome> {
    const parts = BOOK_ID.exec(id);
    if (parts === null) return { again: [] };
    const body = await ask('book', buildUrl('openlibrary.org', ['works', parts[1], 'editions.json'], [['limit', '50']]), { allowedHosts: ['openlibrary.org'], fetchImpl: deps.fetch, timeoutMs: 2 * TIMEOUT_MS }).catch((error) => {
      if (error instanceof SafeFetchError && error.status === 404) return null;
      throw error;
    });
    const covers = bookCovers(body, parts[2] ?? null);
    if (covers.length === 0) return { again: body === null ? [] : SOURCE_NONE_AGAIN };
    return concluded(await firstOf(covers, 'book'), SOURCE_NONE_AGAIN);
  }

  async function settle(want: Want, outcome: Outcome, into: PictureStore): Promise<void> {
    const tries = into.notes.get(want.id)?.tries ?? 0;
    const about = { id: want.id, method: want.method, at: now() };
    if ('key' in outcome) await into.write({ ...about, key: outcome.key });
    else if ('wait' in outcome) await into.write({ ...about, tries, next: now() + outcome.wait });
    else await into.write({ ...about, tries: tries + 1, next: tries < outcome.again.length ? now() + outcome.again[tries] : null });
  }

  /** What went wrong, as the times to wait. A refusal of ours with no answer behind it (a private address, not a page, a known bad site) will be the same tomorrow. */
  function failed(error: unknown): Outcome {
    if (error instanceof SafeFetchError && !(error instanceof AnySiteRefusal) && error.status !== undefined && [401, 402, 403, 429, 451].includes(error.status)) return { again: REFUSED_AGAIN };
    const down = !(error instanceof AnySiteRefusal) || /TOO LONG|DID NOT ANSWER|STOPPED|WHERE IT IS/.test(error.message);
    return { again: down ? DOWN_AGAIN : [] };
  }

  /** A failure as the outcome for this method: for a lookup by id, a site resting or down gives no verdict on the item, so no look is spent. */
  function failedFor(method: Method, error: unknown): Outcome {
    if (!BY_ID.has(method)) return failed(error);
    if (error instanceof Resting) return { wait: error.ms };
    if (error instanceof SafeFetchError && !(error instanceof AnySiteRefusal) && error.status !== undefined && REFUSALS.includes(error.status)) return { wait: DAY };
    if (permanent(error)) return { again: SOURCE_NONE_AGAIN };
    return isDown(error) ? { wait: HOUR } : { again: [] };
  }

  async function look(want: Want, into: PictureStore): Promise<void> {
    let outcome: Outcome;
    if (want.method === 'freesound') spend('freesound');
    try {
      outcome =
        want.method === 'freesound' ? await sound(want.address)
        : want.method === 'tvmaze' ? await show(want.id)
        : want.method === 'tmdb' ? await film(want.id)
        : want.method === 'book' ? await book(want.id)
        : await sharePage(want.address);
    } catch (error) {
      outcome = failedFor(want.method, error);
    }
    await settle(want, outcome, into);
  }

  /** Up to twenty catalogue videos in one ask of Sepia: its own copy of each picture, then the video's own server's. */
  async function lookTubes(group: Want[], into: PictureStore): Promise<void> {
    const uuids = group.map((want) => TUBE_ID.exec(want.id)?.[1] ?? '');
    let answers = new Map<string, string[]>();
    try {
      const [body, allowed] = await Promise.all([
        ask('peertube', sepiaBatchUrl(uuids), { allowedHosts: PT_SEARCH_HOSTS, fetchImpl: deps.fetch, timeoutMs: 2 * TIMEOUT_MS }),
        peertubeHosts(deps.fetch, now()),
      ]);
      const data = (body as { data?: unknown } | null)?.data;
      if (!Array.isArray(data)) throw new SafeFetchError('unexpected response shape');
      answers = new Map(
        data.flatMap((doc) => {
          const found = pictureCandidates(doc, allowed);
          return found === null ? [] : [[found.uuid, found.addresses] as const];
        }),
      );
    } catch (error) {
      for (const want of group) await settle(want, failedFor('peertube', error), into);
      return;
    }
    const began = now();
    for (const [at, want] of group.entries()) {
      // Out of time: what is left goes back in the line, behind whatever has come in since, to be asked again.
      if (now() - began > BATCH_BUDGET_MS) {
        for (const rest of group.slice(at)) if (!waiting.has(rest.id)) waiting.set(rest.id, rest);
        return;
      }
      const addresses = answers.get(uuids[at]);
      // The day's cap is kept inside the batch too: a video's pictures are asks of their own, and none is begun that would pass it.
      const cap = caps.peertube;
      if (cap !== undefined && addresses !== undefined && usedToday('peertube', into) + Math.min(addresses.length, TRIES_A_VIDEO) > cap) return;
      try {
        if (addresses === undefined) await settle(want, { again: VIDEO_UNKNOWN_AGAIN }, into);
        else await settle(want, concluded(await firstOf(addresses.slice(0, TRIES_A_VIDEO), 'peertube'), addresses.length === 0 ? SOURCE_NONE_AGAIN : DOWN_AGAIN), into);
      } catch (error) {
        await settle(want, failedFor('peertube', error), into);
      }
    }
  }

  /** One at a time, whichever comes first whose site has had its pause. */
  async function work(into: PictureStore): Promise<void> {
    const off = await into.off();
    while (waiting.size > 0) {
      let want: Want | null = null;
      let soonest = Infinity;
      for (const each of waiting.values()) {
        const at = ready.get(hostOf(each.address)) ?? 0;
        if (at <= now()) {
          want = each;
          break;
        }
        soonest = Math.min(soonest, at);
      }
      if (want === null) {
        await sleep(Math.max(50, soonest - now()));
        continue;
      }
      waiting.delete(want.id);
      // Looked at already, or not yet due (a second ask that came in while the first was being answered): once is enough.
      if (off.has(want.method) || inflight.has(want.id) || !due(into.notes.get(want.id))) continue;
      const cap = caps[want.method];
      const used = cap === undefined ? 0 : usedToday(want.method, into);
      if (cap !== undefined && used >= cap) continue;
      const group = [want];
      if (want.method === 'peertube') {
        // Catalogue videos go to Sepia together; the day's cap counts the ask and every picture fetched.
        for (const each of [...waiting.values()]) if (group.length < PT_SEARCH_COUNT && each.method === 'peertube' && !inflight.has(each.id) && due(into.notes.get(each.id)) && used + group.length < (cap ?? Infinity)) group.push(each);
        for (const each of group) waiting.delete(each.id);
      }
      for (const each of group) inflight.add(each.id);
      try {
        if (want.method === 'peertube') await lookTubes(group, into);
        else await look(want, into);
      } finally {
        for (const each of group) inflight.delete(each.id);
      }
      ready.set(hostOf(want.address), now() + BETWEEN_VISITS_MS);
    }
    // A site visited just now keeps its pause for the next line; the rest are forgotten.
    for (const [host, at] of ready) if (at <= now()) ready.delete(host);
  }

  function start(): void {
    if (working !== null || store === null || waiting.size === 0) return;
    working = work(store)
      // The drive filled up or went away: the rest waits for the next read of the feed.
      .catch(() => {
        waiting.clear();
        inflight.clear();
      })
      .finally(() => {
        working = null;
      });
  }

  const addressOf = (id: string): string | null => {
    const key = store?.notes.get(id)?.key;
    // Three different items with the very same picture: it is the site's, not the story's.
    return key === undefined || store === null ? null : ownPictureAddress(key, store.uses(key) >= 3);
  };

  return {
    open,
    /** The feed was read: its stories without a picture join the line. Returns at once. */
    feed(rows: readonly BriefRow[]): void {
      const found = new Map<string, string>();
      const wants: Want[] = [];
      for (const { item } of rows) {
        // Papers are left for a later part (their pages name only the archive's logo).
        if (!isReadingRow(item) || item.platform === 'paper') continue;
        const { link, thumb } = readingRowAddresses(item);
        if (link === null) continue;
        found.set(item.id, link);
        if (thumb === null) wants.push({ id: item.id, method: 'share-page', address: link });
      }
      stories = found;
      void open().then(() => {
        for (const want of wants) queue(want, false);
        start();
      });
    },
    /** The rows with the pictures found so far written in; a row that has its own keeps it. Never waits. */
    filled(rows: readonly BriefRow[]): BriefRow[] {
      return rows.map((row) => {
        const address = isReadingRow(row.item) && !row.item.thumbnailUrl ? addressOf(row.item.id) : null;
        return address === null ? row : { ...row, item: { ...row.item, thumbnailUrl: address } };
      });
    },
    /** What a page with these cards on screen may show now; the rest of them go to the front of the line. */
    async asked(ids: readonly string[]): Promise<Record<string, string>> {
      await open();
      const pictures: Record<string, string> = {};
      for (const id of [...ids].reverse()) {
        const address = addressOf(id);
        if (address !== null) {
          pictures[id] = address;
          continue;
        }
        const story = stories.get(id);
        const openverse = SOUND.exec(id)?.[1];
        if (story !== undefined) queue({ id, method: 'share-page', address: story }, true);
        // An id nobody here sent, and the catalogue does not hold, is made up: it asks nobody and spends nothing (Luke, 2026-12-22).
        else if (deps.guard !== undefined && !deps.guard.allows(id)) continue;
        else if (openverse !== undefined) queue({ id, method: 'freesound', address: `https://api.openverse.org/v1/audio/${openverse}/` }, true);
        // Things named by an id their own source knows: nothing is ever searched by title, and the page never sends an address.
        else if (TUBE_ID.test(id)) queue({ id, method: 'peertube', address: `https://${SEPIA_HOST}/` }, true);
        else if (SHOW_ID.test(id)) queue({ id, method: 'tvmaze', address: 'https://api.tvmaze.com/' }, true);
        else if (FILM_ID.test(id) && (deps.tmdbToken === undefined ? process.env.TMDB_READ_TOKEN : deps.tmdbToken)) queue({ id, method: 'tmdb', address: `https://${TMDB_API_HOST}/` }, true);
        else if (BOOK_ID.test(id)) queue({ id, method: 'book', address: 'https://openlibrary.org/' }, true);
      }
      start();
      return pictures;
    },
    async copy(key: string): Promise<Buffer | null> {
      return (await open())?.get(key) ?? null;
    },
    /** For a check: until the line is empty. */
    async idle(): Promise<void> {
      await open();
      while (working !== null) await working;
    },
  };
}

export type PictureHelper = ReturnType<typeof createHelper>;

/** Held on the process, so each route's own copy of this file shares the one line. */
const holder = globalThis as typeof globalThis & { debaserPictures?: PictureHelper };
export const pictureHelper = (): PictureHelper => (holder.debaserPictures ??= createHelper({ way: wayOut(process.env), dir: picturesDir(), guard: pictureGuard() }));
