"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TOP_FACES = exports.SONG_FACES = void 0;
exports.hasMirror = hasMirror;
exports.mirror = mirror;
/** Faces per song. */
exports.SONG_FACES = 3;
/** Faces across all songs. */
exports.TOP_FACES = 5;
function faces(byPerson, limit) {
    const ranked = [...byPerson.entries()]
        .map(([personId, plays]) => ({ personId, plays }))
        .sort((a, b) => b.plays - a.plays || a.personId.localeCompare(b.personId));
    return { faces: ranked.slice(0, limit), more: Math.max(0, ranked.length - limit) };
}
/** True when this reader filed at least one song: the only time the MIRROR tab is shown. */
function hasMirror(songs, selfId) {
    return selfId !== null && songs.some((song) => song.uploaderId === selfId);
}
function mirror(songs, rows, selfId) {
    const own = selfId === null ? [] : songs.filter((song) => song.uploaderId === selfId);
    const ownSrcs = new Set(own.map((song) => song.track.src));
    const perSong = new Map();
    const overall = new Map();
    let total = 0;
    for (const row of rows) {
        if (!ownSrcs.has(row.src) || row.plays <= 0)
            continue;
        const entry = perSong.get(row.src) ?? { plays: 0, people: new Map() };
        entry.plays += row.plays;
        total += row.plays;
        // The uploader never sees their own face, whatever the source of the row says.
        if (row.listenerId !== null && row.listenerId !== selfId) {
            entry.people.set(row.listenerId, (entry.people.get(row.listenerId) ?? 0) + row.plays);
            overall.set(row.listenerId, (overall.get(row.listenerId) ?? 0) + row.plays);
        }
        perSong.set(row.src, entry);
    }
    const list = own
        .map((song) => {
        const entry = perSong.get(song.track.src);
        return { song: { ...song, plays: entry?.plays ?? 0 }, ...faces(entry?.people ?? new Map(), exports.SONG_FACES) };
    })
        .sort((a, b) => b.song.plays - a.song.plays || a.song.track.title.localeCompare(b.song.track.title));
    const top = faces(overall, exports.TOP_FACES);
    return { songs: list, total, top: top.faces, more: top.more };
}
