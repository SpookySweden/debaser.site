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
/*
 * How long a copy lasts (0.9.5; Luke, 2026-11-30, to whether each copy should last a day at most: "No time limit"): exactly as long as its original, never longer, and it goes when its original goes (signed out
 * there), at STOP COPYING, when the site's leave is taken back on the SITES page, or when NEVER MAKE IT WORSE takes it. (0.9.4 capped each
 * copy at a day from when it was made, the coordinator's default.) A copy whose site's leave was taken away in the browser's own settings
 * stays, since the browser then refuses the extension that site's cookies, until its original's own end or until the extension may act on
 * that site again (`sweepCopies`, at once then).
 *
 * (R1130-34; the room's THIS LINK WON'T PLAY HERE on SERVER, 2026-11-30) A site's copies are ONE WHOLE SET: made together when BROWSER shows
 * the site (any older copy of the site not made again goes), followed together (a new original joins the set). Under 0.9.4's day, each copy's
 * day ran from when it was made while the sign-in pieces Google turns over every few minutes were copied afresh: after a day only those were
 * left, a half sign-in that Google answered with its "cookie mismatch" page, even for the room's player script.
 */
/** Set once the copies made before whole sets (any mix of ages) were taken away, by the update that brought them (`wholeSets`). */
const SETS = 'copySets';
/** The one request rule (R1130-34): debaser.site's own requests to a copied site go without cookies (`guardNow`). */
const GUARD_RULE = 34001;
/**
 * (R1130-34; Luke, 2026-11-30: "it was working before so i absolutely know it is possible, persist in this") NEVER MAKE IT WORSE. A browser
 * that lets sites keep their cookies inside other sites (Edge and Chrome as they come) already sends a site's own SameSite=None cookies into
 * BROWSER's frame: measured in Luke's Edge, YouTube inside BROWSER is signed in with no copy at all, and refuses when the copies ride beside
 * them (Google's "cookie mismatch", which also broke the room). So, for a site that has such cookies of its own, a copy is watched: if the
 * frame never gets to the site (its few lines in frame.js never say where it is), the copy is taken away at once and BROWSER's tab shown
 * again with the browser's own sign-in. That is remembered per site, as `own`, with no time limit (Luke, 2026-11-30: "Make it so it doesn't
 * forget after a set timeframe that can be annoying"): forgotten only when the pieces of its sign-in it was remembered with are gone (a
 * sign-out there), and confirmed only if the frame then does get there; if it doesn't either, the copies were not what stopped it, and
 * copying goes on.
 * No list of names: any site that behaves so is treated so, and any that doesn't keeps its copy.
 */
const WAYS = 'signInWays';
const WAYS_MOST = 300;
/** How long a frame has to say it got to the site (BROWSER's own page calls a frame silent after 8 s). */
const LANDING_MS = 12000;
/** BROWSER's tabs where a site is being shown and watched: tab -> what it waits for. */
const landing = new Map();
/** Where the frame in each BROWSER tab last said it was, and when (a landing may come before its watch begins, when the answer was slow). */
const landed = new Map();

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
  await wholeSets();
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

/**
 * (R1130-34) Once, at the install or update that brings whole sets (the sweep runs then, with no press): every copy made before, remembered
 * or not (a sign-in pass a site set for itself inside debaser.site goes too, as at any sign-out), taken away, so no set of mixed ages is left
 * anywhere. The next time BROWSER shows a site, it copies a whole new set. One the browser refuses stays remembered as left over (`dropAll`).
 */
async function wholeSets() {
  if ((await chrome.storage.local.get(SETS))[SETS] === 1) return;
  const all = await remembered();
  for (const site of new Set(all.map((each) => each.site))) {
    const held = await chrome.cookies.getAll({ domain: site, partitionKey: PARTITION }).catch(() => []);
    for (const cookie of held) if (cookie.partitionKey?.topLevelSite === PARTITION.topLevelSite && !all.some((each) => sameMark(each, markOf(cookie)))) await dropCopy(markOf(cookie));
  }
  await dropAll(all);
  await chrome.storage.local.set({ [SETS]: 1 });
}

/**
 * (R1130-34) Belt and braces: debaser.site's OWN requests to a site whose sign-in is copied (the room's player script, a picture, a fetch) go
 * without any cookie, so a copied set can never be what a script tag on debaser.site is answered with. Only a frame keeps its copies (BROWSER
 * showing the site, or an embed's player), with what that frame loads itself, and so does a link followed to the site (a page of its own,
 * never sent copies anyway). One rule, rewritten whenever the copied sites change; nothing else is touched.
 */
async function guardNow() {
  const rules = chrome.declarativeNetRequest;
  if (rules?.updateDynamicRules === undefined) return;
  const sites = [...new Set((await remembered()).map((each) => each.site))].filter((site) => site !== siteOf(new URL(SITE).hostname));
  const guard = { id: GUARD_RULE, priority: 1, action: { type: 'modifyHeaders', requestHeaders: [{ header: 'cookie', operation: 'remove' }] }, condition: { initiatorDomains: [new URL(SITE).hostname], requestDomains: sites, excludedResourceTypes: ['main_frame', 'sub_frame'] } };
  await rules.updateDynamicRules({ removeRuleIds: [GUARD_RULE], addRules: sites.length > 0 ? [guard] : [] }).catch(() => undefined);
}

/** The request rule kept in step with the copies: now, and whenever what is remembered changes. */
export function guardOwnRequests() {
  void guardNow();
  chrome.storage?.onChanged?.addListener((changes, area) => {
    if (area === 'local' && COPIES in changes) void guardNow();
  });
}

/**
 * What a site's sign-in is, for NEVER MAKE IT WORSE: the names of its own lasting cookies the browser itself may send into a frame
 * (Secure, SameSite=None, not ending with the browser), never a value. Empty: there are none, so nothing but a copy can sign the frame in,
 * and a copy is never watched.
 */
const ownKey = (originals) => originals.filter((cookie) => cookie.secure && cookie.sameSite === 'no_restriction' && !cookie.session).map((cookie) => cookie.name).sort().join(' ');

/**
 * How a site is shown, as remembered: `own` (with no copy), or null (copied). No time limit. Holds while every piece it was remembered with
 * is still there (new ones may come); once one is gone (signed out there) it is forgotten, and the next show copies again.
 */
async function wayOf(site, key) {
  const kept = (await chrome.storage.local.get(WAYS))[WAYS]?.[site];
  if (typeof kept?.key !== 'string') return null;
  const now = new Set(key.split(' ').filter(Boolean));
  if (kept.key.split(' ').filter(Boolean).every((name) => now.has(name))) return kept;
  await setWay(site, null);
  return null;
}

async function setWay(site, way) {
  const all = { ...((await chrome.storage.local.get(WAYS))[WAYS] ?? {}) };
  delete all[site];
  if (way !== null) all[site] = way;
  const kept = Object.entries(all).sort(([, one], [, two]) => one.at - two.at).slice(-WAYS_MOST);
  await chrome.storage.local.set({ [WAYS]: Object.fromEntries(kept) });
}

/** A site about to be shown in BROWSER's tab, watched: `copy` (shown with its copies) or `trial` (shown again without, after a refusal). */
function watchLanding(tab, site, key, as, since) {
  const at = Date.now();
  landing.set(tab, { site, key, as, at, since });
  setTimeout(() => void silent(tab, at), LANDING_MS);
}

/** The frame in BROWSER's tab said where it is (worker.js, the 'frame' message): on the watched site, it got there. */
export function frameLanded(tab, href) {
  let host;
  try {
    host = new URL(href).hostname;
  } catch {
    return;
  }
  landed.set(tab, { site: siteOf(host), at: Date.now() });
  const waiting = landing.get(tab);
  if (waiting === undefined) return;
  // Anywhere else (a link followed in the frame, or the page before it saying goodbye): no verdict for this site, when its time is up.
  if (siteOf(host) !== waiting.site) return void (waiting.away = true);
  landing.delete(tab);
  if (waiting.as !== 'trial') return;
  void inTurn(async () => {
    const way = await wayOf(waiting.site, waiting.key);
    if (way?.way === 'own') await setWay(waiting.site, { ...way, tried: true });
  });
}

/** Nothing heard from the frame in time. */
async function silent(tab, at) {
  const waiting = landing.get(tab);
  if (waiting === undefined || waiting.at !== at) return;
  landing.delete(tab);
  if (waiting.away === true) return;
  // It got there before the watch began (BROWSER's page stopped waiting for a slow answer and showed it): no refusal.
  const seen = landed.get(tab);
  if (seen?.site === waiting.site && seen.at >= waiting.since) {
    if (waiting.as === 'trial') {
      await inTurn(async () => {
        const way = await wayOf(waiting.site, waiting.key);
        if (way?.way === 'own') await setWay(waiting.site, { ...way, tried: true });
      });
    }
    return;
  }
  if (waiting.as === 'trial') {
    // Shown without its copies and still nothing: the copies were not what stopped it. Copied again next time.
    await inTurn(() => setWay(waiting.site, null));
    return;
  }
  await inTurn(async () => {
    await dropAll((await remembered()).filter((each) => each.site === waiting.site));
    await setWay(waiting.site, { way: 'own', key: waiting.key, at: Date.now(), tried: false });
  });
  // BROWSER's page asks again as it loads (SeeingOwnFrame), and this time is told to show the site with the browser's own sign-in.
  await chrome.tabs.reload(tab).catch(() => undefined);
}

/** BROWSER's page has gone from this tab (closed, another page, REAL PAGE moving it on): nothing it showed gets a verdict. */
export function forgetLanding(tab) {
  landing.delete(tab);
  landed.delete(tab);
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
  // Its original's own end, never later (0.9.5, "No time limit"); one that ends with the browser ends with it too (if the browser keeps it on
  // restoring its tabs, the next start takes it should its original have gone).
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
export async function copySignIn(address, tab = null) {
  const since = Date.now();
  if (tab !== null) landing.delete(tab);
  if (chrome.cookies?.set === undefined) return { copied: 0, on: false, why: 'unable' };
  if (!(await copying())) return { copied: 0, on: false, why: 'off' };
  const read = readAddress(address);
  if (read === null || !/^https:/.test(read)) return { copied: 0, on: true, why: 'address' };
  if (neverFramed(read)) return { copied: 0, on: true, why: 'never' };
  if (!(await isAllowed(read))) return { copied: 0, on: true, why: 'not-allowed' };
  return inTurn(async () => {
    const site = siteOf(new URL(read).hostname);
    const originals = await originalsOf(site);
    // NEVER MAKE IT WORSE (R1130-34): a site whose copy was refused is shown with the browser's own sign-in, and no copy is left there.
    const key = ownKey(originals);
    const way = await wayOf(site, key);
    if (way?.way === 'own') {
      await dropAll((await remembered()).filter((each) => each.site === site));
      if (tab !== null && way.tried !== true) watchLanding(tab, site, key, 'trial', since);
      return { copied: 0, on: true, why: 'own' };
    }
    // (R1130-34) A whole new set; any older copy of the site not made again goes, so no half of an older sign-in is left.
    const made = [];
    for (const cookie of originals) if (await copyOne(cookie).catch(() => false)) made.push(markOf(cookie));
    await dropAll((await remembered()).filter((each) => each.site === site && !made.some((mark) => sameMark(each, mark))));
    const kept = (await remembered()).filter((each) => !made.some((mark) => sameMark(each, mark)));
    await chrome.storage.local.set({ [COPIES]: [...kept, ...made].slice(-COPIES_MOST) });
    if (tab !== null && key !== '' && made.length > 0) watchLanding(tab, site, key, 'copy', since);
    return { copied: made.length, on: true };
  });
}

/** Every copy taken away (the switch off), or one site's (its leave taken back): BEFORE the leave goes, while the browser still allows it. */
export async function takeCopies(site = null) {
  if (chrome.cookies?.set === undefined) return;
  await inTurn(async () => dropAll((await remembered()).filter((each) => site === null || each.site === site)));
}

/**
 * An original changed in this browser (signed in again, renewed, signed out): its copy follows, with the original's own end, or goes.
 * (R1130-34) As a whole set: on a site whose sign-in is copied, a new original joins the set too.
 */
export function followOriginals() {
  chrome.cookies?.onChanged?.addListener(({ cookie, removed, cause }) => {
    if (cookie.partitionKey !== undefined || neverFramed(urlOf(cookie))) return;
    void inTurn(async () => {
      const mark = markOf(cookie);
      const all = await remembered();
      if (!all.some((each) => each.site === mark.site)) return;
      const known = all.some((each) => sameMark(each, mark));
      if (!removed) {
        if (!(await copying())) return;
        // (0.9.4) A site the extension may no longer show: its copies go rather than follow (the whole set, R1130-34).
        if (!(await isAllowed(mark.url).catch(() => false))) return void (await dropAll(all.filter((each) => each.site === mark.site)));
        const landed = await copyOne(cookie).then((done) => done, () => null);
        // Refused by the browser: still there, so remembered as left over. One that didn't land in the partition (a browser that stopped keeping
        // them apart) is forgotten, so its put-back can't start another.
        if (landed === null && known) await chrome.storage.local.set({ [COPIES]: all.map((each) => (sameMark(each, mark) ? { ...each, left: true } : each)) });
        else if (landed === false && known) await chrome.storage.local.set({ [COPIES]: all.filter((each) => !sameMark(each, mark)) });
        else if (landed === true && !known) await chrome.storage.local.set({ [COPIES]: [...all, mark].slice(-COPIES_MOST) });
        return;
      }
      // "overwrite" is the old one going as its new value comes: the copy waits for the new one.
      if (cause === 'overwrite' || !known) return;
      await dropAll(all.filter((each) => sameMark(each, mark)));
    });
  });
}
