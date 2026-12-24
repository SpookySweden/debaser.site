"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AccountProfilePanel;
const jsx_runtime_1 = require("react/jsx-runtime");
const track_context_1 = require("../lib/audio/track-context");
const link_1 = __importDefault(require("next/link"));
const react_1 = require("react");
const profile_track_1 = require("../lib/audio/profile-track");
const elements_1 = require("../lib/profile/elements");
const use_public_profile_1 = require("../lib/profile/use-public-profile");
const use_profile_autoplay_1 = require("../lib/profile/use-profile-autoplay");
const visibility_1 = require("../lib/profile/visibility");
const controls_1 = require("../lib/ui/controls");
const use_compact_viewport_1 = require("../lib/ui/use-compact-viewport");
const MusicPlayerProvider_1 = require("./MusicPlayerProvider");
const MusicOptionsPrompt_1 = __importDefault(require("./MusicOptionsPrompt"));
const ProfileAvatar_1 = __importDefault(require("./ProfileAvatar"));
const ProfileCustomiserWindow_1 = __importDefault(require("./ProfileCustomiserWindow"));
const avatar_crop_1 = require("../lib/profile/avatar-crop");
const explain_1 = require("../lib/ui/explain");
/**
 * The account page's profile section.
 *
 * Shows the public face as it stands, and opens the customiser pop-up - the
 * self-contained console where the picture, bio, tags and visibility are set.
 *
 * On a phone it also hands the account's own song to the player, which is folded away
 * there: the music still plays, and the page is not covered by a bar to make it play.
 */
function AccountProfilePanel({ userId }) {
    const { profile, ready } = (0, use_public_profile_1.usePublicProfile)(userId);
    // `?edit=1`: sent here to edit, straight after getting a lost account back. Only ever drawn signed in, so never on the server.
    const [customising, setCustomising] = (0, react_1.useState)(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('edit') === '1');
    const [showOptions, setShowOptions] = (0, react_1.useState)(false);
    const player = (0, MusicPlayerProvider_1.useMusicPlayer)();
    const compact = (0, use_compact_viewport_1.useCompactViewport)();
    const profileSongs = (0, use_profile_autoplay_1.useAutoplayChoice)();
    const ownTrack = (0, elements_1.currentProfileElement)(profile, 'track');
    /** The src already handed over, so the song is not re-assigned on every render. */
    const assigned = (0, react_1.useRef)(null);
    (0, react_1.useEffect)(() => {
        if (!ready || ownTrack === undefined)
            return;
        if (assigned.current === ownTrack.src)
            return;
        assigned.current = ownTrack.src;
        // A phone's player is folded away, so this is the one way a profile's track starts on its own there: only when both
        // ends allow it, the visitor's PROFILE SONGS PLAY WHEN I VISIT and the owner's PLAY MY SONG TO VISITORS (SPEC-profile-pages.md
        // part 3; the gear's old AUTOPLAY PROFILES became the visitor's switch, coordinator-1206, 2026-12-06). Otherwise the options
        // pop-up asks how it should behave - once - until the visitor says not to show it
        // again (the player's gear reopens it later).
        if (profileSongs && profile.songAutoplay === true && compact) {
            player.assign((0, profile_track_1.elementAsTrack)(profile, ownTrack), {
                loop: true,
                autoplay: true,
                origin: {
                    origin: 'profile',
                    href: `/profile/${encodeURIComponent(profile.userId)}`,
                    where: `THE PROFILE OF ${profile.displayName.toUpperCase()}`,
                    context: (0, track_context_1.profileContext)(profile.displayName),
                },
            });
            return;
        }
        if (player.promptDismissed)
            return;
        // Deferred a frame so the pop-up does not set state synchronously in the effect.
        const frame = window.requestAnimationFrame(() => setShowOptions(true));
        return () => window.cancelAnimationFrame(frame);
    }, [compact, ownTrack, player, profile, profileSongs, ready]);
    return ((0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("div", { className: "title-line text-accent-ink", children: (0, jsx_runtime_1.jsx)("span", { children: "PUBLIC PROFILE" }) }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-3 p-3 sm:flex-row", children: [(0, jsx_runtime_1.jsx)(ProfileAvatar_1.default, { version: (0, visibility_1.currentAvatarVersion)(profile), displayName: profile.displayName, size: 128, crop: (0, avatar_crop_1.displayCrop)(profile) }), (0, jsx_runtime_1.jsx)("div", { className: "min-w-0 flex-1 space-y-1 text-label font-bold text-ink", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-1 pt-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setCustomising(true), "aria-haspopup": "dialog", className: controls_1.PLATE_MAIN, ...(0, explain_1.explain)('Opens the profile editor: your picture, track, name, bio, name colour, tags, character and privacy.', 'Changes are kept when you press SAVE or file a version; it asks before closing on unsaved work.'), children: "[ EDIT PROFILE ]" }), (0, jsx_runtime_1.jsx)(link_1.default, { href: `/profile/${encodeURIComponent(userId)}`, className: controls_1.PLATE_LINK, ...(0, explain_1.explain)('Goes to your profile page, as other people see it.', 'To check how your picture, track and words look to visitors.'), children: "[ VIEW PROFILE ]" })] }) })] }), customising ? (0, jsx_runtime_1.jsx)(ProfileCustomiserWindow_1.default, { userId: userId, onClose: () => setCustomising(false) }) : null, showOptions ? (0, jsx_runtime_1.jsx)(MusicOptionsPrompt_1.default, { onClose: () => setShowOptions(false) }) : null] }));
}
