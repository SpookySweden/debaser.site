"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.editAction = exports.EDIT_FOLLOW = exports.EDIT_CLOSE = exports.EDIT_RESET = void 0;
exports.readEditAction = readEditAction;
/**
 * The EDIT card's keys as one-press action words for the background (SPEC-starfield-3 push 5): the page sends them with
 * `fireBackdropAction`, the sky's thread reads them back (`dive.ts`). Words only, so the page needs none of the sky's code.
 */
exports.EDIT_RESET = 'edit-reset';
exports.EDIT_CLOSE = 'edit-close';
exports.EDIT_FOLLOW = 'edit-follow';
/** One row set: `edit|<body>|<row>|<value as JSON>`. */
const editAction = (id, key, value) => `edit|${id}|${key}|${JSON.stringify(value)}`;
exports.editAction = editAction;
/** An `editAction` word read back, or null (another action, or a value that is not a number, word or switch). */
function readEditAction(action) {
    if (!action.startsWith('edit|'))
        return null;
    const [, id, key, raw] = action.split('|');
    if (id === undefined || key === undefined || raw === undefined)
        return null;
    let value;
    try {
        value = JSON.parse(raw);
    }
    catch {
        return null;
    }
    if (typeof value !== 'number' && typeof value !== 'string' && typeof value !== 'boolean')
        return null;
    return { id, key: key, value };
}
