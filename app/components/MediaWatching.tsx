'use client';

import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import type { FeedWhy } from '../lib/phone/media/use-media-feed';
import { KEY_FOCUS, PLATE, PLATE_LINK } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { showMainRoom } from '../lib/watch/main-room-play';
import { ownRoomState, subscribeToOwnRoom } from '../lib/watch/own-room-client';
import { upcoming, withSeries } from '../lib/watch/rules';
import type { WatchQueueEntry } from '../lib/watch/types';
import { useWatchRoom } from '../lib/watch/use-watch-room';
import { readingRowAddresses } from '../lib/web/brief/addresses';
import { isReadingKind } from '../lib/web/brief/feeds';
import type { WebStreamItem } from '../lib/web/dedupe';
import { arrive, EMPTY_LIVE, type LiveList } from '../lib/web/live-merge';
import { readingAware, readSource, requestFor, sourcesFor } from '../lib/web/media-request';
import { useBesideRoom } from '../lib/web/media-beside-room';
import { queuePicture, relatedQuery } from '../lib/web/media-window';
import { rowAddresses, type ExtraHosts } from '../lib/web/row-addresses';
import { PLATFORM_LABELS, type WebItem } from '../lib/web/types';
import { matchesFilters, withAuthor } from '../lib/web/web-filters';
import MediaGridCard from './MediaGridCard';
import MediaKindMark, { mediaMarkKind } from './MediaKindMark';

/** DETAILS is the MEDIA page's own pop-up, read only when it is asked for (MediaGridCard's way). */
const WebDetails = lazy(() => import('./WebStream').then((module) => ({ default: module.WebDetails })));

const KIND_LABELS: Record<WebItem['kind'], string> = { audio: 'AUDIO', video: 'VIDEO', image: 'IMAGE', text: 'TEXT', other: 'OTHER' };
/** RELATED and MORE FROM show this many cards at most: the first answers, which never move as more come. */
const RELATED_MOST = 24;
/** UP NEXT shows this many of your room's queue; the room's own QUEUE has the rest. */
const QUEUED_MOST = 8;

/** What the window is watching: the card pressed, and why it was in the feed (DETAILS says so). */
export type Watched = { item: WebStreamItem; why?: FeedWhy };

const gridClass = (columns: number) => `grid gap-x-3 gap-y-4 ${columns === 4 ? 'grid-cols-4' : columns === 3 ? 'grid-cols-3' : 'grid-cols-2'}`;

/**
 * WATCHING, the MEDIA window's stage 2 (R1205-10, SPEC-media-window.md; Luke, 2026-12-05, to where a pressed video plays:
 * "Your room + WATCHING (Recommended)"). The video plays in your room's window, as everywhere on the site (friends can still
 * join it); the MEDIA window turns into the page about what's on: its title, who made it, DETAILS (the MEDIA page's own
 * pop-up), ALSO ON, its comments at its source (the site never shows comments), then UP NEXT (your room's queue, in the order
 * it plays) and RELATED as the grid's big cards. BACK, or Esc, returns to the grid where you were; the window keeps the grid
 * drawn underneath meanwhile. No muted preview on these cards while a video plays.
 */
export default function MediaWatching({
  watched,
  columns,
  extraHosts,
  canGrow,
  onBack,
  onWatch,
}: {
  watched: Watched;
  columns: number;
  extraHosts: ExtraHosts;
  canGrow: boolean;
  onBack: () => void;
  onWatch: (item: WebStreamItem, why?: FeedWhy) => void;
}) {
  const { item, why } = watched;
  const back = useRef<HTMLButtonElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [alsoOpen, setAlsoOpen] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  // MORE FROM sits under RELATED: it waits for RELATED's last answer before it asks by itself, so RELATED's late cards never push it down.
  const [relatedSettled, setRelatedSettled] = useState(() => relatedQuery(watched.item.title).length === 0);
  const own = useSyncExternalStore(subscribeToOwnRoom, ownRoomState, ownRoomState);
  const { read } = useWatchRoom(own.roomId, { follow: false });
  const queued = read === null || read === undefined ? [] : upcoming(read.queue).slice(0, QUEUED_MOST);

  useBesideRoom();

  // The keyboard on BACK, so Esc is heard here, not by the window. (The window draws this page anew for each thing on, by its key.)
  useEffect(() => {
    back.current?.focus({ preventScroll: true });
  }, []);

  const source = PLATFORM_LABELS[item.platform];
  const reading = isReadingKind(item.platform);
  const addresses = reading ? readingRowAddresses(item) : rowAddresses(item, extraHosts);
  const link = addresses.link ?? null;
  const thumb = thumbFailed ? null : addresses.thumb;
  const date = item.publishedAt.slice(0, 10);
  const goName = reading ? (item.outlet ?? source) : source;
  const quiet = [item.creator, goName, date].filter((part) => typeof part === 'string' && part.length > 0).join(' · ');
  const words = relatedQuery(item.title);
  const exclude = new Set([item.id, ...item.alsoOn.map((copy) => copy.id)]);
  const alsoId = `media-watching-also-${item.id.replace(/[^A-Za-z0-9_-]/g, '-')}`;

  /** Esc anywhere on the page but a pop-up or a menu (which keep their own): back to the grid. */
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || event.defaultPrevented || detailsOpen) return;
    event.preventDefault();
    onBack();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={onKey} data-media-watching={item.id} data-keeps-escape>
      <div ref={area} className="dock-gap-foot min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-1 pb-4" data-media-watching-scroll>
        <div className="flex flex-wrap items-center gap-2 border border-ink-plate bg-paper px-1 py-1" data-media-watching-room>
          <button ref={back} type="button" onClick={onBack} className={PLATE} data-media-watching-back {...explain('Back to the grid, where you were.', 'Key: Esc. The video keeps playing in your room.')}>
            ← BACK
          </button>
          <p className="min-w-0 flex-1 truncate text-label font-strong text-ink">▶ PLAYING IN YOUR ROOM</p>
          {own.roomId !== null ? (
            <button type="button" onClick={() => showMainRoom()} className={PLATE} data-media-watching-key="show-room" {...explain("Brings your room's window forward, where the video plays.", 'Friends can join you there.')}>
              SHOW YOUR ROOM
            </button>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-wrap gap-3 pt-3">
          <div className="relative aspect-video w-full max-w-sm shrink-0 overflow-hidden border border-ink-plate bg-paper sm:w-2/5">
            {thumb !== null && thumb !== undefined ? (
              // eslint-disable-next-line @next/next/no-img-element -- hotlinked from the platform's own picture host, as MEDIA's rows are
              <img src={thumb} alt="" decoding="async" referrerPolicy="no-referrer" onError={() => setThumbFailed(true)} className="block h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center">
                <MediaKindMark kind={mediaMarkKind(item)} size="card" />
              </span>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className="text-heading font-strong text-ink wrap-anywhere" data-media-watching-title>
              {item.title}
            </h2>
            {quiet.length > 0 ? <p className="text-label text-ink wrap-anywhere">{quiet}</p> : null}
            <div className="flex flex-wrap items-center gap-1 pt-1">
              <button type="button" onClick={() => setDetailsOpen(true)} className={PLATE} data-media-watching-key="details" {...explain('Opens its details: what it is, when, from where, why it is here and its description.')}>
                DETAILS
              </button>
              {item.alsoOn.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setAlsoOpen(!alsoOpen)}
                  aria-expanded={alsoOpen}
                  aria-controls={alsoId}
                  className={PLATE}
                  data-media-watching-key="also-on"
                  {...explain('The other places the same work is found.', 'Each opens there, in a new tab.')}
                >
                  {`ALSO ON ${alsoOpen ? '▴' : '▾'}`}
                </button>
              ) : null}
              {link !== null ? (
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-label={`Comments on "${item.title}" at ${goName} (new tab)`}
                  className={PLATE_LINK}
                  data-media-watching-key="comments"
                  {...explain(`Opens it on ${goName}, where its comments are, in a new tab.`, 'The site never shows comments; the platform keeps its own.')}
                >
                  {`COMMENTS AT ${goName} ↗`}
                </a>
              ) : null}
            </div>
            {/* Drawn while shut too (`hidden`), so opening it moves nothing above it (the MEDIA page's ALSO ON). */}
            {item.alsoOn.length > 0 ? (
              <ul id={alsoId} hidden={!alsoOpen} aria-label={`Other copies of "${item.title}"`} className="flex flex-wrap items-center gap-1 pt-1">
                {item.alsoOn.map((copy) => {
                  const copySource = PLATFORM_LABELS[copy.platform];
                  const copyLink = rowAddresses(copy).link;
                  return (
                    <li key={copy.id} className="contents">
                      {copyLink ? (
                        <a href={copyLink} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Open "${copy.title}" on ${copySource} (new tab)`} className={PLATE_LINK} {...explain(`Opens this copy on ${copySource}.`, 'Another place the same work is found.')}>
                          {`${copySource} ↗`}
                        </a>
                      ) : (
                        <span className="px-1 text-label font-strong text-ink">{copySource}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        </div>

        <section aria-label="Up next in your room" className="pt-4" data-media-watching-up-next>
          <h3 className="rule-pixel py-1 text-label font-strong text-ink">UP NEXT IN YOUR ROOM</h3>
          {queued.length === 0 ? (
            <p className="py-1 text-label text-ink">NOTHING QUEUED. UP NEXT ON A CARD ADDS IT HERE.</p>
          ) : (
            <ul className={gridClass(columns)}>
              {queued.map((entry) => (
                <QueuedCard key={entry.id} entry={entry} />
              ))}
            </ul>
          )}
        </section>

        {words.length > 0 ? <RelatedCards key={`related:${item.id}`} label="RELATED" box={`${words} type:video`} exclude={exclude} columns={columns} extraHosts={extraHosts} canGrow={canGrow} onWatch={onWatch} now onSettled={() => setRelatedSettled(true)} /> : null}
        {item.creator ? (
          <RelatedCards key={`from:${item.id}`} label={`MORE FROM ${item.creator.toUpperCase()}`} box={withAuthor('type:video', item.creator)} exclude={exclude} columns={columns} extraHosts={extraHosts} canGrow={canGrow} onWatch={onWatch} now={false} held={!relatedSettled} />
        ) : null}
      </div>

      {detailsOpen ? (
        <Suspense fallback={null}>
          <WebDetails
            item={item}
            kind={reading ? source : KIND_LABELS[item.kind]}
            date={date}
            from={[goName]}
            link={link}
            goName={goName}
            licence={addresses.licence}
            why={why}
            keys={null}
            onClose={() => {
              setDetailsOpen(false);
              back.current?.focus({ preventScroll: true });
            }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}

/** One thing waiting on your room's queue: its picture (YouTube's own) or its kind's mark, and its title. A press shows your room, where it will play. */
function QueuedCard({ entry }: { entry: WatchQueueEntry }) {
  const [failed, setFailed] = useState(false);
  const picture = failed ? null : queuePicture(entry.link);
  const title = withSeries(entry, entry.link?.title ?? 'A FILE FROM FILES');
  return (
    <li className="min-w-0">
      <button type="button" onClick={() => showMainRoom()} className={`block w-full min-w-0 cursor-pointer text-left ${KEY_FOCUS}`} {...explain('Waiting on your room\'s queue: it plays after what is on. This brings your room\'s window forward.', 'Your room\'s QUEUE moves and removes them.')}>
        <span className="relative block aspect-video w-full overflow-hidden border border-ink-plate bg-paper">
          {picture !== null ? (
            // eslint-disable-next-line @next/next/no-img-element -- YouTube's own picture of the video, hotlinked as MEDIA's rows are
            <img src={picture} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="block h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center">
              <MediaKindMark kind="video" size="card" />
            </span>
          )}
        </span>
        <span className="line-clamp-2 pt-1 text-title font-strong text-ink wrap-anywhere" data-media-watching-queued>
          {title}
        </span>
      </button>
    </li>
  );
}

/**
 * A row of cards searched for what's on: its title's words (RELATED), or everything from who made it (MORE FROM). The MEDIA
 * page's related way (WebStream.tsx RelatedSection): the same sources asked for each site's best match, each answer joining
 * below what is shown, so nothing shown moves; the thing on and its other copies are left out. `now`: asked at once; otherwise
 * when it comes into view, or on SHOW.
 */
function RelatedCards({
  label,
  box,
  exclude,
  columns,
  extraHosts,
  canGrow,
  onWatch,
  now,
  held = false,
  onSettled,
}: {
  label: string;
  box: string;
  exclude: ReadonlySet<string>;
  columns: number;
  extraHosts: ExtraHosts;
  canGrow: boolean;
  onWatch: (item: WebStreamItem, why?: FeedWhy) => void;
  now: boolean;
  /** Not asked by itself yet (coming into view): a section above is still filling. SHOW still asks. */
  held?: boolean;
  /** Told once every source has answered: it grows no more. */
  onSettled?: () => void;
}) {
  const [started, setStarted] = useState(now);
  const [list, setList] = useState<LiveList>(EMPTY_LIVE);
  /** How many sources have answered (or failed). */
  const [answered, setAnswered] = useState(0);
  const mark = useRef<HTMLDivElement>(null);
  const what = useMemo(() => requestFor(box), [box]);
  const sources = useMemo(() => (what.kind === 'search' ? sourcesFor(what) : []), [what]);

  // Its key changes with the thing on, so it asks once for its life.
  useEffect(() => {
    if (!started) return;
    if (what.kind !== 'search' || sources.length === 0) {
      onSettled?.();
      return;
    }
    let alive = true;
    let done = 0;
    for (const source of sources) {
      void readSource(source, what, null)
        .then((page) => {
          if (!alive) return;
          const items = page.items.filter((found) => !exclude.has(found.id) && matchesFilters(found, readingAware(source, what.filters), source === 'stream'));
          setList((current) => arrive(current, items, true));
        })
        .catch(() => undefined)
        .finally(() => {
          if (!alive) return;
          done += 1;
          setAnswered(done);
          if (done === sources.length) onSettled?.();
        });
    }
    return () => {
      alive = false;
    };
    // The box and what is left out are fixed for this section's life (its key changes with the thing on).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  useEffect(() => {
    const node = mark.current;
    if (node === null || started || held || typeof IntersectionObserver === 'undefined') return;
    const watch = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setStarted(true);
    });
    watch.observe(node);
    return () => watch.disconnect();
  }, [started, held]);

  const shown = list.shown.slice(0, RELATED_MOST);
  return (
    <section aria-label={label} className="pt-4" data-media-watching-related={label}>
      <div ref={mark} className="rule-pixel flex flex-wrap items-center gap-2 py-1">
        <h3 className="min-w-0 text-label font-strong text-ink wrap-anywhere">{label}</h3>
        {!started ? (
          <button type="button" onClick={() => setStarted(true)} className={PLATE} {...explain(`Asks for ${label.toLowerCase()} now and shows its cards here.`,'Asked for only when you want it, to keep the window quick.')}>
            SHOW
          </button>
        ) : null}
      </div>
      {started && shown.length === 0 ? (
        <p role="status" className="py-1 text-label text-ink">
          {answered >= sources.length ? 'NOTHING MORE HERE.' : 'LOOKING...'}
        </p>
      ) : null}
      {shown.length > 0 ? (
        <ul aria-label={label} className={gridClass(columns)}>
          {shown.map((found, index) => (
            <MediaGridCard key={found.id} item={found} index={index} columns={columns} extraHosts={extraHosts} found canGrow={canGrow} canPreview={false} onWatch={onWatch} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}
