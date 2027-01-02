'use client';

import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { AudioTrack } from '../lib/audio/tracks';
import { lookClass } from '../lib/cytube/looks';
import { useOpenRoomLook } from '../lib/cytube/room-look';
import { followState, subscribeToFollow, type FollowState } from '../lib/audio/follow';
import { isAppleSound } from '../lib/audio/apple-song';
import { isBarOnlySong } from '../lib/audio/project-song';
import {
  musicAddressSpentByClose,
  musicScreenForHref,
  musicWindowState,
  toggleMusic,
} from '../lib/audio/music-window';
import {
  openQueues,
  queueWindowServerState,
  queueWindowState,
  queuesAddressSpentByClose,
  subscribeToQueueWindow,
  toggleQueues,
} from '../lib/audio/queue-window';
import { closeFloating, floatingState, orderFloating, subscribeToFloating, takesOrders, type FloatingEntry } from '../lib/ui/floating-player';
import { ownRoomState, subscribeToOwnRoom } from '../lib/watch/own-room-client';
import { queuedWords } from '../lib/watch/queue-says';
import { upcoming } from '../lib/watch/rules';
import { useWatchRoom } from '../lib/watch/use-watch-room';
import { SIDE_MUSIC, SIDE_QUEUES } from './SiteNav';
import { ACCENT_COLOUR, PLATE, PLATE_HARDWARE, PLATE_PRESSED, PLATE_TAP } from '../lib/ui/controls';
import AppleBox from './AppleBox';
import SongName from './SongName';
import { useCompactViewport } from '../lib/ui/use-compact-viewport';
import { useEdgeReserve } from '../lib/ui/use-edge-reserve';
import { noteSettingChanged, subscribeToAccountSettings } from '../lib/settings/settings-bus';
import { setStreamBarTarget, showMusicOnBar, showsStream, showStreamOnBar, streamBarState, subscribeToStreamBar } from '../lib/watch/stream-bar';
import { subscribeToWatchWindow, watchWindowServerState, watchWindowState } from '../lib/watch/watch-window';
import ArtMark from './ArtMark';
import { dockPlayerAnchor, dockPlayerAnchorServerVersion, dockPlayerAnchorVersion, subscribeToDockPlayerAnchor } from '../lib/ui/dock-live';
import GoLiveKey from './GoLiveKey';
import { useMusicPlayer } from './MusicPlayerProvider';
import AboveAnchor from './AboveAnchor';
import BarUpNext from './BarUpNext';
import MarqueeText from './MarqueeText';
import { useMusicLibrary } from './MusicLibraryProvider';
import { SongMenuKey, SongMenuPanel } from './SongMenu';
import { keepableSong } from '../lib/audio/up-next';
import TrackDetails, { UploaderPicture } from './TrackDetails';
import { BarDisplay, BarHalf, BarKeys, HALF_KEY } from './BarHalf';
import { SpeakerKey } from './StreamBarKeys';
import { formatClock } from '../lib/audio/format';
import { lengthSeconds, queueContext, trackContext } from '../lib/audio/track-context';
import MusicOptionsPrompt from './MusicOptionsPrompt';
import PopoutWindow from './PopoutWindow';
import SoundGraph, { TabListenKey } from './SoundGraph';
import PlayerTv from './PlayerTv';
import BarsFoot, { barGripKey, toggleBarFloat } from './BarsFoot';
import { useBarRoving } from '../lib/ui/bar-roving';
import BarCarry from './BarCarry';
import PlayerBox from './PlayerBox';
import { openPersonalScreen } from '../lib/ui/personal-screen';
import { useFloatModes } from '../lib/ui/bar-float';
import { cardIsCarried, subscribeBarDrop } from '../lib/ui/bar-drop';
import { swapBars, useTwoBarsHere } from '../lib/ui/bar-layout';
import { explain } from '../lib/ui/explain';
import { noticePress, soundWaiting, subscribeSoundGate } from '../lib/watch/sound-gate';

/**
 * The station: the site's player, pinned to the bottom of every page.
 *
 * It is the face of `MusicPlayerProvider`, which owns the audio element up in
 * `app/layout.tsx` - so the bar can be drawn, hidden and re-drawn by any page without
 * the music ever noticing. Nothing here starts playing by itself: browsers require a
 * gesture, so the bar opens on a loaded track with `[ ▶ ]` waiting to be pressed (the
 * account page asks for one exception, and the provider arms it - see
 * ./MusicPlayerProvider.tsx).
 *
 * Two shapes, because a wide bar and a phone are not the same instrument:
 *
 * - A wide window gets the bar: the name and its fold, the LED display (track, running time,
 *   who uploaded it), the transport, the volume slider and the options.
 * - A phone gets a small card in the corner shaped the way a phone's player is shaped -
 *   what is playing at the top, a bar you can drag to seek, one big play button with the
 *   two skips beside it, repeat and volume under it, and the music and queue keys - in the
 *   same retro chrome, because the shape is the part that has to be a phone player and the
 *   colour is the part that has to be this site. It is folded away to a `♪` button until it
 *   is asked for: a card sitting over the page it is playing to is not what a phone wants first.
 *
 * **`[ ♪ MUSIC ]`, and what it replaced.** The bar used to carry `[ SHELF (n) ]`, which opened
 * `ShelfWindow` - the queue, in the order it would play. That was the only door to the queue, so
 * removing it had to be a replacement rather than a deletion, and the question was what a *player*
 * should offer. A player is the one place a reader is certain to be thinking about music, and the two
 * things worth reaching from there are the two screens the music window already has: the reader's own
 * (what they liked, the lists they made) and the archive. The key opens the same window the side
 * panel's key does, on the same screen, through the same `toggleMusic` - so the panel and the player
 * are one behaviour written once, not two that will disagree.
 *
 * Only the phone card carries `[ ♪ MUSIC ]` and `[ ⟳ QUEUES ]` now (SPEC-efficiency.md): on a wide
 * screen the side panel's shelf is the one launcher for both, and the wide bar is the tightest strip on
 * the site, so it gave them up for room.
 *
 * The queue is not lost. The archive screen is a file browser whose every row has `[ ▶ PLAY ]`, which
 * hands that file to this player - so playing a specific track, which is what the shelf window was
 * mostly for, is reachable. What has genuinely gone is the *list of the queue itself*, and that is a
 * real subtraction rather than a tidy-up: it is noted here rather than hidden, because a reader who
 * wants to see what is coming next has no screen for it now.
 */

/** The card's buttons: thumb-sized, because a phone is what is pressing them. */
/** Where the bar remembers whether it is folded down. */
const BAR_KEY = 'debaser.audio.bar.v1';

/** What that setting can say: open, folded, or nothing said yet. */
type BarSetting = 'open' | 'closed';

/**
 * What the listener last said about the bar, read the way the side panel reads its own
 * setting: a tiny external store rather than state in an effect, so React never renders a
 * component twice to find that out (see ./DesktopSidebar.tsx, which does the same).
 *
 * Nothing said yet is kept as `null` rather than guessed at here, because the answer
 * differs by window: a wide one starts with the bar showing, a phone starts with it folded
 * away. Whoever draws the bar knows which it is; this only remembers what was chosen.
 */
const listeners = new Set<() => void>();

function readStoredSetting(): BarSetting | null {
  try {
    const stored = window.localStorage.getItem(BAR_KEY);
    return stored === 'open' || stored === 'closed' ? stored : null;
  } catch {
    // No storage (private mode, blocked cookies): the window's own default stands.
    return null;
  }
}

let barSetting: BarSetting | null = typeof window === 'undefined' ? null : readStoredSetting();

// Signed in, the account's bar setting is written into storage on sign-in (SPEC-forum-v3.md, F2A): read it again then.
if (typeof window !== 'undefined') {
  subscribeToAccountSettings(() => {
    barSetting = readStoredSetting();
    for (const listener of listeners) listener();
  });
}

function subscribeBar(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function getBarSnapshot(): BarSetting | null {
  return barSetting;
}

/** The server render is the wide-window answer, which is also what hydration matches. */
function getBarServerSnapshot(): BarSetting {
  return 'open';
}

/** Opens or folds the music bar; THE DOCK's PLAYER button presses it (SPEC-dock.md). Account-synced as `playerBar`. */
export function setBarOpen(next: boolean): void {
  barSetting = next ? 'open' : 'closed';

  try {
    window.localStorage.setItem(BAR_KEY, barSetting);
  } catch {
    // Storage blocked: the bar still folds for this visit.
  }
  noteSettingChanged('playerBar');

  for (const listener of listeners) listener();
}

/**
 * Whether the player is folded away to THE DOCK's PLAYER button: the dock stands on the bottom edge then, and just above the bar
 * otherwise (dock/Dock.tsx). The same answer the player draws itself from.
 */
export function usePlayerFolded(): boolean {
  const compact = useCompactViewport();
  const setting = useSyncExternalStore(subscribeBar, getBarSnapshot, getBarServerSnapshot);
  return setting === null ? compact : setting === 'closed';
}

/**
 * What THE DOCK's PLAYER button shows (SPEC-dock.md, step 1; it was this player's folded tile): folded or open, and while a room
 * is open whether the bar shows the stream (the button then reads STREAM with the TV and wiggles, as the tile did).
 */
export function usePlayerDock(): { folded: boolean; inRoom: boolean; streamOn: boolean } {
  const twoBars = useTwoBarsHere();
  const folded = usePlayerFolded();
  const watch = useSyncExternalStore(subscribeToWatchWindow, watchWindowState, watchWindowServerState);
  const streamBar = useSyncExternalStore(subscribeToStreamBar, streamBarState, streamBarState);
  const roomId = watch.open && watch.focus?.kind === 'room' ? watch.focus.roomId : null;
  // Where two bars stand (the width test in lib/ui/bar-layout.ts) PLAYER stays the player: the room's TV is on the ROOM bar. Narrower, the one
  // bar is the switch's, and PLAYER turns to STREAM while it shows the stream.
  return { folded, inRoom: roomId !== null, streamOn: roomId !== null && !twoBars && showsStream(streamBar, roomId) };
}

export default function MusicPlayer() {
  const player = useMusicPlayer();
  const compact = useCompactViewport();
  const twoBars = useTwoBarsHere();
  const floats = useFloatModes();
  const carried = useSyncExternalStore(subscribeBarDrop, cardIsCarried, () => false);
  // A video on the personal bar (step 5) brings the bar up, a room open and no song or not.
  const personalVideoOn = usePersonalVideo() !== null;
  const setting = useSyncExternalStore(subscribeBar, getBarSnapshot, getBarServerSnapshot);
  const [shelfOpen, setShelfOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  // What the listener chose, or - if they have never touched it - what this window wants:
  // showing in a wide one, folded away on a phone.
  const open = setting === null ? !compact : setting === 'open';
  // Folded, THE DOCK reserves `--music-top` (its top, for the folded stream's box above it); the bar and the card say their own.

  // While a room is open the bar is the stream's, until its TV key turns it back to the music (./WatchRoom.tsx
  // draws the stream's part into it; lib/watch/stream-bar.ts).
  const watch = useSyncExternalStore(subscribeToWatchWindow, watchWindowState, watchWindowServerState);
  const streamBar = useSyncExternalStore(subscribeToStreamBar, streamBarState, streamBarState);
  // Your own room too, private or live, a visitor's included (SPEC-rooms-perpetual.md: "the music bar is the room's bar";
  // Luke, 2026-11-16, "Yes, bring it back"): its window open or folded, the bar is the room's, as in anybody's room.
  const roomId = watch.open && watch.focus?.kind === 'room' ? watch.focus.roomId : null;
  const streamOn = roomId !== null && showsStream(streamBar, roomId);
  // Folded, BARR's question stands over the dock's PLAYER; drawn afresh whenever that button is (re)placed (dock-live.ts).
  const dockAnchor = useSyncExternalStore(subscribeToDockPlayerAnchor, dockPlayerAnchorVersion, dockPlayerAnchorServerVersion);

  /**
   * The music key on the phone card.
   *
   * It is the side panel's press, to the letter: the same window, the screen `SIDE_MUSIC.href` names
   * (the reader's own), and the same spending of the address afterwards. Written as a second copy of
   * that logic rather than shared with `DesktopSidebar` because the two live in different trees - the
   * card is drawn on the phone, the panel only from `md` - and because the shared
   * part is one call plus one question, which is not enough to be worth a hook both must import. What
   * *is* shared is everything that could drift: the `toggleMusic` and the screen, both derived.
   *
   * The address is read off `window.location` for the reason the panel gives: `useSearchParams` would
   * opt every page that draws the bar out of static prerendering, and a click handler runs in the
   * browser anyway so the value is right there.
   */
  const pressMusic = useCallback(() => {
    const asked = window.location.search;
    const wasOpen = musicWindowState().open;

    toggleMusic(musicScreenForHref(SIDE_MUSIC.href));

    // Same rule as the panel's key: a press that *shuts* the window has to spend the address it opened
    // by, or the shut window disagrees with the URL and the window's own effect opens it straight back.
    if (wasOpen && musicAddressSpentByClose(asked)) router.replace(pathname);
  }, [pathname, router]);

  /**
   * The queue key on the phone card.
   *
   * The same press as the panel's QUEUES key and the same shape as `pressMusic` just above, deliberately:
   * a phone has no side panel, so a reader who has just been displaced by somebody's queue needs the way
   * to RADI-OH within reach of the transport. It opens whichever tab the window last had, which for the
   * panel's key and this one is the same answer - a key that says QUEUES and nothing more opens the window.
   */
  const pressQueues = useCallback(() => {
    const asked = window.location.search;
    const wasOpen = queueWindowState().open;

    toggleQueues();

    if (wasOpen && queuesAddressSpentByClose(asked)) router.replace(pathname);
  }, [pathname, router]);

  if (!open) {
    return (
      <>
      {/* No LOVE BUZZ on arrival any more (R1205-09; Luke, 2026-12-05: "Nothing at all"): the bar opens empty. */}
      {/* Folded, the player is put away to THE DOCK's PLAYER button (SPEC-dock.md, step 1; it was a framed tile in the corner):
          BARR's question stands over that button, or over the dock while PLAYER is hidden. */}
      <BarrNotice key={dockAnchor} anchor={dockPlayerAnchor} />
      <FoldedApple key={`apple ${dockAnchor}`} anchor={dockPlayerAnchor} />
      </>
    );
  }

  // Wide: the two bars share the foot (SPEC-player-bars.md, step 2). The room's bar whenever a room is open; your own player's
  // whenever it is in use (a track or a queue), or when no room is open. A live room's song plays through the same player
  // (`player.room`), so that song is the room bar's, not a second bar.
  const personalInUse = roomId === null || personalVideoOn || (!player.roomSong && (player.track !== undefined || (player.room === null && player.upNext.length > 0)));
  const hide = () => setBarOpen(false);
  const options = () => setSettingsOpen(true);
  const both = roomId !== null && personalInUse;
  // Side by side (the swap key) only while neither is plucked off; a floating bar is drawn in the half frame too, and so is one that
  // gives half the foot to the space for a carried card (2027-01-02: in its full-width form its display was 25 px wide there).
  const dockedFor = (name: 'personal' | 'room'): Docked => ({ both: both || floats[name] || carried, swap: both && !floats.personal && !floats.room, floating: floats[name], sendTo: both ? (name === 'personal' ? 'room' : 'personal') : null });

  return (
    <>
      {twoBars ? (
        <BarsFoot
          personal={personalInUse ? <DockedBar roomId={roomId} onHide={hide} onSettings={options} docked={dockedFor('personal')} /> : null}
          room={roomId !== null ? <StreamStrip roomId={roomId} onHide={hide} onSettings={options} docked={dockedFor('room')} /> : null}
        />
      ) : roomId !== null && streamOn ? (
        <StreamStrip roomId={roomId} onHide={() => setBarOpen(false)} onSettings={() => setSettingsOpen(true)} />
      ) : compact ? (
        <CompactBar
          roomId={roomId}
          onHide={() => setBarOpen(false)}
          onMusic={pressMusic}
          onQueues={pressQueues}
          onSettings={() => setSettingsOpen(true)}
        />
      ) : (
        <DockedBar roomId={roomId} onHide={() => setBarOpen(false)} onSettings={() => setSettingsOpen(true)} />
      )}

      {/* The queue ran out: UP NEXT's cards above the bar. Not over the folded tile; they are there when it is opened. */}
      <BarUpNext />
      {twoBars ? <BarCarry /> : null}

      {shelfOpen ? <ShelfWindow onClose={() => setShelfOpen(false)} /> : null}
      {settingsOpen ? <MusicOptionsPrompt onClose={() => setSettingsOpen(false)} /> : null}
    </>
  );
}

/** A bar standing in the foot (./BarsFoot.tsx) rather than fixed along the edge on its own; `both` is whether the other one shows too. */
type Docked = { both: boolean; swap: boolean; floating: boolean; /** The other bar, when both are in use: the key that sends what is playing across. */ sendTo: 'personal' | 'room' | null };

/** The bar's name strip: what it is, and (with both showing) the place to pick it up by, with the ⇄ key beside it. */
function BarGrip({ name, label, swap, floating }: { name: 'personal' | 'room'; label: string; swap: boolean; floating: boolean }) {
  const onKeyDown = (event: React.KeyboardEvent<HTMLSpanElement>) => barGripKey(event, name, { floating, swap });
  return (
    <span className="flex items-center gap-1">
      <span
        className="cursor-grab touch-none select-none px-1 text-label"
        data-bar-grip={name}
        data-bar-name={name}
        tabIndex={0}
        onKeyDown={onKeyDown}
        title="Pick this bar up by its name, or by any empty part of it, to move it"
      >
        {label}
      </span>
      <button
        type="button"
        onClick={() => toggleBarFloat(name)}
        className={PLATE_HARDWARE}
        aria-label={floating ? 'Dock the bar back on the foot' : 'Float the bar like a window'}
        data-bar-float-key
        {...explain(floating ? 'Puts the bar back on the foot of the screen.' : 'Lifts the bar off the foot so it floats like a window.', 'You can also pick a bar up by its name and drag it. A floating bar keeps its place; its arrow keys move it.')}
      >
        {floating ? '↙' : '↗'}
      </button>
      {swap ? (
        <button
          type="button"
          onClick={swapBars}
          className={PLATE_HARDWARE}
          aria-label="Swap the two player bars"
          title="Swap the two bars"
          data-bar-swap-key
          {...explain('Swaps the two bars: your own player and the room\'s.', 'You can also pick a bar up by its name and carry it over the other one. The order is remembered.')}
        >
          ⇄
        </button>
      ) : null}
    </span>
  );
}

/** What either shape of bar needs from the component that draws it. */
type BarControls = {
  /** Standing in the foot of two bars (wide windows). */
  docked?: Docked;
  /** The open stream room, whose bar this was turned away from: the player's name becomes the key back to it. */
  roomId: string | null;
  onHide: () => void;
  onSettings: () => void;
};

/** The TV mark (`mark-tv` in app/lib/ui/art/slots.ts), shown at 24px. */
const TV_MARK_SRC = '/assets/icons/tv.png';
const TV_MARK_SIZE = 24;
/** Both of the stream's swap keys wiggle every few seconds, to say they can be pressed (still under the pointer). */
const WIGGLE = 'animate-wiggle hover:animate-none focus-visible:animate-none';

/**
 * Publishes where the bar's left key starts (`--music-key-left` on `<html>`), so the folded stream's up-arrow box
 * (./WatchWindow.tsx) sits straight above it: the bar is centred, so its first key is not at the screen's edge.
 */
function usePublishKeyLeft(key: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const element = key.current;
    if (element === null) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty('--music-key-left', `${Math.round(element.getBoundingClientRect().left)}px`);
    publish();
    window.addEventListener('resize', publish);
    return () => {
      window.removeEventListener('resize', publish);
      root.style.removeProperty('--music-key-left');
    };
  }, [key]);
}

/**
 * The player's name, `♪ PLAYER`. While a room is open and the bar shows the music, it is a key that wiggles and
 * turns the bar back to the stream (Luke, 2026-11-03).
 */
function PlayerName({ roomId, className }: { roomId: string | null; className: string }) {
  if (roomId === null) return <span className={className}>♪ PLAYER</span>;
  return (
    <button
      type="button"
      onClick={showStreamOnBar}
      className={`${PLATE_HARDWARE} ${WIGGLE}`}
      title="Back to the stream on this bar"
      aria-label="Show the stream on this bar"
      {...explain('Swaps this bar back to the stream you are in.', 'The bar shows either your music player or a room\'s stream; this goes back to the stream.')}
      data-stream-bar-swap="music"
    >
      ♪ PLAYER
    </button>
  );
}

/**
 * The stream's bar (Luke, 2026-11-03): built like the music bar, with the TV key where `♪ PLAYER` was - it wiggles,
 * and a press turns the bar back to the music player - then the fold, then the box the room draws the rest into:
 * the black screen (what is on, the host, what is next, the time) and the stream's keys (./WatchRoom.tsx).
 */
function StreamStrip({ roomId, onHide, onSettings, docked }: { roomId: string; onHide: () => void; onSettings: () => void; docked?: Docked }) {
  const strip = useRef<HTMLDivElement>(null);
  // The room's broadcaster look (SPEC-cytube.md): the strip, its top rule, its words and keys; none, the site's theme.
  const look = useOpenRoomLook();
  // Standing in the foot, the foot publishes the room it covers for both bars.
  useEdgeReserve(strip, '--bottom-bar', docked === undefined);
  useEdgeReserve(strip, '--music-top', docked === undefined);
  // One Tab stop (in the foot of two, the foot sees to it).
  useBarRoving(strip, 'room', false, docked === undefined);
  const keys = useRef<HTMLSpanElement>(null);
  usePublishKeyLeft(keys);
  // The room's part arrives through a portal; the box is empty as far as React here is concerned.
  const target = useCallback((box: HTMLDivElement | null) => setStreamBarTarget(box), []);

  if (docked?.both === true) {
    return (
      <div
        ref={strip}
        className={`relative border-t-line px-2 py-1 font-mono ${look === null ? 'half-plain border-ink bg-sun-pale text-ink' : `${lookClass(look)} room-keyed border-room-lines bg-room-bar text-room-words`}`}
        data-stream-bar
        data-bar-drop="stream"
        data-room-look={look ?? 'none'}
        data-surface={look === null ? 'shell' : undefined}
      >
        <BarHalf mark={<ArtMark src={TV_MARK_SRC} size={TV_MARK_SIZE} fallback="[ TV ]" />} name="room" label="ROOM" carry swap={docked.swap} floating={docked.floating} sendTo={docked.sendTo} onHide={onHide} onSettings={onSettings} headKeys={keys} optionsAttr="data-stream-bar-options">
          {/* The room draws its display and its keys into this box; the box takes no place of its own, so they are the frame's lines 2 and 3. */}
          <div ref={target} className="contents" data-bar-halves="" />
        </BarHalf>
      </div>
    );
  }

  return (
    <div
      ref={strip}
      className={`${docked === undefined ? 'fixed bottom-0 left-0 right-0 z-50' : 'relative'} border-t-line px-2 py-1 font-mono ${look === null ? 'border-ink bg-sun-pale text-ink' : `${lookClass(look)} room-keyed border-room-lines bg-room-bar text-room-words`}`}
      data-stream-bar
      data-foot-strip={docked === undefined ? '' : undefined}
      data-bar-drop="stream"
      data-room-look={look ?? 'none'}
      // The site's own bar takes a CONSTITUTION's material (`app/theme/constitution.css`); a room's look keeps its own.
      data-surface={look === null ? 'shell' : undefined}
    >
      <div className={`mx-auto flex ${docked === undefined ? 'max-w-[95vw]' : 'max-w-full'} flex-wrap items-center gap-2`}>
        <span ref={keys} className="flex items-center gap-1">
          {docked !== undefined ? (
            <>
              <ArtMark src={TV_MARK_SRC} size={TV_MARK_SIZE} fallback="[ TV ]" />
              <BarGrip name="room" label="ROOM" swap={docked.swap} floating={docked.floating} />
            </>
          ) : (
          <button
            type="button"
            onClick={() => showMusicOnBar(roomId)}
            className={`${PLATE_HARDWARE} ${WIGGLE}`}
            title="Show the music player on this bar"
            aria-label="Show the music player on this bar"
            {...explain('Swaps this bar to your music player.', 'The stream keeps going in its room; the bar shows your own music instead. The ♪ PLAYER key swaps back.')}
            data-stream-bar-swap="stream"
          >
            <ArtMark src={TV_MARK_SRC} size={TV_MARK_SIZE} fallback="[ TV ]" />
          </button>
          )}

          <button type="button" onClick={onHide} className={PLATE_HARDWARE} {...explain('Folds the bar down to the PLAYER button on the dock.', 'For more room on screen. What is playing keeps playing; press PLAYER to have the bar back.')}>
            [ HIDE ]
          </button>

          {/* The player's options here too (ROOMBARS, Luke 2026-11-21: "in the settings cog at the bottom of the player bar"):
              while a room has the bar, its `[ KEYS IN THE PICTURE ]` is wanted most. */}
          <button type="button" onClick={onSettings} className={PLATE_HARDWARE} aria-label="Player options" title="Player options" data-stream-bar-options {...explain('Opens the player\'s options: how the bar looks and behaves, KEYS IN THE PICTURE for a room, and more.', 'Your choices are saved to your account.')}>
            [ ⚙ ]
          </button>
        </span>

        <div ref={target} className={`flex ${docked === undefined ? 'min-w-0' : 'min-w-80'} flex-1 flex-wrap items-center gap-2`} />
      </div>
    </div>
  );
}

/** What the phone card needs on top: the two doors a wide screen keeps in the side panel's shelf. */
type CardControls = BarControls & {
  /** Opens the music window - the reader's own screen, the same one the side panel's key opens. */
  onMusic: () => void;
  /**
   * Opens the queue window - RADI-OH and the people broadcasting. The press is the side panel's
   * (`pressQueues`), so the two cannot disagree about what QUEUES means.
   */
  onQueues: () => void;
};

/**
 * The line under the song: who uploaded it, and nothing else.
 *
 * It used to read `UPLOADED :: UPLOADED TO THE SHELF :: sweden :: LOOPING THIS ONE`; the shelf and the
 * kind were furniture, and the `↻` already says looping (SPEC-efficiency.md). The caller still puts a
 * follow note in front of it, and an error in its place. With no song on the bar it says what waits in the queue.
 */
function uploaderCaption(track: AudioTrack | undefined, waiting: number): string {
  return track === undefined ? queuedWords(waiting) : track.credit;
}

/** How many things wait in the queue the bar counts: a live room's while the bar is that room's, otherwise your own. */
function useQueueWaiting(): number {
  const own = useSyncExternalStore(subscribeToOwnRoom, ownRoomState, ownRoomState);
  const liveId = useMusicPlayer().room?.roomId ?? null;
  // The room's window keeps the copy fresh.
  const { read } = useWatchRoom(liveId ?? own.roomId, { follow: false });
  return read === undefined || read === null ? 0 : upcoming(read.queue).length;
}

/**
 * The video on your room's screen, named on the bar's display (SPEC-rooms-queues.md: the bar names what is on, a
 * song or a video). The video itself plays in the platform's own player, in its row or floating; the bar only says
 * its title. No clock: most players never tell us where they are.
 */
function ScreenNow({ entry, paused, onNext }: { entry: FloatingEntry; paused: boolean; onNext: () => void }) {
  // A picture has no clock: it is HELD until NEXT, and NEXT is the one key that matters, so it is here and large.
  const picture = entry.shape === 'picture';
  return (
    <div className="flex h-[46px] min-w-0 items-center gap-2 overflow-hidden" data-bar-screen={entry.shape}>
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-label leading-readout font-bold text-ink-bar">{entry.bar === 'personal' ? 'PERSONAL' : 'YOUR ROOM'} :: {picture ? 'PICTURE' : entry.shape === 'audio' ? 'PLAYER' : 'VIDEO'}</p>
        <MarqueeText className="block text-key leading-readout font-bold text-acid" durationSeconds={22} text={entry.title} />
      </div>
      {picture ? (
        <>
          <span className="shrink-0 text-label font-bold text-ink-bar">HELD</span>
          <button type="button" onClick={onNext} aria-label="Next: take the picture off and start what is queued behind it" className={`${PLATE_TAP} shrink-0`} data-bar-picture-next {...explain('Takes the picture off the screen and starts what is queued behind it.', 'A picture holds the screen until someone moves on.')}>
            [ NEXT ► ]
          </button>
        </>
      ) : (
        <span className={`shrink-0 text-label text-ink-bar ${paused ? '' : 'animate-blip'}`}>{paused ? '❚❚' : '▶'}</span>
      )}
    </div>
  );
}

/** The line under a video's title: where it is, and what its player lets the bar do. A video of your own is not on your room's screen. */
function screenNote(entry: FloatingEntry, obeys: boolean): string {
  const where = entry.bar === 'personal' ? 'ON YOUR PERSONAL BAR' : 'ON YOUR SCREEN';
  if (entry.shape === 'picture') return `${where} :: HELD UNTIL NEXT`;
  return obeys ? where : `${where} :: USE THE PLAYER'S OWN KEYS TO PAUSE`;
}

/**
 * `[ QUEUE ]` on the bar: your room's queue window, on its QUEUE tab, with how many things wait in it. The same window the
 * SHELF's key opens (`queue-window.ts`), so the two cannot disagree about what QUEUE means.
 */
function BarQueueKey({ plate = PLATE_HARDWARE }: { plate?: string }) {
  const shown = useSyncExternalStore(subscribeToQueueWindow, queueWindowState, queueWindowServerState);
  // In a live room the bar is that room's, and so is the queue it counts.
  const liveId = useMusicPlayer().room?.roomId ?? null;
  const waiting = useQueueWaiting();
  const open = shown.open && shown.tab !== 'radio';

  return (
    <button
      type="button"
      onClick={() => (open ? toggleQueues() : openQueues('queues'))}
      aria-expanded={open}
      aria-label={`${liveId === null ? 'Your queue' : "The live room's queue"}: ${waiting === 0 ? 'nothing waiting' : `${waiting} waiting`}`}
      className={open ? PLATE_PRESSED : plate}
      data-bar-queue={waiting}
      {...explain(open ? 'Closes the QUEUE window.' : liveId === null ? 'Opens your queue: what plays next in your room.' : 'Opens the live room\'s queue: what plays next there.', 'Search, add, reorder and take things out. The number is how many are waiting.')}
    >
      [ QUEUE{waiting > 0 ? ` ${waiting}` : ''} ]
    </button>
  );
}

/**
 * The wide window's bar.
 *
 * One line, left to right: the player's name and its fold, the LED display, the D-pad transport, the
 * volume and the options. The display carries the track, who uploaded it, the running time and a bar
 * that shows how far in it is - everything a reader wants to know about what is coming out of the
 * speakers, at a glance, without leaving the page they are reading. No music or queue key: the side
 * panel's shelf has both on a wide screen, and this strip is kept with room to spare for the wider face.
 *
 * The fold is next to the name rather than at the end, which is the one ordering change this bar has
 * had: `[ HIDE ]` closed the strip from the opposite end to everything else, so the key that puts the
 * player away was the furthest thing from the key that plays it.
 */
/**
 * The track on the display, in the shared details format - on the bar's black LED.
 *
 * Its context is what the play recorded (a queue, a playlist, a profile), else the name of whoever is
 * being followed, else the file's own folder - which is where an album or a project lives.
 */
function NowPlaying({ marquee = false, extra }: { marquee?: boolean; extra?: React.ReactNode }) {
  const player = useMusicPlayer();
  const follow = useSyncExternalStore(subscribeToFollow, followState, followState);
  const { track, loading, elapsed, duration } = player;

  const recorded = player.heardFrom?.context ?? (follow.hostId === null ? undefined : queueContext(follow.hostName));

  return (
    <TrackDetails
      tone="led"
      marquee={marquee}
      src={track?.src ?? null}
      context={trackContext(recorded, track?.folderPath)}
      title={loading ? 'READING THE SHELF...' : (track?.title ?? (player.queue.length === 0 ? 'NO TRACKS ON THE SHELF' : 'NOTHING PLAYING'))}
      position={elapsed}
      length={Number.isFinite(duration) ? duration : lengthSeconds(track?.length)}
      extra={extra}
    />
  );
}

/**
 * The song on the display's own two keys: the one-click heart, and `[ ⋯ ]`, the song settings panel
 * (`./SongMenu.tsx`), which opens as a small window above the key since the bar sits on the bottom edge.
 *
 * The heart is for a signed-in reader and a song the archive holds, or a WEB track (`keepableSong`, matched by its file as the panel
 * does); otherwise only the panel key is drawn.
 */
function PlayerSongKeys({ plate, side, anchor }: { plate: string; side: 'left' | 'right'; anchor?: RefObject<HTMLElement | null> }) {
  const player = useMusicPlayer();
  const library = useMusicLibrary();
  const [open, setOpen] = useState(false);
  const keys = useRef<HTMLSpanElement>(null);
  const { track } = player;

  if (track === undefined) return null;

  const song = keepableSong(player.queue, player.shelfSize, track);
  const liked = song !== undefined && library.likedIds.has(song.id);

  return (
    // The panel opens on the top layer over `anchor` (the phone card, which sits at the screen's left
    // edge), or over these keys - so an open MUSIC window never covers it (`./AboveAnchor.tsx`).
    <span ref={keys} className="flex items-center gap-1">
      {library.canWrite && song !== undefined ? (
        <button
          type="button"
          onClick={() => void library.toggleLike(song.id).catch(() => undefined)}
          aria-pressed={liked}
          className={plate}
          title={liked ? `Unlike ${song.title}` : `Like ${song.title}`}
          {...explain(liked ? 'Takes this song out of what you liked.' : 'Likes this song: it goes into MY MUSIC under what you liked.', 'Your likes also help the site pick music for you.')}
          aria-label={liked ? `Unlike ${song.title}` : `Like ${song.title}`}
        >
          {liked ? '♥' : '♡'}
        </button>
      ) : null}

      {/* A project's song has no menu: attaching it to a post or listing it would publish a private project's file. Nor has one from Apple. */}
      {isBarOnlySong(track.src) ? null : <SongMenuKey open={open} onToggle={() => setOpen((current) => !current)} title={track.title} plate={plate} />}

      {open && !isBarOnlySong(track.src) ? <SongMenuPanel track={track} placement="above" anchor={anchor ?? keys} side={side} onClose={() => setOpen(false)} /> : null}
    </span>
  );
}

/**
 * BARR's two notices (SPEC-vanity.md), drawn just above the player in every shape it takes (the wide bar,
 * the phone card, the folded tile), so a song stopped for being barred is never stopped out of sight.
 *
 *   on your own player   `BARRED :: <title> - PLAY ANYWAY?` [ PLAY ] [ SKIP ]
 *   following somebody   `BARRED SONG PLAYING :: [ LISTEN ANYWAY ]` - in step, this speaker silent
 *
 * With no BARR to say, the same place says `[ SOUND IS WAITING ]` while the browser holds this page's sound until a press
 * (sound-gate.ts): a song another of your devices put on starts here, in step, at the first press.
 */
function BarrNotice({ anchor }: { anchor: RefObject<HTMLElement | null> }) {
  const player = useMusicPlayer();
  const soundHeld = useSyncExternalStore(subscribeSoundGate, soundWaiting, () => false);
  const box = 'w-[min(26rem,calc(100vw-1rem))] frame bg-sun-pale p-2 text-label text-ink';

  if (player.barrAsk !== null) {
    return (
      <AboveAnchor anchor={anchor} side="left" className={box}>
      <div role="alert">
        <p className="wrap-anywhere">
          <span className="bg-barred px-1 text-ink-bar">BARRED</span> :: {player.barrAsk.title} - PLAY ANYWAY?
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <button type="button" onClick={player.playAnyway} className={PLATE} {...explain('Plays this song anyway, although you barred it.', 'You barred it so it would not play; this lets it play this once.')}>
            [ PLAY ]
          </button>
          <button type="button" onClick={player.skipBarred} className={PLATE} {...explain('Skips this barred song and goes on to the next one.', 'You barred it so it would not play.')}>
            [ SKIP ]
          </button>
        </div>
      </div>
      </AboveAnchor>
    );
  }

  if (player.barrMuted) {
    return (
      <AboveAnchor anchor={anchor} side="left" className={box}>
        <p role="status">
          <span className="bg-barred px-1 text-ink-bar">BARRED SONG PLAYING</span> ::{' '}
          <button type="button" onClick={player.playAnyway} className={PLATE} {...explain('Lets you hear this song, although you barred it.', 'The room you follow is playing it; your speaker was kept silent, still in step with them.')}>
            [ LISTEN ANYWAY ]
          </button>
        </p>
      </AboveAnchor>
    );
  }

  if (soundHeld && (player.playing || player.soundStartHeld)) {
    return (
      <AboveAnchor anchor={anchor} side="left" className="w-fit frame bg-sun-pale p-1 text-label text-ink">
        <button type="button" onClick={noticePress} className={PLATE} data-bar-sound-waiting {...explain('Starts the sound here, in step with your other devices. Pressing anything else on the page does the same.', 'Your browser, not this site, is holding this device\'s sound until you press something.')}>
          [ SOUND IS WAITING ]
        </button>
      </AboveAnchor>
    );
  }

  return null;
}

/** The player folded away while half a minute from Apple plays on: the way to the song stands over the button it is folded to. */
function FoldedApple({ anchor }: { anchor: RefObject<HTMLElement | null> }) {
  const { track, playing, barrAsk } = useMusicPlayer();
  if (track === undefined || !playing || barrAsk !== null || !isAppleSound(track.src)) return null;
  return (
    <AboveAnchor anchor={anchor} side="left" className="w-fit frame bg-hardware p-1 text-label text-ink-bar">
      <p className="max-w-56 text-key font-bold text-acid" data-bar-apple>
        <SongName title={track.title} src={track.src} cut />
      </p>
    </AboveAnchor>
  );
}

/**
 * What the bar says about following, ahead of the track's own caption.
 *
 * Said on the bar because that is where a reader looks when the music changes under them - a follow
 * moves the player on its own, and a bar that did not say why would look like a player with a mind of
 * its own. The end of a follow is said once too, so a reader who pressed pause knows they let go.
 */
function followNote(follow: FollowState): string {
  if (follow.hostId !== null) {
    return `FOLLOWING ${follow.hostName}${follow.catchingUp ? ' >> CATCHING UP' : ''} :: `;
  }

  if (follow.ended === null) return '';
  return follow.ended.length === 0 ? 'STOPPED FOLLOWING :: ' : `STOPPED FOLLOWING - ${follow.ended} :: `;
}

/** The video on the personal bar now (step 5), or null: its small live picture and the key to the PERSONAL SCREEN stand in the bar. */
function usePersonalVideo(): FloatingEntry | null {
  return useSyncExternalStore(subscribeToFloating, () => (floatingState().entry?.bar === 'personal' ? floatingState().entry : null), () => null);
}

/** The small picture, live, and the key that opens the window (a frame in the layer takes the presses, so the window has its own key). */
function PersonalPicture({ entry }: { entry: FloatingEntry }) {
  return (
    <span className="flex items-center gap-1" data-personal-picture>
      <PlayerBox id={entry.id} title={entry.title} className="h-8 w-14 shrink-0 bg-ink-plate" />
      <button type="button" onClick={openPersonalScreen} className={PLATE_HARDWARE} data-personal-screen-key {...explain('Opens the video in its own window, without reloading it.', 'Closing the window puts it back in the bar and it plays on.')}>
        SCREEN
      </button>
    </span>
  );
}

function DockedBar({ roomId, onHide, onSettings, docked }: BarControls) {
  const personalVideo = usePersonalVideo();
  // The page window keeps clear of this strip (`--bottom-bar`, read by ./SiteWindow.tsx); in the foot of two bars, the foot says it.
  const strip = useRef<HTMLDivElement>(null);
  useEdgeReserve(strip, '--bottom-bar', docked === undefined);
  useEdgeReserve(strip, '--music-top', docked === undefined);
  // One Tab stop (in the foot of two, the foot sees to it).
  useBarRoving(strip, 'personal', false, docked === undefined);
  const nameKeys = useRef<HTMLSpanElement>(null);
  usePublishKeyLeft(nameKeys);
  const player = useMusicPlayer();
  const waiting = useQueueWaiting();
  const { track, playing, loading, error, elapsed, duration, volume, loop } = player;
  const follow = useSyncExternalStore(subscribeToFollow, followState, followState);
  const progress = Number.isFinite(duration) && duration > 0 ? elapsed / duration : 0;

  // A video on your room's screen while the bar's own song is quiet: the display names the video, and the middle
  // key pauses and starts it where its player takes orders (our own files, YouTube, Vimeo). In a live room the bar
  // is that room's, and none of this applies.
  const screen = useSyncExternalStore(subscribeToFloating, floatingState, () => null)?.entry ?? null;
  const videoOn = screen !== null && !playing && roomId === null;
  const obeys = videoOn && takesOrders(screen);
  /** What the bar last asked of the video. A press inside the player itself is not heard, so this can be a press behind. */
  const [pausedPlay, setPausedPlay] = useState<number | null>(null);
  const screenPlay = screen?.play ?? 0;
  // Kept against the PLAY it was asked of, so a new video starts as playing without anything being reset.
  const videoPaused = pausedPlay === screenPlay;
  const pressVideo = useCallback(() => {
    orderFloating(videoPaused ? 'play' : 'pause');
    setPausedPlay(videoPaused ? null : screenPlay);
  }, [videoPaused, screenPlay]);
  // NEXT while a picture holds the screen (SPEC-rooms-queues.md, section 6): what is queued behind it starts. With
  // nothing behind it the picture simply comes off, and your room says nothing is on.
  const playNext = player.next;
  const nextFromPicture = useCallback(() => {
    playNext();
    if (floatingState().entry?.play !== screenPlay) return;
    closeFloating();
    ownRoomState().session?.stopped();
  }, [playNext, screenPlay]);

  /**
   * The middle cell's press: on to the next state, walking playing -> paused -> looping -> playing.
   *
   * Written out here rather than pushed into the provider, because the three states are genuinely made
   * of two switches (`playing` and `loop`) and the *pairing* of them is a presentation choice - the
   * provider should not learn about the cell. What each state means:
   *
   *   playing  audio on,  repeat off - at the end, what is queued, else the bar stops (UP NEXT)
   *   paused   audio off, repeat off - silence, and the position is kept
   *   looping  audio on,  repeat on  - this track repeats
   *
   * The reading order is `loop` first, then `playing` - the same order the cell uses, and it has to be
   * the same or the key would act on a different state than the one it is showing. Only the two presses
   * that change the audio call `toggle`; leaving looping must not, because the music is already audible
   * and a press that silenced it would do the opposite of what the symbol promised.
   */
  const cycleState = useCallback(() => {
    // Silent is paused whatever the repeat switch says (list 4: nothing plays until pressed, so the first press must play).
    const state = !playing ? 'paused' : loop ? 'looping' : 'playing';

    if (state === 'playing') {
      // -> paused: silence. Repeat is already off.
      player.toggle();
      return;
    }

    if (state === 'paused') {
      // -> looping: audible and repeating. Both switches move.
      player.setLoop(true);
      player.toggle();
      return;
    }

    // 'looping' -> playing: repeat off, audio untouched.
    player.setLoop(false);
  }, [loop, playing, player]);

  // The sound key mutes by taking the volume to nothing and brings back what it was (the player has one volume, no separate mute).
  const volumeBeforeMute = useRef(0.8);
  useEffect(() => {
    if (volume > 0) volumeBeforeMute.current = volume;
  }, [volume]);

  if (docked?.both === true) {
    const title = loading ? 'READING THE SHELF...' : (track?.title ?? (player.queue.length === 0 ? 'NO TRACKS ON THE SHELF' : 'NOTHING PLAYING'));
    // A bar standing alone and floated is drawn in this frame too, so a video on its screen is named, paused and shown here as docked.
    const held = videoOn && screen.shape === 'picture';
    const total = Number.isFinite(duration) ? duration : lengthSeconds(track?.length);
    return (
      <div ref={strip} className="half-plain relative border-t-line border-ink bg-sun-pale px-2 py-1 font-mono text-ink" data-tour="music" data-surface="shell" data-bar-drop="music" data-bar-playing={playing ? 'true' : 'false'} data-bar-track={track?.src ?? ''}>
        <BarrNotice anchor={strip} />
        <BarHalf name="personal" label="♪ PERSONAL" carry swap={docked.swap} floating={docked.floating} sendTo={docked.sendTo} onHide={onHide} onSettings={onSettings} headKeys={nameKeys} optionsAttr="data-bar-options">
          <BarDisplay
            graph={<SoundGraph />}
            picture={personalVideo !== null ? <PersonalPicture entry={personalVideo} /> : <UploaderPicture src={track?.src ?? null} size={30} />}
            tip={videoOn ? screenNote(screen, obeys) : `${followNote(follow)}${error ?? uploaderCaption(track, waiting)}`}
            first={
              <span className="flex min-w-0 flex-1 items-center text-key font-bold text-acid">
                {/* (As wide as its words where the box to the song at Apple stands after them.) */}
                <MarqueeText className={`min-w-0 ${!videoOn && isAppleSound(track?.src ?? '') ? '' : 'flex-1'}`} text={videoOn ? screen.title : `${followNote(follow)}${error ?? title}`} />
                {videoOn ? null : <AppleBox src={track?.src} title={title} />}
              </span>
            }
            second={
              videoOn ? (
                <span className="truncate" data-bar-screen={screen.shape}>{screenNote(screen, obeys)}</span>
              ) : (
              <>
                <span className="shrink-0 tabular-nums">
                  {formatClock(Math.max(0, elapsed))} / {Number.isFinite(total) ? formatClock(total) : '-:--'}
                </span>
                <span className="block h-1 min-w-12 flex-1 bg-ena-deep">
                  <span className="block h-1 bg-acid" style={{ width: `${Math.round(progress * 100)}%` }} />
                </span>
              </>
              )
            }
            end={
              <>
                {/* Half size in the half frame, as the room's bar draws it: full size it stands up over the head keys. */}
                {videoOn ? <PlayerTv scale={0.5} /> : null}
                <TabListenKey />
              </>
            }
          />
          <BarKeys
            transport={
              <>
                <button type="button" onClick={player.previous} disabled={loading || (player.queue.length === 0 && player.room?.hosting !== true)} className={`${HALF_KEY} shrink-0`} aria-label="Previous track" title="Previous track" data-bar-key="back" {...explain('Goes back to the previous track.', 'In a room you host, everyone listening along moves with you.')}>
                  [ ◀◀ ]
                </button>
                <button type="button" onClick={obeys ? pressVideo : player.toggle} disabled={!obeys && (loading || (player.queue.length === 0 && player.room?.hosting !== true))} className={`${HALF_KEY} shrink-0`} aria-label={(obeys ? !videoPaused : playing) ? 'Pause' : 'Play'} title={(obeys ? !videoPaused : playing) ? 'Pause' : 'Play'} data-bar-key="play" {...explain((obeys ? !videoPaused : playing) ? (obeys ? 'Pauses the video where it is.' : 'Pauses the music where it is.') : obeys ? 'Plays the video.' : 'Plays the music.', 'The position is kept.')}>
                  {(obeys ? !videoPaused : playing) ? '[ ❚❚ ]' : '[ ▶ ]'}
                </button>
                <button type="button" onClick={held ? nextFromPicture : player.next} disabled={!held && (loading || (player.queue.length === 0 && player.room?.hosting !== true))} className={`${HALF_KEY} shrink-0`} aria-label="Next track" title="Next track" data-bar-key="next" {...explain('Goes on to the next track.', 'In a room you host, everyone listening along moves with you.')}>
                  [ ▶▶ ]
                </button>
                <button type="button" onClick={() => player.setLoop(!loop)} aria-pressed={loop} className={`${loop ? PLATE_PRESSED : HALF_KEY} shrink-0`} aria-label="Loop this track" title={loop ? 'Looping: starts again when it ends' : 'Loop this track'} data-bar-key="loop" {...explain(loop ? 'Stops repeating this track.' : 'Repeats this track: it starts again when it ends.', 'Filled while it repeats.')}>
                  [ ↻ ]
                </button>
              </>
            }
            sound={
              <span data-bar-key="sound" className="flex shrink-0 items-center">
                <SpeakerKey
                  muted={volume === 0}
                  volume={volume}
                  onMuted={(now) => player.setVolume(now ? 0 : volumeBeforeMute.current)}
                  onVolume={player.setVolume}
                />
              </span>
            }
            queue={<span data-bar-key="queue" className="flex shrink-0"><BarQueueKey plate={`${HALF_KEY} shrink-0`} /></span>}
            more={
              <>
                <PlayerSongKeys plate={HALF_KEY} side="right" />
                {player.room === null ? <GoLiveKey plate={HALF_KEY} /> : null}
              </>
            }
          />
        </BarHalf>
      </div>
    );
  }

  return (
    <div ref={strip} className={`${docked === undefined ? 'fixed bottom-0 left-0 right-0 z-50' : 'relative'} border-t-line border-ink bg-sun-pale px-2 py-1 font-mono text-ink`} data-tour="music" data-foot-strip={docked === undefined ? '' : undefined} data-surface="shell" data-bar-drop="music" data-bar-playing={playing ? 'true' : 'false'} data-bar-track={track?.src ?? ''}>
      <BarrNotice anchor={strip} />
      <div className={`mx-auto flex ${docked === undefined ? 'max-w-[95vw]' : 'max-w-full'} flex-wrap items-center gap-2`}>
          {/* The player's own name, and its fold, together: they are the same thing said twice - what
              this strip is, and how to put it away. The fold used to sit at the far right, past the
              music key, which made it the last of six controls rather than part of the bar's identity -
              and a reader looking for it had to scan the whole line to find the one key that closes it.
              Kept in one recess so the two read as a unit. `♪ PLAYER`, not `♪ DEBASER PLAYER`: the
              site's name is already on the window above it. */}
          <span ref={nameKeys} className="flex items-center gap-1">
            {docked !== undefined ? <BarGrip name="personal" label="♪ PERSONAL" swap={docked.swap} floating={docked.floating} /> : <PlayerName roomId={roomId} className="px-1 text-label text-ink" />}

            <button
              type="button"
              onClick={onHide}
              className={PLATE_HARDWARE}
              {...explain('Folds the bar down to the PLAYER button on the dock.', 'For more room on screen. What is playing keeps playing; press PLAYER to have the bar back.')}
            >
              [ HIDE ]
            </button>
          </span>

          {/* The LED: a black inset panel, the way a shelf stereo reads out. Behind its words, the sound graph (Luke,
              2026-11-16), see-through enough that every word stays 4.5:1 (./SoundGraph.tsx); at its right, `[ HEAR ]`
              while the graph may not yet hear the tab. */}
          <span className={`relative flex min-w-0 flex-1 items-start gap-2 frame bg-hardware px-2 py-1`} data-bar-led>
            <SoundGraph />
            {personalVideo !== null ? <PersonalPicture entry={personalVideo} /> : null}
            <span className="relative min-w-0 flex-1">
            {/* The song, in the same details format RADI-OH uses (`TrackDetails`): the uploader's picture,
                what it is being heard as part of, the name, and where it is out of its length. */}
            {videoOn ? (
              <ScreenNow entry={screen} paused={videoPaused} onNext={nextFromPicture} />
            ) : (
              <NowPlaying
                marquee
                extra={<span className={`shrink-0 ${playing ? 'animate-blip' : ''}`}>{playing ? '▶' : '❚❚'}</span>}
              />
            )}
            {/* The caption is on the black LED above, which is Black in *both* themes - so it takes the
                bar ink. `ena-deep` was Nigrosine on Black (1.18:1) and went Black-on-Black in the dark
                theme; the quiet ink is no better here, because Nigrosine on Black is the same 1.18:1.
                Pure White is 21:1 either way, and it still reads as the screen's second line beside the
                Emerald title. */}
            <MarqueeText
              className="mt-1 block text-label leading-readout-tight text-ink-bar"
              durationSeconds={22}
              text={videoOn ? screenNote(screen, obeys) : `${followNote(follow)}${error ?? uploaderCaption(track, waiting)}`}
            />
            <span className="mt-1 block h-1 w-full bg-ena-deep">
              <span className="block h-1 bg-acid" style={{ width: `${videoOn ? 0 : Math.round(progress * 100)}%` }} />
            </span>
            </span>
            {/* While a video plays: the little TV, at the right of the black (SPEC-player-tv.md). */}
            <PlayerTv />
            <TabListenKey />
          </span>

          {/* The transport, in a recess: the D-pad. Left and right step the queue; the middle is one
              symbol showing which of the three states the player is in, and a press moves to the next -
              see `TransportPad` for the cycle and why the symbol reports rather than promises. */}
          <TransportPad
            playing={obeys ? !videoPaused : playing}
            loop={obeys ? false : loop}
            // Hosting a room, back, loop and next are the room's (ROOMSYNC), so an empty shelf does not grey them out.
            disabled={loading || (player.queue.length === 0 && player.room?.hosting !== true)}
            onPrevious={player.previous}
            onCycle={obeys ? pressVideo : cycleState}
            onNext={player.next}
          />

          {/* No number beside the slider: where the thumb sits is the reading. */}
          <label className="flex items-center gap-1 text-label font-bold text-ink">
            VOL
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(volume * 100)}
              onChange={(event) => player.setVolume(Number(event.target.value) / 100)}
              className="h-6 w-20 cursor-pointer"
              style={{ accentColor: ACCENT_COLOUR }}
              aria-label="Volume"
            />
          </label>

          <PlayerSongKeys plate={PLATE_HARDWARE} side="right" />

          <BarQueueKey />

          {/* Not while a live room has the bar (yours or one you are in): that room's own window ends or leaves it. */}
          {player.room === null ? <GoLiveKey plate={PLATE_HARDWARE} /> : null}

          <button type="button" onClick={onSettings} className={PLATE_HARDWARE} {...explain('Opens the player\'s options: how the bar looks and behaves, KEYS IN THE PICTURE for a room, and more.', 'Your choices are saved to your account.')}>
            [ OPTIONS ]
          </button>
        </div>
      </div>
    );
}

/**
 * The transport as a D-pad: left, one cycling symbol, right.
 *
 * The middle is one cell with **one symbol**, showing which of three states the player is in, and a
 * press moves to the next. That is the whole idea, and it is the opposite of a normal button: `[ PLAY ]`
 * names what pressing it would *do*, so it is always describing a state the reader is not in. This
 * names the state they *are* in.
 *
 *   ▶   playing    - blipping, because something running should look like it is running
 *   ❚❚  paused     - still, because something stopped that kept blinking would be lying about itself
 *   ↻   looping    - also moving, and this is the one that repeats rather than advancing
 *
 * The cycle is playing -> paused -> looping -> playing. Looping sits *in* the cycle rather than beside
 * it because loop is about this track in this player, which is what the cell is showing - and because
 * one cell with one symbol is what the brief asked for: no secondary row, no fourth key.
 *
 * `animate-blip` is the site's `steps(2)` blink and the LED's own play mark already wears it for
 * exactly this reason. Each state gets a different animation so the cell is legible at a glance and
 * without reading the glyph: `blip` for playing, `wobble` for looping, nothing for paused. Stillness is
 * a state too, and it is the one that says "the silence is deliberate".
 *
 * Every mark is drawn with its own word for a screen reader (`sr-only`), per the house rule that a bare
 * glyph is a puzzle - and the word comes from the state, so it says what is true rather than what a
 * press would do.
 */
function TransportPad({
  playing,
  loop,
  disabled,
  onPrevious,
  onCycle,
  onNext,
}: {
  playing: boolean;
  loop: boolean;
  disabled: boolean;
  onPrevious: () => void;
  /** Moves to the next state: playing -> paused -> looping -> playing. */
  onCycle: () => void;
  onNext: () => void;
}) {
  /**
   * Which state the cell is in.
   *
   * `loop` wins over `playing` when both are set, and the order is the whole reason this is written
   * down: with a repeating track the audio *is* running, so "playing" would be true as well - and if
   * `playing` took precedence the `↻` symbol could never appear at all. Looping is the more specific
   * statement, so it is the one the cell reports. But only while it sounds: a silent bar with the repeat switch on is
   * paused (list 4, 2026-11-16). It used to wobble `↻` in silence, and its first press only turned the repeat off, so
   * a reader's first PLAY of a visit did nothing.
   */
  const state: 'playing' | 'paused' | 'looping' = !playing ? 'paused' : loop ? 'looping' : 'playing';

  const MARK = { playing: '▶', paused: '❚❚', looping: '↻' } as const;
  const WORD = { playing: 'Playing', paused: 'Paused', looping: 'Looping' } as const;
  const ANIMATION = { playing: 'animate-blip', paused: undefined, looping: 'animate-wobble' } as const;

  return (
    <span>
      <span className="flex items-stretch gap-1">
        <button
          type="button"
          onClick={onPrevious}
          disabled={disabled}
          className={`${PLATE_HARDWARE} min-w-[2.25rem]`}
          title="Previous track"
          aria-label="Previous track"
          {...explain('Goes back to the previous track.', 'In a room you host, everyone listening along moves with you.')}
        >
          <span aria-hidden="true" className="text-label leading-none">
            ◀
          </span>
        </button>

        {/* The one cell: a single symbol, the state it is showing, and the next state as the tooltip -
            so a reader who is unsure gets the answer from the title rather than from guessing. */}
        <span className="flex items-center frame bg-hardware px-1 py-0.5">
          <button
            type="button"
            onClick={onCycle}
            disabled={disabled}
            data-bar-key="play"
            title={WORD[state]}
            {...explain(
              state === 'playing' ? 'Pauses the music where it is.' : state === 'paused' ? 'Plays the music, repeating this track.' : 'Stops repeating this track; it keeps playing.',
              'One key, three steps: playing, then paused, then playing on repeat, then back to playing. The mark shows which step it is on.',
            )}
            className="flex min-w-[3rem] cursor-pointer items-center justify-center rounded-none px-2 py-1 text-display font-bold leading-none text-acid hover:bg-ena hover:text-ink-bar focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring active:animate-flash active:bg-bubble active:text-ink-plate disabled:cursor-not-allowed disabled:text-ink-bar"
          >
            <span aria-hidden="true" className={ANIMATION[state]}>
              {MARK[state]}
            </span>
            <span className="sr-only">{WORD[state]}</span>
          </button>
        </span>

        <button
          type="button"
          onClick={onNext}
          disabled={disabled}
          className={`${PLATE_HARDWARE} min-w-[2.25rem]`}
          title="Next track"
          aria-label="Next track"
          {...explain('Skips to the next track.', 'In a room you host, everyone listening along moves with you.')}
        >
          <span aria-hidden="true" className="text-label leading-none">
            ▶
          </span>
        </button>
      </span>
    </span>
  );
}

/**
 * The shelf: everything the player can play, in the order it will play it.
 *
 * A window rather than a list in the bar, because the bar is a line - and a phone's card
 * is smaller than a line. Reload after dropping a file into the `mp3` bucket and it is on
 * the shelf, which is the whole point of reading the bucket rather than a fixed list.
 */
function ShelfWindow({ onClose }: { onClose: () => void }) {
  const player = useMusicPlayer();

  return (
    <PopoutWindow
      title="THE SHELF"
      badge={`[ ${player.queue.length} TRACKS ]`}
      onClose={onClose}
      maxWidth="max-w-2xl"
      status="PICK A ROW TO PLAY IT"
      actions={
        <button type="button" onClick={player.refresh} className={PLATE} {...explain('Reads the shelf again, to pick up new tracks.', 'For when a track was added since the shelf was opened.')}>
          [ RELOAD SHELF ]
        </button>
      }
    >
      {player.queue.length === 0 ? (
        <p className="text-label font-bold text-ink">
          NOTHING ON THE SHELF YET - FILE A TRACK ON THE MUSIC PAGE.
        </p>
      ) : (
        <ol className="space-y-1">
          {player.queue.map((entry, position) => {
            const playingThis = position === player.index;

            return (
              <li
                key={`${entry.id}-${position}`}
                className={`flex flex-wrap items-center gap-2 p-2 text-label font-bold text-ink ${
                  playingThis ? 'bg-sun-pale' : 'bg-paper'
                }`}
              >
                <span className="w-5 shrink-0 text-right text-ink">{position + 1}.</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{entry.title}</span>
                  <span className="block truncate text-ink">
                    {entry.kind} :: {entry.credit} :: {entry.length}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => player.playAt(position)}
                  disabled={playingThis && player.playing}
                  className={PLATE}
                  {...explain('Plays this track now.', 'It starts in the music bar. NEXT goes on down the shelf from here.')}
                >
                  {playingThis && player.playing ? '[ PLAYING ]' : '[ ▶ PLAY ]'}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </PopoutWindow>
  );
}

/**
 * The phone's player.
 *
 * Shaped the way a phone's player is shaped rather than shrunk down from the bar: what is
 * playing at the top, a bar that can be dragged to seek, one big play button with the two
 * skips either side of it, and repeat and volume underneath. Every control is a thumb wide,
 * and the card is as narrow as the corner it sits in - a player that has to be hunted
 * through is a player nobody uses.
 *
 * The retro part is kept where it does not cost anything: the readout is the same green
 * LED on black the bar has, because that is what this site's music looks like, and the
 * surrounding chrome is the same grey. What is *not* retro is the layout, deliberately: a
 * phone's player is a solved shape.
 */
function CompactBar({ roomId, onHide, onMusic, onQueues, onSettings }: CardControls) {
  const player = useMusicPlayer();
  /** The card itself: BARR's question and the song panel open over it, lined up with its left edge. */
  const card = useRef<HTMLElement>(null);
  useEdgeReserve(card, '--music-top', true, true);
  const waiting = useQueueWaiting();
  const { track, playing, error, elapsed, duration, volume, loop } = player;
  const follow = useSyncExternalStore(subscribeToFollow, followState, followState);
  const lengthSeconds = Number.isFinite(duration) ? Math.floor(duration) : 0;
  const seekable = lengthSeconds > 0;

  return (
    <section ref={card} className="fixed bottom-2 left-2 z-50 w-[min(19rem,calc(100vw-1rem))] frame bg-sun-pale font-mono text-ink" data-companion-avoid>
      <BarrNotice anchor={card} />
      {/* Every key on this row is a thumb's 44px, so the row is as tall as they are and the keys sit
          edge to edge: their own boxes are the spacing. Only the two glyph keys sit here: the music and
          queue keys became bracket keys (SPEC-efficiency.md), and as words in brackets they no longer fit
          beside the name in a 304px card, so they have a row of their own at the foot. The right edge
          has no padding because the fold key's box already holds its glyph off the edge. */}
      {/* No bar behind the row: the card's own fill, the name in the accent ink the way a window is
          titled, and a rule under it - the last Royal Blue strip left from the Win95 chrome. */}
      <div className="flex items-center justify-between gap-1 border-b-line border-ink pl-2 text-label font-bold">
        <PlayerName roomId={roomId} className="truncate text-accent-ink" />

        <span className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onSettings}
            className="min-h-tap min-w-tap cursor-pointer px-1 text-sm leading-none hover:bg-sun-pale hover:text-accent-ink"
            title="Player options"
            {...explain('Opens the player\'s options: how the bar looks and behaves, KEYS IN THE PICTURE for a room, and more.', 'Your choices are saved to your account.')}
          >
            ⚙
          </button>

          <button
            type="button"
            onClick={onHide}
            className="min-h-tap min-w-tap cursor-pointer px-1 text-sm leading-none hover:bg-sun-pale hover:text-accent-ink"
            title="Hide player"
            {...explain('Folds the player down out of the way.', 'What is playing keeps playing.')}
          >
            ▾
          </button>
        </span>
      </div>

      <div className="p-2">
        {/* The readout, the same green on black the bar has. */}
        <div className="frame bg-hardware px-2 py-1">
          <NowPlaying />
          {/* The same black screen as the bar's LED, so the same bar ink - see the note up there. The
              uploader only, as on the bar: the `[ ↻ ]` key below says whether it loops. */}
          <p className="truncate text-label text-ink-bar">
            {followNote(follow)}
            {error ?? uploaderCaption(track, waiting)}
          </p>
        </div>

        {/* Draggable: a phone expects to be able to scrub, so the bar is the control. No clock under
            it: the readout above already says `1:19 / 5:12`. */}
        <input
          type="range"
          min={0}
          max={seekable ? lengthSeconds : 1}
          step={1}
          value={Math.min(Math.floor(elapsed), seekable ? lengthSeconds : 1)}
          onChange={(event) => player.seek(Number(event.target.value))}
          disabled={!seekable}
          className="mt-2 h-5 w-full cursor-pointer disabled:opacity-60"
          style={{ accentColor: ACCENT_COLOUR }}
          aria-label="Seek"
        />

        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={player.previous} className={PLATE_TAP} {...explain('Goes back to the previous track.', 'In a room you host, everyone listening along moves with you.')}>
            [ PREV ]
          </button>

          <button
            type="button"
            onClick={player.toggle}
            className={`${PLATE_TAP} min-w-[8rem] text-base`}
            {...explain(playing ? 'Pauses the music where it is.' : 'Plays the music from where it is.', 'Keeps your place in the track.')}
          >
            {playing ? '[ PAUSE ]' : '[ PLAY ]'}
          </button>

          <button type="button" onClick={player.next} className={PLATE_TAP} {...explain('Skips to the next track.', 'In a room you host, everyone listening along moves with you.')}>
            [ NEXT ]
          </button>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          {/* One `[ ↻ ]` key, drawn as a switch: the filled pill while it loops, a plain key while it
              does not - the way every switch on the site says on (SPEC-efficiency.md). */}
          <button
            type="button"
            onClick={() => player.setLoop(!loop)}
            className={loop ? `${PLATE_PRESSED} cursor-pointer` : PLATE}
            title="Loop"
            aria-label="Loop this track"
            {...explain(loop ? 'Stops repeating this track.' : 'Repeats this track over and over.', 'Filled while it repeats.')}
            aria-pressed={loop}
          >
            [ ↻ ]
          </button>

          <PlayerSongKeys plate={PLATE} side="left" anchor={card} />

          <label className="ml-auto flex items-center gap-1 text-label font-bold text-ink">
            VOL
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(volume * 100)}
              onChange={(event) => player.setVolume(Number(event.target.value) / 100)}
              className="h-5 w-20 cursor-pointer"
              style={{ accentColor: ACCENT_COLOUR }}
              aria-label="Volume"
            />
          </label>
        </div>

        {/* The two doors the side panel's shelf holds on a wide screen, here because a phone has no
            panel. They wear `SIDE_MUSIC`' and `SIDE_QUEUES`' own mark and word, so one thing is one
            thing wherever it is pressed; the card's foot is the only row with room for them as words. */}
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button type="button" onClick={onMusic} className={PLATE} aria-haspopup="dialog" {...explain('Opens MY MUSIC, the window with your own music: what you liked, and the lists you made.', 'Play and sort your music while the page stays where it is.')}>
            [ {SIDE_MUSIC.mark} {SIDE_MUSIC.label} ]
          </button>

          <button
            type="button"
            onClick={onQueues}
            className={PLATE}
            aria-haspopup="dialog"
            {...explain('Opens the QUEUE window: your queue, your playlists, and RADI-OH.', 'The QUEUE tab is your own room\'s queue: search, add, reorder and take things out.')}
          >
            [ {SIDE_QUEUES.mark} {SIDE_QUEUES.label} ]
          </button>
        </div>
      </div>
    </section>
  );
}
