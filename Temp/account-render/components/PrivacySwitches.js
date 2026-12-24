"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRIVACY_SWITCHES = void 0;
exports.default = PrivacySwitches;
const jsx_runtime_1 = require("react/jsx-runtime");
const ModerationStanding_1 = require("./ModerationStanding");
const react_1 = require("react");
const account_settings_1 = require("../lib/settings/account-settings");
const settings_rules_1 = require("../lib/settings/settings-rules");
const use_public_profile_1 = require("../lib/profile/use-public-profile");
const controls_1 = require("../lib/ui/controls");
const recommendations_1 = require("../lib/web/recommendations");
const explain_1 = require("../lib/ui/explain");
/** Each switch and what it shares, in the plain words the PRIVACY tab and the first-look window both use. */
exports.PRIVACY_SWITCHES = [
    { key: 'showOnline', label: 'ONLINE LAMP', note: 'OTHERS SEE YOUR LAMP, WHEN YOU WERE LAST HERE, AND WHICH STREAM YOU ARE IN.' },
    { key: 'showListening', label: 'MY LISTENING', note: "YOUR PLAYS COUNT, AND YOUR PICTURE CAN SHOW BESIDE SONGS IN OTHER PEOPLE'S PICKS." },
    { key: 'showProfileComments', label: 'PROFILE COMMENTS', note: 'PEOPLE CAN READ AND WRITE COMMENTS ON YOUR PROFILE.' },
    { key: 'showAvatarComments', label: 'PICTURE COMMENTS', note: 'PEOPLE CAN READ AND WRITE COMMENTS ON YOUR PICTURE.' },
    { key: 'showSongComments', label: 'TRACK COMMENTS', note: 'PEOPLE CAN READ AND WRITE COMMENTS ON YOUR TRACK.' },
    { key: 'showTags', label: 'TAGS', note: 'TAGS PEOPLE GAVE YOU SHOW ON YOUR PROFILE. EACH TAG ALSO HAS ITS OWN SWITCH.' },
    // SPEC-room-chat-discuss.md (Luke, 2026-11-16): on by default.
    { key: 'roomChatOnDiscuss', label: 'MY ROOM CHAT ON DISCUSSION PAGES', note: 'WHAT YOU SAY IN A ROOM WHILE SOMETHING PLAYS SHOWS ON ITS DISCUSS PAGE. FROM A PRIVATE ROOM, ONLY PEOPLE WHO WERE IN IT SEE YOUR NAME. OFF TAKES YOUR PAST LINES AWAY TOO.' },
];
/** The owner's half of the profile song playing by itself (SPEC-profile-pages.md part 3; Luke, 2026-12-05: "Owner off, visitor on"). */
const SONG_SWITCH = { label: 'PLAY MY SONG TO VISITORS', note: 'YOUR PROFILE SONG STARTS BY ITSELF FOR VISITORS WHO ALSO ALLOW IT. IT NEVER CUTS OFF SOMETHING THEY ALREADY HAVE ON.' };
/**
 * The switches, in large type, each saved the moment it is pressed (SPEC-privacy-phase-1.md).
 *
 * A row's key says what it is now, and being pressed down means ON. A whole row of words beside a small key rather
 * than a checkbox, because the people this tab is for may well be reading it from across a room.
 */
/** `withMade`: the PRIVACY tab shows the POST WHAT I MAKE switches; the first-look window, whose TURN EVERYTHING OFF does not touch them, leaves them out. */
function PrivacySwitches({ userId, withMade = true }) {
    const { profile, read, repository, refresh } = (0, use_public_profile_1.usePublicProfile)(userId);
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [fault, setFault] = (0, react_1.useState)(null);
    // PLAY MY SONG TO VISITORS (SPEC-profile-pages.md part 3): off until the owner turns it on; saved on the profile.
    const songOn = profile.songAutoplay === true;
    async function pressSong() {
        setBusy(true);
        setFault(null);
        try {
            await repository.saveProfile(userId, { songAutoplay: !songOn });
            await refresh();
        }
        catch {
            setFault('THAT DID NOT SAVE. TRY AGAIN.');
        }
        finally {
            setBusy(false);
        }
    }
    async function press(key) {
        setBusy(true);
        setFault(null);
        try {
            await repository.saveProfile(userId, { visibility: { [key]: !profile.visibility[key] } });
            await refresh();
        }
        catch {
            setFault('THAT DID NOT SAVE. TRY AGAIN.');
        }
        finally {
            setBusy(false);
        }
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-3 text-ink", children: [withMade ? (0, jsx_runtime_1.jsx)(ModerationStanding_1.BannedNotice, {}) : null, (0, jsx_runtime_1.jsxs)("ul", { children: [exports.PRIVACY_SWITCHES.map((row) => {
                        const on = profile.visibility[row.key];
                        return ((0, jsx_runtime_1.jsxs)("li", { className: "rule-pixel flex items-start justify-between gap-3 py-2", children: [(0, jsx_runtime_1.jsxs)("div", { className: "min-w-0", children: [(0, jsx_runtime_1.jsx)("p", { className: "text-heading font-bold", children: row.label }), (0, jsx_runtime_1.jsx)("p", { className: "text-prose", children: row.note })] }), (0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": on, "aria-label": `${row.label}: ${on ? 'ON' : 'OFF'}`, onClick: () => void press(row.key), disabled: busy || !read, ...(0, explain_1.explain)(on ? `Turns the ${row.label} switch off.` : `Turns the ${row.label} switch on.`, `On: ${row.note.charAt(0)}${row.note.slice(1).toLowerCase()} Saved the moment you press it.`), className: `${on ? `${controls_1.PLATE_PRESSED} cursor-pointer` : controls_1.PLATE} shrink-0 text-heading max-sm:min-h-tap`, children: ["[ ", on ? 'ON' : 'OFF', " ]"] })] }, row.key));
                    }), withMade ? ((0, jsx_runtime_1.jsxs)("li", { className: "rule-pixel flex items-start justify-between gap-3 py-2", "data-privacy-song-autoplay": songOn ? 'on' : 'off', children: [(0, jsx_runtime_1.jsxs)("div", { className: "min-w-0", children: [(0, jsx_runtime_1.jsx)("p", { className: "text-heading font-bold", children: SONG_SWITCH.label }), (0, jsx_runtime_1.jsx)("p", { className: "text-prose", children: SONG_SWITCH.note })] }), (0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": songOn, "aria-label": `${SONG_SWITCH.label}: ${songOn ? 'ON' : 'OFF'}`, onClick: () => void pressSong(), disabled: busy || !read, ...(0, explain_1.explain)(songOn ? 'Stops your song playing by itself for visitors.' : 'Lets your song play by itself for visitors.', 'It plays only for visitors who also allow it, never over something they already have on, and never for you. Saved the moment you press it.'), className: `${songOn ? `${controls_1.PLATE_PRESSED} cursor-pointer` : controls_1.PLATE} shrink-0 text-heading max-sm:min-h-tap`, children: ["[ ", songOn ? 'ON' : 'OFF', " ]"] })] })) : null] }), withMade ? (0, jsx_runtime_1.jsx)(MadeSwitches, {}) : null, withMade ? (0, jsx_runtime_1.jsx)(ModerationStanding_1.BlockedList, {}) : null, (0, jsx_runtime_1.jsx)("p", { className: "text-prose", children: "YOU STAY LISTED IN THE DIRECTORY. YOUR COUNTRY FLAG SHOWS ONLY TO PEOPLE WHO ARE SIGNED IN: SET IT IN EDIT PROFILE." }), fault === null ? null : (0, jsx_runtime_1.jsx)("p", { className: "text-prose font-bold", children: fault }), (0, jsx_runtime_1.jsx)("p", { className: "text-prose text-ink", children: recommendations_1.RECOMMEND_NOTE })] }));
}
/**
 * POST WHAT I MAKE TO THE BOARD (SPEC-forum-v3.md, M1A and M2B): a switch per kind, each on by default, saved with the
 * account's settings (`user_settings.settings.made`). Off stops new `[ MADE ]` rows; it never deletes old ones. Pressable
 * once the account's settings have been read, so a press never saves a guess over them.
 */
function MadeSwitches() {
    const switches = (0, react_1.useSyncExternalStore)(account_settings_1.subscribeToMadeSwitches, account_settings_1.madeSwitches, account_settings_1.serverMadeSwitches);
    const loaded = (0, react_1.useSyncExternalStore)(account_settings_1.subscribeToAccountSettingsLoaded, account_settings_1.accountSettingsLoaded, account_settings_1.serverAccountSettingsLoaded);
    return ((0, jsx_runtime_1.jsxs)("section", { "aria-labelledby": "made-switches-heading", "data-made-switches": true, children: [(0, jsx_runtime_1.jsx)("h3", { id: "made-switches-heading", className: "text-heading font-bold", children: "POST WHAT I MAKE TO THE BOARD" }), (0, jsx_runtime_1.jsx)("p", { className: "text-prose", children: "ONE LINE A DAY ON THE BOARD, LISTING WHAT YOU MADE PUBLIC. OFF STOPS NEW LINES; OLD ONES STAY." }), (0, jsx_runtime_1.jsx)("ul", { children: settings_rules_1.MADE_KINDS.map((row) => {
                    const on = switches[row.kind];
                    return ((0, jsx_runtime_1.jsxs)("li", { className: "rule-pixel flex items-start justify-between gap-3 py-2", children: [(0, jsx_runtime_1.jsxs)("div", { className: "min-w-0", children: [(0, jsx_runtime_1.jsx)("p", { className: "text-heading font-bold", children: row.label }), (0, jsx_runtime_1.jsx)("p", { className: "text-prose", children: row.line })] }), (0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": on, "aria-label": `Post ${row.label.toLowerCase()} to the board: ${on ? 'ON' : 'OFF'}`, onClick: () => (0, account_settings_1.setMadeSwitch)(row.kind, !on), disabled: !loaded, ...(0, explain_1.explain)(on ? `Stops posting ${row.label.toLowerCase()} to the board.` : `Starts posting ${row.label.toLowerCase()} to the board.`, 'On, one line a day on the board lists what you made public. Off stops new lines; old ones stay.'), className: `${on ? `${controls_1.PLATE_PRESSED} cursor-pointer` : controls_1.PLATE} shrink-0 text-heading max-sm:min-h-tap`, "data-made-switch": row.kind, children: ["[ ", on ? 'ON' : 'OFF', " ]"] })] }, row.kind));
                }) })] }));
}
