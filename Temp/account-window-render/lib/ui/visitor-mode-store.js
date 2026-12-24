"use strict";
/**
 * VISITOR / OPERATOR in this browser (SPEC-visitor-operator.md; the rule is `./visitor-mode.ts`): what is stored, the mark
 * the script in <head> puts on <html> before the first paint, and the small store the dock, the top bar and PREFERENCES read.
 *
 * The server never knows the mode, so it always draws OPERATOR, byte for byte what it drew before. A newcomer's browser says
 * so with `data-site-mode="visitor"` on <html> before anything is painted; globals.css takes away what VISITOR does not show,
 * and React draws VISITOR's own keys when it wakes. A regular's browser gets no mark, so nothing of theirs moves.
 *
 * Kept free of React: the check compiles it on its own.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.serverOfferSnapshot = exports.serverMode = exports.MODE_OFFER_KEY = exports.MODE_POSTED_KEY = exports.MODE_DAYS_KEY = exports.MODE_MARK = exports.MODE_DRIVE_KEY = exports.MODE_ACCOUNT_KEY = exports.MODE_START_KEY = exports.MODE_KEY = void 0;
exports.currentMode = currentMode;
exports.startedNewcomer = startedNewcomer;
exports.subscribeToMode = subscribeToMode;
exports.chooseMode = chooseMode;
exports.noteAccount = noteAccount;
exports.noteVisit = noteVisit;
exports.notePosted = notePosted;
exports.offerSnapshot = offerSnapshot;
exports.endOffer = endOffer;
exports.showOffer = showOffer;
exports.visitorModeBootScript = visitorModeBootScript;
const settings_bus_1 = require("../settings/settings-bus");
const visitor_mode_1 = require("./visitor-mode");
/** A mode somebody pressed; follows the account. */
exports.MODE_KEY = 'debaser.site.mode.v1';
/** What this browser shows signed out when nobody chose: decided on its first arrival and kept. */
exports.MODE_START_KEY = 'debaser.site.mode-start.v1';
/** When the signed-in account was made, so a reload's first paint is right before the sign-in is read; gone on sign-out. */
exports.MODE_ACCOUNT_KEY = 'debaser.site.mode-account.v1';
/** A script's browser (drives, checks, screenshots) sees the full desktop unless it sets this, as the tour leaves it alone. */
exports.MODE_DRIVE_KEY = 'debaser.mode.drive';
exports.MODE_MARK = 'data-site-mode';
/** The days this browser has been here in VISITOR with nobody choosing, a day once, for the offer. */
exports.MODE_DAYS_KEY = 'debaser.site.visit-days.v1';
/** Set once a newcomer has posted from this browser. */
exports.MODE_POSTED_KEY = 'debaser.site.mode-posted.v1';
/** Set the moment the offer is shown; follows the account. */
exports.MODE_OFFER_KEY = 'debaser.site.mode-offer.v1';
/** A press in a browser that refuses to store it: it holds for this page. */
let pressed = null;
const listeners = new Set();
const tell = () => listeners.forEach((listener) => listener());
function currentMode() {
    if (typeof window === 'undefined')
        return 'operator';
    try {
        const storage = window.localStorage;
        if (window.navigator.webdriver === true && storage.getItem(exports.MODE_DRIVE_KEY) === null)
            return 'operator';
        const createdAt = storage.getItem(exports.MODE_ACCOUNT_KEY);
        return (0, visitor_mode_1.siteMode)({
            storage: true,
            chosen: (0, visitor_mode_1.parseMode)(storage.getItem(exports.MODE_KEY)) ?? pressed,
            account: createdAt === null ? null : { createdAt },
            start: (0, visitor_mode_1.parseMode)(storage.getItem(exports.MODE_START_KEY)) ?? 'operator',
        });
    }
    catch {
        return (0, visitor_mode_1.siteMode)({ storage: false, chosen: pressed, account: null, start: 'operator' });
    }
}
const serverMode = () => 'operator';
exports.serverMode = serverMode;
/** Whether this browser arrived as a newcomer: one that did is offered the way back while nobody is signed in. */
function startedNewcomer() {
    try {
        return window.localStorage.getItem(exports.MODE_START_KEY) === 'visitor';
    }
    catch {
        return false;
    }
}
/** A press here, in another tab, or the account's choice arriving after a sign-in: every tab shows the last one pressed. */
function subscribeToMode(listener) {
    listeners.add(listener);
    const offAccount = (0, settings_bus_1.subscribeToAccountSettings)(listener);
    const onStorage = (event) => {
        if (event.key === null || event.key.startsWith('debaser.site.mode'))
            listener();
    };
    if (typeof window !== 'undefined')
        window.addEventListener('storage', onStorage);
    return () => {
        listeners.delete(listener);
        offAccount();
        if (typeof window !== 'undefined')
            window.removeEventListener('storage', onStorage);
    };
}
function chooseMode(mode) {
    try {
        window.localStorage.setItem(exports.MODE_KEY, mode);
        pressed = null;
        (0, settings_bus_1.noteSettingChanged)('mode');
    }
    catch {
        pressed = mode;
    }
    tell();
}
/**
 * Who is signed in, once that is known (`VisitorModeKeeper`); null is signed out. `loaded` says the account's saved settings
 * have arrived: a newcomer's account is not marked before, so a mode saved on another computer is never flashed past.
 */
function noteAccount(account, loaded) {
    try {
        const storage = window.localStorage;
        if (account === null)
            storage.removeItem(exports.MODE_ACCOUNT_KEY);
        else if (loaded || !(0, visitor_mode_1.accountIsNew)(account.createdAt)) {
            storage.setItem(exports.MODE_ACCOUNT_KEY, account.createdAt);
            storage.setItem(exports.MODE_START_KEY, (0, visitor_mode_1.startAfterSignIn)((0, visitor_mode_1.parseMode)(storage.getItem(exports.MODE_START_KEY)) ?? 'operator', account.createdAt));
        }
    }
    catch {
        // No storage: OPERATOR, whoever it is.
    }
    tell();
}
/* The one-time offer of the full desktop (SPEC-visitor-operator.md, push 3) ------------------------------------------ */
function daysFrom(raw) {
    try {
        const parsed = JSON.parse(raw ?? '[]');
        return Array.isArray(parsed) ? parsed.filter((day) => typeof day === 'string') : [];
    }
    catch {
        return [];
    }
}
/** A newcomer who has not chosen is here today (`VisitorModeKeeper`, with the reader's own date). */
function noteVisit(today) {
    try {
        const storage = window.localStorage;
        if (currentMode() !== 'visitor' || (0, visitor_mode_1.parseMode)(storage.getItem(exports.MODE_KEY)) !== null)
            return;
        storage.setItem(exports.MODE_DAYS_KEY, JSON.stringify((0, visitor_mode_1.withVisitDay)(daysFrom(storage.getItem(exports.MODE_DAYS_KEY)), today)));
    }
    catch {
        return;
    }
    tell();
}
/** A post was filed (`ForumProvider`, for the mock board and the live one alike). Passes its value on. */
function notePosted(value) {
    try {
        if (currentMode() === 'visitor') {
            window.localStorage.setItem(exports.MODE_POSTED_KEY, '1');
            tell();
        }
    }
    catch {
        // No storage: no offer.
    }
    return value;
}
/** Whether the offer is on screen: it stands for its 20 seconds whatever page the reader walks to. */
let standing = false;
let standingTimer = null;
/** What the offer's rule asks of this browser, as one text so React can tell when it changes. */
function offerSnapshot() {
    try {
        const storage = window.localStorage;
        const view = {
            standing,
            ended: storage.getItem(exports.MODE_OFFER_KEY) !== null,
            posted: storage.getItem(exports.MODE_POSTED_KEY) !== null,
            visitDays: daysFrom(storage.getItem(exports.MODE_DAYS_KEY)).length,
            chosen: (0, visitor_mode_1.parseMode)(storage.getItem(exports.MODE_KEY)),
        };
        return JSON.stringify(view);
    }
    catch {
        return '';
    }
}
const serverOfferSnapshot = () => '';
exports.serverOfferSnapshot = serverOfferSnapshot;
function endOffer() {
    standing = false;
    if (standingTimer !== null)
        clearTimeout(standingTimer);
    standingTimer = null;
    tell();
}
/** Put it up. It is marked had at once, so a reload, another tab or another computer never asks again. */
function showOffer() {
    if (standing)
        return;
    try {
        // Another tab of this browser may have put it up first.
        if (window.localStorage.getItem(exports.MODE_OFFER_KEY) !== null)
            return;
        window.localStorage.setItem(exports.MODE_OFFER_KEY, 'had');
    }
    catch {
        return;
    }
    standing = true;
    (0, settings_bus_1.noteSettingChanged)('modeOffer');
    standingTimer = setTimeout(endOffer, visitor_mode_1.OFFER_STANDS_MS);
    tell();
}
/**
 * The script in <head>, first of all of them, so the browser's keys are read before the site has written any. The same rule
 * as `currentMode`; `Temp/check-visitor-mode.cjs` runs the two side by side.
 */
function visitorModeBootScript(since = visitor_mode_1.VISITOR_SINCE) {
    return (`(function(){try{var s=window.localStorage;if(navigator.webdriver===true&&s.getItem('${exports.MODE_DRIVE_KEY}')===null)return;` +
        `var v=function(x){return x==='visitor'||x==='operator'};var t=s.getItem('${exports.MODE_START_KEY}');` +
        `if(!v(t)){t='visitor';for(var i=0;i<s.length;i++){var k=s.key(i)||'';if(k.slice(-6)!=='.drive'){t='operator';break}}s.setItem('${exports.MODE_START_KEY}',t)}` +
        `var m=s.getItem('${exports.MODE_KEY}');if(!v(m)){var c=s.getItem('${exports.MODE_ACCOUNT_KEY}');m=c===null?t:Date.parse(c)>=Date.parse(${JSON.stringify(since)})?'visitor':'operator'}` +
        `if(m==='visitor')document.documentElement.setAttribute('${exports.MODE_MARK}','visitor')}catch(e){}})();`);
}
