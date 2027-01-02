'use client';

import { useContext, useRef, useState, type ReactNode } from 'react';
import type { WebStreamItem } from '../../lib/web/dedupe';
import { noteOpened } from '../../lib/web/taste-store';
import { pictureLink } from '../../lib/watch/pictures';
import { useArchiveRowSubtitles, useSeriesCount } from '../../lib/watch/series-client';
import { noteHistory } from '../../lib/recommender/history';
import { recordOpened } from '../../lib/web/save-opened';
import { noteOpenedRow } from '../../lib/web/passed-over';
import { isReadingKind } from '../../lib/web/brief/feeds';
import { readingRowAddresses } from '../../lib/web/brief/addresses';
import { rowAddresses, startingEmbed, type ExtraHosts } from '../../lib/web/row-addresses';
import { useCardPicture } from '../../lib/web/use-card-picture';
import { embedWithPlace, timeSourceOf } from '../../lib/web/embed-time';
import { closeFloatingIfMine, placeOf, playFloating } from '../../lib/ui/floating-player';
import { usePlayingHere } from '../PlayerBox';
import type { Half } from '../SplitKey';
import { useQueueHalf } from '../QueueHalf';
import { useBarDrag } from '../BarDrop';
import SplitKey from '../SplitKey';
import { isReadable } from '../../lib/books/types';
import { PLATFORM_LABELS } from '../../lib/web/types';
import { layoutView, useMediaView, type MediaView } from '../../lib/web/media-view';
import { contentLanguage } from '../../lib/web/language';
import { isBarAudioPlatform, parseWebAudioSrc, playsInBar, webAudioFilePath, webTrackId } from '../../lib/web/web-audio';
import { loadWebItem } from '../../lib/web/web-track-lookup';
import { useMusicPlayer } from '../MusicPlayerProvider';
import { useHiddenShort } from '../../lib/web/use-hidden-short';
import { watchLinkForItem } from '../../lib/web/bridges';
import { canWatch } from '../WebBridgeKeys';
import { PLATE_LINK } from '../../lib/ui/controls';
import { explain, NOTE } from '../../lib/ui/explain';
import { ageFor } from '../../lib/web/media-age';
import { embedReferrer, EMBED_SANDBOX, GRID_SLOTS, KIND_LABELS, KindShapes, readingKeyLabel, rowTitleId, type FeedWhy } from './card-parts';

/** Where the bar's globe sends a listener back to, for a track started here: the archive (WEB until 2026-11-03). */
const WEB_ORIGIN = { origin: 'shelf', href: '/media', where: 'MEDIA' } as const;

/**
 * PLAY for audio the site's music bar can play (web-audio.ts): asks our route for the item's files, then
 * hands them to the bar - one file, or a book's chapters in order - where every feature of the bar applies.
 * While this item is the one on the bar the key pauses and resumes it. When no file can be found (an item the
 * platform only lends, or one it would not answer for), the row says so and offers the platform's own page in a new
 * tab (`elsewhere`). It used to open the platform's player in the row, under a key that said "in the music player",
 * while the bar kept the old track (list 4, item 6).
 */
export function useBarPlay(item: WebStreamItem, onOpen: () => void, elsewhere: { href: string; source: string } | null): Half & { said: string | null } {
  /** The row's own checked address (rowAddresses), the only kind an outbound link here may use. */
  const link = elsewhere?.href ?? null;
  const player = useMusicPlayer();
  const [state, setState] = useState<'idle' | 'finding' | 'none'>('idle');
  const onBar = player.track ? parseWebAudioSrc(player.track.src) : null;
  const mine = onBar !== null && onBar.platform === item.platform && onBar.externalId === item.externalId;
  const sounding = mine && player.playing;

  const press = async () => {
    if (mine) {
      player.toggle();
      return;
    }
    if (!playsInBar(item) || state === 'finding') return;
    onOpen();
    setState('finding');
    // The shared lookup (web-track-lookup.ts): the answer is kept, so likes, lists and followers find it too.
    const tracks = isBarAudioPlatform(item.platform) ? await loadWebItem(item.platform, item.externalId) : null;
    if (tracks) {
      setState('idle');
      player.playList(tracks, WEB_ORIGIN);
      return;
    }
    setState('none');
  };

  /** For the picture too (CardThumb): a press there shows nothing else, as the key itself is behind the dots. */
  const said = state === 'finding' ? '… FINDING' : state === 'none' ? 'NO PLAYABLE FILE' : null;

  return {
    words: state === 'finding' ? '… FINDING' : sounding ? '❚❚ PAUSE' : '▶ PLAY',
    // The visible word leads the name, so a voice command for what is on screen works.
    label: sounding ? `Pause "${item.title}" in the music player` : `Play "${item.title}" in the music player`,
    explain: sounding
      ? { what: 'Pauses this in the music bar.', why: 'Press again to carry on from the same place.' }
      : { what: 'Plays this sound in the music bar at the foot of the screen.', why: 'Streamed straight from the platform, and it keeps playing as you move round the site.' },
    press: () => void press(),
    pressed: sounding,
    busy: state === 'finding',
    on: sounding,
    data: 'bar-play',
    said,
    after:
      state === 'none' ? (
        <>
          <span role="status" className="text-label font-bold text-ink">
            {said}
          </span>
          {elsewhere !== null && link !== null ? (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label={`Open "${item.title}" on ${elsewhere.source} (new tab)`}
              className={PLATE_LINK}
              {...explain(`Opens this on ${elsewhere.source}, which can play it.`, 'This copy has no file the site can play, but that platform has one.', NOTE.leaves)}
              data-bar-play-elsewhere
            >
              {`[ OPEN ON ${elsewhere.source} ↗ ]`}
            </a>
          ) : null}
        </>
      ) : null,
  };
}

/**
 * Everything a row works out before it draws (moved out of WebRow unchanged, MEDIA redesign phase 1): which player, which keys,
 * which addresses, the open and shut state of its folds. The card's parts read it and only draw. `fixedView` is for a place that
 * always draws one view (Tag Station, a profile's SHOWCASE), whatever the reader keeps for MEDIA.
 */
export function useMediaRow(item: WebStreamItem, extraHosts: ExtraHosts, found: boolean, feedWhy?: FeedWhy, fixedView?: MediaView) {
  /** A reader (a book's page-turner) stays in its row; a video or a sound is the site's one floating player. */
  const floats = item.kind === 'video' || item.kind === 'audio';
  const playId = `web:${item.id}`;
  const playingHere = usePlayingHere(playId);
  const [readerOpen, setReaderOpen] = useState(false);
  const playing = floats ? playingHere : readerOpen;
  const opened = () => {
    noteOpened(item, item.pickWords ?? []);
    // FOR YOU's private history (SPEC-recommender.md): kept on the account, owner only, 90 days.
    noteHistory({ kind: 'media', ref: item.id, title: item.title, maker: item.creator ?? '', words: [...(item.tags ?? []), ...(item.pickWords ?? [])], action: floats ? 'played' : 'opened' });
    if (found) void recordOpened(item);
    noteOpenedRow(item.id);
  };

  const source = PLATFORM_LABELS[item.platform];
  // A reading row is checked against the reading lists (brief/addresses.ts); every other row against its platform's.
  const addresses = isReadingKind(item.platform) ? readingRowAddresses(item) : rowAddresses(item, extraHosts);
  const { link, embed, licence } = addresses;
  // A book the site's reader opens (Luke, 2026-11-13: "any book can be read in the ereader"): every Open Library work,
  // every Internet Archive text (free, lent or unknown), and every book on IPFS. The reader resolves a bare OL work ref
  // to its best copy server-side, opens the Archive's viewer for lent items, and shows a "no free copy" page inside its
  // own frame when nothing opens.
  const readable = (item.platform === 'books' || item.platform === 'ipfs' || item.platform === 'standard_ebooks' || (item.platform === 'internet_archive' && item.kind === 'text')) && isReadable(item.id);
  const bookPage = item.platform === 'books' && item.book?.edition ? `/media/book/edition:${item.book.edition}` : `/media/book/${item.id}`;
  const thumb = addresses.thumb;
  const picture = useCardPicture(item, thumb);
  const inBar = playsInBar(item);
  const date = item.publishedAt.slice(0, 10);
  // EDITORIAL's rows are LIST rows and DENSE's COMPACT ones (layoutView); `shown` is the view the reader chose.
  const kept = useMediaView();
  const shown = fixedView ?? kept;
  const view = layoutView(shown);
  /** COMPACT shows the title and the main keys only. */
  const full = view !== 'compact';
  const age = ageFor(item.platform, item.publishedAt);
  // An Archive item with two or more videos is a series (SPEC-stream-series.md): marked here, ticked in a room's queue.
  const seriesCount = useSeriesCount(item);
  const archiveSubtitles = useArchiveRowSubtitles(item);

  /**
   * How this row can play in a room: it has the key only if it can. A picture result takes its turn as a picture
   * (SPEC-rooms-queues.md, phase 5): the same hotlinked picture the row shows, from the platform's own picture host,
   * held on the screen until NEXT.
   */
  const pictureAddress = item.kind === 'image' ? addresses.thumb : null;
  const roomLink = canWatch(item) ? watchLinkForItem(item) : pictureAddress !== null && pictureAddress !== undefined ? pictureLink(pictureAddress, item.title, item.creator) : null;
  // `webRef`: the queue item keeps which result it is, so this row's DISCUSS page finds the room chat said over it.
  const roomSource = roomLink === null ? undefined : { link: roomLink, webRef: item.id };

  /** Starts the platform's own player: the reader has just pressed PLAY, and only then does anything of theirs load. */
  const startPlayer = () => {
    if (embed === null) return;
    if (!floats) {
      setReaderOpen(true);
      return;
    }
    const timeFrom = timeSourceOf(item.platform);
    playFloating({
      id: playId,
      title: item.title,
      shape: item.kind === 'audio' ? 'audio' : 'video',
      room: roomSource,
      player: {
        kind: 'frame',
        src: embedWithPlace(startingEmbed(embed, item.platform, contentLanguage(item)), timeFrom, placeOf(playId), window.location.origin),
        frameTitle: `${source} player: ${item.title}`,
        referrerPolicy: embedReferrer(item.platform),
        sandbox: EMBED_SANDBOX,
        allow: item.kind === 'video' ? 'autoplay; fullscreen' : 'autoplay',
        allowFullScreen: false,
        timeFrom,
      },
    });
  };
  const stopPlayer = () => {
    if (floats) closeFloatingIfMine(playId);
    else setReaderOpen(false);
  };

  // PLAY / + QUEUE, one key of two halves (Luke's list, 2026-11-14, M6 and his ROOMS answer 7A). PLAY is the bar's key for
  // audio it plays, else the platform's own player; the second half is QueueHalf.tsx's to say. Audio the bar plays never
  // falls back to the platform's player in the row (list 4): with no file it says so and offers the platform's own page.
  const barPlay = useBarPlay(item, opened, link === null ? null : { href: link, source });
  const barItem = inBar && isBarAudioPlatform(item.platform) ? { platform: item.platform, externalId: item.externalId } : null;
  const queueHalf = useQueueHalf({ bar: barItem, room: roomSource, playId, title: item.title, onPress: opened });
  const playHalf: Half | null = readable
    ? null
    : inBar && !playing
      ? barPlay
      : embed
        ? {
            words: playing ? '■ CLOSE' : '▶ PLAY',
            // The visible word leads the name (PLAY / CLOSE), so a voice command for what is on screen works.
            label: playing ? `Close the ${source} player for "${item.title}"` : `Play "${item.title}" (loads the ${source} player)`,
            explain: playing
              ? { what: `Stops this and closes the ${source} player.`, why: 'The row stays; PLAY opens it again.' }
              : { what: `Plays this here, in ${source}\'s own player.`, why: 'It plays in your room, so it keeps going as you move round the site.' },
            press: () => {
              if (playing) {
                stopPlayer();
                return;
              }
              opened();
              startPlayer();
            },
            expanded: playing,
            on: playing,
            data: 'play',
          }
        : null;
  // The picture's press (ROOMBARS): PLAY's, for a video or a sound that is not playing yet; a playing one stays as it is (the
  // picture never closes it), and a book, a picture or a reading row keeps a plain picture.
  const thumbPlay = floats && !playing && playHalf !== null && playHalf.press !== undefined && playHalf.disabled !== true && playHalf.draw === undefined ? playHalf.press : null;
  // GRID (Luke, 2026-11-17: "fitting the < . > on the end of the play and queue buttons"): the arrow is the last part of the
  // PLAY / QUEUE key, so a card about 160px wide keeps them on one line. Other views keep the arrow as its own key.
  const keyHoldsArrow: { label: string; first: Half; second: Half | null } | null =
    view !== 'grid' || !full
      ? null
      : playHalf !== null
        ? { label: `Play or queue "${item.title}"`, first: playHalf, second: queueHalf }
        : queueHalf !== null && !readable
          ? { label: `Queue "${item.title}"`, first: queueHalf, second: null }
          : null;
  const arrowInKey =
    keyHoldsArrow === null
      ? undefined
      : (arrow: ReactNode) => <SplitKey label={keyHoldsArrow.label} first={keyHoldsArrow.first} second={keyHoldsArrow.second} end={arrow} tight />;
  // What the arrow opens (MEDIACARD, Luke 2026-11-17: "with the source also only showing on expansion"): an area of its own
  // under the keys, each row starting shut.
  const [moreOpen, setMoreOpen] = useState(false);
  const moreId = `${rowTitleId(item.id)}-more`;
  // DETAILS behind the picture's `i` (MEDIADETAILS): open or shut, and the focus back on the `i` once it shuts.
  const [detailsOpen, setDetailsOpen] = useState(false);
  const infoKey = useRef<HTMLButtonElement>(null);
  const closeDetails = () => {
    setDetailsOpen(false);
    infoKey.current?.focus();
  };
  const slot = GRID_SLOTS[view === 'grid' ? 'grid' : 'other'];
  // The row's thing for a playlist (playlist-adding.ts): what the bar plays, by its first file's id; otherwise a video,
  // kept whole by the same link a room would queue (SPEC-rooms-queues.md, phase 4: ADD TO PLAYLIST takes a video).
  const playlistThing =
    barItem !== null
      ? { title: item.title, link: { url: webAudioFilePath(barItem.platform, barItem.externalId, 0), kind: 'audio' as const, title: item.title }, trackId: webTrackId(barItem.platform, barItem.externalId, 0) }
      : roomLink !== null
        ? { title: item.title, link: roomLink }
        : null;
  // M7: the other copies fold open from a key that stands before PLAY.
  const [alsoOpen, setAlsoOpen] = useState(false);
  const alsoId = `${rowTitleId(item.id)}-also`;
  // A paper, news story, long read or tech link (SPEC-media-feed.md): its kind and outlet in the facts, and a key out to
  // the outlet in a new tab. Never saved into the stream, so no thread, letter or playlist hangs off it.
  const reading = isReadingKind(item.platform);
  // MEDIACARD (Luke, 2026-11-17: "with the source also only showing on expansion"): shut, a row says what it is and when
  // (a reading row's kind is its platform's name: PAPER, NEWS, LONG READ, TECH); where it is from waits behind the arrow:
  // the platform, or for a reading row its outlet and the site its key opens.
  const kind = reading ? source : KIND_LABELS[item.kind];
  const outletKey = !reading || link === null ? null : readingKeyLabel(item, link);
  const from = reading ? [...new Set([item.outlet ?? '', outletKey ?? ''].filter(Boolean))] : [source];
  // No YouTube Shorts anywhere in MEDIA (shorts-client.ts; Luke, 2026-11-14): the last net for rows from the picks, the tagged
  // catalogue and YOUR YOUTUBE. A marked Short never draws; one YouTube confirms goes; an unsure one (and music) stays.
  const hiddenShort = useHiddenShort(item);
  // DRAG TO THE BAR (SPEC-player-bars.md, step 1): each bar's own queue half and play, as the row's keys call them.
  const musicQueue = useQueueHalf({ bar: barItem, room: undefined, playId, title: item.title, onPress: opened });
  const streamQueue = useQueueHalf({ bar: null, room: roomSource, playId, title: item.title, onPress: opened });
  const barDrag = useBarDrag({
    title: item.title,
    music: barItem !== null && musicQueue !== null ? { queue: () => musicQueue.press?.(), playNow: () => (barPlay.pressed ? undefined : barPlay.press?.()) } : null,
    stream:
      roomSource !== undefined && streamQueue !== null && floats && embed
        ? { queue: () => streamQueue.press?.(), playNow: () => { if (!playing) { opened(); startPlayer(); } } }
        : roomSource !== undefined && streamQueue !== null
          ? { queue: () => streamQueue.press?.(), playNow: () => streamQueue.press?.() }
          : null,
  });
  // Kind shapes only when one kind is searched, or in EDITORIAL (KindShapes); a mixed GRID is one uniform frame.
  const kindShapes = useContext(KindShapes) || shown === 'editorial';
  return {
    item, found, feedWhy, view, shown, full, floats, playId, playing, thumb: picture.src, onThumbFailed: picture.failed, addresses, link, embed, licence, readable, bookPage, source, date,
    kind, reading, outletKey, from, seriesCount, archiveSubtitles, opened, playHalf, queueHalf, thumbPlay, keyHoldsArrow, arrowInKey,
    moreOpen, setMoreOpen, moreId, detailsOpen, setDetailsOpen, infoKey, closeDetails, slot, playlistThing, alsoOpen, setAlsoOpen, alsoId,
    hiddenShort, barItem, kindShapes, age, barDrag, roomSource, soundSaid: barPlay.said,
  };
}
