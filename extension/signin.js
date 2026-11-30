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
/**
 * (0.9.4; R1130-17) How long a copy lasts: a day, renewed whenever BROWSER shows the site again or its original changes. So a copy the
 * extension can no longer take away (its site's leave taken away in the browser's own settings, which then refuses it that site's cookies)
 * ends by itself within a day. A default the coordinator took on 2026-11-30, not yet chosen by Luke.
 */
export const COPY_LIFE_SECONDS = 24 * 60 * 60;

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
  // Whether the browser let it: once a site's leave is gone, it refuses the extension that site's cookies (measured, 0.9.4).
  return chrome.cookies.set(gone).then(() => true, () => false);
}

/**
 * (0.9.4) Copies taken away, and only those the browser let go forgotten: one it refused (its site's leave taken away in the browser's own
 * settings, where the extension can't reach it first) stays remembered as left over, to be taken away as soon as the browser allows it again.
 */
/**
 * (0.9.4) One at a time: everything that reads and rewrites the remembered copies (copying, following, taking away, sweeping) waits its turn,
 * so two at once can't leave a copy made but not remembered (the code-reviewer's finding).
 */
let queue = Promise.resolve();
function inTurn(job) {
  const run = queue.then(job);
  queue = run.catch(() => undefined);
  return run;
}

async function dropAll(going) {
  if (going.length === 0) return;
  const done = [];
  const left = [];
  for (const each of going) (await dropCopy(each) ? done : left).push(each);
  const all = await remembered();
  const after = all.filter((each) => !done.some((mark) => sameMark(each, mark))).map((each) => (left.some((mark) => sameMark(each, mark)) ? { ...each, left: true } : each));
  await chrome.storage.local.set({ [COPIES]: after });
}

/**
 * (0.9.4; R1130-17) A site's leave taken away, given back, or the browser started: every copy whose site the extension may no longer show, every
 * one left over from before, and every one while copying is off, taken away now. Where the browser still refuses (the leave not given back) it
 * stays remembered for the next time.
 */
export const sweepCopies = () => inTurn(sweepNow);
async function sweepNow() {
  if (chrome.cookies?.set === undefined) return;
  const all = await remembered();
  if (all.length === 0) return;
  const on = await copying();
  const allowed = new Map();
  const originals = new Map();
  for (const site of new Set(all.map((each) => each.site))) {
    allowed.set(site, await isAllowed('https://' + site + '/').catch(() => false));
    // Where the extension may still look: the originals there now, so a copy whose original went (a sign-in that ended with the browser) goes too.
    if (on && allowed.get(site)) originals.set(site, (await originalsOf(site).catch(() => null))?.map(markOf) ?? null);
  }
  const orphan = (each) => Array.isArray(originals.get(each.site)) && !originals.get(each.site).some((mark) => sameMark(each, mark));
  await dropAll(all.filter((each) => !on || each.left === true || !allowed.get(each.site) || orphan(each)));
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
  // A day at most (COPY_LIFE_SECONDS), renewed each time BROWSER shows the site, sooner if its original ends sooner. A copy of a sign-in that
  // ends with the browser gets the day too (the browser may keep those when it restores its tabs); the next start takes it if its original went.
  const ends = !cookie.session && typeof cookie.expirationDate === 'number' ? cookie.expirationDate : Infinity;
  copy.expirationDate = Math.min(ends, Math.floor(Date.now() / 1000) + COPY_LIFE_SECONDS);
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
  return inTurn(async () => {
    const originals = await originalsOf(siteOf(new URL(read).hostname));
    const made = [];
    for (const cookie of originals) if (await copyOne(cookie).catch(() => false)) made.push(markOf(cookie));
    const kept = (await remembered()).filter((each) => !made.some((mark) => sameMark(each, mark)));
    await chrome.storage.local.set({ [COPIES]: [...kept, ...made].slice(-COPIES_MOST) });
    return { copied: made.length, on: true };
  });
}

/** Every copy taken away (the switch off), or one site's (its leave taken back): BEFORE the leave goes, while the browser still allows it. */
export async function takeCopies(site = null) {
  if (chrome.cookies?.set === undefined) return;
  await inTurn(async () => dropAll((await remembered()).filter((each) => site === null || each.site === site)));
}

/** An original changed in this browser (signed in again, renewed, signed out): its copy follows, or goes. */
export function followOriginals() {
  chrome.cookies?.onChanged?.addListener(({ cookie, removed, cause }) => {
    if (cookie.partitionKey !== undefined || neverFramed(urlOf(cookie))) return;
    void inTurn(async () => {
      const mark = markOf(cookie);
      const all = await remembered();
      if (!all.some((each) => sameMark(each, mark))) return;
      if (!removed) {
        if (!(await copying())) return;
        // (0.9.4) A site the extension may no longer show: its copy goes rather than follows.
        if (!(await isAllowed(mark.url).catch(() => false))) return void (await dropAll(all.filter((each) => sameMark(each, mark))));
        const landed = await copyOne(cookie).then((done) => done, () => null);
        // Refused by the browser: still there, so remembered as left over. One that didn't land in the partition (a browser that stopped keeping
        // them apart) is forgotten, so its put-back can't start another.
        if (landed === null) await chrome.storage.local.set({ [COPIES]: all.map((each) => (sameMark(each, mark) ? { ...each, left: true } : each)) });
        else if (!landed) await chrome.storage.local.set({ [COPIES]: all.filter((each) => !sameMark(each, mark)) });
        return;
      }
      // "overwrite" is the old one going as its new value comes: the copy waits for the new one.
      if (cause === 'overwrite') return;
      await dropAll(all.filter((each) => sameMark(each, mark)));
    });
  });
}
