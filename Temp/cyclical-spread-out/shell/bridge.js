"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SHELL_VERSION = void 0;
exports.readEnvelope = readEnvelope;
exports.readKey = readKey;
exports.isHttpsAddress = isHttpsAddress;
exports.readShared = readShared;
exports.readLink = readLink;
exports.readProof = readProof;
exports.proofError = proofError;
exports.readState = readState;
exports.playingData = playingData;
exports.playingPlan = playingPlan;
exports.readThemeId = readThemeId;
exports.saveInAppAnswer = saveInAppAnswer;
exports.saveInApp = saveInApp;
exports.startShell = startShell;
exports.isInShell = isInShell;
exports.shellState = shellState;
exports.onShellChange = onShellChange;
exports.onShellKey = onShellKey;
exports.onSharedIn = onSharedIn;
exports.onShellLink = onShellLink;
exports.tellPlaying = tellPlaying;
exports.shareOut = shareOut;
exports.openOutside = openOutside;
exports.haptic = haptic;
exports.googleSignInProof = googleSignInProof;
exports.forgetGoogle = forgetGoogle;
const links_1 = require("../notifications/links");
/**
 * The page's half of the bridge to DEBASER's Android app (docs/android/BRIDGE.md is the contract, HOOKUP.md what
 * this file offers the rest of the site). On a browser it does nothing at all: every call is a quiet no-op and every
 * listener is never called. Inside the app it speaks through `window.debaserShell`, the one object the app puts on
 * the site's own top page.
 *
 * Everything the app sends is checked here as if a stranger wrote it (BRIDGE.md rule 1): `shared-in` carries text
 * from other apps, and `link` an address someone else made. The readers below are pure, so the check program
 * (Temp/check-shell-bridge.cjs) runs them with no browser.
 */
exports.SHELL_VERSION = 1;
const MAX_MESSAGE = 16000;
const MAX_SECONDS = 360000;
const ANSWER_MS = 700;
/* The readers: pure, one per kind the app may send. ------------------------------------------------------------- */
function isObject(v) {
    return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function hasControl(s) {
    for (let i = 0; i < s.length; i += 1) {
        const c = s.charCodeAt(i);
        if (c < 0x20 || c === 0x7f)
            return true;
    }
    return false;
}
/** One message from the app, or null: text, short, JSON, an object, version 1, a kind of 40 characters at most. */
function readEnvelope(raw) {
    if (typeof raw !== 'string' || raw.length > MAX_MESSAGE)
        return null;
    let m;
    try {
        m = JSON.parse(raw);
    }
    catch {
        return null;
    }
    if (!isObject(m) || m.v !== exports.SHELL_VERSION)
        return null;
    if (typeof m.kind !== 'string' || m.kind.length === 0 || m.kind.length > 40)
        return null;
    if (m.id !== undefined && (typeof m.id !== 'string' || m.id.length > 64))
        return null;
    return {
        kind: m.kind,
        id: typeof m.id === 'string' ? m.id : null,
        data: m.data,
        ok: m.ok === true,
        why: typeof m.why === 'string' ? m.why.slice(0, 40) : null,
    };
}
const KEYS = new Set(['play', 'pause', 'next', 'previous', 'seek']);
/** A lock-screen or headset key. `seek` must say where, from 0 to 100 hours. */
function readKey(data) {
    if (!isObject(data) || typeof data.do !== 'string' || !KEYS.has(data.do))
        return null;
    const what = data.do;
    if (data.seconds === undefined)
        return what === 'seek' ? null : { do: what };
    const s = data.seconds;
    if (typeof s !== 'number' || !Number.isFinite(s) || s < 0 || s > MAX_SECONDS)
        return null;
    return { do: what, seconds: s };
}
/** An outside address the page may show or open: https, a host, 2,000 characters at most. */
function isHttpsAddress(href) {
    if (typeof href !== 'string' || href.length > 2000 || hasControl(href))
        return false;
    try {
        const u = new URL(href);
        return u.protocol === 'https:' && u.hostname.length > 0;
    }
    catch {
        return false;
    }
}
/** Something shared INTO the app: plain text, cut; a link only if it is https; null when there is nothing at all. */
function readShared(data) {
    if (!isObject(data))
        return null;
    const text = (k, max) => (typeof data[k] === 'string' ? data[k].slice(0, max) : '');
    const shared = { title: text('title', 200), text: text('text', 4000), href: isHttpsAddress(data.href) ? data.href : '' };
    return shared.title || shared.text || shared.href ? shared : null;
}
/** A debaser.site link opened in the app: only a site address (the site's own gate), never a control character. */
function readLink(data) {
    if (!isObject(data))
        return null;
    const path = data.path;
    return (0, links_1.isSiteAddress)(path) && !hasControl(path) ? path : null;
}
/** Google's ID token as the app hands it back: three dot-joined base64url parts, 8,000 characters at most. */
function readProof(data) {
    if (!isObject(data) || typeof data.token !== 'string')
        return null;
    const t = data.token;
    if (t.length > 8000)
        return null;
    const parts = t.split('.');
    return parts.length === 3 && parts.every((p) => /^[A-Za-z0-9_-]+$/.test(p)) ? t : null;
}
const USE_EMAIL = 'SIGN IN WITH YOUR EMAIL ADDRESS AND PASSWORD INSTEAD.';
/**
 * Why the account sheet gave no sign-in, as the person should read it: always a plain way on, never a raw error.
 * Until the app is known to Google (an entry in Google Cloud), Google refuses the sheet, and Android may report that as
 * "no account" or as a plain failure; so neither claims more than "it did not work here".
 */
function proofError(why) {
    switch (why) {
        case 'cancelled':
            return `GOOGLE SIGN-IN CANCELLED. YOU CAN ALSO ${USE_EMAIL.replace(' INSTEAD', '')}`;
        case 'unavailable':
            return `THIS PHONE CANNOT SHOW GOOGLE'S ACCOUNT SHEET. ${USE_EMAIL}`;
        case 'busy':
            return 'ONE MOMENT: GOOGLE\'S SHEET IS ALREADY OPEN, OR WAS JUST ASKED FOR.';
        case 'no-press':
            return 'TAP THE BUTTON AGAIN.';
        default:
            return `GOOGLE SIGN-IN DID NOT WORK IN THE APP. ${USE_EMAIL}`;
    }
}
function readState(data) {
    if (!isObject(data) || typeof data.visible !== 'boolean' || typeof data.online !== 'boolean')
        return null;
    return { visible: data.visible, online: data.online };
}
/** What `playing` sends, cleaned to the app's own limits so it is never refused for a shape the page could fix. */
function playingData(now) {
    if (now === null)
        return null;
    const length = Number.isFinite(now.length) && now.length > 0 ? Math.min(now.length, MAX_SECONDS) : null;
    const seconds = Number.isFinite(now.seconds) ? Math.min(Math.max(now.seconds, 0), MAX_SECONDS) : 0;
    const can = now.can.filter((c) => (c === 'seek' ? length !== null : c === 'next' || c === 'previous'));
    return { title: now.title.slice(0, 200), by: now.by.slice(0, 200), seconds, length, playing: now.playing === true, can };
}
/**
 * When to tell the app about the player. A change of what plays (title, by, playing, length, keys) goes at once; the
 * time alone at most every 5 s (the app runs the clock in between); never closer than 250 ms (the app allows 4 a
 * second). 'later' means: send the newest one when 250 ms have passed.
 */
function playingPlan(last, next, now) {
    if (last === null)
        return 'now';
    const a = last.data;
    const changed = (a === null) !== (next === null) ||
        (a !== null &&
            next !== null &&
            (a.title !== next.title || a.by !== next.by || a.playing !== next.playing || a.length !== next.length || a.can.join() !== next.can.join() ||
                Math.abs(next.seconds - a.seconds - (a.playing ? (now - last.at) / 1000 : 0)) > 2));
    const due = changed || now - last.at >= 5000;
    if (!due)
        return 'skip';
    return now - last.at >= 250 ? 'now' : 'later';
}
/* The carrier: one per page, found once. --------------------------------------------------------------------------- */
let carrier;
/** Settles once the app has answered `hello`, or the wait for it is over (at most ANSWER_MS). */
let helloed = Promise.resolve();
let nextId = 0;
const waiting = new Map();
const keyListeners = new Set();
const sharedListeners = new Set();
const linkListeners = new Set();
const changeListeners = new Set();
let heldShared = null;
let inShell = false;
let can = [];
let state = { visible: true, online: true };
function changed() {
    changeListeners.forEach((f) => f());
}
function post(c, message) {
    try {
        c.postMessage(JSON.stringify(message));
    }
    catch {
        // The app went away between the question and the answer.
    }
}
function answer(c, id, ok, why) {
    if (id !== null)
        post(c, why ? { v: exports.SHELL_VERSION, kind: 'answer', id, ok, why } : { v: exports.SHELL_VERSION, kind: 'answer', id, ok });
}
function arrived(c, raw) {
    const m = readEnvelope(raw);
    if (m === null)
        return;
    if (m.kind === 'answer') {
        const done = m.id === null ? undefined : waiting.get(m.id);
        if (done && m.id !== null) {
            waiting.delete(m.id);
            done(m);
        }
        return;
    }
    switch (m.kind) {
        case 'key': {
            const key = readKey(m.data);
            if (key)
                keyListeners.forEach((f) => f(key));
            return;
        }
        case 'shared-in': {
            const shared = readShared(m.data);
            if (!shared)
                return;
            if (sharedListeners.size === 0)
                heldShared = shared;
            else
                sharedListeners.forEach((f) => f(shared));
            return;
        }
        case 'link': {
            // With nobody to move the page yet, "no": the app then loads the address itself.
            const path = readLink(m.data);
            if (path === null || linkListeners.size === 0)
                return answer(c, m.id, false, 'refused');
            linkListeners.forEach((f) => f(path));
            return answer(c, m.id, true);
        }
        case 'state': {
            const s = readState(m.data);
            if (s && (s.visible !== state.visible || s.online !== state.online)) {
                state = s;
                changed();
            }
            return;
        }
        case 'back':
            // The phone layout's sheets close on history back (usePhoneSheet), which is what the app does on "no".
            return answer(c, m.id, false, 'refused');
        default:
            return answer(c, m.id, false, 'unsupported');
    }
}
function found() {
    if (carrier !== undefined)
        return carrier;
    carrier = null;
    if (typeof window === 'undefined')
        return null;
    const c = window.debaserShell;
    if (!c || typeof c.postMessage !== 'function')
        return null;
    carrier = c;
    c.onmessage = (event) => arrived(c, event?.data);
    helloed = ask('hello', { page: exports.SHELL_VERSION }).then((a) => {
        if (!a || !a.ok || !isObject(a.data) || !Array.isArray(a.data.can))
            return;
        can = a.data.can.filter((k) => typeof k === 'string').slice(0, 40);
        inShell = true;
        changed();
        if (can.includes('theme'))
            watchTheme();
    });
    return c;
}
/** Asks the app something; null when there is no app or no answer came in time. */
function ask(kind, data, waitMs = ANSWER_MS) {
    const c = found();
    if (!c)
        return Promise.resolve(null);
    nextId += 1;
    const id = `p${nextId}`;
    return new Promise((resolve) => {
        waiting.set(id, resolve);
        setTimeout(() => {
            if (waiting.delete(id))
                resolve(null);
        }, waitMs);
        post(c, data === undefined ? { v: exports.SHELL_VERSION, kind, id } : { v: exports.SHELL_VERSION, kind, id, data });
    });
}
/* The person's theme (BRIDGE.md section 13): only its id crosses, read from <html data-theme>, which the theme system
   writes on every page (app/lib/ui/theme-slot.ts). The app looks the id up in its own copy of the themes. ----------- */
const THEME_ID = /^[a-z0-9-]{1,40}$/;
/** A theme id the app may be told, or null: 1 to 40 characters of a-z, 0-9 and "-". */
function readThemeId(v) {
    return typeof v === 'string' && THEME_ID.test(v) ? v : null;
}
let toldTheme = null;
let themeWatcher = null;
/** Sends in a row that got no answer at all; after 2 more the page stops asking until the theme changes again. */
let themeUnanswered = 0;
function tellTheme() {
    if (!carrier || !inShell || !can.includes('theme') || typeof document === 'undefined')
        return;
    const id = readThemeId(document.documentElement.dataset.theme);
    if (id === null || id === toldTheme)
        return;
    toldTheme = id;
    void ask('theme', { id }).then((a) => {
        // Picked faster than the app takes them (2 a second): the newest is sent again once it can be.
        if (a && !a.ok && a.why === 'busy') {
            toldTheme = null;
            setTimeout(tellTheme, 600);
            return;
        }
        // No answer in time (the app slow or stalled): sent again, at most twice, so a silent app is not asked forever.
        if (!a) {
            toldTheme = null;
            if (themeUnanswered < 2) {
                themeUnanswered++;
                setTimeout(tellTheme, 600);
            }
            return;
        }
        themeUnanswered = 0;
    });
}
function watchTheme() {
    if (themeWatcher || typeof document === 'undefined' || typeof MutationObserver === 'undefined')
        return;
    themeWatcher = new MutationObserver(tellTheme);
    themeWatcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    tellTheme();
}
/* A file the page made (BRIDGE.md section 14): the announcement, then its bytes as one binary message. The app writes
   them to the phone's Downloads and says so itself, saved or not. ------------------------------------------------- */
const SAVE_MAX = 32 * 1024 * 1024;
const SAVE_ANSWER_MS = 30000;
const SAVE_TYPE = /^[a-z0-9][a-z0-9!#$&^_.+-]{0,62}\/[a-z0-9][a-z0-9!#$&^_.+-]{0,62}$/;
async function sendFile(c, blob, name) {
    try {
        const bytes = await blob.arrayBuffer();
        const type = SAVE_TYPE.test(blob.type) ? blob.type : 'application/octet-stream';
        // ask() posts the announcement before it returns, so the bytes always come right after it.
        const answered = ask('save-file', { name: name.slice(0, 200) || 'download', type, size: bytes.byteLength }, SAVE_ANSWER_MS);
        c.postMessage(bytes);
        return (await answered)?.ok === true;
    }
    catch {
        // The file could not be read, or the app went away: not saved (the app was told nothing, or says so itself).
        return false;
    }
}
/**
 * Inside an app that offers it, hands a file the page made to the app to save in the phone's Downloads, and resolves
 * true only when the app says the file is written (false when it refused or failed: the app shows that itself). Null
 * at once on every browser, in an older app and for an empty or over-large file: the caller keeps its own download
 * link. For a caller that reports the save itself (ANIMATE's FILE SAVED).
 */
function saveInAppAnswer(blob, name) {
    if (!carrier || !inShell || !can.includes('save-file'))
        return null;
    if (blob.size < 1 || blob.size > SAVE_MAX)
        return null;
    return sendFile(carrier, blob, name);
}
/** The same, for a caller that says nothing after: true when the app took the file, so the caller does nothing more. */
function saveInApp(blob, name) {
    const answer = saveInAppAnswer(blob, name);
    if (answer === null)
        return false;
    void answer;
    return true;
}
/* What the rest of the site uses (HOOKUP.md section 3). ------------------------------------------------------------- */
/** Starts listening, if this page is inside the app. Safe to call any number of times, and on the server. */
function startShell() {
    found();
}
/** True once the app has answered `hello`. False on every browser. */
function isInShell() {
    return inShell;
}
function shellState() {
    return state;
}
/** For hooks: called when `isInShell` or `shellState` changes. Returns the unsubscribe. */
function onShellChange(f) {
    found();
    changeListeners.add(f);
    return () => {
        changeListeners.delete(f);
    };
}
function onShellKey(run) {
    found();
    keyListeners.add(run);
    return () => {
        keyListeners.delete(run);
    };
}
/** A share that arrived before anybody listened is handed to the first listener. */
function onSharedIn(show) {
    found();
    sharedListeners.add(show);
    if (heldShared) {
        const s = heldShared;
        heldShared = null;
        show(s);
    }
    return () => {
        sharedListeners.delete(show);
    };
}
function onShellLink(go) {
    found();
    linkListeners.add(go);
    return () => {
        linkListeners.delete(go);
    };
}
let lastPlaying = null;
let pendingPlaying = null;
let playingTimer = null;
function sendPlaying(data) {
    lastPlaying = { data, at: Date.now() };
    void ask('playing', data);
}
/** The music bar: what is playing, or null when nothing is loaded. Paced by `playingPlan`. */
function tellPlaying(now) {
    if (!found() || !inShell || !can.includes('playing'))
        return;
    const data = playingData(now);
    const plan = playingPlan(lastPlaying, data, Date.now());
    if (plan === 'skip')
        return;
    if (plan === 'now') {
        pendingPlaying = null;
        sendPlaying(data);
        return;
    }
    pendingPlaying = { data };
    if (playingTimer !== null)
        return;
    playingTimer = setTimeout(() => {
        playingTimer = null;
        if (pendingPlaying)
            sendPlaying(pendingPlaying.data);
        pendingPlaying = null;
    }, 260);
}
async function askOk(kind, data) {
    if (!found() || !inShell || !can.includes(kind))
        return false;
    const a = await ask(kind, data);
    return a !== null && a.ok;
}
/** Android's own share sheet. False on a browser (or when the app said no): the caller keeps its browser way. */
function shareOut(item) {
    const href = item.href === '' || (0, links_1.isSiteAddress)(item.href) || isHttpsAddress(item.href) ? item.href : '';
    return askOk('share-out', { title: item.title.slice(0, 200), text: item.text.slice(0, 4000), href });
}
/** The phone's browser. False on a browser: the caller uses its normal link. */
function openOutside(href) {
    if (!isHttpsAddress(href))
        return Promise.resolve(false);
    return askOk('open-outside', { href });
}
function haptic(kind) {
    void askOk('haptic', { kind });
}
/* The Google account sheet (docs/android/SIGN-IN.md). ------------------------------------------------------------- */
/** The person has two minutes to pick an account on the sheet. */
const PROOF_MS = 120000;
function hex(bytes) {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
/**
 * Inside an app that offers it: shows Android's own Google account sheet and returns Google's ID token with the plain
 * one-time code (`nonce`) that goes with it, for Supabase's `signInWithIdToken`. The app only ever sees the code
 * scrambled (SHA-256). `{ error }` is a line for the person; null means "not in the app, use the browser's way".
 * Call it straight from a press: the app refuses a sheet that no touch asked for.
 */
async function googleSignInProof() {
    if (!found())
        return null;
    // The first press may also be the page's first word to the app: wait for its hello rather than miss it.
    await helloed;
    if (!inShell || !can.includes('google-proof'))
        return null;
    const plain = new Uint8Array(32);
    crypto.getRandomValues(plain);
    const nonce = hex(plain);
    const hashed = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce))));
    const a = await ask('google-proof', { nonce: hashed }, PROOF_MS);
    if (a === null)
        return { error: proofError(null) };
    if (!a.ok)
        return { error: proofError(a.why) };
    const token = readProof(a.data);
    return token === null ? { error: proofError(null) } : { token, nonce };
}
/**
 * Signing out: the app forgets which Google account was picked last, so the next sheet asks again (BRIDGE.md section
 * 12). Nothing happens on a browser or in an app without the sheet. Never blocks a sign-out: call it without awaiting.
 */
async function forgetGoogle() {
    if (!found())
        return false;
    await helloed;
    return askOk('google-forget', undefined);
}
