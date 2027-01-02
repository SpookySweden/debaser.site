'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from './AuthProvider';
import { useForum } from './ForumProvider';
import SidebarComms from './SidebarComms';
import SidebarProfile from './SidebarProfile';
import UserDirectory from './UserDirectory';
import { gamesOn, gamesOnServer, subscribeToGamesOn } from '../lib/games/games-on';
import { ARCADE_KEY_SHOWN, SIDE_ARCADE, SIDE_GAMES, SIDE_DESK, SIDE_DOWNLOADS, SIDE_HISTORY, SIDE_MUSIC, SIDE_QUEUES } from './SiteNav';
import type { NavItem } from './SiteNav';
import {
  arcadeAddressSpentByClose,
  arcadeWindowState,
  subscribeToArcadeWindow,
  toggleArcade,
} from '../lib/games/arcade-window';
import {
  musicAddressSpentByClose,
  musicScreenForHref,
  musicWindowState,
  subscribeToMusicWindow,
  toggleMusic,
} from '../lib/audio/music-window';
import {
  queueWindowState,
  queuesAddressSpentByClose,
  subscribeToQueueWindow,
  toggleQueues,
} from '../lib/audio/queue-window';
import type { AccountUser } from '../lib/auth/types';
import { deskWindowServerState, deskWindowState, subscribeToDeskWindow, toggleDesk } from '../lib/desk/desk-window';
import { historyAddressSpentByClose, historyWindowServerState, historyWindowState, subscribeToHistoryWindow, toggleHistory } from '../lib/history/history-window';
import { downloadsAddressSpentByClose, downloadsWindowServerState, downloadsWindowState, subscribeToDownloadsWindow, toggleDownloads } from '../lib/downloads/downloads-window';
import { useDownloadBadge } from '../lib/downloads/use-download-badge';
import { TITLE_BAR_BUTTON, TITLE_BAR_INACTIVE } from '../lib/ui/controls';
import { pagePanelOpen, setPagePanelOpen, subscribeToPagePanel } from '../lib/ui/side-panel-page';
import {
  marksFor,
  menuMove,
  openHomeForNow,
  panelWidth,
  placeServerSnapshot,
  placeSnapshot,
  pulledIn,
  roomFor,
  setKept,
  setRoom,
  subscribeToPlace,
  whenClosed,
  type Kept,
  type Where,
} from '../lib/ui/side-panel-place';
import { floatLimits, frameBox, useSidePanelDrag } from '../lib/ui/use-side-panel-drag';
import SidePanelCues from './SidePanelCues';
import SidePanelGrip from './SidePanelGrip';
import { ICON_BROWSER, ICON_LEAGUE, ICON_LIVE, ICON_READ, ICON_REMOTE } from '../lib/ui/icons';
import { remoteInMainRoom } from '../lib/watch/main-room-play';
import { useModeration } from './ModerationProvider';
import { WipTag } from './ModulesWindow';
import { explain, explainFrom, NOTE, type Explanation } from '../lib/ui/explain';
import { useWatching } from '../lib/watch/use-watching';
import GoLiveWindow from './GoLiveWindow';
import { openWatch } from '../lib/watch/watch-window';
import Link from 'next/link';
import { MODULES, moduleIsOn } from '../lib/ui/modules';
import { modulesState, serverModules, subscribeToModules } from '../lib/ui/modules-slot';
import { useUnreadRecommendations } from '../lib/recommendations/store';

/**
 * Where the panel remembers whether it is open. Named like the store keys so the
 * browser's storage reads as one set of settings.
 */
const SIDEBAR_STORAGE_KEY = 'debaser.shell.sidebar.v1';

/**
 * The panel's answer, in one place rather than in each window.
 *
 * A tiny store read through `useSyncExternalStore`: it is resolved once on the
 * client, the server renders it open, and React swaps in what the browser
 * remembered after hydration instead of complaining about a mismatch. Writing
 * through `setSidebarOpen` tells every mounted window at once, so collapsing the
 * panel on one page keeps it collapsed on the next.
 */
const listeners = new Set<() => void>();

function readStored(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) !== 'closed';
  } catch {
    // No storage (private mode, blocked cookies): the panel just starts open.
    return true;
  }
}

let open = typeof window === 'undefined' ? true : readStored();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function getSnapshot(): boolean {
  return open;
}

function getServerSnapshot(): boolean {
  return true;
}

function setSidebarOpen(next: boolean): void {
  open = next;

  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? 'open' : 'closed');
  } catch {
    // Storage unavailable: the panel still opens and closes for this session.
  }

  for (const listener of listeners) listener();
}

/**
 * MEDIA's own fold of the panel (Luke, 2026-12-17: "wider, panel folded"): on /media the panel starts folded to its > key and what he
 * chooses there is kept for MEDIA alone, so no other page changes. Folded on the server's draw, so the page never jumps wider on load.
 */
const MEDIA_PANEL_KEY = 'debaser.shell.sidebar.media.v1';
const mediaListeners = new Set<() => void>();

function mediaPanelOpen(): boolean {
  try {
    return window.localStorage.getItem(MEDIA_PANEL_KEY) === 'open';
  } catch {
    return false;
  }
}

function subscribeToMediaPanel(listener: () => void): () => void {
  mediaListeners.add(listener);
  return () => void mediaListeners.delete(listener);
}

function setMediaPanelOpen(next: boolean): void {
  try {
    window.localStorage.setItem(MEDIA_PANEL_KEY, next ? 'open' : 'closed');
  } catch {
    // Storage unavailable: it opens and shuts for this visit only.
  }
  for (const listener of mediaListeners) listener();
}

/** REMOTE, on the shelf of the site's owner only: nobody else is told there is anything to control (SPEC-screens.md). */
function RemoteKey() {
  const { role } = useModeration();
  if (!role.owner) return null;
  return (
    <button type="button" onClick={() => remoteInMainRoom()} aria-haspopup="menu" title="Control one of your machines, in your room" className="key flex w-full cursor-pointer items-center gap-2 px-2 py-1 text-label" data-shelf-remote {...explain('Opens your room on its list of your own machines, to see and control one of them from here.', 'Pick a computer of yours and its screen shows in the room, with your keyboard and mouse working on it. Only the site\'s owner has this key.', 'STILL BEING MADE: PARTS MAY NOT WORK YET.')}>
      <span className="min-w-0 flex-1 truncate text-left">
        [ <span aria-hidden="true">{ICON_REMOTE}</span> REMOTE ]
        <WipTag />
      </span>
    </button>
  );
}

/**
 * One shelf key: a window that opens over wherever the reader is standing.
 *
 * Both keys in the panel's shelf are this, because both are the same thing - a mark, a word, and a
 * switch that says whether the window is up. Writing it once is what keeps them agreeing: a key that
 * gained an `[ ON ]` mark or a hover bump would get it for both, rather than for whichever one
 * somebody remembered.
 *
 * The state it is drawn in is the window's own, handed in rather than read here, so this stays a
 * plain component with no opinion about which window it belongs to.
 */
function ShelfKey({
  item,
  isOpen,
  onPress,
  deskKey = false,
  words,
  badge = null,
}: {
  item: NavItem;
  isOpen: boolean;
  onPress: () => void;
  /** The DESK's key, marked for the first-visit tour and the drives (`data-desk-key`). */
  deskKey?: boolean;
  /** What the key explains on hover while EXPLAIN is on (`../lib/ui/explain.ts`). */
  words: Explanation;
  /** A few words beside the label, where RECOMMENDATIONS shows "n NEW" (DOWNLOADS' running figure, R1204-14). */
  badge?: string | null;
}) {
  return (
    <button
      type="button"
      onClick={onPress}
      data-desk-key={deskKey ? '' : undefined}
      aria-haspopup="dialog"
      aria-pressed={isOpen}
      {...explainFrom(isOpen ? { ...words, what: `Closes the ${item.label} window.` } : words)}
      className={`flex w-full cursor-pointer items-center gap-2 px-2 py-1 text-label ${
        isOpen
          ? 'key key-fill [--key-fill:var(--color-ink)] text-paper'
          : 'key'
      }`}
    >
<span className="min-w-0 flex-1 truncate text-left">
        [ <span aria-hidden="true">{item.mark}</span> {item.label} ]
      </span>
      {badge === null ? null : (
        <span className="shrink-0 bg-sun px-1 text-ink-plate" data-shelf-badge>
          {badge}
        </span>
      )}
    </button>
  );
}

/** The DOWNLOADS key, with a running download's figure beside its word (R1204-14). Signed-in members only, like the key. */
function DownloadsKey({ userId, isOpen, onPress }: { userId: string; isOpen: boolean; onPress: () => void }) {
  const badge = useDownloadBadge(userId);
  return (
    <ShelfKey
      item={SIDE_DOWNLOADS}
      isOpen={isOpen}
      onPress={onPress}
      badge={badge}
      words={{ what: 'Opens DOWNLOADS, the list of what you downloaded through the site in this browser.', why: 'Fetch a file again, or clear a line (never the file on your computer). While the site is making a file, the key shows how far it has got. Ctrl+J opens it too. Press again to close it.' }}
    />
  );
}

/**
 * RECOMMENDATIONS, under the arcade (SPEC-recommendations.md, Luke 2026-11-10): shown only while the module is ticked on in
 * MODULOS (it starts off), with [ n NEW ] while something sent to you is unopened. A page, so a link.
 */
function RecommendationsKey({ me }: { me: string | null }) {
  const choices = useSyncExternalStore(subscribeToModules, modulesState, serverModules);
  const def = MODULES.find((module) => module.key === 'recommendations');
  const on = def !== undefined && moduleIsOn(def, choices);
  const unread = useUnreadRecommendations(me, on);
  if (!on) return null;
  return (
    <Link href="/recommendations" className="key flex w-full cursor-pointer items-center gap-2 px-2 py-1 text-label" {...explain('Goes to RECOMMENDATIONS: the things people have sent you, and the ones posted for everyone.', 'A queue of picks from people you know, to watch, read or listen to when you have time. The NEW mark counts what was sent to you and not opened yet.')}>
      <span className="min-w-0 flex-1 truncate text-left">[ RECOMMENDATIONS ]</span>
      {unread > 0 ? <span className="shrink-0 bg-ena px-1 text-ink-bar">{unread} NEW</span> : null}
    </Link>
  );
}

/**
 * GO LIVE in one press, above the arcade (Luke, 2026-11-03): the same empty room CYTUBE's GO LIVE opens
 * (`goLiveEmpty`), black screen and all, so the two cannot drift. Already hosting a live room: back to it,
 * never a second one. Accounts only, as on CYTUBE.
 *
 * One press rather than the board's usual two, on Luke's word: nothing plays until the host picks
 * something on the black screen. The press does file the room's board thread at once.
 */
function GoLiveKey({ user }: { user: AccountUser }) {
  const forum = useForum();
  const watching = useWatching(user.id);
  const [asking, setAsking] = useState(false);
  const hosting = watching !== null && watching.hosting ? watching.roomId : null;

  function goLive() {
    if (hosting !== null) openWatch({ kind: 'room', roomId: hosting });
    else setAsking(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={goLive}
        data-side-go-live={hosting === null ? 'new' : 'back'}
        {...(hosting === null
          ? explain(
              'Opens GO LIVE: start a room other people can join, to watch and listen together.',
              'First you choose who can join (PRIVATE is picked to start with); nothing starts until you press START there, and nothing plays until you pick something in the room.',
              'ONCE STARTED, PEOPLE YOU LET IN SEE AND HEAR WHAT YOU PLAY.',
            )
          : explain('Goes back to the live room you are hosting.', 'You are still live: people in the room see and hear what you play. Leave or end the room from inside it.', NOTE.others))}
        className="key flex w-full cursor-pointer items-center gap-2 px-2 py-1 text-label"
      >
        <span className="min-w-0 flex-1 truncate text-left">
          [ <span aria-hidden="true">{ICON_LIVE}</span> {hosting === null ? 'GO LIVE' : 'BACK TO YOUR ROOM'} ]
        </span>
      </button>
      {asking ? <GoLiveWindow user={user} createThread={forum.createThread} onClose={() => setAsking(false)} /> : null}
    </>
  );
}

/**
 * The side panel: the profile, the conversations and the directory, on the right.
 *
 * It lives inside the DEBASER_OS window rather than floating beside it, so it
 * shares the title bar and the taskbar with the page and scrolls on its own. On a
 * wide screen it is the only place the visitor needs for the account side of the
 * site - the banner keeps the reading tabs, and the phone gets the profile picture
 * at the top instead (see ./ProfileControl.tsx).
 *
 * Collapsed, it leaves a rail with the button that brings it back.
 */
export default function DesktopSidebar({ foldedOnThisPage = false, mediaFold = false }: { foldedOnThisPage?: boolean; /** MEDIA: folded unless he opened it there, kept for MEDIA only. */ mediaFold?: boolean }) {
  const remembered = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const openHere = useSyncExternalStore(subscribeToPagePanel, pagePanelOpen, () => false);
  const mediaOpen = useSyncExternalStore(subscribeToMediaPanel, mediaPanelOpen, () => false);
  // Where the panel is (PANEL-1, `../lib/ui/side-panel-place.ts`). The pages that fold it by themselves fold only a panel that is at
  // HOME: one that is out stays as the reader put it.
  const place = useSyncExternalStore(subscribeToPlace, placeSnapshot, placeServerSnapshot);
  const { settled, kept } = place;
  const out = settled.where !== 'home';
  const homeAnswer = foldedOnThisPage ? openHere : mediaFold ? mediaOpen : remembered;
  const isOpen = out ? !settled.collapsed : homeAnswer && !settled.homeFolded;
  const setOpen = foldedOnThisPage ? setPagePanelOpen : mediaFold ? setMediaPanelOpen : setSidebarOpen;
  // Coming back to the page finds it folded again.
  useEffect(() => {
    if (!foldedOnThisPage) return;
    return () => setPagePanelOpen(false);
  }, [foldedOnThisPage]);
  /** The key on the HOME strip. Where an ATTACHED panel has no room it opens the panel there for now, whatever is kept. */
  const openHome = useCallback(() => {
    setOpen(true);
    if (settled.homeFolded) openHomeForNow();
  }, [setOpen, settled.homeFolded]);
  const aside = useRef<HTMLElement | null>(null);
  /** What a move does to what is kept; HOME's own answer is the old key, on this page's store too. */
  const land = useCallback(
    (result: { kept: Kept; homeOpen: boolean | null }) => {
      setKept(result.kept);
      if (result.homeOpen === null) return;
      setSidebarOpen(result.homeOpen);
      setOpen(result.homeOpen);
    },
    [setOpen],
  );
  const { lifting, handlers } = useSidePanelDrag({ settled, kept, apply: land });
  const moveTo = useCallback(
    (where: Where) => {
      const from = aside.current?.getBoundingClientRect();
      const { top, floor } = floatLimits();
      const box = from === undefined ? { x: 0, y: top, w: panelWidth(window.innerWidth), h: 400 } : { x: from.left, y: from.top, w: from.width, h: from.height };
      land(menuMove(kept, where, box, { w: window.innerWidth, h: window.innerHeight }, top, floor));
    },
    [kept, land],
  );
  const foldHere = useCallback(() => {
    if (out) setKept({ ...kept, collapsed: !kept.collapsed });
    else setOpen(false);
  }, [out, kept, setOpen]);
  const closeHere = useCallback(() => land(whenClosed(kept)), [kept, land]);

  // The marks on <html> the stylesheet places the panel by (the boot script writes the same before the first paint). A floating
  // box is pulled onto the screen as the other windows are, whatever size the browser has become.
  const [screenTick, setScreenTick] = useState(0);
  useEffect(() => {
    const onResize = () => setScreenTick((tick) => tick + 1);
    window.addEventListener('resize', onResize);
    // The player bars change the room at the foot (a second bar, a taller one) without the browser resizing: a floating panel is pulled
    // clear of them then too. Only their own marks count, not the panel's own (it writes `--sp-*` to the same place).
    const root = document.documentElement;
    const reserves = () => ['--top-bar', '--bottom-bar', '--music-top', '--start-bar', '--stream-box'].map((name) => root.style.getPropertyValue(name)).join('|');
    let last = reserves();
    const watcher = new MutationObserver(() => {
      const now = reserves();
      if (now === last) return;
      last = now;
      setScreenTick((tick) => tick + 1);
    });
    watcher.observe(root, { attributes: true, attributeFilter: ['style'] });
    return () => {
      window.removeEventListener('resize', onResize);
      watcher.disconnect();
    };
  }, []);
  useLayoutEffect(() => {
    if (place === placeServerSnapshot()) return;
    const root = document.documentElement;
    const marks = marksFor(settled, kept);
    if (marks.place === null) {
      root.removeAttribute('data-panel-place');
      root.removeAttribute('data-panel-collapsed');
      for (const name of ['--sp-x', '--sp-y', '--sp-w', '--sp-h']) root.style.removeProperty(name);
      return;
    }
    root.setAttribute('data-panel-place', marks.place);
    if (marks.collapsed) root.setAttribute('data-panel-collapsed', '');
    else root.removeAttribute('data-panel-collapsed');
    if (marks.box === null) {
      for (const name of ['--sp-x', '--sp-y', '--sp-w', '--sp-h']) root.style.removeProperty(name);
      return;
    }
    const { top, floor } = floatLimits();
    const drawn = pulledIn(marks.box, { w: window.innerWidth, h: window.innerHeight }, top, floor);
    root.style.setProperty('--sp-x', `${drawn.x}px`);
    root.style.setProperty('--sp-y', `${drawn.y}px`);
    root.style.setProperty('--sp-w', `${drawn.w}px`);
    root.style.setProperty('--sp-h', `${drawn.h}px`);
  }, [place, settled, kept, screenTick]);

  // A page with no panel carries none of its marks (the boot script writes them on every page, from the first frame).
  useLayoutEffect(() => {
    return () => {
      const root = document.documentElement;
      root.removeAttribute('data-panel-place');
      root.removeAttribute('data-panel-collapsed');
      root.removeAttribute('data-panel-slide');
      for (const name of ['--sp-x', '--sp-y', '--sp-w', '--sp-h']) root.style.removeProperty(name);
    };
  }, []);

  // Whether there is room for the panel beside the window, on each side: measured on the window, as the screen and the window change.
  useEffect(() => {
    const measure = () => setRoom(roomFor(frameBox(), { w: window.innerWidth, h: window.innerHeight }, panelWidth(window.innerWidth)));
    measure();
    window.addEventListener('resize', measure);
    const frame = document.querySelector('[data-site-window="frame"]');
    const watcher = frame === null || typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    if (frame !== null) watcher?.observe(frame);
    return () => {
      window.removeEventListener('resize', measure);
      watcher?.disconnect();
    };
  }, []);

  // Leaving its spot open, the page takes the panel's width at once, with one short slide (the stylesheet drops it under reduced motion).
  const wasHomeOpen = useRef(false);
  useEffect(() => {
    if (place === placeServerSnapshot()) return; // The first draw on the way to hydration is not a move.
    const homeOpenNow = !out && isOpen;
    const root = document.documentElement;
    if (wasHomeOpen.current && out) {
      root.setAttribute('data-panel-slide', '');
      window.setTimeout(() => root.removeAttribute('data-panel-slide'), 220);
    }
    wasHomeOpen.current = homeOpenNow;
  }, [place, out, isOpen]);
  const musicState = useSyncExternalStore(subscribeToMusicWindow, musicWindowState, musicWindowState);
  const musicOpen = musicState.open;
  const arcadeState = useSyncExternalStore(subscribeToArcadeWindow, arcadeWindowState, arcadeWindowState);
  const arcadeOpen = arcadeState.open;
  /** GAMES, for who asked for it (`../lib/games/games-on.ts`). */
  const games = useSyncExternalStore(subscribeToGamesOn, gamesOn, gamesOnServer);
  const queueState = useSyncExternalStore(subscribeToQueueWindow, queueWindowState, queueWindowState);
  const queuesOpen = queueState.open;
  const historyOpen = useSyncExternalStore(subscribeToHistoryWindow, historyWindowState, historyWindowServerState).open;
  const deskOpen = useSyncExternalStore(subscribeToDeskWindow, deskWindowState, deskWindowServerState).open;
  const downloadsOpen = useSyncExternalStore(subscribeToDownloadsWindow, downloadsWindowState, downloadsWindowServerState).open;
  const { user, status } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  /**
   * A press on either shelf key: opening when shut, closing when open.
   *
   * Both keys are *switches*, not links - they sit on the screen their window is drawn over, so a
   * reader who has finished with one presses the same key again rather than hunting for the window's
   * `[ X CLOSE ]`. They work through the same shape here so they cannot drift apart: take the
   * address, ask the window whether it was open, toggle, and spend the address if it was.
   *
   * The address is read off `window.location` rather than through `useSearchParams`, and that is
   * deliberate: `useSearchParams` opts the whole page out of static prerendering, which is a cost the
   * sidebar should not impose on every screen for a value it only wants at the moment of a press. A
   * click handler runs in the browser by definition, so the address is right there to read.
   *
   * Spending it matters because both keys open their window by *following* an address
   * (`/forum?music=1`, `/forum?arcade=1`). Leave that in the URL and the shut window disagrees with
   * where the reader is - and the window's own effect reads the address again and opens the thing
   * straight back up. The two `*AddressSpentByClose` questions answer it for all four arcade
   * addresses and both archive ones.
   */
  const pressShelf = useCallback(
    (wasOpen: boolean, spentByClose: (search: string) => boolean, toggle: () => void) => {
      const asked = window.location.search;

      toggle();

      if (wasOpen && spentByClose(asked)) router.replace(pathname);
    },
    [pathname, router],
  );

  /**
   * The panel's MUSIC key.
   *
   * It opens the screen `SIDE_MUSIC.href` names - the reader's *own* music, `LIBRARY_HREF` - rather
   * than the archive, and it asks the href instead of hardcoding the screen so the two cannot drift.
   * That drift is exactly what was wrong here: `SIDE_MUSIC` has pointed at `LIBRARY_HREF` since the
   * personal screen existed, `Temp/check-music-library.cjs` asserts it, and this press went on opening
   * the archive because it called `toggleMusic()` with no argument. A key whose label, href and
   * behaviour are three separate statements will eventually disagree; there are two now, and one of them
   * is derived.
   *
   * The archive is still one press away and is not orphaned: the Start menu's MUSIC shelf, a post's
   * `♪ MP3` plate and a track's tag badge all link at `MUSIC_HREF`, and the window's own tab strip
   * switches between the two screens without closing.
   */
  const pressMusic = useCallback(
    () => pressShelf(musicWindowState().open, musicAddressSpentByClose, () => toggleMusic(musicScreenForHref(SIDE_MUSIC.href))),
    [pressShelf],
  );

  const pressArcade = useCallback(
    () => pressShelf(arcadeWindowState().open, arcadeAddressSpentByClose, toggleArcade),
    [pressShelf],
  );

  /**
   * The panel's QUEUES key.
   *
   * The same shape as the other two, and the same reason: `toggleQueues` with no argument opens
   * whichever tab the window last had, which is what a key that says QUEUES and nothing more should do.
   * A reader who wants a *particular* tab gets it from a link - a post's plate, a track's tag - and those
   * carry the tab in the address (`app/lib/audio/queue-window.ts`).
   */
  const pressQueues = useCallback(
    () => pressShelf(queueWindowState().open, queuesAddressSpentByClose, () => toggleQueues()),
    [pressShelf],
  );

  /** The panel's HISTORY key (SPEC-history.md): the same switch as QUEUE's, for the log window. */
  const pressHistory = useCallback(() => pressShelf(historyWindowState().open, historyAddressSpentByClose, toggleHistory), [pressShelf]);
  /** The panel's DOWNLOADS key (SPEC-downloads-playlists.md part 4): the same switch, for the downloads window. */
  const pressDownloads = useCallback(() => pressShelf(downloadsWindowState().open, downloadsAddressSpentByClose, toggleDownloads), [pressShelf]);
  // Never `replace(pathname)` here: the DESK spends only `?desk=1` itself when it shuts (DeskWindow.tsx), so the board keeps
  // its tab and tags.
  const pressDesk = useCallback(() => pressShelf(deskWindowState().open, () => false, toggleDesk), [pressShelf]);


  const tab = settled.where.startsWith('attached') && settled.collapsed;

  if (!isOpen && !out && foldedOnThisPage) {
    // The one key that brings it back, as big as the rail itself.
    return (
      <button
        type="button"
        onClick={openHome}
        title="Open the side panel (\\)"
        {...explain('Opens the side panel again: your profile, the shelf, comms and the directory.', 'Folded away on this page to give the page more room. The backslash key (\\) does the same.')}
        className="hidden w-7 shrink-0 cursor-pointer items-center justify-center border-l-line border-ink bg-sun-pale text-title font-bold text-ink [writing-mode:vertical-rl] hover:bg-ink hover:text-paper md:flex"
      >
        [ SIDE PANEL ]
      </button>
    );
  }

  if (!isOpen && !out) {
    return (
      <div className="hidden w-7 shrink-0 flex-col items-center gap-2 border-l-line border-ink bg-sun-pale py-2 md:flex">
        <button type="button" onClick={openHome} title="Open the side panel" className={TITLE_BAR_BUTTON} {...explain('Opens the side panel again: your profile, the shelf, comms and the directory.', 'You folded it away for more room. It stays the way you leave it on every page.')}>
          {'<'}
        </button>
        <span className="text-label font-bold text-ink [writing-mode:vertical-rl]">SIDE PANEL</span>
      </div>
    );
  }

  return (
    // `w-72` on a wide screen, `w-60` on a tablet: 288px is comfortable beside a 1280px feed and a
    // third of a 700px one. Both the rail and the panel open from `md`, not `lg` - below `md` the
    // phone rule holds (the picture in the title bar is the only door), and from `md` the archive and
    // the arcade would otherwise be unreachable, since `SiteNav`'s keys do not carry them.
    <>
      {/* While it is carried from its spot, a blank of its width keeps the page where it is until it lands. */}
      {lifting !== null && lifting.fromHome ? <div aria-hidden="true" data-side-panel-spot className="hidden w-60 shrink-0 md:block lg:w-72" /> : null}
      {lifting === null ? null : <SidePanelCues lifting={lifting} />}
    <aside
      ref={aside}
      className={`${out || lifting !== null ? 'frame' : 'border-l-line border-ink'} hidden shrink-0 flex-col bg-sun-pale md:flex ${tab ? 'w-7' : 'w-60 lg:w-72'}`}
      data-side-panel
      data-side-panel-in={settled.where}
      data-surface={out || lifting !== null ? 'window' : undefined}
    >
      {tab ? (
        // ATTACHED and folded: a slim tab stuck to the window's edge; pressing it opens the panel again.
        <button
          type="button"
          onClick={foldHere}
          title="Open the side panel"
          aria-label="Open the side panel"
          className="flex-1 cursor-pointer text-title font-bold text-ink [writing-mode:vertical-rl] hover:bg-ink hover:text-paper"
          {...explain('Opens the side panel again: your profile, the shelf, comms and the directory.', 'It stays stuck to this edge of the window. The x on its title line puts it back in its spot.')}
        >
          [ SIDE PANEL ]
        </button>
      ) : (
        <SidePanelGrip
          where={settled.where}
          folded={settled.where === 'floating' && settled.collapsed}
          room={place.room}
          handlers={handlers}
          onMove={moveTo}
          onFold={foldHere}
          onClose={closeHere}
        />
      )}

      {tab || (settled.where === 'floating' && settled.collapsed) ? null : (
      <div className="flex-1 space-y-2 overflow-y-auto p-2">
        <SidebarProfile />

        {/* The shelf: the two windows that open *over* wherever the reader is standing.
            `◄►` and `♪` used to sit in the header band with the page keys, which put them in a row of
            places you *go* while they are really windows you open where you are - and it put them as
            far from the player bar `♪` controls as the window allows. They are here instead, under the
            profile: two keys, at the thumb-end of the panel rather than mixed into a row of pages.

            They are buttons, not links, because a second press must shut what the first opened. Both
            keep the address they open by (`/forum?arcade=1`, `/forum?music=1`), so a copied link and a
            middle-click still work - and so the Start menu's shelves, a post's plates and the bell's
            invitation, which are *links* into the same two windows, are unaffected. See `SIDE_ARCADE`
            and `SIDE_MUSIC` in ./SiteNav.tsx. */}
        <section data-tour="shelf">
          {/* No count beside the name: the three keys under it are the count. */}
          <div className={TITLE_BAR_INACTIVE}>
            <span>SHELF</span>
          </div>

          <div className="space-y-1 p-2">
            {user === null ? null : <GoLiveKey user={user} />}
            {/* The arcade's key is off the screen, its code kept (Luke, 2026-11-14; `ARCADE_KEY_SHOWN` in ./SiteNav.tsx). */}
            {games ? <ShelfKey item={SIDE_GAMES} isOpen={arcadeOpen} onPress={pressArcade} words={{ what: 'Opens GAMES: CYCLICAL OMEGA, ROUNDS and two small games.', why: 'A game you choose becomes the background of the site until you close it. Press again to close this window.' }} /> : null}
            {ARCADE_KEY_SHOWN && !games ? <ShelfKey item={SIDE_ARCADE} isOpen={arcadeOpen} onPress={pressArcade} words={{ what: 'Opens the ARCADE window, the site\'s two-player games.', why: 'Play someone on the site, or answer a challenge. It opens over the page you are on. Press again to close it.' }} /> : null}
            {/* READ, the reader's page (Luke, 2026-11-14: moved here from the top bar, where it is an off-by-default module). It wears a
                book, a text character like its neighbours' marks (Luke, 2026-11-14: "give the 'read' button a book icon"). */}
            <Link href="/read" className="key flex w-full cursor-pointer items-center gap-2 px-2 py-1 text-label" {...explain('Goes to READ, your books in the site\'s own e-reader.', 'Open books found on MEDIA, or your own PDF and EPUB files, which stay in this browser and are never uploaded.')}>
              <span className="min-w-0 flex-1 truncate text-left">
                [ <span aria-hidden="true">{ICON_READ}</span> READ ]
              </span>
            </Link>
            {/* LEAGUEBOT (SPEC-leaguebot.md, Luke's 10A+B): on the shelf for everyone, as well as its top-bar key in MODULOS. */}
            <Link href="/leaguebot" className="key flex w-full cursor-pointer items-center gap-2 px-2 py-1 text-label" {...explain('Goes to LEAGUEBOT, League of Legends stats, scouting and advice.', 'Look up a player\'s matches and champions, size up a game in progress, and get tips from your own play.', 'STILL BEING MADE: PARTS MAY NOT WORK YET.')}>
              <span className="min-w-0 flex-1 truncate text-left">
                [ <span aria-hidden="true">{ICON_LEAGUE}</span> LEAGUEBOT ]
              </span>
            </Link>
            {/* BROWSER and REMOTE (Luke, 2026-11-23: "Add remote control and a browser button to the shelf, mark both as wip"). BROWSER is
                its page; REMOTE is the owner's alone, as it is in a room, and opens their room on its list of machines. */}
            <Link href="/browser" className="key flex w-full cursor-pointer items-center gap-2 px-2 py-1 text-label" data-shelf-browser {...explain('Goes to BROWSER, the DEBASER SEEING MACHINE: other websites opened inside the site, in its own look.', 'Type an address or a search and press GO. A page is only fetched when you ask, and nothing of it is kept unless you capture it.', 'STILL BEING MADE: PARTS MAY NOT WORK YET.')}>
              <span className="min-w-0 flex-1 truncate text-left">
                [ <span aria-hidden="true">{ICON_BROWSER}</span> BROWSER ]
                <WipTag />
              </span>
            </Link>
            <RemoteKey />
            <RecommendationsKey me={user?.id ?? null} />
            <ShelfKey item={SIDE_MUSIC} isOpen={musicOpen} onPress={pressMusic} words={{ what: 'Opens MY MUSIC, the window with your own music: what you liked, and the lists you made.', why: 'Play and sort your music while the page stays where it is. Every music file on the site is in FILES. Press again to close it.' }} />
            <ShelfKey item={SIDE_QUEUES} isOpen={queuesOpen} onPress={pressQueues} words={{ what: 'Opens the QUEUE window: your queue, your playlists, and RADI-OH.', why: 'The QUEUE tab is your own room\'s queue: search, add, reorder and take things out. PLAYLISTS are queues you saved; RADI-OH is what you played lately. Press again to close it.' }} />
            <ShelfKey item={SIDE_HISTORY} isOpen={historyOpen} onPress={pressHistory} words={{ what: 'Opens HISTORY, the log of what you played, how it reached you, and when.', why: 'Find something you heard or watched again: press a line to see more, or jump back in where you left off. Only you see it. Press again to close it.' }} />
            {/* DOWNLOADS (R1201-44): signed-in members only, like the downloads themselves (decision 1). */}
            {user === null || status !== 'signed-in' ? null : <DownloadsKey userId={user.id} isOpen={downloadsOpen} onPress={pressDownloads} />}
            {/* DESK (Luke, 2026-11-21: "have the desk be accessible near where notifications are accessible"): the shelf's last
                key, straight above the COMMS line that carries the bell. Signed in only: a visitor has no desk. */}
            {user === null ? null : <ShelfKey item={SIDE_DESK} isOpen={deskOpen} onPress={pressDesk} deskKey words={{ what: 'Opens YOUR DESK: what is waiting for you, gathered in one window.', why: 'Continue reading, replies to you, who is live now, news from people you talk to, and what is waiting for you. Press again to close it.' }} />}
          </div>
        </section>

        <SidebarComms />

        <UserDirectory compact />
      </div>
      )}
    </aside>
    </>
  );
}
