/*
 * SIGN-IN COPY (0.9.2; Luke, 2026-11-29, to "BROWSER signed in ... Which way should it sign you in?": "the sign in copy but mass automated by
 * default"; SPEC-seeing-machine decision 84). A site shown inside BROWSER on debaser.site is signed out, because a browser sends a site framed
 * inside another only its cookies marked SameSite=None. So, as BROWSER is about to show a page, the worker copies that site's cookies, as this
 * browser holds them, into a copy the browser keeps apart for debaser.site alone (a "partitioned" cookie, keyed to https://debaser.site): sent
 * to that site only while debaser.site is the page on top, never anywhere else, and never the original changed.
 *
 * Its lines: on by default, off with one key on the SITES page (which takes every copy away). Only for a site the extension may already show
 * (added by name, or EVERY SITE), never a never-list page's cookies (sign-ins, banks, payments). No cookie's value ever leaves the worker: the
 * page is told how many were copied, nothing else; what is remembered, to take the copies away again, is each one's address and name, never its
 * value. Each copy follows its original when the original changes (the reader signing in again in a tab), and goes when it goes.
 */
import { isAllowed, neverFramed, readAddress, SITE, siteOf } from './sites.js';

/** The one place a copy is kept: debaser.site on top. */
export const PARTITION = { topLevelSite: SITE };
const COPIES = 'copies';
const COPIES_MOST = 3000;

/** On unless the reader switched it off on the SITES page. */
export const copying = async () => (await chrome.storage.local.get('copy')).copy !== false;

const hostOf = (cookie) => cookie.domain.replace(/^\./, '');
const urlOf = (cookie) => 'https://' + hostOf(cookie) + cookie.path;
/** Whether a copy keeps its original's reach over a whole site (its domain), or stays on one host. */
const reachOf = (cookie) => (!cookie.hostOnly && !cookie.name.startsWith('__Host-') ? cookie.domain : null);
/** A copy's address, name and reach, as remembered: never its value. */
const markOf = (cookie) => ({ url: urlOf(cookie), name: cookie.name, site: siteOf(hostOf(cookie)), domain: reachOf(cookie), path: cookie.path });
const sameMark = (one, two) => one.url === two.url && one.name === two.name && (one.domain ?? null) === (two.domain ?? null);

async function remembered() {
  const kept = (await chrome.storage.local.get(COPIES))[COPIES];
  return Array.isArray(kept) ? kept.filter((each) => typeof each?.url === 'string' && typeof each.name === 'string' && typeof each.site === 'string') : [];
}

/**
 * One copy taken away, and only it: written again already expired, in debaser.site's partition. Never chrome.cookies.remove, which, given a
 * partition, takes the original too (the drive caught it signing the reader out of the site's own tab).
 */
async function dropCopy(mark) {
  const gone = { url: mark.url, name: mark.name, value: '', path: mark.path ?? '/', secure: true, sameSite: 'no_restriction', expirationDate: 1, partitionKey: PARTITION };
  if (typeof mark.domain === 'string') gone.domain = mark.domain;
  await chrome.cookies.set(gone).catch(() => undefined);
}

/** One original, put in debaser.site's own copy: the same name, value, path and lifetime, sent from inside debaser.site only. */
async function copyOne(cookie) {
  const copy = {
    url: urlOf(cookie),
    name: cookie.name,
    value: cookie.value,
    path: cookie.path,
    secure: true,
    httpOnly: cookie.httpOnly,
    sameSite: 'no_restriction',
    partitionKey: PARTITION,
  };
  // A cookie for a whole site keeps its reach; one for a single host (and every __Host- one) stays on that host.
  if (reachOf(cookie) !== null) copy.domain = cookie.domain;
  if (!cookie.session && typeof cookie.expirationDate === 'number') copy.expirationDate = cookie.expirationDate;
  const made = await chrome.cookies.set(copy);
  // Never kept unless it is the partitioned copy: a browser that ignored the partition wrote over the original, which is put back as it was.
  if (made !== null && made !== undefined && made.partitionKey?.topLevelSite !== PARTITION.topLevelSite) {
    const { partitionKey: _left, sameSite: _none, secure: _secure, ...back } = copy;
    await chrome.cookies.set({ ...back, secure: cookie.secure, sameSite: cookie.sameSite }).catch(() => undefined);
    return false;
  }
  return made !== null && made !== undefined;
}

/** The cookies a page's site has in this browser itself (never a copy), less any on a never-list page. */
async function originalsOf(site) {
  const all = await chrome.cookies.getAll({ domain: site });
  return all.filter((cookie) => cookie.partitionKey === undefined && !neverFramed(urlOf(cookie)));
}

/**
 * Before BROWSER shows `address` inside debaser.site: that site's sign-in, copied for debaser.site alone. Says how many, and why none; never a
 * value, a name or the list of sites.
 */
export async function copySignIn(address) {
  if (chrome.cookies?.set === undefined) return { copied: 0, on: false, why: 'unable' };
  if (!(await copying())) return { copied: 0, on: false, why: 'off' };
  const read = readAddress(address);
  if (read === null || !/^https:/.test(read)) return { copied: 0, on: true, why: 'address' };
  if (neverFramed(read)) return { copied: 0, on: true, why: 'never' };
  if (!(await isAllowed(read))) return { copied: 0, on: true, why: 'not-allowed' };
  const originals = await originalsOf(siteOf(new URL(read).hostname));
  const made = [];
  for (const cookie of originals) if (await copyOne(cookie).catch(() => false)) made.push(markOf(cookie));
  const kept = (await remembered()).filter((each) => !made.some((mark) => sameMark(each, mark)));
  await chrome.storage.local.set({ [COPIES]: [...kept, ...made].slice(-COPIES_MOST) });
  return { copied: made.length, on: true };
}

/** Every copy taken away (the switch off), or one site's (its leave taken back): BEFORE the leave goes, while the browser still allows it. */
export async function takeCopies(site = null) {
  if (chrome.cookies?.set === undefined) return;
  const all = await remembered();
  const going = all.filter((each) => site === null || each.site === site);
  for (const each of going) await dropCopy(each);
  await chrome.storage.local.set({ [COPIES]: all.filter((each) => !going.includes(each)) });
}

/** An original changed in this browser (signed in again, renewed, signed out): its copy follows, or goes. */
export function followOriginals() {
  chrome.cookies?.onChanged?.addListener(({ cookie, removed, cause }) => {
    if (cookie.partitionKey !== undefined || neverFramed(urlOf(cookie))) return;
    void (async () => {
      const mark = markOf(cookie);
      const all = await remembered();
      if (!all.some((each) => sameMark(each, mark))) return;
      if (!removed) {
        // A copy that didn't land in the partition (a browser that stopped keeping them apart) is forgotten, so its put-back can't start another.
        if ((await copying()) && !(await copyOne(cookie).catch(() => false))) await chrome.storage.local.set({ [COPIES]: all.filter((each) => !sameMark(each, mark)) });
        return;
      }
      // "overwrite" is the old one going as its new value comes: the copy waits for the new one.
      if (cause === 'overwrite') return;
      await dropCopy(mark);
      await chrome.storage.local.set({ [COPIES]: all.filter((each) => !sameMark(each, mark)) });
    })();
  });
}
