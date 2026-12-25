"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.watchWindowSlots = watchWindowSlots;
exports.createWindowSlot = createWindowSlot;
let watcher = null;
function watchWindowSlots(next) {
    watcher = next;
}
function createWindowSlot(initial) {
    let state = initial;
    const listeners = new Set();
    return {
        state: () => state,
        subscribe: (listener) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        set: (next) => {
            const before = state;
            state = next;
            for (const listener of listeners)
                listener();
            // A window opened or closed by a press is a step the top bar's arrows can undo. Undoing writes the old state straight
            // back, without coming through here again.
            watcher?.(before, next, () => state, (restored) => {
                state = restored;
                for (const listener of listeners)
                    listener();
            });
        },
    };
}
