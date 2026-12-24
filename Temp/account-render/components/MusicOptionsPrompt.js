"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = MusicOptionsPrompt;
const jsx_runtime_1 = require("react/jsx-runtime");
const controls_1 = require("../lib/ui/controls");
const keys_in_picture_1 = require("../lib/watch/keys-in-picture");
const use_profile_autoplay_1 = require("../lib/profile/use-profile-autoplay");
const AuthProvider_1 = require("./AuthProvider");
const MusicPlayerProvider_1 = require("./MusicPlayerProvider");
const PopoutWindow_1 = __importDefault(require("./PopoutWindow"));
const explain_1 = require("../lib/ui/explain");
/**
 * The player's options, one window for every way in.
 *
 * The profile screen opens this the first time there is a track to play; the player's
 * gear reopens it later. Everything here is the visitor's own choice and survives a reload:
 * the volume and "don't show again" in the player's store, PROFILE SONGS PLAY WHEN I VISIT in
 * the visitor's switch (`../lib/profile/use-profile-autoplay.ts`).
 */
function MusicOptionsPrompt({ onClose }) {
    const player = (0, MusicPlayerProvider_1.useMusicPlayer)();
    const user = (0, AuthProvider_1.useOptionalAuth)()?.user ?? null;
    const keysInPicture = (0, keys_in_picture_1.useKeysInPicture)(user?.id ?? null);
    const profileSongs = (0, use_profile_autoplay_1.useAutoplayChoice)();
    return ((0, jsx_runtime_1.jsx)(PopoutWindow_1.default, { title: "PLAYER OPTIONS", onClose: onClose, maxWidth: "max-w-sm", 
        // Empty on purpose: no title-bar tip (the title names it; SPEC-less-text.md).
        status: "", children: (0, jsx_runtime_1.jsxs)("div", { className: "space-y-3 text-label font-bold text-ink", children: [(0, jsx_runtime_1.jsxs)("label", { className: "flex items-center gap-2", children: [(0, jsx_runtime_1.jsx)("span", { className: "w-28 shrink-0", children: "DEFAULT VOLUME" }), (0, jsx_runtime_1.jsx)("input", { type: "range", min: 0, max: 100, value: Math.round(player.volume * 100), onChange: (event) => player.setVolume(Number(event.target.value) / 100), className: "h-4 flex-1 cursor-pointer", style: { accentColor: controls_1.ACCENT_COLOUR }, "aria-label": "Default volume" }), (0, jsx_runtime_1.jsx)("span", { className: "w-7 text-right", children: Math.round(player.volume * 100) })] }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => (0, use_profile_autoplay_1.setAutoplayChoice)(!profileSongs), "aria-pressed": profileSongs, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)(profileSongs ? 'Stops profile songs playing by themselves when you visit a profile.' : 'Lets a profile\'s song start by itself when you visit, if its owner allows it too.', 'Only when the owner has PLAY MY SONG TO VISITORS on as well, and never over something you already have on.'), "data-player-options-autoplay": profileSongs ? 'on' : 'off', children: profileSongs ? '[ PROFILE SONGS PLAY WHEN I VISIT: ON ]' : '[ PROFILE SONGS PLAY WHEN I VISIT: OFF ]' }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => (0, keys_in_picture_1.setKeysInPicture)(!keysInPicture), "aria-pressed": keysInPicture, "aria-label": "Keys in the picture: play, skip, back, seek, sound, full screen and picture in picture also along the foot of a room's picture", title: "Also along the foot of a room's picture", className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)(keysInPicture ? 'Takes the playback keys off the foot of a room\'s picture.' : 'Puts the playback keys along the foot of a room\'s picture too.', 'Play, skip, back, seek, sound, full screen and picture in picture, where your eyes already are. Saved to your account.'), "data-keys-in-picture-toggle": keysInPicture ? 'on' : 'off', children: keysInPicture ? '[ KEYS IN THE PICTURE: ON ]' : '[ KEYS IN THE PICTURE: OFF ]' }), (0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap items-center gap-2 border-t border-ink pt-2", children: (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => {
                            player.dismissPrompt();
                            onClose();
                        }, className: controls_1.PLATE, ...(0, explain_1.explain)('Closes this and stops it opening by itself again.', 'The same options stay under OPTIONS on the music bar.'), children: "[ DON'T SHOW AGAIN ]" }) })] }) }));
}
