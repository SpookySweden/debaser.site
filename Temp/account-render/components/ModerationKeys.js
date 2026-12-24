"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportKey = ReportKey;
exports.HiddenNote = HiddenNote;
exports.HideControl = HideControl;
exports.ModToolsKey = ModToolsKey;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const moderation_windows_1 = require("../lib/moderation/moderation-windows");
const repository_1 = require("../lib/moderation/repository");
const types_1 = require("../lib/moderation/types");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
const AuthProvider_1 = require("./AuthProvider");
const ModerationProvider_1 = require("./ModerationProvider");
/**
 * The small moderation keys a row wears (SPEC-moderation.md): REPORT for anybody signed in on somebody else's line, HIDE / UNHIDE
 * for a moderator, and the hidden mark its author and the moderators see. The database decides; these only draw what it allows.
 */
/** `[ REPORT ]` beside somebody else's line: opens REPORT about its author, carrying the line. */
function ReportKey({ target, className, label }) {
    const { user } = (0, AuthProvider_1.useAuth)();
    if (user === null || user.id === target.accountId)
        return null;
    return ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => (0, moderation_windows_1.openReport)(target), className: className ?? controls_1.PLATE, title: label === undefined ? undefined : 'Report', ...(0, explain_1.explain)(`Opens REPORT about ${target.name}, carrying this line, to tell the moderators what is wrong.`, 'The report goes to the moderators only; the person is not told who reported them.'), "aria-label": label === undefined ? undefined : `Report ${target.name}`, "data-report-key": true, children: label ?? '[ REPORT ]' }));
}
/**
 * The hidden mark: a moderator sees `[ HIDDEN ]` and the reason, the author sees HIDDEN BY A MODERATOR and the reason (10A).
 * Nobody else is ever sent the row, so nobody else sees anything.
 */
function HiddenNote({ mark, authorId }) {
    const { user } = (0, AuthProvider_1.useAuth)();
    const { role } = (0, ModerationProvider_1.useModeration)();
    if (mark === null)
        return null;
    const reason = mark.reason.trim();
    if (role.moderator) {
        return ((0, jsx_runtime_1.jsxs)("p", { className: "w-fit bg-bubble-pale px-1 text-label text-ink-bar", "data-hidden-mark": true, children: ["[ HIDDEN ]", reason !== '' ? ` ${reason}` : ''] }));
    }
    if (user !== null && user.id === authorId) {
        return ((0, jsx_runtime_1.jsxs)("p", { className: "w-fit bg-bubble-pale px-1 text-label text-ink-bar", "data-hidden-mark": true, children: ["HIDDEN BY A MODERATOR", reason !== '' ? `: ${reason}` : ''] }));
    }
    return null;
}
/** `[ HIDE ]` (with a reason) or `[ UNHIDE ]`, for a moderator. Hidden rows stay in the database: UNHIDE puts them back. */
function HideControl({ kind, id, authorId, text, mark }) {
    const { user } = (0, AuthProvider_1.useAuth)();
    const moderation = (0, ModerationProvider_1.useModeration)();
    const [naming, setNaming] = (0, react_1.useState)(false);
    const [reason, setReason] = (0, react_1.useState)('');
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [error, setError] = (0, react_1.useState)(null);
    // Only while the moderator's tools are showing (the `[ MOD ]` key after their name).
    if (user === null || !moderation.toolsOn)
        return null;
    const me = user.id;
    async function run(task) {
        setBusy(true);
        setError(null);
        try {
            await task();
            setNaming(false);
            setReason('');
            moderation.refresh();
        }
        catch (caught) {
            setError(caught instanceof Error ? caught.message : 'THAT DID NOT WORK.');
        }
        finally {
            setBusy(false);
        }
    }
    const store = (0, repository_1.getModerationStore)();
    if (mark !== null) {
        return ((0, jsx_runtime_1.jsxs)("span", { className: "inline-flex flex-wrap items-center gap-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", disabled: busy, onClick: () => void run(() => store.unhide(me, kind, id)), className: controls_1.PLATE, "data-unhide-key": true, ...(0, explain_1.explain)('Unhides this line: everybody can see it again.', 'It was never deleted, only hidden by a moderator.', explain_1.NOTE.moderators), children: busy ? '[ WORKING... ]' : '[ UNHIDE ]' }), error !== null ? (0, jsx_runtime_1.jsx)("span", { className: "bg-bubble-pale px-1 text-ink-bar", children: error }) : null] }));
    }
    return ((0, jsx_runtime_1.jsxs)("span", { className: "inline-flex flex-wrap items-center gap-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", disabled: busy, onClick: () => setNaming(!naming), className: controls_1.PLATE, "data-hide-key": true, ...(0, explain_1.explain)(naming ? 'Puts the hide box away without hiding anything.' : 'Opens a box for the reason, then CONFIRM HIDE hides this line from everybody.', 'Only its author and the moderators still see it, with the reason. UNHIDE puts it back.', explain_1.NOTE.moderators), children: naming ? '[ CANCEL HIDE ]' : '[ HIDE ]' }), naming ? ((0, jsx_runtime_1.jsxs)("span", { className: "inline-flex w-full flex-wrap items-center gap-1", children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: `hide-reason-${kind}-${id}`, children: "REASON:" }), (0, jsx_runtime_1.jsx)("input", { id: `hide-reason-${kind}-${id}`, value: reason, maxLength: types_1.MODERATION_TEXT_MAX, onChange: (event) => setReason(event.target.value), className: controls_1.FIELD }), (0, jsx_runtime_1.jsx)("button", { type: "button", disabled: busy, onClick: () => void run(() => store.hide(me, kind, id, reason.trim(), null, { authorId, text })), className: controls_1.PLATE, ...(0, explain_1.explain)('Hides this line from everybody, with the reason typed beside it.', 'Its author sees HIDDEN BY A MODERATOR and the reason; nothing is deleted, and UNHIDE undoes it.', explain_1.NOTE.moderators), children: busy ? '[ HIDING... ]' : '[ CONFIRM HIDE ]' })] })) : null, error !== null ? (0, jsx_runtime_1.jsx)("span", { className: "bg-bubble-pale px-1 text-ink-bar", children: error }) : null] }));
}
/**
 * The moderator badge after the reader's own name, top right (Luke, 2026-11-20: "show and hide button is at the end of username
 * with a badge icon"): it shows and hides the moderator tools on the page, which start hidden. A text mark, no drawn badge.
 * Nothing for somebody who isn't a moderator.
 */
function ModToolsKey() {
    const { role, toolsOn, setToolsShown } = (0, ModerationProvider_1.useModeration)();
    if (!role.moderator)
        return null;
    return ((0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": toolsOn, onClick: () => setToolsShown(!toolsOn), title: toolsOn ? 'Hide moderator tools' : 'Show moderator tools', "aria-label": toolsOn ? 'Hide moderator tools' : 'Show moderator tools', className: `${toolsOn ? controls_1.PLATE_PRESSED : controls_1.PLATE} ml-1 shrink-0`, "data-mod-tools-key": true, ...(0, explain_1.explain)(toolsOn ? 'Hides the moderator tools on every page.' : 'Shows the moderator tools on every page: HIDE, REMOVE, PIN and BAN keys beside posts, comments and people.', 'They start hidden so pages look as everyone else sees them. Only moderators have this badge.'), children: toolsOn ? '⛨ MOD' : '[ ⛨ MOD ]' }));
}
