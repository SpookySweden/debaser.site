'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCatalogue } from '../lib/media/catalogue';
import { usePublicProfile } from '../lib/profile/use-public-profile';
import { useNow } from '../lib/ui/use-now';
import { PLATE, PLATE_MAIN } from '../lib/ui/controls';
import { setDockRoomDoor, setDockRoomFolded } from '../lib/ui/dock-live';
import { getWatchRepository } from '../lib/watch/repository';
import { hostPosition, nextQueuePosition, roomIsLive, roomPrivacyLabel, roomShownName } from '../lib/watch/rules';
import { streamBarState, subscribeToStreamBar } from '../lib/watch/stream-bar';
import { guestReturnRoom } from '../lib/watch/guest-return';
import { announceRoomClientChange, hasStoredGuest } from '../lib/watch/room-client';
import { applyLocalChange, peekRoom, useWatchRoom } from '../lib/watch/use-watch-room';
import {
  collapseWatch,
  expandWatch,
  leaveRoom,
  noteRoomWindowOpen,
  openWatch,
  roomWindowWasOpen,
  subscribeToWatchWindow,
  watchWindowServerState,
  GUESTS_BY_LINK,
  isJoinSecret,
  joinAskedFromSearch,
  watchFocusFromSearch,
  watchWindowState,
} from '../lib/watch/watch-window';
import PopoutWindow from './PopoutWindow';
import { useAuth } from './AuthProvider';
import { useRoomIdentity } from './use-room-identity';
import DockWindow from './DockWindow';
import { isPhonePath } from '../lib/phone/paths';
import { useLedgeHeadroom } from '../lib/companion/use-ledge-headroom';
import GuestNameForm from './GuestNameForm';
import RoomDoor from './RoomDoor';
import WatchRoom from './WatchRoom';
import { closeFloating, floatingState, roomScreenOf, subscribeToFloating } from '../lib/ui/floating-player';
import { answerPlayAsk, playAskState, playInMainRoomLeaving, subscribeToPlayAsk } from '../lib/watch/main-room-play';
import { noteComeBack, ownRoomState, subscribeToOwnRoom } from '../lib/watch/own-room-client';
import { noteRoomStart } from '../lib/watch/room-start';
import { fitRoom, roomFitShape, subscribeToRoomFit } from '../lib/watch/room-fit';
import { noRoomDevicesOffer, roomDevicesOffer, subscribeToRoomDevices } from '../lib/watch/room-devices-key';
import { setRoomChatFolded, setRoomCogTarget, setRoomTitleTarget, useRoomChatFolded, useRoomChatNew } from '../lib/watch/room-title-keys';
import { ROOM_TITLE_KEY, ROOM_TITLE_KEY_PRESSED } from '../lib/watch/room-frame';
import { askToSaveCanvas } from '../lib/watch/use-room-canvas';
import { explain, NOTE } from '../lib/ui/explain';

/** Large, over the board, like the arcade but bigger: the video is the point (decision 1). */
/** Wide enough to take the screen: the room opens filling it (`fill`), as the video wants all the room it can get. */
const ROOM_SIZE = { w: 2560, h: 1440 };
const ROOM_MIN = { w: 560, h: 420 };
/**
 * A room's window starts smaller than the page, in the upper corner, and `[ □ ]` fills the page with it (Luke, 2026-11-16:
 * "start the your room more smaller not covering the whole web page", "add a third button ... that allows you to resize it
 * to cover the whole page again"). Its layout key is new (`room`, it was `stream`), so a box saved while it filled the
 * screen does not stick.
 */
// Fitted to a 16:9 video (`room-fit.ts`, the picture keeping its room) this settles near 1100x440 on a 1440x900 screen.
const ROOM_START = { w: 920, h: 580 };
/** The `[ _ ]` key's tip on a room's window: folded to its key above the player, nothing floats (Luke, 2026-11-16). */
const FOLD_TIP = 'Fold away to a key above the player (keeps playing)';

/**
 * The stream room, drawn once in `layout.tsx` (SPEC-watch-together.md).
 *
 * It reads the address (`lib/watch/watch-window.ts`) and opens for one of two purposes: an old pre-live
 * address, which now points to CYTUBE (GO LIVE lives there, SPEC-cytube.md), or a room. Closing it is leaving the room; the room itself asks a host first.
 */
export default function WatchWindow() {
  const state = useSyncExternalStore(subscribeToWatchWindow, watchWindowState, watchWindowServerState);
  const search = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const asked = search.toString();
  const { user: account } = useAuth();
  const accountId = account?.id ?? null;
  const ownRoomId = useSyncExternalStore(subscribeToOwnRoom, ownRoomIdNow, noOwnRoom);

  // Back from logging in at the guest window: the room opens again, and the connection a guest was on gives way to the account's (SPEC-guests.md).
  const accountWas = useRef(accountId);
  useEffect(() => {
    if (accountWas.current === accountId) return;
    accountWas.current = accountId;
    if (hasStoredGuest()) announceRoomClientChange();
  }, [accountId]);
  useEffect(() => {
    if (accountId === null) return;
    const room = guestReturnRoom();
    if (room !== null) openWatch({ kind: 'room', roomId: room });
  }, [accountId]);

  useEffect(() => {
    const named = watchFocusFromSearch(asked.length === 0 ? '' : `?${asked}`);
    if (named !== null) openWatch(named);
  }, [asked]);

  /**
   * Leaves the room on screen and spends the address, so the same link opens it again later. Leaving somebody else's room
   * puts you back in your own, as you left it, when that is where you came from (ROOMSYNC; `leaveRoom`).
   */
  const close = useCallback(() => {
    leaveRoom(ownRoomId);
    if (watchFocusFromSearch(asked.length === 0 ? '' : `?${asked}`) !== null) router.replace(pathname);
  }, [asked, pathname, router, ownRoomId]);

  /**
   * Folds the room away to its key above the player (`[ _ ]`), or with its picture floating too (`pip`, `[ PIP ]`), and
   * spends the address the same way, so a link to the room unfolds it again.
   */
  const collapse = useCallback(
    (pip = false) => {
      collapseWatch(pip);
      if (watchFocusFromSearch(asked.length === 0 ? '' : `?${asked}`) !== null) router.replace(pathname);
    },
    [asked, pathname, router],
  );

  return (
    <>
      <WatchWindowBody state={state} ownRoomId={ownRoomId} asked={asked} onPhone={isPhonePath(pathname)} accountId={accountId} close={close} collapse={collapse} onJoined={() => router.replace(pathname)} />
      <PlayAskWindow />
      <OwnRoomComesBack state={state} ownRoomId={ownRoomId} />
    </>
  );
}

function WatchWindowBody({
  state,
  ownRoomId,
  asked,
  onPhone,
  accountId,
  close,
  collapse,
  onJoined,
}: {
  state: ReturnType<typeof watchWindowState>;
  ownRoomId: string | null;
  asked: string;
  /** The phone asks a room's link on a screen of its own (`PhoneJoin.tsx`). */
  onPhone: boolean;
  accountId: string | null;
  close: () => void;
  collapse: (pip?: boolean) => void;
  onJoined: () => void;
}) {
  const ownVisitor = useSyncExternalStore(subscribeToOwnRoom, ownRoomVisitorNow, noOwnRoomVisitor);
  const ownVisitorHost = useSyncExternalStore(subscribeToOwnRoom, ownRoomHostNow, noOwnRoom);
  // A link to somebody's own room (`?join=<secret>`): the way in is asked before any window opens.
  const joining = onPhone ? null : joinAskedFromSearch(asked.length === 0 ? '' : `?${asked}`);
  if (joining !== null) return <JoinByLink key={joining} secret={joining} signedIn={accountId !== null} onDone={onJoined} />;

  // No room window open: your own room's door, whenever it has something on (SPEC-rooms-queues.md, phase 2).
  if (!state.open || state.focus === null) return <OwnRoomDoor />;

  if (state.focus.kind === 'prelive') return <PreLiveWindow mediaItemId={state.focus.mediaItemId} onClose={close} />;

  // Every room, your main room included (SPEC-rooms-perpetual.md): the live room's own window, switched by state. A
  // signed-out visitor's own room too (list 3): it lives in their browser, so it has no link, no chat and nobody else, and
  // GO LIVE asks them to log in; everything else is the same window. (`OwnRoomWindow.tsx`, its old look-alike, is unused.)
  return (
    <RoomWindow
      key={state.focus.roomId}
      roomId={state.focus.roomId}
      mainRoom={state.focus.roomId === ownRoomId}
      visitorHost={ownVisitor && state.focus.roomId === ownRoomId ? ownVisitorHost : null}
      collapsed={state.collapsed}
      pip={state.collapsed && state.pip}
      onCollapse={collapse}
      onLeft={close}
    />
  );
}

/** This browser's note that your own room's window was open or folded, by the room's id (never sent anywhere). */
const ROOM_SHOWN_KEY = 'debaser.site.own-room-shown.v1';
function readShown(): string | null {
  try {
    return window.localStorage.getItem(ROOM_SHOWN_KEY);
  } catch {
    return null;
  }
}
function writeShown(roomId: string | null): void {
  try {
    if (roomId === null) window.localStorage.removeItem(ROOM_SHOWN_KEY);
    else window.localStorage.setItem(ROOM_SHOWN_KEY, roomId);
  } catch {
    // Storage refused (a private window): the room simply does not come back by itself.
  }
}

/**
 * Your own room comes back after a reload as you left it (Luke, 2026-11-16: "the old replacement for the music bar that showed
 * when you collapsed the stream room is gone, i still need that to exist and function same as it did"). Its window open or
 * folded when the page went away: it comes back as it was, open, or folded with its key above the player and its bar along
 * the foot of the screen (Luke, 2026-11-22: "stays open on the screen if it was open"). Paused: nothing starts playing out
 * of sight, and the bar's PLAY or the room's own keys start it again. A live room already comes back by itself
 * (`MusicRoomKeeper.tsx`, so its beat carries on), open or folded by the same note, and is left to that.
 */
function OwnRoomComesBack({ state, ownRoomId }: { state: ReturnType<typeof watchWindowState>; ownRoomId: string | null }) {
  const { read } = useWatchRoom(ownRoomId, { follow: false });
  const shownNow = ownRoomId !== null && state.open && state.focus?.kind === 'room' && state.focus.roomId === ownRoomId;
  /** Whether this page has seen your room's window open: only shutting it after that forgets the note. */
  const seen = useRef(false);
  const tried = useRef<string | null>(null);

  // Remember while it is shown; forget when it is shut after being seen (END ROOM, LEAVE). A reload shuts nothing.
  useEffect(() => {
    if (shownNow) {
      seen.current = true;
      writeShown(ownRoomId);
    } else if (seen.current && !state.open) {
      seen.current = false;
      writeShown(null);
    }
  }, [shownNow, ownRoomId, state.open]);

  // Its window open on screen, not folded: noted, so a reload brings it back open (Luke, 2026-11-22). Folding it, shutting it
  // or going into somebody else's room after that forgets it; the page loading, before anything is open, forgets nothing.
  const openNow = shownNow && !state.collapsed;
  const openSeen = useRef(false);
  useEffect(() => {
    if (openNow) {
      openSeen.current = true;
      noteRoomWindowOpen(ownRoomId);
    } else if (openSeen.current) {
      openSeen.current = false;
      noteRoomWindowOpen(null);
    }
  }, [openNow, ownRoomId]);

  // Once a page: your room read, nothing else open, and the note says it was shown: back, paused, its window open if it was
  // open when the page went away (`roomWindowWasOpen`), folded otherwise.
  useEffect(() => {
    if (ownRoomId === null || read === undefined || read === null || tried.current === ownRoomId) return;
    tried.current = ownRoomId;
    const held = read.room;
    if (readShown() !== ownRoomId || held.id !== ownRoomId || held.endedAt !== null || held.isPublic) return;
    if (watchWindowState().open) return;
    const place = hostPosition(held, Date.now());
    // Paused by its window, and only if no other device of yours is playing it (device-lead.ts): a reload is not a pause for the
    // laptop still playing it.
    if (held.isPlaying) noteComeBack(ownRoomId);
    // The room's new player starts the video where it had got to, not from the top.
    if (held.currentEntryId !== null) noteRoomStart(held.currentEntryId, place);
    openWatch({ kind: 'room', roomId: ownRoomId });
    if (!roomWindowWasOpen(ownRoomId)) collapseWatch();
  }, [ownRoomId, read]);

  return null;
}

const ownRoomVisitorNow = () => ownRoomState().visitor;
const ownRoomHostNow = () => ownRoomState().hostId;
const noOwnRoomVisitor = () => false;

/**
 * You are in somebody else's room and pressed PLAY on a video (SPEC-rooms-perpetual.md, Luke's Q2 A): play it in your
 * own room (you leave theirs), add it to their queue, or cancel.
 */
function PlayAskWindow() {
  const ask = useSyncExternalStore(subscribeToPlayAsk, playAskState, noPlayAsk);
  const { user } = useAuth();
  const [fault, setFault] = useState<string | null>(null);
  if (ask === null) return null;

  const addToTheirs = () => {
    if (user === null) return;
    const theirs = peekRoom(ask.theirRoomId);
    const position = theirs === null ? 0 : nextQueuePosition(theirs.queue);
    // Their room's rules decide where it goes: straight in with a crown, otherwise on your own list there until a crown pulls it in.
    const crowned = theirs !== null && (theirs.room.hostId === user.id || theirs.crowns.some((crown) => crown.userId === user.id));
    const base = { roomId: ask.theirRoomId, addedBy: user.id, position, inQueue: crowned };
    const added = ask.source.link !== undefined ? getWatchRepository().addToQueue({ ...base, link: ask.source.link }) : getWatchRepository().addToQueue({ ...base, mediaItemId: ask.source.mediaItemId });
    void added.then(
      () => {
        applyLocalChange(ask.theirRoomId, { kind: 'refresh' });
        setFault(null);
        answerPlayAsk();
      },
      (failure: unknown) => setFault(failure instanceof Error ? failure.message : 'IT COULD NOT BE ADDED.'),
    );
  };

  return (
    <PopoutWindow
      title="YOU ARE IN SOMEBODY ELSE'S ROOM"
      onClose={() => {
        setFault(null);
        answerPlayAsk();
      }}
      maxWidth="max-w-md"
    >
      <div className="flex flex-col gap-2 p-2 text-label font-bold text-ink" data-play-ask>
        <p>{ask.title.toUpperCase()}</p>
        {fault !== null ? (
          <p className="w-fit bg-bubble-pale px-1 text-ink-bar" role="alert">
            {fault}
          </p>
        ) : null}
        <p className="flex flex-wrap gap-2">
          <button type="button" className={PLATE_MAIN} data-play-ask-mine {...explain('Leaves this room and plays it in your own room instead.', 'You are in someone else\'s room; your own room plays it just for you, or whoever you let in.')} onClick={() => playInMainRoomLeaving(ask.source)}>
            [ PLAY IN YOUR ROOM ]
          </button>
          <button type="button" className={PLATE} data-play-ask-theirs {...explain('Adds it to the queue of the room you are in.', 'It plays there after what is waiting, for everyone in the room.', NOTE.others)} onClick={addToTheirs}>
            [ ADD TO THEIR QUEUE ]
          </button>
          <button
            type="button"
            className={PLATE}
            data-play-ask-cancel
            {...explain('Does neither: nothing is played or added.', 'Closes this question.')}
            onClick={() => {
              setFault(null);
              answerPlayAsk();
            }}
          >
            [ CANCEL ]
          </button>
        </p>
        <p>PLAY IN YOUR ROOM LEAVES THEIRS.</p>
      </div>
    </PopoutWindow>
  );
}
const noPlayAsk = () => null;

/**
 * Joining somebody's own room by its link (Luke, 2026-11-14: "if you have someones link you can still join"). The
 * secret in the address is handed to the database, which answers the room only if it is that room's current link and
 * the person is signed in; the room's window then opens as for any room they belong to. A link that has been
 * refreshed, or was never one, is told so plainly. Either way the address is spent, so the secret does not sit in it.
 */
function JoinByLink({ secret, signedIn, onDone }: { secret: string; signedIn: boolean; onDone: () => void }) {
  // A link cut short on its way is told so at once, whoever opens it: there is nothing to ask the room.
  const whole = isJoinSecret(secret);
  // Somebody who has given a name in the rooms comes in under it (`GUESTS_BY_LINK`).
  const identity = useRoomIdentity();
  const may = signedIn || (GUESTS_BY_LINK && identity !== null && identity.named);
  const [answer, setAnswer] = useState<'asking' | 'dead'>(whole ? 'asking' : 'dead');

  useEffect(() => {
    if (!may || !whole) return;
    let alive = true;
    void getWatchRepository()
      .joinByLink(secret)
      .then(
        (roomId) => roomId,
        () => null,
      )
      .then((roomId) => {
        if (!alive) return;
        if (roomId === null) {
          setAnswer('dead');
          return;
        }
        openWatch({ kind: 'room', roomId });
        onDone();
      });
    return () => {
      alive = false;
    };
    // `onDone` is a new function each render; the join is asked once per secret and sign-in.
  }, [secret, whole, may]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <PopoutWindow title="JOIN A ROOM" onClose={onDone}>
      <div className="flex flex-col gap-2 p-2 text-label font-bold text-ink" data-join-by-link={may || !whole ? answer : 'signed-out'}>
        {!may && whole && GUESTS_BY_LINK ? (
          <>
            <p>SAY WHO YOU ARE, AND YOU ARE IN. IT IS A NAME FOR THIS BROWSER, WITH [GUEST] AFTER IT.</p>
            <GuestNameForm />
            <p>
              <Link href="/account" className="key px-1 py-1 text-label" {...explain('Goes to the ACCOUNT page to log in or make an account.', 'Open the room\'s link again afterwards.')}>
                [ I HAVE AN ACCOUNT ]
              </Link>
            </p>
          </>
        ) : !may && whole ? (
          <p>
            <Link href="/account" className="key px-1 py-1 text-label" {...explain('Goes to the ACCOUNT page to log in or make an account.', 'Joining someone\'s room needs an account. Open the room\'s link again afterwards.')}>
              [ LOG IN ]
            </Link>{' '}
            TO JOIN THIS ROOM. THEN OPEN THE LINK AGAIN.
          </p>
        ) : answer === 'asking' ? (
          <p role="status">ASKING THE ROOM...</p>
        ) : (
          <>
            <p role="alert">THAT LINK DOES NOT WORK ANY MORE. ASK FOR A NEW ONE.</p>
            <p>
              <button type="button" onClick={onDone} className={PLATE} {...explain('Closes this message box.', 'Nothing else changes.')}>
                [ OK ]
              </button>
            </p>
          </>
        )}
      </div>
    </PopoutWindow>
  );
}

const noOwnRoom = () => null;
const ownRoomIdNow = () => ownRoomState().roomId;
const screenOn = () => roomScreenOf(floatingState().entry) !== null;
const noScreenOn = () => false;

/**
 * Your own room's door (Luke's P2: "at any time you can click the pop up above the music player to open the room window like
 * usual"): since THE DOCK (SPEC-dock.md, step 1) the dock's ROOM button is that door, always there. This tells it whether your
 * room has something on, a song or a video, while its window is shut: the button then wears `data-own-room-door="shut"`,
 * the hook the old key above the player wore. Draws nothing.
 */
function OwnRoomDoor() {
  const roomId = useSyncExternalStore(subscribeToOwnRoom, ownRoomIdNow, noOwnRoom);
  const { read } = useWatchRoom(roomId, { follow: false });
  const video = useSyncExternalStore(subscribeToFloating, screenOn, noScreenOn);
  const on = roomId !== null && (video || (read !== undefined && read !== null && read.room.currentEntryId !== null));

  useEffect(() => {
    setDockRoomDoor(on ? 'shut' : null);
    return () => setDockRoomDoor(null);
  }, [on]);
  return null;
}

/**
 * A room folded away (`[ _ ]` or `[ PIP ]`): the dock's ROOM button brings it back (Luke, 2026-11-16: "collapsing the room goes
 * to a small button above the player like before, not PIP"; since SPEC-dock.md step 1 that button is on the dock). This hands
 * it what the room is, in the words its window's badge says (LIVE, PRIVATE, BY LINK; ENDED once it has), and its name. The
 * room plays on meanwhile. Draws nothing.
 */
function FoldedRoomKey({ live, label, state }: { live: boolean; label: string; /** What the room is, as its window's badge says: LIVE, PRIVATE, BY LINK. */ state: string }) {
  useEffect(() => {
    setDockRoomFolded({ live, state, label });
    return () => setDockRoomFolded(null);
  }, [live, state, label]);
  return null;
}

/**
 * An old "load a file, then GO LIVE" address (`?watch=new&media=`): GO LIVE is only on the CYTUBE page now
 * (SPEC-cytube.md), so the window shows the file and points there. Nothing here starts a room.
 */
function PreLiveWindow({ mediaItemId, onClose }: { mediaItemId: string; onClose: () => void }) {
  const { user } = useAuth();
  const catalogue = useCatalogue();
  const item = catalogue.items.find((candidate) => candidate.id === mediaItemId && candidate.kind === 'video');
  const name = user?.displayName ?? 'GUEST';
  const headroom = useLedgeHeadroom();

  return (
    <DockWindow id="stream" fill headroom={headroom} title={`STREAM :: ${name}`} badge="NOT LIVE" onClose={onClose} dock="top" defaultSize={ROOM_SIZE} minSize={ROOM_MIN}>
      {catalogue.loading ? (
        <p className="text-label font-bold text-ink">READING THE CATALOGUE...</p>
      ) : item === undefined ? (
        <p className="w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar">NO SUCH VIDEO.</p>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold text-ink">{item.title}</p>
          <video controls preload="metadata" src={item.src} className="aspect-video w-full max-h-[60vh] bg-ink-plate object-contain">
            <track kind="captions" />
          </video>
          {user === null ? (
            <p className="text-label font-bold text-ink">
              <Link href="/account" className="key px-1 py-1 text-label" {...explain('Goes to the ACCOUNT page to log in or make an account.', 'Going live needs an account.')}>
                [ LOG IN ]
              </Link>{' '}
              TO STREAM
            </p>
          ) : (
            <p className="flex flex-wrap items-center gap-2 text-label font-bold text-ink">
              <Link href="/stream" className={PLATE_MAIN} onClick={onClose} {...explain('Goes to STREAM, where you go live and see the rooms open now.', 'Start a room other people can join from there.')}>
                [ GO LIVE ON STREAM ]
              </Link>
              THEN ADD THIS FROM THE QUEUE.
            </p>
          )}
        </div>
      )}
    </DockWindow>
  );
}

/**
 * A room: read once, followed while live. It opens as a window. Folded away (`collapsed`) its window tucks out of sight
 * and plays on, and its key on the corner shelf above the player (`FoldedRoomKey`) brings it back. `[ _ ]` folds it
 * and nothing more; `[ PIP ]` (`pip`) folds it with its picture floating over the site, and the same key is the way
 * back (Luke, 2026-11-16: "collapsing the room goes to a small button above the player like before, not PIP").
 */
function RoomWindow({
  roomId,
  mainRoom,
  visitorHost,
  collapsed,
  pip,
  onCollapse,
  onLeft,
}: {
  roomId: string;
  mainRoom: boolean;
  /** A signed-out visitor's own room: their browser's id, which hosts it. It lives in this browser and is joined by nobody. */
  visitorHost: string | null;
  collapsed: boolean;
  pip: boolean;
  onCollapse: (pip?: boolean) => void;
  onLeft: () => void;
}) {
  const { read, error } = useWatchRoom(roomId);
  // Your main room's window plays the room itself: whatever the floating player had on gives way, so nothing plays twice.
  useEffect(() => {
    if (mainRoom) closeFloating();
  }, [mainRoom]);
  // A visitor's own room is this browser's alone, and known only once the keeper has found it (MusicRoomKeeper.tsx). A
  // window that read before then asked the site, was told there is no such room, and would say so for good: read again.
  useEffect(() => {
    if (visitorHost !== null && read === null) applyLocalChange(roomId, { kind: 'refresh' });
  }, [visitorHost, read, roomId]);
  const headroom = useLedgeHeadroom();
  const [closing, setClosing] = useState(false);
  // A visitor's browser id is no account: nothing to look up.
  const { profile } = usePublicProfile(visitorHost !== null ? null : (read?.room.hostId ?? null));
  const now = useNow(5000);
  const live = read !== undefined && read !== null && roomIsLive(read.room, now);
  const hostName = profile?.displayName ?? read?.room.originalHostLabel ?? '';
  /** Somebody's own room by its owner's name; a visitor's own is simply YOUR ROOM. */
  const roomOwnerTitle = visitorHost !== null ? 'YOUR ROOM' : `${hostName.toUpperCase()}'S ROOM`;
  const userId = useRoomIdentity()?.id ?? null;
  /** Who hosts from here: the account (or guest), or the visitor in their own browser room. */
  const selfId = visitorHost ?? userId;
  const readable = read !== undefined && read !== null;
  /** Taken out of this stream while in it (SPEC-privacy-phase-2.md): the room goes, and its wires with it. */
  const [removedFor, setRemovedFor] = useState<string | null>(null);
  const removed = removedFor === roomId;
  /** The room itself is on screen, so there is something to fold. A door, or a room this person was taken out of, has nothing playing. */
  const drawn = readable && !removed;
  // A room that stops being drawn while folded comes back as its window: nothing is left playing out of sight.
  useEffect(() => {
    if (collapsed && !drawn) expandWatch();
  }, [collapsed, drawn]);

  // Somebody who can read the room and is signed in, or a guest, belongs to it from here (an open room going private keeps them).
  // A room they cannot read waits for JOIN at its door.
  useEffect(() => {
    // A visitor's own browser room has no members to enter or watch: nobody can join it.
    if (userId === null || !readable || visitorHost !== null) return;
    const repository = getWatchRepository();
    void repository.enterRoom(roomId, null).then((said) => {
      if (said === 'removed') setRemovedFor(roomId);
    });
    return repository.subscribeRoomMembers(roomId, (row) => {
      if (row.userId !== userId || row.removedAt === null) return;
      setRemovedFor(roomId);
      applyLocalChange(roomId, { kind: 'refresh' });
    });
  }, [roomId, userId, readable, visitorHost]);

  return (
    <>
      <DockWindow
        // Was "watch" before the room filled the screen; a new id so a size saved for the old room does not stick.
        id="stream"
        layoutId="room"
        maximisable
        // Right of the room's name, with no ruled lines (Luke, 2026-12-06, R1206-04): the room's VIS, CANVAS and REMOTE (drawn
        // there by the room while it is not full screen), DEVICES and CHAT. FIT stays with the window's own keys at the right.
        titleUnruled
        titleAfter={
          <>
            <span ref={setRoomTitleTarget} className="contents" data-room-title-keys />
            <RoomDevicesKey />
            {drawn ? <RoomChatKey /> : null}
            {/* The room's cog while the chat is folded, after CHAT so CHAT stays where it was pressed. */}
            <span ref={setRoomCogTarget} className="contents" data-room-cog-place />
          </>
        }
        titleKeys={<RoomFitKey />}
        // Somebody's own room, joined by its link, is named as theirs: it is not a stream and has no privacy to pick.
        title={read ? (read.room.origin === 'music' ? roomOwnerTitle : `STREAM :: ${roomShownName(read.room, hostName).toUpperCase()}${read.room.privacy === 'open' ? '' : ` :: ${roomPrivacyLabel(read.room.privacy)}`}`) : 'STREAM'}
        badge={read ? (read.room.origin === 'music' ? (read.room.isPublic ? 'LIVE' : mainRoom ? 'PRIVATE' : 'BY LINK') : live ? 'LIVE' : 'ENDED') : undefined}
        // Your main room's X folds it away and it plays on (SPEC-rooms-perpetual.md): you never leave it by closing the
        // window, only by LEAVE or END ROOM. Anybody else leaving with a changed canvas nobody saved is asked first.
        onClose={() =>
          mainRoom && drawn && read !== undefined && read !== null && read.room.endedAt === null && read.room.hostId === selfId
            ? onCollapse(false)
            : removed
              ? onLeft()
              : void askToSaveCanvas(roomId).then(() => (read && live ? setClosing(true) : onLeft()))
        }
        onMinimize={drawn ? () => onCollapse(false) : undefined}
        minimizeTip={FOLD_TIP}
        minimized={collapsed && drawn}
        pictureOut={pip && drawn}
        aboveBottomBar
        headroom={headroom}
        dock="top"
        defaultSize={ROOM_START}
        minSize={ROOM_MIN}
      >
        {read === undefined ? (
          error === null ? (
            <p className="text-label font-bold text-ink">READING THE STREAM...</p>
          ) : (
            <p className="w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar" role="alert">
              {error}
            </p>
          )
        ) : read === null ? (
          <RoomDoor roomId={roomId} />
        ) : removed ? (
          <p className="text-label font-bold text-ink" data-room-door="removed">YOU WERE REMOVED FROM THIS STREAM.</p>
        ) : (
          <WatchRoom
            read={read}
            closing={closing}
            onStay={() => setClosing(false)}
            onLeft={onLeft}
            pictureFloats={pip}
            pictureHidden={collapsed && !pip}
            onFloatPicture={() => onCollapse(true)}
          />
        )}
      </DockWindow>
      {collapsed && drawn && read ? (
        <FoldedRoomKey
          live={read.room.origin === 'music' || live}
          state={read.room.origin === 'music' ? (read.room.isPublic ? 'LIVE' : mainRoom ? 'PRIVATE' : 'BY LINK') : 'LIVE'}
          label={read.room.origin === 'music' ? roomOwnerTitle : roomShownName(read.room, hostName).toUpperCase()}
        />
      ) : null}
      {read === undefined || read === null ? <BarWaiting text={read === null ? 'STREAM' : (error ?? 'READING THE STREAM...')} /> : null}
    </>
  );
}

/**
 * `[ FIT ]` on the room's title line (Luke, 2026-11-16: "add a button to fit the view window in the room to size in a
 * reasonable way"): the window takes the picture's shape, no bars round it (`room-fit.ts`). Drawn only while there is a
 * picture of a known shape, and only on a desktop, where the window can be sized.
 */
/**
 * [ DEVICES ] on the room window's title line, top right (Luke, 2026-11-27, "Room window, top right"): while another device of
 * your account is in the room, it opens the room's DEVICES window (room-devices-key.ts, RoomDevicesWindow.tsx).
 */
/**
 * `[ CHAT ]` on the room window's title line (Luke, 2026-12-06, R1206-04: "chat needs to be collapsable with a new button that
 * sits with those ones"): folds the room's chat column away, and back. Kept in this browser (room-title-keys.ts). Filled while
 * the chat shows, as any key whose thing is open is (`aria-expanded`, globals.css). Folded, it is plain until somebody else says
 * something: then it is filled too and counts the lines, `[ CHAT 2 ]`, until the chat is brought back.
 */
function RoomChatKey() {
  const folded = useRoomChatFolded();
  const waiting = useRoomChatNew();
  const fresh = folded ? waiting : 0;
  return (
    <button
      type="button"
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onClick={() => setRoomChatFolded(!folded)}
      aria-expanded={!folded}
      aria-controls="room-chat-column"
      aria-label={!folded ? 'Hide the chat' : fresh === 0 ? 'Show the chat' : `Show the chat: ${fresh} new ${fresh === 1 ? 'line' : 'lines'}`}
      className={fresh > 0 ? ROOM_TITLE_KEY_PRESSED : ROOM_TITLE_KEY}
      {...explain(folded ? 'Brings the room\'s chat back beside the picture.' : 'Folds the room\'s chat away, so the picture takes the window\'s width.', 'Only on this browser. Folded, it counts the lines others say meanwhile. QUEUE is still on the music bar, and the room\'s cog sits beside this key.')}
      data-room-chat-key={folded ? 'folded' : 'open'}
    >
      {fresh > 0 ? `[ CHAT ${fresh > 99 ? '99+' : fresh} ]` : '[ CHAT ]'}
    </button>
  );
}

function RoomDevicesKey() {
  const open = useSyncExternalStore(subscribeToRoomDevices, roomDevicesOffer, noRoomDevicesOffer);
  if (open === null) return null;
  return (
    <button
      type="button"
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onClick={() => open()}
      aria-haspopup="dialog"
      className={ROOM_TITLE_KEY}
      {...explain('Opens DEVICES: your own other devices in this room.', 'Choose which of them follows which, or mute one from here. Kept on the devices until you change it.')}
      data-room-devices-key
    >
      [ DEVICES ]
    </button>
  );
}

function RoomFitKey() {
  const shape = useSyncExternalStore(subscribeToRoomFit, roomFitShape, noRoomFitShape);
  const desktop = useSyncExternalStore(subscribeToWidth, wideEnough, notWide);
  if (shape === null || !desktop) return null;
  return (
    <button
      type="button"
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onClick={() => fitRoom()}
      aria-label="Fit the window to the picture"
      title="Fit the window to the picture"
      className="cursor-pointer key px-1 py-0.75 text-label font-bold leading-none"
      {...explain('Sizes the room window to fit the picture, with no black bars.', 'Only your window changes.')}
      data-room-fit
    >
      [ FIT ]
    </button>
  );
}
const noRoomFitShape = () => null;
/** A desktop: `DockWindow`'s own line (the `sm` width), where windows are sized and moved. */
const WIDE_QUERY = '(min-width: 640px)';
function subscribeToWidth(listener: () => void) {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}
const wideEnough = () => window.matchMedia(WIDE_QUERY).matches;
const notWide = () => false;

/** The music bar's stream box before the room has been read (the room draws its own part once it has). */
function BarWaiting({ text }: { text: string }) {
  const target = useSyncExternalStore(subscribeToStreamBar, () => streamBarState().target, () => null);
  if (target === null) return null;
  return createPortal(<span className="min-w-0 flex-1 frame bg-hardware px-2 py-1 text-label font-bold text-ink-bar">{text}</span>, target);
}
