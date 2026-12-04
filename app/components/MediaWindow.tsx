'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { FIELD_TIGHT, PLATE, PLATE_MAIN } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { floatingState, subscribeToFloating } from '../lib/ui/floating-player';
import { setSiteHidden } from '../lib/ui/site-hidden';
import type { WebStreamItem } from '../lib/web/dedupe';
import {
  closeMediaWindow,
  findsFailed,
  findsLanded,
  findsReading,
  findsWithPictures,
  MEDIA_FINDS_PAGE,
  MEDIA_FINDS_WIDER,
  MEDIA_WINDOW,
  MEDIA_WINDOW_PARAM,
  mediaTier,
  mediaWindowRequested,
  mediaWindowServerState,
  mediaWindowState,
  NO_FINDS,
  openMediaWindow,
  subscribeToMediaWindow,
  type Finds,
  type MediaTier,
} from '../lib/web/media-window';
import { getWebRepository } from '../lib/web/repository';
import { rowAddresses } from '../lib/web/row-addresses';
import { PLATFORM_LABELS } from '../lib/web/types';
import { parseWebSearch, searchAddress } from '../lib/web/web-filters';
import DockWindow from './DockWindow';
import MediaKindMark, { mediaMarkKind } from './MediaKindMark';
import { useMusicPlayer } from './MusicPlayerProvider';
import QueuePlaylists from './QueuePlaylists';
import WebLiveRooms from './WebLiveRooms';

/** Set as the window shuts to move the page itself (OPEN IN OS, a search on the page), so its shutting leaves the address to that move. */
let leavingForPage = false;

/**
 * THE MEDIA window (R1202-12 THE DOCK step 5; `app/lib/web/media-window.ts` says what each size shows). Reads what the site
 * already holds: the music bar (`useMusicPlayer`), the floating player's store, your playlists (`QueuePlaylists`, the queue
 * window's own tab), and the MEDIA stream's repository. Nothing new is stored, and the address is never written: the page's
 * own stream (`WebStream`) is not drawn in it.
 */
export default function MediaWindow() {
  const state = useSyncExternalStore(subscribeToMediaWindow, mediaWindowState, mediaWindowServerState);
  const search = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const asked = search.toString();

  useEffect(() => {
    if (mediaWindowRequested(asked)) openMediaWindow();
  }, [asked]);

  // However it was shut, `?mediawin=1` is spent with it (the FORUM window's way); the page's own address stays.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (state.open) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    // The window shut to move the page (OPEN IN OS, a search): a replace now would land after that move and undo it.
    if (leavingForPage) {
      leavingForPage = false;
      return;
    }
    if (!mediaWindowRequested(asked)) return;
    const rest = new URLSearchParams(asked);
    rest.delete(MEDIA_WINDOW_PARAM);
    const left = rest.toString();
    router.replace(left.length === 0 ? pathname : `${pathname}?${left}`);
  }, [state.open, asked, pathname, router]);

  if (!state.open) return null;

  return (
    <DockWindow
      title="MEDIA"
      id="media-window"
      onClose={closeMediaWindow}
      defaultSize={MEDIA_WINDOW.size}
      minSize={MEDIA_WINDOW.min}
      maximisable
      aboveBottomBar
      status="What is playing, your playlists and the newest finds, more as it grows"
    >
      <MediaWindowBody />
    </DockWindow>
  );
}

/**
 * The window's inside. `width`: what to draw before the body is first measured, and `finds`: a first screen of finds already
 * read (both for a server render, `check-media-window-render`; the window itself measures and reads).
 */
export function MediaWindowBody({ width: before = 0, finds: first }: { width?: number; finds?: WebStreamItem[] }) {
  const router = useRouter();

  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(before);
  useLayoutEffect(() => {
    const element = root.current;
    if (element === null) return;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const tier: MediaTier = mediaTier(width);
  const big = tier === 'big';

  const [text, setText] = useState('');
  // The search the big window ran in place ('' = the newest), apart from what is being typed.
  const [ran, setRan] = useState('');
  const [finds, setFinds] = useState<Finds>(() => (first === undefined ? NO_FINDS : { ...NO_FINDS, items: first, asked: true }));

  // Every read takes a ticket; only the newest one's answer lands, so a slow search can't overwrite a later one, and a
  // late MORE for an old search can't be added onto a new one.
  const ticket = useRef(0);
  // The finds are read once the window is wide enough to show them, and again when the big window searches in place.
  const read = useCallback(async (query: string, cursor: string | null) => {
    ticket.current += 1;
    const mine = ticket.current;
    setFinds((now) => findsReading(now, cursor));
    try {
      const repository = getWebRepository();
      const page =
        query.length === 0
          ? await repository.listItems({ cursor, limit: MEDIA_FINDS_PAGE })
          : await repository.searchItems({ query, cursor, limit: MEDIA_FINDS_PAGE });
      if (mine !== ticket.current) return;
      setFinds((now) => findsLanded(now, cursor, page));
    } catch {
      if (mine !== ticket.current) return;
      setFinds((now) => findsFailed(now, cursor));
    }
  }, []);
  const wantFinds = tier !== 'small';
  // The first screen: set only as the stream answers (the window reads "READING THE STREAM..." until then).
  useEffect(() => {
    if (!wantFinds || finds.asked) return;
    ticket.current += 1;
    const mine = ticket.current;
    getWebRepository()
      .listItems({ cursor: null, limit: MEDIA_FINDS_PAGE })
      .then(
        (page) => {
          if (mine === ticket.current) setFinds((now) => findsLanded(now, null, page));
        },
        () => {
          if (mine === ticket.current) setFinds((now) => findsFailed(now, null));
        },
      );
    return () => {
      // Shut or shrunk before it answered: a later read takes a new ticket, so this answer is dropped.
      if (mine === ticket.current) ticket.current += 1;
    };
  }, [wantFinds, finds.asked]);

  const onSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = text.trim();
    if (big) {
      // Big: the stream searched in the window; OPEN IN OS takes the same words to the page's whole search.
      setRan(typed);
      void read(typed, null);
      return;
    }
    // Small and wider: MEDIA's own search, on the page, in the site window.
    setSiteHidden(false);
    leavingForPage = true;
    router.push(searchAddress(parseWebSearch(typed)));
    closeMediaWindow();
  };

  const osHref = ran.length > 0 ? searchAddress(parseWebSearch(ran)) : '/media';
  const shown = big ? finds.items : findsWithPictures(finds.items, MEDIA_FINDS_WIDER);

  return (
    <div ref={root} className="flex h-full min-h-0 flex-col gap-2" data-media-window-tier={tier}>
      <div className="flex flex-wrap items-center gap-1">
        <form onSubmit={onSearch} className="flex min-w-0 flex-1 gap-1" role="search" data-media-window-search>
          <input
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={big ? 'SEARCH THE STREAM' : 'SEARCH MEDIA'}
            aria-label={big ? 'Search the stream in this window' : 'Search MEDIA'}
            className={`${FIELD_TIGHT} min-w-0 flex-1`}
          />
          <button type="submit" className={PLATE_MAIN} {...explain(big ? 'Searches the stream here, in the window.' : 'Searches MEDIA on its page, in the site window.')}>
            SEARCH
          </button>
        </form>
        <Link
          href={osHref}
          onClick={(event) => {
            // A press that opens a new tab (Ctrl, Cmd, Shift, the middle button) leaves this page and the window as they are.
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
            setSiteHidden(false);
            leavingForPage = true;
            closeMediaWindow();
          }}
          className={PLATE}
          data-media-window-open-in-os
          {...explain('Opens the MEDIA page in the site window, and shuts this window.', 'For the whole stream: every source, the filters and the players.')}
        >
          OPEN IN OS
        </Link>
      </div>

      <div className={`flex min-h-0 flex-1 gap-3 ${tier === 'small' ? 'flex-col overflow-y-auto' : ''}`}>
        <div className={`min-h-0 overflow-y-auto ${tier === 'small' ? '' : 'w-72 shrink-0'}`} data-media-window-column>
          <Part title="PLAYING NOW">
            <PlayingNow />
          </Part>
          <Part title="YOUR PLAYLISTS">
            <div data-media-window-playlists>
              <QueuePlaylists />
            </div>
          </Part>
        </div>

        {tier === 'small' ? null : (
          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto" data-media-window-finds>
            {big ? <WebLiveRooms query={ran} /> : null}
            <Part title={ran.length > 0 ? `FOUND: ${ran.toUpperCase()}` : 'NEWEST FINDS'}>
              {finds.failed ? (
                <p className="flex flex-wrap items-center gap-2 px-1 text-label">
                  THE STREAM COULD NOT BE READ.
                  <button type="button" onClick={() => void read(ran, finds.retry)} disabled={finds.busy} className={PLATE} data-media-window-retry {...explain('Reads the stream again.')}>
                    TRY AGAIN
                  </button>
                </p>
              ) : null}
              {!finds.failed && (finds.busy || !finds.asked) && finds.items.length === 0 ? <p className="px-1 text-label">READING THE STREAM...</p> : null}
              {!finds.failed && !finds.busy && finds.asked && shown.length === 0 ? <p className="px-1 text-label">NOTHING HERE YET.</p> : null}
              <ul className={`grid gap-2 ${big ? 'grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]' : 'grid-cols-2'}`}>
                {shown.map((item) => (
                  <FindCard key={item.id} item={item} />
                ))}
              </ul>
              {big && !finds.failed && finds.next !== null ? (
                <button type="button" onClick={() => void read(ran, finds.next)} disabled={finds.busy} className={`${PLATE} mt-2`} data-media-window-more {...explain('Reads the next screen of the stream into the window.')}>
                  {finds.busy ? 'READING...' : 'MORE'}
                </button>
              ) : null}
            </Part>
          </div>
        )}
      </div>
    </div>
  );
}

/** What is playing: the floating player's video, file or picture first (it is on screen), else the music bar's track. */
function PlayingNow() {
  const player = useMusicPlayer();
  const floating = useSyncExternalStore(subscribeToFloating, floatingState, floatingState);
  const entry = floating.entry;
  if (entry !== null) {
    const kind = entry.shape === 'picture' ? 'PICTURE' : entry.shape === 'audio' ? 'SOUND' : 'VIDEO';
    return (
      <p className="flex min-w-0 items-baseline gap-2 px-1 text-prose text-ink" data-media-window-playing="floating">
        <span className="shrink-0 text-label">{kind}</span>
        <span className="min-w-0 truncate font-strong">{entry.title}</span>
      </p>
    );
  }
  const track = player.track;
  if (track === undefined)
    return (
      <p className="px-1 text-label" data-media-window-playing="nothing">
        NOTHING PLAYING. PRESS PLAY ON ANY SONG OR VIDEO.
      </p>
    );
  return (
    <div className="flex min-w-0 items-center gap-2 px-1" data-media-window-playing="bar">
      <button
        type="button"
        onClick={player.toggle}
        aria-label={player.playing ? 'Pause' : 'Play'}
        aria-pressed={player.playing}
        className={PLATE}
        {...explain(player.playing ? 'Pauses the music bar.' : 'Plays the music bar.')}
      >
        {player.playing ? 'PAUSE' : 'PLAY'}
      </button>
      <span className="min-w-0">
        <span className="block truncate text-prose font-strong text-ink">{track.title}</span>
        {track.credit.length > 0 ? <span className="block truncate text-label">{track.credit}</span> : null}
      </span>
    </div>
  );
}

/** One find: its picture (hotlinked, as MEDIA shows it) or its kind's mark, its title and source; onto its own page. */
function FindCard({ item }: { item: WebStreamItem }) {
  const addresses = rowAddresses(item);
  const [missing, setMissing] = useState(false);
  const picture = addresses.thumb !== null && !missing ? addresses.thumb : null;
  const body = (
    <>
      <span className="flex aspect-video w-full items-center justify-center overflow-hidden border border-ink-plate bg-paper">
        {picture !== null ? (
          // eslint-disable-next-line @next/next/no-img-element -- hotlinked from the platform's own picture host, as MEDIA's rows are
          <img src={picture} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setMissing(true)} className="block h-full w-full object-cover" />
        ) : (
          <MediaKindMark kind={mediaMarkKind(item)} size="small" />
        )}
      </span>
      <span className="mt-1 block truncate text-prose text-ink">{item.title}</span>
      <span className="block truncate text-label">{[item.creator, PLATFORM_LABELS[item.platform]].filter(Boolean).join(' · ')}</span>
    </>
  );
  return (
    <li data-media-window-find={item.id}>
      {addresses.link !== null ? (
        <a
          href={addresses.link}
          target="_blank"
          rel="noopener noreferrer"
          className="block min-w-0 p-1 hover:bg-pointed"
          {...explain(`Opens it on ${PLATFORM_LABELS[item.platform]}, in a new tab.`)}
        >
          {body}
        </a>
      ) : (
        <span className="block min-w-0 p-1">{body}</span>
      )}
    </li>
  );
}

/** A part of the window: its name between two rules, as the FORUM window's and the DESK's are. */
function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-3 last:mb-0" data-media-window-part={title}>
      <div className="title-line text-ink">
        <span>{title}</span>
      </div>
      <div className="mt-1">{children}</div>
    </section>
  );
}
