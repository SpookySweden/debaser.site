"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ASLEEP_WORKER = void 0;
exports.wantsAsleepWorker = wantsAsleepWorker;
exports.registerAsleepWorker = registerAsleepWorker;
/**
 * The asleep page's worker on a phone (R1205-27): every phone page registers the site's one worker (public/sw.js, the
 * same one PING THIS PHONE uses), so a phone that has opened DEBASER once is shown DEBASER_OS IS ASLEEP, not the browser's
 * grey error, the next time SERVER is off.
 *
 * Never inside the DEBASER Android app (the ANDROID APP lane's condition, 2026-12-05): the app puts its bridge on the page
 * before the page runs (`window.debaserShell`, app/lib/shell/bridge.ts) and shows its own native asleep screen, which a
 * worker in its web view would hide.
 */
exports.ASLEEP_WORKER = '/sw.js';
/** Whether this page should have the asleep worker: a browser with workers, and not the Android app. */
function wantsAsleepWorker() {
    if (typeof window === 'undefined')
        return false;
    if (window.debaserShell !== undefined)
        return false;
    return 'serviceWorker' in navigator && window.isSecureContext;
}
/** Registers it once the page has loaded, out of the page's way; a refusal (private mode, blocked) changes nothing. */
function registerAsleepWorker() {
    if (!wantsAsleepWorker())
        return;
    const go = () => {
        navigator.serviceWorker.register(exports.ASLEEP_WORKER, { scope: '/' }).catch(() => undefined);
    };
    if (document.readyState === 'complete')
        go();
    else
        window.addEventListener('load', go, { once: true });
}
