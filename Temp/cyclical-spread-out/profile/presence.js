"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRESENCE_AWAY_MS = exports.PRESENCE_TICK_MS = exports.PRESENCE_HEARTBEAT_MS = exports.PRESENCE_ONLINE_WINDOW_MS = void 0;
exports.tabState = tabState;
exports.mergeLiveStates = mergeLiveStates;
exports.presenceStatus = presenceStatus;
exports.presenceDotColour = presenceDotColour;
exports.presenceLabel = presenceLabel;
exports.presenceLine = presenceLine;
const themes_1 = require("../ui/themes");
const name_colours_1 = require("./name-colours");
const relative_time_1 = require("../ui/relative-time");
/** Without the live room: a heartbeat inside this window means the site is open. */
exports.PRESENCE_ONLINE_WINDOW_MS = 2 * 60 * 1000;
/** How often an open tab stamps `last_seen_at`. */
exports.PRESENCE_HEARTBEAT_MS = 60 * 1000;
/** How often the dots recheck the clock, so "12 MINUTES AGO" keeps up and the fallback ages out. */
exports.PRESENCE_TICK_MS = 30 * 1000;
/**
 * A tab unused this long is away (List 4, 2026-11-16, Luke: "make the yellow "away" signal, take 40 minutes to kick in,
 * unless the site is closed completely"): no mouse, key or touch, in front or in the background alike. It was 30 seconds
 * in the background and 5 minutes untouched in front. A closed site leaves the live room and is red at once, as before.
 */
exports.PRESENCE_AWAY_MS = 40 * 60 * 1000;
/** A tab's state from how long it has gone unused (touched, or brought to the front or sent behind, resets it). */
function tabState(unusedMs) {
    return unusedMs >= exports.PRESENCE_AWAY_MS ? 'away' : 'active';
}
/**
 * Folds every tab in the room into one state per account: any tab in use makes the account active.
 */
function mergeLiveStates(entries) {
    const merged = {};
    for (const { userId, state } of entries) {
        if (merged[userId] !== 'active')
            merged[userId] = state;
    }
    return merged;
}
/**
 * The dot's state.
 *
 * With the live room connected it alone decides: in the room and in use is green, in the room but idle
 * is yellow, not in the room is red. Without it (still connecting, or Realtime unreachable) the stored
 * record decides on the clock - a tab closed without a goodbye leaves `online` true behind it, and a
 * record that old is not online any more. The fallback never says away: only a tab can know that.
 */
function presenceStatus(record, now, live = null, userId = record?.userId) {
    if (live !== null) {
        const state = userId === undefined ? undefined : live[userId];
        if (state === 'active')
            return 'online';
        if (state === 'away')
            return 'away';
        return 'offline';
    }
    if (record === undefined)
        return 'offline';
    const seen = Date.parse(record.lastSeenAt);
    if (Number.isNaN(seen))
        return 'offline';
    return record.online && now - seen <= exports.PRESENCE_ONLINE_WINDOW_MS ? 'online' : 'offline';
}
/** The lamp's colour: three of the eight dyes (Emerald / Daffodil / Rose). */
function presenceDotColour(status) {
    switch (status) {
        case 'online':
            return (0, name_colours_1.nameColourHex)('emerald') ?? themes_1.DYES.emerald;
        case 'away':
            return (0, name_colours_1.nameColourHex)('daffodil') ?? themes_1.DYES.daffodil;
        default:
            return (0, name_colours_1.nameColourHex)('rose') ?? themes_1.DYES.rose;
    }
}
/** Plain words for the tooltip and the profile's status line. */
function presenceLabel(status) {
    switch (status) {
        case 'online':
            return 'ONLINE NOW';
        case 'away':
            return 'AWAY';
        default:
            return 'OFFLINE';
    }
}
/**
 * The one line a lamp is read as: whether they are here, and if not, how long ago.
 *
 * `presenceLabel` is the short form - the lamp's own two or three words, for an aria-label or a
 * legend - and this is the sentence a tooltip or a status bar carries. A relative reading replaced the
 * absolute `LAST SEEN 2026-09-21 11:00` stamp because that is the question actually being asked of a
 * name ("are they about?"), and because a UTC stamp is not an answer to it for a reader in another
 * time zone. An account with no record at all is the one case relative time cannot phrase: nobody has
 * ever heard from them, so it says that instead.
 *
 * `now` defaults to the clock at call time, which is what a tooltip wants: a row that is redrawn when
 * presence changes (`PRESENCE_TICK_MS`) re-reads it, so the number keeps up without an interval of
 * its own on every row of a directory.
 */
function presenceLine(status, record, now = Date.now()) {
    if (status !== 'offline')
        return presenceLabel(status);
    if (record === undefined)
        return 'NEVER SEEN';
    return `LAST ONLINE ${(0, relative_time_1.relativeTime)(record.lastSeenAt, now)}`;
}
