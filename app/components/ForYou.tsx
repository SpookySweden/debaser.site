'use client';

import { mediaMarkKind } from './MediaKindMark';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { forYou } from '../lib/audio/for-you';
import { collectFiledTracks } from '../lib/audio/forum-tracks';
import { getMusicRepository } from '../lib/audio/repository';
import { uploaderIdFromSrc } from '../lib/audio/track-context';
import type { AudioTrack } from '../lib/audio/tracks';
import { vanitySongs, type VanitySong } from '../lib/audio/vanity';
import { coldLine, coldSongPicks, leadsWithPlays, nothingToGoOn } from '../lib/recommender/cold-start';
import { exploreWords, keyOf, pickLane, strongestWords, tasteFromHistory, type Candidate, type LanePick } from '../lib/recommender/engine';
import { notForMe, readHistoryKnown, subscribeHistory } from '../lib/recommender/history';
import type { HistoryKind, HistoryRow } from '../lib/recommender/types';
import { findTag, sourceLabel, type StationIndex } from '../lib/tag-station/query';
import type { StationItem } from '../lib/tag-station/types';
import { loadLiveNow, searchEverywhere } from '../lib/web/everywhere-client';
import { watchLinkForItem } from '../lib/web/bridges';
import { liveAsk, playedChannel } from '../lib/web/live-lane';
import { readPlays } from '../lib/history/plays';
import { subscribeBroughtChanges } from '../lib/history/visits/suggest';
import { readLearnedChecked } from '../lib/watch/up-next-learned';
import { NOTHING_LEARNED, thumbLessons, withLessons, type Lesson } from '../lib/watch/up-next-taste';
import { readThumbs } from '../lib/watch/up-next-thumbs';
import { playInMainRoom } from '../lib/watch/main-room-play';
import { rowAddresses, type ExtraHosts } from '../lib/web/row-addresses';
import { readTaste } from '../lib/web/taste-store';
import type { WebItem } from '../lib/web/types';
import { useAuth } from './AuthProvider';
import { isShort } from '../lib/web/shorts';
import { useForum } from './ForumProvider';
import HistoryPanel from './HistoryPanel';
import { useMusicLibrary } from './MusicLibraryProvider';
import { useMusicPlayer } from './MusicPlayerProvider';
import ForYouCommunity from './ForYouCommunity';
import { YouTubeLane } from './ForYouYouTube';
import BrowsedLane from './BrowsedLane';
import { Lane, MOST, PickFoot } from './ForYouParts';
import { STATION_KEY, STATION_KEY_ON, Thumb } from './TagStationParts';
import { explain } from '../lib/ui/explain';

/**
 * FOR YOU (SPEC-recommender.md, Luke 2026-11-13): lanes of picks at the top of DISCOVER, from the person's private history
 * and what is shared openly, one engine for every lane (`lib/recommender/engine.ts`). Every pick says why in plain words;
 * NOT FOR ME hides it and shows less like it. No scores or counts are drawn. MEDIA, SONGS and BOOKS here; the board, rooms,
 * letters, lore and people in ForYouCommunity.tsx.
 */

/** How many words BOOKS asks Open Library about. */
const BOOK_QUERIES = 3;

type Hidden = ReadonlySet<string>;

/** The site's own songs, as VANITY lists them, and who close to the reader played what (`music_for_you`). */
function useSongs(userId: string | null) {
  const forum = useForum();
  const library = useMusicLibrary();
  const [data, setData] = useState<{ tracks: AudioTrack[]; counts: ReadonlyMap<string, number>; rows: Awaited<ReturnType<ReturnType<typeof getMusicRepository>['forYou']>>; mine: ReadonlyMap<string, number> } | null>(null);
  useEffect(() => {
    let live = true;
    const repository = getMusicRepository();
    void (async () => {
      try {
        const [tracks, counts] = await Promise.all([repository.listTracks(), repository.playCounts()]);
        const [rows, mine] = userId === null ? [[], new Map<string, number>()] : await Promise.all([repository.forYou(userId), repository.myPlays(userId)]);
        if (live) setData({ tracks, counts, rows, mine });
      } catch {
        if (live) setData({ tracks: [], counts: new Map(), rows: [], mine: new Map() });
      }
    })();
    return () => {
      live = false;
    };
  }, [userId]);
  const filed = useMemo(() => collectFiledTracks(forum.threads).map(({ track, poster }) => ({ track, poster })), [forum.threads]);
  return useMemo(() => {
    if (data === null) return null;
    const songs = vanitySongs(data.tracks, filed, data.counts, uploaderIdFromSrc);
    const picks = forYou({ songs, rows: data.rows, mine: data.mine, barred: library.barredSrcs, selfId: userId });
    return { songs: songs.filter((song) => !library.barredSrcs.has(song.track.src)), picks, close: data.rows };
  }, [data, filed, library.barredSrcs, userId]);
}

/** BOOKS: Open Library's free books for the reader's authors and strongest words. */
function useBooks(queries: readonly string[]) {
  const [books, setBooks] = useState<{ query: string; item: WebItem }[] | null>(null);
  const key = queries.join('|');
  useEffect(() => {
    let live = true;
    if (key === '') {
      // Nothing to ask about: the lane is left out.
      queueMicrotask(() => live && setBooks([]));
      return;
    }
    void Promise.all(
      key.split('|').map((query) =>
        searchEverywhere(query, null, 'books')
          .then((page) => page.items.map((item) => ({ query, item: item as WebItem })))
          .catch(() => [] as { query: string; item: WebItem }[]),
      ),
    ).then((found) => live && setBooks(found.flat()));
    return () => {
      live = false;
    };
  }, [key]);
  return books;
}

export default function ForYou({ index, extraHosts, onPick }: { index: StationIndex; extraHosts: ExtraHosts; onPick: (id: string) => void }) {
  const { user } = useAuth();
  const player = useMusicPlayer();
  const userId = user?.id ?? null;
  const [rows, setRows] = useState<HistoryRow[] | null>(null);
  const [historyFailed, setHistoryFailed] = useState(false);
  const [now] = useState(() => Date.now());
  const [browserTaste] = useState(readTaste);
  const [hidden, setHidden] = useState<Hidden>(() => new Set());
  const [historyOpen, setHistoryOpen] = useState(false);
  /** NOT FOR ME pressed while history is paused: hidden for this visit only, and the reader is told. */
  const [pausedHide, setPausedHide] = useState(false);

  const load = useCallback(() => {
    // Every row the cap allows, so a NOT FOR ME from long ago is still read (code review, 2026-11-13).
    // A read that failed shows the page as it was (no rows) and is remembered, so it is never taken for a person with nothing (R1130-58).
    void readHistoryKnown(3000).then((read) => {
      setHistoryFailed(read === null);
      setRows((current) => read ?? current ?? []);
    });
  }, []);
  useEffect(() => {
    if (userId === null) return;
    load();
    return subscribeHistory(load);
  }, [userId, load]);

  const history = useMemo(() => rows ?? [], [rows]);
  // The taste is read once a visit, so NOT FOR ME takes one pick out without reshuffling every lane (code review).
  // MORE LIKE THIS and SHOW LESS FROM THIS CHANNEL are asked for on purpose, so they reshape the lanes at once
  // (Luke, 2026-11-14: each press of the feedback key reshapes the picks).
  const [tasteRows, setTasteRows] = useState<HistoryRow[] | null>(null);
  const [pressesUsed, setPressesUsed] = useState('');
  const presses = (rows ?? []).filter((row) => row.action === 'more' || row.action === 'less').map((row) => keyOf(row.kind, row.ref)).sort().join('|');
  if (tasteRows === null && rows !== null) {
    setTasteRows(rows);
    setPressesUsed(presses);
  } else if (rows !== null && presses !== pressesUsed) {
    setTasteRows(rows);
    setPressesUsed(presses);
  }
  const taste = useMemo(() => tasteFromHistory(tasteRows ?? [], now, browserTaste), [tasteRows, now, browserTaste]);
  const explore = useMemo(
    () => exploreWords(taste, (word) => findTag(index, word)?.partners.filter((partner) => partner.close).map((partner) => partner.name) ?? []),
    [taste, index],
  );
  const context = useMemo(() => ({ taste, rows: history, explore, now, size: MOST }), [taste, history, explore, now]);

  // What plays, BROWSER pages and thumbs teach (SPEC-up-next.md step 7), each lane hearing its own format only.
  const [lessons, setLessons] = useState<readonly Lesson[]>([]);
  /** Watched elsewhere and brought in (LEARN FROM BROUGHT-IN HISTORY): not offered as new, while the key is on. */
  const [watched, setWatched] = useState<ReadonlySet<string>>(() => new Set());
  const [lessonsRead, setLessonsRead] = useState(false);
  const [lessonsFailed, setLessonsFailed] = useState(false);
  /** An open room with something on is leading OPEN ROOMS (told by ForYouCommunity, which reads the rooms). */
  const [roomsOn, setRoomsOn] = useState(false);
  // LEARN FROM BROUGHT-IN HISTORY, PAUSE, a site rule or [ X ]: read again, so nothing switched off stays learned.
  const [broughtChanges, setBroughtChanges] = useState(0);
  useEffect(() => subscribeBroughtChanges(() => setBroughtChanges((count) => count + 1)), []);
  useEffect(() => {
    if (userId === null) return;
    let on = true;
    void (async () => {
      let missed = false;
      const [read, thumbs] = await Promise.all([
        readLearnedChecked(userId).catch(() => ({ learned: NOTHING_LEARNED, failed: true })),
        readThumbs().catch(() => {
          missed = true;
          return [];
        }),
      ]);
      if (!on) return;
      setLessons([...read.learned.lessons, ...thumbLessons(thumbs)]);
      setWatched(new Set([...read.learned.elsewhere].map((ref) => keyOf('media', ref))));
      setLessonsFailed(read.failed || missed);
      setLessonsRead(true);
      const down = thumbs.filter((thumb) => !thumb.up);
      if (down.length > 0) setHidden((current) => new Set([...current, ...down.flatMap((thumb) => [keyOf('media', thumb.ref), keyOf('song', thumb.ref), keyOf('book', thumb.ref)])]));
    })();
    return () => {
      on = false;
    };
  }, [userId, broughtChanges]);
  /** Nothing to go on yet (R1130-58): say so, and lead with what people here are playing (cold-start.ts). */
  const cold = nothingToGoOn({ ready: rows !== null && lessonsRead, failed: historyFailed || lessonsFailed, rows: history, taste, lessons });
  const videoContext = useMemo(() => ({ ...context, taste: withLessons(context.taste, lessons, 'video') }), [context, lessons]);
  const musicContext = useMemo(() => ({ ...context, taste: withLessons(context.taste, lessons, 'music') }), [context, lessons]);
  const bookContext = useMemo(() => ({ ...context, taste: withLessons(context.taste, lessons, 'book') }), [context, lessons]);

  const hide = (kind: HistoryKind, ref: string, title: string, maker: string, words: readonly string[]) => {
    setHidden((current) => new Set([...current, keyOf(kind, ref)]));
    void notForMe({ kind, ref, title, maker, words: [...words] }).then((saved) => {
      if (!saved) setPausedHide(true);
    });
  };
  /** FROM YOUR YOUTUBE: hidden for this visit only, so nothing of the YouTube list reaches the database (code review). */
  const hideHere = (key: string) => setHidden((current) => new Set([...current, key]));
  const visible = <T,>(picks: LanePick<T>[]) => picks.filter((pick) => !hidden.has(pick.key));

  /* MEDIA: the map's own items that have an address (a search result nobody saved has none). */
  const media = useMemo(() => {
    const candidates: Candidate<StationItem>[] = index.graph.items
      .filter((item) => !item.seenOnly && !isShort(item))
      .map((item) => ({ key: keyOf('media', item.id), words: item.words.map((word) => word.word), maker: item.creator, item }));
    return pickLane(candidates.filter((one) => !watched.has(one.key)), videoContext);
  }, [index, videoContext, watched]);

  /*
   * LIVE NOW (SPEC-live-streams.md; Luke, 2026-11-17: "reccomend twitch streams based on user history- linked youtube and tags and
   * association"): the lives `/api/web/live` finds for the channels in this reader's history, the makers their taste leans to
   * and their strongest words, picked by the same engine as every lane here. Asked once a visit, once the history is read.
   */
  const [lives, setLives] = useState<WebItem[] | null>(null);
  const historyRead = rows !== null;
  useEffect(() => {
    if (!historyRead || userId === null || lives !== null) return;
    let on = true;
    void (async () => {
      const plays = await readPlays(300).catch(() => []);
      const played = [...new Set(plays.flatMap((play) => (play.kind === 'video' ? (playedChannel(play.ref) ?? []) : [])))];
      const items = await loadLiveNow(liveAsk(taste, history, [], played));
      if (on) setLives(items);
    })();
    return () => {
      on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyRead, userId]);
  const livePicks = useMemo(() => {
    const candidates: Candidate<WebItem>[] = (lives ?? []).map((item) => ({ key: keyOf('media', item.id), words: item.tags ?? [], maker: item.creator, item }));
    return pickLane(candidates.filter((one) => !watched.has(one.key)), videoContext);
  }, [lives, videoContext, watched]);

  /* SONGS: the site's own music; people close to the reader count as an openly shared reason (VANITY's FOR YOU). */
  const songData = useSongs(userId);
  const songs = useMemo(() => {
    if (songData === null) return [];
    if (cold) {
      // Nothing to go on: the songs people here play, most played first (an order, never a number); none played yet = the lane as it was.
      const played = coldSongPicks(songData.songs, MOST);
      if (played.length > 0) return played;
    }
    const shared = new Map(songData.picks.songs.map((pick) => [pick.songs[0]?.track.src, pick.why.replace(/PLAYED BY \d+ PEOPLE/, 'PLAYED BY PEOPLE')]));
    const candidates: Candidate<VanitySong<AudioTrack>>[] = songData.songs.map((song) => {
      const why = shared.get(song.track.src);
      return {
        key: keyOf('song', song.track.src),
        words: song.track.kind ? [song.track.kind] : [],
        maker: song.artist,
        item: song,
        ...(why && !/\d/.test(why) ? { shared: { why, weight: 1 } } : {}),
      };
    });
    return pickLane(candidates, musicContext);
  }, [songData, musicContext, cold]);

  /* BOOKS: authors the reader has read, then their strongest words. */
  const bookQueries = useMemo(() => {
    const authors = history.filter((row) => row.kind === 'book' && row.maker !== '' && row.action !== 'not_for_me').map((row) => row.maker);
    return [...new Set([...authors, ...strongestWords(taste, BOOK_QUERIES)])].slice(0, BOOK_QUERIES);
  }, [history, taste]);
  const bookFinds = useBooks(userId === null ? [] : bookQueries);
  const books = useMemo(() => {
    const candidates: Candidate<WebItem>[] = (bookFinds ?? []).map(({ query, item }) => ({
      key: keyOf('book', item.id),
      words: [...(item.tags ?? []), query.toLowerCase()],
      maker: item.creator,
      item,
    }));
    return pickLane(candidates, bookContext);
  }, [bookFinds, bookContext]);

  if (user === null) {
    return (
      <p className="text-key text-ink" data-for-you>
        <Link href="/account" className={STATION_KEY} {...explain('Goes to the ACCOUNT page to log in or make an account.', 'FOR YOU is picked from what you open, play and read, which is kept on your account.')}>
          [ LOG IN ]
        </Link>{' '}
        TO GET PICKS
      </p>
    );
  }

  const loading = rows === null;
  return (
    <section aria-labelledby="for-you-title" className="flex min-w-0 flex-col gap-3" data-for-you>
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="for-you-title" className="title-line min-w-0 flex-1 text-accent-ink text-title font-bold">
          FOR YOU
        </h2>
        <button type="button" onClick={() => setHistoryOpen((open) => !open)} aria-expanded={historyOpen} aria-controls="for-you-history" className={historyOpen ? STATION_KEY_ON : STATION_KEY} {...explain(historyOpen ? 'Folds your FOR YOU history away.' : 'Folds open your FOR YOU history: what you opened, played and read that the picks learn from.', 'Kept on your account for 90 days, and only you see it.')}>
          {historyOpen ? 'HISTORY' : '[ HISTORY ]'}
        </button>
      </div>
      {cold ? (
        <p role="status" className="text-label text-ink" data-for-you-cold>
          {coldLine(leadsWithPlays(visible(songs), roomsOn))}
        </p>
      ) : null}
      {pausedHide ? (
        <p role="status" className="text-label text-ink-quiet">
          HISTORY IS PAUSED: NOT FOR ME LASTS UNTIL YOU LEAVE. RESUME HISTORY TO KEEP IT.
        </p>
      ) : null}
      <div id="for-you-history" hidden={!historyOpen}>
        {historyOpen ? <HistoryPanel /> : null}
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-1 basis-72 flex-col">
          <Lane
            id="for-you-media"
            title="MEDIA"
            loading={loading}
            picks={visible(media)}
            render={(pick) => {
              const item = pick.item;
              const { thumb } = rowAddresses(item as WebItem, extraHosts);
              const words = item.words.map((word) => word.word);
              return (
                <li key={pick.key} className="rule-pixel flex items-start gap-2 py-2">
                  <Thumb src={thumb} kind={mediaMarkKind(item as WebItem)} />
                  <div className="min-w-0 flex-1">
                    <button type="button" onClick={() => onPick(item.id)} aria-label={`Go to ${item.title}`} className={`${STATION_KEY} block w-full break-words text-left`} {...explain('Goes to this on the map.', 'A pick for you, from what you open, play and read.')}>
                      {item.title}
                    </button>
                    <p className="break-words px-1 text-label text-ink">
                      {sourceLabel(item.platform)} · {item.kind.toUpperCase()}
                      {item.creator ? ` · ${item.creator}` : ''}
                    </p>
                    <PickFoot why={pick.why} item={{ kind: 'media', ref: item.id, title: item.title, maker: item.creator ?? '', words }} onHide={() => hide('media', item.id, item.title, item.creator ?? '', words)} />
                  </div>
                </li>
              );
            }}
          />
          <YouTubeLane hidden={hidden} onHide={hideHere} extraHosts={extraHosts} />
          <BrowsedLane />
          <Lane
            id="for-you-live"
            title="LIVE NOW"
            loading={loading || lives === null}
            picks={visible(livePicks)}
            render={(pick) => {
              const item = pick.item;
              const { thumb } = rowAddresses(item, extraHosts);
              const words = [...(item.tags ?? [])];
              const link = watchLinkForItem(item);
              return (
                <li key={pick.key} className="rule-pixel flex items-start gap-2 py-2" data-for-you-live={item.id}>
                  <Thumb src={thumb} kind={mediaMarkKind(item)} />
                  <div className="min-w-0 flex-1">
                    {/* WATCH puts it on in your own room, as PLAY on its MEDIA row does (main-room-play.ts). */}
                    <button
                      type="button"
                      onClick={() => (link === null ? onPick(item.id) : void playInMainRoom({ link }, item.title))}
                      aria-label={`Watch ${item.title} in your room`}
                      className={`${STATION_KEY} block w-full break-words text-left`}
                      {...explain('Puts this on in your room, as PLAY does on MEDIA.', 'A pick for you, from what you open, play and read.')}
                    >
                      {item.title}
                    </button>
                    <p className="break-words px-1 text-label text-ink">
                      {sourceLabel(item.platform)} · <span className="bg-acid px-1 font-bold text-ink-plate">● LIVE</span>
                      {item.creator ? ` · ${item.creator}` : ''}
                    </p>
                    <PickFoot why={pick.why} item={{ kind: 'media', ref: item.id, title: item.title, maker: item.creator ?? '', words }} onHide={() => hide('media', item.id, item.title, item.creator ?? '', words)} />
                  </div>
                </li>
              );
            }}
          />
        </div>
        <div className={`flex min-w-0 flex-1 basis-72 flex-col ${cold ? 'order-first' : ''}`}>
          <Lane
            id="for-you-songs"
            title="SONGS"
            loading={loading || songData === null}
            picks={visible(songs)}
            render={(pick) => {
              const { track, artist } = pick.item;
              return (
                <li key={pick.key} className="rule-pixel flex flex-col gap-1 py-2">
                  <button
                    type="button"
                    onClick={() => player.play(track, { href: '/discover', where: 'FOR YOU' })}
                    aria-label={`Play ${track.title}`}
                    className={`${STATION_KEY} block w-full break-words text-left`}
                    {...explain('Plays this track in the music bar.', 'A pick for you from the site\'s own music.')}
                  >
                    {`▶ ${track.title}`}
                  </button>
                  <p className="break-words px-1 text-label text-ink">{artist}</p>
                  <PickFoot why={pick.why} item={{ kind: 'song', ref: track.src, title: track.title, maker: artist, words: track.kind ? [track.kind] : [] }} onHide={() => hide('song', track.src, track.title, artist, track.kind ? [track.kind] : [])} />
                </li>
              );
            }}
          />
          <Lane
            id="for-you-books"
            title="BOOKS"
            loading={loading || bookFinds === null}
            picks={visible(books)}
            render={(pick) => {
              const item = pick.item;
              return (
                <li key={pick.key} className="rule-pixel flex items-start gap-2 py-2">
                  <Thumb src={item.thumbnailUrl ?? null} kind="text" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/media/book/${item.id}`} className={`${STATION_KEY} block w-full break-words text-left`} {...explain('Goes to this book\'s page, with its editions and ways to read it.', 'A pick for you, from what you open and read.')}>
                      {item.title}
                    </Link>
                    {item.creator ? <p className="break-words px-1 text-label text-ink">{item.creator}</p> : null}
                    <PickFoot why={pick.why} item={{ kind: 'book', ref: item.id, title: item.title, maker: item.creator ?? '', words: item.tags ?? [] }} onHide={() => hide('book', item.id, item.title, item.creator ?? '', item.tags ?? [])} />
                  </div>
                </li>
              );
            }}
          />
        </div>
      </div>
      <ForYouCommunity context={context} hidden={hidden} onHide={hide} close={songData?.close ?? null} loading={loading} cold={cold} onRoomsOn={setRoomsOn} />
    </section>
  );
}
