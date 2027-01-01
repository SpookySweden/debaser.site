'use client';

import { UnknownMark } from './media-card/UnknownMark';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { closeFloatingIfMine, floatingState, playCount, playFloating } from '../lib/ui/floating-player';
import { PLATE_LARGE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import type { WebStreamItem } from '../lib/web/dedupe';
import { mediaServer, playerSandbox, type MediaServerId } from '../lib/web/media-servers';
import { seasonsLine, type KinoTitle } from '../lib/web/kino';
import { heldEpisodes, mediaPlayUrl, type MediaInfo, type PlayChoice } from '../lib/web/media-titles';
import { allAddNote, choiceFor, episodeName, filmParts, firstPick, pickedLine, pickedPart, pickHolders, pickTarget, roomAddFor, type ServerPick } from '../lib/web/server-picks';
import ServerPickers from './ServerPickers';
import { rowAddresses } from '../lib/web/row-addresses';
import { PLATFORM_LABELS, type WebItem } from '../lib/web/types';
import { webReaderHeaders } from '../lib/web/web-session';
import { contentLanguage } from '../lib/web/language';
import { burnedInSubtitles } from '../lib/web/subtitles';
import AudioSubsFlags from './AudioSubsFlags';
import { useKinoSources, WATCH_PLAYER_BOX, WATCH_PLAYING_LINE, WatchList, watchCount } from './KinoSources';
import KinoSeriesAdd from './KinoSeriesAdd';
import PlayerBox, { PipKey, usePlayingHere } from './PlayerBox';
import WatchInRoomKey from './WatchInRoomKey';
import FindInRoomKey from './FindInRoomKey';
import WebDownloadKey from './WebDownloadKey';
import { LetterPlaylistKey, MoreKeys, ThumbOpen } from './WebRowKeys';
import { WebDiscussKey } from './WebBridgeKeys';
import FeedbackKey from './FeedbackKey';
import MediaThumb from './media-card/MediaThumb';

/**
 * One title from Luke's or a friend's media server (SPEC-media-servers.md), in the /web stream.
 *
 * One row whatever the number of servers holding it. Its WATCH list has a large line for each server, with the free copies and
 * free services of the same TMDB number after them; a show has large SEASON and EPISODE pickers. A server's key first asks our
 * server whether that media server is answering
 * (`/api/web/media/ping`), then loads the server's own player page in a sandboxed, no-referrer frame. A server
 * that is not answering is said so in large plain words, with the next server holding it offered. Switching
 * server or episode while the player is open loads the new one straight away: nothing to re-type.
 *
 * Every size here is at least the 44px tap size at every width, from the theme tokens (Luke's eyesight).
 */

/** The 44px floor at every width, not only on a phone. */
const BIG_KEY = `${PLATE_LARGE} min-h-tap`;

/** Before the player: the video itself is the site's one floating player (FloatingPlayer.tsx), which the row only asks about. */
type Phase = 'closed' | 'asking' | 'down' | 'unasked';

/** What the row had picked, kept with the playing video so the row can draw itself again when the reader comes back. */
type RowPicks = { server: MediaServerId; partIndex: number; season: number | undefined; episode: number | undefined; whole: boolean; all?: boolean | 'season' };

/** Asks our route whether a server answers. null: our own route could not be asked (offline, too many asks). */
async function serverAnswers(server: MediaServerId): Promise<boolean | null> {
  const headers = await webReaderHeaders();
  try {
    const response = await fetch(`/api/web/media/ping?server=${encodeURIComponent(server)}`, { credentials: 'omit', headers });
    if (!response.ok) return null;
    const body = (await response.json()) as { up?: unknown };
    return body.up === true;
  } catch {
    return null;
  }
}

function yearOf(date: string | undefined): string | null {
  return date && /^\d{4}/.test(date) ? date.slice(0, 4) : null;
}

export default function WebMediaRow({ item, titleId }: { item: WebStreamItem & { media: MediaInfo }; titleId: string }) {
  const media = item.media;
  const details = media.details;
  const playId = `media:${item.id}`;
  const playing = usePlayingHere(playId);
  /** Back on the page with this row's video still playing: its picks, as they were. */
  const [kept] = useState<RowPicks | undefined>(() => {
    const entry = floatingState().entry;
    return entry?.id === playId ? (entry.details as RowPicks | undefined) : undefined;
  });
  // What the pickers chose (server-picks.ts, ServerPickers.tsx): a film of a film series, the whole series, one episode, or ALL.
  const [pick, setPick] = useState<ServerPick>(() => (kept ? { partIndex: kept.partIndex, season: kept.season, episode: kept.episode, whole: kept.whole, all: kept.all ?? false } : firstPick(media)));
  const { whole } = pick;
  const parts = filmParts(media);
  const part = pickedPart(media, pick);
  /** What PLAY plays: the picked film of a series, or the row's own title. */
  const target = pickTarget(media, pick);

  const seasons = heldEpisodes(media);
  // WHOLE SERIES: offered when some server holding the show has a whole-series player; the only choice for a show
  // listed only as a whole (no episodes to pick).
  const wholeOffered = media.type === 'tv' && media.copies.some((copy) => mediaPlayUrl(mediaServer(copy.server), media, { whole: true }) !== null);
  /** What one server is asked for: with ALL, that server's first episode. */
  const choiceOf = (id: MediaServerId, at: ServerPick = pick): PlayChoice => choiceFor(media, at, id);
  const holders = pickHolders(media, pick);
  const [server, setServer] = useState<MediaServerId>(kept?.server ?? holders[0] ?? media.copies[0].server);
  const [phase, setPhase] = useState<Phase>('closed');
  /** Bumped by every load, so a slow answer about an earlier server or episode is dropped. */
  const load = useRef(0);
  // Gone from the page: a server answering now must not start a video the reader has walked away from.
  useEffect(
    () => () => {
      load.current += 1;
    },
    [],
  );
  // The same title's free copies and services. A film series row follows the film picked.
  const sources = useKinoSources((target.type === 'movie' || target.type === 'tv') && target.tmdbId !== undefined ? { type: target.type, tmdbId: target.tmdbId } : null);
  const vidsrcMediaProps = (target.type === 'movie' || target.type === 'tv') && target.tmdbId !== undefined ? {
    kinoTitle: { type: target.type, tmdbId: target.tmdbId } as KinoTitle,
    ...(target.type === 'tv' && pick.season !== undefined ? { season: pick.season, episode: pick.episode ?? 1 } : {}),
  } : undefined;

  const label = (id: MediaServerId) => PLATFORM_LABELS[id];
  const open = phase !== 'closed' || playing;
  const thumb = rowAddresses(item).thumb;
  const nextServer = holders.find((id) => id !== server) ?? null;
  const shown = part?.details ?? details;
  const year = yearOf(shown?.date);
  const minutes = shown?.runtimeMinutes ?? (!parts && item.durationSeconds ? Math.round(item.durationSeconds / 60) : undefined);
  const facts = [
    parts ? `FILM SERIES · ${parts.length} FILMS` : null,
    year,
    minutes ? `${minutes} MIN` : null,
    ...(shown?.genres ?? []).map((genre) => genre.toUpperCase()),
  ].filter(Boolean);
  const description = part ? part.details?.overview : item.description;
  const missing = parts ? 'NOT THIS FILM' : whole ? 'NO WHOLE-SERIES PLAYER' : pick.all ? 'NO EPISODES' : 'NOT THIS EPISODE';

  /** A new pick: keep the chosen server when it can play it; otherwise the first that can. Reload if open. */
  const repick = (next: ServerPick) => {
    setPick(next);
    const able = pickHolders(media, next);
    const to = able.includes(server) ? server : (able[0] ?? server);
    setServer(to);
    if (open) start(to, next);
  };

  /** Ask the server, then load its player: on PLAY, and again on every switch while the player is open. ALL plays its first episode. */
  const start = (to: MediaServerId, at: ServerPick = pick) => {
    const url = mediaPlayUrl(mediaServer(to), pickTarget(media, at), choiceOf(to, at));
    load.current += 1;
    const mine = load.current;
    // The row's own video stops while the next one is asked for; another row's plays on until this one answers.
    closeFloatingIfMine(playId);
    if (url === null) {
      setPhase('unasked');
      return;
    }
    setPhase('asking');
    const playsBefore = playCount();
    void serverAnswers(to).then((up) => {
      if (load.current !== mine) return;
      // The reader pressed PLAY on something else while this server was asked: the later press wins.
      if (playCount() !== playsBefore) {
        setPhase('closed');
        return;
      }
      if (up !== true) {
        setPhase(up === false ? 'down' : 'unasked');
        return;
      }
      setPhase('closed');
      const picks: RowPicks = { server: to, partIndex: at.partIndex, season: at.season, episode: at.episode, whole: at.whole, all: at.all };
      // How it plays in a room: PLAY opens it in your own room, the server's page in the room's sandboxed frame, as a MEDIA
      // video does (SPEC-rooms-perpetual.md, list 3). ALL plays its first episode there, as it does here.
      const inRoom = roomAddFor(to, media, item.title, at);
      const roomLink = inRoom === null ? null : inRoom.kind === 'one' ? inRoom.link : inRoom.links[0];
      playFloating({
        id: playId,
        title: item.title,
        shape: 'video',
        details: picks,
        room: roomLink === null || roomLink === undefined ? undefined : { link: roomLink, webRef: item.id },
        player: {
          kind: 'frame',
          src: url,
          frameTitle: `${label(to)} player: ${item.title}`,
          // No referrer: the friend's server is never sent which page of ours asked.
          referrerPolicy: 'no-referrer',
          // The server's own player page: its scripts on its own origin, never ours. No popups, forms or top navigation,
          // unless the server is marked `unsandboxed` in media-servers.ts (a player that refuses to start sandboxed).
          sandbox: playerSandbox(mediaServer(to)),
          allow: 'autoplay; fullscreen',
          allowFullScreen: true,
          // A server's own player cannot say where it has got to, so playing it again starts from the top.
          timeFrom: null,
        },
      });
    });
  };

  const pickServer = (id: MediaServerId) => {
    setServer(id);
    if (open) start(id);
  };
  // Into a stream room: the pick on the chosen server, as a sandboxed embed, or with ALL every episode as one block (SPEC-media-servers.md).
  const roomAdd = roomAddFor(server, media, item.title, pick);

  return (
    <li className="rule-pixel col-span-full py-2">
      <div className="flex items-start gap-2">
        {/* A fixed box (a poster's shape), so a slow or missing picture never moves the row. */}
        <span className="block h-36 w-24 shrink-0 overflow-hidden border border-ink-plate bg-paper">
          <MediaThumb src={thumb} kind="film" />
        </span>

        <div className="min-w-0 flex-1">
          <p id={titleId} tabIndex={-1} className="text-title font-strong text-ink wrap-anywhere">
            {item.title}
            <AudioSubsFlags audio={contentLanguage(item)} burnedIn={burnedInSubtitles(item.title)} className="ml-1.5" />
          </p>
          {item.creator ? <p className="text-label text-ink-quiet wrap-anywhere">{item.creator}</p> : null}
          {facts.length > 0 ? <p className="text-label text-ink-quiet wrap-anywhere">{facts.join(' · ')}</p> : null}
          <UnknownMark item={item} />
          {part ? <p className="text-label font-bold text-ink wrap-anywhere">{`NOW PICKED: ${part.title}`}</p> : null}
          {description ? <p className="mt-0.5 line-clamp-3 text-prose text-ink wrap-anywhere">{description}</p> : null}
          {details ? (
            <TmdbCredit />
          ) : null}
        </div>
      </div>

      {/* FILM, WHOLE SERIES, SEASON and EPISODE (with ALL first), the same as a room's queue browser offers (ServerPickers.tsx). */}
      <ServerPickers media={media} pick={pick} onPick={repick} wholeOffered={wholeOffered} title={item.title} />
      {media.type === 'tv' && seasons.size > 0 ? (
        <p className="mt-1 text-label font-bold text-ink-quiet" data-picked-line>
          {`${playing ? 'PLAYING' : 'PICKED'}: ${
            playing && pick.all && !whole ? (() => {
              const first = choiceOf(server);
              return first.season !== undefined && first.episode !== undefined ? episodeName(first.season, first.episode) : pickedLine(media, pick, server);
            })() : pickedLine(media, pick, server)
          }`}
        </p>
      ) : null}

      <WatchList
        sources={sources}
        title={item.title}
        audio={contentLanguage(item)}
        vidsrc={vidsrcMediaProps}
        serverCount={media.copies.length}
        serversLast={holders.length === 0}
        startOpen={kept !== undefined}
        // Into a stream room: the pick on the chosen server, as a sandboxed embed (SPEC-media-servers.md; Luke 2026-11-07); ALL as
        // one block. Then + LETTER. Both on the WATCH key's line (M7, M11).
        beside={
          <>
            {roomAdd === null ? null : roomAdd.kind === 'one' ? (
              <WatchInRoomKey source={{ link: roomAdd.link, webRef: item.id }} playId={playId} title={roomAdd.link.title} />
            ) : (
              <WatchInRoomKey
                source={{ link: roomAdd.links[0], webRef: item.id }}
                series={{ title: roomAdd.title, links: roomAdd.links, note: allAddNote(roomAdd) }}
                playId={playId}
                title={`${roomAdd.title} · ${pickedLine(media, pick, server)}`}
              />
            )}
            {/* The rest behind the arrow, as on every MEDIA result (Luke, 2026-11-16). */}
            <MoreKeys title={item.title}>
              <WebDiscussKey item={item} short />
              <LetterPlaylistKey letter={{ kind: 'media', ref: item.id, title: item.title, picture: rowAddresses(item).thumb ?? undefined }} playlist={null} />
              {/* DOWNLOAD (R1201-41): a media server's own file waits on its owner's setting, and says so when pressed. */}
              <WebDownloadKey item={item} />
              <FeedbackKey item={{ kind: 'media', ref: item.id, title: item.title, maker: item.creator ?? '', words: [...(item.tags ?? [])] }} why={null} />
            </MoreKeys>
          </>
        }
        notice={
          // Plain words for every state, large, in one fixed place under the key (Luke's eyesight).
          phase === 'asking' ? (
            <p role="status" className="text-heading font-bold text-ink">{`ASKING ${label(server)}...`}</p>
          ) : phase === 'down' || phase === 'unasked' ? (
            <div role="alert" className="flex flex-col items-start gap-2">
              <p className="w-fit bg-bubble-pale px-1 text-heading font-bold text-ink-bar">
                {phase === 'down' ? `${label(server)} IS NOT ANSWERING.` : `COULD NOT REACH ${label(server)}. TRY AGAIN.`}
              </p>
              {nextServer !== null ? (
                <button type="button" onClick={() => pickServer(nextServer)} className={BIG_KEY} {...explain(`Tries playing this from ${label(nextServer)} instead.`, 'The server you picked could not play it; this friend\'s server also has it.')}>
                  {`[ TRY ${label(nextServer)} ]`}
                </button>
              ) : (
                <p className="text-title font-bold text-ink">NO OTHER SERVER HAS IT.</p>
              )}
            </div>
          ) : null
        }
        servers={
          <>
            {media.copies.map((copy) => {
              const holds = holders.includes(copy.server);
              // Only while it's asked or playing: a server that didn't answer can be pressed again, with nothing to close first.
              const here = (phase === 'asking' || playing) && copy.server === server;
              return (
                <div key={copy.server} className={`flex flex-wrap items-center gap-2 ${here ? WATCH_PLAYING_LINE : ''}`} data-server-copy={copy.server}>
                  {here ? (
                    <button
                      type="button"
                      onClick={() => {
                        load.current += 1;
                        setPhase('closed');
                        closeFloatingIfMine(playId);
                      }}
                      aria-label={`Close the player for "${item.title}"`}
                      className={BIG_KEY}
                      {...explain('Stops this and closes its player.', 'The row stays; press the server\'s PLAY key to watch again.')}
                    >
                      [ ■ CLOSE ]
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setServer(copy.server);
                        start(copy.server);
                      }}
                      disabled={!holds}
                      aria-label={holds ? `Play "${item.title}" from ${label(copy.server)}` : `${label(copy.server)}: ${missing.toLowerCase()}`}
                      className={BIG_KEY}
                      {...explain(holds ? `Plays this from ${label(copy.server)}, a friend\'s media server, in its own player.` : `${label(copy.server)} does not have this: ${missing.toLowerCase()}.`, 'Each friend\'s server that has this title is listed; pick the one to watch from.')}
                    >
                      {holds ? `[ ▶ ON ${label(copy.server)} ]` : `[ ${label(copy.server)}: ${missing} ]`}
                    </button>
                  )}
                  {here && playing ? <PipKey id={playId} title={item.title} /> : null}
                </div>
              );
            })}
            {/* Nothing from the server loads until the reader asks and the server answers. */}
            {playing ? <PlayerBox id={playId} title={item.title} className={`${WATCH_PLAYER_BOX} aspect-video w-full border border-ink-plate bg-paper`} /> : null}
          </>
        }
      />

    </li>
  );
}

/**
 * TMDB's terms ask for its logo and this notice, in these words, wherever its details appear (Luke's OK for the logo,
 * 2026-11-05). The logo is TMDB's own file, made into a PNG because the asset route never serves .svg.
 */
function TmdbCredit() {
  return (
    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-label text-ink-quiet" data-tmdb-credit>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed mark from our own assets route */}
      <img src="/assets/icons/tmdb.png" alt="TMDB" width={92} height={12} className="h-3 w-auto shrink-0" />
      <span>DETAILS AND POSTER FROM TMDB. THIS WEBSITE USES TMDB AND THE TMDB APIS BUT IS NOT ENDORSED, CERTIFIED, OR OTHERWISE APPROVED BY TMDB.</span>
    </p>
  );
}

/**
 * One KINO title (kino.ts): TMDB's details, with no player of its own. A show lists its seasons with their episode
 * counts. After the row is drawn it asks for ways to watch (KinoSources.tsx): friends' servers holding its TMDB number, free
 * copies to play here, and free services in the viewer's country. A title a media server holds is drawn by `WebMediaRow` instead
 * (its row replaces this one, live-merge.ts, or this row once the answer says so). A stream room's IMDB lookup never reads the
 * servers, so it cannot say none has it: `action` takes that line's place.
 */
export function KinoRow({ item, titleId, action }: { item: WebItem & { media: MediaInfo }; titleId: string; action?: ReactNode }) {
  const details = item.media.details;
  const addresses = rowAddresses(item);
  const thumb = addresses.thumb;
  const minutes = details?.runtimeMinutes;
  const facts = [
    item.media.type === 'tv' ? 'SHOW' : 'FILM',
    yearOf(details?.date),
    minutes ? `${minutes} MIN` : null,
    seasonsLine(details),
    ...(details?.genres ?? []).map((genre) => genre.toUpperCase()),
  ].filter(Boolean);
  const seasons = (details?.seasons ?? []).filter((season) => season.season >= 1 && season.episodes > 0);
  // Episode picker state for TV shows: restore from a playing VidSrc video's details when the reader comes back.
  const [pickedSeason, setPickedSeason] = useState(() => {
    const entry = floatingState().entry;
    if (entry && entry.id.startsWith(`vidsrc:${item.media.tmdbId}:`) && entry.details && typeof entry.details === 'object' && 'season' in entry.details) return (entry.details as { season: number }).season;
    return seasons[0]?.season;
  });
  const [pickedEpisode, setPickedEpisode] = useState(() => {
    const entry = floatingState().entry;
    if (entry && entry.id.startsWith(`vidsrc:${item.media.tmdbId}:`) && entry.details && typeof entry.details === 'object' && 'episode' in entry.details) return (entry.details as { episode: number }).episode;
    return 1;
  });
  // A stream room's lookup (`action`) stays as it was: only the /media row offers ways to watch.
  const { type: mediaType, tmdbId } = item.media;
  const title = action === undefined && (mediaType === 'movie' || mediaType === 'tv') && tmdbId !== undefined ? { type: mediaType, tmdbId } : null;
  const sources = useKinoSources(title);
  // On a friend's server after all: the row that plays it, as the stream would have drawn.
  if (sources?.held) {
    return <WebMediaRow item={{ ...sources.held, media: sources.held.media as MediaInfo, alsoOn: [] }} titleId={titleId} />;
  }

  const vidsrcProps = title !== null ? {
    kinoTitle: title,
    ...(mediaType === 'tv' && pickedSeason !== undefined ? { season: pickedSeason, episode: pickedEpisode } : {}),
  } : undefined;

  return (
    <li className="rule-pixel col-span-full py-2">
      <div className="flex items-start gap-2">
        <span className="relative block h-36 w-24 shrink-0 overflow-hidden border border-ink-plate bg-paper">
          <MediaThumb src={thumb} kind="film" />
          {/* OPEN, small in the poster's corner (M8): the title's page on TMDB. */}
          {addresses.link ? <ThumbOpen href={addresses.link} label={`"${item.title}" on TMDB (opens a new tab)`} /> : null}
        </span>
        <div className="min-w-0 flex-1">
          <p id={titleId} tabIndex={-1} className="text-title font-strong text-ink wrap-anywhere">
            {item.title}
            <AudioSubsFlags audio={contentLanguage(item)} burnedIn={burnedInSubtitles(item.title)} className="ml-1.5" />
          </p>
          <p className="text-label text-ink-quiet wrap-anywhere">{facts.join(' · ')}</p>
          <UnknownMark item={item} />
          {item.description ? <p className="mt-0.5 line-clamp-3 text-prose text-ink wrap-anywhere">{item.description}</p> : null}
          {/* TV shows: season and episode pickers when TMDB has season data, so streaming sources can play a specific episode. */}
          {seasons.length > 0 ? (
            <KinoEpisodePicker
              seasons={seasons}
              title={item.title}
              pickedSeason={pickedSeason}
              pickedEpisode={pickedEpisode}
              onPickSeason={(s) => { setPickedSeason(s); setPickedEpisode(1); }}
              onPickEpisode={setPickedEpisode}
            />
          ) : null}
          {/* A season or the whole series into your room, as one block. */}
          {action === undefined && title?.type === 'tv' ? (
            <KinoSeriesAdd title={item.title} tmdbId={title.tmdbId} seasons={details?.seasons ?? []} lastAired={details?.lastAired} />
          ) : null}
          <TmdbCredit />
        </div>
      </div>
      {/* The row's keys on the WATCH key's line (M7, M11): the ways to watch first, then the rest. */}
      <WatchList
        sources={sources}
        title={item.title}
        audio={contentLanguage(item)}
        vidsrc={vidsrcProps}
        beside={
          <>
            {action ?? (watchCount(sources) > 0 || vidsrcProps ? null : <p className="text-title font-bold text-ink">NO SERVER HAS THIS.</p>)}
            {/* The rest behind the arrow, as on every MEDIA result (Luke, 2026-11-16). No server holds it: find a source for it
                in a room (SPEC-media-servers.md; Luke 2026-11-07). Media tab only. */}
            {action === undefined ? (
              <MoreKeys title={item.title}>
                <FindInRoomKey title={item.title} />
                <WebDiscussKey item={item} short />
                <LetterPlaylistKey letter={{ kind: 'kino', ref: item.id, title: item.title, picture: addresses.thumb ?? undefined }} playlist={null} />
                <FeedbackKey item={{ kind: 'media', ref: item.id, title: item.title, maker: item.creator ?? '', words: [...(item.tags ?? [])] }} why={null} />
              </MoreKeys>
            ) : null}
          </>
        }
      />
    </li>
  );
}

/** Season and episode pickers for a KINO TV show row: lets users select which episode to watch on streaming sources. */
function KinoEpisodePicker({
  seasons,
  title,
  pickedSeason,
  pickedEpisode,
  onPickSeason,
  onPickEpisode,
}: {
  seasons: { season: number; episodes: number }[];
  title: string;
  pickedSeason: number | undefined;
  pickedEpisode: number;
  onPickSeason: (season: number) => void;
  onPickEpisode: (episode: number) => void;
}) {
  const current = seasons.find((s) => s.season === pickedSeason);
  return (
    <div className="mt-1 flex flex-wrap items-end gap-2">
      <label className="flex flex-col text-label font-bold text-ink">
        SEASON
        <select
          value={pickedSeason}
          onChange={(event) => onPickSeason(Number(event.target.value))}
          aria-label={`Season of "${title}"`}
          className="min-h-tap border border-ink-plate bg-paper px-1 text-title"
          data-kino-pick-season
        >
          {seasons.map((s) => (
            <option key={s.season} value={s.season}>
              {`SEASON ${s.season}`}
            </option>
          ))}
        </select>
      </label>
      {current ? (
        <label className="flex flex-col text-label font-bold text-ink">
          EPISODE
          <select
            value={pickedEpisode}
            onChange={(event) => onPickEpisode(Number(event.target.value))}
            aria-label={`Episode of "${title}"`}
            className="min-h-tap border border-ink-plate bg-paper px-1 text-title"
            data-kino-pick-episode
          >
            {Array.from({ length: current.episodes }, (_, i) => i + 1).map((ep) => (
              <option key={ep} value={ep}>
                {`EPISODE ${ep}`}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}

/** VIEW (media-view.ts): a film or show keeps its own card, the whole width of a GRID (col-span-full), so its WATCH keys stay usable. */
/** Whether a row is a KINO title: TMDB's details, held by no media server (and so drawn by `KinoRow`). */
export function isKinoRow<T extends WebItem>(item: T): item is T & { media: MediaInfo } {
  return item.media !== undefined && item.media.copies.length === 0;
}

/** Whether a row is a media-server title (and so drawn by this component). */
export function isMediaRow(item: WebStreamItem): item is WebStreamItem & { media: MediaInfo } {
  return item.media !== undefined && item.media.copies.length > 0;
}
