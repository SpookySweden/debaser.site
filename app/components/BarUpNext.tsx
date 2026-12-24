'use client';

import { useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { followState, subscribeToFollow } from '../lib/audio/follow';
import { radioState, subscribeToRadio } from '../lib/audio/radio';
import { useCatalogue } from '../lib/media/catalogue';
import { isQueueableWebLink, watchLinkForItem } from '../lib/web/bridges';
import { isBarAudioPlatform, playsInBar } from '../lib/web/web-audio';
import { loadWebItem, webTrackNow } from '../lib/web/web-track-lookup';
import { useScreenView } from '../lib/watch/canvas-view';
import { playInMainRoom, type MainRoomSource } from '../lib/watch/main-room-play';
import { ownRoomState, subscribeToOwnRoom } from '../lib/watch/own-room-client';
import { isSongLink, trackForSong } from '../lib/watch/songs';
import type { WatchRoomRead } from '../lib/watch/types';
import { barEnded, barRanOut, barRanOutAt, subscribeToBarRanOut } from '../lib/watch/up-next-bar';
import { cardsAllowed, endedEntry, type Candidate } from '../lib/watch/up-next-pick';
import { useUpNext } from '../lib/watch/use-up-next';
import { useWatchRoom } from '../lib/watch/use-watch-room';
import { subscribeToWatchWindow, watchWindowServerState, watchWindowState } from '../lib/watch/watch-window';
import { useAuth } from './AuthProvider';
import { barFloatState, besideBar, placeOf, subscribeToBarFloat, type Beside } from '../lib/ui/bar-float';
import { barLayoutState, halfOf, subscribeToBarLayout, useTwoBarsHere } from '../lib/ui/bar-layout';
import { layoutTop } from '../lib/ui/window-layout';
import { useMusicPlayer } from './MusicPlayerProvider';
import UpNextCards, { type UpNextWords } from './UpNextCards';

/**
 * UP NEXT above the player bar (SPEC-up-next.md step 4): the bar's queue has run out, so it has stopped, and the same
 * three cards a stream room shows stand just above it. Nothing plays until a key is pressed or AUTOPLAY's countdown
 * ends (up-next-auto.ts): a song or any sound plays in the bar, a video opens your room with it on screen.
 *
 * Your room's screen and the bar never show two sets: with your room's window open and black (it draws them itself,
 * WatchRoom.tsx), the bar draws none; folded away or closed, the bar does. Never with PLAY FOR YOU, repeat or
 * following, and never over somebody else's room. While the PERSONAL bar floats they stand beside it, wherever it is.
 */

/**
 * Where the cards stand while the PERSONAL bar floats, or null while it is docked (or too narrow a window for bars to float). The bar's
 * own height and the dock are read off the page after it is drawn; a drag or a resize moves the bar's place, which asks again.
 */
function useBesideFloating(shown: boolean): Beside | null {
  const floats = useSyncExternalStore(subscribeToBarFloat, barFloatState, barFloatState);
  const wide = useTwoBarsHere();
  const [beside, setBeside] = useState<Beside | null>(null);
  const floating = shown && wide && floats.personal.mode === 'floating';
  useLayoutEffect(() => {
    if (!floating) return;
    // The bar changes height by itself (a refusal's line, a picture coming or going, its words wrapping at a new width), and so does the dock: the cards
    // stand against the new edge. The bar's body may be drawn afresh (its floating frame), so what is watched is looked for again at every measure.
    const watched = new ResizeObserver(() => measure());
    const seen = new Set<Element>();
    const watch = (element: Element | null) => {
      if (element === null || seen.has(element)) return;
      seen.add(element);
      // The border box: a bar that grows by padding or a border keeps its content box.
      watched.observe(element, { box: 'border-box' });
    };
    const measure = () => {
      const place = placeOf(barFloatState(), 'personal');
      const body = document.querySelector<HTMLElement>('[data-bar-slot="personal"] [data-bar-body]');
      watch(body);
      watch(document.querySelector('[data-dock]'));
      if (place === undefined || body === null) {
        setBeside(null);
        return;
      }
      const dock = document.querySelector('[data-dock]')?.getBoundingClientRect();
      const floor = dock !== undefined && dock.height > 0 ? dock.top : window.innerHeight;
      const next = besideBar(place, body.offsetHeight, { w: window.innerWidth, h: window.innerHeight }, layoutTop(), floor);
      setBeside((was) => (was !== null && was.left === next.left && was.width === next.width && was.top === next.top && was.bottom === next.bottom && was.maxHeight === next.maxHeight ? was : next));
    };
    // The bar is redrawn in its floating frame in the same pass, so it is measured again on the next frame.
    measure();
    const frame = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
      watched.disconnect();
    };
  }, [floating, floats]);
  return floating ? beside : null;
}

const WHERE = { origin: 'shelf', where: 'UP NEXT' } as const;

const WORDS: UpNextWords = {
  key: ['Plays this now.', 'A song or any sound plays in this bar; a video opens in your room.'],
  close: ['Closes the UP NEXT picks above the bar.', 'They come back the next time the bar runs out.'],
};

export default function BarUpNext() {
  const ran = useSyncExternalStore(subscribeToBarRanOut, barRanOut, () => null);
  const own = useSyncExternalStore(subscribeToOwnRoom, ownRoomState, ownRoomState);
  // Read only while there is an ending to say something about.
  const { read } = useWatchRoom(ran === null ? null : own.roomId, { follow: false });
  if (ran === null || read === undefined || read === null || read.room.id !== own.roomId) return null;
  return <Above read={read} ran={ran} />;
}

function Above({ read, ran }: { read: WatchRoomRead; ran: string }) {
  const player = useMusicPlayer();
  // With both bars side by side the cards stand over the personal one (UP NEXT is its queue); alone, across the foot.
  const layout = useSyncExternalStore(subscribeToBarLayout, barLayoutState, barLayoutState);
  const half = layout.two ? halfOf('personal', layout.order) : null;
  const { user } = useAuth();
  const catalogue = useCatalogue();
  const radio = useSyncExternalStore(subscribeToRadio, radioState, radioState);
  const follow = useSyncExternalStore(subscribeToFollow, followState, followState);
  const watch = useSyncExternalStore(subscribeToWatchWindow, watchWindowState, watchWindowServerState);

  const itemsById = new Map(catalogue.items.map((item) => [item.id, item]));
  const shelf = player.queue.slice(0, player.shelfSize);
  // While your room's window is drawn the room itself moves on: it has run out only once its screen is black (a looping
  // song, or another of your devices leading, leaves it on). Somebody else's room: never.
  const elsewhere = player.room !== null && (player.room.roomId !== read.room.id || endedEntry(read) === null);
  const state = useUpNext({
    read,
    userId: user?.id ?? null,
    itemsById,
    shelf,
    ran: player.playing || elsewhere ? null : barEnded(read, ran),
    // The repeat switch is not asked: a song that repeats never runs out, and a web song never repeats whatever it says.
    allowed: cardsAllowed({ radio: radio.on, loop: false, following: follow.hostId !== null }),
    ready: !catalogue.loading,
  });

  // Your room's own screen has them while its window is open, black, and showing that black screen: with the canvas or
  // your PC screen chosen in its place, they are not seen there.
  const screen = useScreenView(read.room.id, false);
  const onScreen = screen === 'picture' && watch.open && !watch.collapsed && watch.focus?.kind === 'room' && watch.focus.roomId === read.room.id && endedEntry(read) !== null;
  const hidden = state === null || onScreen || (!state.looking && state.cards.length === 0 && (state.empty ?? null) === null);
  const beside = useBesideFloating(!hidden);
  if (state === null || hidden) return null;

  /** A video: your room opens with it, as PLAY on a MEDIA video does. */
  function playScreen(source: MainRoomSource, title: string): string | null {
    const went = playInMainRoom(source, title);
    if (went === 'none') throw new Error('YOUR ROOM IS NOT READ YET: TRY AGAIN.');
    return went === 'room' ? 'PLAYING' : null;
  }

  async function press(card: Candidate): Promise<string | null> {
    const add = card.add;
    if (add.kind === 'file') return playScreen({ mediaItemId: add.mediaItemId }, card.title);
    if (add.kind === 'link') {
      if (!isSongLink(add.link)) return playScreen({ link: add.link }, card.title);
      player.play(trackForSong(add.link, player.queue, webTrackNow(add.link.url)), WHERE);
      return 'PLAYING';
    }
    const { item } = add;
    if (playsInBar(item) && isBarAudioPlatform(item.platform)) {
      const tracks = await loadWebItem(item.platform, item.externalId);
      if (tracks === null || tracks.length === 0) throw new Error('IT COULD NOT BE PLAYED.');
      player.playList(tracks, WHERE);
      return 'PLAYING';
    }
    const link = watchLinkForItem(item);
    if (link === null || !isQueueableWebLink(link)) throw new Error('IT COULD NOT BE PLAYED.');
    return playScreen({ link }, item.title);
  }

  return (
    // Just above the player in whichever shape it is (`--music-top`; its held height while the foot hides, foot-hide.ts), over
    // open windows; it never reaches the bar's keys.
    <div
      className={`pointer-events-none fixed z-popout flex justify-center ${beside !== null ? '' : `bottom-(--up-next-foot) p-2 ${half === null ? 'inset-x-0' : half === 0 ? 'left-0 w-1/2' : 'right-0 w-1/2'}`}`}
      style={beside === null ? ({ '--up-next-foot': 'var(--held-music-top, var(--music-top, 0px))' } as React.CSSProperties) : { left: beside.left, width: beside.width, top: beside.top, bottom: beside.bottom }}
      data-bar-up-next
    >
      <div className={`pointer-events-auto overflow-y-auto frame bg-hardware p-3 ${beside === null ? 'max-h-[calc(100dvh-var(--music-top,0px)-1rem)] w-[min(36rem,100%)]' : 'w-full'}`} style={beside === null ? undefined : { maxHeight: beside.maxHeight }} data-companion-avoid>
        {/* The bar ran out here, on the device that was playing: AUTOPLAY may run. */}
        <UpNextCards state={state} keyKind="play" onPress={press} words={WORDS} auto={{ leads: true, ranOutAt: barRanOutAt() }} />
      </div>
    </div>
  );
}
