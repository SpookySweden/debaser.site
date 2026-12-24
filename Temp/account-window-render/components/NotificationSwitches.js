'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = NotificationSwitches;
const jsx_runtime_1 = require("react/jsx-runtime");
const notify_settings_store_1 = require("../lib/notifications/notify-settings-store");
const prefs_1 = require("../lib/notifications/prefs");
const controls_1 = require("../lib/ui/controls");
const AuthProvider_1 = require("./AuthProvider");
const CommsProvider_1 = require("./CommsProvider");
const ProfileName_1 = __importDefault(require("./ProfileName"));
const explain_1 = require("../lib/ui/explain");
/**
 * PREFERENCES' NOTIFICATIONS section (SPEC-notifications.md, answers 5B and 6A): one key per kind, pressed in while on, covering
 * the bell, DESK, the balloon and (in phase 2) the weekly email alike; BALLOONS for the pop-up alone; and the people
 * picked with TELL ME WHEN LIVE, each with `[ × ]`. Saved to the account. Signed out there is nothing to switch.
 */
/** What each kind's switch covers, for the EXPLAIN box. */
const KIND_WORDS = {
    replies: { what: 'Turns notices on or off for replies to your posts and for being tagged.', why: 'Covers the bell, DESK, the balloon and the weekly email alike. Pressed in means on.' },
    letters: { what: 'Turns notices on or off for letters and recommendations sent to you.', why: 'Covers the bell, DESK, the balloon and the weekly email alike. Pressed in means on.' },
    live: { what: 'Turns notices on or off for when people you picked with TELL ME WHEN LIVE make their room live.', why: 'The people you picked are listed below, each with a key to stop.' },
    comic: { what: 'Turns notices on or off for new pages of the comic.', why: 'Off until you turn it on (following the comic turns it on). Pressed in means on.' },
    invites: { what: 'Turns notices on or off for invitations to play a game.', why: 'Covers the bell, DESK, the balloon and the weekly email alike. Pressed in means on.' },
};
function NotificationSwitches() {
    const { user } = (0, AuthProvider_1.useAuth)();
    const me = user?.id ?? null;
    const { ready, prefs, watches, error } = (0, notify_settings_store_1.useNotifySettings)(me);
    const { accounts } = (0, CommsProvider_1.useComms)();
    if (me === null)
        return null;
    const nameOf = (id) => accounts.find((account) => account.id === id)?.displayName ?? 'SOMEONE';
    return ((0, jsx_runtime_1.jsxs)("section", { className: "mt-2", "data-notification-switches": true, children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, title: "What tells you, on the site", children: (0, jsx_runtime_1.jsx)("span", { children: "NOTIFICATIONS" }) }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-1 p-2", role: "group", "aria-label": "Notifications", children: [prefs_1.KIND_SWITCHES.map(({ key, label }) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": prefs[key], disabled: !ready, onClick: () => void (0, notify_settings_store_1.setNotifySwitch)(key, !prefs[key]), className: prefs[key] ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-notify-switch": key, ...(0, explain_1.explain)(KIND_WORDS[key]?.what ?? `Turns notices on or off for ${label}.`, KIND_WORDS[key]?.why), children: ["[ ", label, " ]"] }, key))), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": prefs.balloons, disabled: !ready, onClick: () => void (0, notify_settings_store_1.setNotifySwitch)('balloons', !prefs.balloons), className: prefs.balloons ? controls_1.PLATE_PRESSED : controls_1.PLATE, title: "THE POP-UP AT THE BOTTOM RIGHT", "data-notify-switch": "balloons", ...(0, explain_1.explain)('Turns the pop-up balloon at the bottom right on or off.', 'Off, notices still reach the bell and DESK, just without popping up. Saved to your account.'), children: "[ BALLOONS ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": prefs.weeklyEmail, disabled: !ready, onClick: () => void (0, notify_settings_store_1.setNotifySwitch)('weeklyEmail', !prefs.weeklyEmail), className: prefs.weeklyEmail ? controls_1.PLATE_PRESSED : controls_1.PLATE, title: "SUNDAY EVENINGS: WHAT YOU HAVEN'T READ YET", "data-notify-switch": "weeklyEmail", ...(0, explain_1.explain)('Turns the weekly email on or off: on Sunday evenings, a list of what you have not read yet.', "Off until you turn it on. It never carries anybody's words, and every email has a link to stop it."), children: "[ WEEKLY EMAIL ]" })] }), error === null ? null : (0, jsx_runtime_1.jsx)("p", { className: "mx-2 mb-1 w-fit bg-bubble-pale px-1 text-label text-ink-bar", children: error }), watches.length === 0 ? null : ((0, jsx_runtime_1.jsxs)("div", { className: "px-2 pb-2", "data-live-watches": true, children: [(0, jsx_runtime_1.jsx)("p", { className: "text-label text-ink", children: "TELL ME WHEN LIVE:" }), (0, jsx_runtime_1.jsx)("ul", { children: watches.map((host) => ((0, jsx_runtime_1.jsxs)("li", { className: "flex items-center gap-2 py-0.5 text-key", children: [(0, jsx_runtime_1.jsx)(ProfileName_1.default, { author: { id: host, displayName: nameOf(host) } }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void (0, notify_settings_store_1.setLiveWatch)(host, false), className: `${controls_1.PLATE} ml-auto`, "aria-label": `Stop telling me when ${nameOf(host)} goes live`, title: "STOP", ...(0, explain_1.explain)(`Stops telling you when ${nameOf(host)} goes live, and takes them off this list.`, 'TELL ME WHEN LIVE on their room picks them again.'), children: "[ \u00D7 ]" })] }, host))) })] }))] }));
}
