"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribeToCharacterBrowser = exports.characterBrowserState = void 0;
exports.openCharacterBrowser = openCharacterBrowser;
exports.closeCharacterBrowser = closeCharacterBrowser;
exports.confirmCharacterRemoval = confirmCharacterRemoval;
const window_slot_1 = require("../ui/window-slot");
/** Shut, with nothing half-deleted. One shared object, so React can compare it by identity. */
const CLOSED = { open: false, confirmingId: null };
const slot = (0, window_slot_1.createWindowSlot)(CLOSED);
/** The window as it is now, for `useSyncExternalStore`. */
exports.characterBrowserState = slot.state;
/** Draws from the window: the listener fires when it opens, closes, or arms a delete. */
exports.subscribeToCharacterBrowser = slot.subscribe;
/** Opens the shelf. */
function openCharacterBrowser() {
    slot.set({ open: true, confirmingId: null });
}
/** Closes it, disarming any half-pressed delete so the next open is clean. */
function closeCharacterBrowser() {
    slot.set(CLOSED);
}
/** Arms the delete on one figure, or disarms it by passing `null`. */
function confirmCharacterRemoval(id) {
    const current = slot.state();
    if (!current.open)
        return;
    slot.set({ ...current, confirmingId: id });
}
