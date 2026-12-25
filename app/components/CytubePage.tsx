'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import GoLiveWindow from './GoLiveWindow';
import { keptAccountOf, recall, remember } from '../lib/kept/kept';
import { useCatalogue } from '../lib/media/catalogue';
import { PLATE, PLATE_MAIN, PLATE_PRESSED, TITLE_BAR_INACTIVE } from '../lib/ui/controls';
import { useNow } from '../lib/ui/use-now';
import { roomIsLive } from '../lib/watch/rules';
import { getCanvasRepository } from '../lib/watch/canvas-repository';
import { enterRoom } from '../lib/watch/use-music-room';
import { useWatchRoom } from '../lib/watch/use-watch-room';
import { useWatching } from '../lib/watch/use-watching';
import { openWatch } from '../lib/watch/watch-window';
import { goLiveInMainRoom } from '../lib/watch/main-room-play';
import type { AccountUser } from '../lib/auth/types';
import { useAuth } from './AuthProvider';
import CytubeLayout from './CytubeLayout';
import { useForum } from './ForumProvider';
import { useLiveStreams, usePrivateRoomLines, type LiveStreamRow } from './CytubeLiveStreams';
import StreamArtShelf, { PastCanvasShelf } from './StreamArtShelf';
import StreamQueueWindow from './StreamQueueWindow';
import { explain, explainFrom, type Explanation } from '../lib/ui/explain';

/**
 * The CYTUBE page (SPEC-cytube.md): what streaming here is, the live rooms, the stream canvases, and - always
 * above the tabs - GO LIVE (with the side panel's GO LIVE key, the only places a room is started) and CUSTOMIZE LAYOUT (your broadcast look).
 * Signed out (SPEC-guests.md): ROOMS and ABOUT, to join from. Going live, your look and the canvases are for accounts.
 *
 * The tab is in the address (`?tab=about`, `?tab=canvases`). A bare address opens on the rooms (Luke, 2026-11-14), and
 * an old `?tab=live` link still opens them.
 */

type Tab = 'about' | 'live' | 'canvases';

// ROOMS first and the default, ABOUT last (Luke, 2026-11-14: "re order the sub pages so that 'rooms' is the default and
// 'about' is the last option"). It read ROOM from 2026-11-05; ROOMS now, as he calls it and as it lists them. The key
// stays 'live', so an old `?tab=live` link still opens it.
/** What each STREAM tab's key says it does (EXPLAIN). */
const TAB_WORDS: Record<Tab, Explanation> = {
  live: { what: 'Lists the rooms that are live now.', why: 'To join one, or look at its queue first.' },
  canvases: { what: 'Shows the drawing canvases: open now, saved, and past ones.', why: 'To join a drawing or look back at one.' },
  about: { what: 'Explains in plain words how streaming works here.', why: 'To read before going live or joining.' },
};

const TABS: readonly { key: Tab; label: string }[] = [
  { key: 'live', label: 'ROOMS' },
  { key: 'canvases', label: 'CANVASES' },
  { key: 'about', label: 'ABOUT' },
];

/** The tab a bare address opens on. */
const FIRST_TAB: Tab = 'live';

/** How many live rooms the CANVASES tab asks about an open canvas. */
const OPEN_CANVAS_ROOMS = 12;

function readTab(value: string | null, tabs: readonly { key: Tab }[]): Tab {
  return tabs.find((tab) => tab.key === value)?.key ?? FIRST_TAB;
}

export default function CytubePage() {
  const { status, user } = useAuth();

  if (status === 'loading') {
    return (
      <p role="status" className="text-title font-bold text-ink">
        CHECKING YOUR SIGN-IN...
      </p>
    );
  }

  return <StreamTabs user={status === 'signed-in' ? user : null} />;
}

function StreamTabs({ user }: { user: AccountUser | null }) {
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tabs = user === null ? TABS.filter((entry) => entry.key !== 'canvases') : TABS;
  const tab = readTab(search.get('tab'), tabs);
  const [layoutOpen, setLayoutOpen] = useState(false);

  function show(next: Tab) {
    router.replace(next === FIRST_TAB ? pathname : `${pathname}?tab=${next}`, { scroll: false });
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {user === null ? (
        <p className="text-label font-bold text-ink" data-cytube-visitor>
          <Link href="/account" className={PLATE_MAIN} {...explain('Goes to the account page to sign in.', 'Needed to go live or to pick your look.')}>
            [ LOG IN ]
          </Link>{' '}
          TO GO LIVE OR PICK YOUR LOOK. YOU CAN JOIN A ROOM WITHOUT AN ACCOUNT.
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <GoLiveKey user={user} />
          <button type="button" aria-expanded={layoutOpen} onClick={() => setLayoutOpen((open) => !open)} className={layoutOpen ? PLATE_PRESSED : PLATE} data-cytube-layout-key {...explain(layoutOpen ? 'Folds the looks away.' : 'Opens the looks your room can be drawn in.', layoutOpen ? 'Your pick is already saved.' : 'And whether you see other hosts in their look or yours.')}>
            [ CUSTOMIZE LAYOUT ]
          </button>
        </div>
      )}

      {layoutOpen && user !== null ? <CytubeLayout userId={user.id} /> : null}

      {/* The tabs scroll sideways inside their strip on a narrow screen, never the page. */}
      <div className="flex min-w-0 flex-nowrap items-stretch gap-1 overflow-x-auto" role="tablist" aria-label="STREAM">
        {tabs.map((entry) => (
          <button
            key={entry.key}
            type="button"
            role="tab"
            id={`cytube-tab-${entry.key}`}
            aria-selected={tab === entry.key}
            aria-controls={`cytube-panel-${entry.key}`}
            onClick={() => show(entry.key)}
            className={`shrink-0 ${tab === entry.key ? `${PLATE_PRESSED} cursor-pointer` : PLATE}`}
            {...explainFrom(TAB_WORDS[entry.key])}
          >
            [ {entry.label} ]
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`cytube-panel-${tab}`} aria-labelledby={`cytube-tab-${tab}`} className="min-w-0">
        {tab === 'about' ? <About /> : tab === 'live' ? <LiveRooms /> : <Canvases />}
      </div>
    </div>
  );
}

/**
 * GO LIVE: your room, empty, its screen black (SPEC-cytube.md). Already hosting a live room: back to it, never a
 * second one. One press opens the WHO CAN JOIN window, and START in it opens the room; it is the page's one main action.
 */
function GoLiveKey({ user }: { user: AccountUser }) {
  const forum = useForum();
  const watching = useWatching(user.id);
  const [asking, setAsking] = useState(false);
  const hosting = watching !== null && watching.hosting ? watching.roomId : null;

  function goLive() {
    if (hosting !== null) openWatch({ kind: 'room', roomId: hosting });
    // Your own room goes live where it is (SPEC-rooms-perpetual.md): its window opens on WHO CAN JOIN.
    else if (!goLiveInMainRoom()) setAsking(true);
  }

  return (
    <>
      <button type="button" onClick={goLive} className={PLATE_MAIN} data-main-key data-cytube-go-live={hosting === null ? 'new' : 'back'} {...explain(hosting === null ? 'Starts your own stream, asking first who can join.' : 'Opens the room you are already hosting.', hosting === null ? 'So others can watch and talk along with you.' : 'You only ever have one live room at a time.')}>
        {hosting === null ? '[ GO LIVE ]' : '[ BACK TO YOUR ROOM ]'}
      </button>
      {asking ? <GoLiveWindow user={user} createThread={forum.createThread} onClose={() => setAsking(false)} /> : null}
    </>
  );
}

/** ABOUT: streaming here, in plain words (written by the building session; Luke reviews). */
function About() {
  return (
    <div className="flex max-w-3xl flex-col gap-3 text-prose text-ink" data-cytube-about>
      <AboutPart title="ROOMS">
        A room is somebody&apos;s stream: everybody in it sees and hears the same thing at the same moment, and talks in its chat. Press GO LIVE
        to open yours. It starts empty, on a black screen with three keys - BOOKS, VIDEO and MUSIC - that open the queue with a search ready.
      </AboutPart>
      <AboutPart title="WHO CAN JOIN">
        GO LIVE asks first, with PRIVATE already picked. PRIVATE: only people with the room&apos;s link. PRIVATE + PASSWORD: the link and a password. Five
        wrong tries locks somebody out for ten minutes. OPEN: anyone. Everyone outside a private room sees that it is on and how much is going on, with names
        as ANON tags and words as bars. No account on the site can read a private room, the house account included. Going open later never opens what came
        before.
      </AboutPart>
      <AboutPart title="GUESTS">
        You can join a room without an account: from the ROOMS tab, or with a room&apos;s link. A private room asks for its password if it has one, and until you are in you see
        only ANON tags and bars. To talk or draw you pick a name, which shows with [GUEST] after it, or log in. Going live, the queue, saving a canvas and chat pictures need an account. A host can
        turn GUESTS CAN TALK off, which stops guests drawing too, and can remove a guest.
      </AboutPart>
      <AboutPart title="THE QUEUE AND ADDITIONS">
        What plays comes from the room&apos;s queue: red has played, green is on, blue is next. Anybody can add things. Without a crown, what
        you add waits on your own list until somebody with a crown pulls it into the queue. When the queue runs out, the screen goes black
        again until something new is queued.
      </AboutPart>
      <AboutPart title="CROWNS">
        The host holds a crown and can give one to anybody in the room. A crown puts things straight into the queue, moves them around and
        takes out what has not played yet. Playing, pausing, skipping and ending the stream stay with the host.
      </AboutPart>
      <AboutPart title="ROOM SETTINGS">
        The cog beside QUEUE is for the host and anybody with a crown. It lists who joined, each with REMOVE, names the room, gives it a topic, and sets who can add: anyone, or
        crowns only. It also copies the room&apos;s link and picks your look. The host alone changes who can join and the password.
      </AboutPart>
      <AboutPart title="THE STREAM BAR AND THE TV KEY">
        While you are in a room, the music bar along the foot of the screen becomes the stream&apos;s: what is on, what is next, and the
        room&apos;s keys. The TV key at its left turns it back into your music player, and back again.
      </AboutPart>
      <AboutPart title="YOUR OWN ROOM AND GO LIVE">
        Whatever you play on the site plays in a room of your own, with only you in it. Its queue is the QUEUE key on the music bar: it
        takes songs, videos and pictures, and it is kept on your account. GO LIVE on the bar starts a new room people can join, and takes
        what you are playing and your queue with you. END STREAM brings back what was left. Your own room has a link too, in its
        settings: somebody signed in who has it can listen, see your queue and add to it, until you remove them.
      </AboutPart>
      <AboutPart title="PLAYLISTS">
        A playlist is a saved queue. SAVE AS PLAYLIST, LOAD A PLAYLIST and CLEAR are under every queue you can arrange, and the QUEUE
        window&apos;s PLAYLISTS tab lists yours.
      </AboutPart>
      <AboutPart title="PICTURES">
        A picture in a queue holds the screen until NEXT. In a room, the host or anybody with a crown presses it. A picture pasted from
        outside the site is covered until you press SHOW, because loading it tells that server your browser asked. OUTSIDE PICTURES in
        Preferences can make that ALWAYS or NEVER.
      </AboutPart>
      <AboutPart title="THE CANVAS">
        Every room has a shared drawing canvas. The canvas key on the screen switches your own screen to it, and back. Anybody in the room
        can draw on it and drag the chat&apos;s pictures and lines onto it. Nobody can clear it.
      </AboutPart>
      <AboutPart title="STREAM ART">
        Anybody in the room can save the canvas. Saved canvases are kept on the MEDIA page under STREAM ART, with everybody who was there,
        and are listed on the CANVASES tab here.
      </AboutPart>
      <AboutPart title="YOUR LOOK">
        CUSTOMIZE LAYOUT picks the colours your room is drawn in when you broadcast. In somebody else&apos;s room you see their look, or keep
        your own if you prefer.
      </AboutPart>
    </div>
  );
}

function AboutPart({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h2 className={TITLE_BAR_INACTIVE}>{title}</h2>
      <p>{children}</p>
    </section>
  );
}

/**
 * LIVE: every live room, each with JOIN and QUEUE. The list is `useLiveStreams` (./CytubeLiveStreams.tsx), the
 * one source the page reads.
 */
function LiveRooms() {
  const rooms = useLiveStreams();
  const privateRooms = usePrivateRoomLines();
  const [queueFor, setQueueFor] = useState<string | null>(null);

  if (rooms === null) return <p className="text-label font-bold text-ink">READING THE ROOMS...</p>;
  if (rooms.length === 0 && privateRooms.length === 0) return <p className="text-label font-bold text-ink">NOBODY IS LIVE.</p>;

  return (
    <>
      <ul className="flex flex-col" data-cytube-live>
        {rooms.map((room) => (
          <li key={room.roomId} className="rule-pixel flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5 text-label text-ink" data-cytube-room={room.roomId}>
            <span className="shrink-0 bg-acid px-1 font-bold text-ink-plate">LIVE</span>
            <span className="font-bold">{room.hostName.toUpperCase()}</span>
            <span className="min-w-0 flex-1 truncate" title={room.title}>
              {room.kind === 'music' ? 'MUSIC' : 'STREAM'} :: {room.name ? `${room.name} :: ` : ''}
              {room.title.length > 0 ? room.title : 'NOTHING ON YET'}
            </span>
            <span className="flex shrink-0 items-center gap-1">
              {/* As QUEUES joins: a music room folded with the bar playing it, a video stream opened. */}
              <button type="button" onClick={() => enterRoom(room.roomId, room.kind)} className={PLATE} aria-label={`Join ${room.hostName}'s room`} data-cytube-join {...explain('Joins this room, to watch or listen along.', 'A music room plays from the bar at the foot of the screen.')}>
                [ JOIN ]
              </button>
              <button type="button" onClick={() => setQueueFor(room.roomId)} aria-haspopup="dialog" className={PLATE} aria-label={`${room.hostName}'s queue`} {...explain('Opens a window showing this room\'s queue.', 'To see what is on and what comes next.')}>
                [ QUEUE ]
              </button>
            </span>
          </li>
        ))}
        {/* No key: the link is the key (decision 1). */}
        {privateRooms.map((line, index) => (
          <li key={index} className="rule-pixel flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5 text-label text-ink" data-cytube-private>
            <span className="shrink-0 bg-acid px-1 font-bold text-ink-plate">LIVE</span>
            <span className="font-bold">PRIVATE ROOM :: {line.joined} JOINED</span>
            <span className="min-w-0 flex-1 truncate">{line.messages} MESSAGES :: {line.strokes} STROKES</span>
          </li>
        ))}
      </ul>
      {queueFor === null ? null : <RoomQueue roomId={queueFor} onClose={() => setQueueFor(null)} />}
    </>
  );
}

/** A live room's queue window, to look before joining (outside a room it keeps its usual look). */
function RoomQueue({ roomId, onClose }: { roomId: string; onClose: () => void }) {
  const { read } = useWatchRoom(roomId);
  const { user } = useAuth();
  const catalogue = useCatalogue();
  const now = useNow(5000);
  const itemsById = useMemo(() => new Map(catalogue.items.map((item) => [item.id, item])), [catalogue.items]);
  if (read === undefined || read === null) return null;
  return (
    <StreamQueueWindow read={read} itemsById={itemsById} live={roomIsLive(read.room, now)} userId={user?.id ?? null} members={[]} nowLive={false} onClose={onClose} />
  );
}

/**
 * CANVASES (SPEC-stream-art.md): the rooms whose canvas is open right now, then every saved STREAM ART piece - the
 * archive's own shelf, so the same pieces, credits and participant pop-up.
 */
function Canvases() {
  const rooms = useLiveStreams();
  const open = useOpenCanvases(rooms);

  return (
    <div className="flex min-w-0 flex-col gap-3" data-cytube-canvases>
      <section className="flex flex-col gap-1">
        <h2 className={TITLE_BAR_INACTIVE}>LIVE NOW</h2>
        {open === null ? (
          <p className="text-label font-bold text-ink">READING THE ROOMS...</p>
        ) : open.length === 0 ? (
          <p className="text-label font-bold text-ink">NO CANVAS IS OPEN.</p>
        ) : (
          <ul className="flex flex-col">
            {open.map((room) => (
              <li key={room.roomId} className="rule-pixel flex flex-wrap items-center gap-2 py-1.5 text-label text-ink" data-cytube-canvas-room={room.roomId}>
                <span className="font-bold">{room.hostName.toUpperCase()}</span>
                <span className="min-w-0 flex-1 truncate">{room.kind === 'music' ? 'MUSIC' : 'STREAM'}</span>
                <button type="button" onClick={() => enterRoom(room.roomId, room.kind)} className={PLATE} aria-label={`Join ${room.hostName}'s room`} {...explain('Joins this room, where a canvas is open.', 'Anybody in the room can draw on it.')}>
                  [ JOIN ]
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="flex flex-col gap-1">
        <h2 className={TITLE_BAR_INACTIVE}>STREAM ART</h2>
        <StreamArtShelf />
      </section>
      {/* What rooms you were in drew and nobody saved, kept once the room is over (CANVAS, 2026-11-17). */}
      <section className="flex flex-col gap-1">
        <h2 className={TITLE_BAR_INACTIVE}>PAST CANVASES, NOT SAVED</h2>
        <PastCanvasShelf />
      </section>
    </div>
  );
}

/** Of the live rooms, the ones with an open canvas (one read per live room: there are only ever a few). */
function useOpenCanvases(rooms: LiveStreamRow[] | null): LiveStreamRow[] | null {
  const key = rooms === null ? null : rooms.map((room) => room.roomId).join(',');
  const account = keptAccountOf(useAuth().user?.id);
  const [found, setFound] = useState<{ key: string; rooms: LiveStreamRow[] } | null>(() => recall(account, 'open-canvases'));
  const roomsNow = useRef(rooms);
  useEffect(() => {
    roomsNow.current = rooms;
  });
  useEffect(() => {
    const listed = roomsNow.current;
    if (key === null || listed === null) return;
    let alive = true;
    const shown = listed.slice(0, OPEN_CANVAS_ROOMS);
    void Promise.all(shown.map((room) => getCanvasRepository().findOpenCanvas(room.roomId).catch(() => null))).then((canvases) => {
      if (!alive) return;
      const next = { key, rooms: shown.filter((_, index) => canvases[index] !== null) };
      remember(account, 'open-canvases', next);
      setFound(next);
    });
    return () => {
      alive = false;
    };
  }, [account, key]);
  if (key === null) return null;
  return found?.key === key ? found.rooms : null;
}
