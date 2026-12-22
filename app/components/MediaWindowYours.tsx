'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import type { Playlist } from '../lib/audio/library';
import { readPlays, subscribePlays } from '../lib/history/plays';
import type { Play } from '../lib/history/types';
import { browserHref } from '../lib/seeing/address';
import { askToSee } from '../lib/seeing/ask';
import { keptAddress } from '../lib/seeing/pages';
import { keptPages, keptPagesOnServer, openKeptPagesOf, subscribeToKeptPages } from '../lib/seeing/pages-store';
import { PLATE, PLATE_MAIN } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { setSiteHidden } from '../lib/ui/site-hidden';
import { ownRoomState, subscribeToOwnRoom } from '../lib/watch/own-room-client';
import { upcoming } from '../lib/watch/rules';
import { useWatchRoom } from '../lib/watch/use-watch-room';
import { useBesideRoom } from '../lib/web/media-beside-room';
import type { WebStreamItem } from '../lib/web/dedupe';
import { closeMediaWindow, leaveForPage, queuePicture } from '../lib/web/media-window';
import type { ExtraHosts } from '../lib/web/row-addresses';
import type { WebItem } from '../lib/web/types';
import { useYourYouTube } from '../lib/web/use-your-youtube';
import { YOUTUBE_LINK_ON } from '../lib/web/youtube-link';
import { ACCOUNT_GIVES } from './AccountWindow';
import { useAuth } from './AuthProvider';
import { canResume, resume } from './HistoryWindow';
import MediaGridCard from './MediaGridCard';
import MediaPictureCard from './MediaPictureCard';
import { gridClass, QueuedCard } from './MediaWatching';
import { useMusicLibrary } from './MusicLibraryProvider';
import { useMusicPlayer } from './MusicPlayerProvider';
import QueuePlaylists from './QueuePlaylists';
import WatchLaterShelf from './WatchLaterShelf';
import { FILTER_KEY, FILTER_KEY_ON } from './WebFilterFold';
import WebYouTubeHome from './WebYouTubeHome';

/** The YOURS area's id, for the key's `aria-controls`. */
export const MEDIA_WINDOW_YOURS_ID = 'media-window-yours';

export type YoursList = 'up-next' | 'later' | 'playlists' | 'kept' | 'history' | 'youtube';

const LISTS: readonly { list: YoursList; label: string; what: string; why: string }[] = [
  { list: 'up-next', label: 'UP NEXT', what: "Your room's queue, in the order it plays.", why: 'UP NEXT on any card adds to it.' },
  { list: 'later', label: 'WATCH LATER', what: 'What you saved for later, from any source, newest first.', why: 'WATCH LATER under MORE on any card saves it.' },
  { list: 'playlists', label: 'PLAYLISTS', what: 'Your playlists. A press on one opens its songs.', why: 'PLAY makes it your queue; + QUEUE adds it to the end.' },
  { list: 'kept', label: 'KEPT', what: 'The pages you kept in BROWSER.', why: 'A press opens it in BROWSER.' },
  { list: 'history', label: 'HISTORY', what: 'What you played, newest first.', why: 'A press puts it on again, from where you left it. HISTORY on the dock has the whole log.' },
  { list: 'youtube', label: 'YOUR YOUTUBE', what: "New videos from the YouTube channels you watch, and your likes.", why: 'It needs YouTube linked to your account.' },
];

/**
 * The lists that are kept on an account. Signed out, or a room's guest, these say what an account adds in their place; UP NEXT
 * (a visitor's room is kept in the browser) and HISTORY (kept in the browser) work without one, so they show (coordinator-1206,
 * 2026-12-06: hiding things that work would read as broken).
 */
const NEEDS_ACCOUNT: readonly YoursList[] = ['later', 'playlists', 'kept', 'youtube'];

/** Cards a list shows at first (HISTORY, YOUR YOUTUBE); MORE shows this many more. */
const STEP = 24;

/**
 * YOURS, the MEDIA window's stage 4 (R1205-10, SPEC-media-window.md; Luke, 2026-12-05: "keep most things consolidated under one
 * button, with specific important buttons being one click only"). One YOURS key beside FILTERS; it opens on UP NEXT (coordinator-1206,
 * a default Luke may reverse), with one key each for UP NEXT, WATCH LATER, PLAYLISTS, KEPT, HISTORY and YOUR YOUTUBE, and the list shows as
 * the window's cards in the grid's place (the feed waits underneath, as it was). Esc or the key again shuts it.
 *
 * Every list is the site's own, read the way its own place reads it: your room's queue (WATCHING's UP NEXT), MY MUSIC's
 * playlists, opened through QUEUE's own playlist list (`QueuePlaylists`, never a copy), BROWSER's kept pages (yours only),
 * HISTORY's log and its [ ▶ ], and the MEDIA page's YOUR YOUTUBE (`WebYouTubeHome`) with the grid's cards. Signed out, or
 * a room's guest, UP NEXT and HISTORY still show, and PLAYLISTS, KEPT and YOUR YOUTUBE say what an account adds (the
 * ACCOUNT window's words) in their place.
 */
export default function MediaWindowYours({
  columns,
  extraHosts,
  canGrow,
  canPreview,
  onWatch,
  onShut,
}: {
  columns: number;
  extraHosts: ExtraHosts;
  canGrow: boolean;
  canPreview: boolean;
  onWatch: (item: WebStreamItem) => void;
  onShut: () => void;
}) {
  const { user } = useAuth();
  // A room's guest is signed in with no address (an anonymous session): an account is what YOURS needs.
  const member = user !== null && user.email !== '';
  const [list, setList] = useState<YoursList>('up-next');

  /** Esc anywhere in it but a menu or a pop-up (which keep their own): YOURS shuts and the feed is back. */
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    onShut();
  };

  return (
    <div id={MEDIA_WINDOW_YOURS_ID} className="flex min-h-0 flex-1 flex-col gap-2" onKeyDown={onKey} data-media-window-yours data-keeps-escape>
      <div role="group" aria-label="Yours" className="flex flex-wrap items-center gap-1 px-1">
        {LISTS.map((each) => {
          const on = list === each.list;
          return (
            <button
              key={each.list}
              type="button"
              onClick={() => setList(each.list)}
              aria-pressed={on}
              className={on ? FILTER_KEY_ON : FILTER_KEY}
              data-media-window-yours-list={each.list}
              {...explain(each.what, each.why)}
            >
              {on ? each.label : `[ ${each.label} ]`}
            </button>
          );
        })}
      </div>
      <div className="dock-gap-foot min-h-32 flex-1 overflow-y-auto overflow-x-hidden px-1 pb-4" data-media-window-yours-cards={list}>
        {!member && NEEDS_ACCOUNT.includes(list) ? <SignedOut list={LISTS.find((each) => each.list === list)?.label ?? ''} /> : null}
        {list === 'up-next' ? <UpNext columns={columns} /> : null}
        {list === 'history' ? <History columns={columns} /> : null}
        {member && list === 'later' ? (
          <WatchLaterShelf
            page={false}
            listClass={gridClass(columns)}
            renderCard={(item, index, hosts) => <MediaGridCard item={item} index={index} columns={columns} extraHosts={hosts} found canGrow={canGrow} canPreview={canPreview} onWatch={onWatch} />}
          />
        ) : null}
        {member && list === 'playlists' ? <Playlists columns={columns} /> : null}
        {member && list === 'kept' ? <Kept columns={columns} me={user.id} /> : null}
        {member && list === 'youtube' ? <YourYouTubeList columns={columns} extraHosts={extraHosts} canGrow={canGrow} canPreview={canPreview} onWatch={onWatch} /> : null}
      </div>
    </div>
  );
}

/** A list with nothing in it says so, and how to fill it. */
function Empty({ words }: { words: string }) {
  return (
    <p className="py-2 text-label text-ink" data-media-window-yours-empty>
      {words}
    </p>
  );
}

/** Off to a page (BROWSER, the account page): the window shuts as OPEN IN OS shuts it, and the page is shown. */
function leaveWindow() {
  setSiteHidden(false);
  leaveForPage();
  closeMediaWindow();
}

/** In a list kept on an account (WATCH LATER, PLAYLISTS, KEPT, YOUR YOUTUBE), signed out: what that list and an account add, and LOG IN. */
function SignedOut({ list }: { list: string }) {
  return (
    <div className="py-2" data-media-window-yours-account>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Link href="/account" onClick={leaveWindow} className={PLATE_MAIN} {...explain('Goes to the account page to log in or make an account, and shuts this window.', 'The forms live on the page.')}>
          [ LOG IN ]
        </Link>
        <p className="min-w-0 grow basis-64 text-label text-ink">
          {list} NEEDS AN ACCOUNT. UP NEXT AND HISTORY WORK WITHOUT ONE, IN THIS BROWSER. AN ACCOUNT ALSO GIVES YOU:
        </p>
      </div>
      <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {ACCOUNT_GIVES.map((part) => (
          <li key={part.mark} className="text-label text-ink">
            <span className="font-strong">{part.title}</span> · {part.words}
          </li>
        ))}
      </ul>
    </div>
  );
}

function UpNext({ columns }: { columns: number }) {
  const own = useSyncExternalStore(subscribeToOwnRoom, ownRoomState, ownRoomState);
  const { read } = useWatchRoom(own.roomId, { follow: false });
  if (read === undefined) return <p className="py-2 text-label text-ink">READING YOUR QUEUE...</p>;
  const queued = read === null ? [] : upcoming(read.queue);
  if (queued.length === 0) return <Empty words="NOTHING QUEUED. UP NEXT ON A CARD ADDS IT HERE." />;
  return (
    <ul aria-label="Up next in your room" className={gridClass(columns)}>
      {queued.map((entry) => (
        <QueuedCard key={entry.id} entry={entry} />
      ))}
    </ul>
  );
}

/** A playlist's cover: the picture of its first video YouTube has one for, or none (its mark). */
function coverOf(list: Playlist): string | null {
  for (const item of list.items) {
    const picture = queuePicture(item.link ?? null);
    if (picture !== null) return picture;
  }
  return null;
}

function Playlists({ columns }: { columns: number }) {
  const library = useMusicLibrary();
  const [open, setOpen] = useState<string | null>(null);
  const lists = library.playlists;
  if (lists.length === 0) return <Empty words="NO PLAYLISTS YET. SAVE AS PLAYLIST IS UNDER YOUR QUEUE, AND THE PLAYLIST KEY IS ON EVERY SONG." />;
  const chosen = lists.find((each) => each.id === open) ?? null;
  return (
    <>
      <ul aria-label="Your playlists" className={gridClass(columns)}>
        {lists.map((each) => (
          <MediaPictureCard
            key={each.id}
            id={each.id}
            picture={coverOf(each)}
            mark="audio"
            title={`${each.name} (${each.items.length})`}
            quiet={each.items.length === 1 ? '1 THING' : `${each.items.length} THINGS`}
            pressed={open === each.id}
            onPress={() => setOpen(open === each.id ? null : each.id)}
            what={open === each.id ? 'Folds this playlist shut.' : 'Opens this playlist under the cards: its songs, PLAY and + QUEUE.'}
            why="The same list as QUEUE's PLAYLISTS tab."
            data={{ 'data-media-window-playlist': each.name }}
          />
        ))}
      </ul>
      {chosen !== null ? (
        <section aria-label={`In ${chosen.name}`} className="mt-3 border border-ink-plate bg-paper" data-media-window-playlist-songs={chosen.name}>
          <QueuePlaylists key={chosen.id} only={chosen.id} />
        </section>
      ) : null}
    </>
  );
}

function Kept({ columns, me }: { columns: number; me: string }) {
  const router = useRouter();
  const pages = useSyncExternalStore(subscribeToKeptPages, keptPages, keptPagesOnServer);
  useEffect(() => void openKeptPagesOf(me), [me]);
  // Yours only: the site's shared store lists everyone's.
  const mine = useMemo(() => pages.filter((page) => page.ownerId === me), [pages, me]);
  if (mine.length === 0) return <Empty words="NOTHING KEPT YET. KEEP PAGE IN BROWSER KEEPS A PAGE HERE." />;
  return (
    <ul aria-label="Pages you kept" className={gridClass(columns)}>
      {mine.map((page) => (
        <MediaPictureCard
          key={page.id}
          id={page.id}
          picture={page.picture}
          mark="text"
          title={page.title}
          quiet={[page.site, page.date].filter((part) => part.length > 0).join(' · ')}
          onPress={() => {
            askToSee(page.hasCopy ? keptAddress(page.id) : page.address);
            leaveWindow();
            router.push(browserHref(null));
          }}
          what={page.hasCopy ? 'Opens the kept copy of this page in BROWSER, and shuts this window.' : 'Opens this page in BROWSER, and shuts this window.'}
          why={page.hasCopy ? 'It is still there if the real page changes or goes.' : 'To see it without leaving the site.'}
        />
      ))}
    </ul>
  );
}

const PLAY_MARKS = { song: 'audio', video: 'video', book: 'text' } as const;

/** When, as HISTORY's day stamps say it: today's time, else the day. */
function whenOf(at: string): string {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return '';
  const today = new Date();
  return date.toDateString() === today.toDateString() ? `TODAY ${date.toTimeString().slice(0, 5)}` : `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function History({ columns }: { columns: number }) {
  const router = useRouter();
  const player = useMusicPlayer();
  const [plays, setPlays] = useState<Play[] | null>(null);
  const [shown, setShown] = useState(STEP);
  /** Videos put on from here: each sets your room and MEDIA side by side once it opens (WATCHING's way). */
  const [played, setPlayed] = useState(0);
  useEffect(() => {
    let alive = true;
    const read = () =>
      void readPlays(200)
        .then((found) => {
          if (alive) setPlays(found);
        })
        .catch(() => {
          if (alive) setPlays([]);
        });
    read();
    const off = subscribePlays(read);
    return () => {
      alive = false;
      off();
    };
  }, []);
  // The same thing played again shows once, at its newest.
  const lines = useMemo(() => {
    const seen = new Set<string>();
    return (plays ?? []).filter((play) => {
      const key = `${play.kind}:${play.ref}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [plays]);
  if (plays === null) return <p className="py-2 text-label text-ink">READING YOUR HISTORY...</p>;
  if (lines.length === 0) return <Empty words="NOTHING PLAYED YET. WHAT YOU PLAY ON THE SITE SHOWS HERE." />;
  return (
    <>
      <ul aria-label="What you played" className={gridClass(columns)}>
        {lines.slice(0, shown).map((play) => {
          const again = canResume(play);
          return (
            <MediaPictureCard
              key={play.id}
              id={play.id}
              picture={play.picture}
              mark={PLAY_MARKS[play.kind]}
              title={play.title || 'UNTITLED'}
              quiet={[play.maker, whenOf(play.playedAt)].filter((part) => part.length > 0).join(' · ')}
              disabled={!again}
              onPress={() => {
                resume(play, player, (href) => router.push(href), null);
                if (play.kind === 'video') setPlayed((was) => was + 1);
              }}
              what={again ? (play.kind === 'book' ? 'Opens the book at your place.' : play.kind === 'song' ? 'Plays the song again, from where you left it.' : 'Puts the video on again in your room, from where you left it.') : 'This one cannot be played again here.'}
              why="HISTORY on the dock has the whole log, and how each reached you."
            />
          );
        })}
      </ul>
      {played > 0 ? <BesideRoom key={played} /> : null}
      {lines.length > shown ? (
        <div className="flex justify-center pt-3">
          <button type="button" onClick={() => setShown(shown + STEP)} className={PLATE} {...explain('Shows more of what you played.', 'Older ones come below these.')}>
            MORE
          </button>
        </div>
      ) : null}
    </>
  );
}

/** Your room's window, opening for a video put on from YOURS, and MEDIA set side by side, MEDIA in front (`useBesideRoom`). */
function BesideRoom() {
  useBesideRoom();
  return null;
}

function YourYouTubeList({
  columns,
  extraHosts,
  canGrow,
  canPreview,
  onWatch,
}: {
  columns: number;
  extraHosts: ExtraHosts;
  canGrow: boolean;
  canPreview: boolean;
  onWatch: (item: WebStreamItem) => void;
}) {
  // The MEDIA page's own read (Google is asked once a page load, however often it is opened).
  const youtube = useYourYouTube();
  const [shown, setShown] = useState(STEP);
  if (!YOUTUBE_LINK_ON) return <Empty words="YOUR YOUTUBE IS NOT SWITCHED ON HERE YET." />;
  const card = (item: WebItem) => (
    <MediaGridCard key={item.id} item={{ ...item, alsoOn: [] }} index={youtube.items.indexOf(item)} columns={columns} extraHosts={extraHosts} found={false} canGrow={canGrow} canPreview={canPreview} onWatch={onWatch} />
  );
  return <WebYouTubeHome youtube={youtube} signedIn shown={shown} onMore={() => setShown(shown + STEP)} renderRow={card} listClass={gridClass(columns)} keyClass={PLATE} />;
}
