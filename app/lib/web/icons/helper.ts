import { createHmac, randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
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
 * THE ICON HELPER (SPEC-search-everything.md, "Logos and channel icons"): each site's own logo, fetched ONCE by SERVER and kept
 * for good as a small copy of our own, the way the picture helper keeps pictures. Nobody waits for it: an ask answers what is
 * held and the rest join a line. The browser names hosts, never an address. Logos are for every reader (Luke, 2026-12-24,
 * told that a site then sees the home address: "logos for everyone"), but a web site's only with the pass this server gave
 * when a search here found it. (A reader who is given a site's pass can learn that its icon was already held, so that some
 * earlier search here found the site, never whose.) A site that answers is visited once, whatever it says; one that could
 * not be reached is tried again a day later, and a platform with no icon after a week. Every fetch goes through `safeFetchAnySite` (no house addresses, redirects judged too), over https, on that site
 * alone. SERVER ONLY.
 */

const DAY = 24 * 3_600_000;
/** Our own secret: 64 hex letters, or it is made anew (a power cut can leave the file empty). */
const SECRET = /^[0-9a-f]{64}$/;
/** The request never got to the site: our line, the name lookup, or nobody answering. */
const UNREACHED = /DID NOT ANSWER|TOO LONG|NO SUCH SITE|WHERE IT IS/;
/** Every fetch this helper makes in a day, pages and icons together. */
export const FETCHES_A_DAY = 1_500;
const BETWEEN_VISITS_MS = 2_000;
const TIMEOUT_MS = 5_000;
const REDIRECTS = 3;
const PAGE_ENOUGH = 256 * 1024;
const REFUSALS = [401, 402, 403, 429, 451];
const WAITING_MOST = 200;
/** Where the platforms keep their channels' pictures; PeerTube's are on the video's own server. */
const CHANNEL_HOSTS: ReadonlySet<string> = new Set(['yt3.ggpht.com', 'yt3.googleusercontent.com', 'static-cdn.jtvnw.net', 'sepiasearch.org']);
const CHANNELS_MOST = 3_000;

/** The name a site's subdomains hang from: without `www.`, unless that would leave a public ending (`www.com`, `www.co.uk`). */
const bare = (host: string): string => {
  const name = host.toLowerCase();
  const rest = name.replace(/^www\./, '');
  return rest.includes('.') && !/^(?:co|com|org|net|ac|gov|edu)\.[a-z]{2}$/.test(rest) ? rest : name;
};
/** A site's icon is asked of that site (or a name under it) and nowhere else, over https: a page can't send SERVER elsewhere. */
export function refusesFor(site: string): (url: URL) => string | null {
  const own = bare(site);
  return (url) => {
    const to = bare(url.hostname);
    if (url.protocol !== 'https:' || (to !== own && !to.endsWith(`.${own}`))) return 'NOT THIS SITE';
    return watcherAt(url.hostname)?.ad ? 'AN AD SERVER' : refusesSignIn(url);
  };
}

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
  let salt = '';
  /** Proof that this server sent somebody this host, so asking for its logo tells them nothing they didn't know. */
  const passOf = (host: string): string => createHmac('sha256', salt).update(`pass:${host}`).digest('hex').slice(0, 32);
  /** Channel pictures searches have named, by the code the browser is given: the address never leaves SERVER. */
  const channels = new Map<string, string>();
  const waiting = new Set<string>();
  let working: Promise<void> | null = null;

  /** A secret of this folder's own, made once, in every copy's name: who has a site's favicon can't work the name out. */
  async function secret(): Promise<string> {
    const file = path.join(/* turbopackIgnore: true */ deps.dir, 'names.secret');
    await mkdir(/* turbopackIgnore: true */ deps.dir, { recursive: true });
    const read = () => readFile(/* turbopackIgnore: true */ file, 'utf8').then((text) => text.trim(), () => '');
    let kept = await read();
    if (!SECRET.test(kept)) {
      await writeFile(/* turbopackIgnore: true */ `${file}.new`, randomBytes(32).toString('hex'));
      await rename(/* turbopackIgnore: true */ `${file}.new`, /* turbopackIgnore: true */ file);
      kept = await read();
    }
    // Without a real secret anybody could make a pass: the store stays shut instead.
    if (!SECRET.test(kept)) throw new Error('no secret');
    return kept;
  }
  const open = (): Promise<PictureStore | null> =>
    (opening ??= secret()
      .then((made) => openStore(deps.dir, now, (salt = made), Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY))
      .then(
        (opened) => (store = opened),
        () => null,
      ));

  /** Never visited, or not reached and its day is up. `www.` or not, it is one site. */
  /** A channel's picture, like a site's logo, is fetched once and kept; one never reached is tried again a day later. */
  const channelDue = (ref: string): boolean => {
    const held = store?.notes.get(`c:${ref}`);
    return store !== null && channels.has(ref) && (!held || (!held.key && typeof held.next === 'number' && held.next <= now()));
  };

  /** One channel's picture: that one address, on its own host, nothing else. */
  async function lookChannel(ref: string): Promise<void> {
    const into = store as PictureStore;
    const address = channels.get(ref);
    if (address === undefined) return;
    const host = new URL(address).hostname;
    // A resting host is not asked, and nothing is noted: it is looked for another day.
    if ((into.rests.get(host) ?? 0) > now()) return;
    // Written before anything is asked: the one visit.
    await into.write({ id: `c:${ref}`, method: 'icon', at: now(), next: null });
    try {
      const answer = await visit(host, address, ICON_TYPES, ICON_BYTES, false);
      const copy = answer !== null && answer.status === 200 ? await keepableIcon(answer.body) : null;
      if (copy !== null) await into.write({ id: `c:${ref}`, method: 'icon', at: now(), key: await into.put(copy) });
    } catch (error) {
      if (error instanceof AnySiteRefusal && !UNREACHED.test(error.message)) return;
      await into.write({ id: `c:${ref}`, method: 'icon', at: now(), next: now() + DAY });
    }
  }

  const due = (host: string): boolean => {
    const note = store?.notes.get(bare(host));
    return store !== null && (note === undefined || (note.key === undefined && typeof note.next === 'number' && note.next <= now()));
  };

  /** One request for a site's icon: every hop counted, so the day's cap holds; null once the site has said to go away. */
  async function visit(site: string, address: string, types: RegExp, maxBytes: number, enough: boolean): Promise<AnySiteAnswer | null> {
    const into = store as PictureStore;
    const host = new URL(address).hostname;
    if ((into.rests.get(host) ?? 0) > now()) return null;
    const barred = refusesFor(site);
    const refuses = (url: URL): string | null => {
      const why = barred(url);
      // Asked once for every hop, the first and each redirect.
      if (why === null) void into.spend('icon', now()).catch(() => undefined);
      return why;
    };
    try {
      const answer = await safeFetchAnySite(address, { way: deps.way as AnySiteWay, accept: enough ? 'text/html,application/xhtml+xml' : 'image/png,image/webp,image/*;q=0.8', maxBytes, enough, timeoutMs: TIMEOUT_MS, maxRedirects: REDIRECTS, types, refuses });
      if (REFUSALS.includes(answer.status)) await into.rest(host, now() + DAY).catch(() => undefined);
      return answer;
    } catch (error) {
      if (error instanceof AnySiteRefusal && error.status !== undefined && REFUSALS.includes(error.status)) await into.rest(host, now() + DAY).catch(() => undefined);
      throw error;
    }
  }

  /** The site's front page names its icons; then they are tried in turn. One visit: what comes of it stands for good. */
  async function look(host: string): Promise<void> {
    const into = store as PictureStore;
    const id = bare(host);
    // Written before anything is asked: a rebuild or a crash part way still counts as the visit.
    await into.write({ id, method: 'icon', at: now(), next: null });
    let reached = false;
    const heard = (error: unknown) => {
      if (error instanceof AnySiteRefusal && !UNREACHED.test(error.message)) reached = true;
    };
    let candidates = [`https://${host}/favicon.ico`];
    try {
      const page = await visit(host, `https://${host}/`, /^(?:text\/html|application\/xhtml\+xml)$/, PAGE_ENOUGH, true);
      if (page !== null) reached = true;
      if (page !== null && page.status === 200) candidates = iconCandidates(wordsOf(page.body, page.charset), page.url);
    } catch (error) {
      // No page: its favicon is still tried.
      heard(error);
    }
    for (const address of candidates) {
      try {
        const answer = await visit(host, address, ICON_TYPES, ICON_BYTES, false);
        // The site said to go away: nothing more is asked of it.
        if (answer === null) break;
        reached = true;
        const copy = answer.status === 200 ? await keepableIcon(answer.body) : null;
        if (copy !== null) {
          await into.write({ id, method: 'icon', at: now(), key: await into.put(copy) });
          return;
        }
      } catch (error) {
        // Not this one.
        heard(error);
      }
    }
    if (!reached) await into.write({ id, method: 'icon', at: now(), next: now() + DAY });
    else if (PLATFORM_ICON_HOSTS.has(host)) await into.write({ id, method: 'icon', at: now(), next: now() + 7 * DAY });
  }

  /** One at a time, so no site is visited twice at once. */
  function start(): void {
    if (working !== null || store === null || deps.way === null) return;
    working = (async () => {
      for (;;) {
        const host = waiting.values().next().value;
        if (host === undefined) break;
        waiting.delete(host);
        const channel = host.startsWith('c:') ? host.slice(2) : null;
        if (channel !== null ? !channelDue(channel) : !due(host)) continue;
        // The day's fetches are spent: nobody is visited, and nothing is noted, so it is looked for another day.
        const used = (store as PictureStore).asksToday('icon', now());
        // Channel pictures stop at two thirds of the day, so web sites' logos always have their share.
        if (used >= cap || (channel !== null && used >= Math.floor((cap * 2) / 3))) continue;
        await (channel !== null ? lookChannel(channel) : look(host)).catch(() => undefined);
        await sleep(BETWEEN_VISITS_MS);
      }
    })().finally(() => {
      working = null;
      if (waiting.size > 0) start();
    });
  }

  return {
    /** The passes for the hosts a search here is sending out. None while the folder can't be opened. */
    async passes(hosts: readonly string[]): Promise<Record<string, string>> {
      await open();
      return store === null ? {} : Object.fromEntries(hosts.filter((host) => ICON_HOST.test(host)).map((host) => [host, passOf(host)]));
    },
    /**
     * The codes for channel pictures a search here is sending out, by item: only an https address on a platform's picture
     * host, or (PeerTube) on the video's own server.
     */
    async channelRefs(found: readonly { id: string; address: string; itemHost: string }[]): Promise<Record<string, string>> {
      await open();
      const refs: Record<string, string> = {};
      if (store === null) return refs;
      for (const { id, address, itemHost } of found) {
        let url: URL;
        try {
          url = new URL(address);
        } catch {
          continue;
        }
        if (url.protocol !== 'https:' || !(CHANNEL_HOSTS.has(url.hostname) || url.hostname === itemHost)) continue;
        const ref = createHmac('sha256', salt).update(`channel:${url.href}`).digest('hex').slice(0, 32);
        channels.delete(ref);
        channels.set(ref, url.href);
        refs[id] = ref;
      }
      for (const ref of channels.keys()) {
        if (channels.size <= CHANNELS_MOST) break;
        channels.delete(ref);
      }
      return refs;
    },
    /**
     * The copies held for these hosts, by name; the rest join the line. Never waits for a fetch. A web site's needs its pass;
     * `mayVisit` is asked before a site nobody has visited joins the line (one visitor's share of the day).
     */
    async asked(hosts: readonly string[], passes: Readonly<Record<string, string>> = {}, mayVisit: () => boolean = () => true, refs: readonly string[] = [], mayPicture: () => boolean = () => true): Promise<Record<string, string>> {
      await open();
      const held: Record<string, string> = {};
      if (store === null) return held;
      for (const host of hosts) {
        if (!ICON_HOST.test(host)) continue;
        const platform = PLATFORM_ICON_HOSTS.has(host);
        if (!platform && passes[host] !== passOf(host)) continue;
        const key = store.notes.get(bare(host))?.key;
        if (key !== undefined) held[host] = key;
        if (due(host) && !waiting.has(host) && waiting.size < WAITING_MOST && (platform || mayVisit())) waiting.add(host);
      }
      for (const ref of refs) {
        if (!/^[0-9a-f]{32}$/.test(ref)) continue;
        const key = store.notes.get(`c:${ref}`)?.key;
        if (key !== undefined) held[ref] = key;
        if (channelDue(ref) && !waiting.has(`c:${ref}`) && waiting.size < WAITING_MOST && mayPicture()) waiting.add(`c:${ref}`);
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
