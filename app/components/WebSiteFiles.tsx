'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { catalogueTrack } from '../lib/media/catalogue';
import type { CatalogueEntry, MediaKind } from '../lib/media/types';
import { PLATE, PLATE_LINK, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { ICON_MEDIA } from '../lib/ui/icons';
import { WEB_HREF } from '../lib/web/bridges';
import { SITE_FILES_SHOWN, SITE_SERVER_LABEL, siteFileHref } from '../lib/web/site-server';
import { closeFloatingIfMine, playFloating } from '../lib/ui/floating-player';
import { useAuth } from './AuthProvider';
import { useMusicPlayer } from './MusicPlayerProvider';
import PlayerBox, { PipKey, usePlayingHere } from './PlayerBox';
import SheetImage from './SheetImage';
import { SongMenuKey, SongMenuPanel } from './SongMenu';
import QueuePictureKey from './QueuePictureKey';
import WatchInRoomKey from './WatchInRoomKey';
import MediaThumb from './media-card/MediaThumb';

/**
 * DEBASER.SITE in an archive search: the site's own files the search finds (`siteFileMatches` in
 * app/lib/web/site-server.ts, from the catalogue the whole site shares, so a search costs no request), first, in
 * rows drawn like the archive's other rows (WebStream.tsx `WebRow`), with the server's name where another row
 * names its platform. Each plays or opens the way the media catalogue does: a track in the music bar (with its
 * song menu), a video in its own plain player or streamed to a room, a picture opened larger. Every row links to
 * the file on the catalogue page, where its uses, tags and EDIT are.
 */


const KIND_WORDS: Record<MediaKind, string> = { image: 'IMAGE', audio: 'AUDIO', video: 'VIDEO' };

/** Where the bar's globe sends a listener back to, for a track started here: the archive, as for any of its rows. */
const SITE_ORIGIN = { origin: 'shelf', href: WEB_HREF, where: 'MEDIA' } as const;

export default function WebSiteFiles({ matches }: { matches: readonly CatalogueEntry[] }) {
  const [all, setAll] = useState(false);

  if (matches.length === 0) return null;
  const shown = all ? matches : matches.slice(0, SITE_FILES_SHOWN);

  return (
    <section aria-label={`From ${SITE_SERVER_LABEL}, the site's own files`} className="mb-2" data-site-files={matches.length}>
      <p className="text-label font-bold text-ink-quiet">{`FROM ${SITE_SERVER_LABEL} :: ${matches.length} FILE${matches.length === 1 ? '' : 'S'}`}</p>
      <ul aria-label={`Files on ${SITE_SERVER_LABEL}`}>
        {/* ALL n FILES goes away when pressed, so focus moves to the first file it showed, as LOAD MORE does. */}
        {shown.map((entry, index) => (
          <SiteFileRow key={entry.item.id} entry={entry} focusFirst={all && index === SITE_FILES_SHOWN} />
        ))}
      </ul>
      {matches.length > shown.length ? (
        <button type="button" onClick={() => setAll(true)} className={`${PLATE} mt-1`} {...explain('Shows every one of the site\'s own files that match, not just the first few.', 'This site\'s files come first in a search over ALL SOURCES.')}>
          {`[ ALL ${matches.length} FILES ]`}
        </button>
      ) : null}
    </section>
  );
}

function SiteFileRow({ entry, focusFirst }: { entry: CatalogueEntry; focusFirst: boolean }) {
  const { item } = entry;
  const player = useMusicPlayer();
  const { user } = useAuth();
  /** A picture opened larger. A video's player is the site's one floating player (FloatingPlayer.tsx). */
  const [open, setOpen] = useState(false);
  const playId = `file:${item.id}`;
  const playing = usePlayingHere(playId);
  const [menuOpen, setMenuOpen] = useState(false);
  const track = item.kind === 'audio' ? catalogueTrack(item, player.queue) : undefined;
  const who = item.credit.length > 0 ? item.credit : item.uploadedByLabel;
  const title = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (focusFirst) title.current?.focus();
  }, [focusFirst]);

  return (
    <li className="rule-pixel py-2" data-site-file={item.kind}>
      <div className="flex items-start gap-2">
        {/* The same fixed box as every archive row: the picture itself, or the stand-in for sound and video. */}
        <span className="block h-18 w-24 shrink-0 overflow-hidden border border-ink-plate bg-paper">
          {item.kind === 'image' ? (
            <button
              type="button"
              onClick={() => setOpen((current) => !current)}
              aria-expanded={open}
              aria-label={open ? `Close the picture "${item.title}"` : `Open the picture "${item.title}" larger`}
              className="block h-full w-full cursor-pointer"
              {...explain(open ? 'Closes the larger picture.' : 'Opens this picture larger, here in the list.', 'A picture from the site\'s own files.')}
            >
              <SheetImage src={item.src} alt="" width={96} height={72} sizes="96px" compact fit={{ mode: 'cover' }} />
            </button>
          ) : (
            <MediaThumb src={null} kind={item.kind} />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p ref={title} tabIndex={-1} className="text-sm font-bold text-ink wrap-anywhere">
            {item.title}
          </p>
          {who.length > 0 ? <p className="text-label text-ink wrap-anywhere">{who}</p> : null}

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-label">
            <span className="font-bold text-ink-quiet">{KIND_WORDS[item.kind]}</span>
            <time dateTime={item.createdAt} className="text-ink">
              {item.createdAt.slice(0, 10)}
            </time>
            {item.length.length === 0 ? null : <span className="text-ink">{item.length}</span>}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-1">
            <span className="bg-ice-pale px-1 text-label font-bold text-ink">{SITE_SERVER_LABEL}</span>
            {track !== undefined ? (
              <>
                <button
                  type="button"
                  onClick={() => player.play(track, SITE_ORIGIN)}
                  aria-label={`Play "${item.title}" in the music player`}
                  className={PLATE}
                  {...explain('Plays this track in the music bar at the foot of the screen.', 'One of the site\'s own music files; it keeps playing as you move round the site.')}
                >
                  [ ▶ PLAY ]
                </button>
                <SongMenuKey open={menuOpen} onToggle={() => setMenuOpen((current) => !current)} title={track.title} />
              </>
            ) : null}
            {item.kind === 'video' ? (
              <button
                type="button"
                onClick={() => {
                  if (playing) closeFloatingIfMine(playId);
                  else playFloating({ id: playId, title: item.title, shape: 'video', room: { mediaItemId: item.id }, player: { kind: 'file', src: item.src } });
                }}
                aria-expanded={playing}
                aria-label={playing ? `Close the player for "${item.title}"` : `Play "${item.title}" here`}
                className={playing ? PLATE_PRESSED : PLATE}
                {...explain(playing ? 'Stops this video and closes its player.' : 'Plays this video here, in the floating player.', 'One of the site\'s own video files. The player can float over the site while you read on.')}
              >
                {playing ? '[ ■ CLOSE ]' : '[ ▶ PLAY ]'}
              </button>
            ) : null}
            {item.kind === 'video' && playing ? <PipKey id={playId} title={item.title} /> : null}
            {item.kind === 'video' && user !== null ? <WatchInRoomKey source={{ mediaItemId: item.id }} playId={playId} title={item.title} /> : null}
            {item.kind === 'image' ? <QueuePictureKey url={item.src} title={item.title} /> : null}
            {item.kind === 'image' ? (
              <button
                type="button"
                onClick={() => setOpen((current) => !current)}
                aria-expanded={open}
                aria-label={open ? `Close the picture "${item.title}"` : `View "${item.title}" larger`}
                className={open ? PLATE_PRESSED : PLATE}
                {...explain(open ? 'Closes the larger picture.' : 'Opens this picture larger, here in the list.', 'A picture from the site\'s own files.')}
              >
                {open ? '[ ■ CLOSE ]' : '[ VIEW ]'}
              </button>
            ) : null}
            <Link href={siteFileHref(entry)} aria-label={`In the catalogue: "${item.title}" on the media catalogue page, where it is used`} className={PLATE_LINK} {...explain('Goes to this file in FILES, the catalogue of the site\'s own files.', 'Shows where on the site the file is used.')}>
              {`[ ${ICON_MEDIA} IN THE CATALOGUE ]`}
            </Link>
          </div>

          {track !== undefined && menuOpen ? <SongMenuPanel track={track} fromShelf onClose={() => setMenuOpen(false)} /> : null}
        </div>
      </div>

      {/* Nothing large loads until it is asked for. What was uploaded is what plays (no transcoding). */}
      {open && item.kind === 'image' ? (
        <div className="mt-2 max-w-md border border-ink bg-paper">
          <SheetImage src={item.src} alt={item.title} width={item.width ?? 352} height={item.height ?? 352} sizes="(max-width: 640px) 90vw, 448px" />
        </div>
      ) : null}
      {playing && item.kind === 'video' ? <PlayerBox id={playId} title={item.title} className="mt-2 aspect-video w-full max-w-md border border-ink bg-ink-plate" /> : null}
    </li>
  );
}
