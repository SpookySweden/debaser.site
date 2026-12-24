'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.enterRoom = enterRoom;
exports.useLiveRooms = useLiveRooms;
const react_1 = require("react");
const ModerationProvider_1 = require("../../components/ModerationProvider");
const repository_1 = require("./repository");
const stream_bar_1 = require("./stream-bar");
const watch_window_1 = require("./watch-window");
/**
 * Rooms in the browser: joining one, and the list of live ones. GO PUBLIC and its switch are gone
 * (SPEC-rooms-queues.md): a person's own room is never public, and going live always makes a new stream room.
 */
/**
 * Joining a room: it opens as a window, every kind (SPEC-rooms-your-room.md, part 2; Luke, 2026-11-16: "dont do pip
 * by default have the room open by default"). A music room used to open folded away; it still opens with the bar on
 * the music (the TV key turns the bar to the stream view), and its window's `[ _ ]` is there for whoever wants it small.
 */
function enterRoom(roomId, origin) {
    (0, watch_window_1.openWatch)({ kind: 'room', roomId });
    if (origin === 'music')
        (0, stream_bar_1.showMusicOnBar)(roomId);
}
/** Every room not ended, with what is on in each, kept current; null until the first answer. */
function useLiveRooms() {
    const repository = (0, repository_1.getWatchRepository)();
    const [rooms, setRooms] = (0, react_1.useState)(null);
    const [error, setError] = (0, react_1.useState)(null);
    (0, react_1.useEffect)(() => {
        let alive = true;
        const read = () => void repository.listLiveRooms().then((found) => {
            if (!alive)
                return;
            setRooms(found);
            setError(null);
        }, (failure) => {
            if (!alive)
                return;
            setRooms((was) => was ?? []);
            setError(failure instanceof Error ? failure.message : 'THE ROOMS COULD NOT BE READ.');
        });
        read();
        const off = repository.subscribeLiveRooms(read);
        return () => {
            alive = false;
            off();
        };
    }, [repository]);
    // A room hosted by somebody the reader blocked drops out of every list (SPEC-moderation.md, 4B); the database leaves it out too.
    const { blocked } = (0, ModerationProvider_1.useModeration)();
    const shown = (0, react_1.useMemo)(() => (rooms === null || blocked.size === 0 ? rooms : rooms.filter((live) => !blocked.has(live.room.hostId))), [rooms, blocked]);
    return { rooms: shown, error };
}
