"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FILE_ITEM = exports.MUSIC_ROOM_GONE_SECONDS = void 0;
exports.roomRowState = roomRowState;
exports.listedRooms = listedRooms;
exports.goPublicPlan = goPublicPlan;
exports.upNextFromRoom = upNextFromRoom;
exports.frontPosition = frontPosition;
exports.playedSinceCleared = playedSinceCleared;
exports.storedListName = storedListName;
exports.storedListItems = storedListItems;
exports.listThings = listThings;
exports.listLinks = listLinks;
const songs_1 = require("./songs");
const rules_1 = require("./rules");
/**
 * Music rooms (SPEC-music-queues.md): a music broadcast is a stream room whose queue plays songs. Pure.
 *
 * GO PUBLIC opens your one music room, kept for good, from what your player has on and your up-next;
 * switching it off leaves the room's queue as your up-next. The QUEUES tab lists every live room, music
 * and video alike.
 */
/** A public music room drops off the QUEUES list once its host has been quiet this long; it is kept. */
exports.MUSIC_ROOM_GONE_SECONDS = 30 * 60;
function roomRowState(room, now) {
    if ((0, rules_1.roomAgeSeconds)(room, now) > rules_1.ROOM_QUIET_SECONDS)
        return 'silent';
    return room.isPlaying ? 'live' : 'paused';
}
/**
 * The rooms the QUEUES tab lists: live video streams, and public music rooms whose host wrote in the last
 * half hour. Live first, then paused, then silent, each newest-started first, so a row does not jump about
 * on every heartbeat.
 */
function listedRooms(rooms, now) {
    const rank = { live: 0, paused: 1, silent: 2 };
    return rooms
        .filter(({ room }) => room.endedAt !== null
        ? false
        : room.origin === 'music'
            ? // A live main room (SPEC-rooms-perpetual.md) keeps the host's beat: off the lists after 90 quiet seconds, as a stream.
                room.isPublic && (0, rules_1.roomAgeSeconds)(room, now) <= rules_1.ROOM_QUIET_SECONDS
            : (0, rules_1.roomIsLive)(room, now))
        .sort((a, b) => rank[roomRowState(a.room, now)] - rank[roomRowState(b.room, now)] ||
        b.room.startedAt.localeCompare(a.room.startedAt) ||
        a.room.id.localeCompare(b.room.id));
}
/**
 * What GO PUBLIC writes into a kept room: the song your player has on, slotted in as playing unless the room
 * is already on that song; then your up-next, onto the end, leaving out what already waits in the queue.
 * Nothing is taken out: the kept queue, additions and crowns stay as they were.
 */
function goPublicPlan(queue, currentEntry, playing, upNext) {
    const onAlready = playing !== null && currentEntry?.link?.url === playing.url;
    const waiting = new Set((0, rules_1.upcoming)([...queue]).flatMap((entry) => (entry.link === null ? [] : [entry.link.url])));
    const append = [];
    for (const link of upNext) {
        if (waiting.has(link.url))
            continue;
        waiting.add(link.url);
        append.push(link);
    }
    return { slot: playing === null || onAlready ? null : playing, append };
}
/** Switching public off: the room's songs still to play, in order, become your up-next (videos stay in the room). */
function upNextFromRoom(queue) {
    return (0, rules_1.upcoming)([...queue]).flatMap((entry) => ((0, songs_1.isSongLink)(entry.link) ? [entry.link] : []));
}
/* --- off-queue plays (step 3) --------------------------------------------------------------------- */
/**
 * PLAY NEXT into a room: a place ahead of everything still queued. Places only order what is still to play, so
 * one below the lowest is enough (they may go below zero).
 */
function frontPosition(queue) {
    const waiting = (0, rules_1.upcoming)([...queue]);
    return waiting.length === 0 ? 0 : Math.min(...waiting.map((entry) => entry.position)) - 1;
}
/* --- store and start blank (step 3) ----------------------------------------------------------------- */
/** What the queue window shows as played: every play since STORE AND START BLANK, and always what is on now. */
function playedSinceCleared(read) {
    const cleared = read.room.clearedAt;
    return (0, rules_1.playOrder)([...read.queue]).filter((entry) => cleared === null || entry.id === read.room.currentEntryId || (entry.playedAt !== null && entry.playedAt > cleared));
}
/** The name SAVE AS PLAYLIST offers: the day and time, as a list name is short (40 characters). */
function storedListName(at) {
    const two = (value) => String(value).padStart(2, '0');
    return `QUEUE ${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())} ${two(at.getHours())}:${two(at.getMinutes())}`;
}
/** One of the site's own files in a playlist: held by the file, never by a copy of its address. */
exports.FILE_ITEM = 'file:';
/**
 * A queue as a playlist (SPEC-rooms-queues.md, phase 4: "a playlist is a saved queue"): what is on, then what is
 * still to play, in order, each kept whole (`link`), so a song the shelf no longer holds and a video both come
 * back. `trackIdOf` names a song by the id a playlist keys it on (the shelf's), where the shelf holds it. One of
 * the site's own files is held as `file:<id>`. A thing is in the list once.
 */
function storedListItems(read, trackIdOf, at) {
    const on = read.queue.find((entry) => entry.id === read.room.currentEntryId);
    const rows = [...(on === undefined ? [] : [on]), ...(0, rules_1.upcoming)([...read.queue]).filter((entry) => entry.id !== on?.id)];
    const seen = new Set();
    return rows.flatMap((entry) => {
        const link = entry.link;
        const item = link !== null
            ? { trackId: ((0, songs_1.isSongLink)(link) ? trackIdOf(link) : null) ?? `link:${link.url}`, addedAt: at, link }
            : entry.mediaItemId !== null
                ? { trackId: `${exports.FILE_ITEM}${entry.mediaItemId}`, addedAt: at }
                : null;
        if (item === null || seen.has(item.trackId))
            return [];
        seen.add(item.trackId);
        return [item];
    });
}
/** A playlist as things a queue holds, in its order: each item's own link, its file, or its song from the shelf by id. */
function listThings(items, trackById) {
    return items.flatMap((item) => {
        if (item.link !== undefined)
            return [{ link: item.link }];
        if (item.trackId.startsWith(exports.FILE_ITEM))
            return [{ mediaItemId: item.trackId.slice(exports.FILE_ITEM.length) }];
        const track = trackById(item.trackId);
        return track === undefined ? [] : [{ link: (0, songs_1.songLink)(track) }];
    });
}
/** The links alone (a caller that cannot hold a file). */
function listLinks(items, trackById) {
    return listThings(items, trackById).flatMap((thing) => (thing.link === undefined ? [] : [thing.link]));
}
