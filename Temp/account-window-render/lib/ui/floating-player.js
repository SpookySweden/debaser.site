"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SPEEDS = exports.subscribeToFloating = exports.floatingState = exports.siteFullscreenWorks = void 0;
exports.withoutFullscreen = withoutFullscreen;
exports.withoutFullscreenKey = withoutFullscreenKey;
exports.setFloatingSwap = setFloatingSwap;
exports.playFloating = playFloating;
exports.playCount = playCount;
exports.notePlayerElement = notePlayerElement;
exports.togglePlayerFullscreen = togglePlayerFullscreen;
exports.roomScreenOf = roomScreenOf;
exports.closeFloating = closeFloating;
exports.closeFloatingIfMine = closeFloatingIfMine;
exports.setFloatAsked = setFloatAsked;
exports.noteFloating = noteFloating;
exports.wantBoxShown = wantBoxShown;
exports.registerBox = registerBox;
exports.boxOf = boxOf;
exports.keptBox = keptBox;
exports.letKeptBoxGo = letKeptBoxGo;
exports.placeOf = placeOf;
exports.notePlace = notePlace;
exports.onFloatingEnded = onFloatingEnded;
exports.onFloatingOrder = onFloatingOrder;
exports.orderFloating = orderFloating;
exports.takesOrders = takesOrders;
exports.takesSpeed = takesSpeed;
exports.floatingClock = floatingClock;
exports.subscribeToFloatingClock = subscribeToFloatingClock;
exports.noteClock = noteClock;
const whole_site_fullscreen_1 = require("./whole-site-fullscreen");
const window_slot_1 = require("./window-slot");
/** Whether the site's own fullscreen can work in this browser (./site-fullscreen.ts, a file of its own for the room's players). */
var site_fullscreen_1 = require("./site-fullscreen");
Object.defineProperty(exports, "siteFullscreenWorks", { enumerable: true, get: function () { return site_fullscreen_1.siteFullscreenWorks; } });
/**
 * A frame's permissions with fullscreen taken out (Luke, 2026-11-16: "Switch it off"). Another site's own fullscreen key shows
 * the bare player, black bars and all; without the permission its key is gone or dead, and `[ FULL ]` and a double press are
 * the way: the site's box, the video its own shape, the chosen background round it (SPEC-rooms-your-room.md, part 3).
 */
function withoutFullscreen(allow) {
    return allow
        .split(';')
        .map((part) => part.trim())
        .filter((part) => part.length > 0 && part.split(/\s+/)[0].toLowerCase() !== 'fullscreen')
        .join('; ');
}
/**
 * A player's address asking it not to draw its fullscreen key, where the player has a word for that: YouTube (`fs=0`) and
 * Vimeo (`fullscreen=0`). Without it the key is still drawn and does nothing, since the frame has no permission
 * (`withoutFullscreen`). Any other player's address is left as it is.
 */
function withoutFullscreenKey(src, site) {
    if (site === null)
        return src;
    try {
        const url = new URL(src);
        url.searchParams.set(site === 'youtube' ? 'fs' : 'fullscreen', '0');
        return url.toString();
    }
    catch {
        return src;
    }
}
const EMPTY = { entry: null, asked: false, floating: false };
const slot = (0, window_slot_1.createWindowSlot)(EMPTY);
exports.floatingState = slot.state;
exports.subscribeToFloating = slot.subscribe;
let plays = 0;
/** Each row's box. A row that is not on the page has none, and its video floats. */
const boxes = new Map();
/**
 * Boxes a newer one has taken over from, newest last: your room's window puts its screen over the video's own row
 * (SPEC-rooms-queues.md, phase 2), and when that window shuts the row's box has the video again.
 */
const covered = new Map();
/** Show the box when it next arrives: just pressed PLAY, or `[ BACK ]` from another page. */
let revealWanted = false;
/** The video was in its box when its row left the page, so it goes back there in view. */
let leftInBox = false;
/** That box, back on the page: put ahead of a saved scroll position, because MEDIA's rows can come back in another order. */
let kept = null;
let keptUntil = 0;
/** MEDIA's rows go on arriving and changing order for a few seconds after the page comes back. */
const KEEP_IN_VIEW_MS = 6000;
/** How far each video got this visit, for a row that plays it again. Memory only: never stored, never sent. */
const places = new Map();
/**
 * What a new video may be swapped for before it plays: the keep's kept copy (SPEC-listen-offline.md push 2,
 * `app/lib/offline/keep-play.ts` sets it). A hook rather than an import, so this module stays free of the keep's storage.
 */
let swapBeforePlay = null;
function setFloatingSwap(swap) {
    swapBeforePlay = swap;
}
/** Starts a video, replacing whatever was playing. Asked for by the reader's own press of PLAY, always. */
function playFloating(asked) {
    const next = swapBeforePlay === null ? asked : swapBeforePlay(asked);
    plays += 1;
    leftInBox = false;
    kept = null;
    const home = typeof window === 'undefined' ? '/' : `${window.location.pathname}${window.location.search}`;
    slot.set({ entry: { ...next, play: plays, home }, asked: false, floating: false });
    const box = boxes.get(next.id);
    if (box === undefined)
        revealWanted = true;
    else
        box.scrollIntoView({ block: 'nearest' });
}
/** How many videos have been started: an answer that arrives later than a newer PLAY can tell, and drop itself. */
function playCount() {
    return plays;
}
/** The layer's one player, for the keys that put it in fullscreen. */
let playerElement = null;
function notePlayerElement(element) {
    playerElement = element;
}
/**
 * Fullscreen, or back. The player goes into the browser's top layer where it stands, so it is not moved and never reloads,
 * and a float comes back exactly as it was.
 */
function togglePlayerFullscreen() {
    if ((0, whole_site_fullscreen_1.fullscreenBox)() !== null) {
        void document.exitFullscreen().catch(() => undefined);
        return;
    }
    void playerElement?.requestFullscreen().catch(() => undefined);
}
/** Stops the video. Its place stays for the visit; `places` was kept up as it played. */
/** What the ROOM's windows take as their screen: a video on the PERSONAL bar (step 5) is the person's own, never the room's. */
function roomScreenOf(entry) {
    return entry !== null && entry.bar === 'personal' ? null : entry;
}
function closeFloating() {
    revealWanted = false;
    leftInBox = false;
    kept = null;
    if (slot.state().entry !== null)
        slot.set(EMPTY);
}
/** Closes it only if this row's: a row switching server stops its own video, never another row's. */
function closeFloatingIfMine(id) {
    if (slot.state().entry?.id === id)
        closeFloating();
}
/** `[ PIP ]`: float, or back into the box. */
function setFloatAsked(asked) {
    const state = slot.state();
    if (state.entry !== null && state.asked !== asked)
        slot.set({ ...state, asked });
}
/** Written by the layer when its position changes, so the row's box can show the way back. */
function noteFloating(floating) {
    const state = slot.state();
    if (state.floating !== floating)
        slot.set({ ...state, floating });
}
/** The float's `[ BACK ]` from another page: once the row is back, show it. */
function wantBoxShown() {
    revealWanted = true;
    setFloatAsked(false);
}
/**
 * A row's reserved box, while it is on the page. Arriving back on the page ends a `[ PIP ]`: "coming back to the page
 * puts it back in its box" (the spec). Returns the way to take it away.
 */
function registerBox(id, element) {
    const arrived = Date.now();
    const before = boxes.get(id);
    if (before !== undefined && before !== element)
        covered.set(id, [...(covered.get(id) ?? []), before]);
    boxes.set(id, element);
    if (slot.state().entry?.id === id) {
        setFloatAsked(false);
        if (leftInBox) {
            kept = element;
            keptUntil = Date.now() + KEEP_IN_VIEW_MS;
        }
        if (revealWanted || leftInBox)
            element.scrollIntoView({ block: 'nearest' });
        revealWanted = false;
        leftInBox = false;
    }
    return () => {
        const under = covered.get(id) ?? [];
        if (boxes.get(id) !== element) {
            // A box that was covered has gone while covered: it is no longer anything to come back to.
            if (under.includes(element))
                covered.set(id, under.filter((held) => held !== element));
            return;
        }
        // The box underneath, if it is still on the page, has the video again; nothing floats and nothing reloads.
        const back = [...under].reverse().find((held) => held.isConnected);
        covered.delete(id);
        if (back !== undefined) {
            boxes.set(id, back);
            if (kept === element)
                kept = null;
            return;
        }
        boxes.delete(id);
        const wasKept = kept === element;
        if (wasKept)
            kept = null;
        const state = slot.state();
        // Longer than a blink, or kept already: React's development mode mounts every box twice, and that is not the reader leaving.
        if (state.entry?.id === id && (wasKept || (!state.floating && Date.now() - arrived > 500)))
            leftInBox = true;
    };
}
function boxOf(id) {
    return boxes.get(id);
}
/** The box a video came back to, for as long as the layer keeps it in view while the page settles. */
function keptBox() {
    return Date.now() < keptUntil ? kept : null;
}
/** The reader has done something: from here the box goes wherever the page takes it. */
function letKeptBoxGo() {
    kept = null;
}
/** Where this row's video had got to, or null. Only players that report their time ever have one. */
function placeOf(id) {
    return places.get(id) ?? null;
}
/** Kept up as a video plays; null when it finished, so playing it again starts it again. */
function notePlace(id, seconds) {
    if (seconds === null) {
        places.delete(id);
        // Said once per PLAY (a player may say it has ended several times), and only for the video that is on: your room
        // starts whatever is next (own-room.ts).
        const on = slot.state().entry;
        if (on !== null && on.id === id && on.play !== endedPlay) {
            endedPlay = on.play;
            for (const listener of endListeners)
                listener(id);
        }
    }
    else if (Number.isFinite(seconds) && seconds >= 0)
        places.set(id, seconds);
}
const endListeners = new Set();
/** The PLAY whose end was last said. */
let endedPlay = 0;
/** Hears the video on now reach its end, where its player tells us (our own files, YouTube, Vimeo). */
function onFloatingEnded(listener) {
    endListeners.add(listener);
    return () => {
        endListeners.delete(listener);
    };
}
const orderListeners = new Set();
/** The layer hears these and passes them to its player (`FloatingPlayer.tsx`). */
function onFloatingOrder(listener) {
    orderListeners.add(listener);
    return () => {
        orderListeners.delete(listener);
    };
}
function orderFloating(order) {
    for (const listener of orderListeners)
        listener(order);
}
/** Whether this video's player can be paused and started from outside: our own files, and the two that answer messages. */
function takesOrders(entry) {
    if (entry.player.kind === 'picture')
        return false;
    return entry.player.kind === 'file' || entry.player.timeFrom !== null;
}
/** The speeds the PERSONAL SCREEN's key goes round (SPEC-player-bars.md, step 5: "speed (where the player takes it)"). */
exports.SPEEDS = [1, 1.25, 1.5, 2, 0.5, 0.75];
/** Whether this video's speed can be set from outside: the site's own files (a plain `<video>`). */
function takesSpeed(entry) {
    return entry.player.kind === 'file';
}
let clock = null;
const clockListeners = new Set();
/** The clock of the video on now, or null: nothing is on, or its player has said nothing (most outside players never do). */
function floatingClock() {
    return clock !== null && slot.state().entry?.play === clock.play ? clock : null;
}
function subscribeToFloatingClock(listener) {
    clockListeners.add(listener);
    return () => {
        clockListeners.delete(listener);
    };
}
/** How little a clock may move and still be the same news: listeners hear four a second at most. */
const CLOCK_STEP_SECONDS = 0.25;
/** Told by the layer as its player speaks (`FloatingPlayer.tsx`). A word about a PLAY that is no longer on is dropped. */
function noteClock(play, said) {
    if (slot.state().entry?.play !== play)
        return;
    const was = clock !== null && clock.play === play ? clock : null;
    const next = {
        play,
        seconds: said.seconds !== undefined && Number.isFinite(said.seconds) ? Math.max(0, said.seconds) : (was?.seconds ?? 0),
        duration: said.duration !== undefined && Number.isFinite(said.duration) && said.duration > 0 ? said.duration : (was?.duration ?? Number.NaN),
        paused: said.paused ?? was?.paused ?? false,
        volume: said.volume !== undefined && Number.isFinite(said.volume) ? Math.min(1, Math.max(0, said.volume)) : (was?.volume ?? null),
        muted: said.muted ?? was?.muted ?? null,
        rate: said.rate !== undefined && Number.isFinite(said.rate) && said.rate > 0 ? said.rate : (was?.rate ?? null),
    };
    const same = was !== null &&
        was.paused === next.paused &&
        was.volume === next.volume &&
        was.muted === next.muted &&
        was.rate === next.rate &&
        Object.is(was.duration, next.duration) &&
        Math.abs(was.seconds - next.seconds) < CLOCK_STEP_SECONDS;
    if (same)
        return;
    clock = next;
    for (const listener of clockListeners)
        listener();
}
