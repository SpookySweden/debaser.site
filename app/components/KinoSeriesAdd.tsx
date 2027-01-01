'use client';

import { useState, type ReactNode } from 'react';
import { PLATE_LARGE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { NO_ROOM_YET, refuseIfOwnRoomIsShared } from '../lib/watch/my-queue';
import { showMainRoom } from '../lib/watch/main-room-play';
import { ownRoomState } from '../lib/watch/own-room-client';
import { putSeriesInRoom } from '../lib/watch/room-add';
import { kinoSeriesLinks, showEpisodes } from '../lib/watch/series';
import type { WatchLink } from '../lib/watch/types';
import { EMBED_SOURCES, FALLBACK_EMBED_SOURCES } from '../lib/web/embed-sources';

/**
 * A KINO show's season or whole series into a queue, as one folded block (SPEC-stream-series.md). On MEDIA it goes into
 * your own room and opens it; the queue window passes its own add keys (`keys`).
 */

/** VIDLINK first: the only one seen to start an episode by itself (2027-01-01). */
const SOURCES = [...FALLBACK_EMBED_SOURCES.filter((source) => source.id === 'vidlink'), ...EMBED_SOURCES, ...FALLBACK_EMBED_SOURCES.filter((source) => source.id !== 'vidlink')];

/** What each source can't do, said before it is picked for many episodes. */
const SOURCE_NOTES: Readonly<Record<string, string>> = {
  vidsrc: 'VIDSRC WAITS FOR A PRESS ON PLAY AT EVERY EPISODE.',
  nontongo: "NONTONGO CAN'T SAY WHEN AN EPISODE ENDS: PRESS ▶▶ FOR THE NEXT.",
};

/** THE WHOLE SERIES in the season picker; 0 is TMDB's number for the specials. */
const WHOLE = -1;

export default function KinoSeriesAdd({
  title,
  tmdbId,
  seasons,
  lastAired,
  keys,
}: {
  title: string;
  tmdbId: number;
  seasons: readonly { season: number; episodes: number }[];
  lastAired: readonly [number, number] | undefined;
  keys?: (seriesTitle: string, links: WatchLink[]) => ReactNode;
}) {
  // Seasons with an episode already shown, in order, the specials last.
  const listed = seasons.filter((row) => showEpisodes([row], lastAired, row.season).length > 0).sort((a, b) => (a.season || Infinity) - (b.season || Infinity));
  const numbered = listed.some((row) => row.season > 0);
  const [season, setSeason] = useState<number | null>(null);
  const [source, setSource] = useState(SOURCES[0].id);
  const [said, setSaid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (listed.length === 0) return null;

  const picked = season ?? listed[0].season;
  const episodes = showEpisodes(seasons, lastAired, picked === WHOLE ? undefined : picked);
  const links = kinoSeriesLinks(source, tmdbId, episodes);
  const name = picked === WHOLE ? title : picked === 0 ? `${title} SPECIALS` : `${title} S${picked}`;

  const queueMine = async () => {
    // Signed out too: a visitor's own room is kept in this browser (`hostId` is its own id), and nothing is sent anywhere.
    const { session, hostId, visitor } = ownRoomState();
    if (!visitor) await refuseIfOwnRoomIsShared();
    const read = session?.read();
    if (!read || hostId === null) return NO_ROOM_YET;
    await putSeriesInRoom({ read, userId: hostId, live: read.room.endedAt === null }, name, links, true);
    showMainRoom();
    return `QUEUED ${links.length} EPISODES IN YOUR ROOM.`;
  };

  const press = () => {
    setBusy(true);
    setSaid(null);
    void queueMine()
      .then(setSaid, (failure: unknown) => setSaid(failure instanceof Error ? failure.message : 'THE SERIES COULD NOT BE ADDED.'))
      .finally(() => setBusy(false));
  };

  const select = 'min-h-tap border border-ink-plate bg-paper px-1 font-bold';
  return (
    <div className="mt-1 flex basis-full flex-wrap items-center gap-2" data-kino-series>
      <span className="text-label font-bold text-ink">QUEUE</span>
      <select value={picked} onChange={(event) => setSeason(Number(event.target.value))} aria-label={`How much of "${title}" to queue`} className={select} data-kino-series-season>
        {listed.map((row) => (
          <option key={row.season} value={row.season}>
            {row.season === 0 ? 'SPECIALS' : `SEASON ${row.season}`}
          </option>
        ))}
        {numbered ? <option value={WHOLE}>THE WHOLE SERIES</option> : null}
      </select>
      <span className="text-label font-bold text-ink">ON</span>
      <select value={source} onChange={(event) => setSource(event.target.value)} aria-label={`Which source to queue "${title}" on`} className={select} data-kino-series-source>
        {SOURCES.map((one) => (
          <option key={one.id} value={one.id}>
            {one.label}
          </option>
        ))}
      </select>
      <span className="text-label text-ink">{`${links.length} EPISODE${links.length === 1 ? '' : 'S'}`}</span>
      {keys ? (
        keys(name, links)
      ) : (
        <button type="button" onClick={press} disabled={busy} aria-label={`Queue ${links.length} episodes of "${title}" in your room`} className={`${PLATE_LARGE} min-h-tap`} {...explain('Puts these episodes in your room\'s queue as one folded block, and opens your room.', 'Each next episode starts by itself where the source says when one ends.')}>
          [ + QUEUE ]
        </button>
      )}
      {SOURCE_NOTES[source] ? <p className="basis-full text-label text-ink-quiet">{SOURCE_NOTES[source]}</p> : null}
      {said ? (
        <p className="basis-full text-label font-bold text-ink" role="status">
          {said}
        </p>
      ) : null}
    </div>
  );
}
