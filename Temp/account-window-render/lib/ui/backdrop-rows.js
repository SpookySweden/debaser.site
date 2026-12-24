"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribe = void 0;
exports.backdropRowsSnapshot = backdropRowsSnapshot;
exports.backdropRowMarks = backdropRowMarks;
/**
 * What PREFERENCES' BACKGROUND list marks (R1206-20): the reader's OWN saved background is the chosen row; while a profile's
 * look is worn, the drawn background (a different one) carries a small tag that it is theirs. The store side of
 * `BackdropChoice`, with no hook of its own: the component hands `subscribe` and `backdropRowsSnapshot` to React.
 */
const backdrop_slot_1 = require("./backdrop-slot");
/** Hears the reader's own background change and a worn one go on or off. */
exports.subscribe = backdrop_slot_1.subscribeToBackdrop;
let last = null;
/** The same object until the saved or the worn background changes, as a store snapshot must be. */
function backdropRowsSnapshot() {
    const saved = (0, backdrop_slot_1.savedBackdropState)().id;
    const drawn = (0, backdrop_slot_1.backdropState)().id;
    if (last === null || last.saved !== saved || last.drawn !== drawn)
        last = { saved, drawn };
    return last;
}
/** Which row is pressed (the reader's own) and which carries the tag (the drawn one, when it is not the reader's own). */
function backdropRowMarks(rows, rowId) {
    return { pressed: rowId === rows.saved, tagged: rowId === rows.drawn && rows.drawn !== rows.saved };
}
