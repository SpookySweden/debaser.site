"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LINGER_MS = exports.serverRoomCompanions = exports.subscribeToRoomCompanions = exports.roomCompanionsState = exports.subscribeToCompanionOut = exports.companionOutState = exports.MAX_COMPANIONS = exports.COMPANION_POSES = exports.COMPANION_REACTIONS = exports.COMPANION_MOODS = void 0;
exports.reactionMark = reactionMark;
exports.reactionShowsMark = reactionShowsMark;
exports.reactionIsLocal = reactionIsLocal;
exports.reactionMotion = reactionMotion;
exports.moodMotion = moodMotion;
exports.loopMotion = loopMotion;
exports.parseCompanionWire = parseCompanionWire;
exports.sameWire = sameWire;
exports.companionsToDraw = companionsToDraw;
exports.sayCompanion = sayCompanion;
exports.withLingering = withLingering;
exports.setRoomCompanions = setRoomCompanions;
const window_slot_1 = require("../ui/window-slot");
exports.COMPANION_MOODS = ['stand', 'walk', 'sit', 'sleep', 'dance', 'chase'];
exports.COMPANION_REACTIONS = [
    'reply',
    'message',
    'online',
    'wake',
    'poke',
    'wave',
    'spin',
    'cheer',
    'slump',
    'land',
    'flick',
    'invite',
    'recommend',
    'look',
    'spoke',
    'catch',
    'dizzy',
    'friend',
    'kiss',
];
/**
 * The text mark each reaction puts over its head for a moment, or null for a motion alone. Text characters, never art:
 * `!` for a reply, a message or somebody coming online, `VS` for a game invite, a heart for a recommendation, `...` for
 * speaking in a room's chat, a star for a head still spinning after a splat.
 */
function reactionMark(kind) {
    switch (kind) {
        case 'reply':
        case 'message':
        case 'online':
            return '!';
        case 'invite':
            return 'VS';
        case 'recommend':
            return '\u2665';
        case 'spoke':
            return '...';
        case 'dizzy':
            return '✶';
        case 'friend':
            return '♪';
        // Shown only where nothing moves (reduced motion): moving, a kiss has its rising hearts instead.
        case 'kiss':
            return '♥';
        default:
            return null;
    }
}
/** Reactions that put a mark over its head; the others are a motion alone. */
function reactionShowsMark(kind) {
    return reactionMark(kind) !== null;
}
/**
 * Reactions a room is never told: they are played on the screen they happen on and nowhere else. A page turned and a
 * theme changed are its owner's own business; a line of chat every browser in the room already has, and works the hop
 * out from it, so nothing extra is sent; a catch is a picture on the screen something was dropped on, and nobody else's.
 */
function reactionIsLocal(kind) {
    return kind === 'flick' || kind === 'look' || kind === 'spoke' || kind === 'catch';
}
/**
 * The one-off motion each reaction plays, once through. A browser on older code reads a kind it doesn't know as no kind
 * and plays a hop, so nothing new here can break it.
 */
const REACTION_MOTIONS = {
    reply: 'hop',
    message: 'hop',
    online: 'hop',
    poke: 'hop',
    wake: 'stretch',
    wave: 'wave',
    spin: 'dance4',
    cheer: 'cheer',
    slump: 'slump',
    land: 'land',
    flick: 'flick',
    invite: 'hop',
    recommend: 'hop',
    look: 'turn',
    spoke: 'hop',
    catch: 'catch',
    dizzy: 'dizzy',
    friend: 'cheer',
    // Not played as a one-off: the kiss is a step in and a lean (`Companion.tsx`). A hop wherever it is read plainly.
    kiss: 'hop',
};
function reactionMotion(kind) {
    return kind === null ? 'hop' : REACTION_MOTIONS[kind];
}
/** The loops a companion may say it is playing in place of its mood's own (`CompanionWire.p`), and the moods each goes with. */
const POSE_MOODS = {
    dance1: ['dance'],
    dance2: ['dance'],
    dance3: ['dance'],
    dance4: ['dance'],
    dance5: ['dance'],
    run: ['walk', 'chase'],
    curl: ['sleep'],
    watch: ['sit'],
    read: ['sit'],
    type: ['stand'],
};
/**
 * The poses a room is told. Not `read` or `type`: those say what its owner is doing elsewhere on the site (reading a
 * book, writing to somebody), which is nobody's business in a stream room. The room sees it sit, or stand.
 */
exports.COMPANION_POSES = ['dance1', 'dance2', 'dance3', 'dance4', 'dance5', 'run', 'curl', 'watch'];
/** The loop a mood plays on its own. `dance` is whichever dance the browser drawing it picked. */
function moodMotion(mood, dance) {
    switch (mood) {
        case 'walk':
            return 'walk';
        case 'chase':
            return 'run';
        case 'sit':
            return 'sit';
        case 'sleep':
            return 'sleep';
        case 'dance':
            return dance;
        default:
            return 'idle';
    }
}
/** The loop to draw: the pose it says, when that goes with its mood (a curl is only ever a sleep), else the mood's own. */
function loopMotion(mood, pose, dance) {
    return pose !== null && (POSE_MOODS[pose] ?? []).includes(mood) ? pose : moodMotion(mood, dance);
}
/** At most this many companions are drawn on one strip (yours included); the rest are dropped quietly. */
exports.MAX_COMPANIONS = 8;
const CHARACTER_REF_MAX = 200;
/** Reads a companion off somebody else's presence. Anything malformed is no companion, never an error. */
function parseCompanionWire(value) {
    if (value === null || typeof value !== 'object')
        return null;
    const raw = value;
    const x = typeof raw.x === 'number' && Number.isFinite(raw.x) ? Math.min(1, Math.max(0, raw.x)) : null;
    const m = typeof raw.m === 'string' && exports.COMPANION_MOODS.includes(raw.m) ? raw.m : null;
    if (x === null || m === null)
        return null;
    const r = typeof raw.r === 'number' && Number.isInteger(raw.r) && raw.r >= 0 ? raw.r : 0;
    const k = typeof raw.k === 'string' && exports.COMPANION_REACTIONS.includes(raw.k) ? raw.k : null;
    const c = typeof raw.c === 'string' && raw.c.length > 0 && raw.c.length <= CHARACTER_REF_MAX ? raw.c : null;
    const p = typeof raw.p === 'string' && exports.COMPANION_POSES.includes(raw.p) ? raw.p : null;
    return { x, m, r, k, c, p };
}
/** Two wires that would draw the same: nothing to re-say. */
function sameWire(a, b) {
    if (a === null || b === null)
        return a === b;
    return a.x === b.x && a.m === b.m && a.r === b.r && a.k === b.k && a.c === b.c && a.p === b.p;
}
/** The companions to draw, oldest in the room first, capped so yours (when it is out) always has a place. */
function companionsToDraw(others, mineOut) {
    const room = exports.MAX_COMPANIONS - (mineOut ? 1 : 0);
    return [...others].sort((a, b) => a.joinedAt - b.joinedAt || a.key.localeCompare(b.key)).slice(0, Math.max(0, room));
}
/* --- the two slots: what this tab says, and what the room says back ------------------------------------------- */
const outSlot = (0, window_slot_1.createWindowSlot)(null);
const roomSlot = (0, window_slot_1.createWindowSlot)([]);
/** This tab's companion as the room should hear it; null while it is off (or signed out). */
exports.companionOutState = outSlot.state;
exports.subscribeToCompanionOut = outSlot.subscribe;
function sayCompanion(next) {
    if (sameWire(outSlot.state(), next))
        return;
    outSlot.set(next);
}
/** The other companions in the room this tab is in. Empty outside rooms. */
exports.roomCompanionsState = roomSlot.state;
exports.subscribeToRoomCompanions = roomSlot.subscribe;
const serverRoomCompanions = () => EMPTY;
exports.serverRoomCompanions = serverRoomCompanions;
const EMPTY = [];
/**
 * How long a companion that has dropped out of the room's presence is kept on screen. A tab re-saying its presence can
 * be missing from one sync and back in the next; without this its companion blinks out and jumps (seen 2026-11-14).
 */
exports.LINGER_MS = 2500;
/**
 * The companions to show after a sync: everyone present, and anyone who was shown a moment ago and is missing from this
 * sync, kept until their time is up. Pure. An empty sync is the tab leaving the room (or the room emptying): nobody is kept.
 */
function withLingering(shown, present, held, now) {
    const next = new Map();
    if (present.length === 0)
        return { list: [], held: next };
    const here = new Set(present.map((one) => one.key));
    for (const [key, kept] of held)
        if (!here.has(key) && kept.until > now)
            next.set(key, kept);
    for (const one of shown)
        if (!here.has(one.key) && !held.has(one.key))
            next.set(one.key, { companion: one, until: now + exports.LINGER_MS });
    return { list: [...present, ...[...next.values()].map((kept) => kept.companion)], held: next };
}
let lingering = new Map();
let lastPresent = EMPTY;
let lingerTimer = null;
/** Written by the room's presence (the watch repositories) on every sync, and emptied when the tab leaves. */
function setRoomCompanions(present) {
    lastPresent = present;
    const merged = withLingering(roomSlot.state(), present, lingering, Date.now());
    lingering = merged.held;
    if (lingerTimer !== null)
        clearTimeout(lingerTimer);
    // Looked at again when the first of those kept runs out of time, so it goes even if no sync comes.
    lingerTimer = lingering.size === 0 ? null : setTimeout(() => setRoomCompanions(lastPresent), Math.max(50, Math.min(...[...lingering.values()].map((kept) => kept.until)) - Date.now() + 20));
    const next = merged.list;
    const now = roomSlot.state();
    const same = now.length === next.length &&
        now.every((one, i) => one.key === next[i].key && one.userId === next[i].userId && one.name === next[i].name && sameWire(one.wire, next[i].wire));
    if (same)
        return;
    roomSlot.set(next.length === 0 ? EMPTY : next);
}
