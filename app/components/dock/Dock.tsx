'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type Ref } from 'react';
import { musicAddressSpentByClose, musicScreenForHref, musicWindowState, subscribeToMusicWindow, toggleMusic } from '../../lib/audio/music-window';
import { queueWindowState, queuesAddressSpentByClose, subscribeToQueueWindow, toggleQueues } from '../../lib/audio/queue-window';
import { deskWindowState, subscribeToDeskWindow, toggleDesk } from '../../lib/desk/desk-window';
import { openCardBotWindow } from '../../lib/cardbot/live/window';
import { accountWindowState, subscribeToAccountWindow, toggleAccountWindow } from '../../lib/auth/account-window';
import { forumWindowState, subscribeToForumWindow, toggleForumWindow } from '../../lib/forum/forum-window';
import { arcadeAddressSpentByClose, arcadeWindowState, subscribeToArcadeWindow, toggleArcade } from '../../lib/games/arcade-window';
import { historyAddressSpentByClose, historyWindowState, subscribeToHistoryWindow, toggleHistory } from '../../lib/history/history-window';
import { searchWindowState, subscribeToSearchWindow, toggleSearch } from '../../lib/search/site-search';
import { mediaWindowState, subscribeToMediaWindow, toggleMediaWindow } from '../../lib/web/media-window';
import { GLOBE_SRC, SHELF_MARK, TV_SRC } from '../../lib/ui/corner-shelf';
import { DOCK_SHORT_SCREEN, dockShown, type DockDef, type DockKey } from '../../lib/ui/dock';
import { dockRoomServerState, dockRoomState, setDockPlayerAnchor, subscribeToDockRoom } from '../../lib/ui/dock-live';
import { explain } from '../../lib/ui/explain';
import { floatingState, subscribeToFloating } from '../../lib/ui/floating-player';
import { footHides, footHidesOnServer, setFootHides, subscribeToFootHide } from '../../lib/ui/foot-hide';
import { modulesState, modulesWindowOpen, serverModules, serverModulesWindowOpen, subscribeToModules, subscribeToModulesWindow, toggleModulesWindow } from '../../lib/ui/modules-slot';
import { setSiteHidden, siteHidden, siteHiddenOnServer, subscribeToSiteHidden } from '../../lib/ui/site-hidden';
import { useEdgeReserve } from '../../lib/ui/use-edge-reserve';
import { useDockRoving } from '../../lib/ui/bar-roving';
import { VISITOR_PLACES, type VisitorPlaceId } from '../../lib/ui/visitor-mode';
import { chooseMode, currentMode, serverMode, startedNewcomer, subscribeToMode } from '../../lib/ui/visitor-mode-store';
import { ownRoomState, subscribeToOwnRoom } from '../../lib/watch/own-room-client';
import { collapseWatch, expandWatch, openWatch, subscribeToWatchWindow, watchWindowServerState, watchWindowState } from '../../lib/watch/watch-window';
import { DOCK_GRID, DOCK_MARKS, dockMarkFile } from '../../lib/ui/art/pixel-marks';
import ArtMark from '../ArtMark';
import PixelMark from '../PixelMark';
import { setBarOpen, usePlayerDock } from '../MusicPlayer';
import { useMusicPlayer } from '../MusicPlayerProvider';
import { SIDE_MUSIC } from '../SiteNav';
import { useVisitorPlaces, VISITOR_WHAT } from '../use-visitor-places';
import { useAuth } from '../AuthProvider';
import GameTile from '../games/GameTile';
import { showSite, siteLifted } from '../../lib/games/background-game';
import { foldedOnServer, foldedWindows, pressDockWindow, subscribeToFolded, type FoldKey } from '../../lib/ui/folded-windows';

/**
 * THE DOCK (SPEC-dock.md; Luke, 2026-12-02: "the buttons along the bottom for room and window and player , rework the ui like
 * this to be modular buttons, rename window to "os" and add a few more like media, forum, account, etc"; "Centred dock").
 *
 * One framed plate centred on the bottom edge of the desktop, just above the music bar while it is open (where the corner shelf
 * stood), holding a chunky tile per button: OS · ROOM · PLAYER · MEDIA · FORUM · ACCOUNT · MODULES, then the extras ticked on in
 * MODULES' ROW part (`app/lib/ui/dock.ts`). A tile is its mark over its word; it rises a little under the pointer (transform
 * only, none under reduced motion), and a lit bar under it says its window is open, when pressing it again folds that window.
 * Folded away (`folded-windows.ts`), the bar is broken into dots and a press brings the window back as it was.
 *
 * It replaces three things (SPEC-dock.md, step 1): the corner shelf's WINDOW key (OS now, the same job: show or put away the
 * site window), the room's keys above the player (ROOM: open your room, fold it, bring it back; they still hand their state
 * over, `dock-live.ts`, and the tile wears their old `data-*` hooks), and the player's folded tile (PLAYER: open or fold the
 * bar, PLAYING / STREAM kept). FORUM and MEDIA open their own windows (steps 4-5, ForumWindow.tsx, MediaWindow.tsx); ACCOUNT
 * goes to its page in the site window until its own lands (step 6). Marks are glyphs, or Luke's drawings where a slot already has one waiting (the globe, the TV), until the
 * pixel-block marks of step 2.
 *
 * The page window's foot keeps clear of it (`--stream-box`, ./SiteWindow.tsx) as it kept clear of the shelf, and with the bar
 * folded it says how far up the player's place reaches (`--music-top`), so the folded stream's box stands above it.
 */

const no = () => false;
const useOpen = (subscribe: (listener: () => void) => () => void, get: () => boolean) => useSyncExternalStore(subscribe, get, no);
const arcadeOpen = () => arcadeWindowState().open;
const musicOpen = () => musicWindowState().open;
const queueOpen = () => queueWindowState().open;
const historyOpen = () => historyWindowState().open;
const deskOpen = () => deskWindowState().open;
const forumOpen = () => forumWindowState().open;
const mediaOpen = () => mediaWindowState().open;
const accountOpen = () => accountWindowState().open;
const searchOpen = () => searchWindowState().open;
const ownRoomIdNow = () => ownRoomState().roomId;
const noRoomId = () => null;

/** The pages the page extras go to, in the site window (FORUM, MEDIA and ACCOUNT open their own windows, steps 4-6). */
const PAGES: Partial<Record<DockKey, string>> = {
  comms: '/comms',
  users: '/users',
  files: '/files',
  leaguebot: '/leaguebot',
  cardbot: '/cardbot',
};

/** A button's pixel-block mark (THE MARKS, SPEC-dock.md step 2), the stand-in of its art slot. */
const pixel = (key: DockKey) => <PixelMark grid={DOCK_MARKS[key]} blocks={DOCK_GRID} />;
/** Luke's drawing for the button where it has landed (`mark-dock-*`, slots.ts), its pixel mark until then. */
const drawnOrPixel = (key: DockKey) => <ArtMark src={dockMarkFile(key)} size={SHELF_MARK} fallback={pixel(key)} />;

const onPage = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

export default function Dock() {
  const choices = useSyncExternalStore(subscribeToModules, modulesState, serverModules);
  const hidden = useSyncExternalStore(subscribeToSiteHidden, siteHidden, siteHiddenOnServer);
  const modulesOpen = useSyncExternalStore(subscribeToModulesWindow, modulesWindowOpen, serverModulesWindowOpen);
  const watch = useSyncExternalStore(subscribeToWatchWindow, watchWindowState, watchWindowServerState);
  const ownRoomId = useSyncExternalStore(subscribeToOwnRoom, ownRoomIdNow, noRoomId);
  const room = useSyncExternalStore(subscribeToDockRoom, dockRoomState, dockRoomServerState);
  const footHiding = useSyncExternalStore(subscribeToFootHide, footHides, footHidesOnServer);
  const folded = useSyncExternalStore(subscribeToFolded, foldedWindows, foldedOnServer);
  const player = usePlayerDock();
  const mode = useSyncExternalStore(subscribeToMode, currentMode, serverMode);
  const newcomerHere = useSyncExternalStore(subscribeToMode, startedNewcomer, no);
  const { playing } = useMusicPlayer();
  const open = {
    arcade: useOpen(subscribeToArcadeWindow, arcadeOpen),
    music: useOpen(subscribeToMusicWindow, musicOpen),
    queue: useOpen(subscribeToQueueWindow, queueOpen),
    history: useOpen(subscribeToHistoryWindow, historyOpen),
    desk: useOpen(subscribeToDeskWindow, deskOpen),
    forum: useOpen(subscribeToForumWindow, forumOpen),
    media: useOpen(subscribeToMediaWindow, mediaOpen),
    account: useOpen(subscribeToAccountWindow, accountOpen),
    search: useOpen(subscribeToSearchWindow, searchOpen),
  };
  const pathname = usePathname();
  const router = useRouter();
  const dock = useRef<HTMLDivElement>(null);
  const playerTile = useRef<HTMLButtonElement>(null);
  // A short screen tucks the dock away (globals.css), and then it takes no room from the windows (Luke: "Tuck away (A)").
  // Read in a layout effect, whose update lands before the first paint, so the windows' foot never moves in view.
  const [short, setShort] = useState(false);
  useLayoutEffect(() => {
    const media = window.matchMedia(DOCK_SHORT_SCREEN);
    const sync = () => setShort(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  useEdgeReserve(dock, '--stream-box', !short);
  // No jump on load (SPEC-dock.md, Fixed): the server can't know this browser's set, its folded bar or how high the bar
  // stands, so the dock holds its place unseen (`visibility: hidden`, globals.css) until the page has woken and read them,
  // then shows once, where it stays. Its space is reserved from the first paint by the script beside it (DockMount.tsx).
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  useEdgeReserve(dock, '--music-top', player.folded);
  // One Tab stop for the whole row, the arrows walk it (Luke, 2026-12-23: "Dock as one stop too").
  useDockRoving(dock);

  // VISITOR has no PLAYER and no ROOM until there is something folded away to come back to: the bar folded after something
  // played, or a room folded. Without them a newcomer who folds either has no way back (their own keys say so).
  const simple = mode === 'visitor';
  const [heard, setHeard] = useState(false);
  // ...whatever brought the bar up (`VisitorModeKeeper`): a song, a video put on the bar, or a room since left.
  const barVideo = useSyncExternalStore(subscribeToFloating, () => floatingState().entry?.bar === 'personal', no);
  if ((playing || barVideo || player.inRoom) && !heard) setHeard(true);
  const shown = simple
    ? dockShown(undefined, folded).filter((def) => folded.has(def.key) || (def.key === 'player' && player.folded && heard) || (def.key === 'room' && watch.open && watch.focus?.kind === 'room' && watch.collapsed))
    : dockShown(choices.dock, folded);
  const showsPlayer = shown.some((def) => def.key === 'player');
  // BARR's question while the bar is folded stands over PLAYER, or over the dock while PLAYER is hidden.
  useLayoutEffect(() => {
    setDockPlayerAnchor(showsPlayer ? playerTile.current : dock.current);
    return () => setDockPlayerAnchor(null);
  }, [showsPlayer, mode]);

  /** A window opened by an address spends it when the key shuts it (as the side panel's keys do), or it opens straight back. */
  const pressShelf = useCallback(
    (wasOpen: boolean, spentByClose: (search: string) => boolean, toggle: () => void) => {
      const asked = window.location.search;
      toggle();
      if (wasOpen && spentByClose(asked)) router.replace(pathname);
    },
    [pathname, router],
  );

  /**
   * A window's button: shut, it opens; open, it folds away keeping its place; folded, it comes back (folded-windows.ts).
   * Where a window cannot fold (a phone's sheet) the press shuts it, as it did.
   */
  const pressWindow = (key: FoldKey, isOpen: boolean, spentByClose: (search: string) => boolean, toggle: () => void) =>
    pressDockWindow(key, isOpen, () => pressShelf(isOpen, spentByClose, toggle));

  const goTo = useCallback(
    (href: string) => {
      setSiteHidden(false);
      if (!onPage(pathname, href)) router.push(href);
    },
    [pathname, router],
  );

  const roomOpen = watch.open && watch.focus?.kind === 'room';
  const pressRoom = () => {
    if (roomOpen && !watch.collapsed) collapseWatch();
    else if (roomOpen) expandWatch();
    else if (ownRoomId !== null) openWatch({ kind: 'room', roomId: ownRoomId });
    // Nobody's room yet (a first visit before it is found): the rooms open now, on STREAM.
    else goTo('/stream');
  };

  const press: Record<DockKey, () => void> = {
    os: () => setSiteHidden(!hidden),
    room: pressRoom,
    player: () => setBarOpen(player.folded),
    // MEDIA, FORUM, ACCOUNT and DESK spend their own address as they shut (their windows do).
    media: () => pressWindow('media', mediaWindowState().open, no, toggleMediaWindow),
    forum: () => pressWindow('forum', forumWindowState().open, no, toggleForumWindow),
    account: () => pressWindow('account', accountWindowState().open, no, toggleAccountWindow),
    modules: () => pressWindow('modules', modulesWindowOpen(), no, toggleModulesWindow),
    comms: () => goTo('/comms'),
    users: () => goTo('/users'),
    files: () => goTo('/files'),
    leaguebot: () => goTo('/leaguebot'),
    // Inside the installed app, CARDBOT opens as its own window beside the game (SPEC-cardbot.md, D1); in a tab, the page.
    cardbot: () => {
      if (!openCardBotWindow()) goTo('/cardbot');
    },
    arcade: () => pressWindow('arcade', arcadeWindowState().open, arcadeAddressSpentByClose, toggleArcade),
    music: () => pressWindow('music', musicWindowState().open, musicAddressSpentByClose, () => toggleMusic(musicScreenForHref(SIDE_MUSIC.href))),
    queue: () => pressWindow('queue', queueWindowState().open, queuesAddressSpentByClose, () => toggleQueues()),
    history: () => pressWindow('history', historyWindowState().open, historyAddressSpentByClose, toggleHistory),
    desk: () => pressWindow('desk', deskWindowState().open, no, toggleDesk),
    search: () => pressWindow('search', searchWindowState().open, no, toggleSearch),
  };

  const lit = (key: DockKey): boolean => {
    if (key === 'os') return !hidden;
    if (key === 'room') return roomOpen && !watch.collapsed;
    if (key === 'player') return !player.folded;
    if (key === 'modules') return modulesOpen && !folded.has(key);
    if (key in open) return open[key as keyof typeof open] && !folded.has(key);
    const href = PAGES[key];
    return href !== undefined && !hidden && onPage(pathname, href);
  };

  /** In a game with the site lifted away, a button brings the site back with what it stands for: never shut or folded unseen. */
  const pressOver = (key: DockKey) => () => {
    if (!siteLifted() || key === 'player') {
      press[key]();
      return;
    }
    const there = lit(key);
    showSite();
    if (!there) press[key]();
  };

  return (
    <div
      ref={dock}
      className="dock fixed z-float -translate-x-1/2"
      style={{ bottom: player.folded ? '0.5rem' : 'calc(var(--held-music-top, var(--music-top, 0px)) + 0.5rem)', left: '50%' }}
      // `data-corner-shelf`: the shelf's old hook, kept for the drives that look for where the keys above the player stand.
      data-dock
      data-dock-settled={settled ? '' : undefined}
      data-corner-shelf={player.folded ? 'edge' : 'bar'}
      data-companion-avoid
    >
      {/* `data-surface`: a CONSTITUTION's material reaches the plate as it reaches a window (app/theme/constitution.css). */}
      <nav aria-label="DOCK" data-surface="window" className="dock-plate frame bg-sun-pale">
        {/* A game behind the site (games/GameBackground.tsx): its name and its close key, while one runs. */}
        <GameTile mark={pixel('arcade')} />
        {/* VISITOR (SPEC-visitor-operator.md): the four places in plain words and the way to everything, in place of the row. */}
        {simple ? <VisitorRow hidden={hidden} accountOpen={open.account} /> : null}
        {shown.map((def) => {
          const on = lit(def.key);
          if (def.key === 'room') {
            const folded = watch.collapsed ? room.folded : null;
            const word = folded === null ? null : folded.live ? folded.state : 'ENDED';
            const tip = folded !== null ? `ROOM: BACK TO THE ROOM${folded.live ? '' : ' (ENDED)'}: ${folded.label}` : 'ROOM: YOUR ROOM, THE SCREEN, THE QUEUE AND WHO IS HERE';
            return (
              <Tile
                key={def.key}
                def={def}
                on={on}
                onPress={pressOver('room')}
                name={tip}
                hook={folded !== null ? { 'data-room-shelf-key': folded.live ? 'live' : 'ended' } : room.door !== null && !roomOpen ? { 'data-own-room-door': room.door } : {}}
                mark={<ArtMark src={TV_SRC} size={SHELF_MARK} fallback={pixel('room')} />}
                note={word}
                hint={simple ? VISITOR_FOLDED_HINT : undefined}
              />
            );
          }
          if (def.key === 'os') {
            return (
              <Tile
                key={def.key}
                def={def}
                on={on}
                onPress={pressOver('os')}
                name={hidden ? 'OS: BRING BACK THE SITE WINDOW' : 'OS: PUT THE SITE WINDOW AWAY'}
                // `data-restore-window`: the globe key's hook, while the window is away.
                hook={hidden ? { 'data-restore-window': '' } : {}}
                mark={<ArtMark src={GLOBE_SRC} size={SHELF_MARK} fallback={pixel('os')} />}
              />
            );
          }
          if (def.key === 'player') {
            const word = player.folded ? (player.streamOn ? 'STREAM' : playing ? 'PLAYING' : null) : null;
            return (
              <Tile
                key={def.key}
                def={def}
                on={on}
                onPress={press.player}
                name={player.folded ? `PLAYER: OPEN THE ${player.streamOn ? 'STREAM' : 'MUSIC'} BAR` : 'PLAYER: FOLD THE BAR AWAY'}
                tileRef={playerTile}
                hint={simple ? VISITOR_FOLDED_HINT : undefined}
                // In a room the folded player wiggles, as its tile did, until pointed at.
                wiggle={player.folded && player.inRoom}
                mark={player.streamOn ? <ArtMark src={TV_SRC} size={SHELF_MARK} fallback={pixel('room')} /> : drawnOrPixel('player')}
                note={word}
              />
            );
          }
          // A window's button says which of the three it is: shut (its word), open, or folded away.
          const away = folded.has(def.key);
          const windowed = def.key in open || def.key === 'modules';
          const name = away ? `${def.label}: FOLDED AWAY, PRESS TO BRING IT BACK` : windowed && on ? `${def.label}: OPEN, PRESS TO FOLD IT AWAY` : def.label;
          return <Tile key={def.key} def={def} on={on} folded={away} onPress={pressOver(def.key)} name={name} mark={drawnOrPixel(def.key)} />;
        })}
        {simple ? <FullDesktopKey /> : null}
        {!simple && newcomerHere ? <SimpleDesktopKey /> : null}
        {/* THE FOOT HIDES (Luke, 2026-12-22; `foot-hide.ts`): the arrow says which way a press sends the dock and the player bar.
            A text arrow like the top bar's, not a tile: it is the dock's own switch, not a thing it opens. */}
        <button
          type="button"
          onClick={() => setFootHides(!footHiding, true)}
          aria-pressed={footHiding}
          aria-label={footHiding ? 'DOCK AND PLAYER BAR: STAY ON THE BOTTOM EDGE' : 'DOCK AND PLAYER BAR: HIDE UNTIL THE POINTER RESTS ON THE BOTTOM EDGE'}
          title={footHiding ? 'STAY: KEEP THE DOCK AND THE PLAYER BAR HERE' : 'HIDE: THE DOCK AND THE PLAYER BAR GO UNTIL YOU REST THE POINTER ON THE BOTTOM EDGE'}
          className="dock-hide key text-label"
          data-dock-hide={footHiding ? 'hides' : 'stays'}
          {...explain(
            footHiding ? 'Keeps the dock and the player bar standing on the bottom edge again.' : 'Puts the dock and the player bar away. Rest the pointer on the very bottom edge of the screen for a moment and they come back up.',
            'The same switch as DOCK AND PLAYER BAR in PREFERENCES. Hidden, they take no room from the windows, and nothing rises while a video is fullscreen. Kept in this browser.',
          )}
        >
          {footHiding ? '▲' : '▼'}
        </button>
      </nav>
    </div>
  );
}

const FOLDED_HINT = 'Its window is folded away: pressing it brings it back as you left it.';

/** What EXPLAIN adds on the PLAYER and ROOM that stand in VISITOR only while something is folded away. */
const VISITOR_FOLDED_HINT = 'It stands here only while there is something folded away to bring back.';

/** VISITOR's four tiles wear marks the dock already has; COMIC borrows MODULES' four panes, which read as a comic page. */
const VISITOR_MARKS: Record<VisitorPlaceId, DockKey> = { comic: 'modules', board: 'forum', rooms: 'room', you: 'account' };

/**
 * VISITOR's four places. A component of its own so that nothing it asks for (the router, the sign-in) is asked while the
 * full row is drawn.
 */
function VisitorRow({ hidden, accountOpen }: { hidden: boolean; accountOpen: boolean }) {
  const visitor = useVisitorPlaces();
  return (
    <>
      {VISITOR_PLACES.map((place) => (
        <Tile
          key={place.id}
          def={{ key: `visitor-${place.id}`, label: place.label, what: VISITOR_WHAT[place.id] }}
          on={!hidden && (visitor.isOn(place) || (place.id === 'you' && accountOpen))}
          onPress={() => {
            showSite();
            visitor.press(place);
          }}
          name={place.label}
          mark={pixel(VISITOR_MARKS[place.id])}
          hint="Every page and the rest of the desktop are one press away: FULL DESKTOP."
          litHint="You are there now."
        />
      ))}
    </>
  );
}

/**
 * The way back, at the end of the full row, for a browser that arrived as a newcomer and is not signed in: the MODE row is in
 * PREFERENCES, which needs an account (coordinator, 2026-12-22: "a one-way door isn't what Luke agreed to"). A component of
 * its own so that the sign-in is asked for only where it may be drawn.
 */
function SimpleDesktopKey() {
  const { status } = useAuth();
  if (status !== 'anonymous') return null;
  return (
    <button
      type="button"
      onClick={() => chooseMode('visitor')}
      className="dock-full key text-label"
      data-visitor-simple
      {...explain('Brings back the simple desktop: COMIC, BOARD, ROOMS and YOU.', 'Everything else is put away, never removed. FULL DESKTOP brings it back.')}
    >
      [ SIMPLE DESKTOP ]
    </button>
  );
}

/** The end of VISITOR's row: the way to everything. */
function FullDesktopKey() {
  return (
    <button
      type="button"
      onClick={() => chooseMode('operator')}
      className="dock-full key text-label"
      data-visitor-full
      {...explain('Brings the whole desktop: every page on the bar, the side panel and the full row of buttons here.', 'PREFERENCES has a MODE row to come back to this simple one.')}
    >
      [ FULL DESKTOP ]
    </button>
  );
}

function Tile({
  def,
  on,
  onPress,
  name,
  mark,
  note = null,
  hook = {},
  tileRef,
  wiggle = false,
  folded = false,
  hint = 'The buttons on this dock are chosen in MODULES, under DOCK.',
  litHint = 'Its window is open now: pressing it again folds it away.',
}: {
  def: { key: string; label: string; what: string };
  on: boolean;
  onPress: () => void;
  /** Its accessible name: the full word first, then what a press does where that says more. */
  name: string;
  mark: ReactNode;
  /** A second word under the label: PLAYING, STREAM, LIVE... */
  note?: string | null;
  /** The old keys' `data-*` hooks, on the wrapper as they were. */
  hook?: Record<string, string>;
  tileRef?: Ref<HTMLButtonElement>;
  wiggle?: boolean;
  /** Its window is folded away: the mark under it is a broken bar. */
  folded?: boolean;
  /** The second line EXPLAIN gives while the button's window is shut, and while it is lit. */
  hint?: string;
  litHint?: string;
}) {
  return (
    <span className="dock-slot" data-dock-slot={def.key} {...hook}>
      <button
        ref={tileRef}
        type="button"
        onClick={onPress}
        aria-label={name}
        aria-pressed={on}
        title={name}
        data-dock-key={def.key}
        className={`dock-tile frame${wiggle ? ' animate-wiggle hover:animate-none' : ''}`}
        {...explain(def.what, folded ? FOLDED_HINT : on ? litHint : hint)}
      >
        <span aria-hidden="true" className="dock-mark">
          {mark}
        </span>
        <span aria-hidden="true" className="dock-word">
          {note ?? def.label}
        </span>
      </button>
      <span aria-hidden="true" className="dock-lit" data-on={folded ? 'folded' : on ? 'true' : undefined} />
    </span>
  );
}
