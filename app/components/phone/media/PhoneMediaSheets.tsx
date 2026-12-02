'use client';

import { useState } from 'react';
import { forgetOne, notForMe, pressHistory } from '../../../lib/recommender/history';
import { makerRef } from '../../../lib/recommender/types';
import { sourceGroups, sortOf, type SourceValue, type WebSearch } from '../../../lib/web/web-filters';
import { canSort, ORDER_KEYS, type SortChoice } from '../../../lib/web/web-sort';
import { useAuth } from '../../AuthProvider';
import type { CardDetails } from './PhoneMediaCard';
import OutsideLink from '../OutsideLink';

type Press = 'not_for_me' | 'less' | 'more';

/**
 * The ⋯ sheet of a card: OPEN AT ITS SOURCE, the three feedback choices and WHY THIS, then its details. The feedback writes
 * exactly what the desktop's feedback key writes (FeedbackKey.tsx: `notForMe`, `pressHistory`, `forgetOne`, the history's
 * own mock and Supabase stores), and like it is not drawn signed out, where there is nothing to keep.
 */
export function ItemSheetBody({ details, onCreator }: { details: CardDetails; onCreator: (name: string) => void }) {
  const { user } = useAuth();
  const { item, why, link, linkLabel, facts } = details;
  const [thing, setThing] = useState<'not_for_me' | 'more' | null>(null);
  const [less, setLess] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [whyShown, setWhyShown] = useState(false);
  const maker = item.creator ?? '';

  // FeedbackKey.tsx `press`, word for word.
  const press = async (action: Press) => {
    const about = { kind: 'media' as const, ref: item.id, title: item.title, maker, words: [...(item.tags ?? []), ...(item.pickWords ?? [])] };
    if (action === 'less' ? less : thing === action) {
      await (action === 'less' ? forgetOne('maker', makerRef(maker)) : forgetOne('media', item.id));
      if (action === 'less') setLess(false);
      else setThing(null);
      setNote('TAKEN BACK.');
      return;
    }
    const kept = action === 'not_for_me' ? await notForMe(about) : await pressHistory(about, action);
    if (!kept) {
      setNote('NOT KEPT: YOUR HISTORY IS PAUSED.');
      return;
    }
    if (action === 'less') setLess(true);
    else setThing(action);
    setNote(action === 'more' ? 'NOTED: MORE LIKE THIS.' : action === 'less' ? 'NOTED: LESS FROM THEM.' : 'NOTED: NOT FOR ME.');
  };

  return (
    <>
      <h2 className="phone-card-title phone-sheet-title">{item.title}</h2>
      {link ? (
        <OutsideLink href={link} className="phone-key phone-key-main" data-explain={`Opens this on ${linkLabel}, in a new tab.`}>
          {`OPEN ON ${linkLabel} ↗`}
        </OutsideLink>
      ) : null}
      {user !== null ? (
        <div className="phone-sheet-group" role="group" aria-label="More or less like this">
          <button type="button" className="phone-key" aria-pressed={thing === 'not_for_me'} onClick={() => void press('not_for_me')} data-explain="Says this is not for you, so it counts against suggestions like it. Press again to take it back.">
            NOT FOR ME
          </button>
          {maker.trim() !== '' ? (
            <button type="button" className="phone-key" aria-pressed={less} onClick={() => void press('less')} data-explain="Asks for less from this channel in your picks. Press again to take it back.">
              SHOW LESS FROM THIS CHANNEL
            </button>
          ) : null}
          <button type="button" className="phone-key" aria-pressed={thing === 'more'} onClick={() => void press('more')} data-explain="Asks for more suggestions like this one. Press again to take it back.">
            MORE LIKE THIS
          </button>
          {why?.why ? (
            <button type="button" className="phone-key" aria-expanded={whyShown} onClick={() => setWhyShown((shown) => !shown)} data-explain="Shows why this was suggested to you.">
              WHY THIS
            </button>
          ) : null}
          {whyShown && why?.why ? <p className="phone-choice-note" data-why>{why.why}</p> : null}
          {note !== null ? (
            <p role="status" className="phone-choice-note">
              {note}
            </p>
          ) : null}
        </div>
      ) : null}
      <dl className="phone-media-details">
        <dt>WHAT</dt>
        <dd>{facts}</dd>
        {maker ? (
          <>
            <dt>BY</dt>
            <dd>
              <button type="button" className="phone-way-out-link" onClick={() => onCreator(maker)} data-explain="Searches for everything from this creator.">
                {maker}
              </button>
            </dd>
          </>
        ) : null}
        {item.description ? (
          <>
            <dt>ABOUT</dt>
            <dd className="phone-media-about">{item.description}</dd>
          </>
        ) : null}
      </dl>
    </>
  );
}

/**
 * SOURCE ▾: every source the desktop's WHERE FROM lists, in its groups; one press writes `in:` into the box. KINO is left
 * out until its cards are drawn here (step 4b): its titles are the desktop's for now, so the phone does not offer them.
 */
const NOT_ON_PHONE_YET: ReadonlySet<SourceValue> = new Set<SourceValue>(['kino']);
export function SourceSheetBody({ search, onPick }: { search: WebSearch; onPick: (value: SourceValue) => void }) {
  return (
    <>
      <h2 className="phone-card-title phone-sheet-title">WHERE FROM</h2>
      <button type="button" className="phone-key" aria-pressed={search.source === 'all'} onClick={() => onPick('all')} data-explain="Searches every source at once.">
        ALL SOURCES
      </button>
      {sourceGroups()
        .map((group) => ({ ...group, options: group.options.filter((option) => !NOT_ON_PHONE_YET.has(option.value)) }))
        .filter((group) => group.options.length > 0)
        .map((group) => (
        <section key={group.heading} className="phone-sheet-group" aria-label={group.heading}>
          <h3 className="phone-choice-note">{group.heading}</h3>
          <div className="phone-chip-row">
            {group.options.map((option) => (
              <button key={option.value} type="button" className="phone-key" aria-pressed={search.source === option.value} onClick={() => onPick(option.value)} data-explain={`Searches only ${option.label}, leaving every other source out.`}>
                {option.label}
              </button>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

/** SORT ▾: the desktop's four orders; an order the chosen source cannot give is shown but not offered. */
export function SortSheetBody({ search, onPick }: { search: WebSearch; onPick: (choice: SortChoice) => void }) {
  const now = sortOf(search);
  return (
    <>
      <h2 className="phone-card-title phone-sheet-title">ORDER</h2>
      {search.text.trim() === '' ? <p className="phone-choice-note">SORTING WORKS ON A SEARCH. WITHOUT ONE, YOUR FEED IS PICKED FOR YOU.</p> : null}
      <div className="phone-sheet-group">
        {ORDER_KEYS.map((key) => {
          const on = key.choice.sort === now.sort && key.choice.dir === now.dir;
          const allowed = search.source === 'all' || canSort(search.source, key.choice);
          return (
            <button key={key.label} type="button" className="phone-key" aria-pressed={on} disabled={!allowed} onClick={() => onPick(key.choice)} data-explain={allowed ? `Orders the results: ${key.label.toLowerCase()}.` : 'This source has no such order.'}>
              {key.label}
            </button>
          );
        })}
      </div>
    </>
  );
}
