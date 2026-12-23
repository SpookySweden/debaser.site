'use client';

import { useEffect, useState } from 'react';
import { PLATE_LARGE, PLATE_MAIN } from '../lib/ui/controls';
import { explain, NOTE } from '../lib/ui/explain';
import { closeFloatingIfMine, placeOf, playFloating, type RoomSource } from '../lib/ui/floating-player';
import { LINK_TITLE_MAX } from '../lib/watch/link-limits';
import type { WatchLink } from '../lib/watch/types';
import { embedWithPlace } from '../lib/web/embed-time';
import type { KinoTitle } from '../lib/web/kino';
import { vidsrcMovieEmbed, vidsrcTvEmbed } from '../lib/web/vidsrc-embeds';
import { askVidsrc } from '../lib/web/vidsrc-client';
import PlayerBox, { PipKey, usePlayingHere } from './PlayerBox';
import { WATCH_PLAYER_BOX, WATCH_PLAYING_LINE } from './KinoSources';

/**
 * VidSrc streaming source for KINO and media-server titles. Shows a PLAY ON VIDSRC button in the WATCH list
 * when VidSrc has the title. For TV shows, plays the picked season and episode.
 */

export function useVidsrcAvailable(title: KinoTitle | null): boolean {
  const [available, setAvailable] = useState(false);
  const type = title?.type;
  const tmdbId = title?.tmdbId;
  useEffect(() => {
    if (type === undefined || tmdbId === undefined) return;
    let current = true;
    void askVidsrc({ type, tmdbId }).then((result) => {
      if (current) setAvailable(result?.available === true);
    });
    return () => { current = false; };
  }, [type, tmdbId]);
  return available;
}

function vidsrcPlayId(tmdbId: number, season?: number, episode?: number): string {
  if (season !== undefined && episode !== undefined) return `vidsrc:${tmdbId}:${season}:${episode}`;
  return `vidsrc:${tmdbId}`;
}

function vidsrcRoomSource(title: string, embedUrl: string): RoomSource {
  const name = title.replace(/\s+/g, ' ').trim().slice(0, LINK_TITLE_MAX).trim() || 'VIDSRC';
  const link: WatchLink = { url: embedUrl, kind: 'embed', title: name };
  return { link };
}

export function VidSrcKey({
  kinoTitle,
  title,
  season,
  episode,
  open,
  only,
}: {
  kinoTitle: KinoTitle;
  title: string;
  season?: number;
  episode?: number;
  open: boolean;
  only: boolean;
}) {
  const embed = kinoTitle.type === 'movie'
    ? vidsrcMovieEmbed(kinoTitle.tmdbId)
    : vidsrcTvEmbed(kinoTitle.tmdbId, season, episode);
  const playId = vidsrcPlayId(kinoTitle.tmdbId, season, episode);
  const playing = usePlayingHere(playId);

  if (!open) return null;

  const episodeLabel = season !== undefined && episode !== undefined ? ` S${season}E${episode}` : '';

  const start = () => {
    playFloating({
      id: playId,
      title,
      shape: 'video',
      details: season !== undefined ? { season, episode } : undefined,
      room: vidsrcRoomSource(title, embed),
      player: {
        kind: 'frame',
        src: embedWithPlace(embed, null, placeOf(playId), window.location.origin),
        frameTitle: `VIDSRC player: ${title}${episodeLabel}`,
        referrerPolicy: 'no-referrer',
        sandbox: 'allow-scripts allow-same-origin',
        allow: 'autoplay; fullscreen',
        allowFullScreen: true,
        timeFrom: null,
      },
    });
  };

  return (
    <>
      <div className={`flex flex-wrap items-center gap-2 ${playing ? WATCH_PLAYING_LINE : ''}`} data-vidsrc>
        {playing ? (
          <button
            type="button"
            onClick={() => closeFloatingIfMine(playId)}
            aria-label={`Close the player for "${title}"`}
            className={`${PLATE_LARGE} min-h-tap`}
            {...explain('Stops this and closes its player.', 'Press VIDSRC again to watch from the start.')}
          >
            [ ■ CLOSE ]
          </button>
        ) : (
          <button
            type="button"
            onClick={start}
            aria-label={`Play "${title}"${episodeLabel} on VidSrc`}
            className={`${only ? PLATE_MAIN : PLATE_LARGE} min-h-tap`}
            {...explain(
              `Streams this from VidSrc, in its own player here.${episodeLabel ? ` Episode: ${episodeLabel.trim()}.` : ''}`,
              'A streaming source found for this title.',
              NOTE.leaves,
            )}
          >
            {`[ ▶ VIDSRC${episodeLabel} ]`}
          </button>
        )}
        {playing ? <PipKey id={playId} title={title} /> : null}
      </div>
      {playing ? (
        <PlayerBox
          id={playId}
          title={title}
          className={`${WATCH_PLAYER_BOX} aspect-video w-full border border-ink-plate bg-paper`}
        />
      ) : null}
    </>
  );
}
