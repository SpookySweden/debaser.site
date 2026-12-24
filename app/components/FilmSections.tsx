'use client';

/*
 * MOVIES and SHOWS (films.ts): each source on a shelf of its own under its own heading, asked on its own, so one that has
 * nothing or does not answer says so in one line and the others stand. Every shelf is one height of picture: a film's
 * poster where the film is known, the wide picture where it is not. A press on the page opens the title under its shelf:
 * TMDB's and friends' servers' full row (WATCH, seasons, servers), an Archive or YouTube title's own media card. The
 * dock's MEDIA window hands the press to the window instead (its TITLE view, or its player).
 */
import { useState, type ReactNode } from 'react';
import { KEY_FOCUS, PLATE, PLATE_MAIN } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { FILM_SOURCES, lengthWords, type FilmSourceId } from '../lib/web/films';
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
  /** What stands under a shelf for the title pressed (the page). */
  renderOpened?: (item: WebItem) => ReactNode;
  /** Or: what a press does (the window). */
  onPick?: (item: WebItem) => void;
};

export default function FilmSections(props: FilmSectionsProps) {
  const { part, words } = props;
  const what = part === 'movies' ? 'WHOLE FILMS' : 'WHOLE SHOWS AND EPISODES';
  return (
    <div className="flex flex-col gap-4" data-film-part={part} data-film-words={words}>
      <p className="text-label font-bold text-ink-quiet wrap-anywhere">
        {words === '' ? `${what} FROM EACH SOURCE. TYPE A TITLE AND PRESS SEARCH.` : `${what} MATCHING "${words.toUpperCase()}", FROM EACH SOURCE.`}
      </p>
      {FILM_SOURCES.map((source) => (
        <FilmSection key={`${part}:${source.id}`} {...props} source={source.id} label={source.label} heading={source.heading} />
      ))}
    </div>
  );
}

function FilmSection({ part, words, source, label, heading, renderOpened, onPick }: FilmSectionsProps & { source: FilmSourceId; label: string; heading: string }) {
  const list = useFilms(source, part, words);
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = list.items.slice(0, list.drawn);
  const opened = renderOpened === undefined ? undefined : rows.find((item) => item.id === openId);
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
      {rows.length === 0 ? null : (
        <ul className="flex flex-wrap items-start gap-3" aria-label={`${label} results`}>
          {rows.map((item) => (
            <FilmTile
              key={item.id}
              item={item}
              poster={list.posters[item.id]}
              open={renderOpened === undefined ? undefined : item.id === openId}
              onPress={() => {
                if (onPick !== undefined) onPick(item);
                else setOpenId((current) => (current === item.id ? null : item.id));
              }}
            />
          ))}
        </ul>
      )}
      {opened === undefined ? null : (
        <div role="group" aria-label={`${opened.title}, open`} data-film-opened>
          {renderOpened?.(opened)}
        </div>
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

/**
 * One title on a shelf. Every picture is the same height: a poster (two to three) for a title known as a film or show,
 * else its wide picture. The words under it keep to the picture's width.
 */
function FilmTile({ item, poster, open, onPress }: { item: WebItem; poster: string | undefined; open: boolean | undefined; onPress: () => void }) {
  const title = item.media;
  const upright = poster !== undefined || title !== undefined;
  const year = title?.details?.date?.slice(0, 4) ?? (poster !== undefined ? item.publishedAt.slice(0, 4) : undefined);
  const facts = (title !== undefined ? [year, title.type === 'tv' ? seasonsLine(title.details) : null] : [item.durationSeconds ? lengthWords(item.durationSeconds) : null, item.creator]).filter(Boolean).join(' · ');
  return (
    <li data-film-tile={item.id} data-film-picture={upright ? 'poster' : 'wide'}>
      <button
        type="button"
        onClick={onPress}
        aria-expanded={open}
        className={`flex cursor-pointer flex-col items-start gap-1 text-left ${KEY_FOCUS}`}
        {...explain(`Opens ${item.title}: what it is and how to watch it.`, 'A film or show lists every way to watch it under its WATCH key; an Archive or YouTube video has its PLAY key.')}
      >
        <span className={`block h-48 overflow-hidden border bg-paper ${upright ? 'aspect-2/3' : 'aspect-video'} ${open ? 'border-ink outline outline-2 outline-ink' : 'border-ink-plate'}`}>
          <MediaThumb src={poster ?? rowAddresses(item).thumb} kind={title === undefined ? 'video' : title.type === 'tv' ? 'video' : 'film'} size="card" />
        </span>
        <span className="line-clamp-2 w-0 min-w-full text-title font-strong text-ink wrap-anywhere">{item.title}</span>
        {facts === '' ? null : <span className="line-clamp-2 w-0 min-w-full text-label text-ink-quiet wrap-anywhere">{facts}</span>}
      </button>
    </li>
  );
}
