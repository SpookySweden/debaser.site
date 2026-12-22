'use client';

import type { FormEvent } from 'react';
import { FIELD_TIGHT } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { DUR_LABELS, DUR_PICKS, DUR_SAYS, LIC_LABELS, LIC_PICKS, countAttributes, readDay, type AttributeRow } from '../lib/web/attribute-filters';
import { ATTRIBUTE_ROWS, badge } from '../lib/web/media-filter-groups';
import { formatWebSearch, parseWebSearch, withFilter } from '../lib/web/web-filters';
import { FILTER_KEY, FILTER_KEY_ON, FilterRow } from './WebFilterFold';

/**
 * FILTERS' LENGTH, DATE and LICENCE (attribute-filters.ts). Each writes `dur:` `since:` `until:` `lic:` into the box, as
 * typing them would. `rows` are the listed rows to count, or null when the list on screen is not the page's own read: a
 * number is only of rows that say.
 */
export default function WebAttributeKeys({ box, onBox, rows }: { box: string; onBox: (next: string) => void; rows: readonly AttributeRow[] | null }) {
  const search = parseWebSearch(box);
  const counts = rows === null ? null : countAttributes(rows);
  const [length, date, licence] = ATTRIBUTE_ROWS;

  const keys = <T extends string>(id: 'dur' | 'lic', label: string, picks: readonly T[], words: Record<T, string>, says: (pick: T | 'any') => string, count: Partial<Record<T, number>> | undefined) =>
    (['any', ...picks] as const).map((pick) => {
      const on = (search[id] ?? 'any') === pick;
      const word = pick === 'any' ? 'ANY' : `${words[pick as T]}${badge(count?.[pick as T])}`;
      return (
        <button key={pick} type="button" onClick={() => onBox(withFilter(box, id, pick))} aria-pressed={on} aria-label={`${label}: ${pick === 'any' ? 'ANY' : words[pick as T]}`} className={on ? FILTER_KEY_ON : FILTER_KEY} data-attribute-key={`${id}:${pick}`} {...explain(says(pick as T | 'any'), `Writes ${id}: into the search box and searches again. A row whose source does not say is kept and marked UNKNOWN.`)}>
          {on ? word : `[ ${word} ]`}
        </button>
      );
    });

  /** SINCE and UNTIL together, as one search. A box that holds no date it can read is left as it was. */
  const setDates = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = parseWebSearch(box);
    for (const name of ['since', 'until'] as const) {
      const typed = String(form.get(name) ?? '').trim();
      const day = readDay(typed);
      if (typed === '' || day === 'any') delete next[name];
      else if (day !== null) next[name] = day;
    }
    onBox(formatWebSearch(next));
  };

  return (
    <div role="group" aria-label="Attributes" className="rule-pixel py-1" data-attributes>
      <FilterRow label={length.label}>
        {keys('dur', 'Length', DUR_PICKS, DUR_LABELS, (pick) => (pick === 'any' ? 'Shows things of any length.' : `Shows only ${DUR_LABELS[pick].toLowerCase()} ones: ${DUR_SAYS[pick].toLowerCase()}.`), counts?.dur)}
        <span className="text-label text-ink-quiet">{length.says}</span>
      </FilterRow>
      <FilterRow label={date.label}>
        <form onSubmit={setDates} className="flex flex-wrap items-center gap-1" data-attribute-dates>
          {(['since', 'until'] as const).map((name) => (
            <label key={name} className="flex items-center gap-1 text-key text-ink-quiet">
              {name.toUpperCase()}
              <input key={search[name] ?? ''} name={name} defaultValue={search[name] ?? ''} placeholder="YEAR" maxLength={10} size={10} autoComplete="off" pattern="\s*(\d{4}(-\d{2}(-\d{2})?)?)?\s*" title="A year (1999), a month (1999-05) or a day (1999-05-31)." className={FIELD_TIGHT} />
            </label>
          ))}
          <button type="submit" className={FILTER_KEY} data-attribute-set {...explain('Shows only things dated inside SINCE and UNTIL.', 'Writes since: and until: into the search box and searches again. Either may be left empty.')}>
            [ SET DATES ]
          </button>
        </form>
        <span className="text-label text-ink-quiet">{date.says}</span>
      </FilterRow>
      <FilterRow label={licence.label}>
        {keys('lic', 'Licence', LIC_PICKS, LIC_LABELS, (pick) => (pick === 'any' ? 'Shows things under any licence.' : pick === 'open' ? 'Shows only things free to reuse and change, for money too: public domain, BY and BY-SA.' : `Shows only ${LIC_LABELS[pick].toLowerCase()} things.`), counts?.lic)}
        <span className="text-label text-ink-quiet">{licence.says}</span>
      </FilterRow>
    </div>
  );
}
