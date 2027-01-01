import { discAddress } from '../disc/address';
import { AUTOMATIC_OPENS, type LayoutChoice, type PhoneDoor } from './layout-choice';
import { PHONE_ROOT } from './paths';
import { phoneWindowAddress } from './window-words';

/**
 * Who the root `proxy.ts` sends to the phone layout, and where (SPEC-android-app.md, step 3; Luke, 2026-11-30: "Every
 * phone visitor now"). Pure, so `Temp/check-phone-parity.cjs` holds it without a server.
 *
 * Only a desktop address whose phone screen is BUILT is forwarded (the coordinator, 2026-12-01): every other desktop
 * address opened on a phone (a shared link to the board, a lore page, `/forum?music=1`) is the desktop page exactly as
 * before, until its phone screen lands and its step adds it here. `/forum` goes on since step 8a only as the plain board
 * (a tag, a sort): everything that opens over it (`/forum?music=1`, `?search=1`, `?arcade=1`...) stays the desktop page.
 */
/**
 * The one forwarded address with a part that varies: a profile, `/profile/<id>` (step 9a). Written as proxy.ts's matcher
 * writes it, so the matcher still lists exactly these keys; `phoneForward` puts the id in place of `:userId`.
 */
export const PROFILE_PATTERN = '/profile/:userId';
/** A document (step 10b): `/docs/<id>`. */
export const DOC_PATTERN = '/docs/:id';
/** A lore page (step 10b): `/lore/<slug>`. */
export const LORE_PATTERN = '/lore/:slug';
/** A book in the reader (step 10d): `/read/<ref>`. */
export const READ_PATTERN = '/read/:ref';
/** A chapter of the comic (step 10d): `/comic/<chapter>`, a number (PART_SHAPES), so `/comic/studio` is never one. */
export const COMIC_CHAPTER_PATTERN = '/comic/:chapter';
/** A chapter opened at a page (step 10d): `/comic/<chapter>/<page>`, both numbers. */
export const COMIC_PAGE_PATTERN = '/comic/:chapter/:page';
/** A book's page (step 10d2): `/media/book/<ref>`, where the reader's back key and its shelf's BOOK PAGE go. */
export const BOOK_PATTERN = '/media/book/:ref';
/**
 * Every forwarded address with varying parts: each `:<name>` is one part exactly, the rest written as it is, nothing
 * deeper. A part named in PART_SHAPES must have that shape.
 */
export const PHONE_PATTERNS: readonly string[] = [PROFILE_PATTERN, DOC_PATTERN, LORE_PATTERN, READ_PATTERN, COMIC_CHAPTER_PATTERN, COMIC_PAGE_PATTERN, BOOK_PATTERN];

/** Parts that take only one shape: the comic's chapter and page are whole numbers, as its desktop pages read them. */
const PART_SHAPES: Readonly<Record<string, RegExp>> = {
  ':chapter': /^\d{1,4}$/,
  ':page': /^\d{1,4}$/,
};

export const PHONE_FORWARDS: Readonly<Record<string, string>> = {
  // The site's front door. On the desktop `/` hands over to the board; on a phone HOME is the front page.
  '/': PHONE_ROOT,
  // The account page (and where Google sends a sign-in back to): /m/account is built.
  '/account': `${PHONE_ROOT}/account`,
  // MEDIA (step 4): /m/media is built. Only a plain address or a search is forwarded (PHONE_QUERY below).
  '/media': `${PHONE_ROOT}/media`,
  // STREAM (step 6): /m/stream is built, its ROOMS tab only. A plain address or `?tab=live` is forwarded (PHONE_QUERY below).
  '/stream': `${PHONE_ROOT}/stream`,
  // FORUM (step 8a): /m/forum is built, its FEED. Only a plain board, a tag pick or a sort is forwarded (PHONE_QUERY below);
  // GALLERY, STREAMS, ACTIVITY and every window that opens over the board (`?music=1`, `?search=1`, `?arcade=1`...) stay on
  // the desktop board. A shared `/forum#thread-x` keeps its `#` across the 307 and /m/forum opens that post.
  '/forum': `${PHONE_ROOT}/forum`,
  // COMMS (step 8c): /m/comms is built, the desktop's own console in its narrow mode. Only the plain address is forwarded
  // (PHONE_QUERY below): COMMS reads no words, so any word is somebody else's (a window's) and stays on the desktop page.
  '/comms': `${PHONE_ROOT}/comms`,
  // USERS (step 9a): /m/users is built, the desktop's own directory. Only the plain address (PHONE_QUERY below).
  '/users': `${PHONE_ROOT}/users`,
  // A profile (step 9a): /profile/<id> goes to /m/profile/<id>, the id exactly as written (PROFILE_PATTERN below). Only
  // the plain address: a word on it opens a window over the page (`?letter=` is the letter's own screen, phone-href.ts).
  // A shared `#comments` keeps its `#` across the 307.
  [PROFILE_PATTERN]: `${PHONE_ROOT}/profile/:userId`,
  // RECOMMENDATIONS (step 10a): /m/recommendations is built, the desktop page's own body. A plain address or `?open=<id>`
  // (a notification's link to one recommendation) is forwarded (PHONE_QUERY below).
  '/recommendations': `${PHONE_ROOT}/recommendations`,
  // PROJECTS and its shelves (step 10a): each is the desktop page's own body. Only the plain addresses (they read no words).
  '/projects': `${PHONE_ROOT}/projects`,
  '/projects/debaser': `${PHONE_ROOT}/projects/debaser`,
  '/concepts': `${PHONE_ROOT}/concepts`,
  '/notes': `${PHONE_ROOT}/notes`,
  '/links': `${PHONE_ROOT}/links`,
  // DOCS and the lore shelf (step 10b): the desktop's own file browser, documents and lore pages, live editor and all.
  // DOCS keeps its folder word (PHONE_QUERY below); a document, the lore shelf and a lore page read no words.
  '/docs': `${PHONE_ROOT}/docs`,
  [DOC_PATTERN]: `${PHONE_ROOT}/docs/:id`,
  '/lore': `${PHONE_ROOT}/lore`,
  [LORE_PATTERN]: `${PHONE_ROOT}/lore/:slug`,
  // DISCOVER (step 10b2): the desktop's own map of words. Its whole state is its recipe's words (PHONE_QUERY below).
  '/discover': `${PHONE_ROOT}/discover`,
  // FILES (step 10c): the desktop's own catalogue. Its place is three words (PHONE_QUERY below).
  '/files': `${PHONE_ROOT}/files`,
  // READ (step 10d): the desktop's own reader, your shelf and your own files at /read, a book at /read/<ref>.
  '/read': `${PHONE_ROOT}/read`,
  [READ_PATTERN]: `${PHONE_ROOT}/read/:ref`,
  // COMIC (step 10d): the contents, a chapter, a chapter at a page. The studio (`/comic/studio`) stays on the desktop.
  '/comic': `${PHONE_ROOT}/comic`,
  [COMIC_CHAPTER_PATTERN]: `${PHONE_ROOT}/comic/:chapter`,
  [COMIC_PAGE_PATTERN]: `${PHONE_ROOT}/comic/:chapter/:page`,
  // A book's page (step 10d2): the desktop's own BookPage, under MEDIA as on the desktop.
  [BOOK_PATTERN]: `${PHONE_ROOT}/media/book/:ref`,
  // LEAGUEBOT (step 11c): the desktop page's own LeagueBot. The player looked at is two words (PHONE_QUERY below).
  '/leaguebot': `${PHONE_ROOT}/leaguebot`,
};

/**
 * The query words a forwarded address may carry, per address (the coordinator, 2026-12-01: "Forward only when the phone
 * screen honours every word present; any other /media?... address stays on the desktop page. A shared link must never land
 * on a phone screen that silently drops what it pointed at."). An address not listed here takes any query.
 *
 * /media: the search's own words (`searchAddress` / `boxFromAddress` in app/lib/web/web-filters.ts), which the phone's
 * MEDIA reads exactly as the desktop does. Every other word desktop /media understands opens something the phone does
 * not draw yet, so it stays on the desktop: `art` (STREAM ART), `list` (RECOMMENDED /
 * DISCOVER), and the windows any desktop page opens from its address (`watch`, `join`, `room`, `new`, `prelive`, `media`,
 * `music`, `mine`, `archive`, `vanity`, `queues`, `playlists`, `radio`, `third`, `desk`, `deskAuto`, `storage`, `arcade`,
 * `invite`, `challenge`, `game`, `floor`, `history`, `letter`, `search`, `reports`). `home=youtube` (YOUR YOUTUBE's own view)
 * goes on since step 4b, which draws it; any other `home` stays (PHONE_VALUES). The full table is in docs/phone.md.
 */
export const PHONE_QUERY: Readonly<Record<string, ReadonlySet<string>>> = {
  '/media': new Set(['q', 'in', 'type', 'from', 'vibe', 'lang', 'live', 'sort', 'dir', 'home']),
  // /stream (step 6): only its tab word. CANVASES and ABOUT, and every window word (`join`, `watch`, `room`...), stay on the desktop.
  '/stream': new Set(['tab']),
  // /forum (step 8a): the board's place (`view`, `tags`, `match`: board-address.ts) and its sort (`sort`, `t`: board-sort.ts).
  '/forum': new Set(['view', 'tags', 'match', 'sort', 't']),
  // /comms (step 8c): no words at all.
  '/comms': new Set(),
  // /users and a profile (step 9a): no words at all (a word on either opens a window over the page).
  '/users': new Set(),
  [PROFILE_PATTERN]: new Set(),
  // RECOMMENDATIONS (step 10a): `open` only (RecommendationsPage reads it, as on the desktop).
  '/recommendations': new Set(['open']),
  // PROJECTS and its shelves (step 10a): no words.
  '/projects': new Set(),
  '/projects/debaser': new Set(),
  '/concepts': new Set(),
  '/notes': new Set(),
  '/links': new Set(),
  // DOCS (step 10b): `folder` only (DocsBrowser reads it, as on the desktop). A document, the lore shelf and a lore page: none.
  '/docs': new Set(['folder']),
  [DOC_PATTERN]: new Set(),
  '/lore': new Set(),
  [LORE_PATTERN]: new Set(),
  // DISCOVER (step 10b2): the recipe's words, all of them (parseRecipe and recipeQuery in app/lib/tag-station/recipe.ts),
  // which the phone's DISCOVER reads exactly as the desktop does. A window's word (`?music=1`...) stays on the desktop.
  '/discover': new Set(['item', 'link', 'era', 'kind', 'facet', 'site', 'tag', 'must', 'any', 'not', 'strict', 'niche', 'near', 'src', 'from', 'to', 'sort', 'view']),
  // FILES (step 10c): `kind`, `cat` and `tag` (MediaCatalogue reads them, as on the desktop). A window's word stays desktop.
  '/files': new Set(['kind', 'cat', 'tag']),
  // READ (step 10d): /read takes `file` (your own file's fingerprint) and `for` (a book page's READ YOUR OWN COPY); a book
  // takes `at` (a spot) and `h` (a highlight). ReaderPage reads them, as on the desktop.
  '/read': new Set(['file', 'for']),
  [READ_PATTERN]: new Set(['at', 'h']),
  // COMIC (step 10d): `panel` only (ComicHome finds its page; ComicChapter scrolls to it).
  '/comic': new Set(['panel']),
  [COMIC_CHAPTER_PATTERN]: new Set(['panel']),
  [COMIC_PAGE_PATTERN]: new Set(['panel']),
  // A book's page (step 10d2): `at` (an old highlight link, sent on to the reader) and `show` (BookEditions' filter).
  [BOOK_PATTERN]: new Set(['at', 'show']),
  // LEAGUEBOT (step 11c): `id` and `server` (LeagueBot reads and writes them, as on the desktop). A window's word stays desktop.
  '/leaguebot': new Set(['id', 'server']),
};

/**
 * Words the phone honours with only some values: `home=youtube` is YOUR YOUTUBE's view (step 4b); `tab=live` is STREAM's
 * ROOMS tab (step 6, its key in CytubePage.tsx's TABS); nothing else is.
 */
const PHONE_VALUES: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  '/media': { home: ['youtube'] },
  '/stream': { tab: ['live'] },
  // The board's four tabs and all six sorts are on the phone's board (step 14b; board-address.ts BOARD_VIEWS, board-sort.ts BOARD_SORTS).
  '/forum': { view: ['feed', 'gallery', 'streams', 'activity'], sort: ['hot', 'new', 'top', 'replies', 'title', 'tags'], t: ['hour', 'day', 'week', 'month', 'year', 'all'], match: ['any', 'all'] },
};

/**
 * Word values the phone does not draw yet, though their word is listed above: `in=kino` (KINO's titles and their WATCH
 * choices are the desktop's until their phone card lands, step 4b and after).
 */
const DESKTOP_VALUES: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  '/media': { in: ['kino'] },
};

/**
 * `?layout=desktop` on any address: the phone's own way to open a desktop page that is forwarded (a DESKTOP key on a phone
 * screen), without saving a choice. Desktop pages never read it.
 */
export const STAY_ON_DESKTOP = { key: 'layout', value: 'desktop' } as const;

/** Whether the phone screen honours every word of this query (see PHONE_QUERY). */
export function queryFitsPhone(pathname: string, search: string): boolean {
  const query = new URLSearchParams(search);
  if (query.get(STAY_ON_DESKTOP.key) === STAY_ON_DESKTOP.value) return false;
  const allowed = Object.prototype.hasOwnProperty.call(PHONE_QUERY, pathname) ? PHONE_QUERY[pathname] : undefined;
  if (allowed === undefined) return true;
  const refused = Object.prototype.hasOwnProperty.call(DESKTOP_VALUES, pathname) ? DESKTOP_VALUES[pathname] : {};
  const only = Object.prototype.hasOwnProperty.call(PHONE_VALUES, pathname) ? PHONE_VALUES[pathname] : {};
  for (const [key, value] of query) {
    if (!allowed.has(key)) return false;
    const values = Object.prototype.hasOwnProperty.call(refused, key) ? refused[key] : [];
    if (values.includes(value.trim().toLowerCase())) return false;
    if (Object.prototype.hasOwnProperty.call(only, key) && !only[key].includes(value.trim().toLowerCase())) return false;
  }
  return true;
}

/**
 * A desktop address opened for this one visit (`/account?layout=desktop`): the proxy leaves it alone and nothing is
 * saved, so the next front door follows the reader's choice again. For a key on a phone screen that sends one errand to a
 * desktop page (PROFILE AND SECURITY, a sign-in that did not finish).
 */
export function desktopOnce(address: string): string {
  const at = address.indexOf('?');
  const words = new URLSearchParams(at < 0 ? '' : address.slice(at + 1));
  words.set(STAY_ON_DESKTOP.key, STAY_ON_DESKTOP.value);
  return `${at < 0 ? address : address.slice(0, at)}?${words.toString()}`;
}

/**
 * Whether the browser reports a phone (R1201-18; the coordinator, 2026-12-01: "on what the browser sends ... never on
 * screen width alone, or a narrow desktop window flips"). The `Sec-CH-UA-Mobile` hint first, when the browser sends it
 * (Chrome, Edge, Samsung Internet: `?1` a phone, `?0` not; ticking "Desktop site" turns it to `?0`), else the user agent
 * (Firefox and Safari change their user agent for "Desktop site" / "Request Desktop Website").
 */
export function browserSaysPhone(hint: string | null | undefined, userAgentSaysPhone: boolean): boolean {
  const said = hint?.trim();
  if (said === '?1') return true;
  if (said === '?0') return false;
  return userAgentSaysPhone;
}

export type ForwardAsk = {
  pathname: string;
  /** The query, with its `?`, or ''. Kept on the forward. */
  search: string;
  /** The saved choice (the `debaser-layout` cookie): AUTO when there is none. */
  choice: LayoutChoice;
  /** `browserSaysPhone`: the browser reports a phone. Tablets, computers and "Desktop site" do not. */
  mobile: boolean;
  /** Next's `userAgent(request).isBot`: a search engine's crawler keeps the desktop pages. */
  bot: boolean;
  /**
   * The hint OR the user agent says phone (`deviceOf`). Only `desktopForward` reads it: a computer is moved off /m only
   * when nothing says phone, so a phone whose hint and user agent disagree (a forward Chrome re-asks with `?0`, an app's
   * web view) is never sent away. Left out, `mobile` stands in.
   */
  phoneSign?: boolean;
};

/**
 * The phone address to send this request to, or null to leave it alone. `/account` is forwarded like the rest since
 * R1201-18 (Luke's "make the phone view on mobile devices default" replaced the wait for his own phone try): Google's
 * sign-in comes back to `/account#access_token=...`, the browser keeps the `#` part across the forward, and the site's
 * one AuthProvider reads it on /m/account as on /account. A return that does not finish says so there, with the desktop
 * page one press away (PhoneAccount.tsx).
 */
export function phoneForward({ pathname, search, choice, mobile, bot }: ForwardAsk): string | null {
  // A saved choice wins: DESKTOP stays desktop on a phone, PHONE goes on even from a computer or with "Desktop site". A
  // crawler, a link preview's fetcher included (WhatsApp's, Discord's, Slack's, Telegram's, Facebook's), keeps the desktop
  // page with its title and picture.
  if (choice === 'desktop') return null;
  if (choice === 'auto' && (!mobile || bot)) return null;
  if (new URLSearchParams(search).get(STAY_ON_DESKTOP.key) === STAY_ON_DESKTOP.value) return null;
  // A window opened from the address (a shared invitation, a letter, a room...): its own phone screen, carrying only the
  // window's own values (window-words.ts). Before the page's own rule, as the window, not the page under it, is the point.
  const opened = phoneWindowAddress(pathname, search);
  if (opened !== null) return opened;
  const found = forwardOf(pathname);
  if (found === null) return null;
  const { rule, target } = found;
  // A word the phone screen would drop keeps the desktop page, whoever asks (a shared link opens what it pointed at).
  if (!queryFitsPhone(rule, search)) return null;
  return `${target}${search}`;
}

/**
 * Where the site sends a request from a phone, or null to leave it: what `proxy.ts` and the LAYOUT switch ask. PHONE VIEW
 * goes where `phoneForward` says, to the older layout at /m. AUTOMATIC goes to that same screen on THE DISC
 * (`/m/disc/thread/x` for `/m/thread/x`: the same parts, the same words), or to /m where the record has no such screen.
 *
 * An address already under /m is a link too (a ping's, the asleep page's, one shared from a phone, a saved bookmark, the
 * Android app's start), so on AUTOMATIC it goes to the record as well. Nothing is ever sent on twice: an address on the
 * record is never forwarded, and every forward to the record is straight there. `opens` is AUTOMATIC_OPENS, the way back.
 */
export function layoutForward(ask: ForwardAsk, opens: PhoneDoor = AUTOMATIC_OPENS): string | null {
  const older = phoneForward(ask);
  if (ask.choice !== 'auto' || opens !== 'disc') return older;
  if (older !== null) return discAddress(older) ?? older;
  if (!ask.mobile || ask.bot) return null;
  if (new URLSearchParams(ask.search).get(STAY_ON_DESKTOP.key) === STAY_ON_DESKTOP.value) return null;
  return discAddress(`${ask.pathname}${ask.search}`);
}

/**
 * Which forward an address takes: its rule (the PHONE_FORWARDS key, which PHONE_QUERY is read by) and where it goes, or
 * null. An exact address first; then one of PHONE_PATTERNS, part for part and nothing deeper, each varying part carried
 * over as written (already encoded in the address; an empty one, a `.`/`..` part, one starting with `:` or one of the wrong
 * shape is not one).
 */
function forwardOf(pathname: string): { rule: string; target: string } | null {
  if (!PHONE_PATTERNS.includes(pathname) && Object.prototype.hasOwnProperty.call(PHONE_FORWARDS, pathname)) {
    return { rule: pathname, target: PHONE_FORWARDS[pathname] };
  }
  for (const pattern of PHONE_PATTERNS) {
    const parts = partsOf(pattern, pathname);
    if (parts !== null) return { rule: pattern, target: filled(PHONE_FORWARDS[pattern], parts) };
  }
  return null;
}

/**
 * The desktop address a phone address is the forward of, the way back (R1205-04: the top line's DESKTOP key opens the
 * same book, profile or document, not only its area): its rule (the PHONE_FORWARDS key) and the desktop path with each
 * varying part carried back as written, or null when no forward lands there. HOME (`/m`) is not one: its desktop page is
 * the board (`desktopAddressFor`).
 */
export function desktopRuleFor(phonePath: string): { rule: string; address: string } | null {
  for (const [rule, target] of Object.entries(PHONE_FORWARDS)) {
    if (rule === '/' || PHONE_PATTERNS.includes(rule)) continue;
    if (target === phonePath) return { rule, address: rule };
  }
  for (const pattern of PHONE_PATTERNS) {
    const parts = partsOf(PHONE_FORWARDS[pattern], phonePath);
    if (parts !== null) return { rule: pattern, address: filled(pattern, parts) };
  }
  return null;
}

/** Each varying part of `pathname` by its `:<name>`, when it fits `pattern` part for part (see forwardOf), else null. */
function partsOf(pattern: string, pathname: string): Map<string, string> | null {
  const wanted = pattern.split('/');
  const asked = pathname.split('/');
  if (wanted.length !== asked.length) return null;
  const parts = new Map<string, string>();
  const fits = wanted.every((piece, at) => {
    const part = asked[at];
    if (!piece.startsWith(':')) return piece === part;
    if (part === '' || part === '.' || part === '..' || part.startsWith(':')) return false;
    const shape = Object.prototype.hasOwnProperty.call(PART_SHAPES, piece) ? PART_SHAPES[piece] : undefined;
    if (shape !== undefined && !shape.test(part)) return false;
    parts.set(piece, part);
    return true;
  });
  return fits ? parts : null;
}

/** A pattern with its parts put in (each as written, never read as a replacement pattern). */
function filled(pattern: string, parts: ReadonlyMap<string, string>): string {
  return pattern.split('/').map((piece) => parts.get(piece) ?? piece).join('/');
}
