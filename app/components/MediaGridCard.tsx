'use client';

import { useRouter } from 'next/navigation';
import { lazy, Suspense, useContext, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { openAccountWindow } from '../lib/auth/account-window';
import { isReadable } from '../lib/books/types';
import type { FeedWhy } from '../lib/phone/media/use-media-feed';
import { KEY_FOCUS, PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { placeOf, playFloating } from '../lib/ui/floating-player';
import { setSiteHidden } from '../lib/ui/site-hidden';
import { pictureLink } from '../lib/watch/pictures';
import { seriesMark } from '../lib/watch/series';
import { useSeriesCount } from '../lib/watch/series-client';
import { formatMediaTime } from '../lib/watch/rules';
import { watchLinkForItem } from '../lib/web/bridges';
import { readingRowAddresses } from '../lib/web/brief/addresses';
import { isReadingKind } from '../lib/web/brief/feeds';
import type { WebStreamItem } from '../lib/web/dedupe';
import { downloadPlan } from '../lib/web/download-plan';
import { embedWithPlace, timeSourceOf } from '../lib/web/embed-time';
import { leaveCard, previewFor, PREVIEW_REST_MS, restingCard, restingCardOnServer, restOn, subscribeToResting } from '../lib/web/hover-preview';
import { cardWordsParts } from '../lib/web/card-words';
import { contentLanguage } from '../lib/web/language';
import { closeMediaWindow, leaveForPage, mediaCardTitleId } from '../lib/web/media-window';
import { noteRowOpened } from '../lib/web/opened';
import { rowAddresses, startingEmbed, type ExtraHosts } from '../lib/web/row-addresses';
import { PLATFORM_LABELS, type WebItem } from '../lib/web/types';
import { useCardPicture } from '../lib/web/use-card-picture';
import { useHiddenShort } from '../lib/web/use-hidden-short';
import { isBarAudioPlatform, playsInBar } from '../lib/web/web-audio';
import { parseWebSearch, searchAddress } from '../lib/web/web-filters';
import { yearOfDate } from '../lib/web/search-intent';
import { useAuth } from './AuthProvider';
import HoverPreview from './HoverPreview';
import { mediaMarkKind } from './MediaKindMark';
import MediaThumb from './media-card/MediaThumb';
import { useBarDrag } from './BarDrop';
import { useQueueHalf } from './QueueHalf';
import { useBarPlay } from './useBarPlay';
import WatchLaterKey, { OnWatchLater, TakeOutKey } from './WatchLaterKey';
import { canWatch } from './WebBridgeKeys';
import WebDownloadKey from './WebDownloadKey';

/** The SERIES mark without its last word (SERIES :: 6), for a card too narrow for the whole of it. */
const seriesShort = (count: number): string => seriesMark(count).replace(/ EPISODES?$/, '');

/** DETAILS is the MEDIA page's own pop-up, read only when it is asked for, so the window doesn't carry the page's stream. */
const WebDetails = lazy(() => import('./WebStream').then((module) => ({ default: module.WebDetails })));

/** WebStream.tsx `EMBED_SANDBOX` and `embedReferrer`: the platform's own player, exactly as the page loads it. */
const EMBED_SANDBOX = 'allow-scripts allow-same-origin';
const embedReferrer = (platform: WebItem['platform']): 'strict-origin' | 'no-referrer' => (platform === 'youtube' ? 'strict-origin' : 'no-referrer');
const KIND_LABELS: Record<WebItem['kind'], string> = { audio: 'AUDIO', video: 'VIDEO', image: 'IMAGE', text: 'TEXT', other: 'OTHER' };

/** The words on a key on the picture: a paper plate, 60% at rest and solid pointed at (Luke: "buttons within the thumbnail with 60% opacity"). */
const ON_PICTURE = `${PLATE} media-card-key`;

/**
 * One card of the MEDIA window's grid (R1205-10 stage 1, SPEC-media-window.md): a big 16:9 picture and its title, both the
 * press, with who made it, where from and when in a quiet line under them. UP NEXT and DOWNLOAD sit on the picture; one menu
 * key holds the rest. Rested on for 0.6 s (pointer or keyboard), the whole card grows over its neighbours in two whole steps
 * and a video plays a muted preview; one card at a time, gone the moment the pointer leaves (`hover-preview.ts`). Reduced
 * motion: no grow and no preview; save-data and touch: no preview.
 *
 * The press does what the page's row does first: a video plays in the floating player, a sound the bar can play goes to the
 * bar, a book opens in the reader, a reading row opens its outlet, the rest open at their source; and it teaches the
 * recommender what the row would (`noteRowOpened`).
 */
export default function MediaGridCard({
  item,
  index,
  columns,
  extraHosts,
  found,
  why,
  canGrow,
  canPreview,
  onWatch,
  onTitle,
}: {
  item: WebStreamItem;
  index: number;
  columns: number;
  extraHosts: ExtraHosts;
  found: boolean;
  why?: FeedWhy;
  canGrow: boolean;
  canPreview: boolean;
  /** Told when a press put a video on in your room, so the window shows its WATCHING page (stage 2). */
  onWatch?: (item: WebStreamItem, why?: FeedWhy) => void;
  /** Told when a KINO title or a media server's title is pressed: it has more to choose than a press can say, so the window opens its TITLE view (stage 5). */
  onTitle?: (item: WebStreamItem) => void;
}) {
  const router = useRouter();
  const { user, status } = useAuth();
  const signedIn = user !== null && status === 'signed-in';
  const resting = useSyncExternalStore(subscribeToResting, restingCard, restingCardOnServer);
  const grown = canGrow && resting === item.id;
  const [menuOpen, setMenuOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);
  const menuKey = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLLIElement>(null);

  const playId = `web:${item.id}`;
  const floats = item.kind === 'video' || item.kind === 'audio';
  const source = PLATFORM_LABELS[item.platform];
  const reading = isReadingKind(item.platform);
  const addresses = reading ? readingRowAddresses(item) : rowAddresses(item, extraHosts);
  const { link, embed } = addresses;
  const readable = (item.platform === 'books' || item.platform === 'ipfs' || item.platform === 'standard_ebooks' || (item.platform === 'internet_archive' && item.kind === 'text')) && isReadable(item.id);
  const { src: thumb, failed: thumbFailed } = useCardPicture(item, addresses.thumb);
  const inBar = playsInBar(item);
  const pictureAddress = item.kind === 'image' ? addresses.thumb : null;
  const roomLink = canWatch(item) ? watchLinkForItem(item) : pictureAddress !== null && pictureAddress !== undefined ? pictureLink(pictureAddress, item.title, item.creator) : null;
  const roomSource = roomLink === null ? undefined : { link: roomLink, webRef: item.id };
  const opened = () => noteRowOpened(item, found);
  const barPlay = useBarPlay(item, opened);
  const barItem = inBar && isBarAudioPlatform(item.platform) ? { platform: item.platform, externalId: item.externalId } : null;
  const queueHalf = useQueueHalf({ bar: barItem, room: roomSource, playId, title: item.title, onPress: opened });
  // DRAG TO THE BAR (SPEC-player-bars.md, step 1): each bar's own queue half and play, the card's keys' own calls.
  const musicQueue = useQueueHalf({ bar: barItem, room: undefined, playId, title: item.title, onPress: opened });
  const streamQueue = useQueueHalf({ bar: null, room: roomSource, playId, title: item.title, onPress: opened });
  const barDrag = useBarDrag({
    title: item.title,
    music: barItem !== null && musicQueue !== null ? { queue: () => musicQueue.press?.(), playNow: () => (barPlay.pressed ? undefined : barPlay.press?.()) } : null,
    stream:
      roomSource !== undefined && streamQueue !== null && embed !== null && embed !== undefined && floats
        ? { queue: () => streamQueue.press?.(), playNow: () => { opened(); startPlayer(); if (item.kind === 'video') onWatch?.(item, why); } }
        : roomSource !== undefined && streamQueue !== null
          ? { queue: () => streamQueue.press?.(), playNow: () => queueHalf?.press?.() }
          : null,
  });
  const hiddenShort = useHiddenShort(item);
  const takeOut = useContext(OnWatchLater);
  const seriesCount = useSeriesCount(item);
  const titled = item.media !== undefined && (item.media.type === 'movie' || item.media.type === 'tv') && onTitle !== undefined;
  const canDownload = !reading && downloadPlan(item.live ? { platform: item.platform, kind: item.kind, live: true } : item).kind !== 'none';
  const preview = grown && canPreview ? previewFor(item, embed, typeof window === 'undefined' ? '' : window.location.hostname) : null;

  // A card taken away (a new search, the window shut) gives up the grow it held.
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      leaveCard(item.id);
    },
    [item.id],
  );

  // The menu shuts on a press anywhere else.
  useEffect(() => {
    if (!menuOpen) return;
    const away = (event: PointerEvent) => {
      if (slot.current !== null && event.target instanceof Node && slot.current.contains(event.target)) return;
      setMenuOpen(false);
    };
    document.addEventListener('pointerdown', away, true);
    return () => document.removeEventListener('pointerdown', away, true);
  }, [menuOpen]);
  useEffect(() => {
    if (menuOpen) menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [menuOpen]);

  const startRest = () => {
    if (!canGrow) return;
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      restOn(item.id);
    }, PREVIEW_REST_MS);
  };
  const endRest = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    leaveCard(item.id);
  };

  /** The platform's own player, sound on: the page's row's PLAY (WebStream.tsx WebRow `startPlayer`). A video goes on in your room's window (MusicRoomKeeper, SPEC-rooms-perpetual.md); a sound floats. */
  const startPlayer = () => {
    if (embed === null || embed === undefined) return;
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

  const openOutside = (address: string) => {
    window.open(address, '_blank', 'noopener,noreferrer');
  };

  /** The card's press: the picture and the title. */
  const press = () => {
    endRest();
    if (titled) {
      onTitle?.(item);
      return;
    }
    if (readable) {
      opened();
      setSiteHidden(false);
      router.push(`/read/${item.id}`);
      return;
    }
    if (inBar) {
      barPlay.press?.();
      return;
    }
    if (floats && embed && !reading) {
      opened();
      startPlayer();
      // A video goes on in your room (SPEC-rooms-perpetual.md): the window turns to it (Luke, 2026-12-05: "Your room + WATCHING").
      if (item.kind === 'video') onWatch?.(item, why);
      return;
    }
    if (link) {
      opened();
      openOutside(link);
    }
  };
  const pressWhat = titled
    ? 'Opens this title here: every way to watch it, its seasons and episodes.'
    : readable
    ? "Opens this book in the site's reader."
    : inBar
      ? 'Plays this sound in the music bar at the foot of the screen.'
      : floats && embed && !reading
        ? `Plays this in your room, in ${source}'s own player, sound on.`
        : link
          ? `Opens this on ${reading ? (item.outlet ?? source) : source}, in a new tab.`
          : 'Nothing to open for this one.';

  const upNext = () => queueHalf?.press?.();
  const download = () => {
    if (!signedIn) openAccountWindow();
    else slot.current?.querySelector<HTMLButtonElement>('[data-download-key]')?.click();
  };

  const onCardKey = (event: KeyboardEvent<HTMLLIElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    const key = event.key;
    if (key === 'n' || key === 'N') {
      event.preventDefault();
      upNext();
    } else if (key === 'd' || key === 'D') {
      if (!canDownload) return;
      event.preventDefault();
      download();
    } else if (key === 'b' || key === 'B') {
      event.preventDefault();
      barDrag.send(document.getElementById(mediaCardTitleId(item.id)));
    } else if (key === 'm' || key === 'M' || key === 'ContextMenu') {
      event.preventDefault();
      setCopied(false);
      setMenuOpen(true);
    }
  };

  const shutMenu = () => {
    setMenuOpen(false);
    menuKey.current?.focus();
  };
  const onMenuKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      shutMenu();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const items = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = event.key === 'ArrowDown' ? (at + 1) % items.length : (at - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  // On the reader's own WATCH LATER everything they saved shows, a Short too.
  if (hiddenShort && takeOut === null) return null;

  const length = item.durationSeconds !== undefined && item.durationSeconds > 0 ? formatMediaTime(item.durationSeconds) : null;
  const date = item.publishedAt.slice(0, 10);
  // The same words as the page's card says (card-words.ts): the kind where the picture does not, who, where from, how old.
  const quietParts = cardWordsParts(item);
  // Where the grow stands from: an edge card grows inwards, so the window's own edge never cuts it.
  const column = index % columns;
  const edge = columns > 1 && column === 0 ? 'left' : columns > 1 && column === columns - 1 ? 'right' : 'middle';
  const top = index < columns;
  const titleId = mediaCardTitleId(item.id);
  // A KINO title or a server's title says what it is and its year (FILM · 1979), as the page's row does.
  const media = item.media;
  const titleYear = media === undefined ? null : yearOfDate(media.details?.date ?? item.publishedAt);
  const titleKind = media === undefined || (media.type !== 'movie' && media.type !== 'tv') ? null : [media.type === 'tv' ? 'SHOW' : 'FILM', titleYear].filter((part) => part !== null).join(' · ');

  return (
    <li ref={slot} className="relative min-w-0" data-media-card={item.id} data-media-card-platform={item.platform} data-media-card-kind={item.kind} data-media-card-date={item.publishedAt} onPointerEnter={(event) => event.pointerType === 'mouse' && startRest()} onPointerLeave={endRest} onKeyDown={onCardKey} {...barDrag.grip}>
      <div className={`media-card-body ${grown ? 'z-10' : ''}`} data-media-card-body data-grown={grown ? 'true' : 'false'} data-edge={edge} data-top={top ? 'true' : 'false'}>
        <div className="@container relative aspect-video w-full overflow-hidden border border-ink-plate bg-paper">
          <MediaThumb src={thumb} kind={mediaMarkKind(item)} size="card" onFailed={thumbFailed} />
          {preview !== null && preview.kind !== 'none' ? <HoverPreview preview={preview} platform={item.platform} title={item.title} /> : null}
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={press} className="absolute inset-0 block h-full w-full cursor-pointer" data-media-card-press {...explain(pressWhat)} />
          <span className="pointer-events-none absolute left-1 right-1 top-1 flex flex-wrap gap-1">
            {takeOut !== null ? <TakeOutKey title={item.title} onPress={() => takeOut(item)} className="pointer-events-auto" /> : null}
            {queueHalf !== null && !readable ? (
              <button
                type="button"
                onClick={upNext}
                disabled={queueHalf.disabled}
                aria-label={`Up next: "${item.title}"`}
                className={`${ON_PICTURE} pointer-events-auto`}
                data-media-card-key="up-next"
                {...explain(queueHalf.explain?.what ?? 'Adds this to your queue.', `${queueHalf.explain?.why ?? ''} Key: N.`.trim())}
              >
                {queueHalf.words.startsWith('✓') ? '✓ UP NEXT' : queueHalf.words.startsWith('…') ? '… UP NEXT' : 'UP NEXT'}
              </button>
            ) : null}
            {canDownload ? (
              signedIn ? (
                <span className="media-card-key media-card-download pointer-events-auto" data-media-card-key="download">
                  <WebDownloadKey item={item} />
                </span>
              ) : (
                <button type="button" onClick={download} className={`${ON_PICTURE} pointer-events-auto`} data-media-card-key="download" {...explain('Saves this to your computer once you are logged in: this opens LOG IN.', 'Key: D.')}>
                  DOWNLOAD
                </button>
              )
            ) : null}
          </span>
          {/* The picture's bottom row: the SERIES mark on the left, the length on the right, side by side, never over each other
              (R1206-16). A card too narrow for the mark's last word shows SERIES :: n. */}
          {seriesCount !== null || length !== null || item.live ? (
            <span className="pointer-events-none absolute inset-x-1 bottom-1 flex items-end gap-1" data-media-card-foot>
              {seriesCount !== null ? (
                <span className="min-w-0 truncate bg-acid px-1 text-label font-bold text-ink-plate" data-series-mark>
                  {seriesShort(seriesCount)}
                  <span className="hidden @3xs:inline">{seriesMark(seriesCount).slice(seriesShort(seriesCount).length)}</span>
                </span>
              ) : null}
              {length !== null || item.live ? (
                <span className="ml-auto shrink-0 border border-ink-plate bg-paper px-0.5 text-label font-strong text-ink">{item.live ? '● LIVE' : length}</span>
              ) : null}
            </span>
          ) : null}
        </div>
        <div className="flex min-w-0 items-start gap-1 pt-1">
          <button
            type="button"
            id={titleId}
            onClick={press}
            onFocus={startRest}
            onBlur={endRest}
            className={`min-w-0 flex-1 cursor-pointer text-left ${KEY_FOCUS}`}
            data-media-card-title-key
            {...explain(pressWhat, 'Keys: arrows move, Enter plays, N up next, B to the bar, D download, M the menu.')}
          >
            <span className="line-clamp-2 text-title font-strong text-ink wrap-anywhere" data-media-card-title>
              {item.title}
            </span>
            {titleKind !== null ? (
              <span className="mt-0.5 block truncate text-label font-strong text-ink" data-media-card-title-kind>
                {titleKind}
              </span>
            ) : null}
            {quietParts.length > 0 ? (
              // One line: the long parts give way (truncate), the age stays whole at the end, as the page's card does.
              <span className="mt-0.5 flex min-w-0 items-baseline gap-1 whitespace-nowrap text-label text-ink" title={date} data-media-card-words>
                {quietParts.map((part, at) => (
                  // The age is read from the clock, so (like the page's <time>) a draw on the server and the browser may differ by a minute.
                  <span key={at} suppressHydrationWarning className={part.whole ? 'shrink-0' : 'min-w-0 truncate'} data-words-whole={part.whole ? '' : undefined}>
                    {at > 0 ? '· ' : ''}
                    {part.text}
                  </span>
                ))}
              </span>
            ) : null}
          </button>
          <button
            ref={menuKey}
            type="button"
            onClick={() => {
              setCopied(false);
              setMenuOpen(!menuOpen);
            }}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={`More for "${item.title}"`}
            className={`${PLATE} shrink-0`}
            data-media-card-menu-key
            {...explain('The rest for this one: its details, WATCH LATER, the MEDIA page, its source, its link.', 'Key: M.')}
          >
            MORE
          </button>
        </div>
        {barPlay.none ? (
          <p role="status" className="pt-0.5 text-label font-strong text-ink">
            NO PLAYABLE FILE
          </p>
        ) : null}
        {queueHalf?.after ? <div className="pt-0.5 text-label text-ink">{queueHalf.after}</div> : null}
        {menuOpen ? (
          <div ref={menu} role="menu" aria-label={`More for "${item.title}"`} onKeyDown={onMenuKey} className="media-card-menu frame absolute right-0 z-10 flex min-w-48 flex-col bg-paper p-1" data-media-card-menu>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setDetailsOpen(true);
              }}
              className={`${PLATE} text-left`}
              data-media-menu-item="details"
              {...explain('Opens its details: what it is, when, from where, why it is here and its description.')}
            >
              DETAILS
            </button>
            <WatchLaterKey item={item} link={link} picture={thumb} menu />
            {barItem !== null || roomSource !== undefined ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  barDrag.send(document.getElementById(titleId));
                }}
                className={`${PLATE} text-left`}
                data-media-menu-item="to-bar"
                data-bar-send
                {...explain('Sends this to the bar at the foot of the screen: you choose QUEUE or PLAY NOW. You can also drag the card onto the bar.', 'Key: B.')}
              >
                TO THE BAR
              </button>
            ) : null}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                leaveForPage();
                setSiteHidden(false);
                router.push(searchAddress(parseWebSearch(item.title)));
                closeMediaWindow();
              }}
              className={`${PLATE} text-left`}
              data-media-menu-item="open-on-page"
              {...explain('Searches its title on the MEDIA page, in the site window, and shuts this window.', 'For every source, the filters, rooms and the rest of the page.')}
            >
              OPEN ON THE MEDIA PAGE
            </button>
            {link ? (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer nofollow"
                role="menuitem"
                onClick={() => {
                  opened();
                  setMenuOpen(false);
                }}
                className={`${PLATE} text-left`}
                data-media-menu-item="open-at-source"
                {...explain(`Opens this on ${reading ? (item.outlet ?? source) : source}, its own site, in a new tab.`)}
              >
                {`OPEN AT ${reading ? (item.outlet ?? source) : source} ↗`}
              </a>
            ) : null}
            {link ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  void navigator.clipboard?.writeText(link).then(
                    () => setCopied(true),
                    () => setCopied(false),
                  );
                }}
                className={`${PLATE} text-left`}
                data-media-menu-item="copy-link"
                {...explain('Copies its link at its source, to paste anywhere.')}
              >
                {copied ? 'LINK COPIED ✓' : 'COPY LINK'}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      {detailsOpen ? (
        <Suspense fallback={null}>
          <WebDetails
            item={item}
            kind={reading ? source : KIND_LABELS[item.kind]}
            date={date}
            from={reading ? [item.outlet ?? source] : [source]}
            link={link ?? null}
            goName={reading ? (item.outlet ?? source) : source}
            licence={addresses.licence}
            why={why}
            keys={null}
            onClose={() => {
              setDetailsOpen(false);
              document.getElementById(titleId)?.focus();
            }}
          />
        </Suspense>
      ) : null}
    </li>
  );
}
