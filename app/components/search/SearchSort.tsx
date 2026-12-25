'use client';

import { ONLIES, SORTS, type Only, type Sort } from '../../lib/search/sort';
import { PLATE, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

/** SORT and the quick filters under SEARCH's tabs. A filter pressed again comes off. */
export default function SearchSort({ sort, only, onSort, onOnly }: { sort: Sort; only: Only | null; onSort: (sort: Sort) => void; onOnly: (only: Only | null) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1" data-search-sort>
      <div role="group" aria-label="Sort" className="flex flex-wrap items-center gap-1">
        {SORTS.map(({ id, label, does }) => (
          <button key={id} type="button" aria-pressed={sort === id} onClick={() => onSort(id)} className={sort === id ? PLATE_PRESSED : PLATE} data-search-sort-by={id} {...explain(`Orders the results: ${does}.`, 'It applies inside each section.')}>
            [ {label} ]
          </button>
        ))}
      </div>
      <div role="group" aria-label="Show only" className="flex flex-wrap items-center gap-1">
        {ONLIES.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={only === id} onClick={() => onOnly(only === id ? null : id)} className={only === id ? PLATE_PRESSED : PLATE} data-search-only={id} {...explain(`Shows only results that are ${label.toLowerCase()}.`, 'Press it again to see everything.')}>
            [ {label} ]
          </button>
        ))}
      </div>
    </div>
  );
}
