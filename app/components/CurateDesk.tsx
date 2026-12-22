'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { useMediaFeed, type MediaRow } from '../lib/phone/media/use-media-feed';
import { sessionHeaders } from '../lib/screens/host-client';
import { FIELD_TIGHT, KEY_FOCUS, PLATE, PLATE_MAIN, PLATE_PRESSED } from '../lib/ui/controls';
import { explain, NOTE } from '../lib/ui/explain';
import { readingRowAddresses } from '../lib/web/brief/addresses';
import { isReadingKind } from '../lib/web/brief/feeds';
import { cardWordsLine } from '../lib/web/card-words';
import { keepCurated } from '../lib/web/curated-hidden';
import { countMarks, hiddenKeysOf, MARKS, ROUND, type Mark, type MarkAsked, type MarkedRow } from '../lib/web/curation/marks';
import { sameKeyOf } from '../lib/web/feed-rank';
import { rowAddresses } from '../lib/web/row-addresses';
import { useCardPicture } from '../lib/web/use-card-picture';
import { hiddenShortNow } from '../lib/web/use-hidden-short';
import { shortsVersion, subscribeShorts } from '../lib/web/shorts-client';
import MediaThumb from './media-card/MediaThumb';
import { mediaMarkKind } from './MediaKindMark';

/**
 * CURATE (Luke, 2026-12-20: "im shown 50 results and i click the ones that i think need to be investigasted, ones i think should not show up,
 * and ones that i think are positive"). The results are MEDIA's own default feed for him (the same hook the MEDIA window uses), 50 at a
 * time, without the ones already marked. A press keeps the mark at once in a file on SERVER (/api/admin/curate); the same press again
 * takes it back, and what is hidden can be put back from the list at the foot. HIDE takes a result out of everybody's feed (curated-hidden.ts); GOOD and INVESTIGATE change nothing by themselves.
 */

const NO_PARAMS = { get: () => null };
const ONLY_LOOKED_OVER = { address: () => null, shows: false };
/** Presses are sent one at a time, so one that never answers (the site restarting) must not hold up the rest for long. */
const GIVE_UP_MS = 15_000;

const KEYS: Record<Mark, { word: string; what: string; why: string }> = {
  good: { word: 'GOOD', what: 'Marks this as one you are glad to see.', why: 'Kept for tuning the feed; nothing changes by itself. Key: 1.' },
  investigate: { word: 'INVESTIGATE', what: 'Marks this as one to look into.', why: 'You can say what is wrong. It stays in the feed meanwhile. Key: 2.' },
  hide: { word: 'HIDE', what: "Takes this out of everybody's MEDIA feed.", why: 'A search still finds it. Press again to put it back, or use the list at the foot of this page. Key: 3.' },
};

type Answer = { kind: 'rows'; rows: MarkedRow[] } | { kind: 'refused' } | { kind: 'failed' };

/** Reads every mark, or keeps one and reads them back. */
async function ask(sending?: MarkAsked): Promise<Answer> {
  try {
    const headers = await sessionHeaders();
    if (headers === null) return { kind: 'refused' };
    const response = await fetch(
      '/api/admin/curate',
      sending === undefined ? { headers, cache: 'no-store', signal: AbortSignal.timeout(GIVE_UP_MS) } : { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(sending), cache: 'no-store', signal: AbortSignal.timeout(GIVE_UP_MS) },
    );
    if (response.status === 403) return { kind: 'refused' };
    if (!response.ok) return { kind: 'failed' };
    const { rows } = (await response.json()) as { rows?: MarkedRow[] };
    return Array.isArray(rows) ? { kind: 'rows', rows } : { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}

const Line = ({ children }: { children: string }) => <p className="p-3 text-label font-bold text-ink">{children}</p>;

export default function CurateDesk() {
  const [start, setStart] = useState<Answer | null>(null);
  useEffect(() => {
    let live = true;
    void ask().then((answer) => {
      if (live) setStart(answer);
    });
    return () => {
      live = false;
    };
  }, []);
  if (start === null) return <Line>LOADING...</Line>;
  if (start.kind === 'refused') return <Line>NOT FOR THIS ACCOUNT.</Line>;
  if (start.kind === 'failed') return <Line>YOUR MARKS COULD NOT BE READ. TRY AGAIN IN A MINUTE.</Line>;
  return <Rounds kept={start.rows} />;
}

/** One result on the desk, with its key worked out once. */
type Place = { key: string; row: MediaRow };
/** A press that SERVER did not keep: what was asked, so the same press asks it again. */
type Unkept = { mark: Mark | null; note: string };

const askedOf = ({ key, row }: Place): Omit<MarkAsked, 'mark' | 'note'> => {
  const { item } = row;
  return { key, id: item.id, platform: item.platform, kind: item.kind, title: item.title, creator: item.creator ?? '', url: item.canonicalUrl || item.url, lane: row.lane ?? '', why: row.why?.why ?? '' };
};

function Rounds({ kept }: { kept: readonly MarkedRow[] }) {
  const feed = useMediaFeed(NO_PARAMS, ONLY_LOOKED_OVER);
  useSyncExternalStore(subscribeShorts, shortsVersion, () => 0);
  /** Every mark as it stands, by key; what was marked before this visit is never shown again. */
  const [marks, setMarks] = useState<ReadonlyMap<string, MarkedRow>>(() => new Map(kept.map((row) => [row.key, row])));
  const [done, setDone] = useState<ReadonlySet<string>>(() => new Set(kept.map((row) => row.key)));
  const [round, setRound] = useState<{ number: number; places: readonly Place[] } | null>(null);
  const [number, setNumber] = useState(1);
  /** What the list at the foot holds: everything hidden, newest first. A row put back stays in its place for the visit, so nothing moves under the pointer. */
  const [listed, setListed] = useState<readonly Omit<MarkAsked, 'mark' | 'note'>[]>(() => kept.filter((row) => row.mark === 'hide'));
  const [trouble, setTrouble] = useState<ReadonlyMap<string, Unkept>>(new Map());
  /** What SERVER last said it holds, the presses still to send (one at a time, so they are kept in the order pressed), and each result's newest press. */
  const held = useRef<ReadonlyMap<string, MarkedRow>>(marks);
  const sending = useRef<Promise<void>>(Promise.resolve());
  const newest = useRef(new Map<string, number>());
  const top = useRef<HTMLDivElement>(null);

  const waiting = useMemo((): Place[] => feed.rows.filter(({ item }) => !hiddenShortNow(item)).map((row) => ({ key: sameKeyOf(row.item), row })).filter(({ key }) => !done.has(key)), [feed.rows, done]);
  const gathering = round === null || round.number !== number;
  const { more, moreKey, busy } = feed;
  const canGoOn = moreKey === 'feed';
  // A round is taken whole and then stands still, whatever the feed does behind it.
  if (gathering && (waiting.length >= ROUND || (waiting.length > 0 && !canGoOn && !busy))) setRound({ number, places: waiting.slice(0, ROUND) });
  useEffect(() => {
    if (gathering && canGoOn && waiting.length < ROUND) more();
    // `more` is new every draw; the rows waiting say when to ask again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gathering, canGoOn, waiting.length, feed.rows.length]);

  const mark = useCallback((about: Omit<MarkAsked, 'mark' | 'note'>, next: Mark | null, note: string) => {
    const { key } = about;
    const asked: MarkAsked = { ...about, mark: next, note };
    const turn = (newest.current.get(key) ?? 0) + 1;
    newest.current.set(key, turn);
    const show = (row: MarkedRow | undefined) =>
      setMarks((was) => {
        const now = new Map(was);
        if (row === undefined) now.delete(key);
        else now.set(key, row);
        return now;
      });
    show(next === null ? undefined : { ...asked, mark: next, at: '' });
    if (next === 'hide') setListed((was) => (was.some((row) => row.key === key) ? was : [about, ...was]));
    sending.current = sending.current.then(async () => {
      const answer = await ask(asked);
      if (answer.kind === 'rows') {
        held.current = new Map(answer.rows.map((row) => [row.key, row]));
        keepCurated(hiddenKeysOf(answer.rows));
      }
      // A later press on the same result is on its way: that one says how the card ends up.
      if (newest.current.get(key) !== turn) return;
      // Not kept: the card goes back to what SERVER holds, says so, and remembers what was asked.
      if (answer.kind !== 'rows') show(held.current.get(key));
      setTrouble((was) => {
        const now = new Map(was);
        if (answer.kind === 'rows' || (next === null && !held.current.has(key))) now.delete(key);
        else now.set(key, { mark: next, note });
        return now;
      });
    });
  }, []);

  const isHidden = (key: string) => marks.get(key)?.mark === 'hide';
  const hiddenList =
    listed.length === 0 ? null : (
      <details className="p-2" data-curate-hidden>
        <summary className={`w-fit cursor-pointer text-key text-accent-ink ${KEY_FOCUS}`} {...explain("Lists everything you have taken out of the feed.", 'So you can put one back.')}>
          [ HIDDEN: {countMarks(marks.values()).hide} ]
        </summary>
        <ul>
          {listed.map((row) => (
            <li key={row.key} className="rule-pixel flex items-center gap-2 p-1 text-label text-ink">
              <button type="button" disabled={!isHidden(row.key)} className={`${PLATE} shrink-0`} onClick={() => mark(row, null, '')} aria-label={`Put back "${row.title}"`} data-curate-put-back={row.key} {...explain("Puts this back in everybody's feed.")}>
                {isHidden(row.key) ? '[ PUT BACK ]' : '[ IT IS BACK ]'}
              </button>
              {trouble.has(row.key) && isHidden(row.key) ? (
                <span role="alert" className="shrink-0 bg-bubble-pale px-1 text-ink-bar">
                  NOT SAVED. PRESS AGAIN.
                </span>
              ) : null}
              <span className="min-w-0 truncate">
                {row.title}
                {row.creator === '' ? '' : ` · ${row.creator}`}
              </span>
            </li>
          ))}
        </ul>
      </details>
    );

  if (gathering || round === null) {
    return (
      <>
        <Line>{feed.empty && !busy ? 'THE FEED HAS NOTHING TO SHOW RIGHT NOW.' : waiting.length === 0 && feed.rows.length > 0 && !canGoOn ? 'YOU HAVE SEEN EVERYTHING THE FEED HAS TODAY.' : `GATHERING ${ROUND} RESULTS...`}</Line>
        {hiddenList}
      </>
    );
  }
  const here = round.places.flatMap(({ key }) => marks.get(key) ?? []);
  const counts = countMarks(here);
  const all = countMarks(marks.values());
  const next = () => {
    setDone(new Set([...done, ...round.places.map(({ key }) => key)]));
    setNumber(number + 1);
    top.current?.scrollIntoView({ block: 'start' });
  };
  const nextKey = (
    <button type="button" className={PLATE_MAIN} onClick={next} data-curate-next {...explain(`Shows the next ${ROUND} results.`, 'The ones you leave unmarked are passed over for this visit.')}>
      NEXT {ROUND}
    </button>
  );
  return (
    <div ref={top} data-curate-round={round.number}>
      {/* Pulled up by the window's own padding (SiteWindow: p-4 sm:p-6), so no card shows above it while the list scrolls. */}
      <div className="sticky -top-4 z-10 flex flex-wrap items-center gap-x-4 gap-y-1 bg-paper p-2 text-label text-ink sm:-top-6" data-curate-counts>
        <span className="font-bold" role="status">
          ROUND {round.number}: {here.length} OF {round.places.length} MARKED
        </span>
        <span>
          GOOD {counts.good} · INVESTIGATE {counts.investigate} · HIDE {counts.hide}
        </span>
        <span data-curate-all>
          EVER: {all.good} · {all.investigate} · {all.hide}
        </span>
        <span className="ml-auto">{nextKey}</span>
      </div>
      <ul aria-label="Results to curate" className="grid grid-cols-1 gap-x-3 gap-y-5 p-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {round.places.map((place) => (
          <CurateCard key={place.key} place={place} marked={marks.get(place.key)} failed={trouble.get(place.key) ?? null} onMark={mark} />
        ))}
      </ul>
      <div className="flex justify-end p-2">{nextKey}</div>
      {hiddenList}
    </div>
  );
}

/** One result with its three keys. On its own so a check can draw it. */
export function CurateCard({ place, marked, failed, onMark }: { place: Place; marked: MarkedRow | undefined; failed: Unkept | null; onMark: (about: Omit<MarkAsked, 'mark' | 'note'>, next: Mark | null, note: string) => void }) {
  const { item, why } = place.row;
  const addresses = isReadingKind(item.platform) ? readingRowAddresses(item) : rowAddresses(item);
  const { src, failed: pictureFailed } = useCardPicture(item, addresses.thumb);
  const on = marked?.mark ?? null;
  const send = (next: Mark | null, note: string) => onMark(askedOf(place), next, note);
  /** The pointer went from the note he had just typed to INVESTIGATE: leaving the field has kept it, so that press must not take the mark back. */
  const noted = useRef(false);
  // After a press that was not kept, the same press asks the same again, note and all, rather than taking the mark back.
  const press = (mark: Mark) => {
    const justNoted = noted.current;
    noted.current = false;
    if (justNoted && mark === 'investigate') return;
    if (failed !== null && failed.mark === mark) send(mark, failed.note);
    else send(on === mark ? null : mark, '');
  };
  const onKey = (event: KeyboardEvent<HTMLLIElement>) => {
    if (event.target instanceof HTMLInputElement || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const mark = MARKS[Number(event.key) - 1];
    if (mark === undefined) return;
    event.preventDefault();
    press(mark);
  };
  return (
    <li className="flex min-w-0 flex-col gap-1" onKeyDown={onKey} data-curate-card={place.key} data-curate-id={item.id} data-curate-mark={on ?? ''}>
      <div className={`relative aspect-video w-full overflow-hidden border border-ink-plate bg-paper ${on === 'hide' ? 'opacity-40' : ''}`}>
        <MediaThumb src={src} kind={mediaMarkKind(item)} size="card" onFailed={pictureFailed} />
      </div>
      {addresses.link === null ? (
        <span className="line-clamp-2 text-title font-strong text-ink wrap-anywhere">{item.title}</span>
      ) : (
        <a href={addresses.link} target="_blank" rel="noreferrer" className={`line-clamp-2 text-title font-strong text-ink wrap-anywhere ${KEY_FOCUS}`} {...explain('Opens this at its source.', 'So you can look before you mark it.', NOTE.leaves)}>
          {item.title}
        </a>
      )}
      <span suppressHydrationWarning className="truncate text-label text-ink">
        {cardWordsLine(item).join(' · ')}
      </span>
      <span className="truncate text-label text-accent-ink" data-curate-why>
        {why?.why ?? ''}
      </span>
      <div role="group" aria-label={`Mark "${item.title}"`} className="flex flex-wrap gap-1">
        {MARKS.map((mark) => (
          <button key={mark} type="button" aria-pressed={on === mark} onClick={() => press(mark)} className={on === mark ? PLATE_PRESSED : PLATE} data-curate-key={mark} {...explain(KEYS[mark].what, KEYS[mark].why)}>
            [ {KEYS[mark].word} ]
          </button>
        ))}
      </div>
      {/* Its room is kept in every state, so a press never moves the cards below. */}
      <div className="h-7">
        {failed !== null ? (
          <p role="alert" title={failed.note} className="max-w-full w-fit truncate bg-bubble-pale px-1 text-label text-ink-bar">
            NOT SAVED. PRESS [ {KEYS[failed.mark ?? on ?? 'good'].word} ] AGAIN.{failed.note === '' ? '' : ` "${failed.note}"`}
          </p>
        ) : on === 'investigate' ? (
          <input
            type="text"
            maxLength={300}
            defaultValue={marked?.note ?? ''}
            placeholder="WHAT IS WRONG? (OPTIONAL)"
            aria-label={`What is wrong with "${item.title}"`}
            className={`${FIELD_TIGHT} w-full`}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
            onBlur={(event) => {
              const note = event.currentTarget.value.trim();
              if (note === (marked?.note ?? '')) return;
              noted.current = event.relatedTarget instanceof HTMLElement && event.relatedTarget.dataset.curateKey === 'investigate';
              send('investigate', note);
            }}
            data-curate-note
          />
        ) : null}
      </div>
    </li>
  );
}
