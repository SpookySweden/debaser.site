"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_ACCOUNT_MARKS = exports.MAX_SETTINGS_LENGTH = exports.MAX_VALUE_LENGTH = exports.DEFAULT_MADE = exports.MADE_KINDS = void 0;
exports.parseAccountSettings = parseAccountSettings;
exports.settingsForSaving = settingsForSaving;
exports.valuesAfterSignIn = valuesAfterSignIn;
exports.storageKeyOf = storageKeyOf;
exports.parseReadMarks = parseReadMarks;
exports.mergeReadMarks = mergeReadMarks;
exports.sameMarks = sameMarks;
const settings_bus_1 = require("./settings-bus");
exports.MADE_KINDS = [
    { kind: 'drawings', label: 'DRAWINGS', line: 'A DRAWING YOU PUT ON THE ART SHELF' },
    { kind: 'characters', label: 'CHARACTERS', line: 'A CHARACTER YOU SHOW ON YOUR PROFILE' },
    { kind: 'files', label: 'FILES', line: 'A FILE YOU ADD TO /FILES' },
    { kind: 'tracks', label: 'TRACKS', line: 'A TRACK YOU PUT ON THE MUSIC SHELF' },
    { kind: 'letters', label: 'PUBLIC LETTERS', line: 'A LETTER YOU MAKE PUBLIC' },
];
/** Every switch on by default (M1A: "on by default for things that are already public"). */
exports.DEFAULT_MADE = { drawings: true, characters: true, files: true, tracks: true, letters: true };
/** One setting's stored text longer than this is not a choice, it is junk: left out. */
exports.MAX_VALUE_LENGTH = 1500;
/** The whole row stays well under the table's 8 KB check. */
exports.MAX_SETTINGS_LENGTH = 6000;
/** A row as the database or the mock holds it, read defensively: anything unrecognised is dropped, a missing switch is on. */
function parseAccountSettings(raw) {
    const keys = {};
    const made = { ...exports.DEFAULT_MADE };
    if (typeof raw !== 'object' || raw === null)
        return { keys, made };
    const row = raw;
    if (typeof row.keys === 'object' && row.keys !== null) {
        for (const name of settings_bus_1.SYNCED_NAMES) {
            const value = row.keys[name];
            if (typeof value === 'string' && value.length <= exports.MAX_VALUE_LENGTH)
                keys[name] = value;
        }
    }
    if (typeof row.made === 'object' && row.made !== null) {
        for (const { kind } of exports.MADE_KINDS) {
            if (row.made[kind] === false)
                made[kind] = false;
        }
    }
    return { keys, made };
}
/**
 * What is saved: the settings in a fixed order, so the same choices are always the same text (a save that changes nothing
 * is skipped by comparing it). Over the size cap, the last settings in the list are left out until it fits.
 */
function settingsForSaving(settings) {
    const keys = {};
    for (const name of settings_bus_1.SYNCED_NAMES) {
        const value = settings.keys[name];
        if (typeof value === 'string' && value.length <= exports.MAX_VALUE_LENGTH)
            keys[name] = value;
    }
    const made = { ...exports.DEFAULT_MADE };
    for (const { kind } of exports.MADE_KINDS)
        made[kind] = settings.made[kind] !== false;
    const body = { keys, made };
    const names = Object.keys(keys);
    while (JSON.stringify(body).length > exports.MAX_SETTINGS_LENGTH && names.length > 0) {
        delete keys[names.pop()];
    }
    return body;
}
/**
 * On sign-in (F2A): the account's choices win, except a setting the reader changed while the account was still being read
 * (their press is newer). A setting the account has never saved keeps the browser's value, so a first sign-in after this
 * ships wipes nobody's look.
 */
function valuesAfterSignIn(account, browser, changedMeanwhile) {
    const out = { ...browser };
    for (const name of settings_bus_1.SYNCED_NAMES) {
        const value = account[name];
        if (value !== undefined && !changedMeanwhile.has(name))
            out[name] = value;
    }
    return out;
}
/** The storage key of each synced setting, for code that writes the browser's copy. */
function storageKeyOf(name) {
    return settings_bus_1.SYNCED_KEYS[name];
}
/* Read marks ------------------------------------------------------------------------------------------------------- */
const LOOKS_LIKE_AN_INSTANT = /^\d{4}-\d\d-\d\d[T ]\d\d:\d\d/;
/** How many marks the account keeps: the same few hundred the browser keeps (`../forum/read-state.ts`). */
exports.MAX_ACCOUNT_MARKS = 300;
/** `user_settings.read_marks`, read defensively: only post id -> instant survives. */
function parseReadMarks(raw) {
    const out = {};
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
        return out;
    for (const [id, at] of Object.entries(raw)) {
        if (id.length === 0 || id.length > 200 || typeof at !== 'string' || !LOOKS_LIKE_AN_INSTANT.test(at))
            continue;
        out[id] = at;
    }
    return out;
}
const instant = (value) => {
    const parsed = Date.parse(value.includes(' ') ? value.replace(' ', 'T') : value);
    return Number.isNaN(parsed) ? 0 : parsed;
};
/**
 * Two machines' marks as one (F1B): for each post the later opening wins, so NEW goes quiet on both once it was opened on
 * either. The newest `max` are kept, the oldest go first.
 */
function mergeReadMarks(left, right, max = exports.MAX_ACCOUNT_MARKS) {
    const merged = { ...left };
    for (const [id, at] of Object.entries(right)) {
        const held = merged[id];
        if (held === undefined || instant(at) > instant(held))
            merged[id] = at;
    }
    const entries = Object.entries(merged);
    if (entries.length <= max)
        return merged;
    return Object.fromEntries(entries.sort((a, b) => instant(b[1]) - instant(a[1])).slice(0, max));
}
/** Whether two sets of marks say the same thing (a save that would change nothing is skipped). */
function sameMarks(left, right) {
    const leftIds = Object.keys(left);
    if (leftIds.length !== Object.keys(right).length)
        return false;
    return leftIds.every((id) => right[id] === left[id]);
}
