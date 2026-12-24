'use client';
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = CharacterEditorPanel;
const jsx_runtime_1 = require("react/jsx-runtime");
const dynamic_1 = __importDefault(require("next/dynamic"));
const browser_window_1 = require("../lib/character/browser-window");
const controls_1 = require("../lib/ui/controls");
const ProfileCharacterPicker_1 = __importDefault(require("./ProfileCharacterPicker"));
const explain_1 = require("../lib/ui/explain");
/**
 * The canvas is loaded in the browser only, and this is the whole reason the import is wrapped.
 *
 * `@react-three/fiber` reaches for `window` when its module is evaluated. This panel sits inside
 * `ProfileCustomiserWindow`, which `/account` renders on the server, so a plain import would run Three.js
 * where there is no browser and no GPU - and the build would fail before anybody saw a figure. `ssr: false`
 * is the documented escape, and `loading` is a plate rather than a spinner because nothing on this site
 * spins.
 */
const CharacterViewport = (0, dynamic_1.default)(() => Promise.resolve().then(() => __importStar(require('./CharacterViewport'))), {
    ssr: false,
    loading: () => ((0, jsx_runtime_1.jsx)("p", { className: "p-4 text-label font-bold text-ink", children: "LOADING THE WORKBENCH..." })),
});
/**
 * The character workbench: a tool strip, two views of one figure, and the shapes and properties panels - laid out
 * like a paint program's canvas window (see `CharacterViewport`).
 *
 * **A tab of its own, `[ CHAR 🐰 ]`, and it is the middle of the customiser's three.** The other two describe an
 * account - its name, its picture, what visitors may see - and this is a third kind of thing: a workbench you sit
 * at. It is a tab rather than a panel at the foot of another one because it needs the window's full width for its
 * sidebar and two viewports, and (the reason it moved) because a workbench reached by scrolling past the dressing
 * controls reads as one more field on a form rather than as a place.
 *
 * This comment previously said the opposite - "a panel at the end of the dressing tab, not a tab of its own" -
 * and was left behind when the workbench got its own tab in `ProfileCustomiserWindow`'s `TABS`. A comment that
 * contradicts the code is worse than no comment, so it is corrected rather than deleted: the reasoning above is
 * why the tab exists, and the note is what stops the old wording coming back.
 *
 * **The layout is a 50/50 split with a sidebar, and the split is the point.** A figure being built from a
 * skeleton is easy to get wrong in one axis and right in another - an arm that reads correctly from the
 * front but sits behind the body from the side - and those two facts have to be visible at once or the
 * second one is never noticed. Hence front and side side by side rather than one view with a toggle.
 *
 * The workspace carries an **explicit height** rather than `flex-1`, because `PopoutWindow` scrolls its body
 * with `overflow-y-auto`: a canvas that sized itself to its content would be a canvas with no height at all,
 * and one that stretched would fight the scroll box. The figure sits in a `sticky` frame inside that height
 * so scrolling the customiser moves the controls past and leaves the model where it is.
 */
function CharacterEditorPanel() {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "frame bg-sun-pale", children: [(0, jsx_runtime_1.jsxs)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: [(0, jsx_runtime_1.jsx)("span", { children: "CHARACTER // WORKBENCH" }), (0, jsx_runtime_1.jsx)("span", { className: "flex items-center gap-2", children: (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: browser_window_1.openCharacterBrowser, className: controls_1.PLATE, ...(0, explain_1.explain)('Opens your saved characters: keep the figure on the bench, load one back or remove one.', 'For keeping more than one figure.'), children: "[ SAVED CHARACTERS ]" }) })] }), (0, jsx_runtime_1.jsx)(ProfileCharacterPicker_1.default, {}), (0, jsx_runtime_1.jsx)("div", { className: "p-2", children: (0, jsx_runtime_1.jsx)(CharacterViewport, {}) })] }));
}
