"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isMood = exports.MOODS = void 0;
exports.readSheet = readSheet;
exports.readSheetAndAge = readSheetAndAge;
exports.cellAt = cellAt;
/**
 * The little list that goes with a baked picture strip (`bake.ts`): how big a cell is, how many there are, and which cells
 * each motion plays, tick by tick. Pure, so the profile, the companion and the checks all read it the same way.
 *
 * Read back from the database, so everything is checked: a sheet that doesn't hold together is no sheet, and the page
 * shows no character rather than a broken one.
 */
const motion_1 = require("./motion");
/** The moods (SPEC-profile-characters.md): mostly idle, walks a lot, dances often. */
exports.MOODS = ['calm', 'busy', 'party'];
const isMood = (value) => typeof value === 'string' && exports.MOODS.includes(value);
exports.isMood = isMood;
const wholeIn = (value, low, high) => typeof value === 'number' && Number.isInteger(value) && value >= low && value <= high;
function readSheet(value) {
    return readSheetAndAge(value)?.sheet ?? null;
}
/**
 * A sheet, and whether it was baked before the newer motions (`MOTION_FALLBACK`): `stale`. A stale sheet still plays
 * everything, each missing motion as the older one beside its name, so no character ever goes blank for want of a
 * motion; its owner's browser bakes it again when it next can (`rebake.ts`).
 */
function readSheetAndAge(value) {
    if (typeof value !== 'object' || value === null)
        return null;
    const raw = value;
    const cell = raw.cell;
    if (raw.v !== 1 || typeof cell !== 'object' || cell === null)
        return null;
    if (!wholeIn(cell.w, 1, 96) || !wholeIn(cell.h, 1, 96))
        return null;
    if (!wholeIn(raw.cells, 1, 200) || !wholeIn(raw.columns, 1, 64) || !wholeIn(raw.fps, 1, 30))
        return null;
    if (!wholeIn(raw.floor, 0, cell.h) || !wholeIn(raw.head, 0, cell.h))
        return null;
    const cells = raw.cells;
    const motionsRaw = raw.motions;
    if (typeof motionsRaw !== 'object' || motionsRaw === null)
        return null;
    const motions = {};
    let stale = false;
    for (const id of motion_1.MOTION_IDS) {
        const motion = motionsRaw[id];
        if (motion === undefined && id in motion_1.MOTION_FALLBACK) {
            // Baked before this motion existed: the older one stands in (the first set comes first in the list, so it is read).
            const older = motions[motion_1.MOTION_FALLBACK[id]];
            motions[id] = { facing: older.facing, loop: older.loop, ticks: older.ticks };
            stale = true;
            continue;
        }
        if (typeof motion !== 'object' || motion === null)
            return null;
        if (motion.facing !== 'side' && motion.facing !== 'front')
            return null;
        if (!Array.isArray(motion.ticks) || motion.ticks.length === 0 || motion.ticks.length > 200)
            return null;
        if (!motion.ticks.every((tick) => wholeIn(tick, 0, cells - 1)))
            return null;
        motions[id] = { facing: motion.facing, loop: motion.loop === true, ticks: motion.ticks };
    }
    return {
        sheet: {
            v: 1,
            cell: { w: cell.w, h: cell.h },
            columns: raw.columns,
            cells,
            fps: raw.fps,
            floor: raw.floor,
            head: raw.head,
            motions,
        },
        stale,
    };
}
/** Where cell `index` sits in the strip, in blocks from its top-left corner. */
function cellAt(sheet, index) {
    return { x: (index % sheet.columns) * sheet.cell.w, y: Math.floor(index / sheet.columns) * sheet.cell.h };
}
