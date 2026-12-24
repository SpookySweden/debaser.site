"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OLD_PLAYER_SETTINGS_KEY = exports.AUTOPLAY_CHOICE_KEY = void 0;
exports.autoplayChoiceFrom = autoplayChoiceFrom;
exports.autoplayChoiceValue = autoplayChoiceValue;
exports.carriedChoice = carriedChoice;
exports.autoplayAllowed = autoplayAllowed;
exports.decideAutoplay = decideAutoplay;
exports.stepOnLeave = stepOnLeave;
exports.tellsOwnRoom = tellsOwnRoom;
exports.remembersPlay = remembersPlay;
exports.keptSrc = keptSrc;
exports.stopsAtEnd = stopsAtEnd;
exports.createListenCounter = createListenCounter;
exports.autoplayEndNote = autoplayEndNote;
const listens_1 = require("../audio/listens");
/*
 * The profile song plays by itself (SPEC-profile-pages.md part 3; Luke, 2026-12-05: "Owner off, visitor on (Recommended)").
 * Kept pure: the profile window asks `decideAutoplay`, the player asks the rest, and Temp/check-profile-autoplay.cjs runs them.
 *
 * The rules: it plays only when the owner's PLAY MY SONG TO VISITORS and the viewer's PLAY PROFILE SONGS WHEN I VISIT are both
 * on and a song is filed; never on your own profile; never over something the viewer chose (the SONG key glows PLAY THEIR SONG);
 * one autoplayed song replaces another from profile to profile; leaving stops it unless the viewer touched it; a tab nobody has
 * pressed waits (PRESS ANYWHERE TO HEAR). It plays as a single and is never put in the viewer's queue.
 *
 * Counting (the SPEC's recommended option, accepted by the coordinator 2026-12-06): an autoplayed song is not a listen, not
 * HISTORY, not FOR YOU and not RADI-OH until the viewer touches it or it plays to its end.
 */
/** The viewer's switch, following the account as `profileAutoplay` in `../settings/settings-bus.ts`; a guest's browser keeps its own. */
exports.AUTOPLAY_CHOICE_KEY = 'debaser.profile.autoplay.v1';
/** On unless the viewer turned it off: missing or anything else is on (the viewer's default, part 3). */
function autoplayChoiceFrom(stored) {
    return stored !== 'off';
}
function autoplayChoiceValue(on) {
    return on ? 'on' : 'off';
}
/** Where the player kept the gear's old [ AUTOPLAY PROFILES ] switch (`playByDefault`), before the viewer's switch existed. */
exports.OLD_PLAYER_SETTINGS_KEY = 'debaser.audio.player.v1';
/**
 * The gear's old switch carried over (coordinator-1206, 2026-12-06: the gear key became the viewer's switch): a browser that
 * had pressed AUTOPLAY PROFILES: ON keeps ON, written down so no later default can flip it. Its OFF was also its default, so
 * it can't be told from never pressed: that takes the viewer's default (on). `null`: nothing to carry.
 */
function carriedChoice(stored, oldPlayerSettings) {
    if (stored !== null || oldPlayerSettings === null)
        return null;
    try {
        const old = JSON.parse(oldPlayerSettings);
        return old !== null && typeof old === 'object' && old.playByDefault === true ? autoplayChoiceValue(true) : null;
    }
    catch {
        return null;
    }
}
/** Both ends on, a song filed, and not your own profile. */
function autoplayAllowed(ask) {
    return ask.ownerAllows && ask.viewerAllows && ask.songSrc !== null && !ask.ownProfile;
}
function decideAutoplay(ask) {
    const allowed = autoplayAllowed(ask);
    if (ask.autoplayedSrc !== null) {
        if (!allowed)
            return 'stop';
        if (ask.autoplayedSrc === ask.songSrc)
            return 'keep';
        return ask.sound === 'open' ? 'play' : 'stop';
    }
    if (!allowed)
        return 'nothing';
    if (ask.chosenPlaying)
        return 'glow';
    return ask.sound === 'open' ? 'play' : 'wait';
}
/** Leaving the profile: a song still untouched since it started by itself stops; a touched one is the viewer's and plays on. */
function stepOnLeave(autoplayedSrc) {
    return autoplayedSrc === null ? 'nothing' : 'stop';
}
/* --- the player's side ---------------------------------------------------------------------------------------- */
/**
 * Whether the bar tells your own room what it is on (the room files it, and HISTORY notes it from there). Not inside a live room,
 * never a song handed over (`assign`), and never a song still untouched since it started by itself.
 */
function tellsOwnRoom(now) {
    if (!now.playing || now.held || now.src === null || now.inLiveRoom)
        return false;
    if (now.handedSrc !== null && now.handedSrc === now.src)
        return false;
    return now.autoplayedSrc !== now.src;
}
/** Whether RADI-OH's grid is written for what plays: not while it is an untouched autoplayed song. */
function remembersPlay(src, autoplayedSrc) {
    return src !== autoplayedSrc;
}
/** The last visit's track to keep: an untouched autoplayed song is never kept as the viewer's own. */
function keptSrc(src, autoplayedSrc, stored) {
    if (src === null || src === autoplayedSrc)
        return stored;
    return src;
}
/** Ending: an untouched autoplayed song stops at its end (and counts); the bar never walks on into the viewer's queue for it. */
function stopsAtEnd(src, autoplayedSrc) {
    return src !== null && src === autoplayedSrc;
}
function createListenCounter(record) {
    let src = null;
    let heard = 0;
    let last = 0;
    let logged = false;
    let held = false;
    const restart = () => {
        heard = 0;
        logged = false;
        held = false;
    };
    return {
        time(loaded, now, duration, muted, autoplayed) {
            if (loaded !== src) {
                src = loaded;
                restart();
                last = now;
                return;
            }
            // Back to the very start without a new file (stop then play, the same song picked again, a seek to 0:00): a new play.
            if (now < last && now < 1)
                restart();
            if (!muted)
                heard += (0, listens_1.heardStep)(last, now);
            last = now;
            if (!logged && src !== null && heard >= (0, listens_1.listenThreshold)(duration)) {
                logged = true;
                if (autoplayed)
                    held = true;
                else
                    record(src, 'heard');
            }
        },
        ended(autoplayed) {
            // Played to its end: an untouched autoplayed song that was really heard counts now, once.
            if (autoplayed && src !== null && heard > 0 && (!logged || held))
                record(src, 'ended');
            restart();
            last = 0;
        },
        touched(touchedSrc) {
            if (held && src === touchedSrc) {
                held = false;
                record(touchedSrc, 'touched');
            }
        },
    };
}
/** HISTORY's line for an untouched autoplayed song that played to its end (a touched one is noted through your room). */
function autoplayEndNote(track, from, lengthSeconds) {
    const where = from?.where ?? '';
    const name = /^THE PROFILE OF (.+)$/.exec(where);
    return {
        kind: 'song',
        ref: track.src,
        title: track.title,
        maker: track.credit ?? '',
        how: 'profile',
        whereLabel: where,
        whereHref: from?.href ?? null,
        addedBy: null,
        addedByName: name === null ? '' : name[1],
        lengthSeconds: lengthSeconds !== null && Number.isFinite(lengthSeconds) ? lengthSeconds : null,
    };
}
