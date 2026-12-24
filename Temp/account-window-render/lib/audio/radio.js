"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RADIO_CONTEXT = exports.RADIO_MEMORY = exports.subscribeToRadio = exports.radioState = void 0;
exports.startRadio = startRadio;
exports.stopRadio = stopRadio;
exports.noteHanded = noteHanded;
const window_slot_1 = require("../ui/window-slot");
const OFF = { on: false, pool: [], handed: [] };
const slot = (0, window_slot_1.createWindowSlot)(OFF);
exports.radioState = slot.state;
exports.subscribeToRadio = slot.subscribe;
/** How many of the newest handed songs are kept out of the next round. */
exports.RADIO_MEMORY = 10;
exports.RADIO_CONTEXT = 'PLAY FOR YOU';
/** `waiting` is what the reader had queued already: it plays first, and does not stop the radio. */
function startRadio(pool, first, waiting = []) {
    slot.set({ on: true, pool, handed: [...waiting, first] });
}
function stopRadio() {
    if (slot.state().on)
        slot.set(OFF);
}
function noteHanded(srcs) {
    const current = slot.state();
    if (!current.on || srcs.length === 0)
        return;
    slot.set({ ...current, handed: [...current.handed, ...srcs].slice(-200) });
}
