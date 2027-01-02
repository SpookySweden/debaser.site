'use client';

import { UnknownMark } from './UnknownMark';
import { useContext, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { PLATE, PLATE_LINK } from '../../lib/ui/controls';
import { explain, NOTE } from '../../lib/ui/explain';
import { seriesMark } from '../../lib/watch/series';
import { authorWords } from '../../lib/web/search';
import { contentLanguage } from '../../lib/web/language';
import { burnedInSubtitles } from '../../lib/web/subtitles';
import { editionCount } from '../../lib/books/editions';
import { SAVE_OPENED } from '../../lib/web/save-opened';
import AudioSubsFlags from '../AudioSubsFlags';
import FeedbackKey from '../FeedbackKey';
import { KeptMark } from '../KeepOfflineKey';
import { mediaMarkKind } from '../MediaKindMark';
import PlayerBox, { PipKey } from '../PlayerBox';
import SeeKey from '../SeeKey';
import SplitKey from '../SplitKey';
import { SendToBarKey } from '../BarDrop';
import { TwitchSignInNote } from '../TwitchSignInNote';
import WebDownloadKey from '../WebDownloadKey';
import { WebDiscussKey } from '../WebBridgeKeys';
import WatchLaterKey, { CardTakeOutKey, OnWatchLater } from '../WatchLaterKey';
import { LetterPlaylistKey } from '../WebRowKeys';
import { cardNames } from '../../lib/web/card-words';
import { startingEmbed } from '../../lib/web/row-addresses';
import { AlsoOn, DATE_INK, embedReferrer, EMBED_SANDBOX, lengthOf, rowTitleId, HostPress, thumbBox, TITLE_CLASS, TightDot, type CardHost, type CardKind } from './card-parts';
import MediaThumb from './MediaThumb';
import { WebDetails } from './WebDetails';
import type { FeedLane } from '../../lib/web/feed-rank';
import type { useMediaRow } from './use-media-row';

export type RowModel = ReturnType<typeof useMediaRow> & { feedLane?: FeedLane; host?: CardHost; menuBelow?: boolean; /** The item's own id, where `host.place` names the card's apart. */ thingId?: string };

/** The key on the picture's top right corner: + QUEUE, or a host's second key. */
const CORNER = 'absolute right-1 top-1 cursor-pointer bg-paper px-1.5 py-0.5 text-label font-strong leading-none text-ink hover:bg-accent-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring disabled:cursor-not-allowed';

/** What a host's key that is pressed (not followed) does under a press, and while it is off. */
const CORNER_PRESS = 'active:translate-y-press active:bg-bubble active:text-ink-plate disabled:text-ink-quiet disabled:hover:bg-paper';

/** The picture box: the picture over its placeholder frame, the press-to-play cover, the + that queues it while the card is under the pointer, and the length. */
export function CardThumb({ m, kind }: { m: RowModel; kind: CardKind }) {
  // A fixed box, so a slow or missing picture never moves the row. DETAILS lives behind the card's three dots now (Luke, 2026-12-17: no `i` on the picture).
  const length = m.view === 'compact' ? null : lengthOf(m.item);
  // The uniform frame (16:9, every card alike) unless this card takes its kind's own shape (KindShapes).
  const shape: CardKind = m.kindShapes ? kind : 'video';
  const { item, view, thumb, thumbPlay, queueHalf, host } = m;
  const takeOut = useContext(OnWatchLater);
  // A square or tall picture stands whole on a dark matte in the 16:9 frame; YouTube's own pictures carry their bars, so they fill it.
  const fit = shape === 'image' ? 'contain' : view === 'grid' && item.platform !== 'youtube' ? 'auto' : 'cover';
  const queued = queueHalf !== null && queueHalf.words.startsWith('✓');
  return (
        <span data-card-thumb className={`relative block ${thumbBox(view, shape)} shrink-0 overflow-hidden border border-ink-plate bg-paper ${m.slot.thumb}`}>
          <MediaThumb src={thumb} kind={mediaMarkKind(item)} size={view === 'compact' ? 'tiny' : view === 'list' ? 'row' : 'card'} fit={fit} onFailed={m.onThumbFailed} />
          {/* ROOMBARS (Luke, 2026-11-21): a press on the picture is PLAY, into your room as PLAY goes. A pointer's way only:
              the PLAY key behind the dots is the keyboard's and a screen reader's, so this one is not a second stop for them. */}
          {host !== undefined ? (
            host.main === null ? null : <HostPress to={host.main} tabIndex={-1} aria-hidden="true" title={host.main.words} className="absolute inset-0 cursor-pointer" data-thumb-play="true" {...host.data?.press} />
          ) : thumbPlay !== null ? (
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={thumbPlay}
              title="Play"
              className="absolute inset-0 cursor-pointer"
              {...explain('Plays this, the same as the PLAY key behind the dots.', 'It plays in your room, in its platform\'s own player.')}
              data-thumb-play
            />
          ) : null}
          {/* The length, on a plate of the paper's ink so it reads over any picture; never hidden behind a hover. */}
          {length === null ? null : (
            <span className="absolute bottom-0 right-0 bg-paper px-1 text-label font-strong text-ink" data-length-badge>
              {length}
            </span>
          )}
          {/* GRID's words are one line: Twitch's sign-in mark stands on the picture instead. */}
          {item.live && item.signInToWatch === true && view === 'grid' ? (
            <span className="absolute bottom-0 left-0 whitespace-nowrap bg-paper px-1 text-label font-bold text-ink" title="Twitch asks you to sign in to Twitch before it shows this stream" data-sign-in-mark>
              18+ · SIGN IN
            </span>
          ) : null}
          {takeOut !== null ? <CardTakeOutKey item={item} className="absolute left-1 top-1" /> : null}
          {/* + QUEUE on the picture's top right while the pointer or the keyboard is on the card (Luke, 2026-12-17: "i actually do want the
              ability to queue when hovering on the video"). One press queues and says so; it never plays. Where there is no pointer to
              hover with, the dots hold it. Always there in the page, so nothing moves when it shows (`[data-queue-hover]` in globals.css). */}
          {host !== undefined ? (
            host.second === null ? null : (
              <>
                {host.first === undefined ? null : (
                  <HostPress to={host.first} aria-label={host.first.label} className={`${CORNER.replace('right-1', 'left-1')} inline-flex min-h-tap min-w-tap items-center ${CORNER_PRESS}`} data-card-corner="first" {...host.first.data}>
                    {host.first.words}
                  </HostPress>
                )}
                <HostPress to={host.second} aria-label={host.second.label} className={`${CORNER} inline-flex min-h-tap items-center${host.second.press === undefined ? '' : ` ${CORNER_PRESS}`}`} data-card-corner="true" {...host.second.data}>
                  {host.second.words}
                </HostPress>
              </>
            )
          ) : queueHalf !== null && queueHalf.press !== undefined ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                queueHalf.press?.();
              }}
              disabled={queueHalf.disabled}
              aria-label={queueHalf.label ?? `Queue "${item.title}"`}
              title="Queue"
              className={CORNER}
              data-queue-hover
              data-queue-state={queued ? 'queued' : undefined}
              {...explain(queueHalf.explain?.what ?? 'Adds this to your queue.', queueHalf.explain?.why ?? 'It plays after what is already waiting.')}
            >
              {queueHalf.words === '+ QUEUE' ? '+' : queueHalf.words}
            </button>
          ) : null}
          {/* The sound a press on the picture asked for: being found, or not to be had (2027-01-02, the site walk: both were said only behind the dots). */}
          {host !== undefined || m.barItem === null ? null : (
            <span role="status" className={`pointer-events-none absolute left-0 z-1 max-w-full ${length === null ? 'bottom-0' : 'bottom-6'}`}>
              {m.soundSaid === null ? null : (
                <span className="block bg-paper px-1 text-label font-bold text-ink" data-sound-said>
                  {m.soundSaid}
                </span>
              )}
            </span>
          )}
          {/* A host's answer, over the foot of the picture, above the length and over the dots' keys when they are open: the card keeps its height, and a press goes through it. */}
          {host?.said === undefined ? null : (
            // The box is there before its words are, so a screen reader hears them come.
            <span role={host.said?.standing ? undefined : 'status'} className={`pointer-events-none absolute left-0 z-1 max-w-full ${length === null ? 'bottom-0' : 'bottom-6'}`}>
              {host.said === null ? null : (
                <span className={`block px-1 text-label font-bold wrap-anywhere ${host.said.fault ? 'bg-bubble-pale text-ink-bar' : 'bg-paper text-ink'}`} data-card-said {...host.said.data}>
                  {host.said.words}
                </span>
              )}
            </span>
          )}
        </span>
  );
}

/** The title with its three dots, and (list and large) the description. The words line is CardWords. */
export function CardTitle({ m, snippet = false }: { m: RowModel; onCreator?: (name: string) => void; snippet?: boolean }) {
  const { item, view, full, slot } = m;
  // A document's words (an article's opening, from its description): in GRID they share the title's line, so the lines stay shared.
  const snippetInGrid = snippet && m.kindShapes && view === 'grid' && !!item.description;
  return (
    <>
          {snippetInGrid ? <div className={`${slot.title} min-w-0`}>{titleLine(m, false)}<p dir="auto" lang={langOf(item)} className="mt-1 line-clamp-3 text-label text-ink wrap-anywhere" data-card-snippet>{item.description}</p></div> : titleLine(m, true)}
          {item.description && full && view !== 'grid' ? (
            <p dir="auto" lang={langOf(item)} className={`mt-1 ${view === 'large' ? 'line-clamp-6 text-key' : 'line-clamp-2 text-label'} text-ink wrap-anywhere`}>{item.description}</p>
          ) : null}
    </>
  );
}

function titleLine(m: RowModel, onLine: boolean) {
  const { item, view, full, slot, archiveSubtitles, link, moreOpen, setMoreOpen, moreId, infoKey, host } = m;
  const own = onLine ? slot.title : '';
  const flags = <AudioSubsFlags audio={contentLanguage(item)} subs={archiveSubtitles} burnedIn={burnedInSubtitles(item.description ? `${item.title}\n${item.description}` : item.title)} className="ml-1.5" />;
  // A host's title is its main key: the picture's press is a pointer's alone, so this is the one the keyboard and a screen reader have.
  const title = host !== undefined && host.main !== null ? (
          <HostPress to={host.main} aria-label={host.main.label} title={item.title} className="block min-h-tap min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring" data-card-press="true">
            <span id={rowTitleId(item.id)} data-card-title dir="auto" lang={langOf(item)} className={`${TITLE_CLASS[view]} font-media-text font-semibold text-ink wrap-anywhere hover:text-accent-ink`}>
              {item.title}
              {flags}
            </span>
          </HostPress>
  ) : (
          <p id={rowTitleId(item.id)} data-card-title dir="auto" lang={langOf(item)} title={view === 'grid' ? item.title : undefined} tabIndex={-1} className={`${TITLE_CLASS[view]} ${full ? 'font-media-text font-semibold' : 'font-strong'} text-ink wrap-anywhere min-w-0 flex-1`}>
            {item.title}
            {flags}
            {full ? null : <KeptMark ask={{ thingId: item.id, url: link ?? null }} className="ml-1.5 text-label" />}
          </p>
  );
  if (!full) return title;
  // A host's card with nothing behind the dots has none: they would open on an empty box.
  const dots = host === undefined || host.main !== null || host.second !== null || host.menu !== null;
  // The three dots at the end of the title: everything else a card can do waits behind them (Luke, 2026-12-17).
  return (
    <div className={`flex min-w-0 items-start gap-1 ${own}${dots ? '' : ' min-h-tap'}`} data-card-titlerow>
      {title}
      {dots ? <button
        ref={infoKey}
        type="button"
        onClick={() => setMoreOpen(!moreOpen)}
        aria-expanded={moreOpen}
        aria-haspopup="true"
        aria-controls={moreOpen ? moreId : undefined}
        aria-label={`More for "${item.title}"`}
        title="More"
        className={`shrink-0 cursor-pointer px-1 text-key font-strong leading-none text-ink-quiet hover:text-accent-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring max-sm:min-h-tap max-sm:min-w-tap${host !== undefined ? ' min-h-tap min-w-tap' : ''}`}
        {...explain(host !== undefined ? 'Opens the rest of this card\'s keys.' : 'Opens this card\'s keys: queue, play, send to the bar, watch later, playlist, letter, download, discuss, feedback and details.', 'Kept behind the dots so the page stays quiet.')}
        data-card-dots
        data-more-keys={moreOpen ? 'open' : 'shut'}
      >
        ···
      </button> : null}
    </div>
  );
}

/**
 * The words line (Luke, 2026-12-17: "One line, short"): `channel · source · age`, the age as "2 yr" with the full date on hover. Where
 * the picture does not say what a thing is (an article, a paper, a book) its kind leads. No channel, no date: nothing is made up.
 */
export function CardWords({ m, onCreator, kindWord }: { m: RowModel; onCreator?: (name: string) => void; kindWord: string | null }) {
  const { item, view, slot, seriesCount, link, date, age, host } = m;
  // The creator and the source come from the one rule the dock window's card reads too (lib/web/card-words.ts).
  const { creator, from } = cardNames(item);
  const search = creator !== null && authorWords(creator) !== null ? onCreator : undefined;
  const parts: ReactNode[] = [];
  // A thing that is no MEDIA item says its place's own words: a page's find has a site and a kind, no platform, channel or date.
  if (host?.own !== undefined) {
    return (
      <p className={`flex min-w-0 items-center gap-x-1 whitespace-nowrap text-label text-ink-quiet ${slot.creator}`} data-row-facts data-card-words>
        {host.own.words.flatMap((word, index) => [index === 0 ? null : <TightDot key={`dot${index}`} />, <span key={word} title={word} className={index === 0 ? 'min-w-0 truncate' : 'shrink-0'}>{word}</span>])}
      </p>
    );
  }
  if (kindWord !== null) parts.push(<span key="kind" className="min-w-0 truncate text-ink-quiet" data-card-kind>{kindWord}</span>);
  if (creator !== null) {
    parts.push(
      search !== undefined ? (
        <button key="who" type="button" onClick={() => search(creator)} aria-label={`Search for more from ${creator}`} title={`More from ${creator}`} {...explain('Searches for more from this channel or author.', 'The search above fills in with their name.')} dir="auto" className="min-w-0 cursor-pointer truncate text-left font-media-text text-ink-quiet hover:underline max-sm:min-h-tap" data-card-creator>
          {creator}
        </button>
      ) : (
        <span key="who" dir="auto" title={creator} className="min-w-0 truncate font-media-text text-ink-quiet" data-card-creator>{creator}</span>
      ),
    );
  }
  if (from !== null) parts.push(<span key="from" title={host?.noAge ? from : undefined} className={`${host?.noAge ? 'shrink-0' : 'min-w-0'} max-w-[45%] truncate`} data-card-source>{from}</span>);
  if (item.live) {
    parts.push(<span key="when" className="shrink-0 bg-acid px-1 font-bold text-ink-plate" data-live-mark>● LIVE</span>);
    if (item.signInToWatch === true && view !== 'grid') parts.push(<span key="signin" className="shrink-0 whitespace-nowrap border border-ink-plate px-1 font-bold text-ink" data-sign-in-mark>18+ · SIGN IN</span>);
  } else if (age !== null && !host?.noAge) {
    parts.push(<time key="when" dateTime={item.publishedAt} title={date} suppressHydrationWarning className={`shrink-0 whitespace-nowrap ${DATE_INK}`}>{age}</time>);
  }
  return (
    <p className={`flex min-w-0 items-center gap-x-1 whitespace-nowrap text-label text-ink-quiet ${slot.creator}`} data-row-facts data-card-words>
      {parts.flatMap((part, index) => (index === 0 ? [part] : [<TightDot key={`dot${index}`} />, part]))}
      <UnknownMark item={item} />
      {seriesCount === null ? null : <span className="ml-1 shrink-0 bg-acid px-1 font-bold text-ink-plate" data-series-mark>{seriesMark(seriesCount)}</span>}
      <KeptMark ask={{ thingId: m.thingId ?? item.id, url: link ?? null }} className="ml-1.5 shrink-0" />
    </p>
  );
}

/** A host's one quiet line: why this is here. On the facts' line in GRID, so the cards of a row still line up. */
export function CardNote({ m }: { m: RowModel }) {
  if (m.host?.note === undefined) return null;
  // In a box of its own: a why-line straight after the words would take on the folded cards' rules (`p:has(+ [data-why])`, app/globals.css).
  if (m.host.noteIsWhy) return <div className={m.slot.facts}><p title={m.host.note} className="line-clamp-3 h-[3lh] text-label text-ink-quiet wrap-anywhere" data-why data-card-note>{m.host.note}</p></div>;
  return <p className={`text-label text-ink-quiet wrap-anywhere ${m.slot.facts}`} data-card-note>{m.host.note}</p>;
}

/** The language a title's letters are in, for the browser's choice of face. */
const langOf = (item: RowModel['item']): string | undefined => contentLanguage(item) ?? undefined;

/**
 * What the three dots open (Luke, 2026-12-17): + QUEUE, PLAY (or READ), TO BAR, WATCH LATER, playlist and letter, DOWNLOAD, DISCUSS, the feedback
 * keys, DETAILS. In GRID it lies over its own card, from the top of the picture to the foot of the words, and scrolls inside, so no
 * card grows and no neighbour is covered; in the other views it opens under the row. Esc shuts it and the focus goes back to the dots.
 */
export function CardMore({ m }: { m: RowModel }) {
  const { item, view, full, bookPage, moreOpen, setMoreOpen, moreId, slot, alsoOpen, setAlsoOpen, alsoId, reading, addresses, playlistThing, found, opened, feedWhy, barItem, roomSource, barDrag, readable, outletKey, link, playHalf, queueHalf, floats, playing, playId, setDetailsOpen, infoKey, host, menuBelow } = m;
  // Over the picture the keys scroll inside its small box; below the card they are all in view, and lie over what is under it.
  const below = menuBelow === true && view === 'grid';
  const area = useRef<HTMLDivElement>(null);
  // Below the card the keys are wider than it, so fewer rows: kept inside the SHOWCASE, whichever tile the card stands in.
  useLayoutEffect(() => {
    const box = area.current;
    const wall = box?.closest('[data-showcase]')?.getBoundingClientRect();
    if (!below || !moreOpen || !box || wall === undefined) return;
    box.style.marginLeft = '';
    box.style.maxWidth = `${Math.min(wall.width, parseFloat(getComputedStyle(box).maxWidth))}px`;
    const over = box.getBoundingClientRect().right - wall.right;
    if (over > 0) box.style.marginLeft = `${-over}px`;
  }, [below, moreOpen]);
  useEffect(() => {
    // Opened by the keyboard, the first key takes the focus; opened by a pointer it stays where it is.
    if (moreOpen && infoKey.current?.matches(':focus-visible')) area.current?.querySelector<HTMLElement>('a[href], button:not([disabled])')?.focus();
  }, [moreOpen, infoKey]);
  if (!full || !moreOpen) return null;
  const close = () => {
    setMoreOpen(false);
    infoKey.current?.focus();
  };
  return (
    <div
      ref={area}
      id={moreId}
      role="group"
      aria-label={`Keys for "${item.title}"`}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
      className={`fold-body mt-1 ${view === 'grid' && host === undefined && !below ? 'grid grid-cols-2 justify-items-start' : 'flex flex-wrap'} content-start items-start gap-1 ${below ? 'absolute left-0 top-full z-menu w-max max-w-xs frame bg-paper p-1' : slot.more}`}
      data-row-more
    >
      {host !== undefined ? (
        <>
          {[host.first ?? host.main, host.second].map((key, index) => key === null ? null : (
            // A place that answers on the picture has the keys shut first, for they lie over it.
            <HostPress key={index} to={host.said === undefined || key.press === undefined ? key : { ...key, press: () => { close(); key.press(); } }} aria-label={key.label} className={host.look}>
              {`[ ${key.words} ]`}
            </HostPress>
          ))}
          {host.menu}
        </>
      ) : (
      <>
      {queueHalf !== null ? <SplitKey label={queueHalf.label ?? `Queue "${item.title}"`} first={queueHalf} second={null} /> : null}
      {readable ? (
        <Link href={`/read/${item.id}`} onClick={opened} className={PLATE} {...explain('Opens this book in the site\'s reader.', 'Read it here, page by page, with your place and highlights kept.')}>
          [ READ ]
        </Link>
      ) : playHalf !== null ? (
        <SplitKey label={playHalf.label ?? `Play "${item.title}"`} first={playHalf} second={null} />
      ) : null}
      {outletKey !== null && link !== null ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer nofollow"
          onClick={opened}
          aria-label={`Read "${item.title}" on ${outletKey} (new tab)`}
          className={PLATE_LINK}
          {...explain(`Opens this story on ${outletKey}, where it was published.`, 'Reading rows link to the story\'s own site.', NOTE.leaves)}
          data-outlet-key
        >
          [ READ ↗ ]
        </a>
      ) : null}
      {outletKey !== null && link !== null ? <SeeKey href={link} /> : null}
      {floats && playing ? <PipKey id={playId} title={item.title} /> : null}
      {barItem !== null || roomSource !== undefined ? <SendToBarKey title={item.title} onSend={(from) => barDrag.send(from)} /> : null}
      <WatchLaterKey item={item} link={link} picture={addresses.thumb} />
      {!reading ? <LetterPlaylistKey letter={{ kind: 'web', ref: item.id, title: item.title, picture: addresses.thumb ?? undefined }} playlist={playlistThing} apart /> : null}
      {!reading ? <WebDownloadKey item={item} /> : null}
      {/* The bridges (Phase 5): the item's forum thread, a small pen (M6). */}
      {!reading && (!found || SAVE_OPENED) ? <WebDiscussKey item={item} onOpen={opened} short /> : null}
      {/* NOT FOR ME, SHOW LESS FROM THIS CHANNEL, MORE LIKE THIS (Luke 2026-11-14: "a single expandable clear button"); nothing signed out. */}
      <FeedbackKey item={{ kind: 'media', ref: item.id, title: item.title, maker: item.creator ?? '', words: [...(item.tags ?? []), ...(item.pickWords ?? [])] }} why={feedWhy?.why ?? null} inCard />
      <button type="button" onClick={() => { setMoreOpen(false); setDetailsOpen(true); }} aria-haspopup="dialog" aria-label={`Details of "${item.title}"`} className={PLATE} {...explain('Opens this result\'s details: title, creator, description, date, kind and licence.', 'With the keys to play it, go to its own site or see its licence.')} data-menu-details>
        [ DETAILS ]
      </button>
      {item.alsoOn.length > 0 ? (
        <button type="button" onClick={() => setAlsoOpen(!alsoOpen)} aria-expanded={alsoOpen} aria-controls={alsoId} className={PLATE} {...explain(alsoOpen ? 'Folds the other copies away.' : 'Folds open the other places this same work is found.', 'The same video, song or book on other platforms, each with its own link.')}>
          {`[ ALSO ON ${alsoOpen ? '▴' : '▾'} ]`}
        </button>
      ) : null}
      {item.platform === 'books' ? (
        <Link href={bookPage} aria-label={`Editions of "${item.title}": every one Open Library lists`} className={PLATE} {...explain('Goes to this book\'s page, with every edition Open Library lists.', 'Pick a translation, a year or a version to read, where a copy can be found.')}>
          [ EDITIONS ]
        </Link>
      ) : item.platform === 'audiobooks' ? (
        <Link href={`/media/book/${item.id}`} className={PLATE} {...explain('Goes to this audiobook\'s book page.', 'The book behind the recording, with its details and ways to read it.')}>
          [ BOOK PAGE ]
        </Link>
      ) : null}
      {item.alsoOn.length > 0 ? <AlsoOn item={item} id={alsoId} open={alsoOpen} /> : null}
      </>
      )}
    </div>
  );
}

/** How many tags a card shows; the rest wait in DETAILS (progressive disclosure, MEDIA redesign phase 1). */
export const TAGS_SHOWN = 3;

/** The item's own tags, few: `+N IN DETAILS` says there are more. Only what the platform gave: none made up. */
export function TagsLine({ item }: { item: RowModel['item'] }) {
  const tags = (item.tags ?? []).filter((tag) => tag.trim() !== '');
  if (tags.length === 0) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-label text-ink-quiet" data-row-tags>
      {tags.slice(0, TAGS_SHOWN).map((tag) => (
        <span key={tag} className="whitespace-nowrap">{tag}</span>
      ))}
      {tags.length > TAGS_SHOWN ? <span className="whitespace-nowrap">{`+${tags.length - TAGS_SHOWN} IN DETAILS`}</span> : null}
    </p>
  );
}

/** The player slots: the floating player's box, Twitch's note, a reader's own frame. */
export function CardPlayers({ m }: { m: RowModel }) {
  const { item, floats, playing, embed, playId, link, source, slot } = m;
  return (
    <>
      <div className={slot.player === '' ? 'contents' : slot.player}>
      {playing && embed && floats ? (
        <PlayerBox id={playId} title={item.title} className={`mt-2 w-full border border-ink-plate bg-paper ${item.kind === 'video' ? 'aspect-video' : 'h-[44px]'}`} />
      ) : null}
      {/* Why Twitch's player asks to log in, and the two ways on (Luke, 2026-11-18: "Mark, explain, list playable first").
          Signed in to Twitch in this browser, its player shows the stream here too, where the browser lets it. */}
      {playing && item.signInToWatch === true ? <TwitchSignInNote channelPage={link} place="row" linkClass={PLATE_LINK} /> : null}
      {playing && embed && !floats ? (
        <iframe
          src={startingEmbed(embed, item.platform, contentLanguage(item))}
          title={`${source} player: ${item.title}`}
          loading="lazy"
          referrerPolicy={embedReferrer(item.platform)}
          sandbox={EMBED_SANDBOX}
          allow="autoplay"
          className={`mt-2 block w-full border border-ink-plate bg-paper ${item.kind === 'text' ? 'h-[360px]' : 'h-[44px]'}`}
        />
      ) : null}
      </div>
    </>
  );
}

/** The DETAILS window, while it is open. */
export function CardDetails({ m }: { m: RowModel }) {
  const { item, kind, date, from, link, reading, outletKey, source, licence, feedWhy, readable, opened, playHalf, queueHalf, closeDetails, detailsOpen } = m;
  if (!detailsOpen) return null;
  return (
        <WebDetails
          item={item}
          kind={kind}
          date={date}
          from={from}
          link={link}
          goName={reading ? (outletKey ?? source) : source}
          licence={licence}
          why={feedWhy}
          keys={
            readable ? (
              <Link href={`/read/${item.id}`} onClick={opened} className={PLATE} {...explain('Opens this book in the site\'s reader.', 'Read it here, page by page, with your place and highlights kept.')}>
                [ READ ]
              </Link>
            ) : playHalf !== null ? (
              // PLAY closes the window, so the player it starts is in view.
              <SplitKey label={`Play or queue "${item.title}"`} first={{ ...playHalf, press: () => { playHalf.press?.(); closeDetails(); } }} second={queueHalf} />
            ) : queueHalf !== null ? (
              <SplitKey label={`Queue "${item.title}"`} first={queueHalf} second={null} />
            ) : null
          }
          onClose={closeDetails}
        />
  );
}
