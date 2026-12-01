'use client';

import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { formatWebSearch, parseWebSearch, sortOf, SOURCE_OPTIONS, type SourceValue, type TypeValue } from '../../../lib/web/web-filters';
import { PLATFORM_LABELS } from '../../../lib/web/types';
import { orderLabel, type SortChoice } from '../../../lib/web/web-sort';
import { searchWordsShown } from '../../../lib/phone/media/feed';
import { useMediaFeed } from '../../../lib/phone/media/use-media-feed';
import { explain } from '../../../lib/ui/explain';
import PhoneSheet, { usePhoneSheet } from '../PhoneSheet';
import PhoneMediaCard, { type CardDetails } from './PhoneMediaCard';
import { ItemSheetBody, SortSheetBody, SourceSheetBody } from './PhoneMediaSheets';

/** WebStream.tsx `LINK_WORDS`. */
const LINK_WORDS = {
  found: 'FROM THE LINK',
  unknown: "MEDIA CAN'T PLAY LINKS FROM THERE.",
  'not-found': 'NOTHING TO PLAY AT THAT LINK.',
  'no-answer': "THAT SITE DIDN'T ANSWER. TRY AGAIN.",
} as const;

/** The chips under the box: the desktop's quick picks, each writing WHERE FROM and WHAT KIND into the box together. */
const KIND_CHIPS: readonly { label: string; type: TypeValue; explain: string }[] = [
  { label: 'ALL', type: 'all', explain: 'Shows every kind: videos, sound, pictures and reading.' },
  { label: 'VIDEOS', type: 'video', explain: 'Shows only videos, from every source.' },
  { label: 'MUSIC', type: 'audio', explain: 'Shows only sound: music, podcasts, audiobooks and recordings.' },
  { label: 'READING', type: 'text', explain: 'Shows only reading: books, papers, articles and posts.' },
];

type Sheet = { kind: 'item'; details: CardDetails } | { kind: 'source' } | { kind: 'sort' } | null;

/**
 * MEDIA on the phone (SPEC-android-app.md, step 4): the search box pinned at the top, a row of chips, and the feed as one
 * column of cards. The list scrolls in its own pane between the top line and the foot, so the one video layer is cut off
 * at the pane's edges and never shows over the bars.
 *
 * The box speaks the desktop's language (`in:youtube type:video sort:newest`), and the address carries the same words
 * as the desktop's (`/m/media?q=&in=&type=`), so a search link works on either.
 */
export default function PhoneMedia() {
  const params = useSearchParams();
  const feed = useMediaFeed(params);
  const [sheet, setSheet] = useState<Sheet>(null);
  const closeSheet = usePhoneSheet(sheet !== null, () => setSheet(null));
  const box = parseWebSearch(feed.draft);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
    feed.restart(feed.draft);
  };

  /** A kind chip: WHAT KIND, and back to every source, as the desktop's quick picks do. */
  const pickKind = (type: TypeValue) => {
    const search = parseWebSearch(feed.draft);
    delete search.live;
    feed.applyBox(formatWebSearch({ ...search, source: 'all', type }));
  };
  const kindOn = (type: TypeValue) => box.source === 'all' && box.type === type && box.live !== true;
  const sourceLabel = box.source === 'all' ? 'SOURCE' : (SOURCE_OPTIONS.find((option) => option.value === box.source)?.label ?? 'SOURCE');
  const order = sortOf(box);

  const searching = feed.shown.kind === 'search';
  const emptyLine = (() => {
    if (!feed.empty || feed.failed) return null;
    if (feed.nextSeed !== null || (feed.browsing && feed.busy)) return 'READING MEDIA...';
    if (feed.browsing) return 'NOTHING TO SHOW HERE YET. TYPE WORDS TO SEARCH.';
    if (feed.shown.kind === 'link') return feed.busy ? 'READING THE LINK...' : LINK_WORDS[feed.linkOutcome ?? 'no-answer'];
    if (feed.busy) return feed.shown.kind === 'stream' ? 'READING MEDIA...' : null;
    if (feed.shown.kind === 'stream') return null;
    return `NOTHING MATCHES ${searchWordsShown(feed.shown.query, feed.shown.filters)}.`;
  })();

  // A media server's title or a KINO title (WebMediaRow.tsx's isMediaRow / isKinoRow: an item with `media`) keeps its
  // own card on the desktop until step 4b draws it here; every other row is a card.
  const cards = feed.rows.filter(({ item }) => item.media === undefined);
  // Never silently: what was left out is said, with the desktop page one press away (the same words, kept on the
  // desktop by `layout=desktop`, which the proxy honours and desktop pages ignore).
  const leftOut = feed.rows.length - cards.length;
  const desktopWords = new URLSearchParams(params.toString());
  desktopWords.set('layout', 'desktop');
  const desktopHref = `/media?${desktopWords.toString()}`;

  return (
    <div className="phone-media" data-phone-media>
      <div className="phone-media-head">
        <form role="search" aria-label="Search media" onSubmit={submit} className="phone-media-search">
          <input
            id="phone-media-search"
            type="search"
            enterKeyHint="search"
            className="phone-field phone-media-field"
            value={feed.draft}
            onChange={(event) => feed.setDraft(event.target.value)}
            placeholder="Search media, or paste a link"
            aria-label="Search media"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            data-explain="Type words to search every source at once. Filter words work too: in:youtube, type:video, sort:newest."
          />
          <button type="submit" className="phone-key phone-media-go" data-explain="Searches for what is in the box.">
            GO
          </button>
        </form>
        <div className="phone-media-chips" role="group" aria-label="Filters">
          {KIND_CHIPS.map((chip) => (
            <button key={chip.label} type="button" className="phone-key phone-chip" aria-pressed={kindOn(chip.type)} onClick={() => pickKind(chip.type)} {...explain(chip.explain)}>
              {chip.label}
            </button>
          ))}
          <button type="button" className="phone-key phone-chip" aria-pressed={box.live === true} onClick={() => feed.pickFilter('is', box.live === true ? 'all' : 'live')} data-explain="Shows only what is live right now, on Twitch and YouTube. It writes is:live into the box.">
            LIVE NOW
          </button>
          <button type="button" className="phone-key phone-chip" aria-pressed={box.source !== 'all'} aria-haspopup="dialog" onClick={() => setSheet({ kind: 'source' })} data-explain="Chooses which source to search: one platform or site, or all of them.">
            {`${sourceLabel} ▾`}
          </button>
          <button type="button" className="phone-key phone-chip" aria-pressed={order.sort !== 'best'} aria-haspopup="dialog" onClick={() => setSheet({ kind: 'sort' })} data-explain="Chooses the order of a search's results.">
            {`${order.sort === 'best' ? 'SORT' : orderLabel(order)} ▾`}
          </button>
        </div>
      </div>

      <div className="phone-media-list" data-phone-media-list>
        {emptyLine !== null ? (
          <p role="status" className="phone-media-line">
            {emptyLine}
          </p>
        ) : null}
        {!feed.empty && feed.shown.kind !== 'stream' && !feed.browsing ? (
          <p className="phone-media-line">{feed.shown.kind === 'link' ? LINK_WORDS.found : `RESULTS FOR ${searchWordsShown(feed.shown.query, feed.shown.filters)}`}</p>
        ) : null}
        {searching ? (
          <p role="status" className="phone-media-line phone-media-quiet">
            {feed.busy ? `ASKING: ${feed.asking.map((source) => (source === 'stream' ? 'THE STREAM' : PLATFORM_LABELS[source])).join(', ')}...` : 'EVERY SOURCE HAS ANSWERED.'}
          </p>
        ) : null}
        {feed.problems.length > 0 || feed.unsorted.length > 0 ? (
          <ul aria-label="Sources that did not answer" className="phone-media-problems">
            {feed.unsorted.map((source) => (
              <li key={`unsorted-${source}`}>{`${source === 'stream' ? 'SAVED' : PLATFORM_LABELS[source]}: NO POPULARITY ORDER`}</li>
            ))}
            {feed.problems.map((line, index) => (
              <li key={`${line.platform}-${index}`}>{`${line.label}: ${line.problem}`}</li>
            ))}
          </ul>
        ) : null}
        <p role="status" className="sr-only">
          {feed.announcement}
        </p>
        {feed.list.held.length > 0 ? (
          <button type="button" className="phone-key phone-media-held" onClick={feed.showMore} data-explain="Shows the results that arrived while you were reading. New ones wait here so the list does not jump under your thumb.">
            {`${feed.list.held.length} MORE RESULTS`}
          </button>
        ) : null}
        {feed.browsing && cards.length > 0 ? <p className="phone-media-line phone-media-quiet">PICKED FOR YOU</p> : null}
        {cards.length > 0 ? (
          <ul className="phone-media-cards" aria-label={feed.browsing ? 'Picked for you' : 'Results'}>
            {cards.map(({ item, lane, why }) => (
              <PhoneMediaCard
                key={item.id}
                item={item}
                why={why}
                lane={lane}
                extraHosts={feed.extraHosts}
                found={feed.liveIds.has(item.id)}
                onCreator={feed.searchCreator}
                onMore={(details) => setSheet({ kind: 'item', details })}
              />
            ))}
          </ul>
        ) : null}
        {leftOut > 0 ? (
          <p className="phone-media-line" data-left-out={leftOut}>
            {`${leftOut} ${leftOut === 1 ? 'TITLE' : 'TITLES'} FROM KINO OR A MEDIA SERVER ${leftOut === 1 ? 'IS' : 'ARE'} ON THE DESKTOP PAGE FOR NOW. `}
            <a href={desktopHref} className="phone-way-out-link" data-explain="Opens the desktop MEDIA page with this same search, where these titles and their WATCH choices are.">
              OPEN THE DESKTOP MEDIA
            </a>
          </p>
        ) : null}
        {feed.failed ? (
          <p role="alert" className="phone-media-line">
            {feed.refusal ?? (feed.shown.kind === 'stream' ? 'COULD NOT READ THE STREAM. TRY AGAIN.' : 'COULD NOT SEARCH. TRY AGAIN.')}
          </p>
        ) : null}
        {feed.moreKey !== null ? (
          <button type="button" className="phone-key phone-key-main phone-media-load" onClick={feed.more} disabled={feed.busy && feed.moreKey === 'list'} data-explain={feed.moreKey === 'retry' ? 'Asks the platforms again.' : 'Shows the next results below these.'}>
            {feed.busy && feed.moreKey === 'list' ? 'LOADING...' : feed.moreKey === 'retry' ? 'TRY AGAIN' : 'LOAD MORE'}
          </button>
        ) : null}
      </div>

      {sheet !== null ? (
        <PhoneSheet label={sheet.kind === 'item' ? `More about ${sheet.details.item.title}` : sheet.kind === 'source' ? 'Where from' : 'Order'} onClose={() => closeSheet()}>
          {sheet.kind === 'item' ? (
            <ItemSheetBody
              details={sheet.details}
              onCreator={(name) => closeSheet(() => feed.searchCreator(name))}
            />
          ) : sheet.kind === 'source' ? (
            <SourceSheetBody search={box} onPick={(value: SourceValue) => closeSheet(() => feed.pickFilter('in', value))} />
          ) : (
            <SortSheetBody search={box} onPick={(choice: SortChoice) => closeSheet(() => feed.pickSort(choice))} />
          )}
        </PhoneSheet>
      ) : null}
    </div>
  );
}

