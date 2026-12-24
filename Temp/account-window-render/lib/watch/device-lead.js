"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SEEK_SECONDS = void 0;
exports.noteOwnPlayback = noteOwnPlayback;
exports.isOwnPlayback = isOwnPlayback;
exports.forgetOwnPlayback = forgetOwnPlayback;
exports.noteBarFollows = noteBarFollows;
exports.barFollowsAnother = barFollowsAnother;
exports.playbackChanged = playbackChanged;
exports.leadFromChange = leadFromChange;
/** How long a write is remembered: its echo comes back in well under a second, a slow one in a few. */
const REMEMBER_MS = 60000;
/** A write whose row this tab can't know before the answer (a server function): it claims the room's next change for this long. */
const UNKNOWN_MS = 3000;
/** The stores keep the place to the millisecond (`writePlayback` rounds it): a hair more covers the rounding. */
const SAME_SECONDS = 0.002;
/** A place this far from where the room's last write walks to is a seek, not the clock running on. */
exports.SEEK_SECONDS = 1.5;
let sent = [];
function prune(now) {
    sent = sent.filter((write) => now - write.at < REMEMBER_MS);
}
/** Said by a store as it sends a playback write for this tab; `null` for a write whose result it can't know (a server function). */
function noteOwnPlayback(roomId, patch, now = Date.now()) {
    prune(now);
    if (patch === null) {
        sent.push({ roomId, entryId: null, seconds: 0, playing: false, at: now, unknown: true });
        return;
    }
    sent.push({
        roomId,
        entryId: patch.currentEntryId,
        seconds: Math.max(0, Math.round(patch.positionSeconds * 1000) / 1000),
        playing: patch.isPlaying,
        at: now,
        unknown: false,
    });
}
/** Whether the room's playback as it now stands is a write this tab sent. */
function isOwnPlayback(room, now = Date.now()) {
    prune(now);
    return sent.some((write) => write.roomId === room.id &&
        (write.unknown
            ? now - write.at < UNKNOWN_MS
            : write.entryId === room.currentEntryId && write.playing === room.isPlaying && Math.abs(write.seconds - room.positionSeconds) <= SAME_SECONDS));
}
/** For a check: forget every write. */
function forgetOwnPlayback() {
    sent = [];
}
/** Whether this tab's bar is following another of your devices: its keeper (MusicRoomKeeper) says, the room's window asks. */
let barFollows = false;
function noteBarFollows(follows) {
    barFollows = follows;
}
function barFollowsAnother() {
    return barFollows;
}
/**
 * Whether the room's playback really changed between two of its rows: what is on, playing or paused, or a jump. A beat that
 * only says the clock ran on, and a write about something else (a setting, a crown, a new host), is not a change.
 */
function playbackChanged(before, after) {
    if (before.currentEntryId !== after.currentEntryId || before.isPlaying !== after.isPlaying)
        return true;
    // Both stamps are the database's clock, so the walk between them needs no correction for this machine's.
    const gap = Math.max(0, (Date.parse(after.updatedAt) - Date.parse(before.updatedAt)) / 1000);
    const walked = before.isPlaying ? before.positionSeconds + (Number.isFinite(gap) ? gap : 0) : before.positionSeconds;
    return Math.abs(walked - after.positionSeconds) > exports.SEEK_SECONDS;
}
/**
 * What a playback change in your own room says about this device (1A): your own write, it leads; somebody else's, it
 * follows. Null when the change says nothing about who leads: a crown's NEXT taking a picture off is the room's own rule
 * at work, not another of your devices.
 */
function leadFromChange(change) {
    if (change.own)
        return 'lead';
    if (change.pictureTakenOff)
        return null;
    return 'follow';
}
