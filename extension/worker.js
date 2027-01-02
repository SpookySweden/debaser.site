/*
 * The extension's worker. It lifts the no-framing header for the sites the reader has added, in the tabs the machine's own page is
 * open in and nowhere else; opens the machine when the site or the panel asks; and keeps the theme the site sends. It reads nothing typed in a
 * box, and a cookie only to copy it for debaser.site alone (SIGN-IN COPY, 0.9.2, signin.js: never its value to anyone). Of a page it reads only the one frame BROWSER made for OWN EYE: its drawn words while the reader's own OWN WEB switch is on
 * (off until two presses on the SITES page), and what a tool the reader pressed there asks for (0.8.2). REAL PAGE (0.9.0): sends BROWSER's
 * own tab to a page, puts BROWSER's bar on it, and hands BROWSER the addresses and titles that tab went to; never a page's words.
 */
import { findMedia, findWatchers, oneMachine, putLens, showMachine } from './act.js';
import { copySignIn, followOriginals, forgetLanding, frameLanded, guardOwnRequests, sweepCopies, takeCopies } from './signin.js';
import { hearFromOff, hearLine, hearOnPress, wantsHearing } from './hear.js';
import { handedOver, handOver, refusedTabWatch, settleTabWatch, startTabWatch, stopTabWatch, tabWatchOn, watched } from './tabwatch.js';
import { readYouTubeLists, stopReadingYouTube } from './youtube.js';
import { deleteOwnHistory, handOwnHistory, ownHistoryTaken, ownHistoryWiped, skipOwnHistory, startOwnHistory, stopOwnHistory } from './ownhistory.js';
import { keyAddress, roomKeysKey, roomKeysLook, roomKeysPage, roomSaid, roomSaidPage } from './roomkey.js';
import { allowedSites, asideSites, EVERY_SITE, everySite, framedBy, isAllowed, isNamed, neverFramed, NEVER_HOSTS, NEVER_NAMES, originsOf, PROTECTS, readAddress, SITE, siteOf } from './sites.js';

const RULE = 1;
followOriginals();
guardOwnRequests();

/** On added sites, the few lines that say which frame the machine's page is (frame.js), and no others. */
async function frameScript(sites, every, aside = []) {
  // Its own script only: MEDIA IN ORDINARY TABS has one of its own (tabwatch.js).
  const had = await chrome.scripting.getRegisteredContentScripts({ ids: ['frame'] }).catch(() => []);
  if (had.length > 0) await chrome.scripting.unregisterContentScripts({ ids: ['frame'] }).catch(() => undefined);
  // With EVERY SITE on it is on every page of the browser, and ends at its first line anywhere but directly inside a debaser.site page or the
  // machine's; inside a debaser.site page it speaks only once that page says its frame is the one BROWSER made for OWN EYE.
  const matches = every ? EVERY_SITE : sites.flatMap(originsOf);
  // (0.9.7) Never on a site REMOVE set aside: not followed, no lens, no room keys there.
  const excludeMatches = every ? aside.flatMap(originsOf) : [];
  if (matches.length > 0) await chrome.scripting.registerContentScripts([{ id: 'frame', matches, ...(excludeMatches.length > 0 ? { excludeMatches } : {}), js: ['frame.js'], allFrames: true, runAt: 'document_idle', persistAcrossSessions: false }]);
}

/**
 * The tabs the machine's page is open in, each held by a line it keeps open: when the page goes, so does its tab's leave, whatever is opened there
 * next. (By tab, because a link followed inside the frame is asked for by the site, not by the machine.)
 */
const machines = new Map();
chrome.runtime.onConnect.addListener((port) => {
  const tab = port.sender?.tab?.id;
  // Firefox: BROWSER's own page holding its tab, through the bridge (below), held as the direct line holds it.
  if (port.name === 'site:browser') return bridged(port.sender) === null ? port.disconnect() : holdBrowser(port, tab);
  if (port.name !== 'machine' || port.sender?.id !== chrome.runtime.id || port.sender?.url?.startsWith(chrome.runtime.getURL('machine.html')) !== true || tab === undefined) return port.disconnect();
  machines.set(port, tab);
  port.onDisconnect.addListener(() => {
    machines.delete(port);
    void again();
  });
  void again().then(() => port.postMessage({ see: 'ready' })).catch(() => undefined);
});

/**
 * BROWSER's page on debaser.site, while it is open in a tab (Luke, 2026-11-27: OWN EYE "inside a 'new tab' inside of debasers browser module"): an
 * added site may be shown in a frame there too, signed in where the site's own cookies are meant to work inside another site. The tab's leave goes
 * when the page does. Where a framed page got to is told back to that page, and to nobody else.
 */
const browsers = new Map();
const LENS_IDS = ['standard', 'reader', 'xray', 'lowfi', 'yours'];
/** The frame BROWSER's tab shows a page in, and the lens asked for there. */
const framedIn = new Map();
/** Where that frame last said it was. */
const framedHref = new Map();
/** Both, kept while the browser is open too: the worker sleeps and forgets, and a tool may be pressed long after the page said where it was. */
const framedKey = (tab) => 'framed:' + tab;
async function framedOf(tab) {
  const frameId = framedIn.get(tab);
  const href = framedHref.get(tab);
  if (frameId !== undefined && href !== undefined) return { frameId, href };
  const kept = (await chrome.storage.session.get(framedKey(tab)))[framedKey(tab)];
  return typeof kept?.frameId === 'number' && typeof kept.href === 'string' ? { frameId: kept.frameId, href: kept.href } : null;
}
const lensOf = new Map();
async function wearIn(tab) {
  const frameId = framedIn.get(tab);
  const lens = lensOf.get(tab);
  if (frameId === undefined || lens === undefined) return;
  await putLens({ tabId: tab, frameIds: [frameId] }, lens).catch(() => undefined);
}
chrome.runtime.onConnectExternal.addListener((port) => {
  // (0.9.3) HEAR: a debaser.site page asking to hear its own tab (hear.js holds who may).
  if (port.name === 'hear') return hearLine(port);
  const tab = port.sender?.tab?.id;
  // BROWSER's own page only, the tab's top frame: debaser.site framed inside another site's tab must not unlock frames in that tab.
  if (port.name !== 'browser' || port.sender?.origin !== SITE || tab === undefined || port.sender?.frameId !== 0) return port.disconnect();
  holdBrowser(port, tab);
});

/*
 * Firefox (0.9.1; Luke, 2026-11-29: "Allow it (Recommended)"): it has no `externally_connectable`, so debaser.site's page can't reach the
 * extension at all. There the Firefox copy's manifest puts bridge.js on debaser.site's pages, top frame only: it passes on what the page posts
 * to itself, and nothing from any frame inside it. What comes over it is heard as the page itself, only from that script, only on a
 * debaser.site page in a tab's top frame, and only in a copy with no `externally_connectable` (the Edge and Chrome copy never hears it).
 */
const BRIDGED = chrome.runtime.getManifest().externally_connectable === undefined;
/** The page the bridge is on, as the direct line names it: who it is, its tab, which frame, its address. Null for anything else. */
function bridged(sender) {
  if (!BRIDGED || sender?.id !== chrome.runtime.id || sender.tab?.id === undefined || sender.frameId !== 0 || typeof sender.url !== 'string') return null;
  try {
    return new URL(sender.url).origin === SITE ? { origin: SITE, tab: sender.tab, frameId: 0, url: sender.url } : null;
  } catch {
    return null;
  }
}

function holdBrowser(port, tab) {
  browsers.set(port, tab);
  // A lens BROWSER's page asks for, put on the page framed in its tab and worn again on each page it goes to: the reader stays signed in, since
  // the page is the site's own, in their own browser; the lens only changes how it looks.
  port.onMessage.addListener((message) => {
    // (0.9.6) + ROOM in OWN EYE (roomkey.js): the keys' look for this tab's frame, and what a press made happen, written on its key.
    if (message?.see === 'room-keys') return void roomKeysFor(tab, message).catch(() => undefined);
    if (message?.see === 'room-said') return void roomSaidFor(tab, message).catch(() => undefined);
    if (message?.see !== 'lens' || !LENS_IDS.includes(message.lens)) return;
    lensOf.set(tab, message.lens);
    void wearIn(tab);
  });
  port.onDisconnect.addListener(() => {
    browsers.delete(port);
    if (![...browsers.values()].includes(tab)) {
      lensOf.delete(tab);
      framedIn.delete(tab);
      framedHref.delete(tab);
      forgetLanding(tab);
      void chrome.storage.session.remove([framedKey(tab), roomKeysKey(tab)]);
    }
    void again();
  });
  void again().then(() => port.postMessage({ see: 'ready' })).catch(() => undefined);
}

/*
 * + ROOM in OWN EYE (0.9.6; BROWSER HOOKED IN stage 3; Luke, 2026-11-30: "the media button is basically hidden and obscured ... easily adding to
 * a room or queue"). Drawn only in the one frame BROWSER made in that tab, as its tools are (toolFor), never on a never-list page; kept per tab
 * and put again on each page the frame goes to.
 */
async function roomKeysFor(tab, message) {
  const look = roomKeysLook(message);
  if (look === null) return;
  await chrome.storage.session.set({ [roomKeysKey(tab)]: look });
  await putRoomKeys(tab);
}
/**
 * That tab's frame and the site it is on NOW (asked of the frame itself), or null: no frame, or a page on the never-list. What is drawn
 * there next is given that site and draws nothing if the frame has gone on to another meanwhile.
 */
async function ownEyeFrame(tab) {
  const framed = await framedOf(tab);
  if (framed === null) return null;
  const target = { tabId: tab, frameIds: [framed.frameId] };
  const [at] = await chrome.scripting.executeScript({ target, func: () => (window !== window.top && window.parent === window.top ? location.href : null) });
  return typeof at?.result !== 'string' || neverFramed(at.result) ? null : { target, host: new URL(at.result).host };
}
async function putRoomKeys(tab) {
  const look = (await chrome.storage.session.get(roomKeysKey(tab)))[roomKeysKey(tab)];
  if (look === undefined || ![...browsers.values()].includes(tab)) return;
  const frame = await ownEyeFrame(tab);
  if (frame !== null) await chrome.scripting.executeScript({ target: frame.target, func: roomKeysPage, args: [look, frame.host] });
}
async function roomSaidFor(tab, message) {
  const said = roomSaid(message);
  if (said === null) return;
  const frame = await ownEyeFrame(tab);
  if (frame !== null) await chrome.scripting.executeScript({ target: frame.target, func: roomSaidPage, args: [said, frame.host] });
}

/**
 * The rules, for this session: frames in the machine's tabs and BROWSER's, never of a sign-in. A page that refuses to be framed is told, in place
 * of that refusal, who may frame it here (`framedBy`), and nothing else of its headers is touched where that can be helped:
 *   - refused by X-Frame-Options alone: that line goes and ours is added beside the page's own policy, which stays whole;
 *   - a policy that is only about framing: replaced by ours;
 *   - a policy that mixes framing with script-safety rules: replaced by ours, so those rules are off for that page here, ONLY when its site was
 *     added by name (as it always was for added sites); under EVERY SITE alone it is left as it is, and the page does not show (decision 67).
 */
async function frameRule() {
  // (0.9.7) A site REMOVE set aside is never lifted, even under EVERY SITE.
  const [sites, every, aside] = await Promise.all([allowedSites(), everySite(), asideSites()]);
  await frameScript(sites, every, aside);
  const tabIds = [...new Set([...machines.values(), ...browsers.values()])];
  const never = [...new Set([...NEVER_NAMES, ...NEVER_HOSTS.filter((each) => !each.includes('/'))])];
  // A sign-in kept under a site's own name (github.com/login): its headers are left alone, which is stronger than the rules below.
  const paths = NEVER_HOSTS.filter((each) => each.includes('/'));
  const scope = { tabIds, resourceTypes: ['sub_frame'] };
  const refused = { header: 'x-frame-options' };
  const framing = { header: 'content-security-policy', values: ['*frame-ancestors*'] };
  const lift = (operation, policy) => ({ type: 'modifyHeaders', responseHeaders: [{ header: 'x-frame-options', operation: 'remove' }, { header: 'content-security-policy', operation, value: policy }] });
  // Its own address: chrome-extension://<id> in Edge and Chrome, moz-extension://<this browser's own> in Firefox.
  const own = chrome.runtime.getURL('').replace(/\/$/, '');
  const named = framedBy(own, sites);
  const anyone = framedBy(own);
  const old = (await chrome.declarativeNetRequest.getSessionRules()).map((rule) => rule.id);
  const rules = (sites.length === 0 && !every) || tabIds.length === 0 ? [] : [
      ...paths.map((each, index) => ({ id: RULE + 1 + index, priority: 10, condition: { urlFilter: '||' + each + '^', ...scope }, action: { type: 'allow' } })),
      ...paths.map((each, index) => ({ id: RULE + 1001 + index, priority: 10, condition: { urlFilter: '||' + each + '|', ...scope }, action: { type: 'allow' } })),
      ...(sites.length === 0 ? [] : [
        { id: RULE, priority: 1, condition: { ...scope, requestDomains: sites, excludedRequestDomains: never, responseHeaders: [refused], excludedResponseHeaders: [framing] }, action: lift('append', named) },
        { id: RULE + 3001, priority: 1, condition: { ...scope, requestDomains: sites, excludedRequestDomains: never, responseHeaders: [framing] }, action: lift('set', named) },
      ]),
      ...(!every ? [] : [
        { id: RULE + 3002, priority: 1, condition: { ...scope, excludedRequestDomains: [...never, ...sites, ...aside], responseHeaders: [refused], excludedResponseHeaders: [framing] }, action: lift('append', anyone) },
        { id: RULE + 3003, priority: 1, condition: { ...scope, excludedRequestDomains: [...never, ...sites, ...aside], responseHeaders: [framing], excludedResponseHeaders: [{ header: 'content-security-policy', values: PROTECTS }] }, action: lift('set', anyone) },
      ]),
  ];
  try {
    await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: old, addRules: rules });
  } catch (error) {
    /*
     * Firefox (0.9.1; Firefox 161: "Unexpected property responseHeaders") can't choose a rule by what a page's headers say, and refuses the
     * rules above whole. There, in the same tabs, never a sign-in: a site added by name has its no-framing lines replaced by who may frame it
     * here, its script-safety rules off with them (as adding by name says, decision 67), on every page of it in those tabs, framed or not.
     * Under EVERY SITE alone nothing is lifted in Firefox: with no way to tell a page that refuses frames from one that doesn't, a rule there
     * would also tell every video or widget a shown page holds that only debaser.site may hold it, and break them (the code-reviewer's
     * finding). Such a page says it didn't show, and offers ADD by name, REAL PAGE and a tab.
     */
    if (rules.length === 0 || !String(error?.message).includes('responseHeaders')) throw error;
    await chrome.declarativeNetRequest.updateSessionRules({
      removeRuleIds: old,
      addRules: [
        ...rules.filter((rule) => rule.action.type === 'allow'),
        ...(sites.length === 0 ? [] : [{ id: RULE + 4001, priority: 1, condition: { ...scope, requestDomains: sites, excludedRequestDomains: never }, action: lift('set', named) }]),
      ],
    });
  }
}
// One at a time: two at once would each undo the other's half.
let last = Promise.resolve();
const again = () => (last = last.then(frameRule).catch((error) => console.warn('the machine could not set its rules:', error.message)));
// (0.9.4) Each time also the sign-in copies of any site no longer allowed, and any left over from before, taken away (signin.js).
// (0.9.5) And MEDIA IN ORDINARY TABS' script put where the extension may now go, or taken away (tabwatch.js).
const sweep = () => (void sweepCopies().catch(() => undefined), void settleTabWatch().catch(() => undefined));
chrome.runtime.onInstalled.addListener(({ reason }) => {
  void again();
  sweep();
  // (0.9.7) A first install only, never an update: one page with what the extension does on every site, and the SIGN-IN COPY switch.
  if (reason === 'install') void chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') }).catch(() => undefined);
  // (0.9.9, R1202-11) An update: the machine tabs older versions piled up are closed, all but one.
  if (reason === 'update') void oneMachine().catch(() => undefined);
});
chrome.runtime.onStartup.addListener(() => (void again(), sweep()));
chrome.permissions.onAdded.addListener(() => (void again(), sweep()));
chrome.permissions.onRemoved.addListener(() => (void again(), sweep()));
// (0.9.7) The lists the extension keeps itself (sites.js): added by name, set aside, and EVERY SITE's own switch.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && ['named', 'aside', 'everyOff'].some((key) => key in changes)) (void again(), sweep());
});

// The key in the browser's own bar opens the panel beside the tab. Firefox has no side panel: its sidebar, the same page, opens from the key.
// (0.9.3, HEAR) Opened from here, not by the browser by itself: a press that only opens the panel doesn't count to the browser as the reader's
// press on that tab (tried in Edge 158), and on a tab whose debaser.site page asks to hear, this press is what lets it (hear.js).
if (chrome.sidePanel !== undefined) {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => undefined);
  chrome.action.onClicked.addListener((tab) => {
    if (wantsHearing(tab.id)) return void hearOnPress(tab);
    void chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => undefined);
  });
} else if (chrome.sidebarAction !== undefined) chrome.action.onClicked.addListener(() => void chrome.sidebarAction.toggle().catch(() => undefined));

/** The lenses there are, and whether it wears the site's theme: nothing else is a setting. */
export function settingsFrom(value) {
  if (typeof value !== 'object' || value === null) return null;
  const lens = ['standard', 'reader', 'xray', 'lowfi', 'yours'].find((each) => each === value.lens);
  return lens === undefined || typeof value.wear !== 'boolean' ? null : { lens, wear: value.wear };
}

/** Whether one version comes after another: numbers between dots, and nothing else is a version. */
export function newer(one, other) {
  if (![one, other].every((each) => typeof each === 'string' && /^\d{1,5}(?:\.\d{1,5}){0,3}$/.test(each))) return false;
  const [a, b] = [one.split('.').map(Number), other.split('.').map(Number)];
  for (let i = 0; i < 4; i += 1) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return false;
}

export async function openMachine(address) {
  const read = address === undefined ? null : readAddress(address);
  await showMachine(read === null ? '' : '#see=' + encodeURIComponent(read));
}

/**
 * OWN EYE as the browser itself (Luke, 2026-11-27: "use it like they would chrome or edge"): the page in an ordinary tab, where tabs, back and
 * forward, sign-ins, video and downloads are the browser's own because they are, and the machine's lenses beside it in the side panel. The panel
 * opens by itself where the browser lets it; its key in the bar always does.
 */
export async function openTab(address) {
  const read = readAddress(address);
  if (read === null) return;
  const tab = await chrome.tabs.create({ url: read });
  // (Firefox opens its sidebar only on a press of the reader's own: there the key in the bar does it.)
  if (chrome.sidePanel !== undefined) await chrome.sidePanel.open({ tabId: tab.id }).catch(() => undefined);
}

/** Colours and a face, as values: anything that isn't one is dropped, because the machine writes them into a stylesheet. */
export function themeFrom(value) {
  if (typeof value !== 'object' || value === null) return null;
  const colour = (each) => (typeof each === 'string' && /^#[0-9a-f]{6}$/i.test(each) ? each : null);
  const theme = { paper: colour(value.paper), ink: colour(value.ink), accent: colour(value.accent), quiet: colour(value.quiet), fault: colour(value.fault), faultInk: colour(value.faultInk), sun: colour(value.sun), scheme: value.scheme === 'light' ? 'light' : 'dark' };
  return Object.values(theme).every((each) => each !== null) ? theme : null;
}

/**
 * The sites the site has asked about this hour, kept while the browser is open (the worker sleeps): it may ask about the pages it shows, and not go
 * through a list.
 */
const ASKED_MOST = 40;
const HOUR_MS = 3_600_000;
// One at a time: two asks at once would both read the old list, and the second write would lose the first site.
let asking = Promise.resolve();
function mayAsk(site) {
  const turn = asking.then(() => mayAskNow(site));
  asking = turn.catch(() => undefined);
  return turn;
}
async function mayAskNow(site) {
  const kept = (await chrome.storage.session.get('asked')).asked;
  const now = Date.now();
  const asked = kept && now - kept.since < HOUR_MS ? kept : { since: now, sites: [] };
  if (!asked.sites.includes(site)) {
    if (asked.sites.length >= ASKED_MOST) return false;
    asked.sites.push(site);
  }
  await chrome.storage.session.set({ asked });
  return true;
}

/**
 * OWN WEB for the pages OWN EYE shows (Luke, 2026-11-27: "Keep every page"). The switch is kept HERE, in this browser, off until two presses on
 * this extension's own SITES page turn it on: debaser.site can read it and switch it OFF, never on. While it is off no page's words are read
 * or handed out, whatever debaser.site's page asks.
 */
const keeping = async () => (await chrome.storage.local.get('keep')).keep === true;
const WORDS_MOST = 200_000;

/**
 * Run inside the one framed page: its words as a reader sees them, and nothing else. Never what is in a box (inputs of every kind, passwords,
 * hidden and one-time-code fields, text areas, editable parts), never anything not drawn (hidden, moved off the page, one pixel big), never a
 * frame inside it, a cookie, storage or the page's code. Null from any frame that isn't directly inside a page of `site`.
 */
function visibleWords(site, most) {
  // Firefox can't say who the parent is: there it is who answered frame.js's question, kept in the extension's own world on this page.
  const above = location.ancestorOrigins === undefined ? globalThis.debaserFramedBy : location.ancestorOrigins[0];
  if (window === window.top || window.parent !== window.top || above !== site) return null;
  // `input` is every kind of input there is: typed, secret, hidden.
  const NEVER = 'script,style,noscript,template,head,input,[autocomplete~="one-time-code"],textarea,select,option,datalist,output,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="searchbox"],[role="combobox"],[hidden],[aria-hidden="true"],iframe,frame,object,embed,svg,canvas,video,audio';
  const BLOCK = 'p,div,li,h1,h2,h3,h4,h5,h6,td,th,blockquote,pre,section,article,dd,dt,figcaption,main,header,footer,aside,nav,form,tr,body';
  const drawn = new Map();
  const isDrawn = (element) => {
    let known = drawn.get(element);
    if (known === undefined) {
      known = false;
      if (element.closest(NEVER) === null && typeof element.checkVisibility === 'function' && element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, opacityProperty: true, visibilityProperty: true })) {
        const box = element.getBoundingClientRect();
        known = box.width >= 2 && box.height >= 2 && box.right + window.scrollX > 0 && box.bottom + window.scrollY > 0;
      }
      drawn.set(element, known);
    }
    return known;
  };
  const paragraphs = [];
  let size = 0;
  let block = null;
  const walker = document.createTreeWalker(document.body ?? document.documentElement, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node !== null && size < most; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (parent === null || !isDrawn(parent)) continue;
    const words = node.nodeValue.replace(/\s+/g, ' ');
    if (words.trim() === '') continue;
    const within = parent.closest(BLOCK);
    if (within === block && paragraphs.length > 0) paragraphs[paragraphs.length - 1].words += words;
    else paragraphs.push({ heading: within !== null && /^H[1-6]$/.test(within.tagName), words });
    block = within;
    size += words.length;
  }
  return {
    href: location.href,
    title: document.title.slice(0, 200),
    description: (document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '').slice(0, 300),
    language: (document.documentElement.getAttribute('lang') ?? '').slice(0, 20),
    paragraphs: paragraphs.map((each) => ({ heading: each.heading, words: each.words.trim().slice(0, most) })).filter((each) => each.words !== ''),
  };
}

/** The words of the page framed in BROWSER's tab, for BROWSER's own page in that tab and nobody else; `why` when there are none to give. */
async function wordsFor(sender, address) {
  const tab = sender.tab?.id;
  // BROWSER's own page: the top of a tab it holds open to this extension. Never an ordinary tab, never debaser.site framed somewhere.
  if (tab === undefined || sender.frameId !== 0 || ![...browsers.values()].includes(tab)) return { why: 'not-browser' };
  if (!(await keeping())) return { why: 'off' };
  // The one frame that said, after BROWSER's page said so itself, that it is the frame BROWSER made for OWN EYE (frame.js).
  const framed = await framedOf(tab);
  if (framed === null) return { why: 'no-page' };
  const [made] = await chrome.scripting.executeScript({ target: { tabId: tab, frameIds: [framed.frameId] }, func: visibleWords, args: [SITE, WORDS_MOST] }).catch(() => []);
  const read = made?.result;
  if (typeof read !== 'object' || read === null || typeof read.href !== 'string' || !/^https?:\/\//.test(read.href)) return { why: 'no-page' };
  // Only the page BROWSER already knows it is showing, and never one on the never-list (sign-ins, banks, payments).
  if (read.href.split('#')[0] !== address.split('#')[0]) return { why: 'moved' };
  if (neverFramed(read.href)) return { why: 'never' };
  return { words: read };
}

/**
 * Four of BROWSER's tools on a page OWN EYE shows (Luke, 2026-11-28: "MEDIA,SEARCH THIS,WATCHERS,ERASE"), done here because the page is the
 * site's own, in the reader's browser: the house has no copy of it. Each acts on the one frame BROWSER made for OWN EYE in the tab that asks,
 * and answers BROWSER's own page there and nobody else. MEDIA: the videos and sounds the page names. WATCHERS: the outside hosts it spoke to.
 * SEARCH THIS: the words selected on it, never ones inside a box. ERASE: the part pressed is hidden, in that page only.
 */
const TOOLS = ['media', 'watchers', 'selection', 'erase'];
const SELECTOR = /^(?:#[A-Za-z][\w-]{0,60}|[a-z][a-z0-9-]{0,40}:nth-of-type\(\d{1,5}\))(?: > [a-z][a-z0-9-]{0,40}:nth-of-type\(\d{1,5}\)){0,8}$/;
const isSelector = (text) => typeof text === 'string' && text.length <= 500 && SELECTOR.test(text);
const ERASED_MOST = 100;
const POINTED = '[data-debaser-see-pointed]{outline:2px dashed currentColor!important;outline-offset:-2px!important;cursor:crosshair!important}';

/** Run inside the framed page: the words selected on it, as one line. Never words inside a field or an editable part. */
function selectionIn() {
  const picked = window.getSelection();
  if (picked === null || picked.rangeCount === 0 || picked.isCollapsed) return '';
  const BOX = 'input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="searchbox"],[role="combobox"]';
  const within = (node) => (node instanceof Element ? node : (node?.parentElement ?? null))?.closest(BOX) ?? null;
  const active = document.activeElement;
  if ((active !== null && active.matches(BOX)) || within(picked.anchorNode) !== null || within(picked.focusNode) !== null) return '';
  return String(picked).replace(/\s+/g, ' ').trim().slice(0, 200);
}

/** Run inside the framed page: ERASE's pointer. While on, the part under the pointer is outlined, and a press on it is told (never followed). */
function erasePicker(on) {
  const held = (globalThis.debaserErase ??= { on: false, pointed: null, bound: false });
  held.on = on;
  if (!on && held.pointed !== null) {
    held.pointed.removeAttribute('data-debaser-see-pointed');
    held.pointed = null;
  }
  if (held.bound) return true;
  held.bound = true;
  // A part as BROWSER names it: by its id, or by which of its kind it is under its parents, a few steps up.
  const selectorOf = (element) => {
    const parts = [];
    for (let at = element; at && at !== document.documentElement && parts.length < 8; at = at.parentElement) {
      if (at.id && /^[A-Za-z][\w-]{0,60}$/.test(at.id)) {
        parts.unshift('#' + at.id);
        break;
      }
      let index = 1;
      for (let before = at.previousElementSibling; before; before = before.previousElementSibling) if (before.localName === at.localName) index += 1;
      if (!/^[a-z][a-z0-9-]{0,40}$/.test(at.localName)) return null;
      parts.unshift(at.localName + ':nth-of-type(' + index + ')');
    }
    return parts.length === 0 || (parts.length === 1 && /^(?:body|html)/.test(parts[0])) ? null : parts.join(' > ');
  };
  document.addEventListener(
    'mousemove',
    (event) => {
      if (!held.on || !event.isTrusted || !(event.target instanceof Element) || event.target === held.pointed) return;
      held.pointed?.removeAttribute('data-debaser-see-pointed');
      held.pointed = event.target;
      held.pointed.setAttribute('data-debaser-see-pointed', '');
    },
    true,
  );
  window.addEventListener(
    'click',
    (event) => {
      if (!held.on || !event.isTrusted || !(event.target instanceof Element)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const selector = selectorOf(event.target);
      try {
        if (selector !== null) chrome.runtime.sendMessage({ see: 'erased', selector }).catch(() => undefined);
      } catch {
        // This copy of the extension has gone (updated or reloaded): the page says nothing.
      }
    },
    true,
  );
  return true;
}

/** What ERASE has taken out of this page, as a stylesheet of the reader's own; the one before it is taken off first. */
async function eraseIn(target, on, selectors) {
  const key = 'erased:' + target.tabId;
  const before = (await chrome.storage.session.get(key))[key];
  if (typeof before === 'string') await chrome.scripting.removeCSS({ target, css: before, origin: 'USER' }).catch(() => undefined);
  const css = (selectors.length > 0 ? selectors.join(',') + '{display:none!important}' : '') + POINTED;
  await chrome.scripting.insertCSS({ target, css, origin: 'USER' });
  await chrome.storage.session.set({ [key]: css });
  const [made] = await chrome.scripting.executeScript({ target, func: erasePicker, args: [on] });
  return made?.result === true;
}

async function toolFor(sender, message) {
  const tab = sender.tab?.id;
  // As for a page's words: BROWSER's own page, the top of a tab it holds, and the one frame it made for OWN EYE there.
  if (tab === undefined || sender.frameId !== 0 || ![...browsers.values()].includes(tab)) return null;
  const framed = await framedOf(tab);
  if (framed === null) return null;
  const target = { tabId: tab, frameIds: [framed.frameId] };
  // Where that frame is NOW, asked of the frame itself (it may have moved since it last spoke): never a page on the never-list.
  const [at] = await chrome.scripting.executeScript({ target, func: () => (window !== window.top && window.parent === window.top ? location.href : null) });
  if (typeof at?.result !== 'string' || neverFramed(at.result)) return null;
  if (message.tool === 'media') return (await findMedia(target)) ?? [];
  if (message.tool === 'watchers') return (await findWatchers(target)) ?? [];
  if (message.tool === 'erase') return eraseIn(target, message.on === true, Array.isArray(message.erased) ? message.erased.filter(isSelector).slice(0, ERASED_MOST) : []);
  const [made] = await chrome.scripting.executeScript({ target, func: selectionIn });
  return typeof made?.result === 'string' ? made.result : null;
}

/*
 * REAL PAGE (0.9.0; Luke, 2026-11-28: "Real page, BROWSER bar (Recommended)" and "History yes, words no (Recommended)"; SPEC-seeing-machine
 * decisions 72-75): BROWSER's page asks for a page as the site itself, and the one tab that page is in goes there, signed in as any tab is,
 * because it is one. That tab is marked BROWSER's (in the session's storage: the worker sleeps) until it comes back to debaser.site or closes;
 * no other tab is ever marked. In a marked tab only, on a page of a site the reader gave the extension leave for, and never on a sign-in, bank
 * or payment page, BROWSER's bar is put across the top of the page: a frame of the extension's own, which the page can't read or type into.
 * Where the tab went is kept as the browser's own address and title of each page, and handed to BROWSER's page in that tab when it comes back,
 * for HISTORY. Nothing of a page's words is read, and nothing of the trip is kept once it has been handed back.
 */
const realKey = (tab) => 'real:' + tab;
const REAL_PAGES_MOST = 50;
const BAR_TALL = 34;
const BAR_FOLDED = 8;
const realOf = async (tab) => (await chrome.storage.session.get(realKey(tab)))[realKey(tab)] ?? null;
// One change at a time: two at once would both read the old mark, and the second write would lose the first's page.
let realTurn = Promise.resolve();
/** The tab's mark changed by `change` (which gets the mark or null, and gives the new one or null to take it away); the new mark. */
function changeReal(tab, change) {
  const turn = realTurn.then(async () => {
    const next = change(await realOf(tab)) ?? null;
    await (next === null ? chrome.storage.session.remove(realKey(tab)) : chrome.storage.session.set({ [realKey(tab)]: next }));
    return next;
  });
  realTurn = turn.catch(() => undefined);
  return turn;
}
/** BROWSER's own page on debaser.site: where a trip starts, and where it is handed back. */
function isBrowserPage(href) {
  try {
    const url = new URL(href);
    return url.origin === SITE && url.pathname === '/browser';
  } catch {
    return false;
  }
}
/** A page the tab got to, after the ones before: its address and the title the browser gives it, nothing else; a title that comes later is kept. */
function noted(pages, href, title) {
  const last = pages[pages.length - 1];
  if (last?.href === href) return [...pages.slice(0, -1), { ...last, title: title || last.title }];
  return [...pages, { href, title, at: Date.now() }].slice(-REAL_PAGES_MOST);
}

/** Run in the real page's top frame: BROWSER's bar across its top, the page moved down under it. Only on the page the worker checked. */
function placeBar(href, tall) {
  if (window !== window.top || location.href !== href) return false;
  let held = globalThis.debaserBar;
  if (held === undefined || !held.host.isConnected) {
    const host = document.createElement('debaser-browser-bar');
    const frame = document.createElement('iframe');
    // Asked here, on the page's side: the address the browser lets this page's frame load (it changes each time the browser starts).
    frame.src = chrome.runtime.getURL('bar.html');
    frame.title = 'BROWSER';
    frame.style.cssText = 'all:initial;display:block;width:100%;height:100%;border:0';
    // Closed: the page's own scripts can't reach in and find the frame.
    host.attachShadow({ mode: 'closed' }).append(frame);
    document.documentElement.append(host);
    const style = document.documentElement.style;
    held = globalThis.debaserBar = { host, margin: style.getPropertyValue('margin-top'), priority: style.getPropertyPriority('margin-top') };
  }
  held.host.style.cssText = 'all:initial;display:block;position:fixed;top:0;left:0;right:0;z-index:2147483647;height:' + tall + 'px';
  document.documentElement.style.setProperty('margin-top', tall + 'px', 'important');
  return true;
}
/** Run in the page's top frame: the bar taken off, the page as it was. */
function removeBar() {
  const held = globalThis.debaserBar;
  if (held === undefined) return;
  held.host.remove();
  const style = document.documentElement.style;
  if (held.margin === '') style.removeProperty('margin-top');
  else style.setProperty('margin-top', held.margin, held.priority);
  delete globalThis.debaserBar;
}

/** BROWSER's page asks for the page as the site itself, in its own tab. */
async function openReal(sender, message) {
  const tab = sender.tab?.id;
  if (tab === undefined || sender.frameId !== 0 || !isBrowserPage(sender.url ?? '')) return { why: 'not-browser' };
  const read = readAddress(message.address);
  if (read === null) return { why: 'address' };
  // A site the reader gave the extension leave for: without it the browser tells the extension nothing of the tab, and no bar can be put.
  if (!(await isAllowed(read))) return { why: 'not-allowed' };
  await changeReal(tab, () => ({ back: sender.url, house: message.house === true, lens: LENS_IDS.includes(message.lens) ? message.lens : 'standard', pages: [], at: null, then: null, folded: false, ended: false }));
  await chrome.tabs.update(tab, { url: read });
  return { ok: true };
}

/** BROWSER's page is back in its tab: where the tab went (addresses and titles), and the way asked for on the bar; the mark goes. */
async function cameBack(sender) {
  const tab = sender.tab?.id;
  if (tab === undefined || sender.frameId !== 0 || !isBrowserPage(sender.url ?? '')) return null;
  let trip = null;
  await changeReal(tab, (mark) => {
    trip = mark;
    return null;
  });
  if (trip === null) return null;
  return { pages: trip.pages.map(({ href, title, at }) => ({ href, title, at })), then: trip.then === 'inside' || trip.then === 'house' ? trip.then : null };
}

/** A marked tab moved on, or drew its page: noted, and the bar put on (or taken off, on a sign-in, bank or payment page). */
async function onRealTab(tab, change, about) {
  const mark = await realOf(tab);
  if (mark === null || mark.ended) return;
  // The browser says where a tab is only on a site the reader gave the extension leave for: elsewhere, nothing is noted and no bar is put.
  // Until the tab has left (no page noted yet), it is still on BROWSER's page, and nothing it does there ends the trip.
  const left = mark.pages.length > 0;
  let href = about.url;
  // (0.9.5) A page the extension sees only because MEDIA IN ORDINARY TABS has leave for its site is as one it can't see: no bar, nothing noted.
  if (typeof href === 'string' && /^https?:\/\//.test(href) && new URL(href).origin !== SITE && !(await isAllowed(href).catch(() => false))) href = undefined;
  if (typeof href !== 'string') {
    // A page the extension can't see may be anywhere, debaser.site too: the trip ends there, so the bar never follows a tab it lost sight
    // of into a page BROWSER isn't driving. Its pages are still handed back to BROWSER's page.
    if (left && change.status === 'complete') await changeReal(tab, (held) => held && { ...held, ended: true });
    return;
  }
  if (!/^https?:\/\//.test(href)) return;
  if (new URL(href).origin === SITE) {
    // Back on debaser.site: the trip is over (BROWSER's page asks for it when it is there).
    if (left) await changeReal(tab, (held) => held && { ...held, ended: true });
    return;
  }
  const target = { tabId: tab, frameIds: [0] };
  if (neverFramed(href)) {
    await chrome.scripting.executeScript({ target, func: removeBar }).catch(() => undefined);
    return;
  }
  const title = typeof about.title === 'string' ? about.title.slice(0, 160) : '';
  const now = await changeReal(tab, (held) => held && { ...held, at: { href, title }, pages: noted(held.pages, href, title) });
  if (about.status !== 'complete') return;
  await chrome.scripting.executeScript({ target, func: placeBar, args: [href, now?.folded === true ? BAR_FOLDED : BAR_TALL] }).catch(() => undefined);
  const lens = now?.lens ?? 'standard';
  if (change.status === 'complete' && lens !== 'standard') await putLens(target, lens).catch(() => undefined);
}
chrome.tabs.onUpdated.addListener((tab, change, about) => {
  if (change.status !== 'complete' && change.url === undefined && change.title === undefined) return;
  void onRealTab(tab, change, about).catch(() => undefined);
});
chrome.tabs.onRemoved.addListener((tab) => void changeReal(tab, () => null).catch(() => undefined));

/** The bar's own frame, in a marked tab: the extension's page bar.html, never a page's own script. */
function fromBar(sender) {
  try {
    const url = new URL(sender.url);
    return sender.tab?.id !== undefined && sender.frameId !== 0 && /^(?:chrome|moz)-extension:$/.test(url.protocol) && url.pathname === '/bar.html';
  } catch {
    return false;
  }
}
const BAR_SAYS = ['bar', 'bar-go', 'bar-back', 'bar-lens', 'bar-fold'];
/** What the bar asks: what to show, a new address, back to BROWSER (with a way), a lens, folded or not. Only for a marked tab's live trip. */
async function barSaid(tab, message) {
  const mark = await realOf(tab);
  if (mark === null || mark.ended) return { gone: true };
  const here = (await chrome.tabs.get(tab).catch(() => null))?.url;
  // On a page the bar must never be on (it moved there since the bar was put), the bar shows nothing and does nothing.
  if (typeof here !== 'string' || !/^https?:\/\//.test(here) || neverFramed(here)) return { gone: true };
  const target = { tabId: tab, frameIds: [0] };
  if (message.see === 'bar-go') {
    const read = readAddress(message.address);
    if (read === null) return { why: 'address' };
    await chrome.tabs.update(tab, { url: read });
  } else if (message.see === 'bar-back') {
    const then = message.then === 'inside' || (message.then === 'house' && mark.house) ? message.then : null;
    await changeReal(tab, (held) => held && { ...held, then });
    await chrome.tabs.update(tab, { url: mark.back });
  } else if (message.see === 'bar-lens' && LENS_IDS.includes(message.lens)) {
    await changeReal(tab, (held) => held && { ...held, lens: message.lens });
    await putLens(target, message.lens).catch(() => undefined);
  } else if (message.see === 'bar-fold' && typeof message.folded === 'boolean') {
    await changeReal(tab, (held) => held && { ...held, folded: message.folded });
    await chrome.scripting.executeScript({ target, func: placeBar, args: [here, message.folded ? BAR_FOLDED : BAR_TALL] }).catch(() => undefined);
  }
  const now = await realOf(tab);
  return now === null ? { gone: true } : { href: here, lens: now.lens, house: now.house, folded: now.folded };
}

// Only debaser.site can speak to it (`externally_connectable`), and only to say these things. It answers with its version and its two settings,
// never with a site the reader has added; a page's address goes only to BROWSER's own page in the tab showing it, and a page's words only
// there too, and only while the reader has switched OWN WEB on here.
// (Firefox: the same, through the bridge, below.)
chrome.runtime.onMessageExternal.addListener((message, sender, answer) => {
  if (sender.origin !== 'https://debaser.site') return;
  return fromSite(message, sender, answer);
});

function fromSite(message, sender, answer) {
  if (typeof message !== 'object' || message === null) return;
  if (message.see === 'ping') answer({ see: 'pong', version: chrome.runtime.getManifest().version });
  else if (message.see === 'theme') {
    const theme = themeFrom(message.theme);
    if (theme !== null) void chrome.storage.local.set({ theme });
    answer({ ok: theme !== null });
  } else if (message.see === 'open' && typeof message.address === 'string') {
    // An ordinary tab unless the machine's own page is asked for (its frame, for the lenses that need it).
    void (message.in === 'machine' ? openMachine(message.address) : openTab(message.address));
    answer({ ok: true });
  } else if (message.see === 'has' && typeof message.address === 'string') {
    // About the one page it is asked of, and a few at most: the site is never told the list.
    const read = readAddress(message.address);
    if (read === null) return answer({ on: null });
    const site = siteOf(new URL(read).hostname);
    // `on`: this page may be shown (its site was added by name, or EVERY SITE is on, which says nothing of the list). `named`: this one site is
    // on the list itself; past the few it may ask about, that half is not said, only that every site is allowed.
    void Promise.all([mayAsk(site), everySite()]).then(async ([may, every]) => answer(may ? { on: await isAllowed(read), site, named: await isNamed(read) } : every ? { on: await isAllowed(read), site, named: null, every: true } : { on: null }));
    return true;
  } else if (message.see === 'settings') {
    const given = settingsFrom(message.settings);
    void (given === null ? Promise.resolve() : chrome.storage.local.set({ settings: given }))
      .then(() => chrome.storage.local.get('settings'))
      .then((kept) => answer({ see: 'settings', settings: settingsFrom(kept.settings) ?? { lens: 'standard', wear: true } }));
    return true;
  } else if (message.see === 'sites') {
    void showMachine('#sites').catch(() => undefined);
    answer({ ok: true });
  } else if (message.see === 'keep') {
    // OWN WEB's switch for OWN EYE's pages: read, or switched OFF. Never on from here: that is two presses on the SITES page.
    void (message.off === true ? chrome.storage.local.set({ keep: false }) : Promise.resolve()).then(keeping).then((on) => answer({ see: 'keep', on }));
    return true;
  } else if (message.see === 'words' && typeof message.address === 'string') {
    void wordsFor(sender, message.address)
      .catch(() => ({ why: 'no-page' }))
      .then((found) => answer({ see: 'words', ...found }));
    return true;
  } else if (message.see === 'tool' && TOOLS.includes(message.tool)) {
    void toolFor(sender, message)
      .catch(() => null)
      .then((found) => answer({ see: 'tool', tool: message.tool, found }));
    return true;
  } else if (message.see === 'newest' && typeof message.version === 'string') {
    const waiting = newer(message.version, chrome.runtime.getManifest().version);
    void chrome.action.setBadgeText({ text: waiting ? 'NEW' : '' });
    void chrome.action.setTitle({ title: waiting ? 'DEBASER SEEING MACHINE: AN UPDATE IS READY ON DEBASER.SITE' : 'DEBASER SEEING MACHINE' });
    answer({ ok: true });
  } else if (message.see === 'reload') {
    // Its own files were written again by the site, in the folder the reader picked: read from there, as the ↻ key in the browser's list does.
    answer({ ok: true });
    setTimeout(() => chrome.runtime.reload(), 150);
  } else if (message.see === 'real' && typeof message.address === 'string') {
    // REAL PAGE: BROWSER's own page sends its own tab to the page (0.9.0).
    void openReal(sender, message)
      .catch(() => ({ why: 'failed' }))
      .then((said) => answer({ see: 'real', ...said }));
    return true;
  } else if (message.see === 'signin' && typeof message.address === 'string') {
    // SIGN-IN COPY (0.9.2): BROWSER's own page, about to show a page inside: that site's sign-in copied for debaser.site alone. How many, never what.
    // Its tab, so a copy the site refuses can be taken away and the tab shown again without it (R1130-34, NEVER MAKE IT WORSE).
    void copySignIn(message.address, sender.frameId === 0 && typeof sender.tab?.id === 'number' ? sender.tab.id : null)
      .catch(() => ({ copied: 0, on: true, why: 'failed' }))
      .then((said) => answer({ see: 'signin', copied: said.copied, on: said.on, ...(said.why === undefined ? {} : { why: said.why }) }));
    return true;
  } else if (message.see === 'tab-watch') {
    // MEDIA IN ORDINARY TABS (0.9.5): its switch read, or switched OFF. Never on from here: that is two presses on the SITES page.
    void (message.off === true ? stopTabWatch() : Promise.resolve()).then(tabWatchOn).then((on) => answer({ see: 'tab-watch', on }));
    return true;
  } else if (message.see === 'tab-watches') {
    // What was played: only to debaser.site's own top frame, and handed again, unchanged, until it says it took it.
    if (sender.frameId !== 0) return answer({ see: 'tab-watches', lines: [] });
    void handOver()
      .catch(() => ({ see: 'tab-watches', lines: [] }))
      .then(answer);
    return true;
  } else if (message.see === 'youtube-lists') {
    // READ WATCH LATER AND HISTORY (0.9.6): YOUR YOUTUBE's press on debaser.site's own top frame. The two lists, or why not.
    if (sender.frameId !== 0) return answer({ see: 'youtube-lists', ok: false, why: 'unread' });
    void readYouTubeLists()
      .catch(() => ({ see: 'youtube-lists', ok: false, why: 'unread' }))
      .then(answer);
    return true;
  } else if (message.see === 'own-history') {
    // YOUR BROWSER'S OWN HISTORY (0.9.10): the next lines, to debaser.site's own top frame; `off` switches it OFF (never on from here);
    // `skip`: HISTORY is paused there, so what is visited meanwhile is never brought.
    if (sender.frameId !== 0) return answer({ see: 'own-history', on: false });
    void (message.off === true ? stopOwnHistory() : message.skip === true ? skipOwnHistory(message.reader) : Promise.resolve())
      .then(() => (message.skip === true ? { see: 'own-history', on: true, lines: [] } : handOwnHistory(message.reader)))
      .catch(() => ({ see: 'own-history', on: false, why: 'unread' }))
      .then(answer);
    return true;
  } else if ((message.see === 'own-history-taken' || message.see === 'own-history-wiped') && typeof message.mark === 'string') {
    if (sender.frameId !== 0) return answer({ ok: false });
    void (message.see === 'own-history-taken' ? ownHistoryTaken(message.mark) : ownHistoryWiped(message.mark))
      .catch(() => undefined)
      .then(() => answer({ ok: true }));
    return true;
  } else if (message.see === 'tab-watches-taken' && typeof message.mark === 'string') {
    if (sender.frameId !== 0) return answer({ ok: false });
    void handedOver(message.mark)
      .catch(() => undefined)
      .then(() => answer({ ok: true }));
    return true;
  } else if (message.see === 'back') {
    // BROWSER's own page, back in the tab it sent: that tab's own trip, addresses and titles only, and then it is forgotten.
    void cameBack(sender)
      .catch(() => null)
      .then((trip) => answer({ see: 'back', trip }));
    return true;
  }
}

chrome.runtime.onMessage.addListener((message, sender, answer) => {
  if (sender.id !== chrome.runtime.id || typeof message !== 'object' || message === null) return;
  // (0.9.3) HEAR's hidden page: the levels for the page being heard, or that its sound ended.
  if (hearFromOff(message, sender)) return;
  // Firefox: what debaser.site's page said, passed on by the bridge on that page, heard exactly as the direct line hears it.
  if (message.see === 'site') {
    const page = bridged(sender);
    return page === null ? undefined : fromSite(message.message, page, answer);
  }
  // (0.9.5) MEDIA IN ORDINARY TABS: seconds played, from watch.js in an ordinary tab's top frame (tabwatch.js checks who and where).
  if (message.see === 'watched') return void watched(message, sender).catch(() => undefined);
  if (message.see === 'machine') void openMachine(message.address).then(() => answer({ ok: true }));
  else if (message.see === 'frame' && sender.tab?.id !== undefined && sender.frameId !== 0 && typeof message.href === 'string') {
    // A page in one of BROWSER's tabs: where it got to, to that tab's BROWSER page alone.
    const ours = [...browsers].filter(([, tab]) => tab === sender.tab.id);
    for (const [port] of ours) port.postMessage({ see: 'at', href: message.href, title: typeof message.title === 'string' ? message.title.slice(0, 160) : '' });
    if (ours.length > 0) {
      framedIn.set(sender.tab.id, sender.frameId);
      framedHref.set(sender.tab.id, message.href);
      frameLanded(sender.tab.id, message.href);
      void chrome.storage.session.set({ [framedKey(sender.tab.id)]: { frameId: sender.frameId, href: message.href } });
      void wearIn(sender.tab.id);
      void putRoomKeys(sender.tab.id).catch(() => undefined);
    }
    return;
  } else if (message.see === 'room-key' && sender.tab?.id !== undefined && keyAddress(message.address)) {
    // (0.9.6) + ROOM's press, from the one frame BROWSER made in that tab while its keys are on: the address, to that tab's BROWSER page alone.
    const tab = sender.tab.id;
    void Promise.all([framedOf(tab), chrome.storage.session.get(roomKeysKey(tab))]).then(([framed, kept]) => {
      if (framed === null || framed.frameId !== sender.frameId || kept[roomKeysKey(tab)]?.on !== true) return;
      for (const [port, held] of browsers) if (held === tab) port.postMessage({ see: 'room-key', address: message.address, href: framed.href });
    });
    return;
  } else if (message.see === 'erased' && sender.tab?.id !== undefined && isSelector(message.selector)) {
    // ERASE's press, from the one frame BROWSER made in that tab: which part, to that tab's BROWSER page alone, which keeps the list.
    void framedOf(sender.tab.id).then((framed) => {
      if (framed === null || framed.frameId !== sender.frameId) return;
      for (const [port, tab] of browsers) if (tab === sender.tab.id) port.postMessage({ see: 'erased', selector: message.selector, href: framed.href });
    });
    return;
  } else if (message.see === 'tab' && typeof message.address === 'string') void openTab(message.address).then(() => answer({ ok: true }));
  else if (message.see === 'rules') void again().then(() => answer({ ok: true }));
  // The SITES page, before a site's leave (or every site's) is taken back, or as the copy switch goes off: its copies go first.
  else if (message.see === 'uncopy' && (message.site === null || typeof message.site === 'string') && sender.url?.startsWith(chrome.runtime.getURL('')) === true) void takeCopies(message.site).catch(() => undefined).then(() => answer({ ok: true }));
  // MEDIA IN ORDINARY TABS' switch, from the SITES page alone: on (the browser's box said yes), refused, or off.
  else if (message.see === 'tab-watch-set' && ['on', 'refused', 'off'].includes(message.set) && sender.tab?.id !== undefined && sender.url?.startsWith(chrome.runtime.getURL('machine.html')) === true) void (message.set === 'on' ? startTabWatch() : message.set === 'off' ? stopTabWatch() : refusedTabWatch()).catch(() => undefined).then(() => answer({ ok: true }));
  // YOUR BROWSER'S OWN HISTORY's switch, from the SITES page alone: on (the browser's box said yes), off, or off with what was brought deleted.
  else if (message.see === 'own-history-set' && ['on', 'off', 'delete'].includes(message.set) && sender.tab?.id !== undefined && sender.url?.startsWith(chrome.runtime.getURL('machine.html')) === true) void (message.set === 'on' ? startOwnHistory() : message.set === 'off' ? stopOwnHistory() : deleteOwnHistory()).catch(() => undefined).then(() => answer({ ok: true }));
  else if (message.see === 'youtube-read-set' && ['refused', 'off'].includes(message.set) && sender.tab?.id !== undefined && sender.url?.startsWith(chrome.runtime.getURL('machine.html')) === true) void stopReadingYouTube().catch(() => undefined).then(() => answer({ ok: true }));
  else if (BAR_SAYS.includes(message.see) && fromBar(sender)) void barSaid(sender.tab.id, message).catch(() => ({ gone: true })).then(answer);
  else return;
  return true;
});

void again();
void settleTabWatch().catch(() => undefined);
