'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ConfirmKey;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const explain_1 = require("../lib/ui/explain");
/**
 * A key that asks first (Luke, 2026-11-29: deletes, wipes and handing a group over should not happen at once): the first
 * press turns it into its question, the second does the thing, and leaving the key puts it back. A double-click counts as
 * one press, so it cannot answer its own question. Give a question no shorter than the label, so the key is still under
 * the pointer when it asks.
 */
function ConfirmKey({ label, question, onConfirm, name, askingName, what, askingWhat, why, note, ...button }) {
    const [asking, setAsking] = (0, react_1.useState)(false);
    return ((0, jsx_runtime_1.jsx)("button", { ...button, type: "button", "aria-label": asking ? askingName : name, "data-ask-first": "", "data-asking": asking ? '' : undefined, onClick: (event) => {
            if (event.detail > 1)
                return;
            if (asking)
                onConfirm();
            setAsking(!asking);
        }, onBlur: () => setAsking(false), ...(0, explain_1.explain)(asking ? askingWhat : what, why, note), children: asking ? question : label }));
}
