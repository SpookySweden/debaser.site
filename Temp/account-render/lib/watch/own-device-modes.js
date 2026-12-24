"use strict";
/**
 * [ DEVICES ]: how each of your own devices in a room follows this one (Luke, 2026-11-27: "for room syncing, when signed into the
 * same account, allow another option in the top right called devices, which lets you mute devices or disable influence over them
 * from the device you are currently acting on, to sync with them or to sync them to you"). SPEC-room-devices.md.
 *
 * Each open tab is a device with an id of its own (a browser keeps a short list of them, and an open tab holds one by a lock, so a
 * tab closed and opened again on the laptop is the laptop again). What it was told about your other devices is kept in its own
 * browser storage until you change it (his answer, "Until you change it"): nothing goes to the database. The words between your
 * devices ride the account's own line (`WatchRepository.joinOwnDevices`).
 *
 * The first half has no React and no browser, so a check can drive it; the second is this tab's own book, kept in storage.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.EMPTY_BOOK = void 0;
exports.mirrorMode = mirrorMode;
exports.takesSoundFrom = takesSoundFrom;
exports.playbackRole = playbackRole;
exports.nextStamp = nextStamp;
exports.chooseMode = chooseMode;
exports.hearMode = hearMode;
exports.hearName = hearName;
exports.guessDeviceName = guessDeviceName;
exports.cleanDeviceName = cleanDeviceName;
exports.readBook = readBook;
exports.EMPTY_BOOK = { name: null, heldMuted: null, devices: {} };
/** The same choice as the other end sees it. */
function mirrorMode(mode) {
    if (mode === 'follows-me')
        return 'i-follow';
    if (mode === 'i-follow')
        return 'follows-me';
    return mode;
}
/** Whether this device takes the sound (volume and mute) from that one: from one it follows, or from any while nothing is chosen. */
function takesSoundFrom(book, deviceId) {
    if (deviceId === null)
        return true;
    const mode = book.devices[deviceId]?.mode ?? null;
    return mode === null || mode === 'i-follow';
}
function playbackRole(book, me, here) {
    let lead = null;
    let own = null;
    for (const id of here) {
        if (id === me)
            continue;
        const record = book.devices[id];
        if (record === undefined || record.mode === null)
            continue;
        if (record.mode === 'i-follow')
            return { role: 'follow', by: id };
        if (record.mode === 'follows-me')
            lead ?? (lead = id);
        if (record.mode === 'apart') {
            if (record.keeper === id)
                own ?? (own = id);
            else if (record.keeper === me)
                lead ?? (lead = id);
        }
    }
    if (own !== null)
        return { role: 'own', by: own };
    if (lead !== null)
        return { role: 'lead', by: lead };
    return { role: 'free', by: null };
}
/** The stamp for a choice made here now: later than anything this pair has held, whatever the two clocks say. */
function nextStamp(book, deviceId, now) {
    return Math.max(now, (book.devices[deviceId]?.modeAt ?? 0) + 1);
}
/** Set (or cleared) on this device for another: kept, stamped so the other end can agree. */
function chooseMode(book, deviceId, mode, keeper, at) {
    const before = book.devices[deviceId] ?? { name: null, mode: null, modeAt: 0, keeper: null };
    return { ...book, devices: { ...book.devices, [deviceId]: { ...before, mode, keeper: mode === 'apart' ? keeper : null, modeAt: at } } };
}
/** Another device's word about this pair, as that device sees it; taken only when it is newer than what this one holds. */
function hearMode(book, from, theirMode, keeper, at) {
    const before = book.devices[from];
    if (before !== undefined && before.modeAt >= at)
        return book;
    return chooseMode(book, from, mirrorMode(theirMode), keeper, at);
}
/** A name another device gave itself. */
function hearName(book, from, name) {
    const before = book.devices[from] ?? { name: null, mode: null, modeAt: 0, keeper: null };
    if (before.name === name)
        return book;
    return { ...book, devices: { ...book.devices, [from]: { ...before, name } } };
}
/** A name for this device from what the browser says of itself: "WINDOWS · EDGE". */
function guessDeviceName(userAgent) {
    const system = /Windows/i.test(userAgent)
        ? 'WINDOWS'
        : /iPhone|iPad|iPod/i.test(userAgent)
            ? 'IOS'
            : /Android/i.test(userAgent)
                ? 'ANDROID'
                : /Mac OS X|Macintosh/i.test(userAgent)
                    ? 'MAC'
                    : /CrOS/i.test(userAgent)
                        ? 'CHROMEBOOK'
                        : /Linux/i.test(userAgent)
                            ? 'LINUX'
                            : 'DEVICE';
    const browser = /Edg\//.test(userAgent)
        ? 'EDGE'
        : /OPR\/|Opera/.test(userAgent)
            ? 'OPERA'
            : /Firefox\//.test(userAgent)
                ? 'FIREFOX'
                : /Chrome\//.test(userAgent)
                    ? 'CHROME'
                    : /Safari\//.test(userAgent)
                        ? 'SAFARI'
                        : 'BROWSER';
    return `${system} · ${browser}`;
}
/** A name typed for a device: capitals, short, plain. */
function cleanDeviceName(typed) {
    const name = typed.replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 24);
    return name.length === 0 ? null : name;
}
const isMode = (value) => value === 'follows-me' || value === 'i-follow' || value === 'apart';
/** A book read back from storage, or the empty one for anything not well-formed. */
function readBook(raw) {
    if (raw === null)
        return exports.EMPTY_BOOK;
    try {
        const parsed = JSON.parse(raw);
        const devices = {};
        if (typeof parsed.devices === 'object' && parsed.devices !== null) {
            for (const [id, value] of Object.entries(parsed.devices)) {
                if (typeof value !== 'object' || value === null)
                    continue;
                const record = value;
                devices[id] = {
                    name: typeof record.name === 'string' ? record.name : null,
                    mode: isMode(record.mode) ? record.mode : null,
                    modeAt: typeof record.modeAt === 'number' ? record.modeAt : 0,
                    keeper: typeof record.keeper === 'string' ? record.keeper : null,
                };
            }
        }
        const held = parsed.heldMuted;
        return {
            name: typeof parsed.name === 'string' ? parsed.name : null,
            heldMuted: typeof held === 'object' && held !== null && typeof held.at === 'number' ? { by: typeof held.by === 'string' ? held.by : null, at: held.at } : null,
            devices,
        };
    }
    catch {
        return exports.EMPTY_BOOK;
    }
}
