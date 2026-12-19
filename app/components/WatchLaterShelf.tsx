'use client';

import Link from 'next/link';
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { openHistory } from '../lib/history/history-window';
import { PLATE, PLATE_LINK } from '../lib/ui/controls';
import { explain, NOTE } from '../lib/ui/explain';
import { recognizeLink } from '../lib/watch/links';
import { playInMainRoom } from '../lib/watch/main-room-play';
import { NO_ROOM_YET } from '../lib/watch/my-queue';
import { formatMediaTime } from '../lib/watch/rules';
import type { WatchLink } from '../lib/watch/types';
import { siteOfAddress } from '../lib/history/visits/visit-address';
import { itemOfThing, laterAddress, nameOf, youtubeOf, type LaterThing } from '../lib/watch-later/later';
import { nameTheNameless, openLater, saveLater, takeLater } from '../lib/watch-later/store';
import type { WebStreamItem } from '../lib/web/dedupe';
import { loadPeertubeHosts, needsPeertubeHosts } from '../lib/web/everywhere-client';
import { layoutView, useMediaView } from '../lib/web/media-view';
import type { ExtraHosts } from '../lib/web/row-addresses';
import { PLATFORM_LABELS, type WebItem } from '../lib/web/types';
import { GRID_SLOTS, ROW_LAYOUT, thumbBox, TITLE_CLASS } from './media-card/card-parts';
import MediaThumb from './media-card/MediaThumb';
import { useQueueHalf } from './QueueHalf';
import SplitKey, { type Half } from './SplitKey';
import { OnWatchLater, TakeOutKey, useWatchLater, whyNotSaved } from './WatchLaterKey';

/** Cards drawn at first, and added by each [ MORE ]. */
const STEP = 48;

/**
 * WATCH LATER (SPEC-bring-your-history.md, step 2): one list of everything saved for later, from any source, newest saved first. On the
 * MEDIA page ([ WATCH LATER ], `/media?home=later`) and in the MEDIA window (YOURS), the same list in both.
 *
 * Each line is the MEDIA card it was saved from (`renderCard`, the page's or the window's own), so it plays, queues and goes to the bar
 * as it does anywhere; a line MEDIA has no card for gets a plain card here. The × on a picture takes it off, and PUT BACK undoes that.
 * A video brought in from Google's file has no name in it, so YouTube is asked for the names of the ones on screen, once each.
 */
export default function WatchLaterShelf({
  page,
  listClass,
  renderCard,
}: {
  /** The MEDIA page (its VIEW lays the plain cards out too), or the window's own grid. */
  page: boolean;
  listClass: string;
  renderCard: (item: WebStreamItem, index: number, hosts: ExtraHosts) => ReactNode;
}) {
  const { me, later } = useWatchLater();
  const [shown, setShown] = useState(STEP);
  const [taken, setTaken] = useState<LaterThing | null>(null);
  const [fault, setFault] = useState<string | null>(null);
  const drawn = useMemo(() => later.things.slice(0, shown).map((thing) => ({ thing, item: itemOfThing(thing) })), [later.things, shown]);

  useEffect(() => {
    if (me !== null) void nameTheNameless(me, drawn.map(({ thing }) => thing));
  }, [me, drawn]);

  // A PeerTube card from an instance outside the fixed few needs the public index's hosts before it has a picture or a player.
  const [hosts, setHosts] = useState<readonly string[]>([]);
  const needHosts = hosts.length === 0 && drawn.some(({ item }) => item !== null && needsPeertubeHosts(item));
  useEffect(() => {
    if (!needHosts) return;
    let live = true;
    void loadPeertubeHosts().then((found) => {
      if (live) setHosts(found);
    });
    return () => {
      live = false;
    };
  }, [needHosts]);
  const extra = useMemo<ExtraHosts>(() => ({ peertube: hosts }), [hosts]);

  if (me === null) {
    return (
      <p className="text-key text-ink" data-watch-later-signed-out>
        <Link href="/account" className={PLATE} {...explain('Goes to the ACCOUNT page to log in or make an account.', 'WATCH LATER is kept on your account, so it needs one.')}>
          [ LOG IN ]
        </Link>{' '}
        TO KEEP A WATCH LATER
      </p>
    );
  }

  const take = async (thing: LaterThing) => {
    setFault(null);
    if (await takeLater(me, thing.address)) setTaken(thing);
    else setFault('COULD NOT TAKE IT OUT. TRY AGAIN.');
  };
  const putBack = async () => {
    if (taken === null) return;
    const as = await saveLater(me, taken);
    if (as === 'saved') setTaken(null);
    else setFault(whyNotSaved(as, taken.address));
  };
  const takeItem = (item: WebItem) => {
    const address = laterAddress(item.url);
    const thing = later.things.find((each) => each.address === address);
    if (thing !== undefined) void take(thing);
  };

  return (
    <section aria-label="Watch Later" className="flex flex-col gap-2" data-watch-later-list={later.status}>
      {/* One row, always there, so PUT BACK showing moves no card. */}
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <button type="button" onClick={openHistory} className={PLATE} data-watch-later-bring {...explain('Opens HISTORY, where BRING IN YOUR HISTORY takes the Watch Later file Google gives you.', 'Everything on your YouTube Watch Later then shows here. Nothing on YouTube changes.')}>
          [ BRING IN YOUTUBE&apos;S ]
        </button>
        {taken !== null ? (
          <span role="status" className="flex min-w-0 flex-1 items-center gap-1 text-label text-ink" data-watch-later-taken>
            <span className="min-w-0 truncate">TAKEN OUT: {nameOf(taken)}</span>
            <button type="button" onClick={() => void putBack()} className={`${PLATE} shrink-0`} {...explain('Puts it back on your Watch Later, where it was.')}>
              [ PUT BACK ]
            </button>
          </span>
        ) : null}
        {fault !== null ? (
          <span role="alert" className="w-fit bg-bubble-pale px-1 text-label text-ink-bar">
            {fault}
          </span>
        ) : null}
      </div>
      {later.status === 'failed' ? (
        <p role="alert" className="text-label text-ink">
          COULD NOT READ YOUR WATCH LATER.{' '}
          <button type="button" onClick={() => openLater(me, true)} className={PLATE} {...explain('Reads your Watch Later again.', 'What you saved is kept on your account.')}>
            [ TRY AGAIN ]
          </button>
        </p>
      ) : later.things.length === 0 ? (
        <p role="status" className="text-label text-ink" data-watch-later-empty>
          {later.status === 'ready' ? (page ? 'NOTHING SAVED YET. WATCH LATER IS BEHIND THE THREE DOTS ON A CARD.' : 'NOTHING SAVED YET. WATCH LATER IS UNDER MORE ON A CARD.') : 'READING YOUR WATCH LATER...'}
        </p>
      ) : (
        <OnWatchLater.Provider value={takeItem}>
          <ul aria-label="Saved for later" className={listClass}>
            {drawn.map(({ thing, item }, index) => (
              <Fragment key={thing.address}>{item !== null ? renderCard(item, index, extra) : <PlainCard thing={thing} page={page} onTake={() => void take(thing)} />}</Fragment>
            ))}
          </ul>
        </OnWatchLater.Provider>
      )}
      {later.things.length > shown ? (
        <div>
          <button type="button" onClick={() => setShown(shown + STEP)} className={PLATE} data-watch-later-more {...explain('Shows the next of what you saved.', 'The newest saved come first.')}>
            [ MORE ]
          </button>
        </div>
      ) : null}
    </section>
  );
}

/** What your room can play of an address: a video or a channel, its saved name on it. */
function roomLink(thing: LaterThing): WatchLink | null {
  if (thing.gone) return null;
  const verdict = recognizeLink(thing.address);
  return verdict.ok && verdict.link.kind !== 'picture' ? { ...verdict.link, title: nameOf(thing) } : null;
}

const MARKS = { video: 'video', music: 'audio', podcast: 'audio', book: 'book', article: 'text', other: 'other' } as const;

/** A saved thing MEDIA has no card for (an article, a podcast, a Twitch channel, a video gone from YouTube): its name, and PLAY or OPEN. */
function PlainCard({ thing, page, onTake }: { thing: LaterThing; page: boolean; onTake: () => void }) {
  const chosen = useMediaView();
  const view = page ? layoutView(chosen) : 'grid';
  const full = view !== 'compact';
  const slot = GRID_SLOTS[view === 'grid' ? 'grid' : 'other'];
  const title = nameOf(thing);
  const link = roomLink(thing);
  const [fault, setFault] = useState<string | null>(null);
  const queue = useQueueHalf({ bar: null, room: link === null ? undefined : { link }, playId: `later:${thing.address}`, title });
  const play: Half | null =
    link === null
      ? null
      : {
          words: '▶ PLAY',
          label: `Play "${title}" in your room`,
          explain: { what: 'Plays this in your room.', why: 'The same play HISTORY has.' },
          press: () => setFault(playInMainRoom({ link }, title) === 'none' ? NO_ROOM_YET : null),
          data: 'play',
        };
  const video = youtubeOf(thing.address);
  const label = (PLATFORM_LABELS as Record<string, string | undefined>)[thing.source] ?? siteOfAddress(thing.address).toUpperCase();
  const words = [thing.maker, label, thing.seconds === null ? '' : formatMediaTime(thing.seconds)].filter((part) => part !== '').join(' · ');
  return (
    <li className={page ? `rule-pixel ${full ? 'py-2' : 'py-1'} ${view === 'grid' ? 'media-card min-w-0' : ''}` : 'min-w-0'} data-view={page ? chosen : undefined} data-watch-later-plain={thing.gone ? 'gone' : thing.source}>
      <div className={ROW_LAYOUT[view]}>
        <span className={`relative block ${thumbBox(view, 'video')} shrink-0 overflow-hidden border border-ink-plate bg-paper ${slot.thumb}`}>
          <MediaThumb src={thing.gone ? null : (thing.picture ?? (video === null ? null : `https://i.ytimg.com/vi/${video}/hqdefault.jpg`))} kind={MARKS[thing.kind]} size={view === 'compact' ? 'tiny' : view === 'list' ? 'row' : 'card'} fit="auto" />
          <TakeOutKey title={title} onPress={onTake} className="absolute left-1 top-1" />
        </span>
        <div className={view === 'grid' ? 'contents' : full ? 'min-w-0 flex-1' : 'flex min-w-0 flex-1 items-center gap-2'}>
          <p dir="auto" className={`${TITLE_CLASS[view]} font-strong text-ink wrap-anywhere ${full ? '' : 'min-w-0 flex-1'} ${slot.title}`}>
            {title}
          </p>
          {full ? (
            <p className={`truncate text-label text-ink-quiet ${slot.creator}`}>
              {thing.gone ? (
                <span className="mr-1 bg-acid px-1 font-bold text-ink-plate" data-watch-later-gone>
                  GONE
                </span>
              ) : null}
              {words}
            </p>
          ) : null}
          <div className={`flex flex-wrap items-center gap-1 ${slot.keys}`} data-row-keys>
            {play !== null ? (
              <SplitKey label={`Play or queue "${title}"`} first={play} second={queue} />
            ) : (
              <a href={thing.address} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Open "${title}" on ${label} (new tab)`} className={PLATE_LINK} {...explain(`Opens this on ${label}, in a new tab.`, 'There is no player for it here.', NOTE.leaves)}>
                [ OPEN ↗ ]
              </a>
            )}
            {fault !== null ? (
              <span role="alert" className="w-fit bg-bubble-pale px-1 text-label text-ink-bar">
                {fault}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  );
}
