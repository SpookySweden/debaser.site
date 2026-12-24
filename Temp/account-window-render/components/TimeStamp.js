"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TIME_STAMP_CLASS = void 0;
exports.default = TimeStamp;
const jsx_runtime_1 = require("react/jsx-runtime");
const format_1 = require("../lib/forum/format");
/**
 * A posting stamp, drawn in the retro link blue.
 *
 * Times used to be plain black on white, which buried them in the text around
 * them; the saturated blue is the colour the old web used to mark a thing you
 * can read more about, and it is the same blue the swatch offers usernames. The
 * text itself comes from `formatStamp` (UTC, no trailing `Z`), so the server and
 * the browser still agree to the byte.
 */
exports.TIME_STAMP_CLASS = 'text-accent-ink';
function TimeStamp({ at, className }) {
    return ((0, jsx_runtime_1.jsx)("span", { className: className === undefined ? exports.TIME_STAMP_CLASS : `${exports.TIME_STAMP_CLASS} ${className}`, children: (0, format_1.formatStamp)(at) }));
}
