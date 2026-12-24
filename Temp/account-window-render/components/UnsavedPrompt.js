'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = UnsavedPrompt;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const controls_1 = require("../lib/ui/controls");
const unsaved_changes_1 = require("../lib/profile/unsaved-changes");
const PopoutWindow_1 = __importDefault(require("./PopoutWindow"));
const explain_1 = require("../lib/ui/explain");
/**
 * "You have unsaved changes" - as a window that lists them, with the list folded away by default.
 *
 * **The list is collapsible, and closed by default, which is the opposite of what a warning usually does.** A
 * three-line summary at the top already tells a reader whether they care; expanding is for the ones who do not
 * trust the summary or cannot remember what they did. Opening it automatically would make every close a wall of
 * text, and the reader who is closing *on purpose* would learn to click through - which is exactly how a prompt
 * stops being read.
 *
 * **The count is in the title bar and on the button that opens the list**, so the number is visible in both states.
 * Hiding it inside the collapsed region would mean the reader who most needs it - the one who has not expanded -
 * cannot see it.
 *
 * **Three ways out, and the safe one is the one that looks like the default.** `[ KEEP EDITING ]` comes first and is
 * styled as the ordinary plate; discarding is on its own after a separator and wears the warning colour, because
 * the whole point of this window is to make losing work take a deliberate second press.
 */
function UnsavedPrompt({ changes, intent, onStay, onDiscard, onSave }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const [busy, setBusy] = (0, react_1.useState)(false);
    const what = intent === 'close' ? 'CLOSING' : intent === 'leave' ? 'LEAVING' : 'SWITCHING TAB';
    return ((0, jsx_runtime_1.jsx)(PopoutWindow_1.default, { title: "UNSAVED CHANGES", onClose: onStay, maxWidth: "max-w-xl", dismissOnBackdrop: false, 
        // Empty on purpose: no title-bar tip. PopoutWindow's fallback ("CLICK THE DESKTOP TO CLOSE") is wrong here.
        status: "", children: (0, jsx_runtime_1.jsxs)("div", { className: "space-y-2 text-label text-ink", children: [(0, jsx_runtime_1.jsxs)("p", { className: "font-bold", children: [(0, unsaved_changes_1.summarise)(changes), ". ", what, " LOSES THEM. NO UNDO."] }), (0, jsx_runtime_1.jsxs)("div", { className: "frame bg-sun-pale", children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => setOpen((current) => !current), "aria-expanded": open, "aria-controls": "unsaved-list", className: "flex w-full cursor-pointer items-center justify-between border-b-line border-b-ink-plate px-2 py-1 text-left font-bold hover:bg-ice", ...(0, explain_1.explain)(open ? 'Folds the list of changes away.' : 'Lists what you changed and have not saved.', open ? 'The count stays in view.' : 'To decide whether it is worth keeping.'), children: [(0, jsx_runtime_1.jsxs)("span", { children: [open ? '▼' : '▶', " WHAT IS UNSAVED"] }), (0, jsx_runtime_1.jsxs)("span", { children: ["[ ", changes.length, " ]"] })] }), (0, jsx_runtime_1.jsx)("ol", { id: "unsaved-list", hidden: !open, className: "divide-y divide-ink", children: changes.map((change, index) => ((0, jsx_runtime_1.jsxs)("li", { className: "px-2 py-1", children: [(0, jsx_runtime_1.jsxs)("p", { className: "font-bold", children: [change.label, (0, jsx_runtime_1.jsx)("span", { className: "ml-2 font-normal text-ink-quiet", children: change.tab === 'layout' ? 'ON THE PAGE' : `ON THE ${change.tab.toUpperCase()} TAB` })] }), (0, jsx_runtime_1.jsx)("p", { className: "text-ink-quiet", children: change.detail })] }, `${change.tab}-${change.label}-${index}`))) })] }), changes.some((change) => change.tab === 'character') ? ((0, jsx_runtime_1.jsx)("p", { className: "text-ink-quiet", children: "ONLY [ SAVED CHARACTERS ] ON THE CHAR TAB KEEPS THE FIGURE." })) : null, (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2 pt-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: onStay, className: controls_1.PLATE_LARGE, autoFocus: true, ...(0, explain_1.explain)('Closes this question and goes back to editing.', 'Nothing is lost.'), children: "[ KEEP EDITING ]" }), onSave === undefined ? null : ((0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE, disabled: busy, onClick: () => {
                                setBusy(true);
                                // The caller saves what it can and then closes; `busy` is only here so a second press while the
                                // write is in flight cannot fire a second one.
                                void Promise.resolve(onSave()).finally(() => setBusy(false));
                            }, ...(0, explain_1.explain)('Saves what can be saved, then carries on.', 'Not kept by this: the CHAR figure, and an uploaded picture or track you have not filed.'), children: busy ? '[ SAVING… ]' : '[ SAVE ]' })), (0, jsx_runtime_1.jsx)("span", { className: "grow" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: onDiscard, className: "key key-fill cursor-pointer [--key-fill:var(--color-bubble-pale)] px-2 py-0.5 text-label text-ink-bar hover:[--key-fill:var(--color-sun)] hover:text-ink-plate focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring-accent active:translate-y-press active:[--key-fill:var(--color-bubble)] active:text-ink-plate max-sm:min-h-tap max-sm:px-3 max-sm:py-2 max-sm:text-sm", ...(0, explain_1.explain)('Throws your unsaved changes away and carries on.', 'For when they are not worth keeping.', explain_1.NOTE.undo), children: "[ DISCARD ]" })] })] }) }));
}
