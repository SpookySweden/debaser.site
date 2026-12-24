"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AccountConsole;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const react_1 = require("react");
const controls_1 = require("../lib/ui/controls");
const AccountDetails_1 = __importDefault(require("./AccountDetails"));
const AccountForms_1 = __importDefault(require("./AccountForms"));
const AuthProvider_1 = require("./AuthProvider");
const PrivacySwitches_1 = __importDefault(require("./PrivacySwitches"));
const HistoryPanel_1 = __importDefault(require("./HistoryPanel"));
const TabWatchesPanel_1 = __importDefault(require("./TabWatchesPanel"));
const ThumbsPanel_1 = __importDefault(require("./ThumbsPanel"));
const explain_1 = require("../lib/ui/explain");
/** `/account?tab=privacy` opens the PRIVACY tab. Read once, as the page arrives; nothing draws from it before sign-in has been read. */
function tabAsked() {
    if (typeof window === 'undefined')
        return 'account';
    return new URLSearchParams(window.location.search).get('tab') === 'privacy' ? 'privacy' : 'account';
}
/**
 * The account page body.
 *
 * One line says who is signed in, then the page itself: account creation and log in for a guest, the
 * account's own tabs once signed in. The contents list that used to sit between them is gone
 * (SPEC-efficiency.md, 2026-10-23): it named the four sections that were right below it.
 */
function AccountConsole() {
    const { user, status } = (0, AuthProvider_1.useAuth)();
    const [tab, setTab] = (0, react_1.useState)(tabAsked);
    if (status === 'loading') {
        return ((0, jsx_runtime_1.jsx)("p", { className: "p-3 text-key font-bold text-ink", children: "LOADING..." }));
    }
    if (user === null) {
        return ((0, jsx_runtime_1.jsx)("div", { className: "space-y-3", children: (0, jsx_runtime_1.jsx)(AccountForms_1.default, {}) }));
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-3", children: [(0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap items-center gap-1 px-3 pt-3", role: "tablist", "aria-label": "Account", children: ['account', 'privacy'].map((entry) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", role: "tab", "aria-selected": tab === entry, onClick: () => setTab(entry), className: tab === entry ? `${controls_1.PLATE_PRESSED} cursor-pointer` : controls_1.PLATE, ...(0, explain_1.explain)(entry === 'account' ? "Shows your account: your profile's keys, your name, email and password, and your board activity." : 'Shows the PRIVACY switches: what other people may see of you, and who you blocked.', entry === 'account' ? 'Where you change how you sign in and what you are called.' : 'Each switch saves the moment you press it.'), children: ["[ ", entry.toUpperCase(), " ]"] }, entry))) }), tab === 'account' ? ((0, jsx_runtime_1.jsx)(AccountDetails_1.default, {})) : ((0, jsx_runtime_1.jsxs)("section", { id: "privacy", children: [(0, jsx_runtime_1.jsx)("div", { className: "title-line text-accent-ink", children: (0, jsx_runtime_1.jsx)("span", { children: "PRIVACY" }) }), (0, jsx_runtime_1.jsxs)("div", { className: "p-3", children: [(0, jsx_runtime_1.jsx)(PrivacySwitches_1.default, { userId: user.id }), (0, jsx_runtime_1.jsx)("div", { className: "mt-4", children: (0, jsx_runtime_1.jsx)(HistoryPanel_1.default, {}) }), (0, jsx_runtime_1.jsx)("div", { className: "mt-4", children: (0, jsx_runtime_1.jsx)(ThumbsPanel_1.default, {}) }), (0, jsx_runtime_1.jsx)("div", { className: "mt-4", children: (0, jsx_runtime_1.jsx)(TabWatchesPanel_1.default, {}) }), (0, jsx_runtime_1.jsx)("p", { className: "mt-4 text-label font-bold text-ink", children: (0, jsx_runtime_1.jsx)(link_1.default, { href: "/privacy", className: "underline", children: "READ THE PRIVACY POLICY" }) })] })] }))] }));
}
