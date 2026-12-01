/*
 * READ WATCH LATER AND HISTORY (0.9.6; SPEC-up-next.md step 9; Luke, 2026-11-30: "Build both (Recommended)"). Only when debaser.site's
 * YOUR YOUTUBE key is pressed, this reads two of youtube.com's own pages in this browser, as the reader is signed in there: Watch Later
 * (/playlist?list=WL) and watch history (/feed/history), and hands debaser.site's page each video's id, title, channel and length. Nothing
 * is kept here, and nothing goes to debaser.site's server (the page keeps them in this browser for a week).
 *
 * The leave to read youtube.com is asked for on the extension's own SITES page, by its own press, and kept apart as `unnamed` (sites.js):
 * youtube.com is not added to the list by it, never shown inside BROWSER and never given a sign-in copy by it. STOP READING YOUTUBE.COM
 * gives it back. When a page can't be read, it says so and never guesses: no list is taken as empty unless youtube.com said it is.
 */
import { takeCopies } from './signin.js';
import { unnamedSites } from './sites.js';

export const READ = 'read';
const SITE = 'youtube.com';
export const YOUTUBE_ORIGINS = ['https://www.youtube.com/*'];
const PAGES = { watchLater: 'https://www.youtube.com/playlist?list=WL', history: 'https://www.youtube.com/feed/history' };
/** At most this many of each list; the first page youtube.com sends is all that is read (about 100 and about 30-50). */
const MOST = 200;
/** A page bigger than this is not read. */
const MOST_BYTES = 8_000_000;
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** May the extension read youtube.com? */
export const mayReadYouTube = () => chrome.permissions.contains({ origins: YOUTUBE_ORIGINS }).catch(() => false);

/** The SITES page's YES: youtube.com marked as kept apart for reading, before the browser's box (which must be asked in the same press). */
export async function markYouTube() {
  const unnamed = await unnamedSites();
  const each = unnamed[SITE] ?? {};
  const origins = [...new Set([...(each.origins ?? []), ...YOUTUBE_ORIGINS])];
  const uses = [...new Set([...(each.for ?? []), READ])];
  return { ...unnamed, [SITE]: { ...each, for: uses, origins } };
}

/**
 * STOP READING YOUTUBE.COM, or the box refused: youtube.com no longer marked for reading; its leave is given back when nothing else
 * (MEDIA IN ORDINARY TABS) uses it, its sign-in copies first. A site added by name keeps its own leave: it is not in `unnamed`.
 */
export async function stopReadingYouTube() {
  const unnamed = await unnamedSites();
  const each = unnamed[SITE];
  if (!each || !(each.for ?? []).includes(READ)) return;
  const uses = each.for.filter((use) => use !== READ);
  if (uses.length === 0) {
    await takeCopies(SITE).catch(() => undefined);
    await chrome.permissions.remove({ origins: each.origins ?? [] }).catch(() => false);
  }
  const now = await unnamedSites();
  const left = { ...now };
  const still = now[SITE];
  if (still) {
    const stillUses = (still.for ?? []).filter((use) => use !== READ);
    const stillGiven = (still.origins ?? []).length > 0 && (await chrome.permissions.contains({ origins: still.origins }).catch(() => false));
    if (stillUses.length > 0 || stillGiven) left[SITE] = { ...still, for: stillUses };
    else delete left[SITE];
  }
  await chrome.storage.local.set({ unnamed: left });
}

/* --- reading a page ---------------------------------------------------------------------------------------- */

const record = (value) => (typeof value === 'object' && value !== null && !Array.isArray(value) ? value : null);
const words = (value) => {
  const here = record(value);
  if (typeof value === 'string') return value;
  if (!here) return '';
  if (typeof here.simpleText === 'string') return here.simpleText;
  if (typeof here.content === 'string') return here.content;
  if (Array.isArray(here.runs)) return here.runs.map((run) => (typeof run?.text === 'string' ? run.text : '')).join('');
  return '';
};
const clean = (value, most) => words(value).replace(/\s+/g, ' ').trim().slice(0, most);
/** "1:02:03", "4:05" -> seconds; anything else null. */
function secondsOf(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return Math.round(value);
  const text = typeof value === 'string' ? value : words(value);
  if (/^\d+$/.test(text)) return Number(text) > 0 ? Number(text) : null;
  const parts = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(text.trim());
  return parts ? Number(parts[1] ?? 0) * 3600 + Number(parts[2]) * 60 + Number(parts[3]) : null;
}

/** The JSON object that starts at `from` in `html` (a `{`), by counting braces outside strings; null when it doesn't close. */
function objectAt(html, from) {
  if (html[from] !== '{') return null;
  let depth = 0;
  let inString = false;
  for (let at = from; at < html.length; at += 1) {
    const c = html[at];
    if (inString) {
      if (c === '\\') at += 1;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '{') depth += 1;
    else if (c === '}' && --depth === 0) {
      try {
        return JSON.parse(html.slice(from, at + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** youtube.com's page data (`ytInitialData`), or null. */
export function initialData(html) {
  const marks = [/var ytInitialData\s*=\s*/g, /window\["ytInitialData"\]\s*=\s*/g, /ytInitialData\s*=\s*/g];
  for (const mark of marks) {
    const found = mark.exec(html);
    if (found) {
      const data = objectAt(html, found.index + found[0].length);
      if (data) return data;
    }
  }
  return null;
}

/** Whether youtube.com says someone is signed in (`ytcfg`'s LOGGED_IN): true, false, or null when it doesn't say. */
export function signedIn(html) {
  const said = /"LOGGED_IN"\s*:\s*(true|false)/.exec(html);
  return said ? said[1] === 'true' : null;
}

/** The account's name, as youtube.com's page shows it, when it does; else ''. */
function accountName(html, data) {
  let name = '';
  const walk = (value, depth) => {
    if (name !== '' || depth > 30) return;
    if (Array.isArray(value)) return void value.forEach((child) => walk(child, depth + 1));
    const here = record(value);
    if (!here) return;
    const header = record(here.activeAccountHeaderRenderer);
    if (header) {
      name = clean(header.accountName, 100);
      return;
    }
    for (const child of Object.values(here)) walk(child, depth + 1);
  };
  walk(data, 0);
  if (name === '') {
    const said = /"accountName"\s*:\s*\{\s*"simpleText"\s*:\s*"((?:[^"\\]|\\.){1,200})"/.exec(html);
    if (said) {
      try {
        name = JSON.parse('"' + said[1] + '"').replace(/\s+/g, ' ').trim().slice(0, 100);
      } catch {
        name = '';
      }
    }
  }
  return name;
}

/**
 * The videos on one of those pages, in order: `{ videos, seen }`, where `seen` counts every video-shaped thing found, so a page whose
 * shape changed (nothing found) is told apart from an empty list (youtube.com says so in its own words). Read: the older renderers
 * (`playlistVideoRenderer`, `videoRenderer`) and the newer `lockupViewModel`; Shorts in history (`shortsLockupViewModel`, `reelItemRenderer`).
 * The side column's suggestions and "more" items are never followed.
 */
export function videosIn(data) {
  const videos = [];
  const ids = new Set();
  let seen = 0;
  let empty = false;
  const add = (id, title, channel, seconds) => {
    seen += 1;
    if (videos.length >= MOST || typeof id !== 'string' || !VIDEO_ID.test(id) || ids.has(id)) return;
    const name = clean(title, 200);
    if (name === '') return;
    ids.add(id);
    videos.push({ id, title: name, channel: clean(channel, 100), seconds: secondsOf(seconds) });
  };
  const overlaySeconds = (renderer) => {
    for (const overlay of Array.isArray(renderer.thumbnailOverlays) ? renderer.thumbnailOverlays : []) {
      const time = record(record(overlay)?.thumbnailOverlayTimeStatusRenderer);
      if (time) return words(time.text);
    }
    return null;
  };
  const badgeSeconds = (value, depth = 0) => {
    if (depth > 12) return null;
    if (Array.isArray(value)) return value.reduce((found, child) => found ?? badgeSeconds(child, depth + 1), null);
    const here = record(value);
    if (!here) return null;
    const badge = record(here.thumbnailBadgeViewModel);
    if (badge && typeof badge.text === 'string' && secondsOf(badge.text) !== null) return badge.text;
    return Object.values(here).reduce((found, child) => found ?? badgeSeconds(child, depth + 1), null);
  };
  const lockupChannel = (metadata) => {
    const rows = record(record(metadata?.metadata)?.contentMetadataViewModel)?.metadataRows;
    const first = Array.isArray(rows) ? record(rows[0]) : null;
    const parts = Array.isArray(first?.metadataParts) ? first.metadataParts : [];
    return parts.length > 0 ? words(record(parts[0])?.text) : '';
  };
  const walk = (value, depth) => {
    if (depth > 60) return;
    if (Array.isArray(value)) return void value.forEach((child) => walk(child, depth + 1));
    const here = record(value);
    if (!here) return;
    if (here.secondaryResults !== undefined || here.continuationItemRenderer !== undefined || here.continuationItemViewModel !== undefined) return;
    const renderer = record(here.playlistVideoRenderer) ?? record(here.videoRenderer);
    if (renderer) return void add(renderer.videoId, renderer.title, renderer.shortBylineText ?? renderer.ownerText ?? renderer.longBylineText, renderer.lengthSeconds ?? (words(renderer.lengthText) || overlaySeconds(renderer)));
    const lockup = record(here.lockupViewModel);
    if (lockup) {
      if (lockup.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
        const metadata = record(record(lockup.metadata)?.lockupMetadataViewModel);
        add(lockup.contentId, metadata?.title, lockupChannel(metadata), badgeSeconds(lockup.contentImage));
      }
      return;
    }
    const short = record(here.shortsLockupViewModel);
    if (short) {
      const id = record(record(short.onTap)?.innertubeCommand)?.reelWatchEndpoint?.videoId;
      return void add(id, record(short.overlayMetadata)?.primaryText, '', null);
    }
    const reel = record(here.reelItemRenderer);
    if (reel) return void add(reel.videoId, reel.headline, '', null);
    // youtube.com's own words for an empty list: the playlist's "no videos" and the history's "nothing here".
    if (record(here.messageRenderer) || record(here.backgroundPromoRenderer) || record(here.emptyStateViewModel)) empty = true;
    for (const child of Object.values(here)) walk(child, depth + 1);
  };
  walk(record(data)?.contents, 0);
  return { videos, seen, empty };
}

/** One page, read as the reader is signed in on youtube.com: its videos, or why not. */
async function readPage(address) {
  let answer;
  try {
    answer = await fetch(address, { credentials: 'include', redirect: 'manual', cache: 'no-store', headers: { Accept: 'text/html' } });
  } catch {
    return { why: 'unread' };
  }
  // Sent elsewhere (its sign-in page, or its consent page for a reader never signed in): followed, that would be a site the extension may
  // not reach, so it is not followed; youtube.com shows the lists to a signed-in reader without sending them anywhere (measured on the
  // pretend youtube.com only).
  if (answer.type === 'opaqueredirect') return { why: 'signed-out' };
  const landed = (() => {
    try {
      return new URL(answer.url).hostname;
    } catch {
      return '';
    }
  })();
  if (landed === 'accounts.google.com') return { why: 'signed-out' };
  if (!answer.ok || landed !== 'www.youtube.com') return { why: 'unread' };
  const html = await answer.text().catch(() => '');
  if (html.length === 0 || html.length > MOST_BYTES) return { why: 'unread' };
  const who = signedIn(html);
  if (who === false) return { why: 'signed-out' };
  const data = initialData(html);
  if (who === null || data === null) return { why: 'unread' };
  const { videos, seen, empty } = videosIn(data);
  // An empty list only when youtube.com says so in its own words and nothing video-shaped is there: items it can't read are never one.
  if (videos.length === 0 && (seen > 0 || !empty)) return { why: 'unread' };
  return { videos, account: accountName(html, data) };
}

/**
 * The answer to debaser.site's `{see:'youtube-lists'}`: both lists, or why there are none. Without leave, the SITES page opens at its
 * YouTube row (the browser asks only after a press there).
 */
export async function readYouTubeLists() {
  // Its own press only: leave kept apart for something else (MEDIA IN ORDINARY TABS' *.youtube.com) never reads the lists.
  const apart = (await unnamedSites())[SITE];
  if (!(await mayReadYouTube()) || (apart !== undefined && !(apart.for ?? []).includes(READ))) {
    await chrome.tabs.create({ url: chrome.runtime.getURL('machine.html#youtube') }).catch(() => undefined);
    return { see: 'youtube-lists', ok: false, why: 'leave' };
  }
  const [watchLater, history] = await Promise.all([readPage(PAGES.watchLater), readPage(PAGES.history)]);
  for (const why of ['signed-out', 'unread']) if (watchLater.why === why || history.why === why) return { see: 'youtube-lists', ok: false, why };
  const account = watchLater.account || history.account;
  return { see: 'youtube-lists', ok: true, watchLater: watchLater.videos, history: history.videos, ...(account ? { account } : {}) };
}
