'use client';

/*
 * MOVIES and SHOWS (films.ts): each source under its own heading with its own rows, asked on its own, so one that has
 * nothing or does not answer says so in one line and the others stand. TMDB and friends' servers are posters that open
 * to the title's full row (its WATCH list, seasons and servers); the Archive's and YouTube's are MEDIA's own cards.
 * The page draws it in the list's place; the dock's MEDIA window in the grid's.
 */
import { useState, type ReactNode } from 'react';
import { KEY_FOCUS, PLATE, PLATE_MAIN } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { FILM_SOURCES, type FilmSourceId } from '../lib/web/films';
import { seasonsLine } from '../lib/web/kino';
import type { FilmPart } from '../lib/web/media-parts';
import { rowAddresses } from '../lib/web/row-addresses';
import type { WebItem } from '../lib/web/types';
import { useFilms } from '../lib/web/use-films';
import MediaThumb from './media-card/MediaThumb';

type FilmSectionsProps = {
  part: FilmPart;
  /** The words searched within the part; '' for none. */
  words: string;
  /** The list the cards stand in (the page's VIEW). */
  cardListClass: string;
  /** The posters' columns: the page's width or the window's. */
  tileGridClass?: string;
  /** `index`: its place under its own heading. */
  renderCard: (item: WebItem, index: number) => ReactNode;
  /** The title's full row, drawn under the posters once one is pressed (the page). */
  renderTitle?: (item: WebItem) => ReactNode;
  /** Or: what a press on a poster does (the window's TITLE view). */
  onTitle?: (item: WebItem) => void;
};

const PAGE_TILES = 'grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8';

export default function FilmSections(props: FilmSectionsProps) {
  const { part, words } = props;
  const what = part === 'movies' ? 'WHOLE FILMS' : 'WHOLE SHOWS AND EPISODES';
  return (
    <div className="flex flex-col gap-4" data-film-part={part} data-film-words={words}>
      <p className="text-label font-bold text-ink-quiet wrap-anywhere">
        {words === '' ? `${what} FROM EACH SOURCE. TYPE A TITLE AND PRESS SEARCH.` : `${what} MATCHING "${words.toUpperCase()}", FROM EACH SOURCE.`}
      </p>
      {FILM_SOURCES.map((source) => (
        <FilmSection key={`${part}:${source.id}`} {...props} source={source.id} label={source.label} heading={source.heading} draws={source.draws} />
      ))}
    </div>
  );
}

function FilmSection({
  part,
  words,
  source,
  label,
  heading,
  draws,
  cardListClass,
  tileGridClass = PAGE_TILES,
  renderCard,
  renderTitle,
  onTitle,
}: FilmSectionsProps & { source: FilmSourceId; label: string; heading: string; draws: 'tile' | 'card' }) {
  const list = useFilms(source, part, words, draws);
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = list.items.slice(0, list.drawn);
  const opened = renderTitle === undefined ? undefined : rows.find((item) => item.id === openId);
  const headingId = `film-source-${source}`;
  const searchOnly = list.searchOnly.length > 0 ? `${list.searchOnly.join(' AND ')} CAN ONLY BE SEARCHED, NOT LISTED: TYPE A TITLE AND PRESS SEARCH.` : null;
  const nothing = words === '' ? `NOTHING ON ${label} TO LIST.` : `NOTHING ON ${label} FOR "${words.toUpperCase()}".`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1" data-film-source={source} data-film-loading={list.loading ? '' : undefined}>
      <h2 id={headingId} className="rule-pixel py-1 text-heading font-bold text-ink">
        {heading}
      </h2>
      {list.problem !== null ? (
        <p className="flex flex-wrap items-center gap-2 text-label font-bold text-ink" data-film-problem>
          <span role="status">{`${label}: ${list.problem}`}</span>
          {list.problem === 'NO ANSWER' || list.problem === 'COULD NOT READ' ? (
            <button type="button" onClick={list.retry} className={PLATE} aria-label={`Retry ${label}`} {...explain(`Asks ${label} for this list once more.`, 'The other sources keep their rows.')}>
              [ RETRY ]
            </button>
          ) : null}
        </p>
      ) : null}
      {list.silent.length > 0 ? (
        <p className="flex flex-wrap items-center gap-2 text-label font-bold text-ink" data-film-silent>
          <span role="status">{`${list.silent.join(' AND ')} DID NOT ANSWER${rows.length > 0 ? ' ABOUT EVERY TITLE' : ''}.`}</span>
          <button type="button" onClick={list.retry} className={PLATE} aria-label={`Retry ${label}`} {...explain(`Asks ${label} for this list once more.`, 'A server that was busy or switching on may answer the second time.')}>
            [ RETRY ]
          </button>
        </p>
      ) : null}
      {list.loading ? (
        <p role="status" className="text-label text-ink-quiet" data-film-asking>
          {`ASKING ${label}...`}
        </p>
      ) : list.problem === null && list.silent.length === 0 && rows.length === 0 && (searchOnly === null || list.more) ? (
        <p role="status" className="text-label text-ink-quiet" data-film-none>
          {nothing}
        </p>
      ) : null}
      {!list.loading && searchOnly !== null ? (
        <p className="text-label text-ink-quiet wrap-anywhere" data-film-search-only>
          {searchOnly}
        </p>
      ) : null}
      {rows.length === 0 ? null : draws === 'card' ? (
        <ul className={cardListClass} aria-label={`${label} results`}>
          {rows.map((item, index) => renderCard(item, index))}
        </ul>
      ) : (
        <ul className={tileGridClass} aria-label={`${label} results`}>
          {rows.map((item) => (
            <FilmTile
              key={item.id}
              item={item}
              open={renderTitle === undefined ? undefined : item.id === openId}
              onPress={() => {
                if (onTitle !== undefined) onTitle(item);
                else setOpenId((current) => (current === item.id ? null : item.id));
              }}
            />
          ))}
        </ul>
      )}
      {opened === undefined ? null : (
        <ul aria-label={`${opened.title}, every way to watch it`} data-film-opened>
          {renderTitle?.(opened)}
        </ul>
      )}
      {list.more && !list.loading ? (
        <div className="mt-1">
          <button type="button" onClick={list.showMore} className={PLATE_MAIN} data-film-more aria-label={`More from ${label}`} {...explain(`Shows more from ${label}.`, 'Only this source; the others stay as they are.')}>
            [ MORE ]
          </button>
        </div>
      ) : null}
    </section>
  );
}

/** A film or show as a poster: a press opens its full row. */
function FilmTile({ item, open, onPress }: { item: WebItem; open: boolean | undefined; onPress: () => void }) {
  const year = item.media?.details?.date?.slice(0, 4);
  const facts = [year, item.media?.type === 'tv' ? seasonsLine(item.media.details) : null].filter(Boolean).join(' · ');
  return (
    <li data-film-tile={item.id} className="min-w-0">
      <button
        type="button"
        onClick={onPress}
        aria-expanded={open}
        className={`flex w-full cursor-pointer flex-col items-start gap-1 text-left ${KEY_FOCUS}`}
        {...explain(`Opens ${item.title}: what it is and every way to watch it.`, 'Friends\' servers, free copies and free services are under its WATCH key.')}
      >
        <span className={`block aspect-2/3 w-full overflow-hidden border bg-paper ${open ? 'border-ink outline outline-2 outline-ink' : 'border-ink-plate'}`}>
          <MediaThumb src={rowAddresses(item).thumb} kind={item.media?.type === 'tv' ? 'video' : 'film'} size="card" />
        </span>
        <span className="line-clamp-2 text-title font-strong text-ink wrap-anywhere">{item.title}</span>
        {facts === '' ? null : <span className="text-label text-ink-quiet">{facts}</span>}
      </button>
    </li>
  );
}
