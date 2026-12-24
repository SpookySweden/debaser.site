import { tmpdir } from 'node:os';
import path from 'node:path';
import { refusesSignIn } from '../../seeing/server/sign-ins';
import { watcherAt } from '../../seeing/server/watchers-list';
import { wayOut } from '../../seeing/server/way-out';
import { wordsOf } from '../../seeing/server/words';
import { AnySiteRefusal, safeFetchAnySite, type AnySiteAnswer, type AnySiteWay } from '../safe-fetch';
import { openStore, type PictureStore } from '../pictures/store';
import { ICON_HOST, PLATFORM_ICON_HOSTS } from './hosts';
import { ICON_BYTES, ICON_TYPES, keepableIcon } from './judge';
import { iconCandidates } from './page-links';

/**
 * THE ICON HELPER (SPEC-search-everything.md, "Logos and channel icons"): each site's own logo, fetched once by SERVER and kept
 * as a small copy of our own, the way the picture helper keeps pictures. Nobody waits for it: an ask answers what is held and
 * the rest join a line. The browser names hosts, never an address, and only platforms' hosts and ones a search here just sent
 * are looked for. Every fetch goes through `safeFetchAnySite` (no house addresses, redirects judged too). SERVER ONLY.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** A kept icon is looked at again after this; a site with none, after `NONE_AGAIN`. */
const KEPT_FOR = 30 * DAY;
const NONE_AGAIN = 7 * DAY;
/** A site that did not answer. */
const DOWN_AGAIN = 6 * HOUR;
/** Every fetch this helper makes in a day, pages and icons together. */
export const FETCHES_A_DAY = 1_500;
const BETWEEN_VISITS_MS = 2_000;
const TIMEOUT_MS = 5_000;
const REDIRECTS = 3;
const PAGE_ENOUGH = 256 * 1024;
const REFUSALS = [401, 402, 403, 429, 451];
const SENT_MOST = 2_000;
const WAITING_MOST = 200;

const refuses = (url: URL): string | null => (watcherAt(url.hostname)?.ad ? 'AN AD SERVER' : refusesSignIn(url));

/** SERVER's folder, unless `MEDIA_ICONS_DIR` names another; a dev server keeps its own, away from the live one. */
export function iconsDir(env: Record<string, string | undefined> = process.env): string {
  return env.MEDIA_ICONS_DIR || (env.NODE_ENV === 'production' ? 'I:\\DEBASER\\media-icons' : path.join(/* turbopackIgnore: true */ tmpdir(), 'debaser-media-icons'));
}

export type IconDeps = { way: AnySiteWay | null; dir: string; now?: () => number; sleep?: (ms: number) => Promise<void>; cap?: number };

export function createIconHelper(deps: IconDeps) {
  const now = deps.now ?? Date.now;
  const cap = deps.cap ?? FETCHES_A_DAY;
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((done) => setTimeout(done, ms).unref()));
  let store: PictureStore | null = null;
  let opening: Promise<PictureStore | null> | null = null;
  /** Hosts this server just sent, oldest dropped first. */
  const sent = new Set<string>();
  const waiting = new Set<string>();
  let working: Promise<void> | null = null;

  const open = (): Promise<PictureStore | null> =>
    (opening ??= openStore(deps.dir, now).then(
      (opened) => (store = opened),
      () => null,
    ));

  const due = (host: string): boolean => {
    const note = store?.notes.get(host);
    if (note === undefined) return true;
    if (note.key !== undefined) return now() - note.at >= KEPT_FOR;
    return note.next !== null && note.next !== undefined && note.next <= now();
  };

  /** One visit: counted first, so the day's cap holds through a rebuild; null when the cap is spent or the site is resting. */
  async function visit(address: string, types: RegExp, maxBytes: number, enough: boolean): Promise<AnySiteAnswer | null> {
    const into = store as PictureStore;
    const host = new URL(address).hostname;
    if ((into.rests.get(host) ?? 0) > now() || into.asksToday('icon', now()) >= cap) return null;
    await into.spend('icon', now()).catch(() => undefined);
    try {
      const answer = await safeFetchAnySite(address, { way: deps.way as AnySiteWay, accept: enough ? 'text/html,application/xhtml+xml' : 'image/png,image/webp,image/*;q=0.8', maxBytes, enough, timeoutMs: TIMEOUT_MS, maxRedirects: REDIRECTS, types, refuses });
      if (REFUSALS.includes(answer.status)) await into.rest(host, now() + DAY).catch(() => undefined);
      return answer;
    } catch (error) {
      if (error instanceof AnySiteRefusal && error.status !== undefined && REFUSALS.includes(error.status)) await into.rest(host, now() + DAY).catch(() => undefined);
      throw error;
    }
  }

  /** The site's front page names its icons; then they are tried in turn. */
  async function look(host: string): Promise<void> {
    const into = store as PictureStore;
    let candidates = [`https://${host}/favicon.ico`];
    let quiet = false;
    try {
      const page = await visit(`https://${host}/`, /^(?:text\/html|application\/xhtml\+xml)$/, PAGE_ENOUGH, true);
      if (page !== null && page.status === 200) candidates = iconCandidates(wordsOf(page.body, page.charset), page.url);
    } catch {
      // No page: its favicon is still tried.
    }
    for (const address of candidates) {
      try {
        const answer = await visit(address, ICON_TYPES, ICON_BYTES, false);
        if (answer === null) {
          // The cap or a rest: no verdict, so no note; it is asked again another time.
          return;
        }
        const copy = answer.status === 200 ? await keepableIcon(answer.body) : null;
        if (copy !== null) {
          await into.write({ id: host, method: 'icon', at: now(), key: await into.put(copy) });
          return;
        }
      } catch (error) {
        if (!(error instanceof AnySiteRefusal) || /TOO LONG|DID NOT ANSWER|STOPPED|WHERE IT IS/.test(error.message)) quiet = true;
      }
    }
    await into.write({ id: host, method: 'icon', at: now(), next: now() + (quiet ? DOWN_AGAIN : NONE_AGAIN) });
  }

  /** One at a time, so no site is visited twice at once. */
  function start(): void {
    if (working !== null || store === null || deps.way === null) return;
    working = (async () => {
      for (;;) {
        const host = waiting.values().next().value;
        if (host === undefined) break;
        waiting.delete(host);
        if (!due(host)) continue;
        await look(host).catch(() => undefined);
        await sleep(BETWEEN_VISITS_MS);
      }
    })().finally(() => {
      working = null;
      if (waiting.size > 0) start();
    });
  }

  return {
    /** A search here has just sent these: their icons may be looked for. */
    noteHosts(hosts: readonly string[]): void {
      for (const host of hosts) {
        sent.delete(host);
        sent.add(host);
      }
      for (const host of sent) {
        if (sent.size <= SENT_MOST) break;
        sent.delete(host);
      }
    },
    /** The copies held for these hosts, by name; the rest join the line. Never waits for a fetch. */
    async asked(hosts: readonly string[]): Promise<Record<string, string>> {
      await open();
      const held: Record<string, string> = {};
      if (store === null) return held;
      for (const host of hosts) {
        if (!ICON_HOST.test(host)) continue;
        const key = store.notes.get(host)?.key;
        if (key !== undefined) held[host] = key;
        if ((sent.has(host) || PLATFORM_ICON_HOSTS.has(host)) && due(host) && waiting.size < WAITING_MOST) waiting.add(host);
      }
      start();
      return held;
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

export type IconHelper = ReturnType<typeof createIconHelper>;

const holder = globalThis as typeof globalThis & { debaserIcons?: IconHelper };
export const iconHelper = (): IconHelper => (holder.debaserIcons ??= createIconHelper({ way: wayOut(process.env), dir: iconsDir() }));
