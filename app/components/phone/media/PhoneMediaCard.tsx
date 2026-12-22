'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import type { WebStreamItem } from '../../../lib/web/dedupe';
import { noteOpened } from '../../../lib/web/taste-store';
import { noteOpenedRow } from '../../../lib/web/passed-over';
import { isReadingKind, openLinkSite } from '../../../lib/web/brief/feeds';
import { readingRowAddresses } from '../../../lib/web/brief/addresses';
import { rowAddresses, startingEmbed, type ExtraHosts } from '../../../lib/web/row-addresses';
import { embedWithPlace, timeSourceOf } from '../../../lib/web/embed-time';
import { closeFloatingIfMine, placeOf, playFloating, registerBox } from '../../../lib/ui/floating-player';
import { UnknownMark } from '../../media-card/UnknownMark';
import { isReadable } from '../../../lib/books/types';
import { recordOpened } from '../../../lib/web/save-opened';
import { authorWords } from '../../../lib/web/search';
import { PLATFORM_LABELS, type WebItem } from '../../../lib/web/types';
import { noteHistory } from '../../../lib/recommender/history';
import { useHiddenShort } from '../../../lib/web/use-hidden-short';
import { contentLanguage } from '../../../lib/web/language';
import { isBarAudioPlatform, parseWebAudioSrc, playsInBar } from '../../../lib/web/web-audio';
import { loadWebItem } from '../../../lib/web/web-track-lookup';
import { pictureLink } from '../../../lib/watch/pictures';
import { watchLinkForItem } from '../../../lib/web/bridges';
import { formatMediaTime } from '../../../lib/watch/rules';
import { announceCardBox } from '../../../lib/phone/media/video-dock';
import { phoneRowTitleId, type FeedWhy } from '../../../lib/phone/media/use-media-feed';
import { usePlayingHere } from '../../PlayerBox';
import { useQueueHalf } from '../../QueueHalf';
import { canWatch } from '../../WebBridgeKeys';
import { useMusicPlayer } from '../../MusicPlayerProvider';
import type { Half } from '../../SplitKey';
import OutsideLink from '../OutsideLink';

/** WebStream.tsx `WEB_ORIGIN`: where the bar's globe sends a listener back to. The phone's MEDIA is the same place. */
const WEB_ORIGIN = { origin: 'shelf', href: '/media', where: 'MEDIA' } as const;
/** WebStream.tsx `EMBED_SANDBOX` and `embedReferrer`: the platform's own player, exactly as the desktop loads it. */
const EMBED_SANDBOX = 'allow-scripts allow-same-origin';
const embedReferrer = (platform: WebItem['platform']): 'strict-origin' | 'no-referrer' => (platform === 'youtube' ? 'strict-origin' : 'no-referrer');

const KIND_LABELS: Record<WebItem['kind'], string> = { audio: 'AUDIO', video: 'VIDEO', image: 'IMAGE', text: 'TEXT', other: 'OTHER' };

/** WebStream.tsx `readingKeyLabel`: the site a reading row's link opens. */
function readingKeyLabel(item: WebItem, link: string): string {
  const host = new URL(link).hostname;
  if (item.platform === 'paper') return host === 'arxiv.org' ? 'ARXIV' : 'EUROPE PMC';
  if (item.platform === 'tech' && (item.outlet === 'HACKER NEWS' || item.outlet === 'LOBSTERS')) return openLinkSite(link);
  return item.outlet ?? openLinkSite(link);
}

/** What the ⋯ sheet needs about a card. */
export type CardDetails = {
  item: WebStreamItem;
  why: FeedWhy | undefined;
  link: string | null;
  linkLabel: string;
  facts: string;
};

/**
 * The 16:9 place a playing video sits in: registered with the one video layer (which sits over it) and announced to the
 * phone's dock, which takes the video when this box is gone or scrolled mostly away. The card says it is going BEFORE it
 * takes its box away, so the dock is there in the same moment.
 */
function PhonePlayerBox({ id }: { id: string }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = box.current;
    if (element === null) return;
    const unregister = registerBox(id, element);
    const unannounce = announceCardBox(id, element);
    return () => {
      unannounce();
      unregister();
    };
  }, [id]);
  return <div ref={box} className="phone-media-box" data-player-box={id} />;
}

/** WebStream.tsx `useBarPlay`: audio the music bar can play goes to the bar, where it keeps playing screen to screen. */
function useBarPlay(item: WebStreamItem, onOpen: () => void): Half & { none: boolean } {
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
    const tracks = isBarAudioPlatform(item.platform) ? await loadWebItem(item.platform, item.externalId) : null;
    if (tracks) {
      setState('idle');
      player.playList(tracks, WEB_ORIGIN);
      return;
    }
    setState('none');
  };
  return {
    words: state === 'finding' ? '… FINDING' : sounding ? '❚❚ PAUSE' : '▶ PLAY',
    label: sounding ? `Pause "${item.title}" in the music player` : `Play "${item.title}" in the music player`,
    press: () => void press(),
    pressed: sounding,
    busy: state === 'finding',
    data: 'bar-play',
    none: state === 'none',
  };
}

/**
 * One MEDIA result on the phone (SPEC-android-app.md, step 4): a 16:9 picture, the title, who made it, what it is and when,
 * the reason it is in your feed, and two big keys, PLAY and QUEUE, with ⋯ for the rest.
 *
 * PLAY does what the desktop row's PLAY does, with one difference said in docs/phone.md: a video plays in the card (the
 * picture becomes the player) rather than opening your room's window, since rooms are the desktop's until step 6. A sound
 * the bar can play goes to the music bar. A book opens its page (the desktop's, one tap); a reading row opens its outlet.
 * What PLAY and QUEUE teach the recommender is exactly what the desktop row teaches (`opened`).
 */
export default function PhoneMediaCard({
  item,
  why,
  lane,
  extraHosts,
  found,
  onCreator,
  onMore,
}: {
  item: WebStreamItem;
  why?: FeedWhy;
  lane?: string;
  extraHosts: ExtraHosts;
  found: boolean;
  onCreator: (name: string) => void;
  onMore: (details: CardDetails) => void;
}) {
  const floats = item.kind === 'video' || item.kind === 'audio';
  const playId = `web:${item.id}`;
  const playing = usePlayingHere(playId) && floats;
  const [thumbFailed, setThumbFailed] = useState(false);
  // WebStream.tsx WebRow `opened`: the same bookkeeping, word for word.
  const opened = () => {
    noteOpened(item, item.pickWords ?? []);
    noteHistory({ kind: 'media', ref: item.id, title: item.title, maker: item.creator ?? '', words: [...(item.tags ?? []), ...(item.pickWords ?? [])], action: floats ? 'played' : 'opened' });
    if (found) void recordOpened(item);
    noteOpenedRow(item.id);
  };

  const source = PLATFORM_LABELS[item.platform];
  const reading = isReadingKind(item.platform);
  const addresses = reading ? readingRowAddresses(item) : rowAddresses(item, extraHosts);
  const { link, embed } = addresses;
  const readable = (item.platform === 'books' || item.platform === 'ipfs' || item.platform === 'standard_ebooks' || (item.platform === 'internet_archive' && item.kind === 'text')) && isReadable(item.id);
  const bookPage = item.platform === 'books' && item.book?.edition ? `/media/book/edition:${item.book.edition}` : `/media/book/${item.id}`;
  const thumb = thumbFailed ? null : addresses.thumb;
  const inBar = playsInBar(item);
  const pictureAddress = item.kind === 'image' ? addresses.thumb : null;
  const roomLink = canWatch(item) ? watchLinkForItem(item) : pictureAddress !== null && pictureAddress !== undefined ? pictureLink(pictureAddress, item.title, item.creator) : null;
  const roomSource = roomLink === null ? undefined : { link: roomLink, webRef: item.id };

  const barPlay = useBarPlay(item, opened);
  const barItem = inBar && isBarAudioPlatform(item.platform) ? { platform: item.platform, externalId: item.externalId } : null;
  const queueHalf = useQueueHalf({ bar: barItem, room: roomSource, playId, title: item.title, onPress: opened });
  const hiddenShort = useHiddenShort(item);

  /**
   * The platform's own player, in the card. `room` is left out on purpose: on the phone a video plays here, and the room
   * keeper (MusicRoomKeeper) would otherwise open the desktop's room window for it. The desktop's sound rule still holds:
   * a video starting pauses the bar's song; a song starting asks the video to pause.
   */
  const startPlayer = () => {
    if (embed === null || embed === undefined) return;
    const timeFrom = timeSourceOf(item.platform);
    playFloating({
      id: playId,
      title: item.title,
      shape: item.kind === 'audio' ? 'audio' : 'video',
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

  if (hiddenShort) return null;

  const outletKey = !reading || link === null ? null : readingKeyLabel(item, link);
  const kind = reading ? source : KIND_LABELS[item.kind];
  const date = item.publishedAt.slice(0, 10);
  const length = item.durationSeconds !== undefined && item.durationSeconds > 0 ? formatMediaTime(item.durationSeconds) : null;
  const facts = [kind, reading ? (item.outlet ?? outletKey ?? source) : source, ...(length ? [length] : []), ...(item.live ? ['LIVE NOW'] : []), date].join(' · ');
  const details: CardDetails = { item, why, link: link ?? null, linkLabel: reading ? (outletKey ?? source) : source, facts };

  // The main key: what PLAY means for this row.
  let main: React.ReactNode;
  if (readable) {
    main = (
      <a href={bookPage} className="phone-key phone-key-main phone-media-play" onClick={opened} data-explain="Opens this book's page, where it reads in the site's own reader. It is the desktop page for now." data-play="book">
        OPEN BOOK · DESKTOP
      </a>
    );
  } else if (reading && link) {
    main = (
      <OutsideLink href={link} className="phone-key phone-key-main phone-media-play" onClick={opened} data-explain={`Opens this on ${outletKey ?? source}, in a new tab.`} data-play="reading">
        {`READ ON ${outletKey ?? source} ↗`}
      </OutsideLink>
    );
  } else if (inBar) {
    main = (
      <button type="button" className="phone-key phone-key-main phone-media-play" onClick={barPlay.press} aria-label={barPlay.label} aria-pressed={barPlay.pressed} disabled={barPlay.busy} data-play="bar" data-explain="Plays this sound in the music bar at the foot of the screen; it keeps playing as you move round the site.">
        {barPlay.words}
      </button>
    );
  } else if (floats && embed) {
    main = (
      <button
        type="button"
        className="phone-key phone-key-main phone-media-play"
        aria-pressed={playing}
        aria-label={playing ? `Close the ${source} player for "${item.title}"` : `Play "${item.title}" (loads the ${source} player)`}
        onClick={() => {
          if (playing) {
            closeFloatingIfMine(playId);
            return;
          }
          opened();
          startPlayer();
        }}
        data-play="frame"
        data-explain={playing ? `Stops this and closes the ${source} player.` : `Plays this here, in ${source}'s own player. Scroll away or change screen and it keeps playing in the small tile above the music bar.`}
      >
        {playing ? '■ CLOSE' : '▶ PLAY'}
      </button>
    );
  } else if (link) {
    main = (
      <OutsideLink href={link} className="phone-key phone-key-main phone-media-play" onClick={opened} data-play="out" data-explain={`Opens this on ${source}, in a new tab.`}>
        {`OPEN ON ${source} ↗`}
      </OutsideLink>
    );
  } else main = null;

  const picturePlays = floats && !playing && !inBar && embed;
  return (
    <li className="phone-media-card" data-item-id={item.id} data-feed-lane={lane} data-feed-block={why?.block} data-feed-why={why?.why}>
      <div className="phone-media-pic">
        {playing ? (
          <PhonePlayerBox id={playId} />
        ) : thumb ? (
          // A hotlinked third-party picture, as the desktop row loads it (no referrer, lazy).
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setThumbFailed(true)} className="phone-media-img" />
        ) : (
          <span className="phone-media-kind">{kind}</span>
        )}
        {picturePlays ? (
          <button type="button" tabIndex={-1} aria-hidden="true" className="phone-media-pic-press" onClick={() => {
            opened();
            startPlayer();
          }} data-explain="Plays this, the same as the PLAY key under it." />
        ) : null}
      </div>
      <p id={phoneRowTitleId(item.id)} tabIndex={-1} className="phone-media-title">
        {item.title}
      </p>
      {item.creator && authorWords(item.creator) !== null ? (
        <button type="button" className="phone-media-creator" onClick={() => onCreator(item.creator ?? '')} aria-label={`Search for more from ${item.creator}`} data-explain="Searches for everything from this creator.">
          {item.creator}
        </button>
      ) : null}
      <p className="phone-media-facts">{facts}</p>
      <UnknownMark item={item} />
      {why?.why ? <p className="phone-media-why">{why.why}</p> : null}
      <div className="phone-media-keys">
        {main}
        {queueHalf !== null && !readable ? (
          <button type="button" className="phone-key phone-media-queue" onClick={queueHalf.press} disabled={queueHalf.disabled} aria-label={queueHalf.label} data-queue={queueHalf.data} data-explain={queueHalf.explain?.what ?? 'Adds this to your queue.'}>
            {queueHalf.words}
          </button>
        ) : null}
        <button type="button" className="phone-key phone-media-more" onClick={() => onMore(details)} aria-label={`More about "${item.title}"`} data-explain="Opens the choices for this: open it at its source, more or less like it, and its details.">
          ⋯
        </button>
      </div>
      {barPlay.none ? (
        <p role="status" className="phone-media-note">
          NO PLAYABLE FILE{link ? (
            <>
              {' · '}
              <OutsideLink href={link} className="phone-way-out-link">{`OPEN ON ${source} ↗`}</OutsideLink>
            </>
          ) : null}
        </p>
      ) : null}
      {queueHalf?.after ? <div className="phone-media-note">{queueHalf.after}</div> : null}
    </li>
  );
}
