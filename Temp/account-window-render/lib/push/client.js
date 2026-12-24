"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PingError = void 0;
exports.pingSupport = pingSupport;
exports.deviceLabel = deviceLabel;
exports.readPingState = readPingState;
exports.turnPingsOn = turnPingsOn;
exports.turnPingsOff = turnPingsOff;
const repository_1 = require("./repository");
const WORKER = '/sw.js';
function isAppleTouch() {
    const ua = navigator.userAgent;
    return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}
function pingSupport() {
    if (typeof window === 'undefined')
        return 'none';
    // The app puts its bridge on the page before the page runs (app/lib/shell/bridge.ts): known at once, no hello needed.
    if (window.debaserShell !== undefined)
        return 'in-app';
    const has = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    const standalone = window.matchMedia('(display-mode: standalone)').matches;
    if (isAppleTouch() && !standalone)
        return 'home-screen-first';
    return has ? 'ready' : 'none';
}
/** A short name the phone gives itself, so a member can tell their phones apart. */
function deviceLabel() {
    const ua = navigator.userAgent;
    const system = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iPhone' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'Linux';
    const browser = /SamsungBrowser/.test(ua) ? 'Samsung' : /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    return `${system} · ${browser}`;
}
async function existing() {
    const registration = await navigator.serviceWorker.getRegistration(WORKER);
    return registration ? registration.pushManager.getSubscription() : null;
}
/** The site's public ping key, or null while the site has none (Luke's RUN-ME-pings-key.cmd not run yet). */
async function siteKey() {
    const asked = await fetch('/api/push/key', { cache: 'no-store' }).then((r) => r.json()).catch(() => ({ key: null }));
    return typeof asked.key === 'string' ? asked.key : null;
}
/**
 * Whether this phone's subscription was made with the site's key as it is now. A phone subscribed before the key was
 * replaced is refused by its push service, so it counts as off (and ON makes it afresh) rather than silently quiet.
 * A browser that does not say which key it used is taken at its word.
 */
function madeWith(subscription, key) {
    const used = subscription.options?.applicationServerKey;
    if (!used)
        return true;
    const mine = new Uint8Array(used);
    const now = keyBytes(key);
    return mine.length === now.length && mine.every((byte, i) => byte === now[i]);
}
async function readPingState() {
    const support = pingSupport();
    if (support !== 'ready')
        return { support, on: false, permission: 'unknown' };
    const permission = Notification.permission;
    const subscription = await existing().catch(() => null);
    if (subscription === null || permission !== 'granted')
        return { support, on: false, permission };
    let kept;
    try {
        kept = await (0, repository_1.getPushRepository)().has(subscription.endpoint);
    }
    catch {
        // Could not ask (offline, the database away): shown OFF, and nothing is forgotten on a guess.
        return { support, on: false, permission };
    }
    if (!kept) {
        // This browser still holds a subscription the signed-in member's phones definitely lack: left by someone else's
        // sign-out that could not reach the database, or removed from another device. Forgotten here, so no ping meant for
        // anybody else can reach this browser; the leftover row dies at its next ping (the push service answers "gone").
        await subscription.unsubscribe().catch(() => false);
        return { support, on: false, permission };
    }
    const key = await siteKey();
    return { support, on: key !== null && madeWith(subscription, key), permission };
}
function keyBytes(base64url) {
    const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
    const bytes = new Uint8Array(new ArrayBuffer(raw.length));
    for (let i = 0; i < raw.length; i += 1)
        bytes[i] = raw.charCodeAt(i);
    return bytes;
}
/** What went wrong, in words for the switch's line. */
class PingError extends Error {
}
exports.PingError = PingError;
async function turnPingsOn() {
    if (pingSupport() !== 'ready')
        throw new PingError('THIS BROWSER CANNOT BE PINGED.');
    const answer = await Notification.requestPermission();
    if (answer !== 'granted')
        throw new PingError(answer === 'denied' ? 'THE PHONE SAID NO. ALLOW NOTIFICATIONS FOR DEBASER.SITE IN THE PHONE’S SETTINGS, THEN TRY AGAIN.' : 'NOTHING WAS TURNED ON.');
    const key = await siteKey();
    if (key === null)
        throw new PingError('PINGS ARE NOT READY ON THE SITE YET.');
    const registration = await navigator.serviceWorker.register(WORKER, { scope: '/' });
    await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (subscription !== null && !madeWith(subscription, key)) {
        // Made with the site's old key: its push service would refuse every ping, so this phone starts afresh.
        await (0, repository_1.getPushRepository)().remove(subscription.endpoint).catch(() => undefined);
        await subscription.unsubscribe().catch(() => false);
        subscription = null;
    }
    if (subscription === null) {
        subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) }).catch(() => null);
    }
    if (subscription === null)
        throw new PingError('THE PHONE’S PUSH SERVICE DID NOT ANSWER. TRY AGAIN.');
    const json = subscription.toJSON();
    const p256dh = json.keys?.p256dh ?? '';
    const auth = json.keys?.auth ?? '';
    try {
        await (0, repository_1.getPushRepository)().add({ endpoint: subscription.endpoint, p256dh, auth, label: deviceLabel() });
    }
    catch {
        await subscription.unsubscribe().catch(() => false);
        throw new PingError('THIS PHONE COULD NOT BE ADDED. TRY AGAIN.');
    }
}
/** Off: this phone leaves the member's phones (while still signed in, so the database lets it), then the browser forgets it. */
async function turnPingsOff() {
    const subscription = await existing().catch(() => null);
    if (subscription === null)
        return;
    await (0, repository_1.getPushRepository)().remove(subscription.endpoint).catch(() => undefined);
    await subscription.unsubscribe().catch(() => false);
}
