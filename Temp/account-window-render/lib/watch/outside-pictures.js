"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribeToOutsidePictures = exports.outsidePicturesServerState = exports.outsidePicturesState = exports.OUTSIDE_MODES = void 0;
exports.parseOutsidePictures = parseOutsidePictures;
exports.setOutsideMode = setOutsideMode;
exports.alwaysShowInRoom = alwaysShowInRoom;
exports.noteAddedHere = noteAddedHere;
exports.addedHere = addedHere;
exports.outsideAnswer = outsideAnswer;
const window_slot_1 = require("../ui/window-slot");
exports.OUTSIDE_MODES = [
    { value: 'ask', label: 'ASK', tip: 'Covered until you press SHOW' },
    { value: 'always', label: 'ALWAYS SHOW', tip: 'Loaded as soon as they come up' },
    { value: 'never', label: 'NEVER', tip: 'Never loaded' },
];
const KEY = 'debaser.outside-pictures.v1';
/** The newest are kept; a list in a browser should not grow for ever. */
const ROOMS_KEPT = 50;
const ADDED_KEPT = 200;
const START = { mode: 'ask', rooms: [], added: [] };
function isMode(value) {
    return value === 'ask' || value === 'always' || value === 'never';
}
function strings(value, longest, kept) {
    return Array.isArray(value) ? value.filter((entry) => typeof entry === 'string' && entry.length <= longest).slice(-kept) : [];
}
/** What the browser has kept, or the start. Anything unreadable is the start: covered. */
function parseOutsidePictures(raw) {
    if (raw === null)
        return START;
    try {
        const held = JSON.parse(raw);
        return { mode: isMode(held.mode) ? held.mode : 'ask', rooms: strings(held.rooms, 80, ROOMS_KEPT), added: strings(held.added, 2048, ADDED_KEPT) };
    }
    catch {
        return START;
    }
}
function readStored() {
    try {
        return typeof window === 'undefined' ? START : parseOutsidePictures(window.localStorage.getItem(KEY));
    }
    catch {
        return START;
    }
}
// Read once, as the module loads in the browser; the server, and the first paint, see the start (covered).
const slot = (0, window_slot_1.createWindowSlot)(readStored());
exports.outsidePicturesState = slot.state;
const outsidePicturesServerState = () => START;
exports.outsidePicturesServerState = outsidePicturesServerState;
exports.subscribeToOutsidePictures = slot.subscribe;
function keep(next) {
    slot.set(next);
    try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
    }
    catch {
        // Storage shut: the choice lasts for this visit.
    }
}
function setOutsideMode(mode) {
    const now = slot.state();
    if (now.mode !== mode)
        keep({ ...now, mode });
}
/** `[ ALWAYS SHOW IN THIS ROOM ]`: remembered in this browser only. */
function alwaysShowInRoom(roomId) {
    const now = slot.state();
    if (!now.rooms.includes(roomId))
        keep({ ...now, rooms: [...now.rooms, roomId].slice(-ROOMS_KEPT) });
}
/** Said once this viewer's own paste of an outside picture has passed its check here: that address is theirs. */
function noteAddedHere(url) {
    const now = slot.state();
    if (!now.added.includes(url))
        keep({ ...now, added: [...now.added, url].slice(-ADDED_KEPT) });
}
/** Whether this browser remembers this viewer pasting that very address. */
function addedHere(state, url) {
    return state.added.includes(url);
}
/**
 * What happens to an outside picture as it comes up, before any press: shown at once, covered with SHOW, or never
 * loaded. One you pasted yourself always shows. A guest is always asked, whatever a shared browser has kept.
 */
function outsideAnswer(state, picture) {
    if (picture.guest)
        return 'ask';
    if (picture.mine)
        return 'show';
    if (state.mode === 'never')
        return 'never';
    if (state.mode === 'always')
        return 'show';
    return picture.roomId !== null && state.rooms.includes(picture.roomId) ? 'show' : 'ask';
}
