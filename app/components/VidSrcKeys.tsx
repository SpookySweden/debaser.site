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
import { EMBED_SOURCES } from '../lib/web/embed-sources';
import { askVidsrc } from '../lib/web/vidsrc-client';
import PlayerBox, { PipKey, usePlayingHere } from './PlayerBox';
import { WATCH_PLAYER_BOX, WATCH_PLAYING_LINE } from './KinoSources';

/**
 * VidSrc streaming source for KINO and media-server titles. Shows a PLAY ON VIDSRC button in the WATCH list
 * when VidSrc has the title. For TV shows, plays the picked season and episode.
 */

export type VidsrcState = 'loading' | 'available' | 'unavailable';

export function useVidsrcAvailable(title: KinoTitle | null): VidsrcState {
  // The answer keeps the title it is about, so another title reads as still being asked until its own answer comes.
  const [answer, setAnswer] = useState<{ type: string; tmdbId: number; state: VidsrcState } | null>(null);
  const type = title?.type;
  const tmdbId = title?.tmdbId;
  useEffect(() => {
    if (type === undefined || tmdbId === undefined) return;
    let current = true;
    void askVidsrc({ type, tmdbId }).then((result) => {
      if (current) setAnswer({ type, tmdbId, state: result?.available === true ? 'available' : 'unavailable' });
    });
    return () => { current = false; };
  }, [type, tmdbId]);
  return answer !== null && answer.type === type && answer.tmdbId === tmdbId ? answer.state : 'loading';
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
    <EmbedSourceButton
      playId={playId}
      label="VIDSRC"
      embed={embed}
      title={title}
      episodeLabel={episodeLabel}
      season={season}
      episode={episode}
      only={only}
    />
  );
}

function embedPlayId(sourceId: string, tmdbId: number, season?: number, episode?: number): string {
  if (season !== undefined && episode !== undefined) return `${sourceId}:${tmdbId}:${season}:${episode}`;
  return `${sourceId}:${tmdbId}`;
}

function embedRoomSource(label: string, embedUrl: string): RoomSource {
  const name = label.slice(0, LINK_TITLE_MAX).trim() || 'STREAM';
  const link: WatchLink = { url: embedUrl, kind: 'embed', title: name };
  return { link };
}

function EmbedSourceButton({
  playId,
  label,
  embed,
  title,
  episodeLabel,
  season,
  episode,
  only,
}: {
  playId: string;
  label: string;
  embed: string;
  title: string;
  episodeLabel: string;
  season?: number;
  episode?: number;
  only: boolean;
}) {
  const playing = usePlayingHere(playId);

  const start = () => {
    playFloating({
      id: playId,
      title,
      shape: 'video',
      details: season !== undefined ? { season, episode } : undefined,
      room: embedRoomSource(title, embed),
      player: {
        kind: 'frame',
        src: embedWithPlace(embed, null, placeOf(playId), window.location.origin),
        frameTitle: `${label} player: ${title}${episodeLabel}`,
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
      <div className={`flex flex-wrap items-center gap-2 ${playing ? WATCH_PLAYING_LINE : ''}`} data-embed-source>
        {playing ? (
          <button
            type="button"
            onClick={() => closeFloatingIfMine(playId)}
            aria-label={`Close the player for "${title}"`}
            className={`${PLATE_LARGE} min-h-tap`}
            {...explain('Stops this and closes its player.', `Press ${label} again to watch from the start.`)}
          >
            [ ■ CLOSE ]
          </button>
        ) : (
          <button
            type="button"
            onClick={start}
            aria-label={`Play "${title}"${episodeLabel} on ${label}`}
            className={`${only ? PLATE_MAIN : PLATE_LARGE} min-h-tap`}
            {...explain(
              `Streams this from ${label}, in its own player here.${episodeLabel ? ` Episode: ${episodeLabel.trim()}.` : ''}`,
              'A streaming source for this title.',
              NOTE.leaves,
            )}
          >
            {`[ ▶ ${label}${episodeLabel} ]`}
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

const FALLBACKS = EMBED_SOURCES.filter((s) => s.id !== 'vidsrc');
export const FALLBACK_COUNT = FALLBACKS.length;

/** Fallback embed sources: shown alongside VidSrc (as alternatives for specific episodes) or alone when VidSrc is unavailable. */
export function FallbackEmbedKeys({
  kinoTitle,
  title,
  season,
  episode,
  open,
}: {
  kinoTitle: KinoTitle;
  title: string;
  season?: number;
  episode?: number;
  open: boolean;
}) {
  if (!open) return null;
  const episodeLabel = season !== undefined && episode !== undefined ? ` S${season}E${episode}` : '';

  return (
    <>
      {FALLBACKS.map((source) => {
        const embed = kinoTitle.type === 'movie'
          ? source.movieUrl(kinoTitle.tmdbId)
          : source.tvUrl(kinoTitle.tmdbId, season, episode);
        const playId = embedPlayId(source.id, kinoTitle.tmdbId, season, episode);
        return (
          <EmbedSourceButton
            key={source.id}
            playId={playId}
            label={source.label}
            embed={embed}
            title={title}
            episodeLabel={episodeLabel}
            season={season}
            episode={episode}
            only={false}
          />
        );
      })}
    </>
  );
}
