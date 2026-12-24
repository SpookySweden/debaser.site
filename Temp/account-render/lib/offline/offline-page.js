"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startOfflinePage = startOfflinePage;
exports.offlineSignedOut = offlineSignedOut;
/**
 * OPENS WITH NO CONNECTION (SPEC-listen-offline.md push 4, card R1205-23; Luke's B1, 2026-12-06): once something is kept
 * in this browser, the OFFLINE page (`/offline`) is saved in it, with whose keep it may show and the site's own lettering,
 * and the site's one worker (`public/sw.js`) is there to hand it over when the site gives no answer.
 *
 * The page is saved afresh once a visit, so a deploy's newer one replaces it; nothing else is ever saved. Signed out: the
 * page stays, and shows nothing of anyone's. Never inside the DEBASER Android app, which has its own screen
 * (`wantsAsleepWorker`). A browser that refuses any of it (a private window) goes on as before.
 */
const asleep_worker_1 = require("../shell/asleep-worker");
const keep_fetch_1 = require("./keep-fetch");
const offline_names_1 = require("./offline-names");
let started = false;
let saving = null;
/** The account last noted (undefined: not looked yet). */
let noted;
/** The file of the site face's plain Latin letters (next/font's own file on this site), from the page's stylesheets. */
function faceAddress() {
    for (const sheet of Array.from(document.styleSheets)) {
        let rules;
        try {
            rules = sheet.cssRules;
        }
        catch {
            continue;
        }
        for (const rule of Array.from(rules)) {
            if (!(rule instanceof CSSFontFaceRule) || !/IBM Plex Mono/i.test(rule.style.getPropertyValue('font-family')))
                continue;
            if (!/^U\+0{0,4}(-0{0,2}FF|\?\?)/i.test(rule.style.getPropertyValue('unicode-range')))
                continue;
            const found = /url\(["']?([^"')]+\.woff2)["']?\)/.exec(rule.style.getPropertyValue('src'));
            if (!found)
                continue;
            // Written against the stylesheet's own address, or the site's.
            const address = new URL(found[1], sheet.href ?? window.location.href);
            if (address.origin === window.location.origin)
                return address.href;
        }
    }
    return null;
}
/** The page saved, the worker there: once a visit. */
async function savePage() {
    await navigator.serviceWorker.register(asleep_worker_1.ASLEEP_WORKER, { scope: '/' });
    const store = await caches.open(offline_names_1.OFFLINE_STORE);
    const page = await fetch(offline_names_1.OFFLINE_PAGE, { cache: 'reload' });
    if (!page.ok)
        return;
    await store.put(offline_names_1.OFFLINE_PAGE, page);
    const face = faceAddress();
    const letters = face === null ? null : await fetch(face).catch(() => null);
    if (letters?.ok)
        await store.put(offline_names_1.OFFLINE_FACE, letters);
}
async function noteWhose(account) {
    if (noted === account)
        return;
    noted = account;
    if (!(await caches.has(offline_names_1.OFFLINE_STORE))) {
        noted = undefined;
        return;
    }
    const store = await caches.open(offline_names_1.OFFLINE_STORE);
    if (noted === null)
        await store.delete(offline_names_1.OFFLINE_WHOSE);
    else if (noted !== undefined)
        await store.put(offline_names_1.OFFLINE_WHOSE, new Response(noted, { headers: { 'content-type': 'text/plain' } }));
}
function follow() {
    const status = (0, keep_fetch_1.keepStatus)();
    const account = status.account;
    if (account === null || !status.loaded || !(0, asleep_worker_1.wantsAsleepWorker)() || typeof caches === 'undefined')
        return;
    if (status.kept.length > 0 && saving === null) {
        saving = savePage()
            .catch(() => {
            // No connection just now, or refused: the next visit asks again.
        })
            .then(() => {
            noted = undefined;
            const now = (0, keep_fetch_1.keepStatus)().account;
            return now === null ? undefined : noteWhose(now).catch(() => undefined);
        });
    }
    else
        void noteWhose(account).catch(() => undefined);
}
/** Starts following the keep (once a page): the music bar calls it. */
function startOfflinePage() {
    if (started || typeof window === 'undefined')
        return;
    started = true;
    (0, keep_fetch_1.subscribeKeep)(follow);
    follow();
}
/** Nobody is signed in: the saved page shows nothing kept. */
function offlineSignedOut() {
    if (typeof caches === 'undefined')
        return;
    void noteWhose(null).catch(() => undefined);
}
