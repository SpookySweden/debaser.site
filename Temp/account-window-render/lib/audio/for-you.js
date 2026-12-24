"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RADIO_ROUND = exports.POPULAR_LINE = exports.REPEAT_FROM = exports.POPULARITY = exports.ORBIT_PEOPLE = exports.ROW_SIZE = void 0;
exports.whyLine = whyLine;
exports.mainReason = mainReason;
exports.forYou = forYou;
exports.isEmpty = isEmpty;
exports.mockCloseness = mockCloseness;
exports.radioRound = radioRound;
exports.liveFor = liveFor;
/** Items per row. */
exports.ROW_SIZE = 8;
/** People with a row of their own. */
exports.ORBIT_PEOPLE = 4;
/** What one all-site play is worth beside one play by somebody close (closeness starts at 1). */
exports.POPULARITY = 0.1;
/** ON REPEAT starts at two plays: one listen is not a habit. */
exports.REPEAT_FROM = 2;
const PHRASE = {
    replies: 'YOU TRADE REPLIES WITH',
    messages: 'YOU MESSAGE',
    together: 'YOU LISTEN WITH',
    visits: 'YOU SWAP PROFILE VISITS WITH',
};
/** `PLAYED BY 3 PEOPLE YOU TRADE REPLIES WITH`, `PLAYED BY SOMEONE YOU MESSAGE`. */
function whyLine(reason, people) {
    return `PLAYED BY ${people === 1 ? 'SOMEONE' : `${people} PEOPLE`} ${PHRASE[reason]}`;
}
exports.POPULAR_LINE = 'POPULAR ON THE SITE';
/** The kind of closeness that weighs most, the way the database picks it (ties: replies, messages, together, visits). */
function mainReason(parts) {
    const order = ['replies', 'messages', 'together', 'visits'];
    return order.reduce((best, reason) => (parts[reason] > parts[best] ? reason : best), order[0]);
}
function scorePick(key, name, sub, songs, played, mine) {
    const people = new Map();
    let site = 0;
    let own = 0;
    for (const song of songs) {
        const yours = mine.get(song.track.src) ?? 0;
        // Your own plays are not the site's taste: a song only you play is not POPULAR ON THE SITE.
        site += Math.max(0, song.plays - yours);
        own += yours;
        for (const part of played.get(song.track.src) ?? []) {
            const sum = people.get(part.person) ?? { ...part, plays: 0, weight: 0 };
            sum.plays += part.plays;
            sum.weight += part.weight;
            people.set(part.person, sum);
        }
    }
    const ranked = [...people.values()].sort((a, b) => b.weight - a.weight || a.person.localeCompare(b.person));
    const raw = ranked.reduce((total, part) => total + part.weight, 0) + exports.POPULARITY * site;
    if (raw <= 0)
        return null;
    let why = exports.POPULAR_LINE;
    if (ranked.length > 0) {
        const byReason = { replies: 0, messages: 0, together: 0, visits: 0 };
        for (const part of ranked)
            byReason[part.reason] += part.weight;
        const reason = mainReason(byReason);
        why = whyLine(reason, ranked.filter((part) => part.reason === reason).length);
    }
    return {
        key,
        name,
        sub,
        songs,
        faces: ranked.slice(0, 3).map((part) => ({ personId: part.person, plays: part.plays })),
        more: Math.max(0, ranked.length - 3),
        why,
        score: raw / (1 + own),
    };
}
const byScore = (a, b) => b.score - a.score || a.name.localeCompare(b.name);
/**
 * The FOR YOU rows. `songs` is every song VANITY knows (`vanitySongs`, with all-site plays); `rows` is
 * `music_for_you`; `mine` is the reader's own plays, uncapped; `barred` their barred file addresses.
 */
function forYou(input) {
    const { mine, barred, selfId } = input;
    const songs = input.songs.filter((song) => !barred.has(song.track.src));
    const known = new Map(songs.map((song) => [song.track.src, song]));
    const rows = input.rows.filter((row) => row.personId !== selfId && row.plays > 0 && row.closeness > 0 && known.has(row.src));
    const played = new Map();
    for (const row of rows) {
        const list = played.get(row.src) ?? [];
        list.push({ person: row.personId, reason: row.reason, plays: row.plays, weight: row.closeness * row.plays });
        played.set(row.src, list);
    }
    const pool = songs
        .map((song) => scorePick(song.track.src, song.track.title, song.artist, [song], played, mine))
        .filter((pick) => pick !== null)
        .sort(byScore);
    const songPicks = pool.slice(0, exports.ROW_SIZE);
    const grouped = (keyOf, nameOf) => {
        const groups = new Map();
        for (const song of songs) {
            const key = keyOf(song);
            if (key === null)
                continue;
            groups.set(key, [...(groups.get(key) ?? []), song]);
        }
        return [...groups.entries()]
            .map(([key, list]) => scorePick(key, ...nameOf(list[0]), list, played, mine))
            .filter((pick) => pick !== null)
            .sort(byScore)
            .slice(0, exports.ROW_SIZE);
    };
    // Keys as `vanity.ts` makes them (case-blind), so a pick opens the same artist or album page.
    const artists = grouped((song) => song.artist.toUpperCase(), (song) => [song.artist, '']);
    const albums = grouped((song) => (song.album === null ? null : `${song.artist.toUpperCase()}/${song.album.toUpperCase()}`), (song) => [song.album ?? '', song.artist]);
    const onRepeat = songs
        .filter((song) => (mine.get(song.track.src) ?? 0) >= exports.REPEAT_FROM)
        .sort((a, b) => (mine.get(b.track.src) ?? 0) - (mine.get(a.track.src) ?? 0) || a.track.title.localeCompare(b.track.title))
        .slice(0, exports.ROW_SIZE);
    const people = new Map();
    for (const row of rows) {
        const person = people.get(row.personId) ?? { closeness: row.closeness, reason: row.reason, songs: [] };
        person.songs.push({ song: known.get(row.src), plays: row.plays });
        people.set(row.personId, person);
    }
    const orbits = [...people.entries()]
        .sort(([a, x], [b, y]) => y.closeness - x.closeness || a.localeCompare(b))
        .slice(0, exports.ORBIT_PEOPLE)
        .map(([personId, person]) => ({
        personId,
        reason: person.reason,
        songs: person.songs
            .sort((a, b) => b.plays - a.plays || a.song.track.title.localeCompare(b.song.track.title))
            .slice(0, exports.ROW_SIZE)
            .map((entry) => entry.song),
    }));
    return { songs: songPicks, artists, albums, onRepeat, orbits, pool };
}
function isEmpty(picks) {
    return picks.songs.length + picks.artists.length + picks.albums.length + picks.onRepeat.length + picks.orbits.length === 0;
}
/**
 * Closeness the way `music_for_you` weighs it, for the mock (which only knows visits and listening
 * along): together = minutes / 5 (at most 3 hours a session), visits x1 (at most 20 each way).
 */
function mockCloseness(parts) {
    const together = parts.followMinutes.reduce((total, minutes) => total + Math.min(Math.max(minutes, 0), 180), 0) / 5;
    const visits = parts.visits.reduce((total, count) => total + Math.min(count, 20), 0);
    const weights = { replies: 0, messages: 0, together, visits };
    return { closeness: together + visits, reason: mainReason(weights) };
}
/** Songs PLAY FOR YOU adds at a time, when its queue runs low. */
exports.RADIO_ROUND = 5;
/**
 * The next songs for PLAY FOR YOU: drawn from the pool weighted by score (a better pick comes up more
 * often, a weak one still can), each once per round, never one in `avoid` (barred, or played lately)
 * unless the pool has nothing else. `random` is passed in so a check can pin it.
 */
function radioRound(pool, avoid, random, size = exports.RADIO_ROUND) {
    const fresh = pool.filter((pick) => !avoid.has(pick.key) && pick.score > 0);
    const left = fresh.length > 0 ? [...fresh] : pool.filter((pick) => pick.score > 0);
    const round = [];
    while (round.length < size && left.length > 0) {
        const total = left.reduce((sum, pick) => sum + pick.score, 0);
        let target = random() * total;
        let index = 0;
        while (index < left.length - 1 && target >= left[index].score) {
            target -= left[index].score;
            index += 1;
        }
        round.push(left[index]);
        left.splice(index, 1);
    }
    return round;
}
/**
 * Live faces: the broadcast a face's person is playing right now, when it is one of this item's songs
 * (`srcs`; null for "anything", the orbit heading). Only live broadcasts count - a paused or silent one
 * is not "playing right now". Private queues never reach the reader at all.
 */
function liveFor(live, personId, srcs) {
    return live.find((queue) => queue.userId === personId && (srcs === null || srcs.has(queue.trackId))) ?? null;
}
