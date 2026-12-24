'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.repeatOnEnd = repeatOnEnd;
exports.ownRepeatFor = ownRepeatFor;
exports.default = MusicPlayerProvider;
exports.useMusicPlayer = useMusicPlayer;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const barrs_1 = require("../lib/audio/barrs");
const clip_loop_1 = require("../lib/audio/clip-loop");
const up_next_1 = require("../lib/audio/up-next");
const format_1 = require("../lib/audio/format");
const follow_1 = require("../lib/audio/follow");
const loops_1 = require("../lib/audio/loops");
const repository_1 = require("../lib/audio/repository");
const tracks_1 = require("../lib/audio/tracks");
const AuthProvider_1 = require("./AuthProvider");
const bar_layout_1 = require("../lib/ui/bar-layout");
const audio_tap_1 = require("../lib/watch/audio-tap");
const history_1 = require("../lib/recommender/history");
const radio_1 = require("../lib/audio/radio");
const up_next_bar_1 = require("../lib/watch/up-next-bar");
const sound_gate_1 = require("../lib/watch/sound-gate");
const plays_1 = require("../lib/history/plays");
const autoplay_1 = require("../lib/profile/autoplay");
const bridge_1 = require("../lib/shell/bridge");
const keep_fetch_1 = require("../lib/offline/keep-fetch");
const keep_index_1 = require("../lib/offline/keep-index");
const offline_page_1 = require("../lib/offline/offline-page");
const keep_play_1 = require("../lib/offline/keep-play");
/** With no connection, how many songs not kept in a row are passed over before the bar stops. */
const MOST_PASSED_OVER = 200;
/**
 * Takes a song it can't fetch with no connection off the bar's element. The empty address takes back any plain reload
 * the sound tap has waiting (a dropped stream's network error asks for one, and the browser's cache would answer it), and
 * the pause stops what the buffer still holds. Its `pause` event lands before the `ended` the caller sends next, so a list
 * still walks on to its next kept song.
 */
function letGoOffline(audio) {
    (0, audio_tap_1.prepareForAnalysis)(audio, '');
    audio.removeAttribute('src');
    audio.pause();
}
const MusicPlayerContext = (0, react_1.createContext)(null);
/** Where the listener's own settings live, so the bar sounds the same next visit. */
const SETTINGS_KEY = 'debaser.audio.player.v1';
function loadSettings() {
    const fallback = { volume: 0.8, loop: true, src: null, playByDefault: false, promptDismissed: false };
    if (typeof window === 'undefined')
        return fallback;
    try {
        const raw = window.localStorage.getItem(SETTINGS_KEY);
        if (raw === null)
            return fallback;
        const parsed = JSON.parse(raw);
        return {
            volume: (0, format_1.clampVolume)(typeof parsed.volume === 'number' ? parsed.volume : fallback.volume),
            loop: typeof parsed.loop === 'boolean' ? parsed.loop : fallback.loop,
            src: typeof parsed.src === 'string' ? parsed.src : null,
            playByDefault: typeof parsed.playByDefault === 'boolean' ? parsed.playByDefault : fallback.playByDefault,
            promptDismissed: typeof parsed.promptDismissed === 'boolean' ? parsed.promptDismissed : fallback.promptDismissed,
        };
    }
    catch {
        return fallback;
    }
}
function persistSettings(settings) {
    try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }
    catch {
        // Storage blocked: the settings hold for this visit only.
    }
}
/**
 * What happens when a track ends: repeat it, or move on.
 *
 * A pure function rather than a line inside the effect, and it is written out for one reason: this is
 * the rule two *different* loop switches feed, and a rule that lives in a `useEffect` cannot be tested
 * without a browser. Extracting it makes the separation checkable - `Temp/check-audio.cjs` drives this
 * with both switches and asserts they do not touch each other.
 *
 * `ownLoop` is the handed-over track's repeat (a profile's own song, `null` when nothing was handed
 * over); `shelfLoop` is the switch on the bar. The handed-over one wins while it is set, because it is
 * the more specific statement - and the two are never written to each other, which is the fault this
 * shape exists to prevent.
 */
function repeatOnEnd(ownLoop, shelfLoop) {
    return (ownLoop ?? shelfLoop) ? 'repeat' : 'advance';
}
/**
 * The track's own repeat as it starts. A WEB track (an audiobook's chapter, a podcast episode) never
 * repeats itself, whatever the shelf's switch says: the next chapter follows it. The repeat key still
 * overrules it, as it overrules a short clip's repeat (`setLoop` clears the track's own answer).
 */
function ownRepeatFor(track) {
    return track.shelf === 'web' ? false : (0, clip_loop_1.clipRepeats)(track);
}
function MusicPlayerProvider({ children }) {
    const audioRef = (0, react_1.useRef)(null);
    /** The src the element is already carrying, so it is only reloaded when it changes. */
    const loadedSrc = (0, react_1.useRef)(null);
    /** The track on screen, for the shelf read: see the note beside that effect. */
    const playingSrc = (0, react_1.useRef)(undefined);
    /** The track the last visit ended on, so this one opens there. */
    const storedSrc = (0, react_1.useRef)(null);
    /**
     * True while a track was handed over with `autoplay` and the browser has not let it start
     * yet, so the first gesture can be spent on it (see `armAutoplay`).
     */
    const autoplayWanted = (0, react_1.useRef)(false);
    /** True once that first-gesture listener is in place, so there is only ever one. */
    const autoplayArmed = (0, react_1.useRef)(false);
    const [queue, setQueue] = (0, react_1.useState)(tracks_1.LOCAL_TRACKS);
    /** How much of the front of `queue` came from reading the archive; the rest was added by a press. */
    const [shelfSize, setShelfSize] = (0, react_1.useState)(tracks_1.LOCAL_TRACKS.length);
    // The bar opens empty until a press chooses something (`moveOnShelf`; Luke, 2026-12-05: "Nothing at all").
    const [{ index, chosen }, setIndex] = (0, react_1.useReducer)(format_1.moveOnShelf, format_1.OPENING_PLACE);
    const [playing, setPlaying] = (0, react_1.useState)(false);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [error, setError] = (0, react_1.useState)(null);
    const [elapsed, setElapsed] = (0, react_1.useState)(0);
    const [duration, setDuration] = (0, react_1.useState)(Number.NaN);
    const [volume, setVolumeState] = (0, react_1.useState)(() => loadSettings().volume);
    const [silenced, setSilenced] = (0, react_1.useState)(false);
    const silencedNow = (0, react_1.useRef)(silenced);
    /** The browser holds this page's sound until a press (sound-gate.ts): the bar plays muted and in step meanwhile. */
    const soundHeld = (0, react_1.useSyncExternalStore)(sound_gate_1.subscribeSoundGate, sound_gate_1.soundWaiting, () => false);
    /** A song was asked for that the browser would not start until a press. */
    const [soundStartHeld, setSoundStartHeld] = (0, react_1.useState)(false);
    const [loop, setLoopState] = (0, react_1.useState)(() => loadSettings().loop);
    const [playbackRate, setPlaybackRateState] = (0, react_1.useState)(1);
    /** The songs queued by hand (`enqueue`), and the same list as a ref for the `ended` handler. */
    const [upNext, setUpNext] = (0, react_1.useState)([]);
    const upNextRef = (0, react_1.useRef)([]);
    /**
     * Where the track now playing was pressed from.
     *
     * A ref rather than state, because nothing renders from it: it is a note the sampling effect reads when
     * it writes to RADI-OH, and re-rendering the whole provider to record which link was used would be a
     * render for a fact no component displays. It is set by `play` and `assign`, which are the two doors a
     * track can come through, and it holds for as long as that track is the one on the display.
     */
    const playedFrom = (0, react_1.useRef)(null);
    /**
     * The same door, as state and pinned to the file it was recorded for, so the bar can draw it. Pinned to
     * the src because the ref above outlives its track: after NEXT the ref still holds the last press's
     * origin, and a bar that read it would call the shelf's next file part of somebody's queue.
     */
    const [heardFrom, setHeardFrom] = (0, react_1.useState)(null);
    /** Where the next file to load should start, and how fast (see `PlayStart`). Spent on `loadedmetadata`. */
    const pendingStart = (0, react_1.useRef)(null);
    /**
     * Whether the player *means* to be playing, as the element was last told - and when it last swapped
     * file. Together they let `onPause` tell a pause this provider asked for from one that came from
     * outside (headphones pulled, a phone call), which is the one a follow has to respect.
     */
    const intendsToPlay = (0, react_1.useRef)(false);
    const swappedAt = (0, react_1.useRef)(0);
    /**
     * True while the track on the display came through `assign` - handed over by a screen rather than
     * pressed off the shelf.
     *
     * It exists because RADI-OH has to label an entry that nobody labelled (`origin` is optional), and
     * the label used to be inferred from `ownLoop !== null`. That inference stopped being true the day
     * a short file started carrying its own repeat: a seven-second clip played from a thread is handed
     * over by nobody and would have been filed in the grid as somebody's profile song. The door is
     * recorded instead of guessed at.
     */
    const handedOver = (0, react_1.useRef)(false);
    /**
     * The repeat of a track that was *handed over* rather than chosen from the shelf - a profile's own
     * song. `null` means "nothing was handed over, so the shelf's switch decides".
     *
     * It exists so the two cannot be confused, which they were: `assign({ loop: true })` used to write
     * `loop` itself, and `loop` is persisted, so opening a profile with a song on it turned looping on
     * for the whole board and left it on there. A handed-over track now repeats on its own without the
     * shelf's switch being touched, and the reader who never asked for it keeps the setting they had.
     */
    const [ownLoop, setOwnLoop] = (0, react_1.useState)(null);
    /** The profile song that started by itself and is untouched since (`playProfileSong`), as state and as a ref for the handlers. */
    const [autoplayedSrc, setAutoplayedSrc] = (0, react_1.useState)(null);
    const autoplayedRef = (0, react_1.useRef)(null);
    /** What the bar held before the first autoplayed song, to give back when it stops untouched; and the files it added to the shelf. */
    const beforeAutoplay = (0, react_1.useRef)(null);
    /** The listen counter of the effect below, told when the viewer touches an autoplayed song. */
    const listenCounter = (0, react_1.useRef)(null);
    const markAutoplayed = (0, react_1.useCallback)((src) => {
        autoplayedRef.current = src;
        setAutoplayedSrc(src);
        if (src === null)
            beforeAutoplay.current = null;
    }, []);
    /** The viewer touched the bar: an autoplayed song on it is theirs now (a held listen of it counts). */
    const touchAutoplayed = (0, react_1.useCallback)(() => {
        const marked = autoplayedRef.current;
        if (marked === null)
            return;
        listenCounter.current?.touched(marked);
        markAutoplayed(null);
    }, [markAutoplayed]);
    const [playByDefault, setPlayByDefaultState] = (0, react_1.useState)(() => loadSettings().playByDefault);
    const [promptDismissed, setPromptDismissedState] = (0, react_1.useState)(() => loadSettings().promptDismissed);
    /** Bumped by `refresh()`: the shelf is read again when it changes. */
    const [attempt, setAttempt] = (0, react_1.useState)(0);
    const track = chosen ? queue[index] : undefined;
    // BARR: what the player does with the track it is about to sound (`lib/audio/barrs.ts`). `held` is a
    // barred song on the reader's own player that they have not said PLAY ANYWAY to: the bar shows it
    // paused with the question, and the speaker stays silent. The allowance lasts until the track changes.
    const barred = (0, react_1.useSyncExternalStore)(barrs_1.subscribeToBarrs, barrs_1.barredSrcs, barrs_1.barredSrcs);
    // PLAYS EVERYWHERE (SPEC-listen-offline.md push 2): a kept copy plays from the browser; with no connection, what is kept
    // plays and the rest is passed over, and the caption says how much of the queue is kept.
    const online = (0, react_1.useSyncExternalStore)(keep_play_1.subscribeOnline, keep_play_1.onlineNow, () => true);
    const keep = (0, react_1.useSyncExternalStore)(keep_fetch_1.subscribeKeep, keep_fetch_1.keepStatus, keep_fetch_1.emptyKeepStatus);
    const passedOver = (0, react_1.useRef)(0);
    const followingHost = (0, react_1.useSyncExternalStore)(follow_1.subscribeToFollow, follow_1.followState, follow_1.followState).hostId !== null;
    /** The room bound now (`bindRoom`), as state for the render and as a ref for the handlers. */
    const [roomBinding, setRoomBinding] = (0, react_1.useState)(null);
    /** The address of the song a room last cued here; it is the room's song while it is still the one on the bar. */
    const [roomCued, setRoomCued] = (0, react_1.useState)(null);
    /** The song on the room's own channel (step 2b, below), or null. */
    const [roomChannel, setRoomChannel] = (0, react_1.useState)(null);
    const roomRef = (0, react_1.useRef)(null);
    /** The loop of the room you host (`roomLoop`): off whenever a different room, or none, is bound. */
    const [roomLoop, setRoomLoop] = (0, react_1.useState)(false);
    /** Your own room (`bindOwnRoom`): its queue is up-next whenever you are not hosting a live room. */
    const [ownBinding, setOwnBinding] = (0, react_1.useState)(null);
    const ownRef = (0, react_1.useRef)(null);
    /** The files of the list last pressed as one (`playList`), in its order; empty for one thing. */
    const pressedList = (0, react_1.useRef)([]);
    /** The file that was last handed over (`assign`): `handedOver` outlives its song when the shelf walks on from it. */
    const handedSrc = (0, react_1.useRef)(null);
    const [allowedSrc, setAllowedSrc] = (0, react_1.useState)(null);
    // In somebody else's room a barred song is muted in step, as in a followed broadcast.
    const gate = (0, barrs_1.barrGate)(track?.src, barred, allowedSrc, followingHost || (roomBinding !== null && !roomBinding.hosting));
    const held = playing && gate === 'ask';
    /** The same, for the element's `pause` handler: a held song's pause must not clear the question. */
    const holding = (0, react_1.useRef)(false);
    // The element itself: one per page load, created outside the render tree so nothing
    // a page does can remount it.
    (0, react_1.useEffect)(() => {
        const audio = new Audio();
        audio.preload = 'metadata';
        audioRef.current = audio;
        const onTime = () => setElapsed(audio.currentTime);
        const onDuration = () => setDuration(audio.duration);
        // The start a `play` asked for, now that the file is the right one (see `PlayStart`).
        const onMetadata = () => {
            const start = pendingStart.current;
            pendingStart.current = null;
            // Only for the file it was asked for: a start left over from a press whose file never loaded must
            // not land on whatever loads next (a profile song starting at 2:13 for no visible reason).
            if (start !== null && start.src === loadedSrc.current) {
                if (start.at !== undefined && Number.isFinite(start.at)) {
                    const end = Number.isFinite(audio.duration) ? Math.max(0, audio.duration - 0.5) : start.at;
                    audio.currentTime = Math.max(0, Math.min(start.at, end));
                    setElapsed(audio.currentTime);
                }
                if (start.rate !== undefined)
                    audio.playbackRate = start.rate;
            }
            // A load resets the element's rate on its own, so the state is read back from the element here:
            // the follower compares against the state, and a state left at 2.9x over an element at 1x is a
            // catch-up that believes it is running and never closes the gap.
            setPlaybackRateState(audio.playbackRate);
        };
        const onRateChange = () => setPlaybackRateState(audio.playbackRate);
        // The element's `play` and `pause` arrive a moment after the fact. One the element no longer agrees with is late news
        // and is left alone (here and in `onPause`): acted on, a pause and a play in the same instant turned each other over
        // for ever, the bar flickering between the two (R1130-18).
        const onPlay = () => {
            if (!audio.paused)
                setPlaying(true);
        };
        /**
         * A pause the provider did not ask for - headphones pulled, a call, the OS - lets go of a follow.
         * Without this the follower would see "host playing, me paused" and start the music again a second
         * later, out of the speaker. The end of a file and the swap to a new one are not that, so both are
         * excluded.
         */
        const onPause = () => {
            // The player holding a barred song paused it itself, and is still waiting on the reader.
            if (holding.current)
                return;
            // Nor is the plain reload of a song whose host refused being asked (lib/watch/audio-tap.ts): it plays on.
            if ((0, audio_tap_1.reloadingPlainly)(audio))
                return;
            // Playing again already: late news (see `onPlay`).
            if (!audio.paused)
                return;
            if (intendsToPlay.current && !audio.ended && Date.now() - swappedAt.current > 2000) {
                (0, follow_1.stopFollowing)('PAUSED');
            }
            setPlaying(false);
        };
        // A new file: the readout goes back to zero here rather than in the effect that
        // assigns the source, so nothing writes state while React is rendering.
        const onLoadStart = () => {
            setElapsed(0);
            setDuration(Number.NaN);
            setError(null);
        };
        const onError = () => {
            // About to be loaded again plainly: not yet a file that can't be played.
            if ((0, audio_tap_1.willReloadPlainly)(audio))
                return;
            setError("CAN'T PLAY THIS FILE.");
        };
        audio.addEventListener('timeupdate', onTime);
        audio.addEventListener('loadedmetadata', onDuration);
        audio.addEventListener('loadedmetadata', onMetadata);
        audio.addEventListener('ratechange', onRateChange);
        audio.addEventListener('durationchange', onDuration);
        audio.addEventListener('play', onPlay);
        audio.addEventListener('pause', onPause);
        audio.addEventListener('loadstart', onLoadStart);
        audio.addEventListener('error', onError);
        return () => {
            audio.removeEventListener('timeupdate', onTime);
            audio.removeEventListener('loadedmetadata', onDuration);
            audio.removeEventListener('loadedmetadata', onMetadata);
            audio.removeEventListener('ratechange', onRateChange);
            audio.removeEventListener('durationchange', onDuration);
            audio.removeEventListener('play', onPlay);
            audio.removeEventListener('pause', onPause);
            audio.removeEventListener('loadstart', onLoadStart);
            audio.removeEventListener('error', onError);
            audio.pause();
            audio.src = '';
            audioRef.current = null;
            loadedSrc.current = null;
        };
    }, []);
    /**
     * The listen log (SPEC-vanity.md step 3): a play is logged once this file has really been heard for
     * `listenThreshold` seconds - 30, or half a file shorter than a minute. Only the clock's forward ticks
     * count (`heardStep`), so a seek is not listening; a muted barred song in a followed broadcast is not
     * heard either. A repeat starts a new play. Guests are not logged.
     *
     * The counting is `createListenCounter` (`../lib/profile/autoplay.ts`), so its rule can be run: a profile song that started by
     * itself and is untouched is not a listen until the viewer touches it or it plays to its end (SPEC-profile-pages.md part 3).
     * Played to its end untouched, HISTORY's line is written here too (a guest's included); a touched one reaches HISTORY through
     * your room, like any song.
     */
    const { user: listener, status: listenerStatus } = (0, AuthProvider_1.useAuth)();
    const listenerId = listener?.id ?? null;
    // The signed-in account's keep is read for the bar itself: no KEEP key needs to be on the page.
    (0, react_1.useEffect)(() => {
        (0, keep_play_1.startKeepPlay)();
        (0, keep_fetch_1.showKeepOf)(listenerId);
        (0, offline_page_1.startOfflinePage)();
    }, [listenerId]);
    (0, react_1.useEffect)(() => {
        if (listenerStatus === 'anonymous')
            (0, offline_page_1.offlineSignedOut)();
    }, [listenerStatus]);
    // A kept copy let go (signed out, another account, or its thing went): the bar stops it, so the next account never hears
    // this one's keep. The song stays on the bar, loaded afresh from its own address when PLAY is pressed.
    (0, react_1.useEffect)(() => (0, keep_play_1.onKeepLetGo)(() => {
        const audio = audioRef.current;
        if (audio === null || !(0, keep_play_1.wasLetGo)(audio.currentSrc || audio.getAttribute('src')))
            return;
        audio.pause();
        audio.removeAttribute('src');
        loadedSrc.current = null;
        setPlaying(false);
    }), []);
    // Counted over what the bar is playing and what it shows coming next (a playlist pressed, a room's up-next), as UP NEXT reads.
    const offlineNow = (0, react_1.useMemo)(() => {
        if (online || keep.account === null)
            return null;
        const coming = roomBinding !== null && roomBinding.hosting ? roomBinding.waiting : ownBinding !== null ? ownBinding.waiting : upNext;
        const playingNow = track === undefined ? coming : [track, ...coming];
        const kept = playingNow.filter((one) => (0, keep_play_1.isKeptNow)({ url: one.src, thingId: (0, keep_play_1.thingOfAddress)(one.src) }, 'audio')).length;
        return (0, keep_index_1.offlineWords)(kept, playingNow.length);
    }, [online, keep, track, roomBinding, ownBinding, upNext]);
    // The connection drops mid-listen: a song streaming from its address can't go on, so the bar moves on as at its end,
    // and the load passes over what is not kept until a kept one plays (SPEC-listen-offline.md push 2). A kept copy (a
    // blob address) plays on. A room keeps its own player.
    (0, react_1.useEffect)(() => {
        if (online)
            return;
        const audio = audioRef.current;
        if (audio === null || !intendsToPlay.current || roomRef.current !== null)
            return;
        const src = audio.currentSrc || audio.getAttribute('src') || '';
        if (src === '' || src.startsWith('blob:'))
            return;
        // Let go of it whole: a later press on the same song loads it afresh (and is passed over), not resumed from the buffer.
        letGoOffline(audio);
        loadedSrc.current = null;
        window.setTimeout(() => audio.dispatchEvent(new Event('ended')), 0);
    }, [online]);
    /** The track playing, for FOR YOU's history note (its title and credit) when a listen is logged. */
    const historyTrack = (0, react_1.useRef)(track);
    (0, react_1.useEffect)(() => {
        historyTrack.current = track;
    }, [track]);
    (0, react_1.useEffect)(() => {
        const audio = audioRef.current;
        if (audio === null)
            return;
        const repository = (0, repository_1.getMusicRepository)();
        const counter = (0, autoplay_1.createListenCounter)((src, why) => {
            const heardTrack = historyTrack.current;
            if (why === 'ended' && heardTrack?.src === src) {
                const length = Number.isFinite(audio.duration) ? audio.duration : null;
                (0, plays_1.notePlay)((0, autoplay_1.autoplayEndNote)(heardTrack, playedFrom.current, length)).stop(length, length);
            }
            if (listenerId === null)
                return;
            void repository.logListen(listenerId, src);
            // FOR YOU's private history (SPEC-recommender.md): a song heard, with its title and credit as the bar shows them.
            if (heardTrack?.src === src)
                (0, history_1.noteHistory)({ kind: 'song', ref: src, title: heardTrack.title, maker: heardTrack.credit, words: heardTrack.kind ? [heardTrack.kind] : [], action: 'played' });
        });
        listenCounter.current = counter;
        const autoplayed = () => loadedSrc.current !== null && loadedSrc.current === autoplayedRef.current;
        const onTime = () => counter.time(loadedSrc.current, audio.currentTime, audio.duration, audio.muted, autoplayed());
        const onEnded = () => counter.ended(autoplayed());
        audio.addEventListener('timeupdate', onTime);
        audio.addEventListener('ended', onEnded);
        return () => {
            if (listenCounter.current === counter)
                listenCounter.current = null;
            audio.removeEventListener('timeupdate', onTime);
            audio.removeEventListener('ended', onEnded);
        };
    }, [listenerId]);
    // The shelf: the bucket's tracks first, then the archive's own.
    (0, react_1.useEffect)(() => {
        let cancelled = false;
        // Resolved once, on the client: the settings are read after hydration so the server
        // and the first render agree.
        if (storedSrc.current === null)
            storedSrc.current = loadSettings().src;
        (0, repository_1.getMusicRepository)()
            .listTracks()
            .then((bucket) => {
            if (cancelled)
                return;
            const next = (0, tracks_1.buildQueue)(bucket);
            // What is playing is kept playing: the shelf is read again after an upload (and
            // on [ RELOAD SHELF ]), and a reload must not quietly switch the track underneath
            // the listener. Only when the track they were on is gone does the opening rule
            // apply - the bucket's own first, or the archive's theme.
            const wanted = playingSrc.current ?? storedSrc.current ?? undefined;
            setQueue(next);
            setShelfSize(next.length);
            // Only the place: reading the shelf never chooses a track (the bar stays empty until a press).
            setIndex({
                shelf: (current) => {
                    const found = wanted === undefined ? -1 : next.findIndex((entry) => entry.src === wanted);
                    if (found !== -1)
                        return found;
                    return current === 0 ? (0, format_1.startIndexFor)(next) : Math.min(current, next.length - 1);
                },
            });
            setLoading(false);
        })
            .catch(() => {
            if (!cancelled)
                setLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [attempt]);
    // The track that is playing, as a ref: the shelf read above needs it to keep the same
    // track playing across a reload, but reading it through the deps would re-read the
    // shelf every time the track changed.
    (0, react_1.useEffect)(() => {
        playingSrc.current = track?.src;
    }, [track]);
    /**
     * Spends the first gesture on a track that asked to start by itself.
     *
     * A page may not make a sound until the listener has touched it, which is why nothing here
     * plays on its own. A track handed over with `autoplay` - the account page's own song, on a
     * phone whose player is folded away - is the one case where waiting for a button press
     * loses the point of it, so the first touch or keypress anywhere starts it instead. The
     * listeners are one-shot and put in place at most once.
     */
    const armAutoplay = (0, react_1.useCallback)(() => {
        const audio = audioRef.current;
        if (autoplayArmed.current || audio === null)
            return;
        autoplayArmed.current = true;
        const start = () => {
            window.removeEventListener('pointerdown', start);
            window.removeEventListener('keydown', start);
            autoplayArmed.current = false;
            autoplayWanted.current = false;
            // A barred song the player is holding waits for PLAY ANYWAY, not for any first click.
            if (holding.current)
                return;
            // Inside the gesture, so this one is allowed.
            void audio.play().catch(() => setPlaying(false));
            setPlaying(true);
        };
        window.addEventListener('pointerdown', start, { once: true });
        window.addEventListener('keydown', start, { once: true });
    }, []);
    // Loading a track, and keeping the element in step with what the bar says.
    (0, react_1.useEffect)(() => {
        const audio = audioRef.current;
        if (audio === null)
            return;
        intendsToPlay.current = playing && !held;
        holding.current = held;
        if (track !== undefined && loadedSrc.current !== track.src) {
            swappedAt.current = Date.now();
            loadedSrc.current = track.src;
            const kept = (0, keep_play_1.keptAddress)({ url: track.src, thingId: (0, keep_play_1.thingOfAddress)(track.src) }, 'audio');
            // With no connection a song that is not kept is passed over: the bar's own end of a song walks on to the next thing
            // (a list, the queue) as if it had played. A long run of them stops the bar rather than go round for ever. Not playing
            // (a dropped stream's pause landing here), it is only let go: that drop already sent its one end.
            if (kept === null && !(0, keep_play_1.onlineNow)() && roomRef.current === null) {
                letGoOffline(audio);
                if (!intendsToPlay.current) {
                    // Still not loaded: PLAY pressed on it later comes back here, and is passed over then.
                    loadedSrc.current = null;
                    return;
                }
                passedOver.current += 1;
                // Only if it is still this song: a press in between is not passed over in its place.
                const passed = track.src;
                if (passedOver.current <= MOST_PASSED_OVER)
                    window.setTimeout(() => loadedSrc.current === passed && audio.dispatchEvent(new Event('ended')), 0);
                else
                    window.setTimeout(() => setPlaying(false), 0);
                return;
            }
            passedOver.current = 0;
            const address = kept?.address ?? track.src;
            if (kept !== null)
                (0, keep_play_1.playedFromKeep)(kept.key);
            // Asked so the sound graph and the room's visualiser may hear it (lib/watch/audio-tap.ts). A host that refuses gets
            // the song asked for again plainly, and it plays on from here.
            (0, audio_tap_1.prepareForAnalysis)(audio, address, () => {
                if (!intendsToPlay.current)
                    return;
                void audio.play().catch((refusal) => {
                    if (refusal instanceof Error && refusal.name === 'AbortError')
                        return;
                    intendsToPlay.current = false;
                    setPlaying(false);
                    setError('PRESS PLAY TO START.');
                });
            });
            audio.src = address;
            audio.load();
        }
        else if (track !== undefined && playing && audio.error !== null) {
            // The last load failed (the Internet Archive's file servers answer 500 now and then): an element in
            // that state never tries again by itself, so PLAY pressed again loads the file afresh.
            audio.load();
        }
        // A barred song in a followed broadcast: stay in step, silent on this speaker only.
        audio.muted = gate === 'mute' || silencedNow.current || (0, sound_gate_1.soundWaiting)();
        if (!playing || held) {
            audio.pause();
            return;
        }
        const wouldNotPlay = () => {
            // The start that failed because the host refused being asked: the plain reload starts it (above).
            if ((0, audio_tap_1.reloadingPlainly)(audio))
                return;
            intendsToPlay.current = false;
            // A follow cannot carry on through a browser that will not play: the follower would ask again
            // every second and the error would flash for ever.
            (0, follow_1.stopFollowing)("CAN'T PLAY");
            // A track that was handed over to be started by itself is the one case where a
            // refusal is not the end of it: browsers allow sound after the listener has touched
            // the page, so the first touch or keypress is spent starting it (see `armAutoplay`).
            if (autoplayWanted.current) {
                setPlaying(false);
                armAutoplay();
                return;
            }
            // Otherwise: autoplay refused, or the file is not playable. Say so instead of showing
            // a pause button over silence.
            setPlaying(false);
            setError(track === undefined
                ? 'SHELF EMPTY.'
                : 'PRESS PLAY TO START.');
        };
        // Held until a press: the bar reads as paused and says the sound is waiting; the room keeper starts it in step then.
        const heldForSound = (refusal) => {
            if ((refusal instanceof Error && refusal.name === 'AbortError') || (0, audio_tap_1.reloadingPlainly)(audio))
                return;
            intendsToPlay.current = false;
            setPlaying(false);
            setSoundStartHeld(true);
        };
        audio.play().catch((refusal) => {
            // A page nobody has pressed since it loaded may not start sound (a play another of your devices sent). Muted is tried
            // first (sound-gate.ts); Chrome refuses a song even muted, so there it waits for the press. A song handed over to start
            // by itself keeps its own way (the first touch starts it).
            if (refusal instanceof Error && refusal.name === 'NotAllowedError' && !autoplayWanted.current && !(0, sound_gate_1.everPressed)()) {
                (0, sound_gate_1.soundRefused)();
                if (audio.muted) {
                    heldForSound();
                    return;
                }
                audio.muted = true;
                void audio.play().catch(heldForSound);
                return;
            }
            wouldNotPlay();
        });
    }, [armAutoplay, gate, held, playing, track]);
    /**
     * Moves to the first song queued by hand, if there is one, and says whether it did.
     *
     * The song is found on the shelf by its file (or added to the end of it, like `play` does), so the
     * shelf's own order carries on from wherever that song sits once the hand-made queue runs out.
     */
    const playUpNext = (0, react_1.useCallback)(() => {
        let first;
        const own = ownRef.current;
        if (own !== null) {
            // Your room's queue: a video's turn is the room's to start, and the bar goes quiet for it.
            const taken = own.takeNext();
            if (taken === null)
                return 'none';
            if (taken === 'other')
                return 'other';
            first = taken.track;
        }
        else {
            const [head, ...rest] = upNextRef.current;
            if (head === undefined)
                return 'none';
            first = head;
            upNextRef.current = rest;
            setUpNext(rest);
        }
        pendingStart.current = null;
        playedFrom.current = null;
        setHeardFrom(null);
        handedOver.current = false;
        setOwnLoop(ownRepeatFor(first));
        const found = queue.findIndex((entry) => entry.src === first.src);
        if (found === -1) {
            setQueue([...queue, first]);
            setIndex(queue.length);
        }
        else if (found === index && chosen) {
            // The song queued is the one already on: nothing about the track changes, so no effect would
            // start it again. It starts over from the top here instead of going quiet at its end - unless it
            // is barred, when the sounding effect holds it and asks (the allowance is spent by now).
            const audio = audioRef.current;
            if (audio !== null) {
                audio.currentTime = 0;
                if ((0, barrs_1.barrGate)(first.src, (0, barrs_1.barredSrcs)(), null, (0, follow_1.isFollowing)()) === 'play')
                    void audio.play().catch(() => setPlaying(false));
            }
        }
        else {
            setIndex(found);
        }
        return 'song';
    }, [chosen, index, queue]);
    const enqueue = (0, react_1.useCallback)((wanted, where) => {
        (0, up_next_bar_1.noteBarRanOut)(null);
        // While you host a room your up-next is its queue.
        const bound = roomRef.current;
        if (bound !== null && bound.hosting) {
            bound.onEnqueue(wanted, where);
            return;
        }
        // Otherwise it is your own room's queue, kept on your account (in the browser for a visitor).
        const own = ownRef.current;
        if (own !== null) {
            own.onEnqueue(wanted, where);
            return;
        }
        const nextList = (0, up_next_1.enqueueTrack)(upNextRef.current, wanted, where);
        upNextRef.current = nextList;
        setUpNext(nextList);
    }, []);
    const replaceUpNext = (0, react_1.useCallback)((tracks) => {
        upNextRef.current = tracks;
        setUpNext(tracks);
    }, []);
    // Ending: repeat this one, take the next thing queued, or, with nothing queued, stop and show UP NEXT
    // (SPEC-up-next.md step 4; the bar used to walk on down the shelf). Looping is done here rather than with the
    // element's own `loop` attribute, because the switch means "repeat this one".
    //
    // Which switch decides is `repeatOnEnd` (above), which is pure so that the separation between the
    // handed-over track's repeat and the shelf's can be tested. The two are deliberately independent: a
    // profile's song repeating says nothing about whether the shelf's tracks repeat, and before this it
    // said everything - `assign({ loop: true })` wrote the shelf's switch, which is persisted.
    (0, react_1.useEffect)(() => {
        const audio = audioRef.current;
        if (audio === null)
            return;
        const onEnded = () => {
            // A profile song that started by itself and is still untouched stops at its end: it never walks the bar on into the
            // viewer's queue (SPEC-profile-pages.md part 3). It stays marked, so leaving the profile still gives the bar back.
            if ((0, autoplay_1.stopsAtEnd)(queue[index]?.src ?? null, autoplayedRef.current)) {
                setPlaying(false);
                return;
            }
            // In a room the room moves on (WatchRoom listens to this element's `ended` itself).
            if (roomRef.current !== null) {
                // Your own room's screen is drawn even folded away, where nobody sees its UP NEXT: the end is noted, so the bar
                // can show the cards instead (BarUpNext.tsx).
                if (roomRef.current.roomId === ownRef.current?.roomId && queue[index] !== undefined)
                    (0, up_next_bar_1.noteBarRanOut)(queue[index].src);
                return;
            }
            if (repeatOnEnd(ownLoop, loop) === 'repeat') {
                audio.currentTime = 0;
                void audio.play().catch(() => setPlaying(false));
                return;
            }
            // Following somebody: their next track is the one to play, not the shelf's, and the follower
            // loads it the moment their row says what it is. Walking on to the shelf's next file here would
            // play a few seconds of something unrelated first.
            if ((0, follow_1.isFollowing)()) {
                setPlaying(false);
                return;
            }
            // Your other device leads your room: it moves the room on, and this bar follows it there.
            if (ownRef.current?.waitAtEnd?.() === true) {
                setPlaying(false);
                return;
            }
            // A song queued by hand goes first. Whatever the browser did with `paused` on the way here, the next track
            // plays.
            setAllowedSrc(null);
            const took = playUpNext();
            // A video's turn in your room: it plays on the room's screen, and the bar waits.
            if (took === 'other') {
                setPlaying(false);
                return;
            }
            if (took === 'none') {
                // Nothing queued: the rest of a list pressed as one, or PLAY FOR YOU's shelf, carries on; otherwise the
                // queue has ended, and the bar stops (rather than show PAUSE over a track that has ended) and says so.
                const end = (0, up_next_bar_1.barEnd)({ shelf: queue.map((one) => one.src), at: index, list: pressedList.current, radio: (0, radio_1.radioState)().on });
                if (end.do === 'stop') {
                    setPlaying(false);
                    if (queue[index] !== undefined)
                        (0, up_next_bar_1.noteBarRanOut)(queue[index].src);
                    return;
                }
                setIndex(end.to);
            }
            setPlaying(true);
        };
        audio.addEventListener('ended', onEnded);
        return () => audio.removeEventListener('ended', onEnded);
    }, [index, loop, ownLoop, playUpNext, queue]);
    // Anything playing, or another file on the bar, and it has not run out any more: the UP NEXT cards go.
    (0, react_1.useEffect)(() => {
        if (playing)
            (0, up_next_bar_1.noteBarRanOut)(null);
    }, [playing]);
    (0, react_1.useEffect)(() => {
        (0, up_next_bar_1.noteBarRanOut)(null);
    }, [track?.src]);
    (0, react_1.useEffect)(() => {
        if (audioRef.current !== null)
            audioRef.current.volume = volume;
        // Nothing chosen yet: the last visit's track is kept for the next one (PLAY on the empty bar starts it).
        // A profile song that started by itself and is untouched is never kept as the viewer's own (`keptSrc`).
        persistSettings({ volume, loop, src: (0, autoplay_1.keptSrc)(track?.src ?? null, autoplayedSrc, storedSrc.current), playByDefault, promptDismissed });
    }, [autoplayedSrc, loop, track, volume, playByDefault, promptDismissed]);
    /**
     * RADI-OH's quick access: write what is playing into the grid, now and then.
     *
     * On an interval rather than on `timeupdate`, for the reason `LOOP_SAMPLE_MS` gives - a store write per
     * tick is a page that stutters while it plays, and waking every listener several times a second to say
     * "still 1:07" is work nobody asked for.
     *
     * The interval is set up from *which track* and reads the clock when it fires, which is the same shape
     * as `BroadcastHeartbeat`'s and for the same reason: `elapsed` in the dependencies would rebuild the
     * timer on every tick and it would never fire. `origin` is decided once per track here, from the door
     * it came through (`handedOver`).
     */
    (0, react_1.useEffect)(() => {
        // Not for a profile song that started by itself and is untouched (`remembersPlay`, SPEC-profile-pages.md part 3).
        if (track === undefined || !playing || !(0, autoplay_1.remembersPlay)(track.src, autoplayedSrc))
            return;
        // Which door the track came through, for a track that arrived without an origin: a handed-over
        // track is somebody's profile song (that is what `assign` is for), anything else was pressed off
        // the shelf. `ownLoop` used to answer this and no longer can - a short file carries its own
        // repeat whether or not anybody handed it over.
        const fallback = handedOver.current ? 'profile' : 'shelf';
        const source = track;
        // Only the origin recorded *for this file*: after NEXT or a natural end the last press's origin is
        // still in `playedFrom`, and reading it would file a shelf track under somebody's playlist or queue.
        const recorded = heardFrom !== null && heardFrom.src === source.src ? heardFrom.origin : null;
        const write = () => {
            const audio = audioRef.current;
            if (audio === null)
                return;
            (0, loops_1.rememberPlay)({
                label: source.title,
                trackId: source.src,
                positionSeconds: audio.currentTime,
                // What the caller said, or the best guess left over. `rememberPlay` keeps the *first* recorded
                // source, so a track already in the grid does not have its globe rewritten by a later play.
                origin: recorded?.origin ?? fallback,
                originHref: recorded?.href,
                originWhere: recorded?.where,
                originContext: recorded?.context,
                lengthSeconds: Number.isFinite(audio.duration) ? audio.duration : undefined,
            });
        };
        write();
        const timer = window.setInterval(write, loops_1.LOOP_SAMPLE_MS);
        return () => window.clearInterval(timer);
    }, [autoplayedSrc, heardFrom, playing, track]);
    /**
     * The system's own controls: media keys, a headset's buttons, and whatever a phone
     * puts on its lock screen.
     *
     * Not every browser has the Media Session API and none of this is required, so it is
     * all behind one check: with it, the site behaves like a music player rather than like
     * a page with a sound in it; without it, the bar is the only transport - which is where
     * this started.
     */
    (0, react_1.useEffect)(() => {
        if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || track === undefined)
            return;
        navigator.mediaSession.metadata = new MediaMetadata({
            title: track.title,
            artist: track.credit.length === 0 ? 'DEBASER.SITE' : track.credit,
            album: track.kind,
        });
        navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
        // A headset's buttons are the reader's hands as much as the bar's are, so they end a follow too, and make a profile song
        // that started by itself theirs (`touchAutoplayed`).
        const mine = (action) => () => {
            (0, follow_1.stopFollowing)('');
            touchAutoplayed();
            action();
        };
        navigator.mediaSession.setActionHandler('play', mine(() => setPlaying(true)));
        navigator.mediaSession.setActionHandler('pause', mine(() => setPlaying(false)));
        navigator.mediaSession.setActionHandler('nexttrack', mine(() => {
            const took = playUpNext();
            if (took === 'none')
                setIndex((current) => (0, format_1.nextIndex)(current, queue.length));
            else if (took === 'other')
                setPlaying(false);
        }));
        navigator.mediaSession.setActionHandler('previoustrack', mine(() => setIndex((current) => (0, format_1.previousIndex)(current, queue.length))));
        // `roomChannel`: these keys are taken back when the room's song lets go of them (its own effect, further down).
    }, [playUpNext, playing, queue.length, track, touchAutoplayed, roomChannel]);
    const bindRoom = (0, react_1.useCallback)((binding) => {
        // A room's loop is that room's: another room, or none, starts with it off.
        if ((binding?.roomId ?? null) !== (roomRef.current?.roomId ?? null))
            setRoomLoop(false);
        roomRef.current = binding;
        setRoomBinding(binding);
    }, []);
    const bindOwnRoom = (0, react_1.useCallback)((binding) => {
        ownRef.current = binding;
        setOwnBinding(binding);
    }, []);
    // Your own room is told what the bar is on, after the fact: playing never waits for it. Not inside a live room
    // (that room has the bar), and never for a song that was handed over (a profile's own song starting by itself is
    // nobody's press, and does not touch your queue).
    (0, react_1.useEffect)(() => {
        // Nor a profile song that started by itself, until it is touched (`tellsOwnRoom`, SPEC-profile-pages.md part 3).
        const tell = (0, autoplay_1.tellsOwnRoom)({ playing, held, src: track?.src ?? null, inLiveRoom: roomRef.current !== null, handedSrc: handedOver.current ? handedSrc.current : null, autoplayedSrc });
        if (!tell || track === undefined)
            return;
        ownRef.current?.onPlaying(track);
    }, [playing, held, track, ownBinding, roomBinding, autoplayedSrc]);
    /**
     * A follower in somebody's room took the controls: they leave the room, and the press then does what it
     * does outside one. True when the reader is the room's host, whose presses are the room's own.
     */
    const hostingRoom = (0, react_1.useCallback)(() => {
        const bound = roomRef.current;
        if (bound === null)
            return false;
        if (bound.hosting)
            return true;
        roomRef.current = null;
        setRoomBinding(null);
        bound.onLeave();
        return false;
    }, []);
    const toggle = (0, react_1.useCallback)(() => {
        // The press that has just brought this page its sound, and with it the song, is only that: it does not pause it again.
        if (intendsToPlay.current && soundStartHeld && (0, sound_gate_1.soundJustCame)())
            return;
        setError(null);
        (0, follow_1.stopFollowing)('');
        hostingRoom();
        if (track === undefined) {
            // The empty bar's PLAY is a choice: it starts where the shelf stands (the last visit's track, else the newest).
            if (!chosen && queue.length > 0) {
                setIndex(index);
                setPlaying(true);
                return;
            }
            setError('SHELF EMPTY.');
            return;
        }
        // The bar's play key while a barred song is held answers the question: PLAY ANYWAY.
        if (held) {
            setAllowedSrc(track.src);
            return;
        }
        setPlaying((current) => !current);
    }, [chosen, held, hostingRoom, index, queue.length, soundStartHeld, track]);
    /**
     * Stop: silence, and back to the start of the track.
     *
     * The element is rewound rather than unloaded, so pressing play afterwards starts this track again
     * from the top without a fresh network read. `setPlaying(false)` rather than a pause call, because
     * the playing state is what drives the element (see the effect that follows it) and setting it is
     * how every other control here asks for silence.
     */
    const stop = (0, react_1.useCallback)(() => {
        (0, follow_1.stopFollowing)('');
        hostingRoom();
        const audio = audioRef.current;
        if (audio !== null)
            audio.currentTime = 0;
        setPlaying(false);
    }, [hostingRoom]);
    const next = (0, react_1.useCallback)(() => {
        setError(null);
        // The host's NEXT is the room's skip: the room puts on what it plays next.
        if (hostingRoom()) {
            roomRef.current?.onNext();
            return;
        }
        pendingStart.current = null;
        (0, follow_1.stopFollowing)('');
        setAllowedSrc(null);
        const took = playUpNext();
        // From the empty bar, NEXT lands on where the shelf stands rather than the one after it.
        if (took === 'none')
            setIndex(chosen ? (current) => (0, format_1.nextIndex)(current, queue.length) : index);
        else if (took === 'other')
            setPlaying(false);
    }, [chosen, hostingRoom, index, playUpNext, queue.length]);
    const previous = (0, react_1.useCallback)(() => {
        setError(null);
        // The host's back arrow is the room's (ROOMSYNC): what played before starts again.
        if (hostingRoom()) {
            roomRef.current?.onPrevious();
            return;
        }
        pendingStart.current = null;
        (0, follow_1.stopFollowing)('');
        setAllowedSrc(null);
        setIndex(chosen ? (current) => (0, format_1.previousIndex)(current, queue.length) : index);
    }, [chosen, hostingRoom, index, queue.length]);
    const playAt = (0, react_1.useCallback)((target) => {
        setError(null);
        pendingStart.current = null;
        (0, follow_1.stopFollowing)('');
        hostingRoom();
        setAllowedSrc(null);
        // The host picking a song off the shelf plays it in the room.
        if (hostingRoom()) {
            const picked = queue[Math.min(Math.max(target, 0), Math.max(queue.length - 1, 0))];
            if (picked !== undefined)
                roomRef.current?.onPlay([picked]);
            return;
        }
        pressedList.current = [];
        setIndex(Math.min(Math.max(target, 0), Math.max(queue.length - 1, 0)));
        setPlaying(true);
    }, [hostingRoom, queue]);
    /**
     * Plays one particular track.
     *
     * A track the shelf holds is simply selected; one it does not (a profile's own song,
     * handed over by the button beside it) is queued first, so pressing play on a profile
     * plays that song rather than the shelf's next track.
     *
     * `rest` (`playList`) are queued straight after it, in order, when the shelf does not hold them: a WEB
     * audiobook's later chapters. Pressed as one list, it plays through to its own end (`pressedList`, `barEnd`).
     */
    const startTracks = (0, react_1.useCallback)((wanted, rest, origin, start) => {
        if (start?.follow !== true)
            (0, follow_1.stopFollowing)('');
        pressedList.current = rest.length === 0 ? [] : [wanted, ...rest].map((one) => one.src);
        // A song pressed again is asked about again, if it is barred: the allowance was for one play.
        setAllowedSrc(null);
        playedFrom.current = origin ?? null;
        setHeardFrom(origin === undefined ? null : { src: wanted.src, origin });
        handedOver.current = false;
        // The same file already loaded will not fire `loadedmetadata` again, so its start is applied
        // here; a new file's waits for the load (see `PlayStart`).
        const audio = audioRef.current;
        if (start !== undefined && audio !== null && loadedSrc.current === wanted.src) {
            pendingStart.current = null;
            if (start.at !== undefined && Number.isFinite(start.at)) {
                audio.currentTime = Math.max(0, start.at);
                setElapsed(audio.currentTime);
            }
            if (start.rate !== undefined)
                audio.playbackRate = start.rate;
        }
        else {
            pendingStart.current = start === undefined ? null : { ...start, src: wanted.src };
        }
        // The GIF rule: a file short enough to behave like an animation keeps playing instead of
        // handing the player on. It is the track's own repeat, not the shelf's switch, because the
        // shelf's switch is persisted - and a file repeating itself says nothing about the next one.
        // A file with no filed running time (a profile's song, a row nobody measured) answers `null`
        // here, which leaves the shelf's switch to decide as it always did.
        setOwnLoop(ownRepeatFor(wanted));
        const missing = [];
        for (const entry of [wanted, ...rest]) {
            if (!queue.some((held) => held.src === entry.src) && !missing.some((held) => held.src === entry.src))
                missing.push(entry);
        }
        const nextQueue = missing.length === 0 ? queue : [...queue, ...missing];
        if (missing.length > 0)
            setQueue(nextQueue);
        setIndex(nextQueue.findIndex((entry) => entry.src === wanted.src));
        setError(null);
        setPlaying(true);
    }, [queue]);
    // An off-queue play while hosting a room: it goes into the room's queue as playing (the room then cues it).
    const play = (0, react_1.useCallback)((wanted, origin, start) => {
        if (start?.follow !== true && hostingRoom()) {
            roomRef.current?.onPlay([wanted]);
            return;
        }
        startTracks(wanted, [], origin, start);
    }, [hostingRoom, startTracks]);
    const playList = (0, react_1.useCallback)((tracks, origin) => {
        const [first, ...rest] = tracks;
        if (first === undefined)
            return;
        if (hostingRoom()) {
            roomRef.current?.onPlay(tracks);
            return;
        }
        startTracks(first, rest, origin);
    }, [hostingRoom, startTracks]);
    /* --- the room's own channel (SPEC-player-bars.md, step 2b) ----------------------------------------------------------
     * A second element, for the song a room has on while you are in it, from 1000 px up: your own song goes on beside it.
     * It has no bar of its own here: the room's sync drives it (WatchRoom.tsx), and its volume and mute are the room's. */
    const wide = (0, bar_layout_1.useTwoBarsHere)();
    const roomAudioRef = (0, react_1.useRef)(null);
    const roomChannelRef = (0, react_1.useRef)(null);
    /** Where the next song on the channel starts, spent when it loads. */
    const roomStart = (0, react_1.useRef)(null);
    const [roomPlaying, setRoomPlaying] = (0, react_1.useState)(false);
    /** The bar's own player still holds a song a room cued on it (narrow, then widened): the next cue stops it. */
    const roomOnBar = (0, react_1.useRef)(false);
    (0, react_1.useEffect)(() => {
        roomOnBar.current = roomBinding !== null && roomCued !== null && track?.src === roomCued;
    }, [roomBinding, roomCued, track]);
    (0, react_1.useEffect)(() => {
        const audio = new Audio();
        audio.preload = 'metadata';
        roomAudioRef.current = audio;
        const sync = () => setRoomPlaying(!audio.paused && !audio.ended);
        const types = ['play', 'pause', 'ended', 'emptied'];
        for (const type of types)
            audio.addEventListener(type, sync);
        return () => {
            for (const type of types)
                audio.removeEventListener(type, sync);
            audio.pause();
            audio.src = '';
            roomAudioRef.current = null;
        };
    }, []);
    const roomSrc = roomChannel?.track.src ?? null;
    // The channel's file, loaded and started the way the bar's own is: kept copy first, the sound graph's ears asked for, a start
    // the room named spent on load, a refusal of sound held until a press (sound-gate.ts) with the muted start tried first.
    (0, react_1.useEffect)(() => {
        const audio = roomAudioRef.current;
        if (audio === null)
            return;
        if (roomSrc === null) {
            audio.pause();
            audio.removeAttribute('src');
            audio.load();
            return;
        }
        const kept = (0, keep_play_1.keptAddress)({ url: roomSrc, thingId: (0, keep_play_1.thingOfAddress)(roomSrc) }, 'audio');
        const address = kept?.address ?? roomSrc;
        if (kept !== null)
            (0, keep_play_1.playedFromKeep)(kept.key);
        const start = roomStart.current !== null && roomStart.current.src === roomSrc ? roomStart.current : null;
        roomStart.current = null;
        const wantsPlay = start === null || start.play;
        const onMetadata = () => {
            if (start === null || start.at === undefined || !Number.isFinite(start.at))
                return;
            const end = Number.isFinite(audio.duration) ? Math.max(0, audio.duration - 0.5) : start.at;
            audio.currentTime = Math.max(0, Math.min(start.at, end));
        };
        audio.addEventListener('loadedmetadata', onMetadata);
        let release = null;
        const waitForPress = () => {
            if (release !== null)
                return;
            const go = () => {
                release?.();
                void audio.play().catch(() => undefined);
            };
            window.addEventListener('pointerdown', go, { once: true });
            window.addEventListener('keydown', go, { once: true });
            release = () => {
                window.removeEventListener('pointerdown', go);
                window.removeEventListener('keydown', go);
                release = null;
            };
        };
        const begin = () => {
            if (!wantsPlay)
                return;
            void audio.play().catch((refusal) => {
                if (refusal instanceof Error && refusal.name === 'AbortError')
                    return;
                if (refusal instanceof Error && refusal.name === 'NotAllowedError' && !(0, sound_gate_1.everPressed)()) {
                    (0, sound_gate_1.soundRefused)();
                    if (!audio.muted) {
                        audio.muted = true;
                        void audio.play().catch(waitForPress);
                        return;
                    }
                }
                waitForPress();
            });
        };
        (0, audio_tap_1.prepareForAnalysis)(audio, address, begin);
        audio.src = address;
        audio.load();
        begin();
        return () => {
            audio.removeEventListener('loadedmetadata', onMetadata);
            release?.();
        };
    }, [roomSrc]);
    // The listen log and FOR YOU's history count what the channel plays, as the bar's own counter does for the bar.
    (0, react_1.useEffect)(() => {
        const audio = roomAudioRef.current;
        if (audio === null)
            return;
        const repository = (0, repository_1.getMusicRepository)();
        const counter = (0, autoplay_1.createListenCounter)((src) => {
            if (listenerId === null)
                return;
            void repository.logListen(listenerId, src);
            const heard = roomChannelRef.current?.track;
            if (heard !== undefined && heard.src === src)
                (0, history_1.noteHistory)({ kind: 'song', ref: src, title: heard.title, maker: heard.credit, words: heard.kind ? [heard.kind] : [], action: 'played' });
        });
        const onTime = () => counter.time(roomChannelRef.current?.track.src ?? null, audio.currentTime, audio.duration, audio.muted, false);
        const onEnded = () => counter.ended(false);
        audio.addEventListener('timeupdate', onTime);
        audio.addEventListener('ended', onEnded);
        return () => {
            audio.removeEventListener('timeupdate', onTime);
            audio.removeEventListener('ended', onEnded);
        };
    }, [listenerId]);
    // Headset keys and the lock screen follow your own player if it plays, else the room's song.
    (0, react_1.useEffect)(() => {
        if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || roomChannel === null || playing)
            return;
        const audio = roomAudioRef.current;
        navigator.mediaSession.metadata = new MediaMetadata({
            title: roomChannel.track.title,
            artist: roomChannel.track.credit.length === 0 ? 'DEBASER.SITE' : roomChannel.track.credit,
            album: roomChannel.track.kind,
        });
        navigator.mediaSession.playbackState = roomPlaying ? 'playing' : 'paused';
        navigator.mediaSession.setActionHandler('play', () => void audio?.play().catch(() => undefined));
        navigator.mediaSession.setActionHandler('pause', () => audio?.pause());
    }, [roomChannel, roomPlaying, playing]);
    const releaseRoomSong = (0, react_1.useCallback)(() => {
        roomChannelRef.current = null;
        setRoomChannel(null);
    }, []);
    // Leaving the room, or the room ending, mid-song: the channel falls silent with it.
    (0, react_1.useEffect)(() => {
        if (roomBinding === null && roomChannelRef.current !== null)
            releaseRoomSong();
    }, [roomBinding, releaseRoomSong]);
    // A window narrowed under 1000 px with the room's song on its channel: one thing sounds at a time, so the song moves to the
    // bar from the same second (replacing what your own player had, as opening a room does there).
    (0, react_1.useEffect)(() => {
        const song = roomChannelRef.current?.track;
        if (wide || song === undefined)
            return;
        const audio = roomAudioRef.current;
        const at = audio !== null && Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
        const wasPlaying = audio !== null && !audio.paused;
        releaseRoomSong();
        autoplayWanted.current = false;
        setRoomCued(song.src);
        startTracks(song, [], undefined, { at, follow: true });
        if (!wasPlaying)
            setPlaying(false);
    }, [wide, roomChannel, releaseRoomSong, startTracks]);
    const cue = (0, react_1.useCallback)((wanted, start, play = true, onBar = false) => {
        // A song another device or a host put on is not a hand-over still waiting for its first touch.
        autoplayWanted.current = false;
        if (!onBar && roomRef.current !== null && (0, bar_layout_1.twoBarsHere)()) {
            // The room's own channel: your own song is not touched (a room song left on your player by a narrower moment is stopped).
            if (roomOnBar.current)
                setPlaying(false);
            const audio = roomAudioRef.current;
            if (audio !== null && roomChannelRef.current?.track.src === wanted.src) {
                if (start?.at !== undefined && Number.isFinite(start.at))
                    audio.currentTime = Math.max(0, start.at);
                if (play)
                    void audio.play().catch(() => undefined);
                else
                    audio.pause();
                return;
            }
            roomStart.current = { src: wanted.src, at: start?.at, play };
            roomChannelRef.current = { track: wanted };
            setRoomChannel({ track: wanted });
            return;
        }
        if (roomChannelRef.current !== null)
            releaseRoomSong();
        setRoomCued(wanted.src);
        startTracks(wanted, [], undefined, { ...start, follow: true });
        if (!play)
            setPlaying(false);
    }, [startTracks, releaseRoomSong]);
    const audioElement = (0, react_1.useCallback)(() => audioRef.current, []);
    const roomAudioElement = (0, react_1.useCallback)(() => (roomChannelRef.current !== null ? roomAudioRef.current : audioRef.current), []);
    const playAnyway = (0, react_1.useCallback)(() => {
        if (track !== undefined)
            setAllowedSrc(track.src);
    }, [track]);
    const skipBarred = (0, react_1.useCallback)(() => {
        setAllowedSrc(null);
        pendingStart.current = null;
        const took = playUpNext();
        if (took === 'other')
            setPlaying(false);
        if (took !== 'none')
            return;
        const target = (0, barrs_1.skipIndex)(index, queue.length);
        if (target === null) {
            setPlaying(false);
            return;
        }
        setIndex(target);
    }, [index, playUpNext, queue.length]);
    const setVolume = (0, react_1.useCallback)((value) => setVolumeState((0, format_1.clampVolume)(value)), []);
    // Muted from DEVICES or let go: the element is told at once, as the track's own effect tells it on every load.
    (0, react_1.useEffect)(() => {
        silencedNow.current = silenced;
        const audio = audioRef.current;
        if (audio !== null)
            audio.muted = gate === 'mute' || silenced || soundHeld;
    }, [silenced, gate, soundHeld]);
    /**
     * The shelf's repeat switch, and an explicit statement about the *shelf*.
     *
     * It clears any handed-over track's own repeat first (`ownLoop`), because a press on the loop key is
     * the reader saying what they want to hear - and if a profile's song had claimed the repeat, a press
     * that appeared to do nothing would be worse than one that overrules it. After this the shelf's
     * switch governs, which is what its own key promises.
     */
    const setLoop = (0, react_1.useCallback)((value) => {
        // Hosting a room, the bar's loop key loops what is on in the room (`roomLoop`), and the shelf's saved switch is left be.
        if (roomRef.current?.hosting === true) {
            setRoomLoop(value);
            return;
        }
        setOwnLoop(null);
        setLoopState(value);
    }, []);
    const setPlayByDefault = (0, react_1.useCallback)((value) => setPlayByDefaultState(value), []);
    const dismissPrompt = (0, react_1.useCallback)(() => setPromptDismissedState(true), []);
    /**
     * Hands the player one track and leaves it there: the account page's own song, on a phone
     * that has the bar folded away.
     *
     * **`loop` here is the *track's* repeat, not the shelf's.** Those were one switch once, and that
     * was a fault: a profile's song arrives wanting to repeat itself, `assign` wrote the global `loop`
     * - and the global one is *persisted to localStorage* (`persistSettings`) - so visiting a profile
     * with a song on it turned looping on for the whole board and left it on. A reader who never
     * touched the loop key found the shelf repeating a track and had no idea why.
     *
     * So a handed-over track carries its own repeat (`ownLoop`), which is read only by the `ended`
     * handler while that track is the one loaded, and which is *not* written to storage. The shelf's
     * switch is untouched, which is what makes the two independent: looping a song filed into the bar
     * cannot affect any other playlist's loop.
     *
     * `autoplay` asks for it to start on its own. A browser will not make a sound before the listener
     * has touched the page, so a refusal is not reported as an error here: it is remembered, and the
     * first touch or keypress anywhere starts it (see `armAutoplay`).
     */
    const assign = (0, react_1.useCallback)((wanted, options) => {
        // A hand-over is automatic - a profile's song arriving because a page was opened - so it does not
        // get to break a follow (or a room) the reader chose. Nobody pressed anything.
        if ((0, follow_1.isFollowing)() || roomRef.current !== null)
            return;
        pressedList.current = [];
        setAllowedSrc(null);
        setError(null);
        pendingStart.current = null;
        playedFrom.current = options?.origin ?? null;
        setHeardFrom(options?.origin === undefined ? null : { src: wanted.src, origin: options.origin });
        handedOver.current = true;
        handedSrc.current = wanted.src;
        // The track's own repeat, or null for "no opinion" - which leaves whatever is set alone. It is
        // deliberately *not* `setLoopState`: that is the shelf's switch, and it persists.
        if (options?.loop !== undefined)
            setOwnLoop(options.loop);
        const found = queue.findIndex((entry) => entry.src === wanted.src);
        if (found === -1) {
            const nextQueue = [...queue, wanted];
            setQueue(nextQueue);
            setIndex(nextQueue.length - 1);
        }
        else {
            setIndex(found);
        }
        if (options?.autoplay === true) {
            autoplayWanted.current = true;
            setPlaying(true);
        }
    }, [queue]);
    /* --- a profile's song starting by itself (SPEC-profile-pages.md part 3; `../lib/profile/autoplay.ts`) ------------------ */
    /** The mark counts only while its song is the one on the bar: a room, a follow or another device moving the bar on ends it. */
    const markedNow = autoplayedSrc !== null && autoplayedSrc === track?.src ? autoplayedSrc : null;
    const playProfileSong = (0, react_1.useCallback)((wanted, origin) => {
        // Nobody pressed anything: it never breaks a follow or a room the viewer chose.
        if ((0, follow_1.isFollowing)() || roomRef.current !== null)
            return;
        // What the bar held before the first of a run of autoplayed songs, given back when the last stops untouched.
        if (beforeAutoplay.current === null || autoplayedRef.current === null || autoplayedRef.current !== track?.src) {
            beforeAutoplay.current = {
                place: { index, chosen },
                src: track?.src ?? null,
                at: audioRef.current?.currentTime ?? 0,
                heard: heardFrom,
                from: playedFrom.current,
                handed: handedOver.current,
                ownLoop,
                pressed: pressedList.current,
                added: [],
            };
        }
        const before = beforeAutoplay.current;
        if (!queue.some((entry) => entry.src === wanted.src) && !before.added.includes(wanted.src))
            before.added.push(wanted.src);
        markAutoplayed(wanted.src);
        startTracks(wanted, [], origin);
    }, [chosen, heardFrom, index, markAutoplayed, ownLoop, queue, startTracks, track]);
    const stopAutoplayed = (0, react_1.useCallback)((src) => {
        const marked = autoplayedRef.current;
        if (marked === null || (src !== undefined && src !== marked))
            return;
        const before = beforeAutoplay.current;
        markAutoplayed(null);
        // Only the song itself: anything else on the bar by now is not this one's to stop.
        if (track?.src !== marked)
            return;
        setPlaying(false);
        if (before === null)
            return;
        const kept = before.added.length === 0 ? queue : queue.filter((entry) => !before.added.includes(entry.src));
        if (kept.length !== queue.length)
            setQueue(kept);
        pressedList.current = before.pressed;
        handedOver.current = before.handed;
        playedFrom.current = before.from;
        setOwnLoop(before.ownLoop);
        setHeardFrom(before.heard);
        const back = before.src;
        const at = back === null ? -1 : kept.findIndex((entry) => entry.src === back);
        if (back === null || !before.place.chosen || at === -1) {
            setIndex({ back: { index: Math.min(before.place.index, Math.max(kept.length - 1, 0)), chosen: false } });
            return;
        }
        // The viewer's own track comes back paused where it was.
        pendingStart.current = { src: back, at: before.at };
        setIndex({ back: { index: at, chosen: true } });
    }, [markAutoplayed, queue, track]);
    const steer = (0, react_1.useCallback)((wanted) => setPlaying(wanted), []);
    const seek = (0, react_1.useCallback)((seconds, options) => {
        if (options?.follow !== true) {
            (0, follow_1.stopFollowing)('');
            hostingRoom();
        }
        const audio = audioRef.current;
        if (audio === null || !Number.isFinite(seconds))
            return;
        audio.currentTime = seconds;
        setElapsed(seconds);
    }, [hostingRoom]);
    /**
     * The Android app (docs/android/HOOKUP.md section 3): it is told what plays, for its lock screen and headset keys,
     * and those keys come back here as the bar's own presses. On a browser both calls do nothing (the bridge is absent);
     * the bridge paces what it sends, so a second-by-second clock costs nothing. `inApp` turns true when the app has
     * answered, so what was already loaded is told then.
     */
    const inApp = (0, react_1.useSyncExternalStore)(bridge_1.onShellChange, bridge_1.isInShell, () => false);
    (0, react_1.useEffect)(() => {
        if (track === undefined) {
            (0, bridge_1.tellPlaying)(null);
            return;
        }
        (0, bridge_1.tellPlaying)({
            title: track.title,
            by: track.credit.length === 0 ? 'DEBASER.SITE' : track.credit,
            seconds: elapsed,
            length: Number.isFinite(duration) && duration > 0 ? duration : null,
            playing,
            can: ['next', 'previous', 'seek'],
        });
    }, [duration, elapsed, inApp, playing, track]);
    (0, react_1.useEffect)(() => (0, bridge_1.onShellKey)((key) => {
        // The phone app's keys are the viewer's hands too: a profile song that started by itself is theirs now.
        touchAutoplayed();
        if (key.do === 'play' || key.do === 'pause') {
            (0, follow_1.stopFollowing)('');
            hostingRoom();
            setPlaying(key.do === 'play');
        }
        else if (key.do === 'next')
            next();
        else if (key.do === 'previous')
            previous();
        else if (key.do === 'seek' && key.seconds !== undefined)
            seek(key.seconds);
    }), [hostingRoom, next, previous, seek, touchAutoplayed]);
    /**
     * How fast to play.
     *
     * Clamped rather than trusted, and clamped *to the element's own range*: the browser throws when a rate
     * falls outside what it will accept, and a catch-up rate computed from a queue that is hours stale would
     * be exactly that. `broadcast.ts` caps its own arithmetic at `MAX_CATCH_UP_RATE`, so this is the second
     * of two guards - the one that stops a slip in that arithmetic from reaching the audio element.
     */
    const setPlaybackRate = (0, react_1.useCallback)((rate) => {
        const audio = audioRef.current;
        const safe = Number.isFinite(rate) ? Math.min(4, Math.max(0.25, rate)) : 1;
        if (audio !== null)
            audio.playbackRate = safe;
        setPlaybackRateState(safe);
    }, []);
    const refresh = (0, react_1.useCallback)(() => setAttempt((current) => current + 1), []);
    const value = (0, react_1.useMemo)(() => ({
        // Every key of the bar, its volume, a jump and any song pressed is the viewer touching it: a profile song that started by
        // itself is theirs from then on (SPEC-profile-pages.md part 3, `touchAutoplayed`). A room's or a follow's own moves are not.
        // Written out one by one: a helper handed these functions during render is refused by react-hooks/refs.
        toggle: (...args) => {
            touchAutoplayed();
            toggle(...args);
        },
        stop: (...args) => {
            touchAutoplayed();
            stop(...args);
        },
        next: (...args) => {
            touchAutoplayed();
            next(...args);
        },
        previous: (...args) => {
            touchAutoplayed();
            previous(...args);
        },
        play: (...args) => {
            touchAutoplayed();
            play(...args);
        },
        playList: (...args) => {
            touchAutoplayed();
            playList(...args);
        },
        playAt: (...args) => {
            touchAutoplayed();
            playAt(...args);
        },
        setVolume: (...args) => {
            touchAutoplayed();
            setVolume(...args);
        },
        setLoop: (...args) => {
            touchAutoplayed();
            setLoop(...args);
        },
        playAnyway: (...args) => {
            touchAutoplayed();
            playAnyway(...args);
        },
        skipBarred: (...args) => {
            touchAutoplayed();
            skipBarred(...args);
        },
        seek: (seconds, options) => {
            if (options?.follow !== true)
                touchAutoplayed();
            seek(seconds, options);
        },
        playProfileSong,
        autoplayedSrc: markedNow,
        stopAutoplayed,
        queue,
        track,
        // Nothing chosen: no row of the shelf is the one on.
        index: chosen ? index : -1,
        // A held barred song reads as paused: nothing is coming out of the speaker.
        playing: playing && !held,
        loading,
        error: error ?? offlineNow,
        elapsed,
        duration,
        volume,
        // What happens at the end of the track on the display: the file's own repeat beats the shelf's
        // switch, exactly as the `ended` handler reads them (see `repeatOnEnd`). The bar draws one symbol
        // for what the player is *doing*, so it is handed the answer rather than the switch that decided
        // it - a `↻` beside a file that is about to stop would be the bar lying about its own transport.
        // Hosting a room, the room's loop (`setLoop` is that switch then).
        loop: roomBinding !== null && roomBinding.hosting ? roomLoop : (ownLoop ?? loop),
        roomLoop,
        setRoomLoop,
        steer,
        assign,
        setSilenced,
        playByDefault,
        setPlayByDefault,
        promptDismissed,
        dismissPrompt,
        playbackRate,
        setPlaybackRate,
        heardFrom: heardFrom !== null && heardFrom.src === track?.src ? heardFrom.origin : null,
        refresh,
        // Hosting a room, up-next is the room's songs still to play; otherwise your own room's.
        upNext: roomBinding !== null && roomBinding.hosting ? roomBinding.waiting : ownBinding !== null ? ownBinding.waiting : upNext,
        enqueue,
        replaceUpNext,
        shelfSize,
        barrAsk: held ? (track ?? null) : null,
        soundStartHeld,
        barrMuted: playing && gate === 'mute',
        bindRoom,
        room: roomBinding,
        roomSong: roomBinding !== null && roomCued !== null && track?.src === roomCued,
        cue,
        audioElement,
        roomAudioElement,
        roomChannelSrc: roomSrc,
        releaseRoomSong,
        bindOwnRoom,
    }), [
        queue,
        track,
        chosen,
        index,
        playing,
        soundStartHeld,
        loading,
        error,
        offlineNow,
        elapsed,
        duration,
        volume,
        loop,
        ownLoop,
        roomLoop,
        toggle,
        stop,
        next,
        previous,
        play,
        playList,
        steer,
        assign,
        playAt,
        setVolume,
        setSilenced,
        setLoop,
        playByDefault,
        setPlayByDefault,
        promptDismissed,
        dismissPrompt,
        seek,
        playbackRate,
        setPlaybackRate,
        heardFrom,
        refresh,
        upNext,
        enqueue,
        replaceUpNext,
        shelfSize,
        held,
        gate,
        playAnyway,
        skipBarred,
        bindRoom,
        roomBinding,
        roomCued,
        ownBinding,
        cue,
        audioElement,
        roomAudioElement,
        roomSrc,
        releaseRoomSong,
        bindOwnRoom,
        touchAutoplayed,
        playProfileSong,
        markedNow,
        stopAutoplayed,
    ]);
    return (0, jsx_runtime_1.jsx)(MusicPlayerContext.Provider, { value: value, children: children });
}
/** The player, for the bar and for anything that hands it a song. */
function useMusicPlayer() {
    const value = (0, react_1.useContext)(MusicPlayerContext);
    if (value === null)
        throw new Error('useMusicPlayer must be used inside <MusicPlayerProvider>.');
    return value;
}
