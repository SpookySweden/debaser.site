"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribeToStreamBar = exports.streamBarState = void 0;
exports.showsStream = showsStream;
exports.showMusicOnBar = showMusicOnBar;
exports.showStreamOnBar = showStreamOnBar;
exports.setStreamBarTarget = setStreamBarTarget;
const window_slot_1 = require("../ui/window-slot");
const slot = (0, window_slot_1.createWindowSlot)({ musicFor: null, target: null });
exports.streamBarState = slot.state;
exports.subscribeToStreamBar = slot.subscribe;
/** True while the bar shows the stream of this room rather than the music player. */
function showsStream(state, roomId) {
    return state.musicFor !== roomId;
}
/** The TV key: the bar shows the music player while this room plays on. */
function showMusicOnBar(roomId) {
    const current = slot.state();
    if (current.musicFor !== roomId)
        slot.set({ ...current, musicFor: roomId });
}
/** The ♪ key, while a room is open: the bar shows the stream again. */
function showStreamOnBar() {
    const current = slot.state();
    if (current.musicFor !== null)
        slot.set({ ...current, musicFor: null });
}
/** The bar hands over its box (or takes it back with null). */
function setStreamBarTarget(target) {
    const current = slot.state();
    if (current.target !== target)
        slot.set({ ...current, target });
}
