"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ChooseFileKey;
const jsx_runtime_1 = require("react/jsx-runtime");
const controls_1 = require("../lib/ui/controls");
/**
 * A file picker drawn as a bracket key.
 *
 * The browser's own picker ("Choose File / No file chosen") was the one control in the customiser that
 * was not a key. The input is still there - kept for the keyboard and screen readers, hidden from the
 * eye - and the key is its label, so pressing the key opens the same picker. Its focus ring is the
 * key's, read off the hidden input (`peer-focus-visible`).
 */
function ChooseFileKey({ id, accept, label, onChoose, text = '[ CHOOSE FILE ]' }) {
    return ((0, jsx_runtime_1.jsxs)("span", { className: "block", children: [(0, jsx_runtime_1.jsx)("input", { id: id, type: "file", accept: accept, "aria-label": label, onChange: (event) => {
                    const file = event.target.files?.[0];
                    // Cleared, so choosing the same file again still counts as a choice.
                    event.target.value = '';
                    if (file !== undefined)
                        onChoose(file);
                }, className: "peer sr-only" }), (0, jsx_runtime_1.jsx)("label", { htmlFor: id, className: `${controls_1.PLATE} inline-block peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-focus-ring`, children: text })] }));
}
