'use client';

import Link from 'next/link';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  MUSIC_HREF,
  closeMusic,
  musicRequested,
  musicScreenRequested,
  musicWindowState,
  openMusic,
  showMusicScreen,
  subscribeToMusicWindow,
  type MusicScreen,
} from '../lib/audio/music-window';
import DockWindow from './DockWindow';
import { useBesidePanel } from '../lib/ui/beside-panel';
import PersonalLibrary from './PersonalLibrary';
import VanityView from './VanityView';
import { explain } from '../lib/ui/explain';

/** The screens drawn inside the window (CATALOGUE is a page, so its tab is a link). */
const SCREENS: { screen: MusicScreen; label: string }[] = [
  { screen: 'mine', label: 'MY MUSIC' },
  { screen: 'vanity', label: 'VANITY' },
];

const TAB = 'key px-2 py-1 text-label max-sm:min-h-tap max-sm:px-3 max-sm:text-sm';

/**
 * The music window, docked beside the board, with two screens.
 *
 * Drawn once, in `layout.tsx`, outside the page - which is what makes it a window: opening it,
 * filtering it or folding a folder re-renders *this*, and the board behind it is not touched at all.
 * Nothing about the board's state is involved and no provider value changes, so a reader can dig
 * through the shelf mid-thread without the thread moving under them.
 *
 * **One screen since 2026-10-24.** The window is the reader's own music: what they liked, and the
 * lists they made. The ARCHIVE screen - the file browser the shelf had always been - moved to the
 * media catalogue page (`/files?kind=audio`, SPEC-media-catalogue.md, decisions 2 and 3), where every
 * file the site holds is listed; the tab that used to switch to it is a link there now, so a reader
 * who reaches for it still gets the shelf, on the page that holds it. `/forum?music=1` and
 * `/forum?music=mine` both open this window.
 */
/** Its first size, and the smallest it goes; it opens beside the side panel, not over its key (R1204-04). */
const MUSIC_WINDOW = { size: { w: 576, h: 700 }, min: { w: 380, h: 260 } };

export default function MusicWindow() {
  const state = useSyncExternalStore(subscribeToMusicWindow, musicWindowState, musicWindowState);
  const search = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  /** The query as it stands, without the `?`: what the address asks for, if it asks for anything. */
  const asked = search.toString();
  const query = asked.length === 0 ? '' : `?${asked}`;

  // Read whenever the address changes rather than only as the window mounts: the MUSIC shelf and the
  // board share a route, so a link to `/forum?music=1` changes the query without remounting anything.
  useEffect(() => {
    if (musicRequested(query)) openMusic(musicScreenRequested(query));
  }, [query]);

  /**
   * Closes the window, and spends the address with it, so the same link works twice.
   */
  const close = useCallback(() => {
    closeMusic();

    if (musicRequested(query)) router.replace(pathname);
  }, [pathname, query, router]);

  useBesidePanel('music', MUSIC_WINDOW, state.open);
  if (!state.open) return null;

  return (
    <DockWindow
      // One word: the tabs right under it already say which screen is on (SPEC-efficiency.md).
      title="MUSIC"
      foldKey="music"
      onClose={close}
      id="music"
      defaultSize={MUSIC_WINDOW.size}
      minSize={MUSIC_WINDOW.min}
    >
      {/* FILES is the link to the page the shelf moved to (the catalogue's music); MY MUSIC and VANITY
          are this window's screens. It said CATALOGUE until that page was named FILES (Luke, 2026-11-04). */}
      <div className="mb-2 flex flex-wrap items-stretch gap-1">
        <Link href={MUSIC_HREF} onClick={close} className={`${TAB} cursor-pointer`} {...explain('Closes this window and goes to the FILES page\'s music: every song the site holds.', 'The shelf of all the music lives there now.')}>
          [ FILES ]
        </Link>
        {SCREENS.map(({ screen, label }) =>
          state.screen === screen ? (
            <span key={screen} aria-current="true" className={`${TAB} key-fill [--key-fill:var(--color-ink)] text-paper`}>
              [ {label} ]
            </span>
          ) : (
            <button key={screen} type="button" onClick={() => showMusicScreen(screen)} className={`${TAB} cursor-pointer`} {...explain(screen === 'vanity' ? 'Shows VANITY: the site\'s own MP3s by artist, album and song, with picks.' : 'Shows MY MUSIC: your own music.', 'One screen of this window at a time.')}>
              [ {label} ]
            </button>
          ),
        )}
      </div>

      {state.screen === 'vanity' ? <VanityView /> : <PersonalLibrary />}
    </DockWindow>
  );
}
