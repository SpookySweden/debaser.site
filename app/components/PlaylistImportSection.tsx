'use client';

import { useState, type DragEvent } from 'react';
import { clock } from '../lib/playlists/import-view';
import { SHOWN_MATCHES, type MatchSource, type ScoredMatch } from '../lib/playlists/match';
import type { DraftSection } from '../lib/playlists/import-draft';
import { FIELD_TIGHT, PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { closeFloatingIfMine, placeOf, playFloating } from '../lib/ui/floating-player';
import { embedWithPlace } from '../lib/web/embed-time';
import { officialEmbedUrl, WEB_EMBED_SANDBOX } from '../lib/web/official-embed';
import { startingEmbed } from '../lib/web/row-addresses';
import PlayerBox, { PipKey, usePlayingHere } from './PlayerBox';

/**
 * One song's section in the IMPORT window (SPEC-downloads-playlists.md part 3, step 2): the original at the head (its
 * place, title, artist, album, length), INCLUDE / SKIP, ▲ ▼ and a grip to drag it; under it the best 3 versions found,
 * each with its source, length, why it was chosen, `[ ▶ PLAY ]` and `[ PICK ]`; `[ MORE ]` shows up to 8. Nothing found,
 * it says so; a search by hand is always one press away.
 */
export type SectionActions = {
  pick: (key: string, matchId: string) => void;
  include: (key: string, included: boolean) => void;
  move: (key: string, by: number) => void;
  dropOn: (dragged: string, target: string) => void;
  again: (key: string) => void;
  search: (key: string, words: string) => Promise<string | null>;
};

export default function PlaylistImportSection({
  section,
  place,
  total,
  actions,
}: {
  section: DraftSection;
  place: number;
  total: number;
  actions: SectionActions;
}) {
  const [more, setMore] = useState(false);
  const [searching, setSearching] = useState(false);
  const [words, setWords] = useState('');
  const [said, setSaid] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const { song, key } = section;
  const artist = song.artists.join(', ');
  // Folded, the best 3 show, and the pick with them when it is further down: what goes in the playlist is always in view.
  const top = section.matches.slice(0, SHOWN_MATCHES);
  const pickedFurther = section.matches.slice(SHOWN_MATCHES).find((match) => match.id === section.picked);
  const shown = more ? section.matches : pickedFurther !== undefined ? [...top, pickedFurther] : top;
  const number = String(place + 1).padStart(String(total).length, '0');
  const label = `${song.title}${artist ? ` by ${artist}` : ''}`;

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragOver(false);
    const dragged = event.dataTransfer.getData('text/x-debaser-section');
    if (dragged && dragged !== key) actions.dropOn(dragged, key);
  };

  async function runSearch() {
    const asked = words.trim();
    if (!asked) return;
    setAsking(true);
    setSaid(null);
    const problem = await actions.search(key, asked);
    setAsking(false);
    if (problem !== null) setSaid(problem);
    else {
      setSearching(false);
      setMore(true);
    }
  }

  return (
    <li
      className={`rule-pixel py-2 ${section.included ? '' : 'opacity-60'} ${dragOver ? 'bg-sun-pale' : ''}`}
      data-import-section={key}
      data-import-state={section.state}
      data-import-included={section.included ? 'yes' : 'no'}
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes('text/x-debaser-section')) {
          event.preventDefault();
          setDragOver(true);
        }
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
    >
      <div className="flex items-start gap-2 px-1">
        <span
          draggable
          onDragStart={(event) => {
            event.dataTransfer.setData('text/x-debaser-section', key);
            event.dataTransfer.effectAllowed = 'move';
          }}
          className="cursor-grab select-none text-label font-bold text-ink"
          aria-hidden="true"
          title="Drag to move"
          data-import-grip
        >
          {number}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-label font-bold text-ink" data-import-song-title>
            {song.title}
          </span>
          <span className="block truncate text-label text-ink">
            {[artist || 'NO ARTIST GIVEN', song.album, song.durationSeconds !== undefined ? clock(song.durationSeconds) : null].filter(Boolean).join(' · ')}
          </span>
        </span>
        <span className="flex shrink-0 flex-wrap items-center justify-end gap-1">
          <button type="button" className={PLATE} disabled={place === 0} onClick={() => actions.move(key, -1)} aria-label={`Move "${label}" up`} data-import-up {...explain('Moves this song one place up the list.')}>
            ▲
          </button>
          <button type="button" className={PLATE} disabled={place === total - 1} onClick={() => actions.move(key, 1)} aria-label={`Move "${label}" down`} data-import-down {...explain('Moves this song one place down the list.')}>
            ▼
          </button>
          <button
            type="button"
            className={section.included ? PLATE_PRESSED : PLATE}
            aria-pressed={section.included}
            onClick={() => actions.include(key, !section.included)}
            aria-label={section.included ? `"${label}" is included: skip it` : `"${label}" is skipped: include it`}
            data-import-include
            {...explain(section.included ? 'INCLUDED: this song goes in the playlist. Press to skip it.' : 'SKIPPED: this song is left out. Press to include it.')}
          >
            {section.included ? '[ INCLUDE ]' : '[ SKIP ]'}
          </button>
        </span>
      </div>

      <div className="mt-1 pl-6 pr-1">
        {section.gone !== undefined && section.gone.length > 0 ? (
          <p className="text-label font-bold text-accent-ink" data-import-gone {...explain('The version this playlist had is gone from YouTube: removed, made private, or no longer allowed to play outside YouTube.', 'Its best matches were looked for again; pick one, or skip the song.')}>
            GONE FROM YOUTUBE: NEW CHOICES BELOW.
          </p>
        ) : null}
        {section.state === 'waiting' ? (
          <p className="text-label text-ink" role="status" data-import-looking>
            LOOKING…
          </p>
        ) : section.state === 'none' ? (
          <p className="text-label font-bold text-ink" data-import-none>
            NOTHING FOUND THAT IS CLEARLY THIS SONG. SEARCH BY HAND BELOW, OR SKIP IT.
          </p>
        ) : section.state === 'failed' && section.matches.length === 0 ? (
          <p className="flex flex-wrap items-center gap-2 text-label font-bold text-ink" data-import-failed>
            THE MATCHES COULD NOT BE ASKED FOR JUST NOW.
            <button type="button" className={PLATE} onClick={() => actions.again(key)} data-import-again {...explain('Asks for this song’s matches again.')}>
              [ MATCH AGAIN ]
            </button>
          </p>
        ) : null}

        {shown.length > 0 ? (
          <ul data-import-matches>
            {shown.map((match) => (
              <MatchLine key={match.id} match={match} picked={section.picked === match.id} song={label} onPick={() => actions.pick(key, match.id)} />
            ))}
          </ul>
        ) : null}

        <div className="mt-1 flex flex-wrap items-center gap-1">
          {section.matches.length > SHOWN_MATCHES ? (
            <button type="button" className={PLATE} aria-expanded={more} onClick={() => setMore(!more)} data-import-more {...explain(more ? 'Shows only the best three again.' : `Shows all ${section.matches.length} versions found.`)}>
              {more ? '[ FEWER ]' : `[ MORE (${section.matches.length}) ]`}
            </button>
          ) : null}
          {section.state !== 'waiting' && section.matches.length > 0 && section.matches.every(isOwnVideo) ? (
            <button type="button" className={PLATE} onClick={() => actions.again(key)} data-import-find-others {...explain('Looks for other versions of this song on YouTube Music, YouTube, the Internet Archive and the site, keeping this one.', 'You pick between them as with any song.')}>
              [ FIND OTHER VERSIONS ]
            </button>
          ) : null}
          <button type="button" className={searching ? PLATE_PRESSED : PLATE} aria-expanded={searching} onClick={() => setSearching(!searching)} data-import-search-open {...explain('Search YouTube Music and YouTube with your own words for this song.', 'When the right version is not among those found.')}>
            [ SEARCH BY HAND ]
          </button>
        </div>
        {searching ? (
          <form
            className="mt-1 flex flex-wrap items-center gap-1"
            onSubmit={(event) => {
              event.preventDefault();
              void runSearch();
            }}
          >
            <input
              type="search"
              className={`${FIELD_TIGHT} min-w-0 flex-1`}
              value={words}
              onChange={(event) => setWords(event.target.value)}
              placeholder={label}
              aria-label={`Search words for "${label}"`}
              maxLength={200}
              data-import-search-words
            />
            <button type="submit" className={PLATE} disabled={asking || words.trim() === ''} data-import-search-go {...explain('Searches YouTube Music and YouTube with these words; what fits this song best comes first.', 'The rest follow, marked YOUR SEARCH.')}>
              {asking ? '[ SEARCHING… ]' : '[ SEARCH ]'}
            </button>
          </form>
        ) : null}
        {said !== null ? (
          <p className="text-label font-bold text-ink" role="status">
            {said}
          </p>
        ) : null}
      </div>
    </li>
  );
}

/** The version a section started with: the YouTube playlist's own video, or the one a saved playlist holds now. */
const isOwnVideo = (match: ScoredMatch): boolean => match.reasons.includes('FROM THE PLAYLIST') || match.reasons.includes('IN THE PLAYLIST NOW');

/** The floating player's id for a version in the IMPORT window. */
export const importPlayId = (videoId: string): string => `import:${videoId}`;

/** Where each version was found, as its line names it. */
const SOURCE_NAMES: Record<MatchSource, string> = { youtube: 'YOUTUBE', 'youtube-music': 'YOUTUBE MUSIC', archive: 'INTERNET ARCHIVE', debaser: 'DEBASER' };
const PLAY_WORDS: Record<MatchSource, string> = {
  youtube: 'Plays this version in YouTube’s own player, so you can choose.',
  'youtube-music': 'Plays this version in YouTube’s own player, so you can choose.',
  archive: 'Plays this file from the Internet Archive, so you can choose.',
  debaser: 'Plays this song from the site’s own shelf, so you can choose.',
};

/**
 * One version found. PLAY starts it in the site's one floating player (a video is never drawn in its row,
 * SPEC-floating-player.md), sitting in a box under the line while the line is on screen. It is not handed to your room.
 * A video (YouTube, YouTube Music) plays in YouTube's own player; a file (the Archive, the site's own songs) in a plain
 * player one strip high.
 */
function MatchLine({ match, picked, song, onPick }: { match: ScoredMatch; picked: boolean; song: string; onPick: () => void }) {
  const playId = importPlayId(match.id);
  const playing = usePlayingHere(playId);
  const from: MatchSource = match.source ?? 'youtube';
  const isFile = from === 'archive' || from === 'debaser';
  const source = match.official ? `${SOURCE_NAMES[from]} · OFFICIAL AUDIO` : SOURCE_NAMES[from];
  const reasons = match.reasons.filter((reason) => !(match.official && reason === 'OFFICIAL AUDIO'));
  const embed = isFile ? null : officialEmbedUrl(`https://www.youtube-nocookie.com/embed/${match.id}`);
  const fileSrc = isFile && match.url ? match.url : null;

  const start = () => {
    if (fileSrc !== null) {
      playFloating({ id: playId, title: match.title, shape: 'audio', player: { kind: 'file', src: fileSrc } });
      return;
    }
    if (embed === null) return;
    playFloating({
      id: playId,
      title: match.title,
      shape: 'video',
      // No room: a version heard to choose between stays here, in this window's box. With one, the site's rule for a
      // row's PLAY (SPEC-rooms-perpetual.md) would open your room's window over this one and put it on your room's screen.
      player: {
        kind: 'frame',
        src: embedWithPlace(startingEmbed(embed, 'youtube'), 'youtube', placeOf(playId), window.location.origin),
        frameTitle: `YouTube player: ${match.title}`,
        // YouTube's player refuses to start without knowing the site's address (WebStream.tsx `embedReferrer`).
        referrerPolicy: 'strict-origin',
        sandbox: WEB_EMBED_SANDBOX,
        allow: 'autoplay; fullscreen',
        allowFullScreen: true,
        timeFrom: 'youtube',
      },
    });
  };

  return (
    <li className={`flex flex-col gap-1 py-1 ${picked ? 'bg-sun-pale' : ''}`} data-import-match={match.id} data-import-source={from} data-import-picked={picked ? 'yes' : 'no'}>
      <div className="flex items-start gap-2 px-1">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-label font-bold text-ink">{match.title}</span>
          <span className="block truncate text-label text-ink">
            {[source, match.channel.replace(/\s+-\s+topic$/i, ''), match.album ?? null, match.durationSeconds !== undefined ? clock(match.durationSeconds) : null].filter(Boolean).join(' · ')}
          </span>
          {reasons.length > 0 ? (
            <span className="block truncate text-label text-ink" data-import-reasons>
              {reasons.join(' · ')}
            </span>
          ) : null}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {playing ? (
            <>
              <button type="button" className={PLATE_PRESSED} onClick={() => closeFloatingIfMine(playId)} aria-label={`Stop "${match.title}"`} data-import-play="playing" {...explain('Stops this version and closes its player.')}>
                [ ■ STOP ]
              </button>
              <PipKey id={playId} title={match.title} />
            </>
          ) : (
            <button type="button" className={PLATE} disabled={embed === null && fileSrc === null} onClick={start} aria-label={`Play "${match.title}"`} data-import-play {...explain(PLAY_WORDS[from],'One plays at a time: another PLAY takes its place.')}>
              [ ▶ PLAY ]
            </button>
          )}
          <button type="button" className={picked ? PLATE_PRESSED : PLATE} aria-pressed={picked} onClick={onPick} aria-label={picked ? `"${match.title}" is picked for ${song}` : `Pick "${match.title}" for ${song}`} data-import-pick {...explain(picked ? 'PICKED: this version goes in the playlist.' : 'Picks this version for the playlist.')}>
            {picked ? '[ PICKED ✓ ]' : '[ PICK ]'}
          </button>
        </span>
      </div>
      {playing ? <PlayerBox id={playId} title={match.title} className={`mx-1 w-full max-w-sm border border-ink-plate bg-paper ${isFile ? 'h-11' : 'aspect-video'}`} /> : null}
    </li>
  );
}
