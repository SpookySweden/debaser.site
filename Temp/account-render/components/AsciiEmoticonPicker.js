"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AsciiEmoticonPicker;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const ascii_emoticons_1 = require("../lib/comms/ascii-emoticons");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
const CHIP = 'cursor-pointer rounded-none border border-ink bg-paper px-1 py-0.25 font-mono text-key text-ink hover:bg-sun-pale';
/**
 * The emoticon shelf, behind one small button.
 *
 * Everything here is ASCII, because the site is: the faces are the ones a keyboard
 * makes, and there is not a single picture in the list - which also means an emoticon
 * survives being copied out of the site, mailed, or read by somebody with images
 * switched off. It opens over the composer rather than beside it, so a long shelf
 * never changes the shape of the page.
 */
function AsciiEmoticonPicker({ onPick, disabled = false }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    return ((0, jsx_runtime_1.jsxs)("div", { className: "relative", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setOpen(!open), disabled: disabled, className: controls_1.PLATE, ...(0, explain_1.explain)(open ? 'Folds the shelf of text faces away.' : 'Opens a shelf of faces made out of characters.', open ? 'To get back to your message.' : 'To drop one into your message.'), children: open ? '[ CLOSE ]' : '[ :) EMOTICONS ]' }), open ? ((0, jsx_runtime_1.jsx)("div", { className: "absolute bottom-full left-0 z-20 mb-1 w-[22rem] frame bg-sun-pale p-2 shadow-none", children: ascii_emoticons_1.ASCII_EMOTICONS.map((group, index) => ((0, jsx_runtime_1.jsxs)("div", { className: index === 0 ? undefined : 'mt-2', children: [(0, jsx_runtime_1.jsx)("p", { className: "text-label font-bold text-ink", children: group.label }), (0, jsx_runtime_1.jsx)("ul", { className: "mt-1 flex flex-wrap gap-1", children: group.emoticons.map((emoticon) => ((0, jsx_runtime_1.jsx)("li", { children: (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => onPick(emoticon.text), className: CHIP, title: emoticon.about, ...(0, explain_1.explain)('Puts this face into the message you are writing.', 'It is plain characters, so it survives being copied anywhere.'), children: emoticon.text }) }, emoticon.text))) })] }, group.id))) })) : null] }));
}
