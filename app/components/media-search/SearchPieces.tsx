'use client';

import { useState } from 'react';
import { FIELD_TIGHT } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { SORT_PICKS, chipsOf, clearedChips, readAsLine, withAddedAuthor, type SearchChip } from '../../lib/web/search-panel';
import { LANGUAGE_OPTIONS, SOURCE_OPTIONS, TYPE_OPTIONS, authorsOf, parseWebSearch, sortOf, sourceGroups, sourceWord, withFilter } from '../../lib/web/web-filters';
import { FILTER_KEY, FILTER_KEY_ON } from '../WebFilterFold';

/*
 * MEDIA redesign phase 2: the search pieces shared by every screen that searches media (the MEDIA page now; the QUEUE window, the
 * dock's MEDIA window and later the phone take them in Phase Q). Props in, no screen state: each one is given the BOX text and
 * returns a new box text through `onBox`. The box stays the one truth, so typing the syntax and pressing any of these can never
 * disagree (search-panel.ts builds every change from the same functions the filter keys use).
 */

/** "How the box is read": the line under it. Quiet when the box is empty. */
export function ReadAsLine({ box }: { box: string }) {
  const line = readAsLine(box);
  if (line === null) return null;
  return (
    <p data-read-as className="text-label text-ink-quiet wrap-anywhere">
      <span className="text-accent-ink">READ AS: </span>
      {line}
    </p>
  );
}

/**
 * The active filters as removable chips: one press removes one filter (the words and the others stay), CLEAR ALL removes them all.
 * Always shown while any filter is set, with the workspace shut or open, so the reader can see why the results changed.
 */
export function SearchChips({ box, onBox, chips: given, cleared }: { box: string; onBox: (next: string) => void; /** A screen that reads its bar its own way (the QUEUE window's TYPE words) hands its chips and what CLEAR ALL leaves. */ chips?: readonly SearchChip[]; cleared?: string }) {
  const chips = given ?? chipsOf(box);
  if (chips.length === 0) return null;
  return (
    <ul aria-label="Active filters" data-search-chips className="flex flex-wrap items-center gap-1 py-1">
      {chips.map((chip) => (
        <li key={chip.id}>
          <button type="button" onClick={() => onBox(chip.removed)} aria-label={`Remove filter: ${chip.label}`} className={FILTER_KEY_ON} data-chip={chip.id} {...explain(`Takes ${chip.label} out of the search and searches again.`, 'Each chip is one filter written in the search box. The words and the other filters stay.')}>
            {`${chip.label} ×`}
          </button>
        </li>
      ))}
      {chips.length > 1 ? (
        <li>
          <button type="button" onClick={() => onBox(cleared ?? clearedChips(box))} className={FILTER_KEY} data-chips-clear {...explain('Takes every filter out and searches again, keeping the words.', 'The same as RESET FILTERS.')}>
            [ CLEAR ALL ]
          </button>
        </li>
      ) : null}
    </ul>
  );
}

/** The last searches in this browser, as keys; shown while the box is empty. CLEAR RECENT forgets them all. */
export function RecentSearches({ recent, onPick, onForget, onForgetAll }: { recent: readonly string[]; onPick: (box: string) => void; onForget: (box: string) => void; onForgetAll: () => void }) {
  if (recent.length === 0) return null;
  return (
    <div role="group" aria-label="Recent searches" data-recent-searches className="flex flex-wrap items-center gap-1 py-1">
      <span className="text-label text-ink-quiet">RECENT:</span>
      {recent.map((box) => (
        <span key={box} className="inline-flex items-center">
          <button type="button" onClick={() => onPick(box)} aria-label={`Search again: ${box}`} className={FILTER_KEY} data-recent={box} {...explain(`Searches for ${box} again.`, 'Your last few searches in this browser. They are never sent anywhere.')}>
            {`[ ${box.toUpperCase()} ]`}
          </button>
          <button type="button" onClick={() => onForget(box)} aria-label={`Forget recent search: ${box}`} className={FILTER_KEY} {...explain(`Takes ${box} off the recent list.`, 'Only this browser keeps the list.')}>
            ×
          </button>
        </span>
      ))}
      <button type="button" onClick={onForgetAll} className={FILTER_KEY} data-recent-clear {...explain('Forgets every recent search in this browser.', 'Only this browser keeps them.')}>
        [ CLEAR RECENT ]
      </button>
    </div>
  );
}

/**
 * The ADVANCED workspace: pickers over the real syntax only (`in:` `type:` `from:` `lang:` `sort:` `vibe:on` `is:live`). Each writes the
 * same words into the box that typing them would. No capability the backend lacks (no length, date or licence boxes yet).
 */
export function AdvancedSearch({ id, box, onBox }: { id: string; box: string; onBox: (next: string) => void }) {
  const search = parseWebSearch(box);
  const [creator, setCreator] = useState('');
  const order = sortOf(search);
  const sortWord = order.sort === 'best' ? 'best' : order.sort === 'popular' ? 'popular' : order.dir === 'asc' ? 'oldest' : 'newest';
  const addCreator = () => {
    if (creator.trim() === '') return;
    onBox(withAddedAuthor(box, creator));
    setCreator('');
  };
  const row = 'flex flex-wrap items-center gap-x-2 gap-y-1 py-1';
  const name = 'w-28 shrink-0 text-key text-ink-quiet max-sm:w-full';
  return (
    <div id={id} role="group" aria-label="Advanced search" data-advanced-search className="mb-1 frame p-1">
      <div className={row}>
        <label htmlFor={`${id}-in`} className={name}>
          WHERE FROM
        </label>
        <select id={`${id}-in`} value={search.source} onChange={(event) => onBox(withFilter(box, 'in', event.target.value))} className={`${FIELD_TIGHT} max-w-full`} data-advanced="in">
          <option value="all">{SOURCE_OPTIONS[0].label}</option>
          {sourceGroups().map((group) => (
            <optgroup key={group.heading} label={group.heading}>
              {group.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <span className="text-label text-ink-quiet">{search.source === 'all' ? '' : `in:${sourceWord(search.source)}`}</span>
      </div>
      <div role="group" aria-label="What kind" className={row}>
        <span className={name}>WHAT KIND</span>
        {TYPE_OPTIONS.map((option) => (
          <button key={option.value} type="button" onClick={() => onBox(withFilter(box, 'type', option.value))} aria-pressed={search.type === option.value} aria-label={`Kind: ${option.value === 'all' ? 'all kinds' : option.label}`} className={search.type === option.value ? FILTER_KEY_ON : FILTER_KEY} data-advanced="type" {...explain(option.value === 'all' ? 'Searches every kind of media.' : `Shows only ${option.label.toLowerCase()}.`, 'Writes type: into the search box and searches again.')}>
            {search.type === option.value ? (option.value === 'all' ? 'ALL KINDS' : option.label) : `[ ${option.value === 'all' ? 'ALL KINDS' : option.label} ]`}
          </button>
        ))}
      </div>
      <div className={row}>
        <label htmlFor={`${id}-from`} className={name}>
          BY CREATOR
        </label>
        <input
          id={`${id}-from`}
          value={creator}
          onChange={(event) => setCreator(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              addCreator();
            }
          }}
          placeholder="a name"
          maxLength={80}
          className={`${FIELD_TIGHT} min-w-0`}
          data-advanced="from"
        />
        <button type="button" onClick={addCreator} disabled={creator.trim() === ''} className={FILTER_KEY} data-advanced="from-add" {...explain('Adds from:name to the search and searches again.', 'Only things by that creator. A name with a space is put in quotes for you.')}>
          [ ADD ]
        </button>
        {authorsOf(search).length > 0 ? <span className="text-label text-ink-quiet">{authorsOf(search).map((author) => `from:${author}`).join(' ')}</span> : null}
      </div>
      <div className={row}>
        <label htmlFor={`${id}-lang`} className={name}>
          LANGUAGE
        </label>
        <select id={`${id}-lang`} value={search.lang ?? 'all'} onChange={(event) => onBox(withFilter(box, 'lang', event.target.value))} className={FIELD_TIGHT} data-advanced="lang">
          <option value="all">ANY</option>
          {search.lang !== undefined && !LANGUAGE_OPTIONS.some((option) => option.value === search.lang) ? <option value={search.lang}>{search.lang.toUpperCase()}</option> : null}
          {LANGUAGE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div role="group" aria-label="Order" className={row}>
        <span className={name}>ORDER</span>
        {SORT_PICKS.map((pick) => (
          <button key={pick.word} type="button" onClick={() => onBox(withFilter(box, 'sort', pick.word))} aria-pressed={sortWord === pick.word} aria-label={`Order: ${pick.label}`} className={sortWord === pick.word ? FILTER_KEY_ON : FILTER_KEY} data-advanced="sort" {...explain(`Orders the results: ${pick.label.toLowerCase()}.`, 'Writes sort: into the search box and searches again.')}>
            {sortWord === pick.word ? pick.label : `[ ${pick.label} ]`}
          </button>
        ))}
      </div>
      <div role="group" aria-label="More" className={row}>
        <span className={name}>MORE</span>
        <button type="button" onClick={() => onBox(withFilter(box, 'vibe', search.vibe ? 'off' : 'on'))} aria-pressed={search.vibe === true} className={search.vibe ? FILTER_KEY_ON : FILTER_KEY} data-advanced="vibe" {...explain('Reads your words as a mood or a tag, not exact words.', 'Writes vibe:on into the search box.')}>
          {search.vibe ? 'MOOD SEARCH' : '[ MOOD SEARCH ]'}
        </button>
        <button type="button" onClick={() => onBox(withFilter(box, 'is', search.live ? 'all' : 'live'))} aria-pressed={search.live === true} className={search.live ? FILTER_KEY_ON : FILTER_KEY} data-advanced="live" {...explain('Shows only what is on air right now.', 'Writes is:live into the search box.')}>
          {search.live ? '● ON NOW' : '[ ● ON NOW ]'}
        </button>
      </div>
    </div>
  );
}
