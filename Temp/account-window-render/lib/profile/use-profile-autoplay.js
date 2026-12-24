'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useAutoplayChoice = useAutoplayChoice;
exports.setAutoplayChoice = setAutoplayChoice;
exports.useProfileAutoplay = useProfileAutoplay;
const react_1 = require("react");
const MusicPlayerProvider_1 = require("../../components/MusicPlayerProvider");
const follow_1 = require("../audio/follow");
const profile_track_1 = require("../audio/profile-track");
const track_context_1 = require("../audio/track-context");
const settings_bus_1 = require("../settings/settings-bus");
const sound_gate_1 = require("../watch/sound-gate");
const autoplay_1 = require("./autoplay");
/*
 * The profile song plays by itself, on the profile window's side (SPEC-profile-pages.md part 3): the viewer's switch, the
 * browser's word on sound, and `decideAutoplay` run on open, on the next profile, on the switch turned off and on leaving.
 * The rules themselves are `./autoplay.ts`; the player keeps the song out of the viewer's queue and counts (`playProfileSong`).
 */
// ---- the viewer's switch: PLAY PROFILE SONGS WHEN I VISIT ------------------------------------------------------------
const listeners = new Set();
/** The choice for this visit only, when this browser's storage can't be written. */
let held = null;
function storedChoice() {
    try {
        return window.localStorage.getItem(autoplay_1.AUTOPLAY_CHOICE_KEY) ?? held;
    }
    catch {
        return held;
    }
}
function subscribe(listener) {
    listeners.add(listener);
    const stop = (0, settings_bus_1.subscribeToAccountSettings)(listener);
    const fromTab = (event) => {
        if (event.key === autoplay_1.AUTOPLAY_CHOICE_KEY)
            listener();
    };
    window.addEventListener('storage', fromTab);
    return () => {
        listeners.delete(listener);
        stop();
        window.removeEventListener('storage', fromTab);
    };
}
/** The gear's old AUTOPLAY PROFILES: ON, written down as the viewer's switch once per page (`carriedChoice`). */
let carried = false;
function carryOldChoice() {
    if (carried)
        return;
    carried = true;
    try {
        const value = (0, autoplay_1.carriedChoice)(window.localStorage.getItem(autoplay_1.AUTOPLAY_CHOICE_KEY), window.localStorage.getItem(autoplay_1.OLD_PLAYER_SETTINGS_KEY));
        if (value === null)
            return;
        window.localStorage.setItem(autoplay_1.AUTOPLAY_CHOICE_KEY, value);
    }
    catch {
        return;
    }
    for (const listener of listeners)
        listener();
}
/** On unless the viewer turned it off (a guest's browser keeps its own). On for the server, which has no storage. */
function useAutoplayChoice() {
    (0, react_1.useEffect)(() => carryOldChoice(), []);
    return (0, autoplay_1.autoplayChoiceFrom)((0, react_1.useSyncExternalStore)(subscribe, storedChoice, () => null));
}
function setAutoplayChoice(on) {
    const value = (0, autoplay_1.autoplayChoiceValue)(on);
    try {
        window.localStorage.setItem(autoplay_1.AUTOPLAY_CHOICE_KEY, value);
        held = null;
    }
    catch {
        held = value;
    }
    (0, settings_bus_1.noteSettingChanged)('profileAutoplay');
    for (const listener of listeners)
        listener();
}
// ---- the browser's word on sound ---------------------------------------------------------------------------------
function soundWord() {
    return (0, sound_gate_1.soundAllowed)() ? 'open' : (0, sound_gate_1.soundWaiting)() ? 'waiting' : 'unknown';
}
// ---- the window's side ---------------------------------------------------------------------------------------------
/** How many profile windows show each song now: a window that closes leaves the song alone while another still shows it. */
const showing = new Map();
function useProfileAutoplay(profile, song, owner) {
    const player = (0, MusicPlayerProvider_1.useMusicPlayer)();
    const viewerOn = useAutoplayChoice();
    const sound = (0, react_1.useSyncExternalStore)(sound_gate_1.subscribeSoundGate, soundWord, () => 'unknown');
    (0, react_1.useEffect)(() => (0, sound_gate_1.askForSound)(), []);
    const songSrc = profile !== null && song !== undefined ? song.src : null;
    const marked = player.autoplayedSrc;
    const step = (0, autoplay_1.decideAutoplay)({
        ownerAllows: profile?.songAutoplay === true,
        viewerAllows: viewerOn,
        songSrc,
        ownProfile: owner,
        chosenPlaying: (player.playing && marked === null) || player.room !== null || (0, follow_1.isFollowing)(),
        autoplayedSrc: marked,
        sound,
    });
    // One start per profile shown: a song the viewer paused or stopped is not started again by itself, and a visit that opened
    // over the viewer's own song (the glow) never starts it.
    const started = (0, react_1.useRef)(null);
    const latest = (0, react_1.useRef)(player);
    (0, react_1.useEffect)(() => {
        latest.current = player;
    });
    (0, react_1.useEffect)(() => {
        if (songSrc === null)
            return;
        showing.set(songSrc, (showing.get(songSrc) ?? 0) + 1);
        return () => {
            const left = (showing.get(songSrc) ?? 1) - 1;
            if (left > 0)
                showing.set(songSrc, left);
            else
                showing.delete(songSrc);
        };
    }, [songSrc]);
    (0, react_1.useEffect)(() => {
        if (step === 'stop') {
            // A window still reading its profile has nothing to say yet: the window it replaced stops its own song on leaving.
            if (profile !== null)
                player.stopAutoplayed();
            return;
        }
        if ((step !== 'play' && step !== 'glow') || profile === null || song === undefined)
            return;
        const key = `${profile.userId} ${song.src}`;
        if (started.current === key)
            return;
        started.current = key;
        // A visit that opened over the viewer's own song only glows: pausing theirs later does not start this one.
        if (step === 'glow')
            return;
        player.playProfileSong((0, profile_track_1.elementAsTrack)(profile, song), {
            origin: 'profile',
            href: `/profile/${encodeURIComponent(profile.userId)}`,
            where: `THE PROFILE OF ${profile.displayName.toUpperCase()}`,
            context: (0, track_context_1.profileContext)(profile.displayName),
        });
        // Only a change of step (or of the song) acts: the player itself changes on every tick of the clock.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [step, songSrc, profile?.userId]);
    // Leaving the profile: a song still untouched since it started by itself stops; a touched one plays on. A moment later,
    // not at once: when the next page is a profile whose song takes over, its window starts that song in the same commit (the
    // mark moves on), and `stopAutoplayed(src)` then leaves it alone; stopping first would lose what the bar held before. A
    // window opened again on the same profile shows the same song by then (`showing`): it plays on.
    (0, react_1.useEffect)(() => () => {
        const now = latest.current;
        const src = now.autoplayedSrc;
        if ((0, autoplay_1.stepOnLeave)(src) !== 'stop' || src === null)
            return;
        window.setTimeout(() => {
            if ((showing.get(src) ?? 0) === 0)
                now.stopAutoplayed(src);
        }, 0);
    }, []);
    const trackOn = songSrc !== null && player.track?.src === songSrc && player.playing;
    return {
        glow: step === 'glow' && !trackOn,
        waiting: step === 'wait',
        autoplayed: songSrc !== null && marked === songSrc,
        viewerOn,
    };
}
