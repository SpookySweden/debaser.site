"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_PIN_DURATION = exports.PIN_DURATIONS = void 0;
exports.pinDuration = pinDuration;
exports.isPinDurationKey = isPinDurationKey;
exports.pinExpiry = pinExpiry;
exports.isPinLive = isPinLive;
exports.livePins = livePins;
exports.pinForThread = pinForThread;
exports.remainingLabel = remainingLabel;
exports.pinLabel = pinLabel;
exports.pinSummary = pinSummary;
exports.sortThreadsPinnedFirst = sortThreadsPinnedFirst;
exports.pinnedCount = pinnedCount;
exports.PIN_DURATIONS = [
    { key: 'hour', label: '6 HOURS', short: '6H', minutes: 6 * 60 },
    { key: 'day', label: '1 DAY', short: '1D', minutes: 60 * 24 },
    { key: 'week', label: '1 WEEK', short: '1W', minutes: 60 * 24 * 7 },
    { key: 'forever', label: 'FOREVER', short: '∞', minutes: null },
];
/** What the selector offers first: six hours is long enough to be seen, short enough to forget. */
exports.DEFAULT_PIN_DURATION = 'hour';
function pinDuration(key) {
    return exports.PIN_DURATIONS.find((duration) => duration.key === key);
}
function isPinDurationKey(value) {
    return pinDuration(value) !== undefined;
}
/** When a pin taken now with that duration lapses; null for forever. */
function pinExpiry(key, from = new Date()) {
    const duration = pinDuration(key);
    if (duration === undefined || duration.minutes === null)
        return null;
    return new Date(from.getTime() + duration.minutes * 60000).toISOString();
}
/** True while a pin still does something: forever, or not yet run out. */
function isPinLive(pin, at = new Date()) {
    if (pin.expiresAt === null)
        return true;
    return Date.parse(pin.expiresAt) > at.getTime();
}
/** The pins still doing something, newest first. A lapsed pin is simply not here. */
function livePins(pins, at = new Date()) {
    // Tolerant of a store that has never heard of pins - the wire and the board both ask, and a
    // board that cannot order itself is worse than one with nothing pinned.
    return (pins ?? [])
        .filter((pin) => isPinLive(pin, at))
        .sort((left, right) => Date.parse(right.pinnedAt) - Date.parse(left.pinnedAt));
}
/** The live pin on that post, if it has one. */
function pinForThread(pins, threadId, at = new Date()) {
    return livePins(pins, at).find((pin) => pin.threadId === threadId);
}
/** How long a pin has left, in the shortest honest terms. */
function remainingLabel(expiresAt, at = new Date()) {
    const minutes = Math.ceil((Date.parse(expiresAt) - at.getTime()) / 60000);
    if (minutes <= 0)
        return 'EXPIRED';
    if (minutes < 60)
        return `${minutes}M LEFT`;
    const hours = Math.ceil(minutes / 60);
    if (hours < 48)
        return `${hours}H LEFT`;
    return `${Math.ceil(hours / 24)}D LEFT`;
}
/**
 * What a pinned post is stamped with.
 *
 * A pin that never runs out is simply `PINNED` - the badge is there to say why the post is at the
 * top, and "forever" is a duration nobody reading the board needs; the panel is where the length
 * of a pin is stated. A pin with time left says so, because that is information a reader can act
 * on ("this is still the notice of the day").
 */
function pinLabel(pin, at = new Date()) {
    if (pin.expiresAt === null)
        return 'PINNED';
    return `PINNED ${remainingLabel(pin.expiresAt, at)}`;
}
/**
 * The long version, for the panel: who took it, and how long is left.
 *
 * The duration is dropped for a pin that never runs out rather than spelled out - the panel is
 * read by the moderator, who chose it.
 */
function pinSummary(pin, at = new Date()) {
    const who = `BY ${pin.pinnedByName.toUpperCase()}`;
    if (pin.expiresAt === null)
        return who;
    return `${who} :: ${remainingLabel(pin.expiresAt, at)}`;
}
/**
 * The board's order, with the pinned posts lifted to the top.
 *
 * Newest-first is what a board is for - what arrived since you last looked - which is exactly
 * why a pin is worth having: it survives that order without turning it off. Pinned posts lead,
 * the most recently pinned first, and everything else keeps the order it came in with.
 */
function sortThreadsPinnedFirst(threads, pins, at = new Date()) {
    const live = livePins(pins, at);
    if (live.length === 0)
        return threads;
    const rank = new Map(live.map((pin, index) => [pin.threadId, index]));
    return [...threads].sort((left, right) => {
        const leftRank = rank.get(left.id);
        const rightRank = rank.get(right.id);
        if (leftRank === undefined && rightRank === undefined)
            return 0;
        if (leftRank === undefined)
            return 1;
        if (rightRank === undefined)
            return -1;
        return leftRank - rightRank;
    });
}
/** How many posts are pinned right now, for the panel's count and the wire's summary. */
function pinnedCount(pins, at = new Date()) {
    return livePins(pins, at).length;
}
