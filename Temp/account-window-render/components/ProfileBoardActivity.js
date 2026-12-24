'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ProfileBoardActivity;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const react_1 = require("react");
const board_activity_1 = require("../lib/profile/board-activity");
const controls_1 = require("../lib/ui/controls");
const TimeStamp_1 = __importDefault(require("./TimeStamp"));
const explain_1 = require("../lib/ui/explain");
/**
 * Board activity: what this account has posted and replied to on the board, newest first.
 *
 * **Folded away until asked for** (Luke, 2026-11-14: "make board activity expandable and collapsd by default"): a
 * profile reads as a person first, so the title line is all there is until its key is pressed. The key carries
 * `aria-expanded`, which is what the site's one "this is open" look hangs on.
 *
 * **Every row leads straight to the thing it names** (the same day: "clicking on a comment or any kind of forum or
 * interaction under a users profile, in the list, needs to bring you more directly to the corresponding thread"): a
 * post's row to that post, a reply's row to that reply, each by the board's own address, and the board opens it on
 * whatever page it lives, in view and marked (`ForumBoard`'s address reader). The whole row is the link, so it is a
 * big thing to press. Replies are listed here too, since they are most of what a person does on a board.
 *
 * No counts (a profile shows a person, not a console): `[ MORE ]` brings the next rows while there are any.
 */
function ProfileBoardActivity({ userId, threads, ready = true }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const [shown, setShown] = (0, react_1.useState)(board_activity_1.BOARD_ACTIVITY_STEP);
    const rows = (0, react_1.useMemo)(() => (0, board_activity_1.boardActivityRows)(threads, userId), [threads, userId]);
    return ((0, jsx_runtime_1.jsxs)("section", { "data-board-activity": open ? 'open' : 'shut', children: [(0, jsx_runtime_1.jsxs)("div", { className: "title-line text-accent-ink", children: [(0, jsx_runtime_1.jsx)("span", { children: "BOARD ACTIVITY" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setOpen(!open), "aria-expanded": open, className: controls_1.PLATE, ...(0, explain_1.explain)(open ? 'Folds the board activity list away.' : 'Unfolds the list of posts and replies this person made on the board.', 'Each row leads straight to its place on the board.'), children: open ? '[ HIDE ▴ ]' : '[ SHOW ▾ ]' })] }), !open ? null : ((0, jsx_runtime_1.jsxs)("div", { className: "p-3 text-ink", children: [rows.length === 0 ? ((0, jsx_runtime_1.jsx)("p", { className: "text-label font-bold text-ink", children: ready ? 'NO POSTS OR REPLIES ON THE BOARD YET.' : 'READING...' })) : ((0, jsx_runtime_1.jsx)("ul", { className: "space-y-1", children: rows.slice(0, shown).map((row) => ((0, jsx_runtime_1.jsx)("li", { className: "text-label font-bold", children: (0, jsx_runtime_1.jsxs)(link_1.default, { href: row.href, title: row.kind === 'post' ? 'Open this post on the board' : 'Open this reply on the board', className: "flex flex-wrap items-baseline gap-x-2 hover:bg-ice max-sm:min-h-tap max-sm:items-center", children: [(0, jsx_runtime_1.jsx)(TimeStamp_1.default, { at: row.at }), (0, jsx_runtime_1.jsxs)("span", { className: "border border-ink-plate bg-ena px-1 text-ink-bar", children: ["[ ", row.kind === 'post' ? 'POST' : 'REPLY', " ]"] }), row.kind === 'post' ? ((0, jsx_runtime_1.jsx)("span", { className: "min-w-0 underline wrap-anywhere", children: row.title })) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("span", { className: "min-w-0 underline wrap-anywhere", children: ["\"", row.words, "\""] }), (0, jsx_runtime_1.jsxs)("span", { className: "min-w-0 wrap-anywhere", children: ["ON ", row.title] })] }))] }) }, row.id))) })), rows.length > shown ? ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setShown(shown + board_activity_1.BOARD_ACTIVITY_STEP), className: `${controls_1.PLATE} mt-2`, ...(0, explain_1.explain)(`Shows the next ${board_activity_1.BOARD_ACTIVITY_STEP} posts and replies in the list.`, 'The list starts short so the page stays tidy.'), children: "[ MORE \u25BE ]" })) : null] }))] }));
}
