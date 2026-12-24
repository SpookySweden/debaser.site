"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LOG_FILTERS = exports.dayKey = void 0;
exports.samePlay = samePlay;
exports.logStamp = logStamp;
exports.clockOf = clockOf;
exports.foldLog = foldLog;
exports.sessionHow = sessionHow;
exports.howMark = howMark;
exports.howLine = howLine;
exports.passes = passes;
exports.placeOf = placeOf;
const icons_1 = require("../ui/icons");
const types_1 = require("./types");
/**
 * HISTORY's arithmetic (SPEC-history.md), kept pure so a check can hold it: the same play pressed again, the log folded
 * into day headings and room sessions, and the words and marks each line wears. No React, no storage.
 */
/**
 * True when `note` is the same play as `last`: the same thing, reached the same way, in the same room, within 60 s; or
 * the same room queue row within 6 hours (a reload, or coming back to a room, mid-play: the room says it is one play).
 */
function samePlay(last, note, now) {
    if (last === undefined)
        return false;
    if (note.queueEntryId && last.queueEntryId === note.queueEntryId)
        return now - Date.parse(last.playedAt) < types_1.SAME_ROW_MS;
    return (last.kind === note.kind &&
        last.ref === note.ref &&
        last.how === note.how &&
        (last.roomId ?? null) === (note.roomId ?? null) &&
        now - Date.parse(last.playedAt) < types_1.SAME_PLAY_MS);
}
const DAY_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const two = (value) => String(value).padStart(2, '0');
const dayKey = (at) => `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
exports.dayKey = dayKey;
/** A day heading as a log stamp: `LOG 17.11 · TODAY`, `LOG 16.11 · YESTERDAY`, `LOG 14.11 · FRI`, `LOG 03.10.25` another year. */
function logStamp(at, now) {
    const sameYear = at.getFullYear() === now.getFullYear();
    const date = `${two(at.getDate())}.${two(at.getMonth() + 1)}${sameYear ? '' : `.${String(at.getFullYear()).slice(-2)}`}`;
    const today = (0, exports.dayKey)(now);
    const yesterday = (0, exports.dayKey)(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    const key = (0, exports.dayKey)(at);
    if (key === today)
        return `LOG ${date} · TODAY`;
    if (key === yesterday)
        return `LOG ${date} · YESTERDAY`;
    return sameYear ? `LOG ${date} · ${DAY_NAMES[at.getDay()]}` : `LOG ${date}`;
}
/** The time a line wears, on the reader's own clock: `14:02`. */
function clockOf(at) {
    const time = new Date(at);
    return Number.isNaN(time.getTime()) ? '--:--' : `${two(time.getHours())}:${two(time.getMinutes())}`;
}
/**
 * The log folded for the window: day headings, newest first, and inside each day the plays, with plays in a row in the
 * same room (less than 30 minutes apart) folded into one session. A lone room play stays a plain line. A session never
 * crosses midnight: each day is read on its own.
 */
function foldLog(plays, now) {
    const sorted = [...plays].sort((a, b) => Date.parse(b.playedAt) - Date.parse(a.playedAt));
    const days = [];
    for (const play of sorted) {
        const at = new Date(play.playedAt);
        const key = (0, exports.dayKey)(at);
        let day = days[days.length - 1];
        if (day === undefined || day.key !== key) {
            day = { key, stamp: logStamp(at, now), entries: [] };
            days.push(day);
        }
        const last = day.entries[day.entries.length - 1];
        const lastPlay = last === undefined ? undefined : last.kind === 'play' ? last.play : last.plays[last.plays.length - 1];
        const joins = play.roomId !== null &&
            sessionHow(play.how) &&
            lastPlay !== undefined &&
            sessionHow(lastPlay.how) &&
            lastPlay.roomId === play.roomId &&
            Date.parse(lastPlay.playedAt) - Date.parse(play.playedAt) < types_1.SESSION_GAP_MS;
        if (joins && last !== undefined) {
            if (last.kind === 'session')
                last.plays.push(play);
            else
                day.entries[day.entries.length - 1] = { kind: 'session', key: `s:${last.play.id}`, roomId: play.roomId, plays: [last.play, play] };
        }
        else {
            day.entries.push({ kind: 'play', play });
        }
    }
    return days;
}
/**
 * A play the room itself put on: somebody's room, or your own queue moving on. Only these make sessions and fold to the
 * room's queue; a play from a letter, a post or MEDIA keeps its own line even though it, too, played in your room.
 */
function sessionHow(how) {
    return how === 'room' || how === 'own_queue';
}
/** The text-character mark for how a play reached you (SPEC-history.md's table). No drawn icons. */
function howMark(play) {
    switch (play.how) {
        case 'yourself':
            return play.kind === 'video' ? icons_1.ICON_MEDIA : play.kind === 'book' ? icons_1.ICON_READ : icons_1.ICON_MUSIC;
        case 'own_queue':
        case 'playlist':
            return icons_1.ICON_LOOP;
        case 'room':
            return icons_1.ICON_LIVE;
        case 'letter':
            return icons_1.ICON_COMMS;
        case 'comment':
            return '✎';
        case 'post':
            return icons_1.ICON_FORUM;
        case 'profile':
            return icons_1.ICON_USERS;
        case 'reader':
            return icons_1.ICON_READ;
        default:
            return '?';
    }
}
const upper = (value) => value.trim().toUpperCase();
/** "ADDED BY JO", "ADDED BY YOU", or "ADDED BY SOMEONE" for an account that has gone. */
function addedByWords(play, me) {
    if (play.addedBy !== null && play.addedBy === me)
        return 'ADDED BY YOU';
    const name = upper(play.addedByName);
    return name === '' ? 'ADDED BY SOMEONE' : `ADDED BY ${name}`;
}
/** The how line: `IN MIA'S ROOM · ADDED BY JO`, `FROM A LETTER BY MIA`, `YOU PLAYED IT · FROM MEDIA`. */
function howLine(play, me) {
    const where = upper(play.whereLabel);
    const name = upper(play.addedByName) || 'SOMEONE';
    switch (play.how) {
        case 'yourself':
            return where === '' ? 'YOU PLAYED IT' : `YOU PLAYED IT · FROM ${where}`;
        case 'own_queue':
            return 'YOUR QUEUE · ADDED BY YOU';
        case 'room':
            return `IN ${where || 'A ROOM'} · ${addedByWords(play, me)}`;
        case 'letter':
            return `FROM A LETTER BY ${name}`;
        case 'comment':
            return `FROM A COMMENT BY ${name}`;
        case 'post':
            return `FROM A POST BY ${name}`;
        case 'profile':
            return `ON ${name === 'SOMEONE' ? 'A' : `${name}'S`} PROFILE`;
        case 'playlist':
            return `FROM ${name === 'SOMEONE' ? 'A' : `${name}'S`} PLAYLIST`;
        case 'reader':
            return 'READ IN THE READER';
        default:
            return 'HOW: NOT RECORDED';
    }
}
exports.LOG_FILTERS = [
    { key: 'all', label: 'ALL' },
    { key: 'music', label: 'MUSIC' },
    { key: 'video', label: 'VIDEO' },
    { key: 'books', label: 'BOOKS' },
    { key: 'rooms', label: 'ROOMS' },
    { key: 'letters', label: 'LETTERS' },
];
const KIND_OF = { music: 'song', video: 'video', books: 'book' };
const HOW_OF = { rooms: ['room', 'own_queue'], letters: ['letter'] };
function passes(play, filter) {
    if (filter === 'all')
        return true;
    const kind = KIND_OF[filter];
    if (kind !== undefined)
        return play.kind === kind;
    if (filter === 'rooms')
        return play.roomId !== null || (HOW_OF.rooms ?? []).includes(play.how);
    return (HOW_OF[filter] ?? []).includes(play.how);
}
/** `3:07` for a place in seconds, or null when there is none worth showing. */
function placeOf(seconds) {
    if (seconds === null || !Number.isFinite(seconds) || seconds < 1)
        return null;
    const whole = Math.floor(seconds);
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor((whole % 3600) / 60);
    return hours > 0 ? `${hours}:${two(minutes)}:${two(whole % 60)}` : `${minutes}:${two(whole % 60)}`;
}
