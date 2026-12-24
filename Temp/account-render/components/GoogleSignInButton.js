"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = GoogleSignInButton;
const jsx_runtime_1 = require("react/jsx-runtime");
const image_1 = __importDefault(require("next/image"));
const react_1 = require("react");
const google_1 = require("../lib/auth/google");
const on_disk_1 = require("../lib/ui/art/on-disk");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
const AuthProvider_1 = require("./AuthProvider");
/**
 * Sign in with Google: a `[ LOG IN ]` key with the Google mark beside it, and both start the same
 * sign-in.
 *
 * The backend does the work - on Supabase this sends the browser to Google and back to /account, where
 * the session lands through the auth provider's subscription - so this is the two keys and the honest
 * answer when the backend cannot do OAuth at all.
 *
 * The mark is a hand-drawn file in `assets/icons/` (the `mark-signin` slot in app/lib/ui/art/slots.ts,
 * shown at 20x20). Until it exists the key reads `[ GOOGLE ]` in text, and the file is not asked for at all: the
 * build says which art is on disk (`artOnDisk`), so the drawing shows from the first build after it lands. No logo on
 * this site is drawn in CSS or SVG.
 */
const MARK_DRAWN = (0, on_disk_1.artOnDisk)(google_1.GOOGLE_ICON_SRC);
function GoogleSignInButton({ size = 'normal', label = '[ LOG IN ]', className }) {
    const { signInWithGoogle } = (0, AuthProvider_1.useAuth)();
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [message, setMessage] = (0, react_1.useState)(null);
    async function handleClick() {
        setBusy(true);
        setMessage(null);
        const result = await signInWithGoogle();
        setBusy(false);
        // On Supabase this line is never reached: the browser has already left for
        // Google. It is the mock backend's answer that lands here.
        if (!result.ok)
            setMessage(result.error);
    }
    // Only a click's answer is shown: while the backend cannot do OAuth, the click itself says so
    // (GOOGLE_NEEDS_SUPABASE), rather than a standing note under the keys.
    const note = message;
    const key = size === 'large' ? controls_1.PLATE_LARGE : controls_1.PLATE;
    return ((0, jsx_runtime_1.jsxs)("div", { className: `space-y-1 ${className ?? ''}`, children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void handleClick(), disabled: busy, title: "Sign in with a Google account", className: `${key} disabled:cursor-wait`, ...(0, explain_1.explain)("Logs you in with your Google account: the browser goes to Google to ask, then comes back here signed in.", "The first time, it makes your account on the site. Google tells the site your email address; your Google password never reaches the site."), children: busy ? '[ OPENING GOOGLE... ]' : label }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void handleClick(), disabled: busy, "aria-label": "Log in with Google", title: "Sign in with a Google account", ...(0, explain_1.explain)("Logs you in with your Google account: the browser goes to Google to ask, then comes back here signed in.", "The first time, it makes your account on the site. Google tells the site your email address; your Google password never reaches the site."), className: `${key} inline-flex items-baseline justify-center disabled:cursor-wait max-sm:min-w-tap`, children: MARK_DRAWN ? ((0, jsx_runtime_1.jsx)(image_1.default, { src: google_1.GOOGLE_ICON_SRC, alt: "", width: 20, height: 20, 
                            // The file as drawn (40x40, k=2): the optimiser would resample it to 32 or 48 and blur it.
                            unoptimized: true, loading: "eager", className: "size-5 self-center rounded-none" })) : (
                        /* The text mark (review fixes, 2026-11-17: a bare `[ G ]` and a "not found" icon): the word itself, its G a
                           size up, built from letters only - not Google's logo, and no file asked for. */
                        (0, jsx_runtime_1.jsxs)("span", { "aria-hidden": "true", className: "whitespace-pre font-bold", children: ['[ ', (0, jsx_runtime_1.jsx)("span", { className: "text-title leading-none", children: "G" }), 'OOGLE ]'] })) })] }), note === null ? null : (0, jsx_runtime_1.jsx)("p", { className: "w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar", children: note })] }));
}
