'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRIVATE_LAMP_LABEL = exports.STATUS_DOT_SIZE = void 0;
exports.default = StatusDot;
const jsx_runtime_1 = require("react/jsx-runtime");
const presence_1 = require("../lib/profile/presence");
/** Edge length of the lamp beside a username. */
exports.STATUS_DOT_SIZE = 8;
/** What a private lamp is called, aloud and under the pointer. It says the same whether they are online or not. */
exports.PRIVATE_LAMP_LABEL = 'ONLINE LAMP PRIVATE';
/**
 * The lamp that sits beside a username.
 *
 * Green is "online now", yellow is "the site is open but nobody is using it",
 * red is "not on the site" (the tooltip says how long ago). It is a square lamp rather than a circle for the usual reason - nothing
 * on this site rounds a corner - and its three colours are swatches from
 * `name-colours.ts` (green / yellow / red), so it belongs to the same palette the
 * usernames use. Swap it for a hand-drawn sprite by pointing the span's style at
 * an `assets/` image instead: nothing else knows how the dot is painted.
 */
function StatusDot({ status, record, size = exports.STATUS_DOT_SIZE, className }) {
    // The same box in the same place (Luke, 2026-11-07), so a private lamp moves nothing. The outline is in the field's own
    // ink, because a black box on a dark bar would otherwise vanish.
    if (status === 'private') {
        return ((0, jsx_runtime_1.jsx)("span", { role: "img", "aria-label": exports.PRIVATE_LAMP_LABEL, title: exports.PRIVATE_LAMP_LABEL, className: `inline-block shrink-0 rounded-none border border-ink bg-hardware align-middle ${className ?? ''}`, style: { width: size, height: size } }));
    }
    const label = (0, presence_1.presenceLabel)(status);
    return ((0, jsx_runtime_1.jsx)("span", { role: "img", "aria-label": label, title: (0, presence_1.presenceLine)(status, record), className: `inline-block shrink-0 rounded-none border border-ink-plate align-middle ${className ?? ''}`, style: { width: size, height: size, backgroundColor: (0, presence_1.presenceDotColour)(status) } }));
}
