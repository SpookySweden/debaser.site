'use client';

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
import { LetterPlaylistKey, MoreArrow, ThumbInfo } from '../WebRowKeys';
import { startingEmbed } from '../../lib/web/row-addresses';
import { AlsoOn, CREATOR_ONE_LINE, DATE_INK, embedReferrer, EMBED_SANDBOX, GRID_SLOTS, lengthOf, rowTitleId, thumbBox, TITLE_CLASS, TightDot, type CardKind } from './card-parts';
import MediaThumb from './MediaThumb';
import { WebDetails } from './WebDetails';
import type { FeedLane } from '../../lib/web/feed-rank';
import type { useMediaRow } from './use-media-row';

export type RowModel = ReturnType<typeof useMediaRow> & { feedLane?: FeedLane };

/** The picture box: the picture over its placeholder frame, the press-to-play cover and the `i` for DETAILS. */
export function CardThumb({ m, kind }: { m: RowModel; kind: CardKind }) {
  // A fixed box, so a slow or missing picture never moves the row. DETAILS (`i`) sits in its top right corner, where OPEN's ↗ was (M8; MEDIADETAILS).
  const length = m.view === 'compact' ? null : lengthOf(m.item);
  // The uniform frame (16:9, every card alike) unless this card takes its kind's own shape (KindShapes).
  const shape: CardKind = m.kindShapes ? kind : 'video';
  const { item, view, thumb, thumbPlay, infoKey, detailsOpen, setDetailsOpen, slot } = m;
  return (
        <span data-card-thumb className={`relative block ${thumbBox(view, shape)} shrink-0 overflow-hidden border border-ink-plate bg-paper ${slot.thumb}`}>
          <MediaThumb src={thumb} kind={mediaMarkKind(item)} size={view === 'compact' ? 'tiny' : view === 'list' ? 'row' : 'card'} fit={shape === 'image' ? 'contain' : 'cover'} />
          {/* ROOMBARS (Luke, 2026-11-21: "Allowing clicking on the thumbnail in media tab to auto open the video in the room"): a
              press on the picture is PLAY, into your room as PLAY goes. Under the `i`, which keeps its own press. A pointer's way
              only: the PLAY key beside it is the keyboard's and a screen reader's, so this one is not a second stop for them. */}
          {thumbPlay !== null ? (
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={thumbPlay}
              title="Play"
              className="absolute inset-0 cursor-pointer"
              {...explain('Plays this, the same as the PLAY key beside it.', 'It plays in your room, in its platform\'s own player.')}
              data-thumb-play
            />
          ) : null}
          {/* The length, on a plate of the paper's ink so it reads over any picture; never hidden behind a hover. */}
          {length === null ? null : (
            <span className="absolute bottom-0 right-0 bg-paper px-1 text-label font-strong text-ink" data-length-badge>
              {length}
            </span>
          )}
          {/* GRID's facts are one line: Twitch's sign-in mark stands on the picture instead. */}
          {item.live && item.signInToWatch === true && view === 'grid' ? (
            <span className="absolute bottom-0 left-0 whitespace-nowrap bg-paper px-1 text-label font-bold text-ink" title="Twitch asks you to sign in to Twitch before it shows this stream" data-sign-in-mark>
              18+ · SIGN IN
            </span>
          ) : null}
          <ThumbInfo ref={infoKey} label={`Details of "${item.title}"`} open={detailsOpen} onPress={() => setDetailsOpen(true)} />
        </span>
  );
}

/** The title, the creator's key and the description. */
export function CardTitle({ m, onCreator, snippet = false }: { m: RowModel; onCreator: (name: string) => void; snippet?: boolean }) {
  const { item, view, full, slot } = m;
  // A document's words (an article's opening, from its description): in GRID they share the title's line, so the lines stay shared.
  const snippetInGrid = snippet && m.kindShapes && view === 'grid' && !m.rich && !!item.description;
  return (
    <>
          {snippetInGrid ? <div className={`${slot.title} min-w-0`}>{titleLine(m, false)}<p dir="auto" lang={langOf(item)} className="mt-1 line-clamp-3 text-label text-ink wrap-anywhere" data-card-snippet>{item.description}</p></div> : titleLine(m, true)}
          {creatorLine(m, onCreator)}
          {item.description && full && view !== 'grid' ? (
            <p dir="auto" lang={langOf(item)} className={`mt-1 ${view === 'large' ? 'line-clamp-6 text-key' : 'line-clamp-2 text-label'} text-ink wrap-anywhere`}>{item.description}</p>
          ) : null}
    </>
  );
}

function titleLine(m: RowModel, onLine: boolean) {
  const { item, view, full, slot, archiveSubtitles, link } = m;
  const own = onLine ? slot.title : '';
  return (
          <p id={rowTitleId(item.id)} data-card-title dir="auto" lang={langOf(item)} title={view === 'grid' ? item.title : undefined} tabIndex={-1} className={`${TITLE_CLASS[view]} font-strong text-ink wrap-anywhere ${full ? '' : 'min-w-0 flex-1'} ${own}`}>
            {item.title}
            <AudioSubsFlags audio={contentLanguage(item)} subs={archiveSubtitles} burnedIn={burnedInSubtitles(item.description ? `${item.title}
${item.description}` : item.title)} className="ml-1.5" />
            {full ? null : <KeptMark ask={{ thingId: item.id, url: link ?? null }} className="ml-1.5 text-label" />}
          </p>
  );
}

function creatorLine(m: RowModel, onCreator: (name: string) => void) {
  const { item, view, full, slot } = m;
  return (
    <>
          {!full ? null : item.creator && authorWords(item.creator) !== null ? (
            <p className={slot.creator} data-card-creator>
              <button
                type="button"
                onClick={() => onCreator(item.creator ?? '')}
                aria-label={`Search for more from ${item.creator}`}
                title={view === 'grid' ? `More from ${item.creator}` : 'More from this creator'}
                {...explain(`Searches for more from ${item.creator}.`, 'Adds the creator to the search box, so the list shows only their things. A × key under CREATOR takes it out again.')}
                dir="auto"
                className={`cursor-pointer text-left text-label text-ink-quiet wrap-anywhere hover:underline max-sm:min-h-tap ${view === 'grid' ? CREATOR_ONE_LINE : ''}`}
              >
                {item.creator}
              </button>
            </p>
          ) : item.creator ? (
            <p className={`text-label text-ink-quiet wrap-anywhere ${view === 'grid' ? CREATOR_ONE_LINE : ''} ${slot.creator}`} title={view === 'grid' ? item.creator : undefined} dir="auto" data-card-creator>
              {item.creator}
            </p>
          ) : view === 'grid' ? (
            // No maker: where it is from, quieter, so the line keeps its height (MEDIA-DESIGN, "no creator").
            <p className={`text-label ${DATE_INK} ${CREATOR_ONE_LINE} ${slot.creator}`} data-card-creator>
              {m.source}
            </p>
          ) : null}
    </>
  );
}

/** The language a title's letters are in, for the browser's choice of face. */
const langOf = (item: RowModel['item']): string | undefined => contentLanguage(item) ?? undefined;

/** RICH and MAXIMAL: two lines of the description and one of tags, kept whether or not there are any, so every card is as tall. */
export function CardRich({ description, tags, className = GRID_SLOTS.grid.rich }: { description?: string | null; tags?: readonly string[]; className?: string }) {
  const words = description?.trim() ?? '';
  const shown = (tags ?? []).filter((tag) => tag.trim() !== '');
  return (
    <div className={`min-w-0 ${className}`} data-card-rich>
      <p dir="auto" className={`media-card-description line-clamp-2 text-label wrap-anywhere ${words === '' ? DATE_INK : 'text-ink'}`}>{words === '' ? 'NO DESCRIPTION' : words}</p>
      <p dir="auto" className="truncate text-label text-ink-quiet" data-card-tags>{shown.length === 0 ? '\u00A0' : shown.join(' · ')}</p>
    </div>
  );
}

/** KIND · DATE (or LIVE) and the KEPT mark: one line. */
export function CardFacts({ m, extras = [] }: { m: RowModel; extras?: readonly string[] }) {
  const { item, view, full, kind, seriesCount, slot, link, date } = m;
  if (!full) return null;
  return (
              <p className={`flex items-center text-label text-ink-quiet ${view === 'grid' ? `w-full min-w-0 gap-x-1 flex-nowrap` : 'flex-wrap gap-x-1.5'} ${slot.facts}`} data-row-facts>
                <span className="shrink-0">{kind}</span>
                {seriesCount === null ? null : (
                  <span className={`bg-acid px-1 font-bold text-ink-plate ${view === 'grid' ? 'ml-1' : ''}`} data-series-mark>
                    {seriesMark(seriesCount)}
                  </span>
                )}
                {extras.map((word) => (
                  <span key={word} className={`inline-flex items-center whitespace-nowrap ${view === 'grid' ? 'min-w-0 gap-x-1' : 'gap-x-1.5'}`} data-row-extra>
                    {view === 'grid' ? <TightDot /> : <span aria-hidden="true">·</span>}
                    {/* One fixed line in a GRID card: the source is cut with "…" in a narrow card (the whole of it is in DETAILS). */}
                    <span className={view === 'grid' ? 'min-w-0 truncate' : ''}>{word}</span>
                  </span>
                ))}
                {view === 'grid' ? <TightDot /> : <span aria-hidden="true">·</span>}
                {item.live ? (
                  <>
                    {/* On now (SPEC-live-streams.md): where a date goes, the same LIVE mark the room lists use. */}
                    <span className="bg-acid px-1 font-bold text-ink-plate" data-live-mark>
                      ● LIVE
                    </span>
                    {/* Twitch shows this one only after a sign-in (labelled for certain audiences; Luke, 2026-11-18). */}
                    {item.signInToWatch === true && view !== 'grid' ? (
                      <span className="ml-1 whitespace-nowrap border border-ink-plate px-1 font-bold text-ink" title="Twitch asks you to sign in to Twitch before it shows this stream" data-sign-in-mark>
                        18+ · SIGN IN
                      </span>
                    ) : null}
                  </>
                ) : (
                  // MEDIADETAILS (Luke, 2026-11-20: "make the date text a little smaller too"): already the 13px floor, so it
                  // reads quieter instead: the caption ink, faded (`DATE_INK`), still 4.5:1 or better in every theme.
                  <time dateTime={item.publishedAt} className={DATE_INK}>
                    {date}
                  </time>
                )}
                {/* KEPT on the line that is always whole (the title is cut on a card): SPEC-listen-offline.md push 2. */}
                <KeptMark ask={{ thingId: item.id, url: link ?? null }} className="ml-1.5" />
              </p>
  );
}

/** The keys of the row: READ, the outlet, PLAY / QUEUE, PIP and the arrow. */
export function CardKeys({ m }: { m: RowModel }) {
  const { item, view, full, readable, outletKey, link, opened, playHalf, queueHalf, keyHoldsArrow, floats, playing, playId, moreOpen, setMoreOpen, moreId, arrowInKey, slot, barItem, roomSource, barDrag } = m;
  return (
            <div className={`flex flex-wrap items-center gap-1 ${view === 'list' || view === 'large' ? 'ml-auto' : ''} ${slot.keys}`} data-row-keys>
              {/* A book (SPEC-books.md, SPEC-reader.md) opens in the site's reader at /read (Luke, 2026-11-11), for a
                  Gutenberg book and for an Internet Archive one (its EPUB in the reader, or the Archive's own viewer there). */}
              {readable ? (
                <Link href={`/read/${item.id}`} onClick={opened} className={PLATE} {...explain('Opens this book in the site\'s reader.', 'Read it here, page by page, with your place and highlights kept.')}>
                  [ READ ]
                </Link>
              ) : null}
              {/* A reading row's way out, to the outlet in a new tab. Its name waits behind the arrow with the other sources
                  (MEDIACARD): `[ QUANTA MAGAZINE ↗ ]` broke inside its brackets on a card about 160px wide. */}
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
              {/* Audio the bar can play goes there (web-audio.ts); the platform's player is the fallback. In GRID the arrow
                  is the key's last part instead (`[ ▶ PLAY│+ QUEUE│▾ ]`, below), so it fits the card's one line. */}
              {keyHoldsArrow !== null ? null : playHalf !== null ? (
                <SplitKey label={`Play or queue "${item.title}"`} first={playHalf} second={queueHalf} />
              ) : queueHalf !== null && !readable ? (
                <SplitKey label={`Queue "${item.title}"`} first={queueHalf} second={null} />
              ) : null}
              {floats && playing ? <PipKey id={playId} title={item.title} /> : null}
              {/* GRID's keys are one line as wide as the narrowest card: TO BAR waits behind the arrow there (B and dragging work as ever). */}
              {full && view !== 'grid' && (barItem !== null || roomSource !== undefined) ? <SendToBarKey title={item.title} onSend={(from) => barDrag.send(from)} /> : null}
              {/* The rest behind one arrow on the same line (Luke, 2026-11-16: "only play and queue, with an arrow on the same
                  row beside them that reveals the rest of the options"). COMPACT keeps to the main keys, as it always has. */}
              {full ? <MoreArrow title={item.title} open={moreOpen} onToggle={() => setMoreOpen(!moreOpen)} controls={moreId} inKey={arrowInKey} /> : null}
            </div>
  );
}

/** What the arrow opens: where it is from, licence, editions and the rest of the keys. */
export function CardMore({ m }: { m: RowModel }) {
  const { item, view, full, bookPage, moreOpen, moreId, slot, from, licence, alsoOpen, setAlsoOpen, alsoId, reading, addresses, playlistThing, found, opened, feedWhy, barItem, roomSource, barDrag } = m;
  return (
    <>
          {full && moreOpen ? (
            <div id={moreId} className={`fold-body mt-1 flex flex-col items-start gap-1 ${slot.more}`} data-row-more>
              <p className="flex flex-wrap items-center gap-x-3 text-label text-ink-quiet" data-row-source>
                {from.map((name) => (
                  <span key={name} className="whitespace-nowrap">
                    {name}
                  </span>
                ))}
                {item.platform === 'books' && item.book && item.book.editions > 0 ? <span className="whitespace-nowrap">{editionCount(item.book.editions)}</span> : null}
                {licence ? (
                  <a href={licence} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Licence for "${item.title}" (new tab)`} className="hit whitespace-nowrap underline hover:text-ink" data-licence-key>
                    LICENCE ↗
                  </a>
                ) : null}
              </p>
              <TagsLine item={item} />
              {/* `-ml-1`: a key's own side padding, given back, so its bracket stands under the first letter of the words above. */}
              <div className={`-ml-1 whitespace-nowrap ${view === 'grid' ? 'flex flex-col items-start gap-1' : 'flex flex-wrap items-center gap-1'}`} data-row-more-keys>
                {view === 'grid' && (barItem !== null || roomSource !== undefined) ? <SendToBarKey title={item.title} onSend={(from) => barDrag.send(from)} /> : null}
                {/* M7: several copies of the work fold open from here. */}
                {item.alsoOn.length > 0 ? (
                  <button type="button" onClick={() => setAlsoOpen(!alsoOpen)} aria-expanded={alsoOpen} aria-controls={alsoId} className={PLATE} {...explain(alsoOpen ? 'Folds the other copies away.' : 'Folds open the other places this same work is found.', 'The same video, song or book on other platforms, each with its own link.')}>
                    {`[ ALSO ON ${alsoOpen ? '▴' : '▾'} ]`}
                  </button>
                ) : null}
                {/* M9: `[ + LETTER│PLAYLIST ]`; in a GRID card the two apart, as the joined key is wider than the card. */}
                {!reading ? <LetterPlaylistKey letter={{ kind: 'web', ref: item.id, title: item.title, picture: addresses.thumb ?? undefined }} playlist={playlistThing} apart={view === 'grid'} /> : null}
                {!reading ? <WebDownloadKey item={item} /> : null}
                <span className="flex items-center gap-1 empty:hidden">
                  {/* The bridges (Phase 5): the item's forum thread, now a small pen (M6). */}
                  {!reading && (!found || SAVE_OPENED) ? <WebDiscussKey item={item} onOpen={opened} short /> : null}
                  {/* NOT FOR ME, SHOW LESS FROM THIS CHANNEL, MORE LIKE THIS (the YOUR YOUTUBE session's key, Luke 2026-11-14:
                      "a single expandable clear button"); it draws nothing signed out. */}
                  <FeedbackKey item={{ kind: 'media', ref: item.id, title: item.title, maker: item.creator ?? '', words: [...(item.tags ?? []), ...(item.pickWords ?? [])] }} why={feedWhy?.why ?? null} inCard />
                </span>
                {item.platform === 'books' ? (
                  <Link href={bookPage} aria-label={`Editions of "${item.title}": every one Open Library lists`} className={PLATE} {...explain('Goes to this book\'s page, with every edition Open Library lists.', 'Pick a translation, a year or a version to read, where a copy can be found.')}>
                    [ EDITIONS ]
                  </Link>
                ) : item.platform === 'audiobooks' ? (
                  <Link href={`/media/book/${item.id}`} className={PLATE} {...explain('Goes to this audiobook\'s book page.', 'The book behind the recording, with its details and ways to read it.')}>
                    [ BOOK PAGE ]
                  </Link>
                ) : null}
              </div>
              {item.alsoOn.length > 0 ? <AlsoOn item={item} id={alsoId} open={alsoOpen} /> : null}
            </div>
          ) : null}
    </>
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
