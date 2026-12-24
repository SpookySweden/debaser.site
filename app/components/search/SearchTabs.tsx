'use client';

import { countOf, countWords, isEmpty, TABS, type Section, type Tab } from '../../lib/search/sections';
import { PLATE, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

/** The keys along the top of SEARCH, each with its count. A tab with nothing is greyed, and stays where it is. */
export default function SearchTabs({ sections, current, onPick }: { sections: readonly Section[]; current: Tab; onPick: (tab: Tab) => void }) {
  return (
    <div role="group" aria-label="Which results to show" className="mb-2 flex flex-wrap items-center gap-1" data-search-tabs>
      {TABS.map(({ id, label, holds }) => {
        const count = countOf(sections, id);
        const on = current === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            disabled={!on && id !== 'all' && isEmpty(count)}
            onClick={() => onPick(id)}
            className={on ? PLATE_PRESSED : PLATE}
            data-search-tab={id}
            {...explain('Shows only this kind of result from your search.', `This one holds ${holds}. The number is how many matched; a + means more can still be asked for.`)}
          >
            [ {label} {countWords(count)} ]
          </button>
        );
      })}
    </div>
  );
}
