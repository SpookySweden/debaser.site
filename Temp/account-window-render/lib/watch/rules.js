"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SEEK_LEAD_MAX_SECONDS = exports.SEEK_SETTLE_MS = exports.ROOM_PASSWORD_MAX = exports.ROOM_TOPIC_MAX = exports.ROOM_NAME_MAX = exports.NOT_ALLOWED = exports.GUEST_NAME_MAX = exports.MESSAGE_MAX_LENGTH = exports.HOLD_BACK_RATE = exports.CATCH_UP_RATE = exports.NUDGE_PER_SECOND = exports.SETTLE_GAP_SECONDS = exports.NEAR_SEEK_EVERY_MS = exports.COARSE_SEEK_GAP_SECONDS = exports.NEAR_SEEK_GAP_SECONDS = exports.SEEK_GAP_SECONDS = exports.TAKE_OVER_RETRY_MS = exports.MAIN_ROOM_TAKE_OVER_MS = exports.TAKE_OVER_QUIET_MS = exports.STALE_CLOSE_SECONDS = exports.ROOM_QUIET_SECONDS = exports.WATCH_HEARTBEAT_MS = void 0;
exports.roomAnnounced = roomAnnounced;
exports.guestNameLooksRight = guestNameLooksRight;
exports.isGuestLabel = isGuestLabel;
exports.calibrateWatchClock = calibrateWatchClock;
exports.watchClockSkewMs = watchClockSkewMs;
exports.resetWatchClock = resetWatchClock;
exports.roomAgeSeconds = roomAgeSeconds;
exports.roomIsLive = roomIsLive;
exports.hostPosition = hostPosition;
exports.playOrder = playOrder;
exports.upcoming = upcoming;
exports.nextToPlay = nextToPlay;
exports.waitingAdditions = waitingAdditions;
exports.queueBlocks = queueBlocks;
exports.upcomingUnits = upcomingUnits;
exports.additionUnits = additionUnits;
exports.seriesRows = seriesRows;
exports.withSeries = withSeries;
exports.currentEntry = currentEntry;
exports.nextPlayIndex = nextPlayIndex;
exports.nextQueuePosition = nextQueuePosition;
exports.queueBadge = queueBadge;
exports.moveInQueue = moveInQueue;
exports.placeInQueue = placeInQueue;
exports.dropSlot = dropSlot;
exports.hasCrown = hasCrown;
exports.queueRights = queueRights;
exports.mayEditRoom = mayEditRoom;
exports.roomPrivacyLabel = roomPrivacyLabel;
exports.cleanRoomWords = cleanRoomWords;
exports.roomShownName = roomShownName;
exports.mayTakeBack = mayTakeBack;
exports.additionsPeople = additionsPeople;
exports.accountsPresent = accountsPresent;
exports.guestsPresent = guestsPresent;
exports.handoverTo = handoverTo;
exports.shouldTakeOver = shouldTakeOver;
exports.viewerStep = viewerStep;
exports.hostMayPublish = hostMayPublish;
exports.refusedByBrowser = refusedByBrowser;
exports.serverRestarted = serverRestarted;
exports.serverElapsed = serverElapsed;
exports.jumpLanded = jumpLanded;
exports.followerJump = followerJump;
exports.formatMediaTime = formatMediaTime;
exports.streamDate = streamDate;
exports.streamThreadTitle = streamThreadTitle;
exports.streamFoldLabel = streamFoldLabel;
exports.streamAnchor = streamAnchor;
exports.streamRoomId = streamRoomId;
exports.isStreamThread = isStreamThread;
/**
 * Watch together's rules, pure so each can be checked without two browsers (SPEC-watch-together.md).
 *
 * **Timing.** The host writes the room on every change and on a heartbeat. Followers read the pair
 * `positionSeconds` + `updatedAt` the way the music follower does (`lib/audio/broadcast.ts`): where the
 * host is now is the position plus the row's age, so the two clocks never have to agree on the hour.
 */
/** How often a live host writes the room, playing or paused: the row's age is also the host's pulse. */
exports.WATCH_HEARTBEAT_MS = 3000;
/**
 * A live room whose host has not written for this long reads as over (the record stops saying LIVE).
 * A minute and a half, not seconds: a paused host in a background tab may be throttled to a beat a minute.
 */
exports.ROOM_QUIET_SECONDS = 90;
/** A room quiet this long is closed by whoever reads it (`watch_close_stale` holds the same 3 minutes). */
exports.STALE_CLOSE_SECONDS = 3 * 60 + 5;
/** The database refuses a take-over until the host has been quiet this long (`watch_take_over`). */
exports.TAKE_OVER_QUIET_MS = 8000;
/** A live main room waits longer before its people take it (SPEC-rooms-perpetual.md, Luke's Q3 A): a reload never loses it. */
exports.MAIN_ROOM_TAKE_OVER_MS = 45000;
/**
 * Whether a room is announced (SPEC-rooms-perpetual.md): a stream room always is; somebody's main room once they press
 * GO LIVE. An announced room keeps the host's beat, can be taken over or handed on, and lights the lists and lamps.
 */
function roomAnnounced(room) {
    return room.origin !== 'music' || room.isPublic;
}
/** How often the longest-present watcher asks to take over while the host is missing from the room. */
exports.TAKE_OVER_RETRY_MS = 2000;
/** Followers jump when they are this far off; inside it they nudge their speed. */
exports.SEEK_GAP_SECONDS = 2;
/**
 * One tidy jump may also close a smaller gap (Luke, 2026-11-28: "Yes, pull them tight (Recommended)"): over 1 s, or over half a
 * second on a player with no fine speeds (YouTube). Only when the last jump is long past, so a slow player is not jumped to and fro.
 */
exports.NEAR_SEEK_GAP_SECONDS = 1;
exports.COARSE_SEEK_GAP_SECONDS = 0.5;
exports.NEAR_SEEK_EVERY_MS = 15000;
/** Inside this nobody is nudged. */
exports.SETTLE_GAP_SECONDS = 0.05;
/** The nudge grows with the gap, up to these: a touch fast to catch up, a touch slow to let the host catch up. */
exports.NUDGE_PER_SECOND = 0.4;
exports.CATCH_UP_RATE = 1.1;
exports.HOLD_BACK_RATE = 0.92;
exports.MESSAGE_MAX_LENGTH = 500;
/** The longest name a guest can pick (SPEC-guests.md). */
exports.GUEST_NAME_MAX = 20;
/** The shape of a guest's name, so the window can say so at once. The database decides for good, names already taken included. */
function guestNameLooksRight(name) {
    return /^[A-Za-z0-9_-][A-Za-z0-9 _-]{0,18}[A-Za-z0-9_-]$/.test(name.trim().replace(/\s+/g, ' '));
}
/** A chat line by a guest: drawn as a plain name, because a guest has no profile to open. */
function isGuestLabel(label) {
    return label.endsWith(' [GUEST]');
}
/** A write the room's rules refused: both stores say it in these words (no database message reaches the screen). */
exports.NOT_ALLOWED = 'NOT ALLOWED: THE STREAM MAY HAVE ENDED, OR ITS HOST OR CROWNS CHANGED.';
/* --- the clock ----------------------------------------------------------------------------------- */
/**
 * How far this device's clock runs ahead of the database's, as best it can be told: each room row that
 * arrives by realtime was written a moment ago, so `now - updatedAt` is the skew plus a little network.
 * The smallest recent reading wins (the `calibrateClock` rule in broadcast.ts).
 */
const skewReadings = [];
function calibrateWatchClock(updatedAt, now) {
    const written = Date.parse(updatedAt);
    if (Number.isNaN(written))
        return;
    const reading = now - written;
    if (Math.abs(reading) > 120000)
        return;
    skewReadings.push(reading);
    if (skewReadings.length > 12)
        skewReadings.shift();
}
function watchClockSkewMs() {
    return skewReadings.length < 2 ? 0 : Math.min(...skewReadings);
}
function resetWatchClock() {
    skewReadings.length = 0;
}
/** Seconds since the host last wrote the room, on the database's clock. */
function roomAgeSeconds(room, now) {
    const written = Date.parse(room.updatedAt);
    return Number.isNaN(written) ? 0 : Math.max(0, (now - watchClockSkewMs() - written) / 1000);
}
/** Live: not ended, and the host has written recently. */
function roomIsLive(room, now) {
    // A person's own room (SPEC-rooms-queues.md) is kept, never ended and never public, and its owner writes only when
    // something changes: no heartbeat says "still here". Whoever joined it by its link follows it from the last write,
    // so it counts as live for as long as it exists.
    if (room.origin === 'music')
        return room.endedAt === null;
    return room.endedAt === null && room.isPublic !== false && roomAgeSeconds(room, now) <= exports.ROOM_QUIET_SECONDS;
}
/**
 * Where the host is now, in seconds of the file: walked forward while playing, held while paused,
 * and never past the end (`duration`, when known) - a host at the end is about to loop or advance.
 */
function hostPosition(room, now, duration) {
    const at = room.isPlaying ? room.positionSeconds + roomAgeSeconds(room, now) : room.positionSeconds;
    const floor = Math.max(0, at);
    return duration !== undefined && Number.isFinite(duration) && duration > 0 ? Math.min(floor, duration) : floor;
}
/* --- the queue ----------------------------------------------------------------------------------- */
/** What has played (and is playing), in the order it played: the forum record's list. */
function playOrder(queue) {
    return queue.filter((entry) => entry.playIndex !== null).sort((a, b) => (a.playIndex ?? 0) - (b.playIndex ?? 0));
}
/**
 * Queue order: the place, then when it was added; inside a series' block (one place, one moment for all its
 * episodes) the episode order. Ties between two adds keep each block together.
 */
function byQueueOrder(a, b) {
    return (a.position - b.position ||
        a.addedAt.localeCompare(b.addedAt) ||
        (a.series?.id ?? '').localeCompare(b.series?.id ?? '') ||
        (a.series?.episode ?? 0) - (b.series?.episode ?? 0) ||
        a.id.localeCompare(b.id));
}
/** What is still to play, in queue order: rows in the queue, never somebody's waiting addition. */
function upcoming(queue) {
    return queue.filter((entry) => entry.inQueue && entry.playedAt === null).sort(byQueueOrder);
}
/**
 * What the host's player starts next, at the end of a video or on SKIP: the next episode of a series' block,
 * then past the block to what follows (SPEC-stream-series.md). Undefined when nothing is queued.
 */
function nextToPlay(queue) {
    return upcoming(queue)[0];
}
/** Additions waiting on people's own lists for a crown to pull them in, oldest first (SPEC-stream-queue.md). */
function waitingAdditions(queue) {
    return queue
        .filter((entry) => !entry.inQueue && entry.playedAt === null)
        .sort((a, b) => a.addedAt.localeCompare(b.addedAt) ||
        (a.series?.id ?? '').localeCompare(b.series?.id ?? '') ||
        (a.series?.episode ?? 0) - (b.series?.episode ?? 0) ||
        a.id.localeCompare(b.id));
}
function queueBlocks(rows) {
    const blocks = [];
    for (const entry of rows) {
        const last = blocks[blocks.length - 1];
        if (entry.series && last?.series && last.series.id === entry.series.id) {
            last.entries.push(entry);
            continue;
        }
        blocks.push({ key: entry.series ? `${entry.series.id}:${entry.id}` : entry.id, series: entry.series ?? null, entries: [entry] });
    }
    return blocks;
}
function unitsOf(rows) {
    const units = [];
    const bySeries = new Map();
    for (const entry of rows) {
        if (!entry.series) {
            units.push({ id: entry.id, series: false, position: entry.position, inQueue: entry.inQueue, entries: [entry] });
            continue;
        }
        const known = bySeries.get(entry.series.id);
        if (known !== undefined) {
            known.entries.push(entry);
            known.position = Math.min(known.position, entry.position);
            continue;
        }
        const unit = { id: entry.series.id, series: true, position: entry.position, inQueue: entry.inQueue, entries: [entry] };
        bySeries.set(entry.series.id, unit);
        units.push(unit);
    }
    return units;
}
/** What is still to play as the units a crown moves, in queue order. */
function upcomingUnits(queue) {
    return unitsOf(upcoming(queue));
}
/** Waiting additions as units: a series added onto a list waits there as one block. */
function additionUnits(entries) {
    return unitsOf(entries);
}
/** The unit a key names among what has not played: a row's id (a lone row, or any episode of a block) or a series' id. */
function unitFor(queue, key) {
    const row = queue.find((entry) => entry.id === key);
    if (row !== undefined && row.playedAt !== null)
        return undefined;
    const seriesId = row === undefined ? key : row.series?.id;
    if (seriesId === undefined)
        return row === undefined ? undefined : unitsOf([row])[0];
    const rows = seriesRows(queue, seriesId).sort(byQueueOrder);
    return rows.length === 0 ? undefined : unitsOf(rows)[0];
}
/** The write that puts a unit at a place, with `pull` when it is coming into the queue. */
function moveFor(unit, position, pull) {
    const move = { id: unit.id, position };
    if (pull)
        move.pull = true;
    if (unit.series)
        move.series = true;
    return move;
}
/** Whether a unit already sits at a place: every one of its rows there. */
function unitAt(unit, position) {
    return unit.entries.every((entry) => entry.position === position);
}
/** The episodes of a series' add not yet played (in the queue or still waiting): what one `QueueMove` with `series` reaches. */
function seriesRows(queue, seriesId) {
    return queue.filter((entry) => entry.series?.id === seriesId && entry.playedAt === null);
}
/** `SERIES :: EPISODE` for an episode (the strip, NOW, the board's record); a lone row's own title otherwise. */
function withSeries(entry, title) {
    return entry.series ? `${entry.series.title} :: ${title}` : title;
}
function currentEntry(read) {
    return read.queue.find((entry) => entry.id === read.room.currentEntryId);
}
/** The next play's index: one past the highest so far. */
function nextPlayIndex(queue) {
    return queue.reduce((highest, entry) => Math.max(highest, entry.playIndex ?? -1), -1) + 1;
}
/** Where a new entry goes: after everything still to play. */
function nextQueuePosition(queue) {
    return queue.reduce((highest, entry) => Math.max(highest, entry.position), -1) + 1;
}
/** `3 OF 5`: the play on screen among everything played and still to play. */
function queueBadge(read) {
    const played = playOrder(read.queue);
    const current = currentEntry(read);
    const index = current === undefined ? played.length : played.findIndex((entry) => entry.id === current.id) + 1;
    return `${Math.max(1, index)} OF ${Math.max(1, played.length + upcoming(read.queue).length)}`;
}
/**
 * The reorder a crown asked for: `key` (a row, or a series' block) swaps with its neighbour among what is still
 * to play. Returns the two new places to write, or [] when it is already at that end.
 */
function moveInQueue(queue, key, direction) {
    const waiting = upcomingUnits(queue);
    const unit = unitFor(queue, key);
    const at = unit === undefined ? -1 : waiting.findIndex((candidate) => candidate.id === unit.id);
    const other = waiting[at + direction];
    if (at === -1 || other === undefined)
        return [];
    const mine = waiting[at];
    // Positions can tie (two adds in one moment); a swap of equal numbers would change nothing.
    const [low, high] = [Math.min(mine.position, other.position), Math.max(mine.position, other.position)];
    const lowFor = direction === 1 ? other : mine;
    const highFor = direction === 1 ? mine : other;
    return [moveFor(lowFor, low, false), moveFor(highFor, high === low ? low + 1 : high, false)];
}
/**
 * A crown's drop (SPEC-stream-queue.md): `key` - an addition, or a row already in the queue, or a series' block
 * of either (SPEC-stream-series.md) - lands at `index` among the units still to play, counted without it. From
 * where the queue starts now, each unit takes the next place in turn (a block's episodes all take the one place);
 * only the units whose place changes are written, with `pull` on an addition coming in. [] when nothing would
 * change, or for something that has played.
 */
function placeInQueue(queue, key, index) {
    const unit = unitFor(queue, key);
    if (unit === undefined)
        return [];
    const waiting = upcomingUnits(queue);
    const rest = waiting.filter((candidate) => candidate.id !== unit.id);
    const at = Math.max(0, Math.min(Math.floor(index), rest.length));
    const order = [...rest.slice(0, at), unit, ...rest.slice(at)];
    // An empty queue keeps the unit's own number: only being in it matters then.
    const start = waiting.length > 0 ? Math.min(...waiting.map((each) => each.position)) : unit.position;
    return order.flatMap((each, offset) => {
        const position = start + offset;
        const pull = each.id === unit.id && !each.inQueue;
        if (unitAt(each, position) && !pull)
            return [];
        return [moveFor(each, position, pull)];
    });
}
/** Where a pointer at height `y` drops among rows whose middles are `middles`, top to bottom: 0 is above them all. */
function dropSlot(middles, y) {
    return middles.filter((middle) => y > middle).length;
}
/* --- crowns (SPEC-stream-queue.md) ---------------------------------------------------------------- */
function hasCrown(crowns, userId) {
    return userId !== null && crowns.some((crown) => crown.userId === userId);
}
function queueRights(room, crowns, userId, live) {
    const open = live && room.endedAt === null && userId !== null;
    const crowned = open && hasCrown(crowns, userId);
    const hosting = open && room.hostId === userId;
    return {
        add: open && (room.addMode !== 'crowns' || crowned || hosting),
        addsTo: crowned ? 'queue' : 'list',
        arrange: crowned,
        crown: hosting,
        sees: !open ? 'nothing' : hosting || crowned ? 'people' : 'mine',
    };
}
/* --- room settings (SPEC-room-settings.md) ------------------------------------------------------- */
/** As the database's `watch_rooms_name_length` and `watch_rooms_topic_length`. */
exports.ROOM_NAME_MAX = 60;
exports.ROOM_TOPIC_MAX = 120;
/** The cog is for a live room's host and anybody holding a crown there, as `watch_room_settings` checks. */
function mayEditRoom(room, crowns, userId, live) {
    return live && room.endedAt === null && userId !== null && (room.hostId === userId || hasCrown(crowns, userId));
}
/** bcrypt reads no further. */
exports.ROOM_PASSWORD_MAX = 72;
/** The words for a room's setting, everywhere it is said. */
function roomPrivacyLabel(privacy) {
    return privacy === 'open' ? 'OPEN' : privacy === 'password' ? 'PRIVATE + PASSWORD' : 'PRIVATE';
}
/** A name or topic as it is saved: one line, trimmed, within its limit, and nothing at all as null. */
function cleanRoomWords(words, max) {
    const clean = words.replace(/\s+/g, ' ').trim().slice(0, max).trim();
    return clean.length > 0 ? clean : null;
}
/** What a room is called: its own name, else its host's. */
function roomShownName(room, hostName) {
    return room.name ?? hostName;
}
/** Your own addition is yours to take back until a crown pulls it in. */
function mayTakeBack(entry, userId) {
    return userId !== null && entry.addedBy === userId && !entry.inQueue && entry.playedAt === null;
}
/**
 * Who the right half lists for the host and the crowned: everybody in the room now, and anybody with an
 * addition waiting or a crown even after leaving, so anybody present can be crowned and any crown taken off.
 * The host first, then the room in the order people came in, then those who have left, by when their first
 * waiting addition or their crown arrived. `alsoHere`: accounts the site-wide channel says are in the room, for a window
 * opened outside it, which has no room presence and would otherwise list only its host (Luke, 2026-11-05).
 */
function additionsPeople(read, members, alsoHere = []) {
    const waiting = waitingAdditions(read.queue);
    const people = new Map();
    const list = (userId, name, present) => {
        if (people.has(userId))
            return;
        people.set(userId, {
            userId,
            name,
            host: userId === read.room.hostId,
            crowned: hasCrown(read.crowns, userId),
            present,
            additions: waiting.filter((entry) => entry.addedBy === userId),
        });
    };
    const here = accountsPresent(members);
    const host = here.find((member) => member.userId === read.room.hostId);
    list(read.room.hostId, host?.name ?? '', host !== undefined || alsoHere.includes(read.room.hostId));
    for (const member of here)
        if (member.userId !== null)
            list(member.userId, member.name, true);
    for (const userId of alsoHere)
        list(userId, '', true);
    const since = new Map();
    for (const entry of waiting)
        if (entry.addedBy !== null && !since.has(entry.addedBy))
            since.set(entry.addedBy, entry.addedAt);
    for (const crown of read.crowns) {
        const known = since.get(crown.userId);
        if (known === undefined || crown.givenAt < known)
            since.set(crown.userId, crown.givenAt);
    }
    for (const [userId] of [...since].sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0])))
        list(userId, '', false);
    return [...people.values()];
}
/* --- who is in the room -------------------------------------------------------------------------- */
/** The accounts in the room, each once, by the earliest tab it has there. Guests are not accounts. */
function accountsPresent(members) {
    const byUser = new Map();
    for (const member of members) {
        if (member.userId === null)
            continue;
        const known = byUser.get(member.userId);
        if (known === undefined || member.joinedAt < known.joinedAt)
            byUser.set(member.userId, member);
    }
    return [...byUser.values()].sort((a, b) => a.joinedAt - b.joinedAt || a.key.localeCompare(b.key));
}
function guestsPresent(members) {
    return members.filter((member) => member.userId === null).length;
}
/** Who hosts when `leavingId` goes: the signed-in account in the room longest, or null if nobody else. */
function handoverTo(members, leavingId) {
    return accountsPresent(members).find((member) => member.userId !== leavingId) ?? null;
}
/**
 * Whether this tab is the one that should take over from a host who is missing from the room: it is
 * the earliest tab of the longest-present account that is not the host.
 */
function shouldTakeOver(members, hostId, myKey) {
    if (members.some((member) => member.userId === hostId))
        return false;
    const heir = handoverTo(members, hostId);
    return heir !== null && heir.key === myKey;
}
/**
 * One step of following the host: jump when well off, nudge the speed when a little off, hold when
 * close; pause with a paused host. At the end of the file (the host is about to loop or move on) it
 * waits rather than restarting the file itself.
 */
function viewerStep(room, mine, now) {
    const target = hostPosition(room, now, mine.duration);
    const nearEnd = Number.isFinite(mine.duration) && mine.duration > 0 && target >= mine.duration - 0.3;
    if (!room.isPlaying) {
        return { at: Math.abs(target - mine.seconds) > 0.5 ? target : undefined, rate: 1, playing: false };
    }
    if (mine.ended && nearEnd)
        return { at: undefined, rate: 1, playing: false };
    const gap = target - mine.seconds;
    const jumpOver = mine.mayJumpNear ? (mine.coarse ? exports.COARSE_SEEK_GAP_SECONDS : exports.NEAR_SEEK_GAP_SECONDS) : exports.SEEK_GAP_SECONDS;
    if (Math.abs(gap) > jumpOver)
        return { at: target, rate: 1, playing: true };
    if (Math.abs(gap) <= exports.SETTLE_GAP_SECONDS)
        return { at: undefined, rate: 1, playing: true };
    const rate = Math.round(Math.min(exports.CATCH_UP_RATE, Math.max(exports.HOLD_BACK_RATE, 1 + gap * exports.NUDGE_PER_SECOND)) * 1000) / 1000;
    return { at: undefined, rate, playing: true };
}
/**
 * Whether the host's player may write where it is. Not while the host has moved on (`hostEntry`) and the room still names the play
 * that is ending: the stage still holds that play's player, and its last events (a skip seeks and pauses it) would write the next
 * play's name with the old player's place. Seen live, 2026-11-08: the next file named at 24.1s, racing the start's own write of 0.
 */
function hostMayPublish(hostEntry, roomEntry) {
    return hostEntry === null || hostEntry === roomEntry;
}
/**
 * Whether a player's refused start means the browser wants a press (the JOIN PLAYBACK key): any refusal but a start that was only
 * cut short, by a pause or a new file arriving first (`AbortError`). That player isn't refused, and the key over a paused host would
 * play this one alone.
 */
function refusedByBrowser(error) {
    return !(typeof error === 'object' && error !== null && error.name === 'AbortError');
}
function serverRestarted(seen, room) {
    return seen !== null && seen.entryId !== null && seen.entryId === room.currentEntryId && room.positionSeconds < seen.position - 1;
}
/** How long ago the host's PLAY on a server's player was, by the beat: what a viewer who came in part-way can skip to. */
function serverElapsed(room, now) {
    return hostPosition(room, now);
}
/** How long a follower's jump is given to land (the player loading the new place) before another is sent. */
exports.SEEK_SETTLE_MS = 4000;
/** The most a follower's jump aims ahead of the host, for a player that keeps landing behind. */
exports.SEEK_LEAD_MAX_SECONDS = 10;
/** Notes when a file's jump has landed (it stopped fetching), so the next one can aim ahead by that much. */
function jumpLanded(last, loading, now) {
    if (last === null || loading || last.loadSeconds !== undefined)
        return last;
    return { ...last, loadSeconds: (now - last.at) / 1000 };
}
/**
 * Where a follower that is far off jumps now, or undefined to let a jump already on its way land (Luke, 2026-11-08: "no bugs that
 * cause anyone to fall out of sync"). Sent again every half second, a jump to a place the player hadn't loaded restarted its loading
 * each time, so it never got there: seen live, a viewer 6 to 12 seconds behind after the host jumped, on YouTube and an Archive file.
 * Now a jump is given SEEK_SETTLE_MS unless the host moved again; and a player that keeps landing behind (the time it takes to load)
 * aims that much further ahead, 2 seconds more each time, up to SEEK_LEAD_MAX_SECONDS.
 */
function followerJump(last, target, mine, playing, now, 
/** The player is still fetching the place it was sent to (a file's `seeking`): its own time says where it will be, not where it is. */
loading = false) {
    // Still loading the last jump: wait for it (up to three times as long, so a load that never comes is tried again).
    if (loading && last !== null && now - last.at < exports.SEEK_SETTLE_MS * 3)
        return undefined;
    const recent = last !== null && now - last.at < exports.SEEK_SETTLE_MS;
    if (recent) {
        const expected = last.target + (playing ? (now - last.at) / 1000 : 0);
        if (Math.abs(target - expected) < exports.SEEK_GAP_SECONDS)
            return undefined;
    }
    const behind = playing && target > mine && last !== null && now - last.at < exports.SEEK_SETTLE_MS * 3 ? last.behind + 1 : 0;
    // How long the last one took to land, where the player can tell (a file fetching from far away can take seconds).
    const measured = behind > 0 ? (last?.loadSeconds ?? 0) : 0;
    const to = target + (playing ? Math.min(exports.SEEK_LEAD_MAX_SECONDS, Math.max(behind * 2, measured)) : 0);
    return { to, mark: { at: now, target: to, behind } };
}
/* --- words --------------------------------------------------------------------------------------- */
/** Where in a video something was said: `02:14`, or `1:02:14` past the hour. */
function formatMediaTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0)
        return '00:00';
    const whole = Math.floor(seconds);
    const pad = (value) => String(value).padStart(2, '0');
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor((whole % 3600) / 60);
    return hours > 0 ? `${hours}:${pad(minutes)}:${pad(whole % 60)}` : `${pad(minutes)}:${pad(whole % 60)}`;
}
/** The day a stream started, as the site stamps days (UTC, `2026-10-27`). */
function streamDate(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime()))
        return iso.slice(0, 10);
    const pad = (value) => String(value).padStart(2, '0');
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}
/** The forum thread's title (decision 9). */
function streamThreadTitle(hostName, startedAt) {
    return `STREAM :: ${hostName.toUpperCase()} :: ${streamDate(startedAt)}`;
}
/** The fold under a file (decision 8). */
function streamFoldLabel(hostName, startedAt, messages) {
    return `${streamDate(startedAt)} :: HOSTED BY ${hostName.toUpperCase()} :: ${messages} MESSAGE${messages === 1 ? '' : 'S'}`;
}
/* --- the forum record ---------------------------------------------------------------------------- */
const STREAM_ANCHOR_PREFIX = 'watch:';
/**
 * The board anchor a stream's thread is filed under. A *board* anchor, so the one-thread-per-item
 * rule (`forum_threads_anchor_key`, non-board anchors only) never applies; the id names the room.
 */
function streamAnchor(roomId) {
    return { kind: 'board', id: `${STREAM_ANCHOR_PREFIX}${roomId}`, label: 'STREAM' };
}
/** The room a thread is the record of, or null for every other thread. */
function streamRoomId(anchor) {
    return anchor.kind === 'board' && anchor.id.startsWith(STREAM_ANCHOR_PREFIX) ? anchor.id.slice(STREAM_ANCHOR_PREFIX.length) : null;
}
function isStreamThread(thread) {
    return streamRoomId(thread.anchor) !== null;
}
