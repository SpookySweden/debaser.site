/*
 * YOUR BROWSER'S OWN HISTORY (0.9.10; SPEC-bring-your-history.md step 3).
 *
 * Off for everybody, in each browser, until two presses on this extension's own SITES page turn it on, with the plain words between them, and the
 * browser's own box has said yes to its `history` leave. debaser.site can read the switch and switch it OFF, never on. Until then nothing is read.
 *
 * While it is on, debaser.site's own page, open and signed in, asks; the pages visited since the last time are read then and there and handed to it:
 * each visit's address, title and time. Nothing else: no page is opened, no words of one are read, no cookie, nothing typed but what a site puts in its
 * own address, and there the parts that carry keys, sign-in codes, mail addresses and the like are cut (`historyAddress`), as a mail address in a title is. Never a sign-in, bank or
 * payment page (`neverFramed`), never an address on this computer or the home network, never debaser.site itself. A private window has no history, and
 * the extension never runs in one.
 *
 * NOTHING OF THE HISTORY IS STORED HERE: only how far it has been read (`at`), and which account it goes to. The first account that takes a
 * hand-over after the switch goes on is the only one that gets any: somebody else signing in to debaser.site in this browser gets nothing.
 *
 * STOP gives the browser's leave back and forgets where it was. DELETE does that too, and asks debaser.site to delete what this browser brought:
 * the deletion is done by the page, as the account it went to, the next time it is open there, and this page says so until it is done.
 */
import { neverFramed, SITE } from './sites.js';

/** How far back the first reading goes: what a browser keeps. */
const BACK_MS = 90 * 86_400_000;
/** The stretch read at once. A busy week is a few thousand visits. */
const STRETCH_MS = 2 * 86_400_000;
/** Lines in one hand-over (debaser.site takes 500 in one go). */
const MOST_LINES = 400;
/** The stretches looked through for one answer, so that a long quiet time doesn't need fifty asks. */
const MOST_STRETCHES = 45;
/** The same page again within this is one visit: a page reloaded, or gone back to. */
const SAME_MS = 30 * 60_000;
/** Not visits of the reader's own: a page loaded again, and frames inside pages. */
const NOT_VISITS = ['reload', 'auto_subframe', 'manual_subframe', 'keyword_generated'];
const PERMISSION = { permissions: ['history'] };

/** The parts of an address that carry keys, sign-in codes or who somebody is: the same rule as debaser.site's and its database's. */
const SECRET_PART = /(token|code|key|secret|session|sid|auth|sig|pass|pwd|otp|ticket|state|nonce|credential|email|phone|jwt|saml)/;

/** An address as it may be handed over, or null. The same rule as debaser.site's `visitAddress` and `neverBroughtIn`, applied before it leaves. */
export function historyAddress(address) {
  if (typeof address !== 'string') return null;
  let v = address.split('#')[0];
  if (v.length < 9 || v.length > 8000 || /\s/.test(v) || !/^https?:\/\/[^/?@\s]+([/?]|$)/.test(v)) return null;
  const host = /^https?:\/\/([^/:?]+)/.exec(v)?.[1]?.toLowerCase();
  if (host === undefined || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) || /^[0-9.]+$/.test(host) || /\.(local|lan|home|internal|localhost|test|arpa|ts\.net)$/.test(host)) return null;
  const mark = v.indexOf('?');
  if (mark !== -1) {
    const kept = v.slice(mark + 1).split('&').filter((part) => part !== '' && !SECRET_PART.test(part.split('=')[0].toLowerCase()));
    v = v.slice(0, mark) + (kept.length === 0 ? '' : '?' + kept.join('&'));
  }
  if (v.length > 2000) v = v.split('?')[0];
  return v.length > 2000 || neverFramed(v) || new URL(v).origin === SITE ? null : v;
}

/** What is kept: `{ on, name, at, reader, last, out, caught }` while on (`caught`: the past has been read through once); null while off. And, apart, a deletion not yet done. */
const held = async () => (await chrome.storage.local.get('ownHistory')).ownHistory ?? null;
const wiping = async () => (await chrome.storage.local.get('ownHistoryWipe')).ownHistoryWipe ?? null;
const mayRead = () => chrome.permissions.contains(PERMISSION).catch(() => false);

// One change at a time: two debaser.site windows asking at once would each move the other's place.
let turn = Promise.resolve();
function inTurn(work) {
  const next = turn.then(work);
  turn = next.catch(() => undefined);
  return next;
}

/** What this browser is called on its lines: the browser, and three letters to tell two of his machines apart. Nothing of the machine itself. */
function newName() {
  const brands = (navigator.userAgentData?.brands ?? []).map((each) => each.brand).join(' ');
  const which = /Edge/.test(brands) ? 'EDGE' : /Opera/.test(brands) ? 'OPERA' : /Google Chrome/.test(brands) ? 'CHROME' : /Firefox/.test(navigator.userAgent) ? 'FIREFOX' : 'BROWSER';
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  return which + ' ' + [...crypto.getRandomValues(new Uint8Array(3))].map((n) => letters[n % letters.length]).join('');
}

/** For the SITES page: on or off, whether the browser still gives its leave, when it was last read, and a deletion still to be done. */
export async function ownHistoryState() {
  const [state, wipe, leave] = await Promise.all([held(), wiping(), mayRead()]);
  return { on: state?.on === true, leave, name: state?.name ?? '', last: state?.last ?? null, wipe: wipe !== null };
}

/** On: from the SITES page alone, once the browser's box said yes. Reading begins at the oldest the browser keeps. */
export async function startOwnHistory() {
  if (!(await mayRead())) return;
  await inTurn(async () => {
    if ((await held())?.on === true) return;
    await chrome.storage.local.set({ ownHistory: { on: true, name: newName(), at: Date.now() - BACK_MS, reader: null, last: null, out: null, caught: false } });
  });
}

/** Off, from the SITES page or debaser.site: the place and the account are forgotten, the browser's leave given back. What was brought stays there. */
export async function stopOwnHistory() {
  await inTurn(() => chrome.storage.local.remove('ownHistory'));
  await chrome.permissions.remove(PERMISSION).catch(() => false);
}

/** STOP, and everything this browser brought is to be deleted on debaser.site: kept as a wish until the page there says it is done. */
export async function deleteOwnHistory() {
  await inTurn(async () => {
    const state = await held();
    // Nothing was ever handed over: there is nothing to delete.
    if (state?.reader) await chrome.storage.local.set({ ownHistoryWipe: { name: state.name, reader: state.reader, mark: 'w' + Date.now().toString(36) } });
  });
  await stopOwnHistory();
}

/** The visits in (from, to], oldest first, fit to hand over, the same page within half an hour once. */
async function visitsIn(from, to) {
  const pages = await chrome.history.search({ text: '', startTime: from, endTime: to, maxResults: 100_000 });
  const lines = [];
  for (const page of pages) {
    const address = historyAddress(page.url);
    if (address === null) continue;
    const title = typeof page.title === 'string' ? page.title.replace(/[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]+/g, '...').replace(/\s+/g, ' ').trim().slice(0, 300) : '';
    for (const visit of await chrome.history.getVisits({ url: page.url })) {
      const at = Math.floor(visit.visitTime ?? 0);
      if (at > from && at <= to && !NOT_VISITS.includes(visit.transition)) lines.push({ address, title, at });
    }
  }
  lines.sort((a, b) => a.at - b.at || a.address.localeCompare(b.address));
  const seen = new Map();
  return lines.filter((line) => {
    const before = seen.get(line.address);
    seen.set(line.address, line.at);
    return before === undefined || line.at - before > SAME_MS;
  });
}

const isReader = (reader) => typeof reader === 'string' && /^[a-z0-9-]{3,64}$/i.test(reader);
const answer = (more) => ({ see: 'own-history', ...more });

/**
 * debaser.site's page asks, and says which account is signed in there. Off: only that, and any deletion still to be done for that account. On: the next
 * lines, oldest first, under a mark; the place moves on only once the page says that mark was kept, so a line is never lost, and one seen twice is one line there.
 */
export async function handOwnHistory(reader) {
  const wipe = await wiping();
  const todo = wipe !== null && wipe.reader === reader ? { wipe: { name: wipe.name, mark: wipe.mark } } : {};
  if ((await held())?.on !== true) return answer({ on: false, ...todo });
  // The leave taken back in the browser's own settings: it stops, and says why.
  // (The name goes along, to the account it went to alone, so that DELETE there still knows what to delete.)
  if (!(await mayRead())) {
    const state = await held();
    return answer({ on: false, why: 'leave', ...(state !== null && state.reader === reader ? { name: state.name } : {}), ...todo });
  }
  if (!isReader(reader)) return answer({ on: true, why: 'nobody', lines: [], ...todo });
  return inTurn(async () => {
    const state = await held();
    if (state?.on !== true) return answer({ on: false, ...todo });
    if (state.reader !== null && state.reader !== reader) return answer({ on: true, why: 'other', lines: [] });
    const now = Date.now();
    let from = state.at;
    let lines = [];
    let to = from;
    for (let step = 0; step < MOST_STRETCHES && to < now && lines.length === 0; step += 1) {
      from = to;
      to = Math.min(from + STRETCH_MS, now);
      lines = await visitsIn(from, to);
    }
    if (lines.length > MOST_LINES) {
      // Cut between two moments, never inside one: lines of the same millisecond go together.
      let cut = MOST_LINES;
      while (cut < lines.length && lines[cut].at === lines[cut - 1].at) cut += 1;
      if (cut < lines.length) to = lines[cut - 1].at;
      lines = lines.slice(0, cut);
    }
    // Nothing to hand over: the place moves by itself. Nobody is tied to it yet.
    if (lines.length === 0) {
      await chrome.storage.local.set({ ownHistory: { ...state, at: to, out: null, caught: state.caught || to >= now, last: state.reader === null ? state.last : now } });
      return answer({ on: true, name: state.name, lines: [], more: to < now, last: state.last, ...todo });
    }
    const mark = now.toString(36) + '-' + to.toString(36);
    await chrome.storage.local.set({ ownHistory: { ...state, out: { mark, to, reader, caught: to >= now } } });
    return answer({ on: true, name: state.name, mark, lines, more: to < now, last: state.last, ...todo });
  });
}

/** The page kept the lines under this mark: the place moves on, and the account is the one it will stay with. */
export async function ownHistoryTaken(mark) {
  await inTurn(async () => {
    const state = await held();
    if (state?.on !== true || state.out === null || state.out.mark !== mark) return;
    await chrome.storage.local.set({ ownHistory: { ...state, at: state.out.to, reader: state.out.reader, caught: state.caught || state.out.caught, out: null, last: Date.now() } });
  });
}

/** HISTORY is paused there: what is visited meanwhile is never brought, as PAUSE promises. Only once the past has been read: a pause in the midst of that waits. */
export async function skipOwnHistory(reader) {
  await inTurn(async () => {
    const state = await held();
    if (state?.on !== true || state.reader === null || state.reader !== reader || state.caught !== true) return;
    await chrome.storage.local.set({ ownHistory: { ...state, at: Date.now(), out: null } });
  });
}

/** The page deleted what this browser brought. */
export async function ownHistoryWiped(mark) {
  const wipe = await wiping();
  if (wipe !== null && wipe.mark === mark) await chrome.storage.local.remove('ownHistoryWipe');
}
