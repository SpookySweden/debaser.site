"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AccountGoogleLink;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const auth_repository_1 = require("../lib/auth/auth-repository");
const controls_1 = require("../lib/ui/controls");
const AuthProvider_1 = require("./AuthProvider");
const explain_1 = require("../lib/ui/explain");
const NOTE = 'text-label font-bold text-ink';
/**
 * GOOGLE on the account page (Luke, 2026-11-13): a signed-in account can link a Google account to itself, so either way
 * in reaches the same account, and unlink it again while another way in remains. Linking leaves the page for Google and
 * comes back here; the row then reads LINKED and the Google address.
 */
function AccountGoogleLink() {
    const { user } = (0, AuthProvider_1.useAuth)();
    const [link, setLink] = (0, react_1.useState)(undefined);
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [message, setMessage] = (0, react_1.useState)(null);
    const [asked, setAsked] = (0, react_1.useState)(0);
    (0, react_1.useEffect)(() => {
        if (!user)
            return;
        let live = true;
        const read = (0, auth_repository_1.getAuthRepository)().googleLink?.() ?? Promise.resolve(null);
        read
            .then((found) => live && setLink(found))
            .catch(() => live && setLink(null));
        return () => {
            live = false;
        };
    }, [user, asked]);
    if (!user)
        return null;
    const linkIt = async () => {
        setBusy(true);
        setMessage(null);
        const result = await ((0, auth_repository_1.getAuthRepository)().linkGoogle?.() ?? Promise.resolve({ ok: false, error: 'GOOGLE SIGN-IN IS NOT SET UP YET.' }));
        // On success the browser is already leaving for Google; only a refusal stays here to be read.
        if (!result.ok) {
            setMessage(result.error);
            setBusy(false);
        }
    };
    const unlinkIt = async () => {
        setBusy(true);
        setMessage(null);
        const result = await ((0, auth_repository_1.getAuthRepository)().unlinkGoogle?.() ?? Promise.resolve({ ok: false, error: 'NO GOOGLE ACCOUNT IS LINKED.' }));
        setMessage(result.ok ? 'GOOGLE UNLINKED.' : result.error);
        setBusy(false);
        setAsked((count) => count + 1);
    };
    return ((0, jsx_runtime_1.jsxs)("div", { className: "mt-3 p-2", "data-account-google": true, children: [(0, jsx_runtime_1.jsx)("p", { className: NOTE, children: "GOOGLE ACCOUNT" }), link === undefined ? ((0, jsx_runtime_1.jsx)("p", { className: `${NOTE} mt-1`, children: "READING..." })) : link?.linked ? ((0, jsx_runtime_1.jsxs)("p", { className: `${NOTE} mt-1`, children: ["LINKED", link.email ? `: ${link.email.toUpperCase()}` : '', ". YOU CAN SIGN IN WITH GOOGLE OR YOUR EMAIL."] })) : ((0, jsx_runtime_1.jsx)("p", { className: `${NOTE} mt-1`, children: "NOT LINKED. LINK ONE TO SIGN IN WITH GOOGLE AS WELL AS YOUR EMAIL." })), (0, jsx_runtime_1.jsxs)("div", { className: "mt-2 flex flex-wrap items-center gap-2", children: [link?.linked ? (link.canUnlink ? ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void unlinkIt(), disabled: busy, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)('Unlinks your Google account from this one: you sign in with your email and password only.', 'Only offered while another way in remains, so you are never locked out.'), children: busy ? '[ WORKING... ]' : '[ UNLINK GOOGLE ]' })) : null) : ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void linkIt(), disabled: busy || link === undefined, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)('Takes you to Google to pick an account, then back here with it linked to this one.', 'Then signing in with Google or with your email both reach this same account.'), children: busy ? '[ GOING TO GOOGLE... ]' : '[ LINK GOOGLE ACCOUNT ]' })), message === null ? null : (0, jsx_runtime_1.jsx)("p", { className: NOTE, children: message })] })] }));
}
