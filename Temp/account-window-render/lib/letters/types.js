"use strict";
/**
 * Letters (Luke, 2026-11-10; SPEC-letters.md): a person's small canvases of things from around the site, like playlists.
 * A letter keeps references, never copies: what kind of thing an item is and which one, with the title and picture address
 * it had when added (so it shows at once, and still shows where the thing has no lookup by id), and where its card sits.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.TOO_MANY_ITEMS = exports.TOO_MANY_LETTERS = exports.STAMP_DENSITY_START = exports.STAMP_OPACITY_START = exports.ITEMS_PER_LETTER_MAX = exports.LETTERS_PER_PERSON_MAX = exports.LETTER_TITLE_MAX = exports.LETTER_DESCRIPTION_MAX = exports.LETTER_NAME_MAX = exports.LETTER_KINDS = void 0;
exports.LETTER_KINDS = ['web', 'media', 'kino', 'thread', 'post', 'lore', 'file', 'song', 'profile', 'link', 'highlight', 'page'];
exports.LETTER_NAME_MAX = 40;
exports.LETTER_DESCRIPTION_MAX = 200;
exports.LETTER_TITLE_MAX = 200;
exports.LETTERS_PER_PERSON_MAX = 100;
exports.ITEMS_PER_LETTER_MAX = 200;
exports.STAMP_OPACITY_START = 30;
exports.STAMP_DENSITY_START = 4;
exports.TOO_MANY_LETTERS = 'That is 100 letters, the most there is room for. Delete one first.';
exports.TOO_MANY_ITEMS = 'That letter holds 200 things, the most there is room for.';
