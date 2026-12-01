/*
 * MEDIA IN ORDINARY TABS (0.9.5; SPEC-up-next.md step 8; Luke, 2026-11-30: "Build both (Recommended)"), the worker's half.
 *
 * Off for everybody, in each browser, until two presses on this extension's own SITES page turn it on (`tabWatch`); debaser.site can read it
 * and switch it OFF, never on. While it is on, watch.js sits in the top frame of ordinary tabs on the media sites alone (sites.js,
 * MEDIA_ORIGINS) and says how many seconds of a video or sound played there, with the page's address and title. Nothing else of a page:
 * never its words, never what is typed, never cookies, never a private window (the extension never runs in one: `incognito: not_allowed`).
 *
 * Here those seconds are added up per address (one address per video, `mediaAddress`). A line is handed to debaser.site only once it has
 * reached 30 seconds, and only when debaser.site's own page asks: the same hand-over (`out`, one mark) is handed again and again until the
 * page says it took it, and only then forgotten. Kept here 14 days at most, 2000 lines at most; switched off, everything here is forgotten.
 *
 * The leave asked for those sites is kept apart as `unnamed` (sites.js): such a site is never shown inside BROWSER, never given a SIGN-IN
 * COPY, never a REAL PAGE, never on the SITES list. Switched off, that leave is given back, its sign-in copies (there should be none) first.
 */
import { takeCopies } from './signin.js';
import { asideSites, MEDIA_ORIGINS, mediaAddress, mediaSite, siteOf, unnamedSites } from './sites.js';

/** The fewest seconds a line needs before it is handed over (the SPEC: "30 s or more"). */
export const AT_LEAST = 30;
const MOST_LINES = 2000;
const KEEP_MS = 14 * 86_400_000;
/** The most one message may add: watch.js says it every few seconds of play, so anything bigger is not a play. */
const ONE_MOST = 1200;
const DAY_MOST = 86_400;
const EMPTY = { lines: {}, out: null, n: 0 };

/** The switch: true (on), false (off), or 'asking' (the browser's own box is up, or was closed unanswered): only true is on. */
export const tabWatchState = async () => (await chrome.storage.local.get('tabWatch')).tabWatch ?? false;
export const tabWatchOn = async () => (await tabWatchState()) === true;

/**
 * The media origins this browser lets the extension into now, by any leave (added by name, EVERY SITE, or this feature's own), less a site REMOVE
 * set aside (0.9.7: with every site's leave held from install, the leave alone no longer says the reader wants that site).
 */
export async function grantedMedia() {
  const aside = await asideSites();
  const granted = [];
  for (const origin of MEDIA_ORIGINS) {
    if (aside.includes(siteOf(/^https:\/\/(?:\*\.)?([^/]+)\//.exec(origin)?.[1] ?? ''))) continue;
    if (await chrome.permissions.contains({ origins: [origin] }).catch(() => false)) granted.push(origin);
  }
  return granted;
}

async function held() {
  const kept = (await chrome.storage.local.get('tabLines')).tabLines;
  return typeof kept === 'object' && kept !== null && typeof kept.lines === 'object' && kept.lines !== null ? { lines: kept.lines, out: kept.out ?? null, n: Number(kept.n) || 0 } : { ...EMPTY, lines: {} };
}

// One change at a time: two at once would both read the old lines, and the second write would lose the first's seconds.
let turn = Promise.resolve();
function inTurn(work) {
  const next = turn.then(work);
  turn = next.catch(() => undefined);
  return next;
}

/** At most 2000 lines, none older than 14 days; an old hand-over nobody took is let go. */
function trimmed(state, now) {
  const kept = Object.entries(state.lines).filter(([, line]) => now - line.last <= KEEP_MS).sort((a, b) => b[1].last - a[1].last).slice(0, MOST_LINES);
  return { lines: Object.fromEntries(kept), out: state.out !== null && now - state.out.at <= KEEP_MS ? state.out : null, n: state.n };
}

/** The content script's message, checked: an ordinary tab's top frame, on a media site, the switch on. Seconds added; nothing answered. */
export async function watched(message, sender) {
  if (sender.id !== chrome.runtime.id || sender.tab?.id === undefined || sender.tab.incognito === true || sender.frameId !== 0) return;
  if (typeof message.address !== 'string' || typeof sender.url !== 'string') return;
  const address = mediaAddress(message.address);
  const site = mediaSite(message.address);
  // The page that says it is the one it is on, by the browser's own word.
  if (address === null || site === null || mediaSite(sender.url) !== site) return;
  const seconds = Number(message.seconds);
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  if (!(await tabWatchOn())) return;
  // (0.9.7) A page already open when its site was set aside: nothing more noted from it.
  if ((await asideSites()).includes(siteOf(new URL(sender.url).hostname))) return;
  const title = typeof message.title === 'string' ? message.title.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
  const length = Number.isFinite(message.length) && message.length > 0 && message.length < 360_000 ? Math.round(message.length) : null;
  await inTurn(async () => {
    if (!(await tabWatchOn())) return;
    const now = Date.now();
    const state = await held();
    const line = state.lines[address] ?? { title: '', length: null, first: now, last: now, total: 0, pending: 0 };
    const add = Math.min(seconds, ONE_MOST);
    state.lines[address] = {
      title: title || line.title,
      length: length ?? line.length,
      first: Math.min(line.first, now),
      last: now,
      total: Math.min(line.total + add, DAY_MOST * 90),
      pending: Math.min(line.pending + add, DAY_MOST),
    };
    await chrome.storage.local.set({ tabLines: trimmed(state, now) });
  });
}

/**
 * debaser.site's page asks for what is held: the hand-over not yet taken, as it was, or a new one of every line of 30 seconds or more with
 * seconds not yet handed. No lines: no mark, and nothing changes.
 */
export async function handOver() {
  if (!(await tabWatchOn())) return { see: 'tab-watches', lines: [] };
  return inTurn(async () => {
    const now = Date.now();
    const state = trimmed(await held(), now);
    if (state.out === null) {
      const lines = [];
      for (const [address, line] of Object.entries(state.lines)) {
        const seconds = Math.floor(line.pending);
        if (line.total < AT_LEAST || seconds < 1) continue;
        lines.push({ address, title: line.title, seconds, length: line.length, first: line.first, last: line.last });
        line.pending -= seconds;
      }
      if (lines.length === 0) return { see: 'tab-watches', lines: [] };
      state.n += 1;
      state.out = { mark: now.toString(36) + '-' + state.n, at: now, lines };
    }
    await chrome.storage.local.set({ tabLines: state });
    return { see: 'tab-watches', mark: state.out.mark, lines: state.out.lines };
  });
}

/** debaser.site's page kept the hand-over under this mark (or was told history is paused): forgotten here. */
export async function handedOver(mark) {
  if (typeof mark !== 'string') return;
  await inTurn(async () => {
    const state = await held();
    if (state.out?.mark !== mark) return;
    await chrome.storage.local.set({ tabLines: { ...state, out: null } });
  });
}

const WATCH = 'watch';
async function unregisterWatch() {
  const had = await chrome.scripting.getRegisteredContentScripts({ ids: [WATCH] }).catch(() => []);
  if (had.length > 0) await chrome.scripting.unregisterContentScripts({ ids: [WATCH] }).catch(() => undefined);
}

/**
 * The content script, on the media sites the extension may enter, top frame only, while the switch is on; gone otherwise. A box the browser
 * asked and the reader said yes to while no page was waiting for its answer (`asking`, and every origin asked for is now given) turns it on.
 */
export async function settleTabWatch() {
  let state = await tabWatchState();
  if (state === 'asking') {
    const asked = Object.values(await unnamedSites()).filter((each) => each?.for?.includes(WATCH)).flatMap((each) => each.origins ?? []);
    if (asked.length > 0 && (await chrome.permissions.contains({ origins: asked }).catch(() => false))) {
      await chrome.storage.local.set({ tabWatch: true });
      state = true;
    }
  }
  await unregisterWatch();
  if (state !== true) return;
  const matches = await grantedMedia();
  if (matches.length > 0) await chrome.scripting.registerContentScripts([{ id: WATCH, matches, js: ['watch.js'], allFrames: false, runAt: 'document_idle', persistAcrossSessions: false }]);
}

/** On: from the SITES page once the browser's box said yes (or nothing needed asking). */
export async function startTabWatch() {
  await chrome.storage.local.set({ tabWatch: true });
  await settleTabWatch();
}

/**
 * Off, from the SITES page or debaser.site: nothing more is noted, everything held here is forgotten, and the leave asked for these sites
 * alone is given back (a site added by name keeps its own). A site's sign-in copies go before its leave does, while they can still be reached.
 * Leave the browser would not give back stays kept apart, so it never counts as added by name.
 */
export async function stopTabWatch() {
  await inTurn(() => chrome.storage.local.set({ tabWatch: false, tabLines: EMPTY }));
  await unregisterWatch();
  const unnamed = await unnamedSites();
  const giving = Object.entries(unnamed).filter(([, each]) => (each?.for ?? []).includes(WATCH));
  for (const [site, each] of giving) {
    const uses = each.for.filter((use) => use !== WATCH);
    if (uses.length > 0) continue;
    await takeCopies(site).catch(() => undefined);
    await chrome.permissions.remove({ origins: each.origins ?? [] }).catch(() => false);
  }
  const now = await unnamedSites();
  const left = {};
  for (const [site, each] of Object.entries(now)) {
    const uses = (each?.for ?? []).filter((use) => use !== WATCH);
    const stillGiven = await chrome.permissions.contains({ origins: each?.origins ?? [] }).catch(() => false);
    // Given back: forgotten. Still given (another use, or a leave the browser keeps): kept apart.
    if (uses.length > 0 || ((each?.origins ?? []).length > 0 && stillGiven)) left[site] = { ...each, for: uses };
  }
  await chrome.storage.local.set({ unnamed: left });
}

/** The box was refused: the sites marked for it, and never given, are no longer marked; the switch stays off. */
export async function refusedTabWatch() {
  const unnamed = await unnamedSites();
  const left = {};
  for (const [site, each] of Object.entries(unnamed)) {
    const uses = (each?.for ?? []).filter((use) => use !== WATCH);
    const given = (each?.origins ?? []).length > 0 && (await chrome.permissions.contains({ origins: each.origins }).catch(() => false));
    if (uses.length > 0 || given) left[site] = { ...each, for: given && uses.length === 0 ? each.for : uses };
  }
  await chrome.storage.local.set({ unnamed: left, tabWatch: false });
}
