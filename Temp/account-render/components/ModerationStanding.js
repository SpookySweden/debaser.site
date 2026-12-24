"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BannedNotice = BannedNotice;
exports.BlockedList = BlockedList;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const react_1 = require("react");
const auth_repository_1 = require("../lib/auth/auth-repository");
const repository_1 = require("../lib/moderation/repository");
const types_1 = require("../lib/moderation/types");
const controls_1 = require("../lib/ui/controls");
const AuthProvider_1 = require("./AuthProvider");
const ModerationProvider_1 = require("./ModerationProvider");
const explain_1 = require("../lib/ui/explain");
/**
 * A banned person's notice (SPEC-moderation.md, 10A): `[ BANNED ]` with the moderator's reason, and one APPEAL, which arrives in
 * the moderators' REPORTS. One appeal waits at a time. Drawn where they would write (the board's composer) and on PRIVACY.
 */
function BannedNotice() {
    const { user } = (0, AuthProvider_1.useAuth)();
    const { standing, refresh } = (0, ModerationProvider_1.useModeration)();
    const [writing, setWriting] = (0, react_1.useState)(false);
    const [words, setWords] = (0, react_1.useState)('');
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [error, setError] = (0, react_1.useState)(null);
    if (user === null || !standing.banned)
        return null;
    const me = user.id;
    async function send() {
        setBusy(true);
        setError(null);
        try {
            await (0, repository_1.getModerationStore)().fileAppeal(me, words.trim());
            setWriting(false);
            setWords('');
            refresh();
        }
        catch (caught) {
            setError(caught instanceof Error ? caught.message : 'THE APPEAL COULD NOT BE SENT.');
        }
        finally {
            setBusy(false);
        }
    }
    return ((0, jsx_runtime_1.jsxs)("section", { className: "flex flex-col items-start gap-1 py-2 text-sm text-ink", "data-banned-notice": true, children: [(0, jsx_runtime_1.jsxs)("p", { className: "w-fit bg-bubble-pale px-1 font-bold text-ink-bar", children: ["[ BANNED ]", standing.reason.trim() !== '' ? ` ${standing.reason}` : ''] }), standing.appealOpen ? ((0, jsx_runtime_1.jsx)("p", { className: "font-bold", children: "YOUR APPEAL IS WAITING." })) : writing ? ((0, jsx_runtime_1.jsxs)("div", { className: "flex w-full flex-col items-start gap-1", children: [(0, jsx_runtime_1.jsxs)("label", { className: "w-full text-label", children: ["APPEAL", (0, jsx_runtime_1.jsx)("textarea", { value: words, maxLength: types_1.MODERATION_TEXT_MAX, rows: 3, onChange: (event) => setWords(event.target.value), className: controls_1.FIELD })] }), (0, jsx_runtime_1.jsx)("button", { type: "button", disabled: busy || words.trim() === '', onClick: () => void send(), className: controls_1.PLATE, ...(0, explain_1.explain)('Sends the appeal you typed to the moderators, in their REPORTS.', 'To ask for the ban to be lifted. One appeal waits at a time.'), children: busy ? '[ SENDING... ]' : '[ SEND APPEAL ]' })] })) : ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setWriting(true), className: controls_1.PLATE, ...(0, explain_1.explain)('Opens a box to write an appeal against your ban.', 'The moderators read it in their REPORTS; nothing is sent until SEND APPEAL.'), children: "[ APPEAL ]" })), error !== null ? (0, jsx_runtime_1.jsx)("p", { role: "alert", className: "w-fit bg-bubble-pale px-1 text-label text-ink-bar", children: error }) : null] }));
}
/** PRIVACY's BLOCKED list (SPEC-moderation.md, 4B): everybody the reader blocked, each with UNBLOCK. Nobody else sees it. */
function BlockedList() {
    const { blocked, unblock } = (0, ModerationProvider_1.useModeration)();
    const [names, setNames] = (0, react_1.useState)({});
    const [error, setError] = (0, react_1.useState)(null);
    const anybody = blocked.size > 0;
    // Names for the list, read once there is somebody on it.
    (0, react_1.useEffect)(() => {
        if (!anybody)
            return;
        let cancelled = false;
        void ((0, auth_repository_1.getAuthRepository)().listAccounts?.() ?? Promise.resolve([]))
            .then((accounts) => {
            if (!cancelled)
                setNames(Object.fromEntries(accounts.map((account) => [account.id, account.displayName])));
        })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [anybody]);
    async function lift(person) {
        setError(null);
        try {
            await unblock(person);
        }
        catch (caught) {
            setError(caught instanceof Error ? caught.message : 'THEY COULD NOT BE UNBLOCKED.');
        }
    }
    return ((0, jsx_runtime_1.jsxs)("section", { "data-blocked-list": true, children: [(0, jsx_runtime_1.jsx)("p", { className: "text-heading font-bold", children: "BLOCKED" }), blocked.size === 0 ? ((0, jsx_runtime_1.jsx)("p", { className: "text-prose", children: "NOBODY." })) : ((0, jsx_runtime_1.jsx)("ul", { children: [...blocked].map((person) => ((0, jsx_runtime_1.jsxs)("li", { className: "rule-pixel flex items-center justify-between gap-3 py-2", children: [(0, jsx_runtime_1.jsx)(link_1.default, { href: `/profile/${person}`, className: "link-pixel text-prose font-bold", children: names[person] ?? 'SOMEBODY' }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void lift(person), className: controls_1.PLATE, ...(0, explain_1.explain)('Unblocks this person: their posts, comments, chat and rooms come back for you as they were.', 'They were never told about the block, and are not told now.'), children: "[ UNBLOCK ]" })] }, person))) })), error !== null ? (0, jsx_runtime_1.jsx)("p", { role: "alert", className: "w-fit bg-bubble-pale px-1 text-label text-ink-bar", children: error }) : null] }));
}
