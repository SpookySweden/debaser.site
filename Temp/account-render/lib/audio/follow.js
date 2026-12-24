"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CATCH_UP_LEAD_SECONDS = exports.MAX_CATCH_UP_RATE = exports.AHEAD_GAP_SECONDS = exports.SEEK_GAP_SECONDS = exports.CATCH_UP_SETTLE_SECONDS = exports.CATCH_UP_START_SECONDS = exports.ENDED_NOTICE_MS = exports.subscribeToFollow = exports.followState = void 0;
exports.startFollowing = startFollowing;
exports.stopFollowing = stopFollowing;
exports.isFollowing = isFollowing;
exports.setCatchingUp = setCatchingUp;
exports.paceRate = paceRate;
exports.followStep = followStep;
const broadcast_1 = require("./broadcast");
const window_slot_1 = require("../ui/window-slot");
const IDLE = { hostId: null, hostName: '', catchingUp: false, ended: null };
const slot = (0, window_slot_1.createWindowSlot)(IDLE);
exports.followState = slot.state;
exports.subscribeToFollow = slot.subscribe;
/** Starts following a host. Replaces whoever was followed before - you listen to one person at once. */
function startFollowing(hostId, hostName) {
    slot.set({ hostId, hostName, catchingUp: false, ended: null });
}
/**
 * Stops following, saying why. A no-op when nobody is followed, so every transport key can call it
 * without first asking - and so the bar is not woken by a press that changed nothing.
 */
function stopFollowing(reason) {
    const current = slot.state();
    if (current.hostId === null)
        return;
    slot.set({ ...IDLE, ended: reason });
    // Said for a moment, then gone: a bar still announcing a follow that ended an hour ago is noise.
    if (typeof window !== 'undefined') {
        window.setTimeout(() => {
            if (slot.state().hostId === null && slot.state().ended === reason)
                slot.set(IDLE);
        }, exports.ENDED_NOTICE_MS);
    }
}
/** How long the bar says why a follow ended. */
exports.ENDED_NOTICE_MS = 12000;
/** Whether anybody is being followed. Read by the provider's `ended` handler and its transport keys. */
function isFollowing() {
    return slot.state().hostId !== null;
}
/** Marks whether the follower is catching up, writing only on a change. */
function setCatchingUp(catchingUp) {
    const current = slot.state();
    if (current.hostId === null || current.catchingUp === catchingUp)
        return;
    slot.set({ ...current, catchingUp });
}
/**
 * How the follower closes a gap.
 *
 *   - under `CATCH_UP_START_SECONDS` behind: leave it. Two machines reading one row through a network
 *     are never closer than a second or two, and chasing that would wobble the speed for nothing.
 *   - once catching up, keep going until under `CATCH_UP_SETTLE_SECONDS`, so the speed does not flick
 *     between 1x and 1.2x on the boundary.
 *   - past `SEEK_GAP_SECONDS` behind, or more than `AHEAD_GAP_SECONDS` ahead: jump. A minute of music
 *     at 3x is not catching up, it is a chipmunk; and playing *slower* than the host to let them catch
 *     you sounds broken, so being well ahead is fixed by a jump back.
 */
exports.CATCH_UP_START_SECONDS = 2.5;
exports.CATCH_UP_SETTLE_SECONDS = 0.75;
exports.SEEK_GAP_SECONDS = 45;
exports.AHEAD_GAP_SECONDS = 4;
exports.MAX_CATCH_UP_RATE = 3;
/** How far back CATCH UP starts you, so you hear the last stretch of what they played, sped up. */
exports.CATCH_UP_LEAD_SECONDS = 20;
/** The speed for a gap: proportional, so a small gap is a nudge and a big one is a sprint. */
function paceRate(gapSeconds) {
    if (!Number.isFinite(gapSeconds) || gapSeconds <= 0)
        return 1;
    // A floor of 1.25x: proportional alone gave 1.1x for the last second or two, and a tail that slow
    // took longer to close than the whole rest of the gap - the bar said CATCHING UP for no audible reason.
    return Math.min(exports.MAX_CATCH_UP_RATE, 1.25 + gapSeconds / 12);
}
/** True when the follower has reached the end of its file and stopped there. */
function finished(mine) {
    return (mine.playing === false &&
        mine.duration !== undefined &&
        Number.isFinite(mine.duration) &&
        mine.seconds >= mine.duration - 0.75);
}
function followStep(host, mine, now, catchingUp) {
    if (host === null)
        return { kind: 'lost', reason: 'THEY STOPPED BROADCASTING' };
    const state = (0, broadcast_1.hostState)(host, now);
    if (state === 'silent')
        return { kind: 'lost', reason: 'THEY WENT QUIET' };
    const target = (0, broadcast_1.hostPositionSeconds)(host, now);
    const playing = state === 'live';
    if (mine.src !== host.trackId) {
        return { kind: 'sync', load: true, at: target, rate: 1, playing, catchingUp: false };
    }
    const gap = target - mine.seconds;
    // Our copy ran out first. The host's next track is a row-write away, so wait for it rather than press
    // play on a finished file - which restarts it from 0:00 and plays a blip of the opening. A host who is
    // clearly back near the start of this same track has looped it, and that one we follow.
    if (finished(mine) && target > mine.seconds - exports.CATCH_UP_LEAD_SECONDS) {
        return { kind: 'sync', load: false, at: undefined, rate: 1, playing: false, catchingUp: false };
    }
    // Paused: hold where they stopped. Only moved when it is visibly off, so a paused player is not
    // nudged by a fraction of a second on every tick.
    if (!playing) {
        return { kind: 'sync', load: false, at: Math.abs(gap) > 1 ? target : undefined, rate: 1, playing, catchingUp: false };
    }
    if (gap > exports.SEEK_GAP_SECONDS || gap < -exports.AHEAD_GAP_SECONDS) {
        return { kind: 'sync', load: false, at: target, rate: 1, playing, catchingUp: false };
    }
    const chasing = catchingUp ? gap > exports.CATCH_UP_SETTLE_SECONDS : gap > exports.CATCH_UP_START_SECONDS;
    return { kind: 'sync', load: false, at: undefined, rate: chasing ? paceRate(gap) : 1, playing, catchingUp: chasing };
}
