'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import { barrGate, barredSrcs, skipIndex, subscribeToBarrs } from '../lib/audio/barrs';
import { clipRepeats } from '../lib/audio/clip-loop';
import { isProjectSong } from '../lib/audio/project-song';
import { enqueueTrack } from '../lib/audio/up-next';
import { OPENING_PLACE, clampVolume, moveOnShelf, startIndexFor } from '../lib/audio/format';
import { followState, isFollowing, stopFollowing, subscribeToFollow } from '../lib/audio/follow';
import { LOOP_SAMPLE_MS, rememberPlay, type LoopOrigin } from '../lib/audio/loops';
import { getMusicRepository } from '../lib/audio/repository';
import type { AudioTrack } from '../lib/audio/tracks';
import { LOCAL_TRACKS, buildQueue } from '../lib/audio/tracks';
import { useAuth } from './AuthProvider';
import { twoBarsHere, useTwoBarsHere } from '../lib/ui/bar-layout';
import { prepareForAnalysis, reloadingPlainly, willReloadPlainly } from '../lib/watch/audio-tap';
import { noteHistory } from '../lib/recommender/history';
import { radioState } from '../lib/audio/radio';
import { barEnd, besideOnShelf, noteBarRanOut } from '../lib/watch/up-next-bar';
import { everPressed, soundJustCame, soundRefused, soundWaiting, subscribeSoundGate } from '../lib/watch/sound-gate';
import { notePlay } from '../lib/history/plays';
import { autoplayEndNote, createListenCounter, keptSrc, remembersPlay, stopsAtEnd, tellsOwnRoom, type ListenCounter } from '../lib/profile/autoplay';
import { isInShell, onShellChange, onShellKey, tellPlaying } from '../lib/shell/bridge';
import { emptyKeepStatus, keepStatus, showKeepOf, subscribeKeep } from '../lib/offline/keep-fetch';
import { offlineWords } from '../lib/offline/keep-index';
import { offlineSignedOut, startOfflinePage } from '../lib/offline/offline-page';
import { isKeptNow, keptAddress, onKeepLetGo, onlineNow, playedFromKeep, startKeepPlay, subscribeOnline, thingOfAddress, wasLetGo } from '../lib/offline/keep-play';

/**
 * The site's one audio element, and the queue it plays.
 *
 * Mounted in `app/layout.tsx`, above every page, so the music is never a page's
 * business: walking from the board to a profile to the music shelf does not interrupt
 * the track, because the element is not part of any of those pages - the same reason
 * the comms store and the presence store live up there. The bar that drives it is a
 * separate component (`./MusicPlayer.tsx`); this file is the state and the audio.
 *
 * Where the queue comes from is `getMusicRepository()`: the `mp3` bucket when Supabase
 * is configured (listed, so a track dropped in by hand is on the shelf at once), the
 * archive's own hand-filed manifest always. The bucket's tracks come first and the
 * player opens on one of them, which is what makes the file somebody just uploaded -
 * or dropped into the bucket - the thing that plays, looping, until they say
 * otherwise.
 *
 * Browsers refuse to start audio without a gesture, so this loads the first track and
 * waits: the bar says `[ PLAY ]` rather than pretending to be playing.
 */

export type MusicPlayerValue = {
  /** What is on the shelf, bucket first, with the archive's own tracks after it. */
  queue: AudioTrack[];
  /** The track on the bar: undefined until a press chooses one, as the site opens empty (`moveOnShelf`). */
  track: AudioTrack | undefined;
  /** Its row on the shelf; -1 while nothing is chosen. */
  index: number;
  /** True while audio is running. */
  playing: boolean;
  /** False until the shelf has been read. */
  loading: boolean;
  /** The store's or the file's own words when something went wrong. */
  error: string | null;
  elapsed: number;
  duration: number;
  volume: number;
  /**
   * True when the track on the display repeats itself; false when it ends (the next thing queued, or the
   * bar stops and shows UP NEXT).
   *
   * **The effective answer, not the switch's.** Two things can say "repeat this one": the shelf's
   * own switch, and a file that carries its own repeat because it is short enough to behave like a
   * GIF (`app/lib/audio/clip-loop.ts`). The bar draws one symbol for what the player is *doing*, so
   * this reports what will happen at the end of the track rather than which switch happened to
   * decide it - a `↻` beside a file that is about to stop would be the bar lying about its own
   * transport.
   */
  loop: boolean;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  /**
   * Stops and returns to the start of the track - which is not `toggle` twice.
   *
   * A player has three states, not two: playing, paused (which keeps the position) and stopped (which
   * gives it up). The middle cell of the D-pad shows the first two, and this is the third - the square
   * key. Without it a reader who wants to start a track over has to pause, then seek to zero, which is
   * a stereo that has been made worse rather than simpler.
   */
  stop: () => void;
  /**
   * Plays a track, queueing it if the shelf does not hold it (a profile's song).
   *
   * `origin` is where the reader pressed play *from*, and it is what RADI-OH's globe opens later. It is
   * passed in rather than worked out here because this is the only place that cannot know it: `play` is
   * handed a track, and a track played off a profile's page and the same file played off your own screen
   * are the same `src`. The caller knows which door was used, so the caller says.
   *
   * A file whose filed running time is twenty seconds or shorter repeats itself from here (`clipRepeats`),
   * which is the GIF rule rather than a second loop switch: it is written to the *track's* own repeat, so
   * the shelf's switch - and what it is persisted as - is untouched.
   */
  play: (track: AudioTrack, origin?: PlayOrigin, start?: PlayStart) => void;
  /**
   * Plays the first of these and queues the rest straight after it, in order (a WEB audiobook's chapters). `before`, given: what
   * stands above them in the list one sees, and the list is kept to: NEXT and back walk it too, as the end of a song does.
   */
  playList: (tracks: AudioTrack[], origin?: PlayOrigin, before?: AudioTrack[]) => void;
  /**
   * Plays or pauses *for the queue follower*, without counting as the reader taking the controls.
   *
   * Every other transport key ends a follow (`stopFollowing`), because a press is the reader saying
   * "my turn". The follower has to pause when the host pauses and resume when they resume, and doing
   * that through `toggle` would end the very follow it is carrying out.
   */
  steer: (playing: boolean) => void;
  /**
   * Hands over one track and leaves it there: the account page's own song, queued, set to
   * repeat, and - with `autoplay` - started at the first opportunity the browser allows.
   */
  assign: (track: AudioTrack, options?: { loop?: boolean; autoplay?: boolean; origin?: PlayOrigin }) => void;
  /**
   * A profile's song starting by itself (SPEC-profile-pages.md part 3): played as a single from THE PROFILE OF ..., never put in
   * the viewer's queue or room, with the player's mute and volume as they are. It stays marked as autoplayed until the viewer
   * touches the bar (any key, the volume, a song pressed): untouched, it is not a listen, HISTORY, FOR YOU or RADI-OH until it
   * plays to its end (`../lib/profile/autoplay.ts`). Never over a room or a follow.
   */
  playProfileSong: (track: AudioTrack, origin: PlayOrigin) => void;
  /** The song that started by itself and has not been touched since, or null. */
  autoplayedSrc: string | null;
  /** Stops the autoplayed song only while it is still marked (and is `src`, when given), and gives the bar back as it was. */
  stopAutoplayed: (src?: string) => void;
  playAt: (index: number) => void;
  setVolume: (value: number) => void;
  /**
   * This device muted from another of yours in a room's DEVICES (SPEC-room-devices.md): the bar plays on in step, silent here only,
   * until it is lifted. Said by the room; never saved by the bar.
   */
  setSilenced: (silenced: boolean) => void;
  setLoop: (value: boolean) => void;
  /**
   * The loop of the room you host (ROOMSYNC, Luke 2026-11-16: "the loop button to loop it"): what is on in the room
   * starts again from the top when it ends, instead of the room moving on. While you host a room the bar's own loop key
   * (`loop` / `setLoop`) is this switch; it starts off in every room, is this tab's alone, and is never saved.
   */
  roomLoop: boolean;
  setRoomLoop: (value: boolean) => void;
  /** Whether a profile's track starts on its own (the options pop-up's switch). */
  playByDefault: boolean;
  setPlayByDefault: (value: boolean) => void;
  /** True once the visitor has dismissed the options pop-up. */
  promptDismissed: boolean;
  dismissPrompt: () => void;
  /**
   * Moves the playhead. A drag on the scrubber is the reader taking the controls, so it ends a follow;
   * the follower's own corrections pass `follow: true` and do not.
   */
  seek: (seconds: number, options?: { follow?: boolean }) => void;
  /**
   * How fast audio is played, so a listener can catch up to a queue they followed.
   *
   * Exposed as a pair rather than kept inside the queue screen because it is a property of *the player*,
   * not of the queue: the element is shared with every profile's song and the shelf's own playback, and
   * a screen that reached past the provider to set it would keep it set after it closed. `1` is normal
   * speed and is what everything but a catch-up writes.
   */
  playbackRate: number;
  /** Where the track on the display was started from, or null when nobody said (the shelf walking on). */
  heardFrom: PlayOrigin | null;
  setPlaybackRate: (rate: number) => void;
  /** Reads the shelf again, after an upload or a track dropped into the bucket. */
  refresh: () => void;
  /**
   * What plays next, after what is on: songs put there by a song panel's ADD TO QUEUE or PLAY NEXT.
   * NEXT and the end of a track take the first of these, if there is one, before the shelf's next file.
   */
  upNext: AudioTrack[];
  /** Puts a song at the end of `upNext` (`'end'`) or at its front (`'next'`). */
  enqueue: (track: AudioTrack, where: 'end' | 'next') => void;
  /** `upNext` becomes these: GO PUBLIC moves it into the room, and switching off brings the room's songs back. */
  replaceUpNext: (tracks: AudioTrack[]) => void;
  /** How much of the front of `queue` is the archive as read; songs after it were added by a press. */
  shelfSize: number;
  /**
   * BARR (SPEC-vanity.md): the barred song the player stopped before it started, waiting for the reader's
   * PLAY ANYWAY or SKIP - or null. Every way a song reaches the player ends in the same element, so this
   * one gate covers the archive, lists, the queue, post MP3s and profile songs alike.
   */
  barrAsk: AudioTrack | null;
  /** A song was asked for that the browser would not start until a press (sound-gate.ts says whether it still waits). */
  soundStartHeld: boolean;
  /** True while a followed broadcast is playing a barred song: in step, but this speaker is silent. */
  barrMuted: boolean;
  /** PLAY ANYWAY / LISTEN ANYWAY: this song sounds this time. */
  playAnyway: () => void;
  /** SKIP: on to the queued song or the shelf's next file; at the end of the shelf, stop. */
  skipBarred: () => void;
  /**
   * A stream room playing its song rows through this player (SPEC-music-queues.md), or null for none.
   * While one is bound the room decides what plays: the end of a song is the room's to move on from, the
   * host's NEXT is the room's skip, and a follower who takes the controls (play, next, a song pressed
   * anywhere) leaves the room first, as touching your own player ended a follow.
   */
  bindRoom: (binding: RoomBinding | null) => void;
  /** The room bound now, for the bar's words; null outside a room. */
  room: RoomBinding | null;
  /**
   * The song on this player is the bound room's (it put it there with `cue`), not yours: the two bars (SPEC-player-bars.md, step 2)
   * leave it to the ROOM bar. False for your own music, even while you are in a live room.
   */
  roomSong: boolean;
  /**
   * The room puts a song row on: from `start`, playing or held (`play` false), without leaving the room or ending anything.
   * From 1000 px up, in a bound room, it goes on the ROOM'S OWN channel and your own song is left alone (SPEC-player-bars.md,
   * step 2b); narrower, or with `onBar` (the song your bar is already on, carried into the room), it is the bar's own player.
   */
  cue: (track: AudioTrack, start?: PlayStart, play?: boolean, onBar?: boolean) => void;
  /** Your own player's element (the bar's song): the listen log, the sound graph and the room keeper read it. */
  audioElement: () => HTMLAudioElement | null;
  /** The element the room's song is on: the room's own channel while it has the song, else the bar's (narrow, or carried in). */
  roomAudioElement: () => HTMLAudioElement | null;
  /** The address of the song on the room's channel, or null: changes when the room's sound moves to or from it. */
  roomChannelSrc: string | null;
  /** The room's song is over or gave way to a picture: its channel falls silent and is let go. */
  releaseRoomSong: () => void;
  /**
   * Your own room (SPEC-rooms-queues.md), bound by its keeper (`MusicRoomKeeper.tsx`), or null. Unlike a live room it
   * changes nothing about how the bar plays: the bar starts things at once, as it always did, and the room is told
   * after. What it takes over is up-next, which is the room's queue, so it survives a reload and follows the account.
   */
  bindOwnRoom: (binding: OwnRoomBinding | null) => void;
};

/** Your own room, as the bar needs it (`bindOwnRoom`). */
export type OwnRoomBinding = {
  roomId: string;
  /** The room's songs still to play: the bar's up-next. */
  waiting: AudioTrack[];
  /** ADD TO QUEUE / PLAY NEXT: into the room's queue. */
  onEnqueue: (track: AudioTrack, where: 'end' | 'next') => void;
  /**
   * The next thing queued becomes what is on. A song comes back for the bar to play; `other` is something the bar
   * cannot play (a video), which the room has started on its own screen, so the bar goes quiet; null, nothing waits.
   */
  takeNext: () => { track: AudioTrack } | 'other' | null;
  /**
   * Asked at a song's end, before moving on: true on a device of yours that follows another (Luke, 2026-11-27, 2A; the keeper's
   * device-lead.ts), whose bar waits for the device that leads to move the room on rather than moving it on twice.
   */
  waitAtEnd?: () => boolean;
  /** The bar is playing this song, by somebody's press or by walking on: the room files it if it is new. */
  onPlaying: (track: AudioTrack) => void;
};

/** A room bound to the player (`bindRoom`): whose it is, and what the bar's keys do inside it. */
export type RoomBinding = {
  roomId: string;
  /** The host's player is the one everybody follows: their keys drive the room. */
  hosting: boolean;
  /** The host's NEXT: the room moves on. */
  onNext: () => void;
  /** The host's back arrow: what played before what is on now starts again (ROOMSYNC; the room's own rule). */
  onPrevious: () => void;
  /** A follower took the controls: they leave the room. */
  onLeave: () => void;
  /** The host played songs from outside the queue (a post, a profile, PLAY FOR YOU): the first slots in as playing, the rest after it. */
  onPlay: (tracks: AudioTrack[]) => void;
  /** The host's ADD TO QUEUE / PLAY NEXT: into the room, by the crown rule. */
  onEnqueue: (track: AudioTrack, where: 'end' | 'next') => void;
  /** The room's songs still to play: the host's up-next while they host (what PLAY FOR YOU tops up). */
  waiting: AudioTrack[];
};

/** With no connection, how many songs not kept in a row are passed over before the bar stops. */
const MOST_PASSED_OVER = 200;

/**
 * Takes a song it can't fetch with no connection off the bar's element. The empty address takes back any plain reload
 * the sound tap has waiting (a dropped stream's network error asks for one, and the browser's cache would answer it), and
 * the pause stops what the buffer still holds. Its `pause` event lands before the `ended` the caller sends next, so a list
 * still walks on to its next kept song.
 */
function letGoOffline(audio: HTMLAudioElement): void {
  prepareForAnalysis(audio, '');
  audio.removeAttribute('src');
  audio.pause();
}

const MusicPlayerContext = createContext<MusicPlayerValue | null>(null);

/**
 * Where a press on play came from - the two facts RADI-OH cannot work out afterwards.
 *
 * `href` is the address the globe will open, and `where` is what the caption calls it. Both are recorded
 * at the moment of playing, because that is the only moment the answer exists: `play` receives a track and
 * nothing else, and the same file can be reached through several doors.
 *
 * `origin` is the *kind*, matching `LoopOrigin`, so the icon's mark and the recorded link come from one
 * decision rather than two that can disagree.
 */
export type PlayOrigin = {
  origin?: LoopOrigin;
  href?: string;
  where?: string;
  /** What larger thing it is being heard as part of - a queue, a playlist, a profile (`track-context.ts`). */
  context?: string;
};

/**
 * Where and how a `play` should start, applied once the file has loaded.
 *
 * **Applied on `loadedmetadata`, not straight after the call - and that is a fix.** `play` only picks
 * the track; the element swaps its source in an effect afterwards. A seek made right after `play` landed
 * on the *old* file, and the new one then loaded from 0:00 - so RADI-OH's GO BACK and the queue card's
 * SKIP AHEAD both started at the beginning while looking as though they worked. The rate has the same
 * trap: a browser resets `playbackRate` when a new file loads.
 *
 * `follow` marks a play made by the queue follower, which must not end the follow it is carrying out.
 */
export type PlayStart = {
  at?: number;
  rate?: number;
  follow?: boolean;
};

/** Where the listener's own settings live, so the bar sounds the same next visit. */
const SETTINGS_KEY = 'debaser.audio.player.v1';

type StoredSettings = {
  volume: number;
  loop: boolean;
  /** The track that was on the display, so coming back lands on the same one. */
  src: string | null;
  /** Whether a profile's track starts on its own. */
  playByDefault: boolean;
  /** True once the visitor has dismissed the options pop-up. */
  promptDismissed: boolean;
};

function loadSettings(): StoredSettings {
  const fallback: StoredSettings = { volume: 0.8, loop: true, src: null, playByDefault: false, promptDismissed: false };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) return fallback;

    const parsed = JSON.parse(raw) as Partial<StoredSettings>;

    return {
      volume: clampVolume(typeof parsed.volume === 'number' ? parsed.volume : fallback.volume),
      loop: typeof parsed.loop === 'boolean' ? parsed.loop : fallback.loop,
      src: typeof parsed.src === 'string' ? parsed.src : null,
      playByDefault: typeof parsed.playByDefault === 'boolean' ? parsed.playByDefault : fallback.playByDefault,
      promptDismissed: typeof parsed.promptDismissed === 'boolean' ? parsed.promptDismissed : fallback.promptDismissed,
    };
  } catch {
    return fallback;
  }
}

function persistSettings(settings: StoredSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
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
export function repeatOnEnd(ownLoop: boolean | null, shelfLoop: boolean): 'repeat' | 'advance' {
  return (ownLoop ?? shelfLoop) ? 'repeat' : 'advance';
}

/**
 * The track's own repeat as it starts. A WEB track (an audiobook's chapter, a podcast episode) never
 * repeats itself, whatever the shelf's switch says: the next chapter follows it. The repeat key still
 * overrules it, as it overrules a short clip's repeat (`setLoop` clears the track's own answer).
 */
export function ownRepeatFor(track: AudioTrack): boolean | null {
  return track.shelf === 'web' ? false : clipRepeats(track);
}

export default function MusicPlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  /** The src the element is already carrying, so it is only reloaded when it changes. */
  const loadedSrc = useRef<string | null>(null);
  /** The track on screen, for the shelf read: see the note beside that effect. */
  const playingSrc = useRef<string | undefined>(undefined);
  /** The track the last visit ended on, so this one opens there. */
  const storedSrc = useRef<string | null>(null);
  /**
   * True while a track was handed over with `autoplay` and the browser has not let it start
   * yet, so the first gesture can be spent on it (see `armAutoplay`).
   */
  const autoplayWanted = useRef(false);
  /** True once that first-gesture listener is in place, so there is only ever one. */
  const autoplayArmed = useRef(false);

  const [queue, setQueue] = useState<AudioTrack[]>(LOCAL_TRACKS);
  /** How much of the front of `queue` came from reading the archive; the rest was added by a press. */
  const [shelfSize, setShelfSize] = useState(LOCAL_TRACKS.length);
  // The bar opens empty until a press chooses something (`moveOnShelf`; Luke, 2026-12-05: "Nothing at all").
  const [{ index, chosen }, setIndex] = useReducer(moveOnShelf, OPENING_PLACE);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(Number.NaN);
  const [volume, setVolumeState] = useState(() => loadSettings().volume);
  const [silenced, setSilenced] = useState(false);
  const silencedNow = useRef(silenced);
  /** The browser holds this page's sound until a press (sound-gate.ts): the bar plays muted and in step meanwhile. */
  const soundHeld = useSyncExternalStore(subscribeSoundGate, soundWaiting, () => false);
  /** A song was asked for that the browser would not start until a press. */
  const [soundStartHeld, setSoundStartHeld] = useState(false);
  const [loop,setLoopState] = useState(() => loadSettings().loop);
  const [playbackRate, setPlaybackRateState] = useState(1);
  /** The songs queued by hand (`enqueue`), and the same list as a ref for the `ended` handler. */
  const [upNext, setUpNext] = useState<AudioTrack[]>([]);
  const upNextRef = useRef<AudioTrack[]>([]);

  /**
   * Where the track now playing was pressed from.
   *
   * A ref rather than state, because nothing renders from it: it is a note the sampling effect reads when
   * it writes to RADI-OH, and re-rendering the whole provider to record which link was used would be a
   * render for a fact no component displays. It is set by `play` and `assign`, which are the two doors a
   * track can come through, and it holds for as long as that track is the one on the display.
   */
  const playedFrom = useRef<PlayOrigin | null>(null);

  /**
   * The same door, as state and pinned to the file it was recorded for, so the bar can draw it. Pinned to
   * the src because the ref above outlives its track: after NEXT the ref still holds the last press's
   * origin, and a bar that read it would call the shelf's next file part of somebody's queue.
   */
  const [heardFrom, setHeardFrom] = useState<{ src: string; origin: PlayOrigin } | null>(null);

  /** Where the next file to load should start, and how fast (see `PlayStart`). Spent on `loadedmetadata`. */
  const pendingStart = useRef<(PlayStart & { src: string }) | null>(null);

  /**
   * Whether the player *means* to be playing, as the element was last told - and when it last swapped
   * file. Together they let `onPause` tell a pause this provider asked for from one that came from
   * outside (headphones pulled, a phone call), which is the one a follow has to respect.
   */
  const intendsToPlay = useRef(false);
  const swappedAt = useRef(0);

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
  const handedOver = useRef(false);

  /**
   * The repeat of a track that was *handed over* rather than chosen from the shelf - a profile's own
   * song. `null` means "nothing was handed over, so the shelf's switch decides".
   *
   * It exists so the two cannot be confused, which they were: `assign({ loop: true })` used to write
   * `loop` itself, and `loop` is persisted, so opening a profile with a song on it turned looping on
   * for the whole board and left it on there. A handed-over track now repeats on its own without the
   * shelf's switch being touched, and the reader who never asked for it keeps the setting they had.
   */
  const [ownLoop, setOwnLoop] = useState<boolean | null>(null);
  /** The profile song that started by itself and is untouched since (`playProfileSong`), as state and as a ref for the handlers. */
  const [autoplayedSrc, setAutoplayedSrc] = useState<string | null>(null);
  const autoplayedRef = useRef<string | null>(null);
  /** What the bar held before the first autoplayed song, to give back when it stops untouched; and the files it added to the shelf. */
  const beforeAutoplay = useRef<{
    place: { index: number; chosen: boolean };
    src: string | null;
    at: number;
    heard: { src: string; origin: PlayOrigin } | null;
    from: PlayOrigin | null;
    handed: boolean;
    ownLoop: boolean | null;
    pressed: string[];
    added: string[];
  } | null>(null);
  /** The listen counter of the effect below, told when the viewer touches an autoplayed song. */
  const listenCounter = useRef<ListenCounter | null>(null);
  const markAutoplayed = useCallback((src: string | null) => {
    autoplayedRef.current = src;
    setAutoplayedSrc(src);
    if (src === null) beforeAutoplay.current = null;
  }, []);
  /** The viewer touched the bar: an autoplayed song on it is theirs now (a held listen of it counts). */
  const touchAutoplayed = useCallback(() => {
    const marked = autoplayedRef.current;
    if (marked === null) return;
    listenCounter.current?.touched(marked);
    markAutoplayed(null);
  }, [markAutoplayed]);
  const [playByDefault, setPlayByDefaultState] = useState(() => loadSettings().playByDefault);
  const [promptDismissed, setPromptDismissedState] = useState(() => loadSettings().promptDismissed);
  /** Bumped by `refresh()`: the shelf is read again when it changes. */
  const [attempt, setAttempt] = useState(0);

  const track = chosen ? queue[index] : undefined;

  // BARR: what the player does with the track it is about to sound (`lib/audio/barrs.ts`). `held` is a
  // barred song on the reader's own player that they have not said PLAY ANYWAY to: the bar shows it
  // paused with the question, and the speaker stays silent. The allowance lasts until the track changes.
  const barred = useSyncExternalStore(subscribeToBarrs, barredSrcs, barredSrcs);
  // PLAYS EVERYWHERE (SPEC-listen-offline.md push 2): a kept copy plays from the browser; with no connection, what is kept
  // plays and the rest is passed over, and the caption says how much of the queue is kept.
  const online = useSyncExternalStore(subscribeOnline, onlineNow, () => true);
  const keep = useSyncExternalStore(subscribeKeep, keepStatus, emptyKeepStatus);
  const passedOver = useRef(0);
  const followingHost = useSyncExternalStore(subscribeToFollow, followState, followState).hostId !== null;
  /** The room bound now (`bindRoom`), as state for the render and as a ref for the handlers. */
  const [roomBinding, setRoomBinding] = useState<RoomBinding | null>(null);
  /** The address of the song a room last cued here; it is the room's song while it is still the one on the bar. */
  const [roomCued, setRoomCued] = useState<string | null>(null);
  /** The song on the room's own channel (step 2b, below), or null. */
  const [roomChannel, setRoomChannel] = useState<{ track: AudioTrack } | null>(null);
  const roomRef = useRef<RoomBinding | null>(null);
  /** The loop of the room you host (`roomLoop`): off whenever a different room, or none, is bound. */
  const [roomLoop, setRoomLoop] = useState(false);
  /** Your own room (`bindOwnRoom`): its queue is up-next whenever you are not hosting a live room. */
  const [ownBinding, setOwnBinding] = useState<OwnRoomBinding | null>(null);
  const ownRef = useRef<OwnRoomBinding | null>(null);
  /** The files of the list last pressed as one (`playList`), in its order; empty for one thing. */
  const pressedList = useRef<string[]>([]);
  /** That list is kept to by NEXT and back as well (`playList`'s `before`). */
  const listHolds = useRef(false);
  /** The file that was last handed over (`assign`): `handedOver` outlives its song when the shelf walks on from it. */
  const handedSrc = useRef<string | null>(null);
  const [allowedSrc, setAllowedSrc] = useState<string | null>(null);
  // In somebody else's room a barred song is muted in step, as in a followed broadcast.
  const gate = barrGate(track?.src, barred, allowedSrc, followingHost || (roomBinding !== null && !roomBinding.hosting));
  const held = playing && gate === 'ask';
  /** The same, for the element's `pause` handler: a held song's pause must not clear the question. */
  const holding = useRef(false);

  // The element itself: one per page load, created outside the render tree so nothing
  // a page does can remount it.
  useEffect(() => {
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

        if (start.rate !== undefined) audio.playbackRate = start.rate;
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
      if (!audio.paused) setPlaying(true);
    };
    /**
     * A pause the provider did not ask for - headphones pulled, a call, the OS - lets go of a follow.
     * Without this the follower would see "host playing, me paused" and start the music again a second
     * later, out of the speaker. The end of a file and the swap to a new one are not that, so both are
     * excluded.
     */
    const onPause = () => {
      // The player holding a barred song paused it itself, and is still waiting on the reader.
      if (holding.current) return;
      // Nor is the plain reload of a song whose host refused being asked (lib/watch/audio-tap.ts): it plays on.
      if (reloadingPlainly(audio)) return;
      // Playing again already: late news (see `onPlay`).
      if (!audio.paused) return;

      if (intendsToPlay.current && !audio.ended && Date.now() - swappedAt.current > 2000) {
        stopFollowing('PAUSED');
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
      if (willReloadPlainly(audio)) return;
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
  const { user: listener, status: listenerStatus } = useAuth();
  const listenerId = listener?.id ?? null;
  // The signed-in account's keep is read for the bar itself: no KEEP key needs to be on the page.
  useEffect(() => {
    startKeepPlay();
    showKeepOf(listenerId);
    startOfflinePage();
  }, [listenerId]);
  useEffect(() => {
    if (listenerStatus === 'anonymous') offlineSignedOut();
  }, [listenerStatus]);
  // A kept copy let go (signed out, another account, or its thing went): the bar stops it, so the next account never hears
  // this one's keep. The song stays on the bar, loaded afresh from its own address when PLAY is pressed.
  useEffect(
    () =>
      onKeepLetGo(() => {
        const audio = audioRef.current;
        if (audio === null || !wasLetGo(audio.currentSrc || audio.getAttribute('src'))) return;
        audio.pause();
        audio.removeAttribute('src');
        loadedSrc.current = null;
        setPlaying(false);
      }),
    [],
  );
  // Counted over what the bar is playing and what it shows coming next (a playlist pressed, a room's up-next), as UP NEXT reads.
  const offlineNow = useMemo(() => {
    if (online || keep.account === null) return null;
    const coming = roomBinding !== null && roomBinding.hosting ? roomBinding.waiting : ownBinding !== null ? ownBinding.waiting : upNext;
    const playingNow = track === undefined ? coming : [track, ...coming];
    const kept = playingNow.filter((one) => isKeptNow({ url: one.src, thingId: thingOfAddress(one.src) }, 'audio')).length;
    return offlineWords(kept, playingNow.length);
  }, [online, keep, track, roomBinding, ownBinding, upNext]);
  // The connection drops mid-listen: a song streaming from its address can't go on, so the bar moves on as at its end,
  // and the load passes over what is not kept until a kept one plays (SPEC-listen-offline.md push 2). A kept copy (a
  // blob address) plays on. A room keeps its own player.
  useEffect(() => {
    if (online) return;
    const audio = audioRef.current;
    if (audio === null || !intendsToPlay.current || roomRef.current !== null) return;
    const src = audio.currentSrc || audio.getAttribute('src') || '';
    if (src === '' || src.startsWith('blob:')) return;
    // Let go of it whole: a later press on the same song loads it afresh (and is passed over), not resumed from the buffer.
    letGoOffline(audio);
    loadedSrc.current = null;
    window.setTimeout(() => audio.dispatchEvent(new Event('ended')), 0);
  }, [online]);
  /** The track playing, for FOR YOU's history note (its title and credit) when a listen is logged. */
  const historyTrack = useRef(track);
  useEffect(() => {
    historyTrack.current = track;
  }, [track]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio === null) return;

    const repository = getMusicRepository();
    const counter = createListenCounter((src, why) => {
      const heardTrack = historyTrack.current;
      if (why === 'ended' && heardTrack?.src === src) {
        const length = Number.isFinite(audio.duration) ? audio.duration : null;
        notePlay(autoplayEndNote(heardTrack, playedFrom.current, length)).stop(length, length);
      }
      if (listenerId === null) return;
      void repository.logListen(listenerId, src);
      // FOR YOU's private history (SPEC-recommender.md): a song heard, with its title and credit as the bar shows them.
      if (heardTrack?.src === src) noteHistory({ kind: 'song', ref: src, title: heardTrack.title, maker: heardTrack.credit, words: heardTrack.kind ? [heardTrack.kind] : [], action: 'played' });
    });
    listenCounter.current = counter;

    const autoplayed = () => loadedSrc.current !== null && loadedSrc.current === autoplayedRef.current;
    const onTime = () => counter.time(loadedSrc.current, audio.currentTime, audio.duration, audio.muted, autoplayed());
    const onEnded = () => counter.ended(autoplayed());

    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('ended', onEnded);
    return () => {
      if (listenCounter.current === counter) listenCounter.current = null;
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('ended', onEnded);
    };
  }, [listenerId]);

  // The shelf: the bucket's tracks first, then the archive's own.
  useEffect(() => {
    let cancelled = false;

    // Resolved once, on the client: the settings are read after hydration so the server
    // and the first render agree.
    if (storedSrc.current === null) storedSrc.current = loadSettings().src;

    getMusicRepository()
      .listTracks()
      .then((bucket) => {
        if (cancelled) return;
        const next = buildQueue(bucket);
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
            if (found !== -1) return found;

            return current === 0 ? startIndexFor(next) : Math.min(current, next.length - 1);
          },
        });
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  // The track that is playing, as a ref: the shelf read above needs it to keep the same
  // track playing across a reload, but reading it through the deps would re-read the
  // shelf every time the track changed.
  useEffect(() => {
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
  const armAutoplay = useCallback(() => {
    const audio = audioRef.current;
    if (autoplayArmed.current || audio === null) return;

    autoplayArmed.current = true;

    const start = () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
      autoplayArmed.current = false;
      autoplayWanted.current = false;
      // A barred song the player is holding waits for PLAY ANYWAY, not for any first click.
      if (holding.current) return;
      // Inside the gesture, so this one is allowed.
      void audio.play().catch(() => setPlaying(false));
      setPlaying(true);
    };

    window.addEventListener('pointerdown', start, { once: true });
    window.addEventListener('keydown', start, { once: true });
  }, []);

  // Loading a track, and keeping the element in step with what the bar says.
  useEffect(() => {
    const audio = audioRef.current;
    if (audio === null) return;

    intendsToPlay.current = playing && !held;
    holding.current = held;

    if (track !== undefined && loadedSrc.current !== track.src) {
      swappedAt.current = Date.now();
      loadedSrc.current = track.src;
      const kept = keptAddress({ url: track.src, thingId: thingOfAddress(track.src) }, 'audio');
      // With no connection a song that is not kept is passed over: the bar's own end of a song walks on to the next thing
      // (a list, the queue) as if it had played. A long run of them stops the bar rather than go round for ever. Not playing
      // (a dropped stream's pause landing here), it is only let go: that drop already sent its one end.
      if (kept === null && !onlineNow() && roomRef.current === null) {
        letGoOffline(audio);
        if (!intendsToPlay.current) {
          // Still not loaded: PLAY pressed on it later comes back here, and is passed over then.
          loadedSrc.current = null;
          return;
        }
        passedOver.current += 1;
        // Only if it is still this song: a press in between is not passed over in its place.
        const passed = track.src;
        if (passedOver.current <= MOST_PASSED_OVER) window.setTimeout(() => loadedSrc.current === passed && audio.dispatchEvent(new Event('ended')), 0);
        else window.setTimeout(() => setPlaying(false), 0);
        return;
      }
      passedOver.current = 0;
      const address = kept?.address ?? track.src;
      if (kept !== null) playedFromKeep(kept.key);
      // Asked so the sound graph and the room's visualiser may hear it (lib/watch/audio-tap.ts). A host that refuses gets
      // the song asked for again plainly, and it plays on from here.
      prepareForAnalysis(audio, address, () => {
        if (!intendsToPlay.current) return;
        void audio.play().catch((refusal: unknown) => {
          if (refusal instanceof Error && refusal.name === 'AbortError') return;
          intendsToPlay.current = false;
          setPlaying(false);
          setError('PRESS PLAY TO START.');
        });
      });
      audio.src = address;
      audio.load();
    } else if (track !== undefined && playing && audio.error !== null) {
      // The last load failed (the Internet Archive's file servers answer 500 now and then): an element in
      // that state never tries again by itself, so PLAY pressed again loads the file afresh.
      audio.load();
    }

    // A barred song in a followed broadcast: stay in step, silent on this speaker only.
    audio.muted = gate === 'mute' || silencedNow.current || soundWaiting();

    if (!playing || held) {
      audio.pause();
      return;
    }

    const wouldNotPlay = () => {
      // The start that failed because the host refused being asked: the plain reload starts it (above).
      if (reloadingPlainly(audio)) return;
      intendsToPlay.current = false;
      // A follow cannot carry on through a browser that will not play: the follower would ask again
      // every second and the error would flash for ever.
      stopFollowing("CAN'T PLAY");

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
      setError(
        track === undefined
          ? 'SHELF EMPTY.'
          : 'PRESS PLAY TO START.',
      );
    };

    // Held until a press: the bar reads as paused and says the sound is waiting; the room keeper starts it in step then.
    const heldForSound = (refusal?: unknown) => {
      if ((refusal instanceof Error && refusal.name === 'AbortError') || reloadingPlainly(audio)) return;
      intendsToPlay.current = false;
      setPlaying(false);
      setSoundStartHeld(true);
    };

    audio.play().catch((refusal: unknown) => {
      // A page nobody has pressed since it loaded may not start sound (a play another of your devices sent). Muted is tried
      // first (sound-gate.ts); Chrome refuses a song even muted, so there it waits for the press. A song handed over to start
      // by itself keeps its own way (the first touch starts it).
      if (refusal instanceof Error && refusal.name === 'NotAllowedError' && !autoplayWanted.current && !everPressed()) {
        soundRefused();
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
  const playUpNext = useCallback((): 'song' | 'other' | 'none' => {
    let first: AudioTrack | undefined;
    const own = ownRef.current;
    if (own !== null) {
      // Your room's queue: a video's turn is the room's to start, and the bar goes quiet for it.
      const taken = own.takeNext();
      if (taken === null) return 'none';
      if (taken === 'other') return 'other';
      first = taken.track;
    } else {
      const [head, ...rest] = upNextRef.current;
      if (head === undefined) return 'none';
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
    } else if (found === index && chosen) {
      // The song queued is the one already on: nothing about the track changes, so no effect would
      // start it again. It starts over from the top here instead of going quiet at its end - unless it
      // is barred, when the sounding effect holds it and asks (the allowance is spent by now).
      const audio = audioRef.current;
      if (audio !== null) {
        audio.currentTime = 0;
        if (barrGate(first.src, barredSrcs(), null, isFollowing()) === 'play') void audio.play().catch(() => setPlaying(false));
      }
    } else {
      setIndex(found);
    }

    return 'song';
  }, [chosen, index, queue]);

  /** NEXT's place and back's, from the one that is on: the list's own where one is kept to, else the shelf's. */
  const beside = useCallback(
    (way: 1 | -1) => {
      const shelf = queue.map((one) => one.src);
      const held = listHolds.current ? pressedList.current : null;
      return (current: number) => besideOnShelf(shelf, current, held, way);
    },
    [queue],
  );

  const enqueue = useCallback((wanted: AudioTrack, where: 'end' | 'next') => {
    noteBarRanOut(null);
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
    const nextList = enqueueTrack(upNextRef.current, wanted, where);

    upNextRef.current = nextList;
    setUpNext(nextList);
  }, []);

  const replaceUpNext = useCallback((tracks: AudioTrack[]) => {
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
  useEffect(() => {
    const audio = audioRef.current;
    if (audio === null) return;

    const onEnded = () => {
      // A profile song that started by itself and is still untouched stops at its end: it never walks the bar on into the
      // viewer's queue (SPEC-profile-pages.md part 3). It stays marked, so leaving the profile still gives the bar back.
      if (stopsAtEnd(queue[index]?.src ?? null, autoplayedRef.current)) {
        setPlaying(false);
        return;
      }

      // In a room the room moves on (WatchRoom listens to this element's `ended` itself).
      if (roomRef.current !== null && !isProjectSong(queue[index]?.src)) {
        // Your own room's screen is drawn even folded away, where nobody sees its UP NEXT: the end is noted, so the bar
        // can show the cards instead (BarUpNext.tsx).
        if (roomRef.current.roomId === ownRef.current?.roomId && queue[index] !== undefined) noteBarRanOut(queue[index].src);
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
      if (isFollowing()) {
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
        const end = barEnd({ shelf: queue.map((one) => one.src), at: index, list: pressedList.current, radio: radioState().on });
        if (end.do === 'stop') {
          setPlaying(false);
          if (queue[index] !== undefined) noteBarRanOut(queue[index].src);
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
  useEffect(() => {
    if (playing) noteBarRanOut(null);
  }, [playing]);
  useEffect(() => {
    noteBarRanOut(null);
  }, [track?.src]);

  useEffect(() => {
    if (audioRef.current !== null) audioRef.current.volume = volume;
    // Nothing chosen yet: the last visit's track is kept for the next one (PLAY on the empty bar starts it).
    // A profile song that started by itself and is untouched is never kept as the viewer's own (`keptSrc`).
    persistSettings({ volume, loop, src: keptSrc(track?.src ?? null, autoplayedSrc, storedSrc.current), playByDefault, promptDismissed });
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
  useEffect(() => {
    // Not for a profile song that started by itself and is untouched (`remembersPlay`, SPEC-profile-pages.md part 3).
    if (track === undefined || !playing || !remembersPlay(track.src, autoplayedSrc)) return;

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
      if (audio === null) return;

      rememberPlay({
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

    const timer = window.setInterval(write, LOOP_SAMPLE_MS);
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
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || track === undefined) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.credit.length === 0 ? 'DEBASER.SITE' : track.credit,
      album: track.kind,
    });

    navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';

    // A headset's buttons are the reader's hands as much as the bar's are, so they end a follow too, and make a profile song
    // that started by itself theirs (`touchAutoplayed`).
    const mine = (action: () => void) => () => {
      stopFollowing('');
      touchAutoplayed();
      action();
    };

    navigator.mediaSession.setActionHandler('play', mine(() => setPlaying(true)));
    navigator.mediaSession.setActionHandler('pause', mine(() => setPlaying(false)));
    navigator.mediaSession.setActionHandler(
      'nexttrack',
      mine(() => {
        const took = playUpNext();
        if (took === 'none') setIndex(beside(1));
        else if (took === 'other') setPlaying(false);
      }),
    );
    navigator.mediaSession.setActionHandler(
      'previoustrack',
      mine(() => setIndex(beside(-1))),
    );
    // `roomChannel`: these keys are taken back when the room's song lets go of them (its own effect, further down).
  }, [beside, playUpNext, playing, track, touchAutoplayed, roomChannel]);


  const bindRoom = useCallback((binding: RoomBinding | null) => {
    // A room's loop is that room's: another room, or none, starts with it off.
    if ((binding?.roomId ?? null) !== (roomRef.current?.roomId ?? null)) setRoomLoop(false);
    roomRef.current = binding;
    setRoomBinding(binding);
  }, []);

  const bindOwnRoom = useCallback((binding: OwnRoomBinding | null) => {
    ownRef.current = binding;
    setOwnBinding(binding);
  }, []);

  // Your own room is told what the bar is on, after the fact: playing never waits for it. Not inside a live room
  // (that room has the bar), and never for a song that was handed over (a profile's own song starting by itself is
  // nobody's press, and does not touch your queue).
  useEffect(() => {
    // Nor a profile song that started by itself, until it is touched (`tellsOwnRoom`, SPEC-profile-pages.md part 3).
    const tell = tellsOwnRoom({ playing, held, src: track?.src ?? null, inLiveRoom: roomRef.current !== null, handedSrc: handedOver.current ? handedSrc.current : null, autoplayedSrc });
    if (!tell || track === undefined) return;
    ownRef.current?.onPlaying(track);
  }, [playing, held, track, ownBinding, roomBinding, autoplayedSrc]);

  /**
   * A follower in somebody's room took the controls: they leave the room, and the press then does what it
   * does outside one. True when the reader is the room's host, whose presses are the room's own.
   */
  const hostingRoom = useCallback((): boolean => {
    const bound = roomRef.current;
    if (bound === null) return false;
    if (bound.hosting) return true;
    roomRef.current = null;
    setRoomBinding(null);
    bound.onLeave();
    return false;
  }, []);

  const toggle = useCallback(() => {
    // The press that has just brought this page its sound, and with it the song, is only that: it does not pause it again.
    if (intendsToPlay.current && soundStartHeld && soundJustCame()) return;
    setError(null);
    stopFollowing('');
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
  const stop = useCallback(() => {
    stopFollowing('');
    hostingRoom();
    const audio = audioRef.current;
    if (audio !== null) audio.currentTime = 0;

    setPlaying(false);
  }, [hostingRoom]);

  const next = useCallback(() => {
    setError(null);
    // The host's NEXT is the room's skip: the room puts on what it plays next.
    if (hostingRoom() && !isProjectSong(queue[index]?.src)) {
      roomRef.current?.onNext();
      return;
    }
    pendingStart.current = null;
    stopFollowing('');
    setAllowedSrc(null);
    const took = playUpNext();
    // From the empty bar, NEXT lands on where the shelf stands rather than the one after it.
    if (took === 'none') setIndex(chosen ? beside(1) : index);
    else if (took === 'other') setPlaying(false);
  }, [beside, chosen, hostingRoom, index, playUpNext, queue]);

  const previous = useCallback(() => {
    setError(null);
    // The host's back arrow is the room's (ROOMSYNC): what played before starts again.
    if (hostingRoom() && !isProjectSong(queue[index]?.src)) {
      roomRef.current?.onPrevious();
      return;
    }
    pendingStart.current = null;
    stopFollowing('');
    setAllowedSrc(null);
    setIndex(chosen ? beside(-1) : index);
  }, [beside, chosen, hostingRoom, index, queue]);

  const playAt = useCallback(
    (target: number) => {
      setError(null);
    pendingStart.current = null;
      stopFollowing('');
      hostingRoom();
      setAllowedSrc(null);
      // The host picking a song off the shelf plays it in the room. A project's song stays on the host's own bar.
      if (hostingRoom()) {
        const picked = queue[Math.min(Math.max(target, 0), Math.max(queue.length - 1, 0))];
        if (!isProjectSong(picked?.src)) {
          if (picked !== undefined) roomRef.current?.onPlay([picked]);
          return;
        }
      }
      pressedList.current = [];
      setIndex(Math.min(Math.max(target, 0), Math.max(queue.length - 1, 0)));
      setPlaying(true);
    },
    [hostingRoom, queue],
  );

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
  const startTracks = useCallback(
    (wanted: AudioTrack, rest: AudioTrack[], origin?: PlayOrigin, start?: PlayStart, before?: AudioTrack[]) => {
      if (start?.follow !== true) stopFollowing('');
      const above = before ?? [];
      pressedList.current = rest.length === 0 && before === undefined ? [] : [...above, wanted, ...rest].map((one) => one.src);
      listHolds.current = before !== undefined;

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
        if (start.rate !== undefined) audio.playbackRate = start.rate;
      } else {
        pendingStart.current = start === undefined ? null : { ...start, src: wanted.src };
      }

      // The GIF rule: a file short enough to behave like an animation keeps playing instead of
      // handing the player on. It is the track's own repeat, not the shelf's switch, because the
      // shelf's switch is persisted - and a file repeating itself says nothing about the next one.
      // A file with no filed running time (a profile's song, a row nobody measured) answers `null`
      // here, which leaves the shelf's switch to decide as it always did.
      setOwnLoop(ownRepeatFor(wanted));

      const missing: AudioTrack[] = [];
      for (const entry of [...above, wanted, ...rest]) {
        if (!queue.some((held) => held.src === entry.src) && !missing.some((held) => held.src === entry.src)) missing.push(entry);
      }
      const nextQueue = missing.length === 0 ? queue : [...queue, ...missing];
      if (missing.length > 0) setQueue(nextQueue);
      setIndex(nextQueue.findIndex((entry) => entry.src === wanted.src));

      setError(null);
      setPlaying(true);
    },
    [queue],
  );

  // An off-queue play while hosting a room: it goes into the room's queue as playing (the room then cues it).
  const play = useCallback(
    (wanted: AudioTrack, origin?: PlayOrigin, start?: PlayStart) => {
      if (start?.follow !== true && hostingRoom() && !isProjectSong(wanted.src)) {
        roomRef.current?.onPlay([wanted]);
        return;
      }
      startTracks(wanted, [], origin, start);
    },
    [hostingRoom, startTracks],
  );

  const playList = useCallback(
    (tracks: AudioTrack[], origin?: PlayOrigin, before?: AudioTrack[]) => {
      const [first, ...rest] = tracks;
      if (first === undefined) return;
      if (hostingRoom() && !isProjectSong(first.src)) {
        roomRef.current?.onPlay(tracks);
        return;
      }
      startTracks(first, rest, origin, undefined, before);
    },
    [hostingRoom, startTracks],
  );

  /* --- the room's own channel (SPEC-player-bars.md, step 2b) ----------------------------------------------------------
   * A second element, for the song a room has on while you are in it, from 1000 px up: your own song goes on beside it.
   * It has no bar of its own here: the room's sync drives it (WatchRoom.tsx), and its volume and mute are the room's. */
  const wide = useTwoBarsHere();
  const roomAudioRef = useRef<HTMLAudioElement | null>(null);
  const roomChannelRef = useRef<{ track: AudioTrack } | null>(null);
  /** Where the next song on the channel starts, spent when it loads. */
  const roomStart = useRef<{ src: string; at: number | undefined; play: boolean } | null>(null);
  const [roomPlaying, setRoomPlaying] = useState(false);
  /** The bar's own player still holds a song a room cued on it (narrow, then widened): the next cue stops it. */
  const roomOnBar = useRef(false);
  useEffect(() => {
    roomOnBar.current = roomBinding !== null && roomCued !== null && track?.src === roomCued;
  }, [roomBinding, roomCued, track]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    roomAudioRef.current = audio;
    const sync = () => setRoomPlaying(!audio.paused && !audio.ended);
    const types = ['play', 'pause', 'ended', 'emptied'];
    for (const type of types) audio.addEventListener(type, sync);
    return () => {
      for (const type of types) audio.removeEventListener(type, sync);
      audio.pause();
      audio.src = '';
      roomAudioRef.current = null;
    };
  }, []);

  const roomSrc = roomChannel?.track.src ?? null;
  // The channel's file, loaded and started the way the bar's own is: kept copy first, the sound graph's ears asked for, a start
  // the room named spent on load, a refusal of sound held until a press (sound-gate.ts) with the muted start tried first.
  useEffect(() => {
    const audio = roomAudioRef.current;
    if (audio === null) return;
    if (roomSrc === null) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      return;
    }
    const kept = keptAddress({ url: roomSrc, thingId: thingOfAddress(roomSrc) }, 'audio');
    const address = kept?.address ?? roomSrc;
    if (kept !== null) playedFromKeep(kept.key);
    const start = roomStart.current !== null && roomStart.current.src === roomSrc ? roomStart.current : null;
    roomStart.current = null;
    const wantsPlay = start === null || start.play;
    const onMetadata = () => {
      if (start === null || start.at === undefined || !Number.isFinite(start.at)) return;
      const end = Number.isFinite(audio.duration) ? Math.max(0, audio.duration - 0.5) : start.at;
      audio.currentTime = Math.max(0, Math.min(start.at, end));
    };
    audio.addEventListener('loadedmetadata', onMetadata);
    let release: (() => void) | null = null;
    const waitForPress = () => {
      if (release !== null) return;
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
      if (!wantsPlay) return;
      void audio.play().catch((refusal: unknown) => {
        if (refusal instanceof Error && refusal.name === 'AbortError') return;
        if (refusal instanceof Error && refusal.name === 'NotAllowedError' && !everPressed()) {
          soundRefused();
          if (!audio.muted) {
            audio.muted = true;
            void audio.play().catch(waitForPress);
            return;
          }
        }
        waitForPress();
      });
    };
    prepareForAnalysis(audio, address, begin);
    audio.src = address;
    audio.load();
    begin();
    return () => {
      audio.removeEventListener('loadedmetadata', onMetadata);
      release?.();
    };
  }, [roomSrc]);

  // The listen log and FOR YOU's history count what the channel plays, as the bar's own counter does for the bar.
  useEffect(() => {
    const audio = roomAudioRef.current;
    if (audio === null) return;
    const repository = getMusicRepository();
    const counter = createListenCounter((src) => {
      if (listenerId === null) return;
      void repository.logListen(listenerId, src);
      const heard = roomChannelRef.current?.track;
      if (heard !== undefined && heard.src === src) noteHistory({ kind: 'song', ref: src, title: heard.title, maker: heard.credit, words: heard.kind ? [heard.kind] : [], action: 'played' });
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
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || roomChannel === null || playing) return;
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

  const releaseRoomSong = useCallback(() => {
    roomChannelRef.current = null;
    setRoomChannel(null);
  }, []);
  // Leaving the room, or the room ending, mid-song: the channel falls silent with it.
  useEffect(() => {
    if (roomBinding === null && roomChannelRef.current !== null) releaseRoomSong();
  }, [roomBinding, releaseRoomSong]);
  // A window narrowed under 1000 px with the room's song on its channel: one thing sounds at a time, so the song moves to the
  // bar from the same second (replacing what your own player had, as opening a room does there).
  useEffect(() => {
    const song = roomChannelRef.current?.track;
    if (wide || song === undefined) return;
    const audio = roomAudioRef.current;
    const at = audio !== null && Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    const wasPlaying = audio !== null && !audio.paused;
    releaseRoomSong();
    autoplayWanted.current = false;
    setRoomCued(song.src);
    startTracks(song, [], undefined, { at, follow: true });
    if (!wasPlaying) setPlaying(false);
  }, [wide, roomChannel, releaseRoomSong, startTracks]);

  const cue = useCallback(
    (wanted: AudioTrack, start?: PlayStart, play = true, onBar = false) => {
      // A song another device or a host put on is not a hand-over still waiting for its first touch.
      autoplayWanted.current = false;
      if (!onBar && roomRef.current !== null && twoBarsHere()) {
        // The room's own channel: your own song is not touched (a room song left on your player by a narrower moment is stopped).
        if (roomOnBar.current) setPlaying(false);
        const audio = roomAudioRef.current;
        if (audio !== null && roomChannelRef.current?.track.src === wanted.src) {
          if (start?.at !== undefined && Number.isFinite(start.at)) audio.currentTime = Math.max(0, start.at);
          if (play) void audio.play().catch(() => undefined);
          else audio.pause();
          return;
        }
        roomStart.current = { src: wanted.src, at: start?.at, play };
        roomChannelRef.current = { track: wanted };
        setRoomChannel({ track: wanted });
        return;
      }
      if (roomChannelRef.current !== null) releaseRoomSong();
      setRoomCued(wanted.src);
      startTracks(wanted, [], undefined, { ...start, follow: true });
      if (!play) setPlaying(false);
    },
    [startTracks, releaseRoomSong],
  );

  const audioElement = useCallback(() => audioRef.current, []);
  const roomAudioElement = useCallback(() => (roomChannelRef.current !== null ? roomAudioRef.current : audioRef.current), []);

  const playAnyway = useCallback(() => {
    if (track !== undefined) setAllowedSrc(track.src);
  }, [track]);

  const skipBarred = useCallback(() => {
    setAllowedSrc(null);
    pendingStart.current = null;
    const took = playUpNext();
    if (took === 'other') setPlaying(false);
    if (took !== 'none') return;

    const target = listHolds.current ? beside(1)(index) : skipIndex(index, queue.length);
    if (target === null || target === index) {
      setPlaying(false);
      return;
    }

    setIndex(target);
  }, [beside, index, playUpNext, queue.length]);

  const setVolume = useCallback((value: number) => setVolumeState(clampVolume(value)), []);
  // Muted from DEVICES or let go: the element is told at once, as the track's own effect tells it on every load.
  useEffect(() => {
    silencedNow.current = silenced;
    const audio = audioRef.current;
    if (audio !== null) audio.muted = gate === 'mute' || silenced || soundHeld;
  }, [silenced, gate, soundHeld]);

  /**
   * The shelf's repeat switch, and an explicit statement about the *shelf*.
   *
   * It clears any handed-over track's own repeat first (`ownLoop`), because a press on the loop key is
   * the reader saying what they want to hear - and if a profile's song had claimed the repeat, a press
   * that appeared to do nothing would be worse than one that overrules it. After this the shelf's
   * switch governs, which is what its own key promises.
   */
  const setLoop = useCallback((value: boolean) => {
    // Hosting a room, the bar's loop key loops what is on in the room (`roomLoop`), and the shelf's saved switch is left be.
    if (roomRef.current?.hosting === true) {
      setRoomLoop(value);
      return;
    }
    setOwnLoop(null);
    setLoopState(value);
  }, []);
  const setPlayByDefault = useCallback((value: boolean) => setPlayByDefaultState(value), []);
  const dismissPrompt = useCallback(() => setPromptDismissedState(true), []);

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
  const assign = useCallback(
    (wanted: AudioTrack, options?: { loop?: boolean; autoplay?: boolean; origin?: PlayOrigin }) => {
      // A hand-over is automatic - a profile's song arriving because a page was opened - so it does not
      // get to break a follow (or a room) the reader chose. Nobody pressed anything.
      if (isFollowing() || roomRef.current !== null) return;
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
      if (options?.loop !== undefined) setOwnLoop(options.loop);

      const found = queue.findIndex((entry) => entry.src === wanted.src);

      if (found === -1) {
        const nextQueue = [...queue, wanted];
        setQueue(nextQueue);
        setIndex(nextQueue.length - 1);
      } else {
        setIndex(found);
      }

      if (options?.autoplay === true) {
        autoplayWanted.current = true;
        setPlaying(true);
      }
    },
    [queue],
  );

  /* --- a profile's song starting by itself (SPEC-profile-pages.md part 3; `../lib/profile/autoplay.ts`) ------------------ */

  /** The mark counts only while its song is the one on the bar: a room, a follow or another device moving the bar on ends it. */
  const markedNow = autoplayedSrc !== null && autoplayedSrc === track?.src ? autoplayedSrc : null;

  const playProfileSong = useCallback(
    (wanted: AudioTrack, origin: PlayOrigin) => {
      // Nobody pressed anything: it never breaks a follow or a room the viewer chose.
      if (isFollowing() || roomRef.current !== null) return;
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
      if (!queue.some((entry) => entry.src === wanted.src) && !before.added.includes(wanted.src)) before.added.push(wanted.src);
      markAutoplayed(wanted.src);
      startTracks(wanted, [], origin);
    },
    [chosen, heardFrom, index, markAutoplayed, ownLoop, queue, startTracks, track],
  );

  const stopAutoplayed = useCallback(
    (src?: string) => {
      const marked = autoplayedRef.current;
      if (marked === null || (src !== undefined && src !== marked)) return;
      const before = beforeAutoplay.current;
      markAutoplayed(null);
      // Only the song itself: anything else on the bar by now is not this one's to stop.
      if (track?.src !== marked) return;
      setPlaying(false);
      if (before === null) return;
      const kept = before.added.length === 0 ? queue : queue.filter((entry) => !before.added.includes(entry.src));
      if (kept.length !== queue.length) setQueue(kept);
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
    },
    [markAutoplayed, queue, track],
  );

  const steer = useCallback((wanted: boolean) => setPlaying(wanted), []);

  const seek = useCallback((seconds: number, options?: { follow?: boolean }) => {
    if (options?.follow !== true) {
      stopFollowing('');
      hostingRoom();
    }

    const audio = audioRef.current;
    if (audio === null || !Number.isFinite(seconds)) return;

    audio.currentTime = seconds;
    setElapsed(seconds);
  }, [hostingRoom]);

  /**
   * The Android app (docs/android/HOOKUP.md section 3): it is told what plays, for its lock screen and headset keys,
   * and those keys come back here as the bar's own presses. On a browser both calls do nothing (the bridge is absent);
   * the bridge paces what it sends, so a second-by-second clock costs nothing. `inApp` turns true when the app has
   * answered, so what was already loaded is told then.
   */
  const inApp = useSyncExternalStore(onShellChange, isInShell, () => false);
  useEffect(() => {
    if (track === undefined) {
      tellPlaying(null);
      return;
    }
    tellPlaying({
      title: track.title,
      by: track.credit.length === 0 ? 'DEBASER.SITE' : track.credit,
      seconds: elapsed,
      length: Number.isFinite(duration) && duration > 0 ? duration : null,
      playing,
      can: ['next', 'previous', 'seek'],
    });
  }, [duration, elapsed, inApp, playing, track]);

  useEffect(
    () =>
      onShellKey((key) => {
        // The phone app's keys are the viewer's hands too: a profile song that started by itself is theirs now.
        touchAutoplayed();
        if (key.do === 'play' || key.do === 'pause') {
          stopFollowing('');
          hostingRoom();
          setPlaying(key.do === 'play');
        } else if (key.do === 'next') next();
        else if (key.do === 'previous') previous();
        else if (key.do === 'seek' && key.seconds !== undefined) seek(key.seconds);
      }),
    [hostingRoom, next, previous, seek, touchAutoplayed],
  );

  /**
   * How fast to play.
   *
   * Clamped rather than trusted, and clamped *to the element's own range*: the browser throws when a rate
   * falls outside what it will accept, and a catch-up rate computed from a queue that is hours stale would
   * be exactly that. `broadcast.ts` caps its own arithmetic at `MAX_CATCH_UP_RATE`, so this is the second
   * of two guards - the one that stops a slip in that arithmetic from reaching the audio element.
   */
  const setPlaybackRate = useCallback((rate: number) => {
    const audio = audioRef.current;
    const safe = Number.isFinite(rate) ? Math.min(4, Math.max(0.25, rate)) : 1;

    if (audio !== null) audio.playbackRate = safe;

    setPlaybackRateState(safe);
  }, []);

  const refresh = useCallback(() => setAttempt((current) => current + 1), []);

  const value = useMemo<MusicPlayerValue>(
    () => ({
      // Every key of the bar, its volume, a jump and any song pressed is the viewer touching it: a profile song that started by
      // itself is theirs from then on (SPEC-profile-pages.md part 3, `touchAutoplayed`). A room's or a follow's own moves are not.
      // Written out one by one: a helper handed these functions during render is refused by react-hooks/refs.
      toggle: (...args: Parameters<typeof toggle>) => {
        touchAutoplayed();
        toggle(...args);
      },
      stop: (...args: Parameters<typeof stop>) => {
        touchAutoplayed();
        stop(...args);
      },
      next: (...args: Parameters<typeof next>) => {
        touchAutoplayed();
        next(...args);
      },
      previous: (...args: Parameters<typeof previous>) => {
        touchAutoplayed();
        previous(...args);
      },
      play: (...args: Parameters<typeof play>) => {
        touchAutoplayed();
        play(...args);
      },
      playList: (...args: Parameters<typeof playList>) => {
        touchAutoplayed();
        playList(...args);
      },
      playAt: (...args: Parameters<typeof playAt>) => {
        touchAutoplayed();
        playAt(...args);
      },
      setVolume: (...args: Parameters<typeof setVolume>) => {
        touchAutoplayed();
        setVolume(...args);
      },
      setLoop: (...args: Parameters<typeof setLoop>) => {
        touchAutoplayed();
        setLoop(...args);
      },
      playAnyway: (...args: Parameters<typeof playAnyway>) => {
        touchAutoplayed();
        playAnyway(...args);
      },
      skipBarred: (...args: Parameters<typeof skipBarred>) => {
        touchAutoplayed();
        skipBarred(...args);
      },
      seek: (seconds: number, options?: { follow?: boolean }) => {
        if (options?.follow !== true) touchAutoplayed();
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
      barrMuted:playing && gate === 'mute',
      bindRoom,
      room: roomBinding,
      roomSong: roomBinding !== null && roomCued !== null && track?.src === roomCued,
      cue,
      audioElement,
      roomAudioElement,
      roomChannelSrc: roomSrc,
      releaseRoomSong,
      bindOwnRoom,
    }),
    [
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
    ],
  );

  return <MusicPlayerContext.Provider value={value}>{children}</MusicPlayerContext.Provider>;
}

/** The player, for the bar and for anything that hands it a song. */
export function useMusicPlayer(): MusicPlayerValue {
  const value = useContext(MusicPlayerContext);
  if (value === null) throw new Error('useMusicPlayer must be used inside <MusicPlayerProvider>.');

  return value;
}
